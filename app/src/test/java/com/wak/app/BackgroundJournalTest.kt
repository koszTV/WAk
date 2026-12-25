package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class BackgroundJournalTest {
    @Test fun reportsOnlyRealPausesOnce() {
        val gaps = GapTracker(60_000L)
        assertNull(gaps.beat(1_000L))
        assertNull(gaps.beat(11_000L))
        assertNull(gaps.beat(11_000L)) // the frozen page keeps repeating its last beat
        assertEquals(11_000L to 611_000L, gaps.beat(611_000L))
        assertNull(gaps.beat(615_000L))
        gaps.reset()
        assertNull(gaps.beat(9_000_000L))
    }

    @Test fun restartsNeverStopAndNeverSpin() {
        val plan = RetryPlan()
        assertEquals(listOf(15_000L, 60_000L, 300_000L, 900_000L, 900_000L), List(5) { plan.next() })
        plan.reset()
        assertEquals(15_000L, plan.next())
    }
}
