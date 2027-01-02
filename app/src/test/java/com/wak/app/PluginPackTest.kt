package com.wak.app

import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayInputStream

class PluginPackTest {
    @Test fun boundedReadRejectsOversize() {
        assertArrayEquals(byteArrayOf(1, 2), PluginPackRepository.readBounded(ByteArrayInputStream(byteArrayOf(1,2)), 2))
        assertThrows(IllegalArgumentException::class.java) {
            PluginPackRepository.readBounded(ByteArrayInputStream(byteArrayOf(1,2,3)), 2)
        }
    }

    @Test fun packSavedForAnotherApkIsIgnored() {
        assertTrue(PluginPackRepository.savedForApk(11L, 11L))
        assertFalse(PluginPackRepository.savedForApk(0L, 11L)) // saved before 1.1.9, from main
        assertFalse(PluginPackRepository.savedForApk(11L, 12L))
    }

    @Test fun packFingerprintDependsOnCatalogAndCodeNotRevision() {
        fun pack(revision: String?, content: String, catalog: String) = PluginPack(
            revision, catalog.toByteArray(), listOf(PackPlugin("a.js","A","",true,false,content.toByteArray()))
        )
        val base = pack(null,"abc","catalog").fingerprint
        assertEquals(base, pack("a".repeat(40),"abc","catalog").fingerprint)
        assertNotEquals(base, pack(null,"abcd","catalog").fingerprint)
        assertNotEquals(base, pack(null,"abc","another catalog").fingerprint)
    }

    // ------------------------------------------------------------ signed list of scripts

    private fun keys() = java.security.KeyPairGenerator.getInstance("RSA").apply { initialize(2048) }.generateKeyPair()
    private val sha = "b".repeat(64)
    private fun list(serial: Long = 100, apk: Long = 25, minApk: Long = 25, file: String = "a.js") =
        """{"format":1,"revision":"${"a".repeat(40)}","serial":$serial,"apk":$apk,"minApk":$minApk,"files":{"List.json":"$sha","$file":"$sha"}}"""
    private fun envelope(data: String, key: java.security.PrivateKey, purpose: String = PackIndex.PURPOSE): ByteArray {
        val sig = java.security.Signature.getInstance("SHA256withRSA").run { initSign(key); update((purpose + data).toByteArray()); sign() }
        val b64 = java.util.Base64.getEncoder()
        return """{"data":"${b64.encodeToString(data.toByteArray())}","sig":"${b64.encodeToString(sig)}"}""".toByteArray()
    }

    @Test fun onlyTheOwnersSignatureOpensAPack() {
        val mine = keys(); val stranger = keys()
        assertEquals(sha, PackIndex.open(envelope(list(), mine.private), listOf(mine.public)).files["a.js"])
        assertThrows(IllegalArgumentException::class.java) { PackIndex.open(envelope(list(), stranger.private), listOf(mine.public)) }
        assertThrows(IllegalArgumentException::class.java) { PackIndex.open(envelope(list(), mine.private), emptyList()) }
        // the same key signs APKs; such a signature must not pass for a pack
        assertThrows(IllegalArgumentException::class.java) { PackIndex.open(envelope(list(), mine.private, ""), listOf(mine.public)) }
        // a changed list with the old signature
        val good = org.json.JSONObject(String(envelope(list(), mine.private)))
        val forged = good.put("data", java.util.Base64.getEncoder().encodeToString(list(serial = 101).toByteArray())).toString().toByteArray()
        assertThrows(IllegalArgumentException::class.java) { PackIndex.open(forged, listOf(mine.public)) }
        assertThrows(IllegalArgumentException::class.java) { PackIndex.open(envelope(list(file = "../a.js"), mine.private), listOf(mine.public)) }
    }

    @Test fun oldPacksAndPacksForNewerAppsAreRefused() {
        fun index(serial: Long, apk: Long, minApk: Long) = PackIndex("a".repeat(40), serial, apk, minApk, emptyMap())
        index(100, 25, 25).requireFor(25, 100)
        index(100, 27, 25).requireFor(25, 90)
        assertThrows(IllegalArgumentException::class.java) { index(99, 25, 25).requireFor(25, 100) }
        assertThrows(IllegalArgumentException::class.java) { index(100, 24, 24).requireFor(25, 0) }
        assertThrows(IllegalArgumentException::class.java) { index(100, 27, 26).requireFor(25, 0) }
    }

    /** The real delivery script with a disposable key, opened by the code of the app. */
    @Test fun packSignedByTheDeliveryScriptIsAccepted() {
        val root = java.io.File("..").canonicalFile
        val dir = java.nio.file.Files.createTempDirectory("wak-pack").toFile()
        try {
            val run = ProcessBuilder("bash", "$root/scripts/pack-fixture.sh", dir.path).redirectErrorStream(true).start()
            val said = run.inputStream.bufferedReader().readText()
            assertEquals(said, 0, run.waitFor())
            val key = java.security.cert.CertificateFactory.getInstance("X.509").generateCertificate(java.io.File(dir, "cert.der").inputStream()).publicKey
            val index = PackIndex.open(java.io.File(dir, "pack.json").readBytes(), listOf(key))
            assertTrue(index.files.size > 20 && index.apk >= 25 && index.serial > 1_700_000_000L)
            for ((name, sum) in index.files) assertEquals(name, PluginPackRepository.sha256(java.io.File(root, "plugins/$name").readBytes()), sum)
        } finally { dir.deleteRecursively() }
    }

    // ------------------------------------------------------------ one add-on at a time

    @Test fun everyAddonHasAFolderInTheHub() {
        assertEquals("Wygląd", entry("theme-studio.js", "1").category)
        assertEquals("the list decides", "Narzędzia", entry("theme-studio.js", "1").copy(group = "Narzędzia").category)
        assertEquals("Inne", entry("unknown.js", "1").category)
    }

    private fun entry(file: String, code: String, optional: Boolean = true, version: String = "1") = PackPlugin(file, file, "", true, optional, code.toByteArray(),
        version = version, item = """{"file":"$file","name":"$file","version":"$version","optional":$optional}""")
    private fun packOf(vararg e: PackPlugin, revision: String? = null) = PluginPack(revision, "[]".toByteArray(), e.toList())
    private fun PluginPack.codes() = entries.map { it.file + "=" + it.code }

    @Test fun addonsAreUpdatedOneByOneAndTheBaseTogether() {
        val now = packOf(entry("base1.js", "1", false), entry("base2.js", "1", false), entry("voice.js", "1"), entry("theme.js", "1"), entry("gone.js", "1"))
        val next = packOf(entry("base1.js", "2", false), entry("base2.js", "1", false), entry("base3.js", "1", false), entry("voice.js", "2", version = "2"), entry("theme.js", "1"), entry("notes.js", "1"), revision = "c".repeat(40))
        val news = now.news(next)
        assertTrue(news.base); assertEquals(listOf("voice.js", "notes.js"), news.addons.map { it.file }); assertEquals(setOf("gone.js"), news.gone); assertEquals(4, news.count)

        val voice = now.with(next, setOf("voice.js"), false)
        assertEquals(listOf("base1.js=1", "base2.js=1", "voice.js=2", "theme.js=1", "gone.js=1"), voice.codes())
        assertEquals(3, voice.news(next).count)
        assertEquals("the list that is stored matches the scripts", voice.entries.map { it.file }, org.json.JSONArray(String(voice.catalog)).let { a -> (0 until a.length()).map { a.getJSONObject(it).getString("file") } })

        val base = now.with(next, emptySet(), true)
        assertEquals(listOf("base1.js=2", "base2.js=1", "base3.js=1", "voice.js=1", "theme.js=1", "gone.js=1"), base.codes())

        val all = now.with(next, news.addons.map { it.file }.toSet() + news.gone, true)
        assertEquals(next.codes(), all.codes()); assertEquals(0, all.news(next).count)
    }

    @Test fun dotCountsOnlyWhatIsOnThePhone() {
        val now = packOf(entry("base1.js", "1", false), entry("base2.js", "1", false), entry("voice.js", "1"), entry("theme.js", "1"), entry("mine.js", "1"))
        fun list(vararg code: Pair<String, String>, apk: Long = 28, minApk: Long = 25) = PackIndex("a".repeat(40), 100, apk, minApk, code.associate { (f, c) -> f to PluginPackRepository.sha256(c.toByteArray()) })
        val same = arrayOf("base1.js" to "1", "base2.js" to "1", "voice.js" to "1", "theme.js" to "1")
        fun count(index: PackIndex) = PluginPackRepository.waiting(now, index, 28)
        assertEquals("nothing new; an add-on that nobody installed does not count", 0, count(list(*same, "extra.js" to "1", "List.json" to "x")))
        assertEquals("both basic scripts are one update", 2, count(list("base1.js" to "2", "base2.js" to "2", "voice.js" to "2", "theme.js" to "1")))
        assertEquals("this APK is newer than the list", 0, count(list("voice.js" to "2", apk = 27)))
        assertEquals("a new APK is needed", 1, count(list(*same, apk = 30, minApk = 29)))
    }

    @Test fun asksAboutUpdatesEveryFiveMinutes() {
        val minute = 60_000L
        assertEquals("at once after the start", 0L, PluginPackRepository.newsWait(10 * minute, 0L))
        assertEquals(3 * minute, PluginPackRepository.newsWait(12 * minute, 10 * minute))
        assertEquals(0L, PluginPackRepository.newsWait(15 * minute, 10 * minute))
        assertEquals("long in the background: now", 0L, PluginPackRepository.newsWait(500 * minute, 10 * minute))
        assertEquals("no internet: a minute, also just after the phone starts", minute, PluginPackRepository.newsWait(2 * minute, 2 * minute - PluginPackRepository.NEWS_EVERY + minute))
    }

    @Test fun storageOfAddons() {
        val dir = java.nio.file.Files.createTempDirectory("wak-store").toFile()
        try {
            val store = PluginStorage(dir)
            for (bad in listOf("", "../x", "A", "x/y", "a".repeat(41))) { assertFalse(bad, store.set(bad, "x")); assertEquals("", store.get(bad)) }
            assertEquals("", store.get("chat-notes"))
        } finally { dir.deleteRecursively() }
    }

    @Test fun addonsShareOneLimit() {
        val now = mapOf("a.json" to 60L, "b.json" to 30L, "b.json.bak" to 30L)
        assertTrue(PluginStorage.fits(now, "c.json", 0L, 120L))
        assertFalse("all files count", PluginStorage.fits(now, "c.json", 1L, 120L))
        assertTrue("the copy of the same file does not", PluginStorage.fits(now, "b.json", 60L, 120L))
        assertFalse(PluginStorage.fits(now, "b.json", 61L, 120L))
        assertTrue("a full store can be tidied up", PluginStorage.fits(now, "a.json", 59L, 50L))
        assertFalse(PluginStorage.fits(now, "a.json", 61L, 50L))
    }

    @Test fun bridgeKeyStaysInsideFunctions() {
        val names = PageBridge.methods(MainActivity.WakBridge::class.java)
        assertTrue(names.containsAll(listOf("toast", "storeGet", "storeSet", "saveBase64File", "setOverlayOpen", "callSpeaker", "speechAudioHint", "tilt", "hubTools")))
        for (m in MainActivity.WakBridge::class.java.declaredMethods) if (m.name in names) assertEquals("${m.name} must take the key first", String::class.java, m.parameterTypes.firstOrNull())
        val script = PageBridge.script("k\"ey", names)
        assertTrue(script.contains("location.origin !== \"https://web.whatsapp.com\"")); assertTrue(script.contains("key = \"k\\\"ey\""))
    }

    @Test fun picturesOnlyFromWhatsAppAndOneNotificationPerChat() {
        assertTrue(AvatarStore.allowed("https://pps.whatsapp.net/v/t61/1.jpg?oh=1&oe=2"))
        assertTrue(AvatarStore.allowed("https://media-waw1-1.cdn.whatsapp.net/v/a.jpg"))
        for (bad in listOf("http://pps.whatsapp.net/a", "https://pps.whatsapp.net.evil.com/a", "https://evilwhatsapp.net/a", "https://a@pps.whatsapp.net/a", "https://pps.whatsapp.net:444/a", "file:///x", "")) assertFalse(bad, AvatarStore.allowed(bad))
        assertEquals(WakNotifications.idFor("48111111111@c.us"), WakNotifications.idFor("48111111111@c.us"))
        assertNotEquals(WakNotifications.idFor("48111111111@c.us"), WakNotifications.idFor("48111111112@c.us"))
        assertTrue(WakNotifications.idFor("48111111111@c.us") >= 10_000)
    }
}
