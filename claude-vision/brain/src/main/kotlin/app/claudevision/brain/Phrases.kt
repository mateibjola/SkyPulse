package app.claudevision.brain

/** The few things the app itself listens for. Everything else goes to Claude. */
object Phrases {
  // Speech recognition rarely spells the name right.
  private val name =
      Regex(
          """^\s*(?:(?:hey|hi|ok|okay)[\s,]+)?(?:claude|claud|klaud|clawed|clod|cloud)\b[\s,.!?:;]*""",
          RegexOption.IGNORE_CASE,
      )
  private val goodbye = setOf("goodbye", "bye", "bye bye", "stop listening", "thats all", "go away")
  private val hush = setOf("stop", "quiet", "be quiet", "shut up", "never mind", "nevermind", "cancel")

  /** What was said to Claude by name, without the name, or null if Claude wasn't addressed. */
  fun afterName(heard: String): String? =
      name.find(heard)?.let { heard.substring(it.range.last + 1).trim() }

  fun isGoodbye(heard: String) = plain(heard) in goodbye

  fun isHush(heard: String) = plain(heard) in hush

  private fun plain(heard: String): String =
      (afterName(heard) ?: heard)
          .lowercase()
          .replace(Regex("""[^\p{L}\s]"""), "")
          .replace(Regex("""\s+"""), " ")
          .trim()
          .removeSuffix(" claude")
}
