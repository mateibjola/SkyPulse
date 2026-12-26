package app.claudevision.glasses

import android.Manifest
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.SystemClock
import android.util.Base64
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import app.claudevision.brain.FakeClaude
import com.meta.wearable.dat.mockdevice.MockDeviceKit
import com.meta.wearable.dat.mockdevice.api.GlassesModel
import com.meta.wearable.dat.mockdevice.api.MockGlasses
import java.io.File
import java.util.concurrent.CopyOnWriteArrayList
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** The whole app against Meta's simulated glasses and a fake Claude. */
@RunWith(AndroidJUnit4::class)
class ConversationTest {
  private val instrumentation = InstrumentationRegistry.getInstrumentation()
  private val app = instrumentation.targetContext.applicationContext as ClaudeVisionApp
  private val kit = MockDeviceKit.getInstance(app)
  private val claude = FakeClaude()
  private val spoken = CopyOnWriteArrayList<String>()
  private lateinit var glasses: MockGlasses
  private lateinit var screen: ActivityScenario<MainActivity>

  private val voice =
      object : Voice {
        override val quietMillis = 2_000L

        override suspend fun say(sentence: String) {
          spoken += sentence
        }

        override suspend fun finish() = Unit

        override fun hush() = Unit

        override fun close() = Unit
      }

  @Before
  fun wearGlasses() {
    for (permission in
        listOf(Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.POST_NOTIFICATIONS)) {
      instrumentation.uiAutomation.grantRuntimePermission(app.packageName, permission)
    }
    kit.enable()
    glasses = kit.pairGlasses(GlassesModel.RAYBAN_META).getOrThrow()
    glasses.powerOn()
    glasses.unfold()
    glasses.don()
    glasses.services.camera.setCameraFeed(asset("view.mp4"))
    glasses.services.camera.setCapturedImage(asset("view.png"))
    app.settings.apiKey = "test-key"
    app.settings.alwaysOn = false
    app.assistant = Assistant(app, app.settings, claude.url) { voice }
    screen = ActivityScenario.launch(MainActivity::class.java)
  }

  @After
  fun takeOff() {
    app.assistant.stop()
    screen.close()
    kit.disable()
    claude.close()
    app.settings.apiKey = null
    app.settings.alwaysOn = false
  }

  @Test
  fun answersAboutWhatTheWearerSees() {
    claude.callLook("look-1")
    claude.say("That's a test card. ", "It has colour bars.")
    start()

    hear("what am I looking at")
    waitFor("the answer") { "It has colour bars." in spoken }
    assertEquals(
        listOf("I'm here.", "Let me look.", "That's a test card.", "It has colour bars."), spoken)

    val photo = claude.requests[1]["messages"].last().findValue("data").asText()
    val jpeg = Base64.decode(photo, Base64.DEFAULT)
    val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeByteArray(jpeg, 0, jpeg.size, size)
    assertEquals("image/jpeg", size.outMimeType)
    assertTrue("${size.outWidth}x${size.outHeight}", size.outWidth > 0 && size.outHeight > 0)

    // The glasses must still be listening after the camera has been used, but not to Claude.
    claude.say("You're welcome.")
    waitFor("listening again") { listening() }
    hear("that's a test card it has color bars")
    hear("thank you")
    waitFor("the second answer") { "You're welcome." in spoken }
    assertEquals("thank you", claude.requests.last()["messages"].last()["content"].asText())

    waitFor("listening again") { listening() }
    hear("goodbye")
    waitFor("the end") { app.assistant.state.value.phase == Phase.OFF }
    assertEquals("Bye.", spoken.last())
  }

  @Test
  fun alwaysOnAnswersOnlyToItsNameAndComesBackAfterADisconnect() {
    app.settings.alwaysOn = true
    claude.say("Noon.")
    start()

    hear("nice weather today")
    hear("Claude, what time is it")
    waitFor("the answer") { "Noon." in spoken }
    assertEquals(1, claude.requests.size)

    waitFor("listening again") { listening() }
    glasses.fold()
    waitFor("the glasses to drop") { app.assistant.state.value.phase == Phase.CONNECTING }
    glasses.unfold()
    glasses.don()
    waitFor("a reconnection") { listening() }
    claude.say("Still here.")
    hear("Claude, are you there")
    waitFor("the second answer") { "Still here." in spoken }
  }

  @Test
  fun hearsAgainAfterATapPausedTheGlasses() {
    start()
    glasses.services.captouch.tap()
    waitFor("the pause") { app.assistant.state.value.paused }
    glasses.services.captouch.tap()
    waitFor("the glasses to go on") { !app.assistant.state.value.paused && listening() }

    claude.say("Welcome back.")
    waitFor("the answer") {
      hear("are you there") // Again and again, because recognition restarts after a pause.
      Thread.sleep(1_000)
      "Welcome back." in spoken
    }
  }

  @Test
  fun hearsAgainAfterRecognitionEndsByItself() {
    app.settings.alwaysOn = true
    start()

    glasses.services.speech.simulateError(1, "recognizer died")
    claude.say("Back again.")
    waitFor("an answer after an error") {
      hear("Claude, are you there")
      Thread.sleep(1_000)
      "Back again." in spoken
    }

    waitFor("listening again") { listening() }
    glasses.services.speech.simulateCompletion()
    claude.say("Still here.")
    waitFor("an answer after it completed") {
      hear("Claude, can you still hear me")
      Thread.sleep(1_000)
      "Still here." in spoken
    }
  }

  @Test
  fun waitsForGlassesThatConnectLate() {
    glasses.powerOff()
    screen.onActivity { app.assistant.start() }
    Thread.sleep(2_000)
    assertEquals(Phase.CONNECTING, app.assistant.state.value.phase)
    assertNull(app.assistant.state.value.problem)

    glasses.powerOn()
    glasses.unfold()
    glasses.don()
    waitFor("the glasses to listen") { listening() }
  }

  @Test
  fun startsWhenTheWearerSaysHeyMeta() {
    waitFor("the app to answer to Hey Meta") { glasses.services.voiceInvocation.hasConnectedApps }
    glasses.services.voiceInvocation.simulateLaunchAppAction()
    waitFor("the glasses to listen") { listening() }
    assertEquals(listOf("I'm here."), spoken)
  }

  private fun start() {
    screen.onActivity { app.assistant.start() }
    waitFor("the glasses to listen") { listening() }
  }

  private fun listening() =
      app.assistant.state.value.phase == Phase.LISTENING && glasses.services.speech.isListening

  private fun hear(words: String) =
      glasses.services.speech.simulateTranscription(words, isFinal = true, confidence = 0.9f)

  private fun waitFor(what: String, condition: () -> Boolean) {
    val deadline = SystemClock.elapsedRealtime() + PATIENCE_MILLIS
    while (!condition()) {
      if (SystemClock.elapsedRealtime() > deadline) {
        throw AssertionError("Gave up waiting for $what. ${app.assistant.state.value}, said $spoken")
      }
      Thread.sleep(50)
    }
  }

  private fun asset(name: String): Uri {
    val file = File(app.cacheDir, name)
    instrumentation.context.assets.open(name).use { from -> file.outputStream().use(from::copyTo) }
    return Uri.fromFile(file)
  }

  private companion object {
    const val PATIENCE_MILLIS = 300_000L
  }
}
