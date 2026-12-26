package app.claudevision.glasses

import android.graphics.Bitmap
import android.graphics.ImageDecoder
import android.os.SystemClock
import com.meta.wearable.dat.camera.addCamera
import com.meta.wearable.dat.camera.removeCamera
import com.meta.wearable.dat.camera.types.PhotoData
import com.meta.wearable.dat.camera.types.StreamConfiguration
import com.meta.wearable.dat.camera.types.StreamState
import com.meta.wearable.dat.camera.types.VideoQuality
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.selectors.AutoDeviceSelector
import com.meta.wearable.dat.core.session.DeviceSession
import com.meta.wearable.dat.core.session.DeviceSessionState
import com.meta.wearable.dat.core.types.DatError
import com.meta.wearable.dat.core.types.DatResult
import com.meta.wearable.dat.core.types.DeviceSessionError
import com.meta.wearable.dat.core.types.LinkState
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.core.types.RegistrationState
import com.meta.wearable.dat.speech.Speech
import com.meta.wearable.dat.speech.addSpeech
import com.meta.wearable.dat.speech.types.SpeechState
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.roundToInt
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.cancelChildren
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.merge
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull

class GlassesException(message: String) : Exception(message)

/** The glasses' ears and eyes, over Meta's Device Access Toolkit. */
class Glasses {
  @Volatile private var session: DeviceSession? = null
  private val camera = Mutex()

  /**
   * Connects and listens until the glasses end the session (folded, out of range, flat battery),
   * which throws. [onHeard] gets each finished phrase. A tap on the glasses can pause them.
   */
  suspend fun listen(
      onReady: () -> Unit,
      onPaused: (Boolean) -> Unit,
      onHeard: (String) -> Unit,
  ): Nothing = coroutineScope {
    waitUntilReachable()
    val current = Wearables.createSession(AutoDeviceSelector()).orThrow()
    var problem: DeviceSessionError? = null
    try {
      launch(start = CoroutineStart.UNDISPATCHED) {
        // DWA_OUT_OF_STU_RANGE is only a suggestion to update.
        current.errors.collect { if (it != DeviceSessionError.DWA_OUT_OF_STU_RANGE) problem = it }
      }
      current.start()
      val state =
          withTimeoutOrNull(CONNECT_MILLIS) {
            current.state.first {
              it == DeviceSessionState.STARTED || it == DeviceSessionState.STOPPED
            }
          }
      if (state != DeviceSessionState.STARTED) {
        throw GlassesException(problem?.description ?: "The glasses didn't answer.")
      }
      session = current
      launch { keepHearing(current, onReady, onHeard) }
      current.state.first {
        onPaused(it == DeviceSessionState.PAUSED)
        it == DeviceSessionState.STOPPED
      }
      throw GlassesException(problem?.description ?: "The glasses disconnected.")
    } finally {
      session = null
      coroutineContext.cancelChildren()
      current.stop()
    }
  }

  /**
   * "Hey Meta" launches the app before its own link to the glasses is up, and a session can't be
   * opened until it is.
   */
  @OptIn(ExperimentalCoroutinesApi::class)
  private suspend fun waitUntilReachable() {
    withTimeoutOrNull(ARRIVE_MILLIS) {
      Wearables.registrationState.first { it == RegistrationState.REGISTERED }
      Wearables.devices
          .flatMapLatest { ids ->
            val pairs = ids.mapNotNull { Wearables.devicesMetadata[it] }
            if (pairs.isEmpty()) flowOf(false)
            else combine(pairs) { all -> all.any { it.linkState == LinkState.CONNECTED } }
          }
          .first { it }
    } ?: throw GlassesException("Your glasses aren't answering. Unfold them and bring them close.")
  }

  /** Speech recognition stops by itself now and then, notably around a photo. Start it again. */
  private suspend fun keepHearing(
      session: DeviceSession,
      onReady: () -> Unit,
      onHeard: (String) -> Unit,
  ) = coroutineScope {
    val speech = session.addSpeech().orThrow()
    var lastHeard = 0L
    launch(start = CoroutineStart.UNDISPATCHED) {
      speech.transcriptions.collect { result ->
        if (result == null) return@collect
        lastHeard = SystemClock.elapsedRealtime()
        if (result.isFinal && result.text.isNotBlank()) onHeard(result.text)
      }
    }
    var failures = 0
    while (true) {
      session.state.first { it == DeviceSessionState.STARTED } // It can't hear while paused.
      camera.withLock {} // Never restart in the middle of a photo.
      // Even when recognition ended by itself, start() does nothing until stop() has been called.
      speech.stop()
      withTimeoutOrNull(SPEECH_MILLIS) { speech.state.first { it == SpeechState.STOPPED } }
      speech.start()
      val began = SystemClock.elapsedRealtime()
      lastHeard = began
      val started =
          withTimeoutOrNull(SPEECH_MILLIS) { speech.state.first { it == SpeechState.STARTED } }
      if (started != null) {
        onReady()
        awaitDeafness(session, speech) { lastHeard }
      }
      if (session.state.value != DeviceSessionState.STARTED) continue
      if (started != null && SystemClock.elapsedRealtime() - began > STEADY_MILLIS) {
        failures = 0
      } else if (++failures == SPEECH_ATTEMPTS) {
        val reason = speech.errors.value?.description ?: "no answer from the glasses"
        throw GlassesException(
            "The glasses can't recognise speech ($reason). Check that Speech is turned on for " +
                "Claude Vision in Meta's Developer Center.")
      }
      delay(RETRY_MILLIS)
    }
  }

  /**
   * Returns once recognition has ended, or may have. When it ends with an error or just completes,
   * the SDK goes on reporting STARTED, and for completing there is no signal at all. So a long time
   * without a word counts too.
   */
  private suspend fun awaitDeafness(
      session: DeviceSession,
      speech: Speech,
      lastHeard: () -> Long,
  ) {
    var known = speech.errors.value // Left over from last time, until the SDK clears it.
    merge<Any?>(
            session.state.filter { it != DeviceSessionState.STARTED },
            speech.state.filter { it == SpeechState.STOPPED },
            speech.errors.filter { error ->
              val isNew = error != null && error != known
              if (error == null) known = null
              isNew
            },
            flow {
              while (true) {
                val left = lastHeard() + QUIET_MILLIS - SystemClock.elapsedRealtime()
                if (left <= 0) break
                delay(left)
              }
              emit(Unit)
            },
        )
        .first()
  }

  /** A JPEG of what the wearer sees. The camera is on only for as long as this takes. */
  suspend fun look(): ByteArray = camera.withLock {
    val current = session ?: throw GlassesException("The glasses aren't connected.")
    val allowed = Wearables.checkPermissionStatus(Permission.CAMERA).getOrNull()
    if (allowed != PermissionStatus.Granted) {
      throw GlassesException("The wearer hasn't allowed camera access in the Claude Vision app.")
    }
    val eye = current.addCamera(LOW_POWER).orThrow()
    try {
      withTimeoutOrNull(PHOTO_MILLIS) {
        eye.stream.start().orThrow()
        eye.stream.state.first { it == StreamState.STREAMING }
        toJpeg(eye.stream.capturePhoto().orThrow())
      } ?: throw GlassesException("The camera took too long.")
    } finally {
      eye.stop()
      current.removeCamera()
    }
  }

  private suspend fun toJpeg(photo: PhotoData): ByteArray =
      withContext(Dispatchers.Default) {
        val full =
            when (photo) {
              is PhotoData.Bitmap -> photo.bitmap
              is PhotoData.HEIC ->
                  ImageDecoder.decodeBitmap(ImageDecoder.createSource(photo.data)) { decoder, _, _
                    ->
                    decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                  }
            }
        val scale = LONGEST_SIDE / max(full.width, full.height)
        val sized =
            if (scale >= 1f) full
            else
                Bitmap.createScaledBitmap(
                    full,
                    (full.width * scale).roundToInt(),
                    (full.height * scale).roundToInt(),
                    true,
                )
        ByteArrayOutputStream()
            .also { sized.compress(Bitmap.CompressFormat.JPEG, 85, it) }
            .toByteArray()
      }

  private companion object {
    const val ARRIVE_MILLIS = 20_000L
    const val CONNECT_MILLIS = 30_000L
    const val SPEECH_MILLIS = 10_000L
    const val SPEECH_ATTEMPTS = 4
    const val RETRY_MILLIS = 750L
    const val STEADY_MILLIS = 5_000L
    const val QUIET_MILLIS = 60_000L
    const val PHOTO_MILLIS = 20_000L
    const val LONGEST_SIDE = 1568f

    // This way of taking a photo needs a running video stream, so run the smallest one there is.
    val LOW_POWER =
        StreamConfiguration(videoQuality = VideoQuality.LOW, frameRate = 7, compressVideo = true)

    fun <T, E : DatError> DatResult<T, E>.orThrow(): T =
        fold(onSuccess = { it }, onFailure = { error, _ -> throw GlassesException(error.description) })
  }
}
