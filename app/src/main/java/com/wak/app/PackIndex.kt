package com.wak.app

import android.content.Context
import android.content.pm.PackageManager
import org.json.JSONObject
import java.security.PublicKey
import java.security.Signature
import java.security.cert.CertificateFactory
import java.util.Base64

/** The signed list of what belongs to a script pack: {"data": base64 of the list, "sig": base64 of its signature}. */
internal class PackIndex(val revision: String, val serial: Long, val apk: Long, val minApk: Long, val files: Map<String, String>) {
    /** A pack for a newer app, or an older pack played back, is refused although its signature is right. */
    fun requireFor(apkVersion: Long, lastSerial: Long) {
        require(minApk <= apkVersion) { "Te dodatki wymagają nowszego WAka. Zainstaluj nowy APK." }
        require(apk >= apkVersion) { "Dodatki w Twoim WAku są nowsze niż na serwerze" }
        require(serial >= lastSerial) { "Serwer podał starszą paczkę niż poprzednio" }
    }

    companion object {
        /** So that a signature made for anything else with the same key can never pass for a pack. */
        internal const val PURPOSE = "WAk script pack v1\n"
        private val REVISION = Regex("[0-9a-f]{40}")
        private val SHA = Regex("[0-9a-f]{64}")
        private val FILE = Regex("(List\\.json|[A-Za-z0-9][A-Za-z0-9._-]{0,80}\\.js)")

        fun open(raw: ByteArray, keys: List<PublicKey>): PackIndex {
            val envelope = JSONObject(String(raw, Charsets.UTF_8))
            val data = Base64.getDecoder().decode(envelope.getString("data"))
            val signature = Base64.getDecoder().decode(envelope.getString("sig"))
            require(keys.any { signedBy(it, data, signature) }) { "Nieprawidłowy podpis paczki" }
            val root = JSONObject(String(data, Charsets.UTF_8))
            require(root.getInt("format") == 1) { "Nieznany format paczki" }
            val list = root.getJSONObject("files")
            val files = list.keys().asSequence().associateWith { list.getString(it) }
            require(files.size in 2..65 && files.all { FILE.matches(it.key) && SHA.matches(it.value) }) { "Nieprawidłowa lista plików" }
            val revision = root.getString("revision")
            require(REVISION.matches(revision)) { "Nieprawidłowa rewizja" }
            return PackIndex(revision, root.getLong("serial"), root.getLong("apk"), root.getLong("minApk"), files)
        }

        private fun signedBy(key: PublicKey, data: ByteArray, signature: ByteArray): Boolean = runCatching {
            Signature.getInstance(if (key.algorithm == "EC") "SHA256withECDSA" else "SHA256withRSA").run {
                initVerify(key)
                update(PURPOSE.toByteArray())
                update(data)
                verify(signature)
            }
        }.getOrDefault(false)

        /** The certificate this very app is signed with, so there is no second key to look after. */
        @Suppress("DEPRECATION", "PackageManagerGetSignatures")
        fun ownCertificates(context: Context): List<PublicKey> {
            val info = if (android.os.Build.VERSION.SDK_INT >= 28)
                context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo?.apkContentsSigners
            else context.packageManager.getPackageInfo(context.packageName, PackageManager.GET_SIGNATURES).signatures
            val factory = CertificateFactory.getInstance("X.509")
            return info.orEmpty().map { factory.generateCertificate(it.toByteArray().inputStream()).publicKey }
        }
    }
}
