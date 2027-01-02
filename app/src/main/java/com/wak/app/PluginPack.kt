package com.wak.app

import android.content.Context
import android.util.AtomicFile
import android.util.Base64
import android.util.Log
import androidx.core.content.pm.PackageInfoCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream
import java.net.URL
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction
import java.security.MessageDigest
import java.util.concurrent.Callable
import java.util.concurrent.ExecutionException
import java.util.concurrent.Executors
import javax.net.ssl.HttpsURLConnection

internal data class PackPlugin(
    val file: String,
    val name: String,
    val description: String,
    val enabled: Boolean,
    val optional: Boolean,
    val bytes: ByteArray,
    /** Label of the panel button in WAk Hub; blank when the add-on has no panel. */
    val tool: String = "",
    val icon: String = "",
    val version: String = "",
    /** What is new in this version and what the add-on touches; shown in the store. */
    val changes: String = "",
    val uses: String = "",
    /** The entry exactly as it stands in List.json. */
    val item: String = "",
    private val group: String = ""
) {
    /** The folder in WAk Hub. List.json names it; older entries are known here, so that they do not look updated only because of it. */
    val category: String get() = group.ifBlank { KNOWN[file] ?: OTHER }

    companion object {
        const val OTHER = "Inne"
        private val KNOWN = mapOf(
            "Wygląd" to listOf("theme-studio.js", "live-wallpaper.js", "smooth.js", "hub-button.js", "wak-brand.js", "compact-calls.js", "anti-clutter.js"),
            "Wiadomości" to listOf("templates.js", "undo-send.js", "chat-notes.js", "voice-plus.js"),
            "Prywatność" to listOf("ghost-mode.js", "anti-delete.js", "view-once-open.js"),
            "Narzędzia" to listOf("mini-console.js")
        ).flatMap { (name, files) -> files.map { it to name } }.toMap()
    }

    fun sameAs(other: PackPlugin) = bytes.contentEquals(other.bytes) && item == other.item

    val code: String get() = bytes.decodeUtf8()
    fun asRemotePlugin() = RemotePlugin(file, name, description, enabled)
}

internal class PluginPack(
    val revision: String?,
    val catalog: ByteArray,
    val entries: List<PackPlugin>
) {
    val fingerprint: String = MessageDigest.getInstance("SHA-256").let { digest ->
        fun add(bytes: ByteArray) {
            digest.update(ByteBuffer.allocate(4).putInt(bytes.size).array())
            digest.update(bytes)
        }
        add(catalog)
        entries.forEach { add(it.bytes) }
        digest.digest().hex()
    }

    /** Basic scripts depend on each other, so they are always updated together. */
    val base: List<PackPlugin> get() = entries.filter { !it.optional }

    /** Files that differ in [next]: optional add-ons one by one, the basic ones as one group. */
    fun news(next: PluginPack): News {
        val mine = entries.associateBy { it.file }
        fun changed(e: PackPlugin) = mine[e.file]?.sameAs(e) != true
        val gone = mine.keys - next.entries.map { it.file }.toSet()
        return News(
            next.base.any(::changed) || base.any { it.file in gone } || base.map { it.file }.filter { it !in gone } != next.base.map { it.file }.filter { it in mine },
            next.entries.filter { it.optional && changed(it) }, gone.filter { mine[it]?.optional == true }.toSet())
    }

    /** This pack with only [files] (and the basic scripts, when [withBase]) taken from [next]. */
    fun with(next: PluginPack, files: Set<String>, withBase: Boolean): PluginPack {
        val mine = entries.associateBy { it.file }
        fun fresh(e: PackPlugin) = if (e.optional) e.file in files else withBase
        val picked = next.entries.mapNotNull { if (fresh(it)) it else mine[it.file] } +
            entries.filter { e -> next.entries.none { it.file == e.file } && !(withBase && !e.optional) && e.file !in files }
        val list = JSONArray()
        picked.forEach { list.put(JSONObject(it.item)) }
        // Keep the order in which scripts are loaded: the new list decides where it can.
        return PluginPack(next.revision, list.toString().toByteArray(), picked)
    }

    class News(val base: Boolean, val addons: List<PackPlugin>, val gone: Set<String>) {
        val count get() = addons.size + (if (base) 1 else 0) + gone.size
    }
    val label: String get() = revision?.let { "GitHub · ${it.take(8)}" } ?: "Wersja z APK"
}

private fun ByteArray.decodeUtf8(): String = Charsets.UTF_8.newDecoder()
    .onMalformedInput(CodingErrorAction.REPORT)
    .onUnmappableCharacter(CodingErrorAction.REPORT)
    .decode(ByteBuffer.wrap(this)).toString()

private fun ByteArray.hex() = joinToString("") { "%02x".format(it.toInt() and 0xff) }

/**
 * Never fetch executable code while opening a conversation. An APK-bundled pack
 * works offline; an explicitly accepted update is downloaded from the ONE Git commit
 * named by a signed index, checked file by file and stored atomically in private storage.
 */
internal class PluginPackRepository(private val context: Context) {
    private val cache = AtomicFile(File(context.filesDir, "wak-approved-pack-v1.json"))
    private val prefs = context.getSharedPreferences("wak_pack_index", Context.MODE_PRIVATE)
    val apkVersion by lazy {
        PackageInfoCompat.getLongVersionCode(context.packageManager.getPackageInfo(context.packageName, 0))
    }
    val apkName: String by lazy { context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty() }
    private val bundled by lazy {
        val catalog = context.assets.open("List.json").use { readBounded(it, MAX_CATALOG) }
        parsePack(null, catalog) { file ->
            context.assets.open(file).use { readBounded(it, MAX_SCRIPT) }
        }
    }

    @Synchronized
    fun loadActive(): PluginPack {
        if (cache.baseFile.exists() || File(cache.baseFile.path + ".bak").exists()) {
            try {
                val root = JSONObject(cache.openRead().use { readBounded(it, MAX_CACHE) }.toString(Charsets.UTF_8))
                // A pack downloaded for another APK may be older than the bundled one.
                // Packs saved before 1.1.9 came from main and have no "apk" field.
                if (!savedForApk(root.optLong("apk", 0L), apkVersion)) return bundled
                val revision = root.getString("revision")
                require(REVISION.matches(revision))
                val catalog = Base64.decode(root.getString("catalog"), Base64.NO_WRAP)
                val scripts = root.getJSONObject("scripts")
                val pack = parsePack(revision, catalog) { file ->
                    Base64.decode(scripts.getString(file), Base64.NO_WRAP)
                }
                require(pack.fingerprint == root.getString("sha256")) { "Nieprawidłowa suma paczki" }
                return pack
            } catch (e: Exception) {
                Log.w("WAk", "Nieprawidłowa zapisana paczka; używam tej z APK", e)
            }
        }
        return bundled
    }

    /** Fetching is not approval. No files are saved or executed here. */
    fun fetchCandidate(): PluginPack? = fetchNew().also { found = android.os.SystemClock.elapsedRealtime() to it }

    /** The last answer, so that opening the Hub again does not ask the server each time. */
    @Volatile private var found: Pair<Long, PluginPack?>? = null
    fun recent(): PluginPack? = found?.takeIf { android.os.SystemClock.elapsedRealtime() - it.first < 30 * 60_000L }?.second
        ?.takeIf { pack -> index.let { it == null || it.revision == pack.revision } } // the dot may already know about a newer one

    // ------------------------------------------------ the dot on the penguin
    @Volatile private var index: PackIndex? = null
    @Volatile private var counted: Triple<PackIndex, PluginPack, Int>? = null

    /** Reads only the signed list of versions. No script is downloaded, so nothing new can run. */
    fun askForNews() { index = fetchIndex() }

    /** How many updates wait for what is on this phone, by the last list that was read. */
    fun waiting(pack: PluginPack): Int {
        val list = index ?: return 0
        counted?.let { if (it.first === list && it.second === pack) return it.third }
        return waiting(pack, list, apkVersion).also { counted = Triple(list, pack, it) }
    }

    private fun fetchIndex() = PackIndex.open(fetchBytes(INDEX, MAX_METADATA), PackIndex.ownCertificates(context))

    private fun fetchNew(): PluginPack? {
        val index = fetchIndex().also { this.index = it }
        if (index.apk < apkVersion) return null // this APK already carries newer scripts
        index.requireFor(apkVersion, prefs.getLong("serial", 0L))
        val revision = index.revision

        fun verified(file: String, limit: Int): ByteArray {
            val expected = index.files[file] ?: error("Brak pliku w paczce: $file")
            val bytes = fetchBytes("$RAW/$revision/plugins/$file", limit)
            require(sha256(bytes) == expected) { "Niezgodna suma: $file" }
            return bytes
        }
        val catalog = verified("List.json", MAX_CATALOG)
        // Files already on the phone with the same content need no download.
        val known = HashMap<String, ByteArray>()
        (bundled.entries + loadActive().entries).forEach { known[sha256(it.bytes)] = it.bytes }
        val list = JSONArray(catalog.decodeUtf8())
        require(list.length() in 1..64) { "Nieprawidłowa lista dodatków" }
        val wanted = (0 until list.length()).map { list.getJSONObject(it).getString("file") }.distinct()
        require(wanted.all { FILE.matches(it) }) { "Nieprawidłowa nazwa dodatku" }
        val missing = wanted.filter { index.files[it] !in known }
        val pool = Executors.newFixedThreadPool(4)
        val fetched = try {
            missing.map { file -> file to pool.submit(Callable { verified(file, MAX_SCRIPT) }) }
                .associate { (file, job) ->
                    file to try { job.get() } catch (e: ExecutionException) { throw e.cause ?: e }
                }
        } finally {
            pool.shutdownNow()
        }
        return parsePack(revision, catalog) { file ->
            fetched[file] ?: known[index.files[file]] ?: error("Brak pliku w paczce: $file")
        }.also { prefs.edit().putLong("serial", index.serial).apply() }
    }

    @Synchronized
    fun approve(pack: PluginPack) {
        val revision = requireNotNull(pack.revision)
        require(REVISION.matches(revision))
        val scripts = JSONObject()
        pack.entries.forEach { scripts.put(it.file, Base64.encodeToString(it.bytes, Base64.NO_WRAP)) }
        val json = JSONObject().put("revision", revision)
            .put("catalog", Base64.encodeToString(pack.catalog, Base64.NO_WRAP))
            .put("scripts", scripts).put("sha256", pack.fingerprint)
            .put("apk", apkVersion)
        val data = json.toString().toByteArray(Charsets.UTF_8)
        require(data.size <= MAX_CACHE)
        val output = cache.startWrite()
        try {
            output.write(data)
            cache.finishWrite(output)
        } catch (e: Exception) {
            cache.failWrite(output)
            throw e
        }
    }

    @Synchronized
    fun restoreBundled(): PluginPack {
        val pack = bundled
        found = null
        cache.delete()
        return pack
    }

    private fun parsePack(revision: String?, catalog: ByteArray, read: (String) -> ByteArray): PluginPack {
        require(catalog.size in 1..MAX_CATALOG)
        val list = JSONArray(catalog.decodeUtf8())
        require(list.length() in 1..64) { "Nieprawidłowa lista dodatków" }
        val files = HashSet<String>()
        val entries = ArrayList<PackPlugin>()
        var total = catalog.size
        for (i in 0 until list.length()) {
            val item = list.getJSONObject(i)
            val file = item.getString("file")
            require(FILE.matches(file) && files.add(file)) { "Nieprawidłowa lub podwójna nazwa dodatku" }
            val name = item.optString("name", file).trim().ifBlank { file }
            val description = item.optString("description", "").trim()
            val tool = item.optString("tool", "").trim()
            fun words(key: String, limit: Int) = item.optString(key, "").trim().also { require(it.length <= limit) { "Za długi opis: $file" } }
            require(name.length <= 120 && description.length <= 800 && tool.length <= 60)
            val bytes = read(file)
            require(bytes.size in 1..MAX_SCRIPT) { "Nieprawidłowy rozmiar: $file" }
            bytes.decodeUtf8() // Reject malformed source rather than executing replacement characters.
            total += bytes.size
            require(total <= MAX_PACK) { "Paczka jest za duża" }
            entries.add(PackPlugin(file, name, description, item.optBoolean("enabled"), item.optBoolean("optional"), bytes, tool,
                words("icon", 16), words("version", 16), words("changes", 600), words("uses", 400), item.toString(), words("category", 24)))
        }
        return PluginPack(revision, catalog, entries)
    }

    private fun fetch(url: String, limit: Int) = fetchBytes(url, limit).toString(Charsets.UTF_8)

    private fun fetchBytes(url: String, limit: Int): ByteArray {
        val conn = (URL(url).openConnection() as HttpsURLConnection).apply {
            connectTimeout = 10000
            readTimeout = 10000
            instanceFollowRedirects = false
            useCaches = false
            setRequestProperty("User-Agent", "WAk-Plugin-Updater")
            setRequestProperty("Cache-Control", "no-cache")
        }
        return try {
            require(conn.responseCode == 200) { "serwer odpowiedział błędem ${conn.responseCode}" }
            conn.inputStream.use { readBounded(it, limit) }
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        // Written only by the delivery job after all tests, signed with the key of the APK. It names the
        // revision of the scripts, so it does not matter on which branch they are developed.
        private const val INDEX = "https://raw.githubusercontent.com/koszTV/WAk/wak-packs/pack.json"
        /** GitHub itself keeps the list for five minutes, so asking more often would bring nothing new. */
        internal const val NEWS_EVERY = 5 * 60_000L
        /** How long to wait before the next question; 0 means now. */
        internal fun newsWait(now: Long, last: Long): Long = if (last == 0L) 0L else (last + NEWS_EVERY - now).coerceIn(0L, NEWS_EVERY)

        /** The basic scripts count as one. Add-ons that are not on the phone do not count: nobody has to install them. */
        internal fun waiting(pack: PluginPack, index: PackIndex, apkVersion: Long): Int {
            if (index.apk < apkVersion) return 0 // this APK already carries newer scripts
            if (index.minApk > apkVersion) return 1 // the Hub then says that a new APK is needed
            fun old(e: PackPlugin) = index.files[e.file]?.let { it != sha256(e.bytes) } == true
            return pack.entries.count { it.optional && old(it) } + if (pack.base.any(::old)) 1 else 0
        }

        internal fun savedForApk(saved: Long, current: Long) = saved == current

        private const val RAW = "https://raw.githubusercontent.com/koszTV/WAk"
        private const val MAX_CATALOG = 64 * 1024
        private const val MAX_SCRIPT = 512 * 1024
        private const val MAX_PACK = 4 * 1024 * 1024
        private const val MAX_CACHE = 8 * 1024 * 1024
        private const val MAX_METADATA = 2 * 1024 * 1024
        private val REVISION = Regex("[0-9a-f]{40}")
        private val FILE = Regex("[A-Za-z0-9][A-Za-z0-9._-]{0,80}\\.js")

        internal fun sha256(bytes: ByteArray): String = MessageDigest.getInstance("SHA-256").digest(bytes).hex()

        internal fun readBounded(input: InputStream, limit: Int): ByteArray {
            val out = ByteArrayOutputStream()
            val buffer = ByteArray(8192)
            while (true) {
                val size = input.read(buffer)
                if (size == -1) return out.toByteArray()
                require(out.size() + size <= limit) { "Przekroczono limit rozmiaru" }
                out.write(buffer, 0, size)
            }
        }
    }
}
