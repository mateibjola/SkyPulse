package app.claudevision.glasses

import android.app.Application
import androidx.annotation.VisibleForTesting
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.types.WearablesError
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

  /** Starts Meta's SDK, unless it is running already, and returns what went wrong if it can't. */
  fun startSdk(): String? {
    if (heyMeta != null) return null
    var problem: String? = null
    Wearables.initialize(this).onFailure { error, _ ->
      if (error != WearablesError.ALREADY_INITIALIZED) problem = error.description
    }
    if (problem == null) heyMeta = scope.launch { answerHeyMeta { assistant.start() } }
    return problem
  }
}
