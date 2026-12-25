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
    val tool: String = ""
) {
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
    val label: String get() = revision?.let { "GitHub · ${it.take(8)}" } ?: "Wersja z APK"
}

private fun ByteArray.decodeUtf8(): String = Charsets.UTF_8.newDecoder()
    .onMalformedInput(CodingErrorAction.REPORT)
    .onUnmappableCharacter(CodingErrorAction.REPORT)
    .decode(ByteBuffer.wrap(this)).toString()

private fun ByteArray.hex() = joinToString("") { "%02x".format(it.toInt() and 0xff) }

/**
 * Never fetch executable code while opening a conversation. An APK-bundled pack
 * works offline; an explicitly accepted update is downloaded from ONE pinned
 * Git commit, verified against its tree and stored atomically in private storage.
 */
internal class PluginPackRepository(private val context: Context) {
    private val cache = AtomicFile(File(context.filesDir, "wak-approved-pack-v1.json"))
    private val apkVersion by lazy {
        PackageInfoCompat.getLongVersionCode(context.packageManager.getPackageInfo(context.packageName, 0))
    }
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
    fun fetchCandidate(): PluginPack {
        val commit = JSONObject(fetch("$API/commits/heads/$UPDATE_BRANCH", MAX_METADATA))
        val revision = commit.getString("sha")
        val treeSha = commit.getJSONObject("commit").getJSONObject("tree").getString("sha")
        require(REVISION.matches(revision) && REVISION.matches(treeSha)) { "Nieprawidłowa rewizja GitHub" }

        val tree = JSONObject(fetch("$API/git/trees/$treeSha?recursive=1", MAX_METADATA))
        require(tree.getString("sha") == treeSha) { "Niezgodne drzewo GitHub" }
        require(!tree.optBoolean("truncated")) { "Niepełne drzewo GitHub" }
        val objects = tree.getJSONArray("tree")
        val blobs = HashMap<String, String>()
        for (i in 0 until objects.length()) {
            val obj = objects.getJSONObject(i)
            val path = obj.getString("path")
            if (!path.startsWith("plugins/") || obj.optString("type") != "blob") continue
            if (obj.optString("mode") !in setOf("100644", "100755")) continue
            val sha = obj.getString("sha")
            require(REVISION.matches(sha))
            blobs[path] = sha
        }

        fun verified(file: String, limit: Int): ByteArray {
            val path = "plugins/$file"
            val expected = blobs[path] ?: error("Brak pliku w rewizji: $file")
            val bytes = fetchBytes("$RAW/$revision/$path", limit)
            require(gitBlobSha(bytes) == expected) { "Niezgodna suma Git: $file" }
            return bytes
        }
        val catalog = verified("List.json", MAX_CATALOG)
        // Files already on the phone with the same Git blob hash need no download.
        val known = HashMap<String, ByteArray>()
        (bundled.entries + loadActive().entries).forEach { known[gitBlobSha(it.bytes)] = it.bytes }
        val list = JSONArray(catalog.decodeUtf8())
        require(list.length() in 1..64) { "Nieprawidłowa lista dodatków" }
        val wanted = (0 until list.length()).map { list.getJSONObject(it).getString("file") }.distinct()
        require(wanted.all { FILE.matches(it) }) { "Nieprawidłowa nazwa dodatku" }
        val missing = wanted.filter { blobs["plugins/$it"] !in known }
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
            fetched[file] ?: known[blobs["plugins/$file"]] ?: error("Brak pliku w rewizji: $file")
        }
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
            require(name.length <= 120 && description.length <= 800 && tool.length <= 60)
            val bytes = read(file)
            require(bytes.size in 1..MAX_SCRIPT) { "Nieprawidłowy rozmiar: $file" }
            bytes.decodeUtf8() // Reject malformed source rather than executing replacement characters.
            total += bytes.size
            require(total <= MAX_PACK) { "Paczka jest za duża" }
            entries.add(PackPlugin(file, name, description, item.optBoolean("enabled"), item.optBoolean("optional"), bytes, tool))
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
            require(conn.responseCode == 200) { "GitHub HTTP ${conn.responseCode}" }
            conn.inputStream.use { readBounded(it, limit) }
        } finally {
            conn.disconnect()
        }
    }

    companion object {
        // Must be the branch this APK is built from. main still holds 1.0.0 scripts;
        // change this to main in the release that merges the feature branch.
        internal const val UPDATE_BRANCH = "feature/wak-hub-v1.1"
        internal fun savedForApk(saved: Long, current: Long) = saved == current

        private const val API = "https://api.github.com/repos/koszTV/WAk"
        private const val RAW = "https://raw.githubusercontent.com/koszTV/WAk"
        private const val MAX_CATALOG = 64 * 1024
        private const val MAX_SCRIPT = 512 * 1024
        private const val MAX_PACK = 4 * 1024 * 1024
        private const val MAX_CACHE = 8 * 1024 * 1024
        private const val MAX_METADATA = 2 * 1024 * 1024
        private val REVISION = Regex("[0-9a-f]{40}")
        private val FILE = Regex("[A-Za-z0-9][A-Za-z0-9._-]{0,80}\\.js")

        internal fun gitBlobSha(bytes: ByteArray): String = MessageDigest.getInstance("SHA-1").let {
            it.update("blob ${bytes.size}\u0000".toByteArray(Charsets.UTF_8))
            it.digest(bytes).hex()
        }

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
