package app.claudevision.glasses

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts.RequestPermission
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.net.toUri
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import androidx.lifecycle.withResumed
import app.claudevision.brain.Brain
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.core.types.RegistrationState
import com.meta.wearable.dat.core.voiceinvocations.isVoiceInvocationsIntent
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull

/** What still has to happen before the first conversation. */
data class Setup(
    val bluetooth: Boolean = false,
    val connected: Boolean = false,
    val microphone: Boolean = false,
    val camera: Boolean = false,
    val key: Boolean = false,
    val checkingKey: Boolean = false,
    val changingKey: Boolean = false,
    val problem: String? = null,
) {
  val done = bluetooth && connected && microphone && camera && key
}

class MainActivity : ComponentActivity() {
  private val app by lazy { application as ClaudeVisionApp }
  private val sdkReady = CompletableDeferred<Unit>()
  private var setup by mutableStateOf(Setup())
  private var alwaysOn by mutableStateOf(false)

  private val askBluetooth = registerForActivityResult(RequestPermission()) { startSdk() }
  private val askNotifications = registerForActivityResult(RequestPermission()) {}
  private val askGlasses =
      registerForActivityResult(Wearables.RequestPermissionContract()) { result ->
        result.onFailure { error, _ -> setup = setup.copy(problem = error.description) }
        lifecycleScope.launch { refreshPermissions() }
      }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    alwaysOn = app.settings.alwaysOn
    setup = setup.copy(key = app.settings.apiKey != null)

    // Meta's SDK decides which glasses exist when it starts, and finds none without Bluetooth.
    if (granted(Manifest.permission.BLUETOOTH_CONNECT)) startSdk()
    else askBluetooth.launch(Manifest.permission.BLUETOOTH_CONNECT)

    if (savedInstanceState == null) startIfAskedByVoice(intent)
    setContent {
      Screen(
          state = app.assistant.state,
          setup = setup,
          alwaysOn = alwaysOn,
          onStart = { app.assistant.start() },
          onStop = { app.assistant.stop() },
          onAlwaysOn = {
            app.settings.alwaysOn = it
            alwaysOn = it
          },
          onBluetooth = { askBluetooth.launch(Manifest.permission.BLUETOOTH_CONNECT) },
          onConnect = {
            setup = setup.copy(problem = null)
            Wearables.startRegistration(this)
          },
          onMicrophone = { askGlasses.launch(Permission.MICROPHONE) },
          onCamera = { askGlasses.launch(Permission.CAMERA) },
          onKey = ::saveKey,
          onChangeKey = { setup = setup.copy(changingKey = !setup.changingKey, problem = null) },
          onRemoveKey = {
            app.assistant.stop()
            app.settings.apiKey = null
            setup = setup.copy(key = false, changingKey = false, problem = null)
          },
          onGetKey = { open(KEYS_PAGE) },
          onDeveloperCenter = { open(DEVELOPER_CENTER) },
      )
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    startIfAskedByVoice(intent)
  }

  private fun startIfAskedByVoice(intent: Intent) {
    if (!isVoiceInvocationsIntent(intent)) return
    // The phone is probably locked in a pocket, and only a visible app may start its service.
    setShowWhenLocked(true)
    setTurnScreenOn(true)
    lifecycleScope.launch {
      sdkReady.await()
      withTimeoutOrNull(WAKE_MILLIS) { lifecycle.withResumed {} }
      app.assistant.start()
      // Once it's connected the service keeps it going, and the phone can lock again.
      app.assistant.state.first { it.phase != Phase.CONNECTING }
      setShowWhenLocked(false)
      setTurnScreenOn(false)
    }
  }

  private fun startSdk() {
    val allowed = granted(Manifest.permission.BLUETOOTH_CONNECT)
    setup = setup.copy(bluetooth = allowed)
    if (!allowed || sdkReady.isCompleted) return
    app.startSdk()?.let {
      // Nothing else in the SDK may be touched now, so hold setup at the step that retries this.
      setup = setup.copy(bluetooth = false, problem = it)
      return
    }
    sdkReady.complete(Unit)

    lifecycleScope.launch {
      Wearables.registrationErrorStream.collect { setup = setup.copy(problem = it.description) }
    }
    lifecycleScope.launch {
      repeatOnLifecycle(Lifecycle.State.RESUMED) {
        Wearables.registrationState.collect {
          setup = setup.copy(connected = it == RegistrationState.REGISTERED)
          refreshPermissions()
        }
      }
    }
    if (Build.VERSION.SDK_INT >= 33 && !granted(Manifest.permission.POST_NOTIFICATIONS)) {
      askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
  }

  private suspend fun refreshPermissions() {
    if (!setup.connected) return
    val microphone = has(Permission.MICROPHONE)
    val camera = has(Permission.CAMERA)
    setup = setup.copy(microphone = microphone, camera = camera)
  }

  private suspend fun has(permission: Permission) =
      Wearables.checkPermissionStatus(permission).getOrNull() == PermissionStatus.Granted

  private fun saveKey(key: String) {
    setup = setup.copy(checkingKey = true, problem = null)
    lifecycleScope.launch {
      try {
        // A real question, sent just as the glasses will send it, so that nothing is left to chance.
        Brain(Brain.client(key.trim())) { error("The glasses aren't connected yet.") }
            .ask("I'm testing the connection. Just say: ready.") {}
        app.settings.apiKey = key
        setup = setup.copy(key = true, checkingKey = false, changingKey = false)
      } catch (failure: Exception) {
        setup = setup.copy(checkingKey = false, problem = Brain.explain(failure))
      }
    }
  }

  private fun open(page: String) = startActivity(Intent(Intent.ACTION_VIEW, page.toUri()))

  private fun granted(permission: String) =
      checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

  private companion object {
    const val WAKE_MILLIS = 3_000L
    const val KEYS_PAGE = "https://platform.claude.com/settings/keys"
    const val DEVELOPER_CENTER = "https://wearables.developer.meta.com/"
  }
}
