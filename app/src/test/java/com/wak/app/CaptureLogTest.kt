package com.wak.app

import org.junit.Assert.*
import org.junit.Test

class CaptureLogTest {
    private var stored = ""
    private var now = 5_000L
    private fun log() = CaptureLog({ stored }, { stored = it }, { 1_700_000_000_000L }, { now })

    @Test fun saysWhatWhoWhyAndHowLongAfterOpening() {
        val log = log()
        log.appShown(); now += 800; log.pageLoaded(); now += 1_300
        log.refused(audio = true, video = false, who = CaptureLog.Who.ANDROID, code = "brak-zgody")
        val line = log.lines().single()
        assertTrue(line, Regex("""\d\d\.\d\d \d\d:\d\d:\d\d · mikrofon · odmówił: Android · brak-zgody · WAk otwarty od 2\.1 s, strona od 1\.3 s""").matches(line))
    }

    @Test fun eachReopeningCountsFromZero() {
        val log = log()
        log.appShown(); now += 60_000; log.appShown(); now += 400
        log.refused(audio = false, video = true, who = CaptureLog.Who.WAK, code = "inna-strona")
        assertTrue(log.lines().single().contains("kamera · odmówił: WAk · inna-strona · WAk otwarty od 0.4 s, strona od ?"))
    }

    @Test fun keepsNothingPrivateAndStaysShort() {
        val log = log()
        log.refused(audio = true, video = true, who = CaptureLog.Who.PAGE, code = "https://web.whatsapp.com/?x=48 600\nJan")
        assertEquals("one line", 1, log.lines().size)
        assertFalse(log.lines().single().contains("/") || log.lines().single().contains("web.whatsapp"))
        repeat(30) { log.refused(audio = true, video = false, who = CaptureLog.Who.ANDROID, code = "kod-$it") }
        assertEquals(CaptureLog.LIMIT, log.lines().size)
        assertTrue(log.lines().last().contains("kod-29"))
        assertEquals("kept after WAk is opened again", log.lines(), log().lines())
    }
}
