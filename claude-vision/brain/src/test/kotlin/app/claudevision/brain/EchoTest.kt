package app.claudevision.brain

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class EchoTest {
  private val echo =
      Echo().apply {
        said("That's likely a green jay.")
        said("It's common in south Texas, and it eats insects and fruit.")
      }

  @Test
  fun hearsItselfHoweverLateAndMisheard() {
    assertTrue(echo.isEcho("anything at all", 0))
    assertTrue(echo.isEcho("anything at all", 1_000))
    assertTrue(echo.isEcho("that's likely a green day", 2_000))
    assertTrue(echo.isEcho("Its common in South Texas and it eats insects and fruit", 7_000))
    assertTrue(echo.isEcho("a green jay it's common in south texas", 7_000))
    assertTrue(echo.isEcho("and fruit", 2_500))
  }

  @Test
  fun hearsTheWearer() {
    assertFalse(echo.isEcho("yes", 2_000))
    assertFalse(echo.isEcho("thank you", 2_000))
    assertFalse(echo.isEcho("what does it eat in the winter", 2_000))
    assertFalse(echo.isEcho("is it common in Mexico too", 3_000))
    assertFalse(echo.isEcho("why is it common in south Texas", 3_000))
    assertFalse(echo.isEcho("does it eat insects and fruit", 3_000))
    assertFalse(echo.isEcho("green jay", 5_000))
    assertFalse(echo.isEcho("Claude, is it common in south Texas", 2_000))
    assertFalse(echo.isEcho("is it common in south Texas", 9_000))
    assertFalse(Echo().isEcho("what is this", 2_000))
  }
}
