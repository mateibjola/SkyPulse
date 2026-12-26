package app.claudevision.glasses

import android.content.Context
import android.os.SystemClock
import android.util.Log
import app.claudevision.brain.Brain
import app.claudevision.brain.BrainEvent
import app.claudevision.brain.Echo
import app.claudevision.brain.Phrases
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

enum class Phase(val label: String) {
  OFF("Off"),
  CONNECTING("Connecting to your glasses"),
  LISTENING("Listening"),
  THINKING("Thinking"),
  LOOKING("Looking"),
  SEARCHING("Searching the web"),
  SPEAKING("Speaking"),
}

data class Line(val fromClaude: Boolean, val text: String)

data class AssistantState(
    val phase: Phase = Phase.OFF,
    val lines: List<Line> = emptyList(),
    val problem: String? = null,
    val paused: Boolean = false,
)

/** Runs the conversation: glasses hear, Claude thinks, glasses speak. Lives as long as the app. */
class Assistant(
    private val app: Context,
    private val settings: Settings,
    private val baseUrl: String? = null,
    private val openVoice: () -> Voice = { PhoneVoice(app) },
) {
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)
  private val _state = MutableStateFlow(AssistantState())
  val state: StateFlow<AssistantState> = _state

  private val echo = Echo()
  private var running: Job? = null
  private var turn: Job? = null

  fun start() {
    if (running?.isActive == true) {
      // Android may have refused the service earlier, when the app was still in the background.
      ConversationService.start(app)
      return
    }
    val key = settings.apiKey
    if (key == null) {
      _state.update { it.copy(problem = "Add your Claude API key first.") }
      return
    }
    _state.value = AssistantState(Phase.CONNECTING)
    running = scope.launch {
      try {
        converse(key)
      } catch (cancelled: CancellationException) {
        throw cancelled
      } catch (failure: Exception) {
        report(failure)
      } finally {
        _state.update { it.copy(phase = Phase.OFF, paused = false) }
      }
    }
    ConversationService.start(app)
  }

  fun stop() {
    running?.cancel()
  }

  private suspend fun converse(key: String) {
    val glasses = Glasses()
    val brain = Brain(Brain.client(key, baseUrl), look = glasses::look)
    openVoice().use { voice ->
      var greeted = false
      var wait = RETRY_FLOOR_MILLIS
      while (true) {
        try {
          phase(Phase.CONNECTING)
          talk(glasses, brain, voice, greet = !greeted) {
            greeted = true
            wait = RETRY_FLOOR_MILLIS
            _state.update { it.copy(problem = null) }
          }
          return
        } catch (lost: GlassesException) {
          if (!settings.alwaysOn) throw lost
          phase(Phase.CONNECTING)
          report(lost)
        }
        delay(wait)
        wait = (wait * 2).coerceAtMost(RETRY_CEILING_MILLIS)
      }
    }
  }

  /** One unbroken connection to the glasses. Returns when the wearer is done talking. */
  private suspend fun talk(
      glasses: Glasses,
      brain: Brain,
      voice: Voice,
      greet: Boolean,
      onConnected: () -> Unit,
  ) = coroutineScope {
    val heard = Channel<String>(Channel.UNLIMITED)
    val ready = CompletableDeferred<Unit>()
    val ears = launch {
      glasses.listen(
          onReady = { ready.complete(Unit) },
          onPaused = { paused -> _state.update { it.copy(paused = paused) } },
      ) { words ->
        when {
          Phrases.isHush(words) -> {
            turn?.cancel()
            voice.hush()
          }
          !echo.isEcho(words, voice.quietMillis) -> heard.trySend(words)
        }
      }
    }
    launch { runCatching { brain.prepare() } } // A failure here comes back on the first question.
    ready.await()
    onConnected()
    if (greet) speak(voice, "I'm here.")

    var followUpUntil = 0L
    while (true) {
      phase(Phase.LISTENING)
      val patience = if (settings.alwaysOn) Long.MAX_VALUE else IDLE_MILLIS
      val words = withTimeoutOrNull(patience) { heard.receive() }
      if (words == null) {
        speak(voice, "Talk to you later.")
        break
      }
      val afterName = Phrases.afterName(words)
      val addressed = afterName != null || SystemClock.elapsedRealtime() < followUpUntil
      if (settings.alwaysOn && !addressed) continue
      if (Phrases.isGoodbye(words)) {
        speak(voice, "Bye.")
        followUpUntil = 0L
        if (settings.alwaysOn) continue else break
      }
      val question = afterName ?: words
      if (question.isEmpty()) {
        speak(voice, "Yes?")
      } else {
        turn = launch { answer(question, brain, voice) }.also { it.join() }
      }
      followUpUntil = SystemClock.elapsedRealtime() + FOLLOW_UP_MILLIS
    }
    ears.cancel()
  }

  private suspend fun answer(question: String, brain: Brain, voice: Voice) = coroutineScope {
    phase(Phase.THINKING)
    _state.update { it.copy(lines = (it.lines + Line(false, question)).takeLast(MAX_LINES)) }
    val events = Channel<BrainEvent>(Channel.UNLIMITED)
    launch {
      try {
        brain.ask(question) { events.trySend(it) }
      } catch (cancelled: CancellationException) {
        throw cancelled
      } catch (failure: Exception) {
        report(failure)
        events.trySend(BrainEvent.Say(Brain.explain(failure)))
      }
      events.close()
    }
    var line = ""
    for (event in events) {
      when (event) {
        is BrainEvent.Say -> {
          phase(Phase.SPEAKING)
          val before = line
          line = "$before ${event.sentence}".trim()
          _state.update {
            val kept = if (before.isEmpty()) it.lines else it.lines.dropLast(1)
            it.copy(lines = kept + Line(true, line))
          }
          say(voice, event.sentence)
        }
        BrainEvent.Looking -> {
          phase(Phase.LOOKING)
          say(voice, "Let me look.")
        }
        BrainEvent.Searching -> {
          phase(Phase.SEARCHING)
          say(voice, "Let me check.")
        }
      }
    }
    voice.finish()
  }

  private suspend fun speak(voice: Voice, words: String) {
    phase(Phase.SPEAKING)
    say(voice, words)
    voice.finish()
  }

  private suspend fun say(voice: Voice, words: String) {
    voice.say(words)
    echo.said(words)
  }

  private fun phase(phase: Phase) = _state.update { it.copy(phase = phase) }

  private fun report(failure: Exception) {
    Log.w("ClaudeVision", failure)
    _state.update { it.copy(problem = Brain.explain(failure)) }
  }

  private companion object {
    const val IDLE_MILLIS = 90_000L
    const val FOLLOW_UP_MILLIS = 20_000L
    const val RETRY_FLOOR_MILLIS = 5_000L
    const val RETRY_CEILING_MILLIS = 60_000L
    const val MAX_LINES = 60
  }
}
