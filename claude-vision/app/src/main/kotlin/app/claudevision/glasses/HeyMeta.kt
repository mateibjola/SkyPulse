package app.claudevision.glasses

import android.util.Log
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.selectors.AutoDeviceSelector
import com.meta.wearable.dat.core.types.RegistrationState
import com.meta.wearable.dat.core.voiceinvocations.startVoiceInvocationsStream
import com.meta.wearable.dat.core.voiceinvocations.types.actions.LaunchApp
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** Answers "Hey Meta, start Claude Vision" for as long as the app is alive. */
suspend fun answerHeyMeta(onLaunch: () -> Unit) {
  var wait = 500L
  while (true) {
    Wearables.registrationState.first { it == RegistrationState.REGISTERED }
    Wearables.startVoiceInvocationsStream(AutoDeviceSelector()).use { stream ->
      coroutineScope {
        val answering =
            launch(start = CoroutineStart.UNDISPATCHED) {
              stream.invocations.collect { invocation ->
                if (invocation is LaunchApp) {
                  onLaunch()
                  // Meta AI says the app isn't responding unless it gets a reply.
                  invocation.responseHandle.sendSuccess(null)
                  wait = 500L
                }
              }
            }
        Log.i("ClaudeVision", "Hey Meta: ${stream.errors.first().description}")
        answering.cancel()
      }
    }
    delay(wait)
    wait = (wait * 2).coerceAtMost(30_000L)
  }
}
