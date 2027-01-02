package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class CallIsolationExperimentTest {
    private class FakeProfile : CallIsolationProfile {
        var actual: Set<String> = setOf("https://old.example")
        val writes = mutableListOf<Set<String>>()
        var failEnable = false
        var failClear = false
        var readBackOverride: Set<String>? = null

        override fun read(): Set<String> = if (actual.isNotEmpty())
            readBackOverride ?: actual else actual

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
        assertEquals(setOf("https://web.whatsapp.com:443"), profile.actual)
        assertEquals(listOf(emptySet(), setOf("https://web.whatsapp.com:443")), profile.writes)
        experiment.close()
        assertTrue(profile.actual.isEmpty())
        assertEquals(CallIsolationStatus.OFF, experiment.status)
    }

    @Test fun unsupportedProviderDoesNotAttemptChanges() {
        assertEquals(CallIsolationStatus.UNAVAILABLE, CallIsolationExperiment(null).configure(true))
    }

    @Test fun chromiumDefaultPortAndEquivalentOriginAreAccepted() {
        for (returned in listOf("https://web.whatsapp.com:443", "https://web.whatsapp.com")) {
            val profile = FakeProfile().apply { readBackOverride = setOf(returned) }
            val experiment = CallIsolationExperiment(profile)
            assertEquals(CallIsolationStatus.ACTIVE, experiment.configure(true))
            assertEquals(setOf("https://web.whatsapp.com:443"), profile.actual)
            experiment.close()
            assertTrue(profile.actual.isEmpty())
        }
    }

    @Test fun failedEnableRollsBack() {
        val profile = FakeProfile().apply { failEnable = true }
        assertEquals(CallIsolationStatus.FAILED, CallIsolationExperiment(profile).configure(true))
        assertTrue(profile.actual.isEmpty())
    }

    @Test fun broaderOrDifferentOriginRulesRollBack() {
        for (returned in listOf(
            setOf("*"),
            setOf("https://*.whatsapp.com:443"),
            setOf("https://web.whatsapp.com:8443"),
            setOf("http://web.whatsapp.com:80"),
            setOf("https://web.whatsapp.com:443", "https://other.example"),
            emptySet()
        )) {
            val profile = FakeProfile().apply { readBackOverride = returned }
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
