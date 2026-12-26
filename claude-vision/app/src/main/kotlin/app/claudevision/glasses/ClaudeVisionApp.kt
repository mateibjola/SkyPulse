package app.claudevision.glasses

import android.app.Application
import androidx.annotation.VisibleForTesting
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

  /** Call once Meta's SDK is up. */
  fun listenForHeyMeta() {
    if (heyMeta == null) heyMeta = scope.launch { answerHeyMeta { assistant.start() } }
  }
}
