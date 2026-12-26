package app.claudevision.brain

/** Cuts streamed text into sentences, so speech can start before the whole answer has arrived. */
class Sentences(private val onSentence: (String) -> Unit) {
  private val pending = StringBuilder()

  fun add(text: String) {
    pending.append(text)
    while (true) {
      val end = END.find(pending) ?: return
      emit(pending.substring(0, end.range.first + 1))
      pending.delete(0, end.range.last + 1)
    }
  }

  fun flush() {
    emit(pending.toString())
    pending.clear()
  }

  private fun emit(raw: String) {
    val spoken = raw.replace(MARKDOWN, "").replace(SPACES, " ").trim()
    if (spoken.any(Char::isLetterOrDigit)) onSentence(spoken)
  }

  private companion object {
    // The space matters: it keeps "3.5" and "example.com" in one piece.
    val END = Regex("""[.!?:…]["')\]]?\s+|\n+""")
    val MARKDOWN = Regex("""[*#`_]+""")
    val SPACES = Regex("""\s+""")
  }
}
