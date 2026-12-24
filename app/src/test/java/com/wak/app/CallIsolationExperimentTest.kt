package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class CallIsolationExperimentTest {
    private class FakeProfile : CallIsolationProfile {
        var actual: Set<String> = setOf("https://old.example")
        val writes = mutableListOf<Set<String>>()
        var failEnable = false
        var failClear = false
        var wrongReadBack = false

        override fun read(): Set<String> = if (wrongReadBack && actual.isNotEmpty())
            setOf("*") else actual

        override fun write(origins: Set<String>) {
            writes.add(origins)
            if (origins.isEmpty() && failClear) throw IllegalStateException()
            actual = origins
            if (origins.isNotEmpty() && failEnable) throw IllegalStateException()
        }
    }

    @Test fun defaultClearsOldAllowlistAndNeverEnables() {
        val profile = FakeProfile()
        val experiment = CallIsolationExperiment(profile)
        assertEquals(CallIsolationStatus.OFF, experiment.configure(false))
        assertEquals(listOf(emptySet<String>()), profile.writes)
    }

    @Test fun optInAllowsOnlyExactWhatsAppOriginAndCloseResets() {
        val profile = FakeProfile()
        val experiment = CallIsolationExperiment(profile)
        assertEquals(CallIsolationStatus.ACTIVE, experiment.configure(true))
        assertEquals(setOf("https://web.whatsapp.com"), profile.actual)
        assertEquals(listOf(emptySet(), setOf("https://web.whatsapp.com")), profile.writes)
        experiment.close()
        assertTrue(profile.actual.isEmpty())
        assertEquals(CallIsolationStatus.OFF, experiment.status)
    }

    @Test fun unsupportedProviderDoesNotAttemptChanges() {
        assertEquals(CallIsolationStatus.UNAVAILABLE, CallIsolationExperiment(null).configure(true))
    }

    @Test fun failedOrMismatchedEnableRollsBack() {
        for (mismatch in listOf(false, true)) {
            val profile = FakeProfile().apply { failEnable = !mismatch; wrongReadBack = mismatch }
            val experiment = CallIsolationExperiment(profile)
            assertEquals(CallIsolationStatus.FAILED, experiment.configure(true))
            assertTrue(profile.actual.isEmpty())
        }
    }

    @Test fun unableToClearFailsClosed() {
        val profile = FakeProfile().apply { failClear = true }
        assertEquals(CallIsolationStatus.BLOCKED, CallIsolationExperiment(profile).configure(false))
    }
}
