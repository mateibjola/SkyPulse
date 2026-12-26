package app.claudevision.brain

import java.time.ZonedDateTime
import java.util.Base64
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BrainTest {
  private val claude = FakeClaude()
  private val events = mutableListOf<BrainEvent>()
  private var time = ZonedDateTime.parse("2030-05-01T09:00:00Z")
  private var photo: () -> ByteArray = { byteArrayOf(1, 2, 3) }
  private val brain = Brain(Brain.client("test-key", claude.url), { time }) { photo() }

  private fun ask(words: String) = runBlocking { brain.ask(words) { events += it } }

  private fun spoken() = events.filterIsInstance<BrainEvent.Say>().map { it.sentence }

  @After fun close() = claude.close()

  @Test
  fun `speaks sentence by sentence and sends a well formed request`() {
    claude.say("Hello th", "ere. It is 3", ".5 **degrees**. Bye")
    ask("hi")

    assertEquals(listOf("Hello there.", "It is 3.5 degrees.", "Bye"), spoken())
    val sent = claude.requests.single()
    assertEquals("claude-opus-new", sent["model"].asText())
    assertEquals("low", sent["output_config"]["effort"].asText())
    assertEquals("default", sent["fallbacks"].asText())
    assertTrue(sent["stream"].asBoolean())
    assertEquals(listOf("look", "web_search"), sent["tools"].map { it["name"].asText() })
    assertEquals("object", sent["tools"][0]["input_schema"]["type"].asText())
    assertTrue(sent["system"].asText().contains("2030"))
    val beta = claude.headers.single().entries.first { it.key.equals("anthropic-beta", true) }
    assertTrue(beta.value.contains("server-side-fallback-2026-07-01"))
  }

  @Test
  fun `takes a photo when Claude asks and shows it`() {
    claude.callLook("t1")
    claude.say("A red mug.")
    ask("what is this")

    assertEquals(listOf(BrainEvent.Looking, BrainEvent.Say("A red mug.")), events)
    val result = claude.requests[1]["messages"][2]["content"][0]
    assertEquals("t1", result["tool_use_id"].asText())
    assertEquals("image/jpeg", result["content"][0]["source"]["media_type"].asText())
    val sent = Base64.getDecoder().decode(result["content"][0]["source"]["data"].asText())
    assertEquals(listOf<Byte>(1, 2, 3), sent.toList())
  }

  @Test
  fun `tells Claude when the camera fails`() {
    photo = { error("glasses are folded") }
    claude.callLook("t1")
    claude.say("I couldn't see.")
    ask("what is this")

    val result = claude.requests[1]["messages"][2]["content"][0]
    assertTrue(result["is_error"].asBoolean())
    assertTrue(result["content"].asText().contains("glasses are folded"))
  }

  @Test
  fun `history only grows, thinking included`() {
    claude.say("One.")
    claude.say("Two.")
    ask("first")
    ask("second")

    val before = claude.requests[0]["messages"].toList()
    val after = claude.requests[1]["messages"].toList()
    assertEquals(before, after.take(before.size))
    assertEquals(listOf("user", "assistant", "user"), after.map { it["role"].asText() })
    assertEquals("sig-0", after[1]["content"][0]["signature"].asText())
    assertEquals(claude.requests[0]["system"], claude.requests[1]["system"])
  }

  @Test
  fun `refused and failed turns leave no trace`() {
    claude.say(stop = "refusal")
    ask("bad")
    claude.fail(400)
    assertTrue(runCatching { ask("broken") }.isFailure)
    claude.say("Fine.")
    ask("good")

    assertEquals(1, claude.requests.last()["messages"].size())
    assertEquals(listOf("Sorry, I can't help with that one.", "Fine."), spoken())
  }

  @Test
  fun `a long silence starts a new conversation`() {
    claude.say("One.")
    claude.say("Two.")
    ask("first")
    time = time.plusHours(1)
    ask("second")

    assertEquals(1, claude.requests[1]["messages"].size())
  }

  @Test
  fun `a rejected key is explained`() {
    claude.fail(401)
    val failure = runCatching { ask("hi") }.exceptionOrNull()!!
    assertEquals("Your Claude API key was rejected.", Brain.explain(failure))
  }

  @Test
  fun `an account without credit is caught before the first conversation`() {
    claude.fail(400, "Your credit balance is too low to access the Anthropic API.")
    val failure = runCatching { runBlocking { brain.check() } }.exceptionOrNull()!!
    assertEquals(
        "Your Claude API account is out of credit. Add some in the Claude Console.",
        Brain.explain(failure))
  }

  @Test
  fun `a paused search carries on in its container`() {
    claude.say("Let me see. ", stop = "pause_turn", container = "box-1")
    claude.say("It's sunny.")
    ask("what's the weather")

    assertEquals(null, claude.requests[0]["container"])
    assertEquals("box-1", claude.requests[1]["container"].asText())
    assertEquals(listOf("Let me see.", "It's sunny."), spoken())
  }

  @Test
  fun `stopping takes effect at once and isn't a failure`() = runBlocking {
    claude.hang()
    var failure: Throwable? = null
    val turn =
        launch(Dispatchers.IO) {
          try {
            brain.ask("hi") {}
          } catch (thrown: Throwable) {
            failure = thrown
          }
        }
    withTimeout(20_000) { while (claude.requests.isEmpty()) delay(10) }
    withTimeout(1_000) { turn.cancelAndJoin() }
    assertTrue("$failure", failure is CancellationException)

    claude.say("Fine.")
    ask("again")
    assertEquals(1, claude.requests.last()["messages"].size())
  }
}
