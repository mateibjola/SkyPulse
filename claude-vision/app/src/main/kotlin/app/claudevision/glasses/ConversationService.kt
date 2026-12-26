package app.claudevision.glasses

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

/** Keeps the conversation going with the phone locked in a pocket. */
class ConversationService : Service() {
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
  private val assistant by lazy { (application as ClaudeVisionApp).assistant }
  private val notifications by lazy { getSystemService(NotificationManager::class.java) }
  private var watching: Job? = null
  private var awake: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  @SuppressLint("WakelockTimeout") // Released in onDestroy, which follows the conversation's end.
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    notifications.createNotificationChannel(
        NotificationChannel(CHANNEL, "Conversation", NotificationManager.IMPORTANCE_LOW))
    try {
      startForeground(
          NOTIFICATION,
          notification(assistant.state.value.phase),
          ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE,
      )
    } catch (refused: Exception) {
      Log.w("ClaudeVision", "Can't stay on in the background", refused)
      stopSelf()
      return START_NOT_STICKY
    }
    if (intent?.action == STOP) assistant.stop()
    if (awake == null) {
      awake =
          getSystemService(PowerManager::class.java)
              .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ClaudeVision:conversation")
              .apply { acquire() }
    }
    if (watching == null) {
      watching = scope.launch {
        assistant.state.map { it.phase }.distinctUntilChanged().collect { phase ->
          if (phase == Phase.OFF) stopSelf()
          else notifications.notify(NOTIFICATION, notification(phase))
        }
      }
    }
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    scope.cancel()
    awake?.release()
    super.onDestroy()
  }

  private fun notification(phase: Phase): Notification {
    val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), flags)
    val stop = Intent(this, ConversationService::class.java).setAction(STOP)
    return NotificationCompat.Builder(this, CHANNEL)
        .setSmallIcon(R.drawable.ic_glasses)
        .setContentTitle("Claude is on your glasses")
        .setContentText(phase.label)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setContentIntent(open)
        .addAction(0, "Stop", PendingIntent.getService(this, 1, stop, flags))
        .build()
  }

  companion object {
    private const val CHANNEL = "conversation"
    private const val NOTIFICATION = 1
    private const val STOP = "app.claudevision.glasses.STOP"

    fun start(context: Context) {
      try {
        context.startForegroundService(Intent(context, ConversationService::class.java))
      } catch (refused: Exception) {
        // Android can refuse this from the background. The conversation still runs while it can.
        Log.w("ClaudeVision", "Can't stay on in the background", refused)
      }
    }
  }
}
