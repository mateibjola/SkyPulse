package app.claudevision.glasses

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.withTimeoutOrNull

interface Voice : AutoCloseable {
  /** How long ago this voice stopped talking, or 0 while it still is. */
  val quietMillis: Long

  /** Queues [sentence] and returns at once. */
  suspend fun say(sentence: String)

  /** Waits until everything queued has been heard. */
  suspend fun finish()

  fun hush()
}

/** Speaks through whatever the phone is playing to, which is the glasses while they're worn. */
class PhoneVoice(context: Context) : Voice {
  private val audio = context.getSystemService(AudioManager::class.java)
  private val ready = CompletableDeferred<Boolean>()
  private val unfinished = MutableStateFlow(emptySet<String>())
  private var count = 0
  @Volatile private var quietSince = 0L

  override val quietMillis: Long
    get() = if (unfinished.value.isEmpty()) SystemClock.elapsedRealtime() - quietSince else 0

  private val attributes =
      AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
          .build()
  private val focus =
      AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
          .setAudioAttributes(attributes)
          .build()
  private val engine =
      TextToSpeech(context) { status -> ready.complete(status == TextToSpeech.SUCCESS) }

  override suspend fun say(sentence: String) {
    val works = withTimeoutOrNull(START_MILLIS) { ready.await() } ?: false
    if (!works) throw GlassesException("This phone has no text-to-speech voice installed.")
    if (count++ == 0) prepare()
    if (unfinished.value.isEmpty()) audio.requestAudioFocus(focus)
    val id = count.toString()
    unfinished.update { it + id }
    if (engine.speak(sentence, TextToSpeech.QUEUE_ADD, null, id) != TextToSpeech.SUCCESS) done(id)
  }

  override suspend fun finish() {
    unfinished.first { it.isEmpty() }
    audio.abandonAudioFocusRequest(focus)
  }

  override fun hush() {
    engine.stop()
    if (unfinished.value.isNotEmpty()) quietSince = SystemClock.elapsedRealtime()
    unfinished.value = emptySet()
    audio.abandonAudioFocusRequest(focus)
  }

  override fun close() {
    hush()
    engine.shutdown()
  }

  private fun prepare() {
    engine.setAudioAttributes(attributes)
    if (engine.setLanguage(Locale.getDefault()) < TextToSpeech.LANG_AVAILABLE) {
      engine.setLanguage(Locale.UK)
    }
    engine.setOnUtteranceProgressListener(
        object : UtteranceProgressListener() {
          override fun onStart(id: String) = Unit

          override fun onDone(id: String) = done(id)

          override fun onStop(id: String, interrupted: Boolean) = done(id)

          override fun onError(id: String, code: Int) = done(id)

          @Deprecated("Deprecated in Java") override fun onError(id: String) = done(id)
        })
  }

  private fun done(id: String) {
    quietSince = SystemClock.elapsedRealtime()
    unfinished.update { it - id }
  }

  private companion object {
    const val START_MILLIS = 10_000L
  }
}
