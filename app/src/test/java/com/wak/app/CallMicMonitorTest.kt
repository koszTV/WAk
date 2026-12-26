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

    @Test fun bannerAndComparisonAreHonest() {
        assertTrue(CallDiagnosticsDialog.liveText("signal-present", 3000, false).contains("3000 B/s ✅"))
        assertTrue(CallDiagnosticsDialog.liveText("signal-zero", 0, true).let { it.contains("same zera") && it.contains("0 B/s ⚠️") && it.contains("wyciszył") })
        assertTrue(CallDiagnosticsDialog.compareVerdict("signal-present", "signal-zero").contains("bez obróbki"))
        assertTrue(CallDiagnosticsDialog.compareVerdict("signal-zero", "signal-present").contains("tylko z obróbką"))
        assertTrue(CallDiagnosticsDialog.liveText("signal-present", 900, false, listOf("track-ended", "running"), 40).let { it.contains("odczytuje: tak") && it.contains("40%") })
        assertTrue(CallDiagnosticsDialog.liveText("signal-present", 900, false, listOf("suspended"), 0).let { it.contains("wstrzymał") && !it.contains("puste") })
        assertTrue(CallDiagnosticsDialog.compareVerdict("signal-zero", "signal-zero").contains("w obu"))
        assertTrue(CallDiagnosticsDialog.compareVerdict("signal-silent", "signal-silent").contains("głośniej"))
    }

    @Test fun eachMicrophoneVariantSwitchesOnlyItsOwnFlag() {
        val script = "const autoMic = false; const rawMic = false; const systemMic = false;"
        assertEquals("const autoMic = true; const rawMic = false; const systemMic = false;", CallMic.AUTO.configure(script))
        assertEquals("const autoMic = false; const rawMic = true; const systemMic = false;", CallMic.RAW.configure(script))
        assertEquals("const autoMic = false; const rawMic = false; const systemMic = true;", CallMic.SYSTEM.configure(script))
        assertEquals(script, CallMic.WHATSAPP.configure(script))
    }

    @Test fun everydayBarAppearsOnlyForARealProblem() {
        assertFalse(CallDiagnosticsDialog.problem("signal-present", 3, false))
        assertFalse(CallDiagnosticsDialog.problem("signal-silent", 1, false))
        assertTrue(CallDiagnosticsDialog.problem("signal-silent", 2, false))
        assertTrue(CallDiagnosticsDialog.problem("signal-silent", 1, true))
        assertTrue(CallDiagnosticsDialog.problem("signal-zero", 1, false))
    }

    @Test fun missingTransmissionDataIsNotReportedAsNothingSent() {
        assertTrue(CallDiagnosticsDialog.callVerdict(false, "signal-present", null).contains("nie da się tu zmierzyć"))
        assertFalse(CallDiagnosticsDialog.liveText("signal-present", -1, false, listOf("running")).contains("Wysyłanie"))
    }
}
