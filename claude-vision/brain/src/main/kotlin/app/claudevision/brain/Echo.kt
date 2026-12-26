package app.claudevision.brain

import kotlin.math.max
import kotlin.math.min

/**
 * Tells the app's own voice, picked up by the glasses' microphone, from the wearer's.
 *
 * Without this Claude ends up answering itself, over and over. Timing alone can't settle it: an
 * echo arrives only once speech recognition has heard enough silence, which can be seconds after
 * the voice has stopped. So this also remembers what was said and spots it coming back.
 */
class Echo {
  private val said = ArrayDeque<String>()

  /** Call with everything the app says out loud. */
  @Synchronized
  fun said(line: String) {
    said += words(line)
    while (said.size > MEMORY_WORDS) said.removeFirst()
  }

  /** Whether [heard] is the app itself, which fell silent [quietMillis] ago (0 if still talking). */
  @Synchronized
  fun isEcho(heard: String, quietMillis: Long): Boolean {
    if (quietMillis < DEAF_MILLIS) return true
    if (quietMillis > MEMORY_MILLIS) {
      said.clear()
      return false
    }
    if (Phrases.afterName(heard) != null) return false // Someone calling Claude is never ignored.
    val words = words(heard)
    if (words.isEmpty()) return false
    if (words.size < FEW_WORDS) {
      // Too short to judge by likeness, so only the very end of what was said counts.
      return quietMillis < TAIL_MILLIS && said.takeLast(words.size + 1).containsAll(words)
    }
    // A question about what was just said is mostly its words, but starts with one of its own.
    if (words.first() in ASKING && words.first() !in said) return false
    val window = words.size * 3 / 2
    val best =
        (0..max(0, said.size - window)).maxOf { from ->
          inOrder(words, said.subList(from, min(said.size, from + window)))
        }
    return best >= words.size * LIKENESS
  }

  /** How many of [heard]'s words appear in [spoken] in the same order. */
  private fun inOrder(heard: List<String>, spoken: List<String>): Int {
    var row = IntArray(spoken.size + 1)
    for (word in heard) {
      val next = IntArray(spoken.size + 1)
      for (i in spoken.indices) {
        next[i + 1] = if (word == spoken[i]) row[i] + 1 else max(row[i + 1], next[i])
      }
      row = next
    }
    return row.last()
  }

  private fun words(line: String): List<String> =
      line
          .lowercase()
          .replace(Regex("['’]"), "")
          .split(Regex("""[^\p{L}\p{N}]+"""))
          .filter { it.isNotEmpty() }

  private companion object {
    /** Nobody can answer and be recognised faster than this, so it can only be the app. */
    const val DEAF_MILLIS = 1_500L
    const val TAIL_MILLIS = 4_000L
    /** Longer would catch no more echoes, only questions that reuse Claude's words. */
    const val MEMORY_MILLIS = 8_000L
    const val MEMORY_WORDS = 400
    const val FEW_WORDS = 3
    /** Recognition mishears the odd word of an echo. */
    const val LIKENESS = 0.6
    val ASKING =
        setOf("what", "whats", "who", "whos", "where", "wheres", "when", "why", "how", "which",
            "can", "could", "do", "does", "did", "should", "would", "tell", "show")
  }
}
