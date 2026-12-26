package com.wak.app

import org.junit.Assert.*
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.ByteArrayInputStream
import java.io.File
import java.io.InputStream
import java.security.MessageDigest

class SpeechTest {
    @get:Rule val temp = TemporaryFolder()

    private val content = ByteArray(300_000) { (it * 7).toByte() }
    private val sum = MessageDigest.getInstance("SHA-256").digest(content).joinToString("") { "%02x".format(it) }
    private fun model(sha: String = sum) = SpeechModel(File(temp.root, "speech"), "Test", "https://example.test/m", sha, content.size.toLong())

    @Test fun continuesABrokenDownloadAndChecksTheSum() {
        val m = model()
        val asked = mutableListOf<Long>()
        val broken: (String, Long) -> Pair<InputStream, Boolean> = { _, from -> asked += from; ByteArrayInputStream(content.copyOf(100_000)) to false }
        assertThrows(java.io.IOException::class.java) { m.download(broken) {} }
        assertFalse(m.ready); assertFalse(m.downloading)
        val seen = mutableListOf<Int>()
        m.download({ _, from -> asked += from; ByteArrayInputStream(content.copyOfRange(from.toInt(), content.size)) to true }) { seen += it }
        assertEquals(listOf(0L, 100_000L), asked)
        assertTrue(m.ready); assertArrayEquals(content, m.file.readBytes())
        assertEquals(100, seen.last()); assertEquals(seen.sorted(), seen)
        m.remove(); assertFalse(m.ready)
    }

    @Test fun serverWithoutResumeStartsAgain() {
        val m = model()
        assertThrows(java.io.IOException::class.java) { m.download({ _, _ -> ByteArrayInputStream(content.copyOf(5_000)) to false }) {} }
        m.download({ _, _ -> ByteArrayInputStream(content) to false }) {}
        assertArrayEquals(content, m.file.readBytes())
    }

    @Test fun wrongOrTooLongFileIsThrownAway() {
        val m = model("0".repeat(64))
        assertThrows(SpeechModel.Broken::class.java) { m.download({ _, _ -> ByteArrayInputStream(content) to false }) {} }
        assertThrows(SpeechModel.Broken::class.java) { m.download({ _, _ -> ByteArrayInputStream(content + 1) to false }) {} }
        assertFalse(m.ready); assertEquals(0, m.file.parentFile!!.listFiles()!!.size)
    }

    @Test fun quickFileReplacesTheDownloadedOneOnlyWhenComplete() {
        val folder = File(temp.root, "speech")
        fun fresh() = SpeechModel(folder, "Test", "https://example.test/m", sum, content.size.toLong(), 5)
        val m = fresh()
        m.download({ _, _ -> ByteArrayInputStream(content) to false }) {}
        assertTrue(m.needsWork)
        assertEquals("failed: the downloaded file does the job", m.file, m.prepare { _, to -> to.writeText("abc"); false })
        assertTrue(m.ready && m.file.exists()); assertFalse("not tried again and again", m.needsWork)
        val again = fresh()
        assertEquals("wrong size", again.file, again.prepare { _, to -> to.writeText("abc"); true })
        val third = fresh()
        val quick = third.prepare { from, to -> assertTrue(from.exists()); to.writeText("12345"); true }
        assertEquals("12345", quick.readText()); assertFalse(third.file.exists()); assertTrue(third.ready)
        assertEquals(quick, third.prepare { _, _ -> fail("already done"); false })
        assertEquals(1, folder.listFiles()!!.size)
        third.remove(); assertFalse(third.ready); assertEquals(0, folder.listFiles()!!.size)
    }

    @Test fun oneModelDoesNotTouchTheOther() {
        val folder = File(temp.root, "speech")
        val a = model(); val b = SpeechModel(folder, "B", "https://example.test/b", "1" + sum.drop(1), content.size.toLong())
        a.download({ _, _ -> ByteArrayInputStream(content) to false }) {}
        assertThrows(SpeechModel.Broken::class.java) { b.download({ _, _ -> ByteArrayInputStream(content) to false }) {} }
        b.remove()
        assertTrue(a.ready)
    }

    private fun tone(level: Int, samples: Int = 16_000) = ByteArray(samples * 2).also {
        for (i in 0 until samples) { val v = (Math.sin(i / 5.0) * level).toInt(); it[i * 2] = v.toByte(); it[i * 2 + 1] = (v shr 8).toByte() }
    }

    @Test fun silenceIsNotGivenToTheModel() {
        assertFalse(SpeechToText.hasSound(ByteArray(32_000)))
        assertFalse(SpeechToText.hasSound(tone(20)))
        assertTrue(SpeechToText.hasSound(tone(400)))
        assertFalse(SpeechToText.hasSound(ByteArray(0)))
    }

    @Test fun textIsCleaned() {
        assertEquals("Będę o piątej.", SpeechToText.tidy("  Będę  o piątej. Napisy stworzone przez społeczność Amara.org".toByteArray()))
        val cut = "Zażółć".toByteArray().dropLast(1).toByteArray()
        assertEquals("Zażół", SpeechToText.tidy(cut))
    }

    @Test fun bigModelNeedsABigPhone() {
        assertFalse(SpeechToText.bigEnough(3_900_000_000L))
        assertTrue(SpeechToText.bigEnough(5_600_000_000L)) // what Android reports on a 6 GB phone
    }

    @Test fun memoryIsRefusedOnlyWhenItMatters() {
        val exact = 574_041_195L; val fast = 190_085_487L; val gb = 1_000_000_000L
        // the owner's phone: enough in reality, refused by 1.1.20 and 1.1.21 below 1.65 GB
        assertTrue(SpeechToText.enough(11 * gb, 12 * gb / 10, false, exact))
        assertTrue(SpeechToText.enough(11 * gb, 7 * gb / 10, true, exact))
        assertFalse(SpeechToText.enough(11 * gb, 3 * gb / 10, true, exact))
        // small phones keep a reserve
        assertFalse(SpeechToText.enough(39 * gb / 10, 12 * gb / 10, false, exact))
        assertTrue(SpeechToText.enough(39 * gb / 10, 12 * gb / 10, false, fast))
        assertFalse(SpeechToText.enough(39 * gb / 10, 12 * gb / 10, true, fast))
    }

    @Test fun asManyThreadsAsGoodCores() {
        fun phone(vararg speeds: Int) = temp.newFolder().also { root ->
            speeds.forEachIndexed { i, v -> File(root, "cpu$i/cpufreq").apply { mkdirs() }.let { File(it, "cpuinfo_max_freq").writeText("$v\n") } }
        }
        assertEquals(4, SpeechToText.threads(phone(2000, 2000, 2000, 2800, 2800, 2800, 2800, 3360), 8))
        assertEquals(4, SpeechToText.threads(phone(3530, 3530, 3530, 3530, 3530, 3530, 4470, 4470), 8))
        assertEquals(2, SpeechToText.threads(phone(1700, 1700, 1700, 1700, 1700, 1700, 2700, 2700), 8))
        assertEquals(2, SpeechToText.threads(File(temp.root, "none"), 2))
        assertEquals(1, SpeechToText.threads(File(temp.root, "none"), 1))
        assertEquals(4, SpeechToText.threads(File(temp.root, "none"), 8))
    }
}
