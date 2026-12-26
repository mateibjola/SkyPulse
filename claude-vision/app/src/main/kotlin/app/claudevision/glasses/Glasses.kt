package app.claudevision.glasses

import android.graphics.Bitmap
import android.graphics.ImageDecoder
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
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.speech.addSpeech
import com.meta.wearable.dat.speech.types.SpeechState
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.roundToInt
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancelChildren
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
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
   * which throws. [onHeard] gets each finished phrase.
   */
  suspend fun listen(onReady: () -> Unit, onHeard: (String) -> Unit): Nothing = coroutineScope {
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
      current.state.first { it == DeviceSessionState.STOPPED }
      throw GlassesException(problem?.description ?: "The glasses disconnected.")
    } finally {
      session = null
      coroutineContext.cancelChildren()
      current.stop()
    }
  }

  /** Speech recognition stops by itself now and then, notably around a photo. Start it again. */
  private suspend fun keepHearing(
      session: DeviceSession,
      onReady: () -> Unit,
      onHeard: (String) -> Unit,
  ) = coroutineScope {
    val speech = session.addSpeech().orThrow()
    launch(start = CoroutineStart.UNDISPATCHED) {
      speech.transcriptions.collect { result ->
        if (result != null && result.isFinal && result.text.isNotBlank()) onHeard(result.text)
      }
    }
    var failures = 0
    while (true) {
      camera.withLock {} // Never restart in the middle of a photo.
      speech.start()
      val hearing =
          withTimeoutOrNull(SPEECH_MILLIS) { speech.state.first { it == SpeechState.STARTED } }
      if (hearing != null) {
        failures = 0
        onReady()
        speech.state.first { it == SpeechState.STOPPED }
      } else if (++failures == SPEECH_ATTEMPTS) {
        val reason = speech.errors.value?.description ?: "no answer from the glasses"
        throw GlassesException("The glasses can't recognise speech: $reason")
      }
      delay(RETRY_MILLIS)
    }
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
    const val CONNECT_MILLIS = 30_000L
    const val SPEECH_MILLIS = 10_000L
    const val SPEECH_ATTEMPTS = 4
    const val RETRY_MILLIS = 750L
    const val PHOTO_MILLIS = 20_000L
    const val LONGEST_SIDE = 1568f

    // A photo needs a running video stream, so run the smallest one there is.
    val LOW_POWER =
        StreamConfiguration(videoQuality = VideoQuality.LOW, frameRate = 7, compressVideo = true)

    fun <T, E : DatError> DatResult<T, E>.orThrow(): T =
        fold(onSuccess = { it }, onFailure = { error, _ -> throw GlassesException(error.description) })
  }
}
