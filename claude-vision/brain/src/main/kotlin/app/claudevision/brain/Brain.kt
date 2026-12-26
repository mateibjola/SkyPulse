package app.claudevision.brain

import com.anthropic.client.AnthropicClient
import com.anthropic.client.okhttp.AnthropicOkHttpClient
import com.anthropic.errors.AnthropicIoException
import com.anthropic.errors.AnthropicServiceException
import com.anthropic.errors.PermissionDeniedException
import com.anthropic.errors.RateLimitException
import com.anthropic.errors.UnauthorizedException
import com.anthropic.helpers.BetaMessageAccumulator
import com.anthropic.models.beta.AnthropicBeta
import com.anthropic.models.beta.messages.BetaBase64ImageSource
import com.anthropic.models.beta.messages.BetaCacheControlEphemeral
import com.anthropic.models.beta.messages.BetaContentBlockParam
import com.anthropic.models.beta.messages.BetaMessage
import com.anthropic.models.beta.messages.BetaMessageParam
import com.anthropic.models.beta.messages.BetaOutputConfig
import com.anthropic.models.beta.messages.BetaStopReason
import com.anthropic.models.beta.messages.BetaTool
import com.anthropic.models.beta.messages.BetaToolResultBlockParam
import com.anthropic.models.beta.messages.BetaToolUseBlock
import com.anthropic.models.beta.messages.BetaWebSearchTool20260318
import com.anthropic.models.beta.messages.MessageCreateParams
import java.time.Duration
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.util.Base64
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.runInterruptible

/** What Claude is doing while it answers, in the order it happens. */
sealed interface BrainEvent {
  /** A finished sentence, ready to be spoken. */
  data class Say(val sentence: String) : BrainEvent

  data object Looking : BrainEvent

  data object Searching : BrainEvent
}

/**
 * One conversation with Claude, in the cloud.
 *
 * Claude decides for itself when it needs to see: [look] is offered to it as a tool and must return
 * a JPEG from the glasses. Not thread-safe; ask one question at a time.
 */
class Brain(
    private val client: AnthropicClient,
    private val now: () -> ZonedDateTime = ZonedDateTime::now,
    private val look: suspend () -> ByteArray,
) {
  private var history: List<BetaMessageParam> = emptyList()
  private var lastTurn: ZonedDateTime? = null
  private var system: String = ""
  private var model: String? = null

  /** Checks the key and picks the newest Opus model. Worth calling early: it saves time later. */
  suspend fun prepare(): String = model ?: newestOpus().also { model = it }

  /** Fails unless Claude really answers. An account without credit can still list the models. */
  suspend fun check() {
    val hello =
        MessageCreateParams.builder().model(prepare()).maxTokens(16L).addUserMessage("Hi").build()
    offThread { client.beta().messages().create(hello) }
  }

  /**
   * Answers [words], calling [emit] as sentences arrive.
   *
   * A turn that fails, is refused or is cancelled leaves no trace in the conversation, so the next
   * question always starts from a history the API accepts.
   */
  suspend fun ask(words: String, emit: (BrainEvent) -> Unit) {
    val usingModel = prepare()
    startFreshIfStale()
    val turn = history.toMutableList()
    turn += BetaMessageParam.ofUser(words)
    var container: String? = null

    repeat(MAX_STEPS) {
      val message = stream(usingModel, turn, container, emit)
      container = message.container().map { it.id() }.orElse(container)
      val stop = message.stopReason().orElse(null)
      if (stop == BetaStopReason.REFUSAL) {
        emit(BrainEvent.Say("Sorry, I can't help with that one."))
        return
      }
      turn += message.toParam()
      val calls = message.content().mapNotNull { it.toolUse().orElse(null) }
      when {
        stop == BetaStopReason.TOOL_USE ->
            turn += BetaMessageParam.ofUserOfContentBlockParams(calls.map { answer(it, emit) })
        stop == BetaStopReason.PAUSE_TURN -> Unit
        else -> {
          // A call cut off by the token limit was never answered, and can't be sent back.
          if (calls.isEmpty()) {
            history = turn
            lastTurn = now()
          }
          return
        }
      }
    }
    emit(BrainEvent.Say("That took too many steps, so I stopped."))
  }

  private suspend fun stream(
      usingModel: String,
      messages: List<BetaMessageParam>,
      container: String?,
      emit: (BrainEvent) -> Unit,
  ): BetaMessage {
    val params =
        MessageCreateParams.builder()
            .model(usingModel)
            .maxTokens(MAX_TOKENS)
            .system(system)
            .messages(messages)
            .addTool(LOOK_TOOL)
            .addTool(BetaWebSearchTool20260318.builder().maxUses(3L).build())
            // Spoken answers: a quick reply beats a deep one.
            .outputConfig(BetaOutputConfig.builder().effort(BetaOutputConfig.Effort.LOW).build())
            .cacheControl(BetaCacheControlEphemeral.builder().build())
            // If a safety classifier declines, let the API retry on another Claude model.
            .addBeta(AnthropicBeta.SERVER_SIDE_FALLBACK_2026_07_01)
            .fallbacksDefault()
            // A search that was paused halfway carries on in the container it started in.
            .apply { container?.let { container(it) } }
            .build()

    return offThread {
      val whole = BetaMessageAccumulator.create()
      val sentences = Sentences { emit(BrainEvent.Say(it)) }
      client.beta().messages().createStreaming(params).use { response ->
        response.stream().forEach { event ->
          whole.accumulate(event)
          event.contentBlockStart().ifPresent { start ->
            start.contentBlock().serverToolUse().ifPresent {
              sentences.flush()
              emit(BrainEvent.Searching)
            }
          }
          event.contentBlockDelta().ifPresent { delta ->
            delta.delta().text().ifPresent { sentences.add(it.text()) }
          }
        }
      }
      sentences.flush()
      whole.message()
    }
  }

  private suspend fun answer(
      call: BetaToolUseBlock,
      emit: (BrainEvent) -> Unit,
  ): BetaContentBlockParam {
    val result = BetaToolResultBlockParam.builder().toolUseId(call.id())
    if (call.name() != LOOK) {
      return BetaContentBlockParam.ofToolResult(
          result.content("There is no tool called ${call.name()}.").isError(true).build())
    }
    emit(BrainEvent.Looking)
    try {
      val photo =
          BetaBase64ImageSource.builder()
              .mediaType(BetaBase64ImageSource.MediaType.IMAGE_JPEG)
              .data(Base64.getEncoder().encodeToString(look()))
              .build()
      result.contentOfBlocks(listOf(BetaToolResultBlockParam.Content.Block.ofImage(photo)))
    } catch (cancelled: CancellationException) {
      throw cancelled
    } catch (failure: Exception) {
      result.content("The photo failed: ${failure.message}").isError(true)
    }
    return BetaContentBlockParam.ofToolResult(result.build())
  }

  private suspend fun newestOpus(): String =
      offThread {
        client
            .models()
            .list()
            .data()
            .filter { it.id().startsWith("claude-opus") }
            .maxByOrNull { it.createdAt() }
            ?.id() ?: error("This API key has no access to a Claude Opus model.")
      }

  /** Runs [call] so that cancelling takes effect at once, even if the network is slow to let go. */
  private suspend fun <T> offThread(call: () -> T): T {
    val running = CoroutineScope(Dispatchers.IO).async { runInterruptible { call() } }
    try {
      return running.await()
    } finally {
      running.cancel()
    }
  }

  /** Old photos are paid for on every question, so a long silence starts a new conversation. */
  private fun startFreshIfStale() {
    val time = now()
    val last = lastTurn
    if (last != null && Duration.between(last, time) < STALE_AFTER) return
    history = emptyList()
    lastTurn = null
    val started = time.format(DateTimeFormatter.ofLocalizedDateTime(FormatStyle.FULL))
    system = "$INSTRUCTIONS\n\nThis conversation started on $started."
  }

  companion object {
    private const val LOOK = "look"
    private const val MAX_TOKENS = 16_000L
    private const val MAX_STEPS = 8
    private val STALE_AFTER = Duration.ofMinutes(30)

    private val INSTRUCTIONS =
        """
        You are Claude, talking with someone through their smart glasses. Everything you write is
        read aloud into their ear, and what they say reaches you through speech recognition, so
        expect the odd misheard word.

        Answer the way a sharp friend would in person: one to three short sentences unless they ask
        for more. Plain words only: no lists, markdown, links, emoji or headings. Write numbers and
        units the way they are said.

        Use the look tool whenever the answer depends on what is in front of them, such as "what is
        this?", "read that" or "which one should I pick?". Never guess at what they can see. Use web
        search for anything recent or that you are unsure of.
        """
            .trimIndent()

    private val LOOK_TOOL =
        BetaTool.builder()
            .name(LOOK)
            .description(
                "Takes a photo through the wearer's glasses, showing what they are looking at " +
                    "right now. Call it again if they have moved on to something else.")
            .inputSchema(BetaTool.InputSchema.builder().build())
            .eagerInputStreaming(true)
            .build()

    fun client(apiKey: String, baseUrl: String? = null): AnthropicClient =
        AnthropicOkHttpClient.builder()
            .apiKey(apiKey)
            .apply { baseUrl?.let(::baseUrl) }
            .timeout(Duration.ofMinutes(2))
            .build()

    /** A failure in words worth hearing. */
    fun explain(failure: Throwable): String =
        when (failure) {
          is UnauthorizedException -> "Your Claude API key was rejected."
          is PermissionDeniedException -> "Your Claude API key isn't allowed to do that."
          is RateLimitException -> "Claude's usage limit was reached. Try again in a minute."
          is AnthropicServiceException ->
              when {
                failure.statusCode() >= 500 -> "Claude is having trouble right now. Try again."
                isOutOfCredit(failure) ->
                    "Your Claude API account is out of credit. Add some in the Claude Console."
                else -> "Claude rejected the request. ${failure.apiMessage().orElse("")}".trim()
              }
          is AnthropicIoException -> "I can't reach Claude. Check your internet connection."
          else -> failure.message ?: "Something went wrong."
        }

    private fun isOutOfCredit(failure: AnthropicServiceException) =
        failure.statusCode() == 402 ||
            failure.apiMessage().orElse("").contains("credit balance", ignoreCase = true)
  }
}
