package app.claudevision.glasses

import android.app.Application
import androidx.annotation.VisibleForTesting
import com.meta.wearable.dat.core.Wearables
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

class ClaudeVisionApp : Application() {
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
  private var heyMeta: Job? = null

  val settings by lazy { Settings(this) }
  lateinit var assistant: Assistant
    @VisibleForTesting internal set

  override fun onCreate() {
    super.onCreate()
    assistant = Assistant(this, settings)
  }

  /** Starts Meta's SDK. Safe to repeat, though the SDK itself may only be started once. */
  fun startSdk(onProblem: (String) -> Unit) {
    if (heyMeta != null) return
    Wearables.initialize(this).onFailure { error, _ -> onProblem(error.description) }
    heyMeta = scope.launch { answerHeyMeta { assistant.start() } }
  }
}
