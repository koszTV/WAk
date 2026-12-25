package com.wak.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class CallMicMonitorTest {
    @Test fun oneRecordingIsNotAConflict() {
        val use = MicUse().after(1, false, listOf("rozmowa")).after(0, false, emptyList())
        assertFalse(use.conflict)
        assertEquals(0, use.now)
        assertEquals(1, use.most)
        assertEquals(listOf("rozmowa"), use.sources)
    }

    @Test fun onlySilencingIsAConflictAndIsRemembered() {
        assertFalse(MicUse().after(2, false, listOf("rozmowa", "mikrofon")).conflict)
        assertTrue(MicUse().after(2, true, listOf("rozmowa", "mikrofon")).after(0, false, emptyList()).conflict)
    }

    @Test fun conclusionNeverClaimsBeingHeard() {
        val verdict = CallDiagnosticsDialog.Companion::callVerdict
        assertTrue(verdict(false, null, false).contains("Zadzwoń"))
        assertTrue(verdict(false, "signal-present", true).contains("Jeśli rozmówca nie słyszał"))
        assertTrue(verdict(false, "signal-present", false).contains("nic nie wysyłał"))
        assertTrue(verdict(true, "signal-silent", true).contains("bez nagrywania ekranu"))
        assertFalse(verdict(false, "signal-silent", true).contains("nagrywania"))
        assertTrue(verdict(false, "cokolwiek", true).contains("Nie udało się"))
    }
}
