package app.claudevision.brain

import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.databind.ObjectMapper
import java.util.concurrent.ConcurrentLinkedQueue
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import okhttp3.mockwebserver.SocketPolicy

/** A local stand-in for the Claude API that streams scripted replies and records what it was sent. */
class FakeClaude : AutoCloseable {
  private val json = ObjectMapper()
  private val replies = ConcurrentLinkedQueue<MockResponse>()
  val requests = mutableListOf<JsonNode>()
  val headers = mutableListOf<Map<String, String>>()
  private val server =
      MockWebServer().apply {
        dispatcher =
            object : Dispatcher() {
              override fun dispatch(request: RecordedRequest): MockResponse {
                if (request.path!!.startsWith("/v1/models")) return models()
                requests.add(json.readTree(request.body.readUtf8()))
                headers.add(request.headers.toMap())
                return replies.poll() ?: MockResponse().setResponseCode(500)
              }
            }
        start()
      }
  val url = server.url("/").toString().removeSuffix("/")

  /** Accepts the next question and then never answers it. */
  fun hang() {
    replies += MockResponse().setSocketPolicy(SocketPolicy.NO_RESPONSE)
  }

  fun fail(status: Int, message: String = "no") {
    val body = """{"type":"error","error":{"type":"x","message":"$message"}}"""
    replies += MockResponse().setResponseCode(status).setHeader("x-should-retry", "false")
        .setHeader("content-type", "application/json").setBody(body)
  }

  fun say(vararg deltas: String, stop: String = "end_turn", container: String? = null) =
      reply(stop, container = container, blocks = listOf(thinking(0)) + block(1, """{"type":"text","text":""}""",
          deltas.map { """{"type":"text_delta","text":${json.writeValueAsString(it)}}""" }))

  fun callLook(id: String) =
      reply("tool_use", listOf(thinking(0)) + block(1,
          """{"type":"tool_use","id":"$id","name":"look","input":{}}""",
          listOf("""{"type":"input_json_delta","partial_json":"{}"}""")))

  private fun thinking(index: Int) = block(index, """{"type":"thinking","thinking":"","signature":""}""",
      listOf("""{"type":"signature_delta","signature":"sig-$index"}""")).joinToString("")

  private fun block(index: Int, start: String, deltas: List<String>): List<String> =
      listOf(event("content_block_start", """"index":$index,"content_block":$start""")) +
          deltas.map { event("content_block_delta", """"index":$index,"delta":$it""") } +
          event("content_block_stop", """"index":$index""")

  private fun reply(stop: String, blocks: List<String>, container: String? = null) {
    val usage = """{"input_tokens":1,"output_tokens":1}"""
    val held = container?.let { ""","container":{"id":"$it","expires_at":"2030-01-01T00:00:00Z"}""" } ?: ""
    val body = event("message_start", """"message":{"id":"msg","type":"message","role":"assistant",
        "model":"m","content":[],"stop_reason":null,"stop_sequence":null,"usage":$usage}""") +
        blocks.joinToString("") +
        event("message_delta", """"delta":{"stop_reason":"$stop","stop_sequence":null$held},"usage":$usage""") +
        event("message_stop", null)
    replies += MockResponse().setHeader("content-type", "text/event-stream").setBody(body)
  }

  private fun event(type: String, fields: String?) =
      "event: $type\ndata: {\"type\":\"$type\"${fields?.let { ",${it.replace("\n", "")}" } ?: ""}}\n\n"

  private fun models(): MockResponse {
    fun model(id: String, created: String) =
        """{"type":"model","id":"$id","display_name":"$id","created_at":"$created",
        "max_input_tokens":1,"max_tokens":1}"""
    return MockResponse().setHeader("content-type", "application/json").setBody(
        """{"data":[${model("claude-haiku-new", "2030-01-01T00:00:00Z")},
        ${model("claude-opus-old", "2028-01-01T00:00:00Z")},
        ${model("claude-opus-new", "2029-01-01T00:00:00Z")}],
        "has_more":false,"first_id":"a","last_id":"b"}""")
  }

  override fun close() = server.shutdown()
}
