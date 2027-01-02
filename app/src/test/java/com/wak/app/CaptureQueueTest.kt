package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class CaptureQueueTest {
    private class Request(val name: String, vararg val needs: String)

    private val granted = mutableSetOf<String>()
    private val asked = mutableListOf<Set<String>>()
    private val log = mutableListOf<String>()
    private var later = 0
    private val queue = CaptureQueue<Request>(
        missing = { it.needs.toSet() - granted }, ask = { asked += it },
        grant = { r, after -> log += "yes ${r.name}${if (after) "" else " at once"}" },
        refuse = { r, why, _ -> log += "no ${r.name} $why" }, later = { later++ }
    )
    private val call = Request("call", "mic"); private val film = Request("film", "cam"); private val both = Request("both", "mic", "cam")

    private fun yes(vararg names: String) { granted += names; queue.answered(names.associateWith { true }) }

    @Test fun grantedBeforeNeedsNoQuestion() {
        granted += "mic"; queue.add(call)
        assertEquals(listOf("yes call at once"), log); assertTrue(asked.isEmpty())
    }

    /** Before: the empty answer counted as a yes, so the page got a device that Android then refused. */
    @Test fun emptyAnswerIsNotConsent() {
        queue.add(call); queue.answered(emptyMap())
        assertTrue(log.isEmpty()); assertEquals(1, later); assertEquals(1, asked.size)
        queue.resume(); queue.resume(); assertEquals("asked again once", 2, asked.size)
        yes("mic"); assertEquals(listOf("yes call"), log)
    }

    @Test fun emptyAnswerWithConsentGivenMeanwhile() {
        queue.add(call); granted += "mic"; queue.answered(emptyMap())
        assertEquals(listOf("yes call"), log); assertEquals(0, later)
    }

    @Test fun questionsDoNotRepeatForEver() {
        queue.add(call)
        repeat(3) { queue.answered(emptyMap()); queue.resume() }
        assertEquals(listOf("no call INTERRUPTED"), log); assertEquals(3, asked.size)
        queue.resume(); queue.add(call); assertEquals("a new request may ask again", 4, asked.size)
    }

    /** Before: the second request took the place of the first one, which never got an answer. */
    @Test fun everyRequestGetsItsAnswer() {
        queue.add(call); queue.add(film)
        assertEquals("one question at a time", listOf(setOf("mic")), asked)
        yes("mic"); assertEquals(listOf(setOf("mic"), setOf("cam")), asked)
        yes("cam"); assertEquals(listOf("yes call", "yes film"), log)
    }

    @Test fun sameQuestionIsAskedOnce() {
        queue.add(call); queue.add(both); queue.add(film)
        queue.answered(mapOf("mic" to false))
        assertEquals(listOf("no call REFUSED", "no both REFUSED"), log)
        assertEquals(listOf(setOf("mic"), setOf("cam")), asked)
        yes("cam"); assertEquals("yes film", log.last())
    }

    @Test fun partOfWhatWasAskedIsNotEnough() {
        queue.add(both); granted += "mic"; queue.answered(mapOf("mic" to true, "cam" to false))
        assertEquals(listOf("no both REFUSED"), log)
    }

    @Test fun withdrawnRequests() {
        queue.add(call); queue.add(film); queue.add(both)
        assertTrue(queue.cancel(call)); assertTrue(queue.cancel(both)); assertFalse(queue.cancel(both))
        assertEquals("the question is still on the screen", 1, asked.size)
        yes("mic"); assertEquals(2, asked.size)
        yes("cam"); assertEquals(listOf("yes film"), log)
        queue.add(Request("new", "x")); queue.answered(emptyMap()); val before = asked.size
        queue.resume(); assertEquals(before + 1, asked.size)
    }

    @Test fun withdrawnWhileWaitingToAskAgain() {
        queue.add(call); queue.add(film); queue.answered(emptyMap())
        assertTrue(queue.cancel(call)); assertEquals(listOf(setOf("mic"), setOf("cam")), asked)
        queue.resume(); assertEquals(2, asked.size); yes("cam"); assertEquals(listOf("yes film"), log)
    }
}
