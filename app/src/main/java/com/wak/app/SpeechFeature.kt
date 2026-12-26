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
    private val model = SpeechModel(app)
    private val engine = SpeechToText(app, model) { send(it.type, it.id, it.percent, it.text) }
    private var asking = false
    @Volatile private var closed = false

    /** Called on the page's thread. */
    fun state(): String = JSONObject()
        .put("supported", SpeechNative.available)
        .put("ready", model.ready)
        .put("downloading", model.downloading)
        .put("percent", model.percent.coerceAtLeast(0))
        .put("megabytes", model.megabytes)
        .put("maxSeconds", SpeechToText.MAX_SECONDS)
        .toString()

    fun audio(id: String, base64: String, last: Boolean, language: String) {
        if (!ID.matches(id) || base64.length > 2_000_000 || !SpeechNative.available) return
        if (!model.ready) { send("model", percent = -1); return }
        val part = runCatching { Base64.decode(base64, Base64.DEFAULT) }.getOrNull() ?: return
        engine.add(id, part, last, if (language == "auto") "auto" else "pl")
    }

    fun stop() = engine.stop()

    /** UI thread. One question before anything is fetched. */
    fun offer() {
        if (asking || !usable()) return
        if (!SpeechNative.available) { toast("Ten telefon nie obsługuje rozpoznawania mowy"); return }
        if (model.ready) { send("model", percent = 100); return }
        if (model.downloading) { toast("Pobieram: ${model.percent}%"); return }
        if (!model.roomFor()) { toast("Za mało miejsca: potrzeba około ${model.megabytes + 100} MB"); return }
        val metered = activity.getSystemService(ConnectivityManager::class.java)?.isActiveNetworkMetered != false
        asking = true
        MaterialAlertDialogBuilder(activity)
            .setTitle("Tekst z głosówek")
            .setMessage("WAk zamieni głosówkę na tekst w samym telefonie. Nagranie nigdzie nie jest wysyłane.\n\nTrzeba raz pobrać plik rozpoznawania mowy: ${model.megabytes} MB z serwisu Hugging Face." +
                (if (metered) "\n\nUwaga: używasz teraz internetu komórkowego. Lepiej włącz Wi-Fi." else "") +
                "\n\nTekst może zawierać błędy. Plik usuniesz w ustawieniach głosówek.")
            .setNegativeButton("Nie teraz", null)
            .setPositiveButton("Pobierz ${model.megabytes} MB") { _, _ -> download() }
            .setOnDismissListener { asking = false }
            .show()
    }

    fun askRemove() {
        if (asking || !usable()) return
        asking = true
        MaterialAlertDialogBuilder(activity)
            .setTitle("Usunąć plik rozpoznawania mowy?")
            .setMessage("Zwolni się ${model.megabytes} MB. Głosówki będą działać dalej, tylko bez zamiany na tekst. Plik można pobrać ponownie.")
            .setNegativeButton("Zostaw", null)
            .setPositiveButton("Usuń") { _, _ -> engine.stop(); model.remove(); send("model", percent = -1); toast("Usunięto") }
            .setOnDismissListener { asking = false }
            .show()
    }

    private fun download() {
        if (model.downloading) return
        send("model", percent = 0)
        Thread({
            val problem = runCatching { model.download { send("model", percent = it.coerceAtMost(99)) } }.exceptionOrNull()
            if (problem == null) { send("model", percent = 100); toast("Gotowe. Możesz zamieniać głosówki na tekst.") }
            else {
                send("model", percent = -1)
                if (problem !is SpeechModel.Cancelled) toast(if (problem is SpeechModel.Broken) "Pobrany plik był uszkodzony. Spróbuj ponownie."
                    else "Nie udało się pobrać. Dokończę od tego miejsca, gdy spróbujesz ponownie.")
            }
        }, "wak-speech-model").start()
    }

    fun close() { closed = true; model.cancel(); engine.shutdown() }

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
