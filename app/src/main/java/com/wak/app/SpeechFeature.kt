package com.wak.app

import android.net.ConnectivityManager
import android.util.Base64
import android.webkit.WebView
import android.widget.Toast
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import org.json.JSONObject

/** Speech recognition as the Voice+ add-on sees it: questions to the user are asked here, not by the page. */
internal class SpeechFeature(private val activity: MainActivity, private val webView: WebView, private val allowed: () -> Boolean) {
    private val app = activity.applicationContext
    private val fast = SpeechModel.fast(app)
    private val exact = SpeechModel.exact(app)
    private val ready get() = listOf(exact, fast).firstOrNull { it.ready }
    private val fetching get() = listOf(exact, fast).firstOrNull { it.downloading }
    private val engine = SpeechToText(app, { ready }) { send(it.type, it.id, it.percent, it.text) }
    private var asking = false
    @Volatile private var closed = false

    /** Called on the page's thread. */
    fun state(): String {
        val model = ready
        return JSONObject()
            .put("supported", SpeechNative.available)
            .put("ready", model != null)
            .put("hints", true)
            .put("force", true)
            .put("model", model?.let { "${it.name.lowercase()}, ${it.megabytes} MB" } ?: "")
            .put("downloading", fetching != null)
            .put("percent", (fetching?.percent ?: 0).coerceAtLeast(0))
            .put("maxSeconds", SpeechToText.MAX_SECONDS)
            .toString()
    }

    fun audio(id: String, base64: String, last: Boolean, language: String, hint: String) {
        if (!ID.matches(id) || base64.length > 2_000_000 || !SpeechNative.available) return
        if (ready == null) { send("model", percent = -1); return }
        val part = runCatching { Base64.decode(base64, Base64.DEFAULT) }.getOrNull() ?: return
        engine.add(id, part, last, if (language == "auto") "auto" else "pl", hint.take(400))
    }

    fun stop() = engine.stop()
    fun force() { engine.force = true }

    /** UI thread. One question before anything is fetched. */
    fun offer() {
        if (!usable()) return
        if (!SpeechNative.available) { toast("Ten telefon nie obsługuje rozpoznawania mowy"); return }
        if (ready != null) { send("model", percent = 100); return }
        if (askAboutDownload()) return
        val mobile = activity.getSystemService(ConnectivityManager::class.java)?.isActiveNetworkMetered != false
        val big = SpeechToText.bigEnough(app)
        ask(MaterialAlertDialogBuilder(activity)
            .setTitle("Tekst z głosówek")
            .setMessage("WAk zamieni głosówkę na tekst w samym telefonie. Nagranie nigdzie nie jest wysyłane.\n\nTrzeba raz pobrać plik rozpoznawania mowy z serwisu Hugging Face:\n\n" +
                (if (big) "• Dokładny, ${exact.megabytes} MB: myli około jednego słowa na dziesięć, ale liczy około trzy razy dłużej.\n\n" else "") +
                "• Szybki, ${fast.megabytes} MB: myli około jednego słowa na pięć." +
                (if (mobile) "\n\nUwaga: używasz teraz internetu komórkowego. Lepiej włącz Wi-Fi." else ""))
            .setNeutralButton("Nie teraz", null)
            .setNegativeButton("Szybki") { _, _ -> download(fast) }
            .apply { if (big) setPositiveButton("Dokładny") { _, _ -> download(exact) } })
    }

    /** UI thread. Change or delete the file. */
    fun manage() {
        if (!usable() || askAboutDownload()) return
        val now = ready ?: return offer()
        val other = if (now === exact) fast else exact.takeIf { SpeechToText.bigEnough(app) }
        ask(MaterialAlertDialogBuilder(activity)
            .setTitle("Rozpoznawanie mowy")
            .setMessage("Masz plik: ${now.name}, ${now.megabytes} MB.\n\n" +
                (if (other != null) "Możesz pobrać drugi (${other.name}, ${other.megabytes} MB), wtedy obecny zostanie usunięty. " else "") + "Po usunięciu pliku głosówki działają dalej, tylko bez zamiany na tekst.")
            .setNeutralButton("Zamknij", null)
            .setNegativeButton("Usuń plik") { _, _ -> engine.stop(); listOf(fast, exact).forEach { it.remove() }; send("model", percent = -1); toast("Usunięto") }
            .apply { if (other != null) setPositiveButton("Pobierz: ${other.name}") { _, _ -> download(other) } })
    }

    private fun askAboutDownload(): Boolean {
        val model = fetching ?: return false
        ask(MaterialAlertDialogBuilder(activity)
            .setTitle("Pobieranie: ${model.name}")
            .setMessage("Pobrano ${model.percent.coerceAtLeast(0)}% z ${model.megabytes} MB. Możesz normalnie korzystać z WAka.")
            .setNegativeButton("Przerwij") { _, _ -> model.cancel() }
            .setPositiveButton("Pobieraj dalej", null))
        return true
    }

    private fun ask(dialog: MaterialAlertDialogBuilder) {
        if (asking) return
        asking = true
        dialog.setOnDismissListener { asking = false }.show()
    }

    private fun download(model: SpeechModel) {
        if (fetching != null) return
        if (!model.roomFor()) { toast("Za mało miejsca w telefonie: potrzeba około ${model.megabytes + 100} MB"); return }
        send("model", percent = 0)
        Thread({
            val problem = runCatching { model.download { send("model", percent = it.coerceAtMost(99)) }
                model.prepare { from, to -> SpeechToText.rewrite(from, to) {} } }.exceptionOrNull()
            if (problem == null) {
                (if (model === exact) fast else exact).remove()
                send("model", percent = 100)
                toast("Gotowe. Możesz zamieniać głosówki na tekst.")
            } else {
                send("model", percent = -1)
                toast(when (problem) {
                    is SpeechModel.Cancelled -> "Przerwano. Następnym razem dokończę od tego miejsca."
                    is SpeechModel.Broken -> "Pobrany plik był uszkodzony. Spróbuj ponownie."
                    else -> "Nie udało się pobrać. Spróbuj ponownie, dokończę od tego miejsca."
                })
            }
        }, "wak-speech-model").start()
    }

    fun close() { closed = true; fast.cancel(); exact.cancel(); engine.shutdown() }

    private fun usable() = !closed && !activity.isFinishing && !activity.isDestroyed && allowed()

    private fun toast(text: String) { activity.runOnUiThread { if (!closed) Toast.makeText(activity, text, Toast.LENGTH_LONG).show() } }

    private fun send(type: String, id: String = "", percent: Int = 0, text: String = "") {
        val event = JSONObject().put("type", type).put("id", id).put("percent", percent).put("text", text)
        activity.runOnUiThread {
            if (!closed && !activity.isDestroyed && allowed())
                webView.evaluateJavascript("window.__wakSpeech?.(${JSONObject.quote(event.toString())})", null)
        }
    }

    private companion object { val ID = Regex("[a-z0-9]{4,20}") }
}
