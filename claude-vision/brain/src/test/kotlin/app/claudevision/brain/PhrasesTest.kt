package app.claudevision.brain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class PhrasesTest {
  @Test
  fun `hears its name, even misspelt`() {
    assertEquals("what's this?", Phrases.afterName("Claude, what's this?"))
    assertEquals("what's this", Phrases.afterName("Hey cloud what's this"))
    assertEquals("", Phrases.afterName("Claude."))
    assertNull(Phrases.afterName("clouds look nice today"))
    assertNull(Phrases.afterName("I asked Claude about it"))
  }

  @Test
  fun `knows when to end and when to hush`() {
    assertTrue(Phrases.isGoodbye("Goodbye, Claude."))
    assertTrue(Phrases.isGoodbye("That's all"))
    assertFalse(Phrases.isGoodbye("how do you say goodbye in French"))
    assertTrue(Phrases.isHush("Claude, stop!"))
    assertFalse(Phrases.isHush("where is the bus stop"))
  }
}
