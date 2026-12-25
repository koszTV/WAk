package com.wak.app

import android.Manifest
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.DialogInterface
import android.content.pm.PackageManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.webkit.WebView
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.core.content.ContextCompat
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import org.json.JSONObject
import org.json.JSONTokener
import java.util.UUID

/** Describes the actual document, not switches changed in the Hub before reload. */
internal data class CallDiagnosticsPage(
    val generation: Long,
    val ready: Boolean,
    val clean: Boolean,
    val cleanRequested: Boolean,
    val safe: Boolean,
    val compatibility: CallIsolationStatus,
    /** Temporary trial without add-ons and bridge; false in the everyday call mode. */
    val trial: Boolean,
    val mic: CallMic,
    val pluginCount: Int,
    val customCount: Int,
    val packFingerprint: String,
    val micUse: MicUse? = null
)

internal class CallDiagnosticsDialog(
    private val activity: MainActivity,
    private val webView: WebView,
    private val page: () -> CallDiagnosticsPage,
    private val switchClean: (Boolean) -> Unit,
    private val switchCompatibility: (Boolean) -> Unit,
    private val switchMic: (CallMic) -> Unit
) {
    private val handler = Handler(Looper.getMainLooper())
    private var dialog: AlertDialog? = null
    val isShowing: Boolean get() = dialog?.isShowing == true
    private var token: String? = null
    private var generation = -1L
    private var latest: JSONObject? = null
    private var offer = "not-tested"
    private var audio = "not-tested"
    private var video = "not-tested"
    private var liveSignal = "not-tested"
    private var compare: JSONObject? = null
    private lateinit var report: TextView
    private lateinit var status: TextView
    private val actions = mutableListOf<Button>()
    private val script by lazy {
        activity.assets.open("wak-call-diagnostics.js").bufferedReader(Charsets.UTF_8).use { it.readText() }
    }

    fun show() {
        val content = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            val pad = (16 * resources.displayMetrics.density).toInt()
            setPadding(pad, pad, pad, pad)
        }
        content.addView(TextView(activity).apply {
            text = "Otwórz wcześniej zwykły czat 1:1. Test sprawdza możliwości WebView i przyciski rozmowy; nie wykonuje połączenia. Raport nie zawiera treści rozmów ani danych kontaktów."
            textSize = 14f
        })
        status = TextView(activity).apply {
            text = "Przygotowuję test…"
            textSize = 14f
        }
        content.addView(status)
        fun addAction(title: String, click: () -> Unit): Button = Button(activity).apply {
            text = title
            styleAsWakButton()
            setOnClickListener { click() }
            actions.add(this)
            content.addView(this)
        }
        addAction("Odśwież diagnostykę") { run("passive") }
        addAction("Test mikrofonu") { confirmCapture("audio") }
        addAction("Porównaj mikrofony (bez dzwonienia)") {
            MaterialAlertDialogBuilder(activity)
                .setTitle("Mów przez około 8 sekund")
                .setMessage("WAk dwa razy otworzy mikrofon na 3 sekundy: bez obróbki dźwięku i z obróbką. Sprawdzi tylko, czy dochodzi dźwięk. Niczego nie nagrywa i nie wysyła. Nie rób tego w trakcie rozmowy.")
                .setNegativeButton("Anuluj", null)
                .setPositiveButton("Zaczynam mówić") { _, _ -> run("compare-mic") }
                .show()
        }
        addAction("Test kamery") { confirmCapture("video") }
        val compatibility = page().compatibility
        if (compatibility == CallIsolationStatus.ACTIVE) {
            addAction("Sprawdź sygnał w trakcie rozmowy") {
                MaterialAlertDialogBuilder(activity)
                    .setTitle("Mów przez cały czas testu")
                    .setMessage("Przez około 3 sekundy WAk sprawdzi poziom istniejącej ścieżki mikrofonu. Sprawdzi też, czy strona odczytuje mikrofon i ile danych wysyła. Nie otwiera drugiego mikrofonu, niczego nie nagrywa, nie odtwarza ani nie wysyła. Wynik to tylko kody i liczby.")
                    .setNegativeButton("Anuluj", null)
                    .setPositiveButton("Sprawdź") { _, _ -> run("live-audio") }
                    .show()
            }
            val current = page().mic
            addAction("Zmień obsługę mikrofonu") {
                var chosen = current
                MaterialAlertDialogBuilder(activity)
                    .setTitle("Mikrofon w rozmowach")
                    .setSingleChoiceItems(CallMic.entries.map { "${it.label}\n${it.hint}" }.toTypedArray(), current.ordinal) { _, which -> chosen = CallMic.entries[which] }
                    .setNegativeButton("Anuluj", null)
                    .setPositiveButton("Przeładuj") { _, _ -> if (chosen != current) { dialog?.dismiss(); switchMic(chosen) } }
                    .show()
            }
        }
        if (compatibility == CallIsolationStatus.ACTIVE ||
            compatibility == CallIsolationStatus.OFF || compatibility == CallIsolationStatus.FAILED) {
            val enable = !page().trial
            addAction(if (enable) "Próba połączeń bez dodatków" else "Zakończ próbę bez dodatków") {
                confirmCompatibility(activity, enable) {
                    dialog?.dismiss()
                    switchCompatibility(enable)
                }
            }
        }
        if (!page().trial) addAction(if (page().cleanRequested) "Przywróć zwykły tryb" else "Porównaj bez skryptów") {
            val enable = !page().cleanRequested
            MaterialAlertDialogBuilder(activity)
                .setTitle(if (enable) "Przełączyć tryb testowy?" else "Przywrócić dodatki?")
                .setMessage(if (enable)
                    "Najpierw skopiuj obecny raport. WAk przeładuje stronę bez paczki dodatków i własnych skryptów, ale z zachowaniem logowania i ustawień. Wygląd będzie komputerowy; natywne funkcje WAk pozostaną. Otwórz ten sam czat i ponownie uruchom diagnostykę."
                else "Strona zostanie przeładowana ze zwykłymi dodatkami. Ustawienia skryptów pozostają bez zmian.")
                .setNegativeButton("Anuluj", null)
                .setPositiveButton("Przeładuj") { _, _ ->
                    dialog?.dismiss()
                    switchClean(enable)
                }.show()
        }
        report = TextView(activity).apply {
            textSize = 13f
            setTextIsSelectable(true)
            text = nativeReport(page())
        }
        content.addView(report)
        dialog = MaterialAlertDialogBuilder(activity)
            .setTitle("WAk Call Diagnostics")
            .setView(DialogContentScroll(activity).apply { addView(content) })
            .setNegativeButton("Zamknij", null)
            .setPositiveButton("Kopiuj raport", null)
            .create().also { d ->
                d.setOnDismissListener { cancelRun(); dialog = null }
                d.show()
                d.getButton(DialogInterface.BUTTON_POSITIVE).setOnClickListener {
                    val clipboard = activity.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                    clipboard.setPrimaryClip(ClipData.newPlainText("WAk Call Diagnostics", report.text.toString()))
                    Toast.makeText(activity, "Raport skopiowany", Toast.LENGTH_SHORT).show()
                }
            }
        run("passive")
    }

    private fun confirmCapture(mode: String) {
        val name = if (mode == "audio") "mikrofonu" else "kamery"
        MaterialAlertDialogBuilder(activity)
            .setTitle("Sprawdzić dostęp do $name?")
            .setMessage("WAk jednokrotnie poprosi stronę o dostęp. Strumień zostanie natychmiast zamknięty. Nic nie jest nagrywane, wyświetlane ani wysyłane. Android może zapytać o uprawnienie.")
            .setNegativeButton("Anuluj", null)
            .setPositiveButton("Sprawdź") { _, _ -> run(mode) }
            .show()
    }

    private fun setBusy(busy: Boolean) {
        actions.forEach { it.isEnabled = !busy }
        dialog?.getButton(DialogInterface.BUTTON_POSITIVE)?.isEnabled = !busy
    }

    private fun run(mode: String) {
        if (token != null || !isShowing) return
        val snapshot = page()
        if (generation != snapshot.generation) {
            generation = snapshot.generation
            latest = null
            compare = null
            offer = "not-tested"; audio = "not-tested"; video = "not-tested"; liveSignal = "not-tested"
        }
        if (!snapshot.ready) {
            latest = null
            status.text = "Poczekaj na załadowanie WhatsApp Web i otwórz czat, następnie odśwież test."
            report.text = nativeReport(snapshot)
            return
        }
        val id = UUID.randomUUID().toString()
        token = id
        val q = JSONObject.quote(id)
        val kind = JSONObject.quote(mode)
        val source = runCatching { script }.getOrNull()
        if (source == null) {
            finish(id, mode, null, "Brak pliku diagnostycznego w APK.")
            return
        }
        setBusy(true)
        status.text = when (mode) {
            "passive" -> "Sprawdzam WebView i stan przycisków…"
            "live-audio" -> "Mów teraz przez około 3 sekundy…"
            "compare-mic" -> "Mów teraz przez około 8 sekund…"
            else -> "Sprawdzam dostęp — może pojawić się pytanie Androida…"
        }
        val deadline = SystemClock.elapsedRealtime() + if (mode == "passive") 9000L else 26000L
        val js = """
            (() => {
                if (location.origin !== "https://web.whatsapp.com") return false;
                const prev = window.__wakCallDiagStateV1;
                if (prev) prev.cancelled = true;
                const state = { token: $q, cancelled: false, result: null };
                window.__wakCallDiagStateV1 = state;
                const probe = $source;
                Promise.resolve(probe($kind, state)).then(result => {
                    if (!state.cancelled) state.result = result;
                }).catch(() => {
                    if (!state.cancelled) state.result = { schema: 0 };
                });
                return true;
            })()
        """.trimIndent()
        try {
            webView.evaluateJavascript(js) { value ->
                if (token != id) return@evaluateJavascript
                if (value == "true") poll(id, mode, deadline)
                else finish(id, mode, null, "Nie udało się uruchomić testu na aktualnej stronie.")
            }
            // Also covers a renderer that never invokes an evaluation callback.
            handler.postDelayed({
                if (token == id) finish(id, mode, null, "Upłynął czas testu. Odśwież lub spróbuj ponownie.")
            }, if (mode == "passive") 10000L else 28000L)
        } catch (_: Exception) {
            finish(id, mode, null, "WebView nie jest gotowy.")
        }
    }

    private fun poll(id: String, mode: String, deadline: Long) {
        if (token != id || !isShowing) return
        val snapshot = page()
        if (snapshot.generation != generation || !snapshot.ready) {
            finish(id, mode, null, "Strona się zmieniła. Uruchom test ponownie.")
            return
        }
        if (SystemClock.elapsedRealtime() >= deadline) {
            finish(id, mode, null, "Upłynął czas testu.")
            return
        }
        val q = JSONObject.quote(id)
        val js = """
            (() => {
                if (location.origin !== "https://web.whatsapp.com") return null;
                const s = window.__wakCallDiagStateV1;
                return s && s.token === $q && s.result ? JSON.stringify(s.result) : null;
            })()
        """.trimIndent()
        try {
            webView.evaluateJavascript(js) { value ->
                if (token != id) return@evaluateJavascript
                val result = runCatching {
                    if (value == null || value.length > 16000) null
                    else (JSONTokener(value).nextValue() as? String)?.let { JSONObject(it) }
                }.getOrNull()
                if (result != null) {
                    if (result.optInt("schema") == 1 && result.optString("mode") == mode)
                        finish(id, mode, result, null)
                    else finish(id, mode, null, "Nie udało się odczytać wyniku WebView.")
                } else handler.postDelayed({ poll(id, mode, deadline) }, 250L)
            }
        } catch (_: Exception) {
            finish(id, mode, null, "WebView nie jest gotowy.")
        }
    }

    private fun finish(id: String, mode: String, result: JSONObject?, problem: String?) {
        if (token != id) return
        cancelRun()
        if (!isShowing) return
        val snap = page()
        if (snap.generation != generation || !snap.ready) {
            latest = null; offer = "not-tested"; audio = "not-tested"; video = "not-tested"; liveSignal = "not-tested"
            status.text = "Strona zmieniła się podczas testu. Odśwież diagnostykę."
            report.text = nativeReport(snap)
        } else {
            if (result != null) {
                latest = result
                when (mode) {
                    "passive" -> offer = safeStatus(result.optString("offer"))
                    "audio" -> audio = safeStatus(result.optString("capture"))
                    "video" -> video = safeStatus(result.optString("capture"))
                    "compare-mic" -> compare = result.optJSONObject("compare")
                    "live-audio" -> liveSignal = result.optString("liveSignal").takeIf { it in SIGNALS } ?: "signal-unavailable"
                }
            } else {
                when (mode) {
                    "passive" -> offer = "probe-failed"
                    "audio" -> audio = "probe-failed"
                    "video" -> video = "probe-failed"
                    "live-audio" -> liveSignal = "signal-unavailable"
                }
            }
            val call = latest?.optJSONObject("audioTrace")?.optJSONObject("call")
            status.text = problem ?: if (mode == "compare-mic") compareVerdict(codeOf(compare, "raw"), codeOf(compare, "processed"))
            else if (mode == "passive" && snap.compatibility == CallIsolationStatus.ACTIVE)
                verdictFor(snap.micUse, call)
            else if (mode == "passive")
                "Gotowe. Opcjonalnie wykonaj test mikrofonu i kamery." else "Test zakończony — możesz skopiować raport."
            report.text = (if (snap.compatibility == CallIsolationStatus.ACTIVE) "Wniosek: ${verdictFor(snap.micUse, call)}\n\n" else "") +
                compareReport(compare) + nativeReport(snap) + webReport(latest, offer, audio, video, liveSignal)
        }
        setBusy(false)
    }

    private fun cancelRun() {
        val id = token
        token = null
        handler.removeCallbacksAndMessages(null)
        if (id == null) return
        val q = JSONObject.quote(id)
        try {
            webView.evaluateJavascript("""
                (() => {
                    if (location.origin !== "https://web.whatsapp.com") return;
                    const s = window.__wakCallDiagStateV1;
                    if (s && s.token === $q) { s.cancelled = true; delete window.__wakCallDiagStateV1; }
                })()
            """.trimIndent(), null)
        } catch (_: Exception) {}
    }

    fun dispose() {
        cancelRun()
        dialog?.dismiss()
    }

    private fun nativeReport(snap: CallDiagnosticsPage): String = buildString {
        val provider = runCatching { WebView.getCurrentWebViewPackage() }.getOrNull()
        val providerName = provider?.packageName?.takeIf { it.matches(Regex("[a-zA-Z0-9._]{1,120}")) } ?: "nieznany"
        val providerVersion = provider?.versionName?.takeIf { it.matches(Regex("[0-9.]{1,40}")) } ?: "nieznana"
        val displayedMajor = Regex("Chrome/(\\d{1,4})\\.").find(webView.settings.userAgentString.orEmpty())?.groupValues?.get(1) ?: "?"
        fun permission(p: String) = if (ContextCompat.checkSelfPermission(activity, p) == PackageManager.PERMISSION_GRANTED) "przyznano" else "brak"
        val apkVersion = runCatching {
            activity.packageManager.getPackageInfo(activity.packageName, 0).versionName
        }.getOrNull()?.takeIf { it.matches(Regex("[0-9.]{1,30}")) } ?: "nieznana"
        appendLine("WAk Call Diagnostics v5 · APK $apkVersion")
        appendLine("Android API: ${Build.VERSION.SDK_INT}")
        appendLine("WebView: $providerName $providerVersion")
        appendLine("Deklarowany Chrome: $displayedMajor")
        appendLine("Android mikrofon: ${permission(Manifest.permission.RECORD_AUDIO)}")
        appendLine("Android kamera: ${permission(Manifest.permission.CAMERA)}")
        val audioManager = activity.getSystemService(android.media.AudioManager::class.java)
        appendLine("Android wyciszenie systemowe: " + if (audioManager?.isMicrophoneMute == true) "tak" else "nie")
        appendLine("Android tryb audio: " + when (audioManager?.mode) {
            android.media.AudioManager.MODE_NORMAL -> "normal"
            android.media.AudioManager.MODE_IN_COMMUNICATION -> "communication"
            android.media.AudioManager.MODE_IN_CALL -> "phone-call"
            else -> "other"
        })
        if (snap.compatibility == CallIsolationStatus.ACTIVE) appendLine("Mikrofon w rozmowach: ${snap.mic.label}")
        snap.micUse?.let { mic ->
            appendLine("Nagrywanie w telefonie teraz: ${mic.now}, najwięcej naraz: ${mic.most}")
            appendLine("Rodzaj nagrywania: " + mic.sources.ifEmpty { listOf("brak") }.joinToString(", "))
            appendLine("Android wyciszył nagrywanie: " + if (mic.silenced) "tak" else "nie")
        }
        appendLine("Strona gotowa: ${if (snap.ready) "tak" else "nie"}")
        appendLine("Tryb: ${if (snap.trial) "próba połączeń bez skryptów" else if (snap.clean) "porównawczy bez paczki" else if (snap.safe) "awaryjny" else if (snap.compatibility == CallIsolationStatus.ACTIVE) "normalny z połączeniami" else "normalny"}")
        appendLine("API zgodności WebView: ${snap.compatibility.label}")
        appendLine("Paczka (skrót): ${snap.packFingerprint}")
        appendLine("Skrypty przekazane do wykonania: ${snap.pluginCount} z paczki, ${snap.customCount} własnych")
    }

    companion object {
        private val SIGNALS = setOf("signal-present", "signal-silent", "signal-zero", "no-live-track", "audio-context-suspended",
            "signal-unavailable", "unsupported", "timeout", "cancelled", "not-tested")
        private val STATUSES = setOf("ok", "unsupported", "not-tested", "timeout", "cancelled", "no-track",
            "probe-failed", "other-error", "NotAllowedError", "NotFoundError", "NotReadableError",
            "OverconstrainedError", "SecurityError", "AbortError", "InvalidStateError",
            "NotSupportedError", "TypeError", "OperationError")
        private val BUTTON_STATES = setOf("disabled", "hidden", "pointer-blocked", "offscreen",
            "available", "covered-wak", "covered-other", "no-hit")
        private val CAPABILITIES = listOf("secure", "mediaDevices", "getUserMedia", "enumerateDevices", "rtc",
            "audioContext", "mediaRecorder", "wasm", "worker", "sharedArrayBuffer", "isolated", "sharedMemoryWorks", "wasmSharedMemory")
        private val PLATFORMS = setOf("Windows", "Android", "Mac", "Linux", "iOS", "other", "unknown")
        /** Informed consent for calls in the normal WAk. Says what protection is relaxed and for how long. */
        internal fun confirmCalls(activity: MainActivity, accept: () -> Unit, cancel: () -> Unit = {}) {
            MaterialAlertDialogBuilder(activity)
                .setTitle("Włączyć połączenia w WAku?")
                .setMessage("WhatsApp włączy słuchawkę i kamerę w zwykłym WAku. Dodatki, motyw i powiadomienia zostają. Włączasz raz, strona się przeładuje.\n\n" +
                    "Co to osłabia:\nAndroid pozwoli stronie web.whatsapp.com na pamięć współdzieloną. WebView będzie wtedy słabiej oddzielony od reszty aplikacji. Gdyby na stronę WhatsAppa trafił złośliwy kod, łatwiej odczytałby dane z WAka, np. rozmowy. Działa to cały czas, a nie tylko podczas rozmowy. Inne strony dalej otwierają się poza WAkiem.\n\n" +
                    "W czasie rozmowy WAk kilka razy sprawdzi sam poziom dźwięku z mikrofonu. Niczego nie nagrywa i nie wysyła.\n\n" +
                    "Wyłączysz to w każdej chwili: pingwin → Połączenia.")
                .setNegativeButton("Anuluj") { _, _ -> cancel() }
                .setOnCancelListener { cancel() }
                .setPositiveButton("Włącz połączenia") { _, _ -> accept() }
                .show()
        }

        /** Consent for the temporary trial from the diagnostics panel. */
        internal fun confirmCompatibility(activity: MainActivity, enable: Boolean, accept: () -> Unit) {
            MaterialAlertDialogBuilder(activity)
                .setTitle(if (enable) "Próba bez dodatków?" else "Zakończyć próbę?")
                .setMessage(if (enable)
                    "To tryb do szukania błędów. Do zwykłego dzwonienia włącz „Połączenia” w WAk Hub.\n\n" +
                    "Co się zmieni:\n• Strona się przeładuje, a dodatki, własne skrypty, wygląd i powiadomienia WAka będą wyłączone. Wygląd będzie komputerowy. Po wyjściu wszystko wróci.\n" +
                    "• Android pozwoli stronie web.whatsapp.com na pamięć współdzieloną. Osłabia to izolację WebView i zwiększa ryzyko odczytu danych przez złośliwe treści, więc włączaj tylko na czas rozmowy.\n" +
                    "• Na początku rozmowy WAk przez chwilę sprawdzi, które ustawienie mikrofonu naprawdę daje dźwięk, i takie przekaże WhatsAppowi. WAk przekaże stronie zgodę na mikrofon dopiero po jego prawdziwym włączeniu.\n" +
                    "• W czasie rozmowy Android pokaże powiadomienie, a mikrofon będzie działał także po przejściu do innej aplikacji.\n" +
                    "• W czasie rozmowy WAk kilka razy przez 3 sekundy zmierzy sam poziom dźwięku i ilość wysyłanych danych. Niczego nie nagrywa i nie wysyła.\n\n" +
                    "Wyjście: pingwin → WAk Call Diagnostics → Zakończ próbę bez dodatków."
                else "Przywrócimy pełne zabezpieczenie WebView i dodatki bez usuwania danych. Strona przeładuje się.")
                .setNegativeButton("Anuluj", null)
                .setPositiveButton(if (enable) "Rozumiem, włącz" else "Przywróć") { _, _ -> accept() }
                .show()
        }

        /** Plain conclusion from measured facts. Sent data is still not proof of being heard. */
        internal fun callVerdict(conflict: Boolean, signal: String?, sending: Boolean?): String = when {
            signal == "signal-present" && sending == null ->
                "Mikrofon działał i WhatsApp go odczytywał. Ilości wysłanych danych nie da się tu zmierzyć."
            signal == null && conflict -> "Android wyciszył jedno z nagrań. Wyłącz przed rozmową nagrywanie ekranu i inne aplikacje z mikrofonem."
            signal == null -> "Tryb połączeń jest włączony. Zadzwoń i mów co najmniej 15 sekund, a pomiar zrobi się sam."
            signal == "signal-present" && sending == true ->
                "Mikrofon działał i dźwięk wychodził z telefonu. Jeśli rozmówca nie słyszał, kłopot jest dalej, w WhatsAppie."
            signal == "signal-present" -> "Mikrofon działał, ale WhatsApp prawie nic nie wysyłał."
            signal == "signal-zero" && !conflict -> "Mikrofon oddawał same zera, to błąd WebView. Zmień obsługę mikrofonu w diagnostyce."
            (signal == "signal-silent" || signal == "signal-zero") && conflict ->
                "Mikrofon dawał ciszę, a Android wyciszył jedno z nagrań. Powtórz rozmowę bez nagrywania ekranu."
            signal == "signal-silent" -> "Mikrofon był włączony, ale dawał ciszę."
            else -> "Nie udało się zmierzyć mikrofonu w tej rozmowie."
        }

        /** One line for the banner: what the microphone gives and what leaves the phone. */
        internal fun liveLine(mic: MicUse?, call: JSONObject?): String {
            if (call == null) return ""
            val signal = call.optString("signal")
            val rate = sentRate(call)
            val inputs = call.optJSONObject("outbound")?.optJSONArray("inputs")
            val states = (0 until minOf(inputs?.length() ?: 0, 6)).mapNotNull { inputs?.optString(it) }
            return liveText(signal, rate, mic?.conflict == true, states, call.optInt("zero", -1))
        }
        private fun sentRate(call: JSONObject?): Long =
            call?.optJSONObject("outbound")?.let { out -> listOf("rtpRate", "channelRate", "transportRate").maxOf { out.optLong(it, -1L) } } ?: -1L

        /** Worth interrupting an ordinary call: the microphone is read, but gives nothing. */
        internal fun isProblem(mic: MicUse?, call: JSONObject?): Boolean {
            if (call == null) return false
            return problem(call.optString("signal"), call.optInt("checks"), mic?.conflict == true)
        }
        // One quiet check may simply be a pause in talking; exact zeros are always wrong.
        internal fun problem(signal: String, checks: Int, conflict: Boolean): Boolean =
            signal == "signal-zero" || (signal == "signal-silent" && (checks >= 2 || conflict))

        internal fun liveText(signal: String, rate: Long, conflict: Boolean, inputs: List<String> = emptyList(), zero: Int = -1): String =
            "🎙️ Mikrofon: " + when (signal) {
                "signal-present" -> "jest dźwięk ✅"
                "signal-zero" -> "same zera ❌"
                "signal-silent" -> "cisza ⚠️"
                else -> "brak pomiaru"
            } + (if (zero in 5..100 && signal != "signal-zero") " (puste próbki: $zero%)" else "") +
                "\n👂 WhatsApp go odczytuje: " + when {
                    "running" in inputs -> "tak ✅"
                    "suspended" in inputs -> "wstrzymał ⚠️"
                    inputs.isEmpty() -> "nie widać ⚠️"
                    else -> "już nie ⚠️"
                } + (if (rate < 0) "" else "\n📤 Wysyłanie: ${rate.coerceAtMost(9_999_999L)} B/s" + if (rate > 500) " ✅" else " ⚠️") +
                (if (conflict) "\n🔇 Android wyciszył jedno z nagrań" else "")

        private fun codeOf(compare: JSONObject?, key: String) = compare?.optJSONObject(key)?.optString("code").orEmpty()
        internal fun compareVerdict(raw: String, processed: String): String = when {
            raw == "signal-present" && processed == "signal-present" -> "Oba warianty słyszą mikrofon."
            raw == "signal-present" -> "Mikrofon działa bez obróbki, a z obróbką nie. Wariant automatyczny sam wybierze właściwy."
            processed == "signal-present" -> "Mikrofon działa tylko z obróbką. Wariant automatyczny sam wybierze właściwy."
            raw == "signal-zero" && processed == "signal-zero" -> "Mikrofon w WebView oddaje same zera w obu wariantach."
            raw == "signal-silent" || processed == "signal-silent" -> "Mikrofon działa, ale było za cicho. Powtórz i mów głośniej."
            else -> "Nie udało się porównać mikrofonów."
        }
        internal fun compareReport(compare: JSONObject?): String {
            if (compare == null) return ""
            fun line(key: String): String {
                val item = compare.optJSONObject(key)
                val code = item?.optString("code")?.takeIf { it in SIGNALS || it in STATUSES } ?: "unknown"
                val zero = item?.optInt("zero", -1) ?: -1
                return code + if (zero in 0..100) " (puste próbki: $zero%)" else ""
            }
            return "Porównanie mikrofonów: " + compareVerdict(codeOf(compare, "raw"), codeOf(compare, "processed")) +
                "\n• bez obróbki: ${line("raw")}\n• z obróbką: ${line("processed")}\n\n"
        }

        private fun verdictFor(mic: MicUse?, call: JSONObject?): String {
            val rate = sentRate(call)
            return callVerdict(mic?.conflict == true, call?.optString("signal"), if (rate < 0) null else rate > 500L)
        }
        internal fun safeStatus(s: String) = s.takeIf { it in STATUSES } ?: "unknown"

        private val PATH_STATES = setOf("running", "suspended", "context-closed", "track-ended", "track-disabled", "track-muted")

        /** Fixed codes and byte rates only. Sending data is not proof that the other person hears it. */
        internal fun outboundReport(data: JSONObject?): String = buildString {
            if (data == null) { appendLine("Droga dźwięku do rozmówcy: nie zmierzono"); return@buildString }
            fun codes(key: String, valid: (String) -> Boolean): String {
                val values = data.optJSONArray(key)
                return (0 until minOf(values?.length() ?: 0, 6)).mapNotNull { i -> values?.optString(i)?.takeIf(valid) }
                    .ifEmpty { listOf("brak") }.joinToString(", ")
            }
            fun rate(key: String): String {
                val value = data.optLong(key, -1L)
                return if (value < 0) "brak" else "${value.coerceAtMost(9_999_999L)} B/s"
            }
            appendLine("Połączenia WebRTC: ${data.optInt("peers").coerceIn(0, 16)}, zestawione: ${data.optInt("connected").coerceIn(0, 16)}")
            appendLine("Odczyt mikrofonu przez stronę: " + codes("inputs") { it in PATH_STATES })
            appendLine("Węzły AudioWorklet: ${data.optInt("worklets").coerceIn(0, 999)}")
            appendLine("Nadajniki audio: " + codes("senders") {
                it.substringBefore(':') in setOf("captured", "processed") && it.substringAfter(':') in PATH_STATES
            })
            appendLine("Dźwięk w nadajniku: " + when (data.optString("senderSound")) {
                "sound" -> "jest"
                "silence" -> "cisza"
                else -> "brak nadajnika RTP"
            })
            appendLine("Wysyłanie: audio RTP ${rate("rtpRate")}, kanał danych ${rate("channelRate")}, razem ${rate("transportRate")}")
        }

        /** Never display arbitrary values from the page (labels, exception text, URLs, etc.). */
        internal fun webReport(data: JSONObject?, offer: String, audio: String, video: String, liveSignal: String = "not-tested"): String = buildString {
            appendLine()
            appendLine("Test lokalny WebRTC (bez ICE): ${safeStatus(offer)}")
            appendLine("Dostęp do mikrofonu: ${safeStatus(audio)}")
            appendLine("Sygnał w trwającym połączeniu: " + (liveSignal.takeIf { it in SIGNALS } ?: "signal-unavailable"))
            appendLine("Dostęp do kamery: ${safeStatus(video)}")
            if (data == null) { appendLine("Brak wyniku strony."); return@buildString }
            fun boolean(obj: JSONObject?, key: String) = when (obj?.opt(key)) {
                true -> "tak"
                false -> "nie"
                else -> "?"
            }
            val major = data.optInt("chromeMajor").takeIf { it in 1..9999 }?.toString() ?: "?"
            val platform = data.optString("platform").takeIf { it in PLATFORMS } ?: "?"
            appendLine("JS Chrome: $major · platforma: $platform")
            val caps = data.optJSONObject("capabilities")
            CAPABILITIES.forEach { appendLine("$it: ${boolean(caps, it)}") }
            val codecs = data.optJSONObject("codecs")
            appendLine("Kodeki: " + listOf("opus", "vp8", "vp9", "h264", "av1").joinToString(", ") {
                "$it=" + (codecs?.optString(it)?.takeIf { s -> s in setOf("yes", "no", "unknown") } ?: "?")
            })
            val buttons = data.optJSONObject("buttons")
            appendLine("Nagłówek czatu: ${boolean(buttons, "header")}")
            listOf("audio", "video", "generic").forEach { kind ->
                val values = buttons?.optJSONArray(kind)
                val safe = (0 until minOf(values?.length() ?: 0, 8)).mapNotNull { i ->
                    values?.optString(i)?.takeIf { it in BUTTON_STATES }
                }
                appendLine("Przyciski $kind: ${safe.ifEmpty { listOf("brak rozpoznanych") }.joinToString(", ")}")
            }
            val trace = data.optJSONObject("audioTrace")
            if (trace != null) {
                appendLine("Adapter mikrofonu: ${boolean(trace, "adapter")}")
                appendLine("Aktywne ścieżki audio: ${trace.optInt("liveAudio").coerceIn(0,32)}")
                appendLine("Śledzenie mikrofonu: capture=${boolean(trace, "media")}, permission=${boolean(trace, "permission")}, track=${boolean(trace, "enabled")}")
                val events = trace.optJSONArray("events")
                val capture = setOf("capture:device", "capture:default", "capture:system-mic", "capture:raw-mic",
                    "capture:auto-system", "capture:auto-page", "capture:auto-raw", "capture:auto-zero", "capture:ok", "capture:no-track",
                    "permission:granted", "permission:prompt", "permission:denied", "permission:error",
                    "permission:verified-capture", "permission:adapter-unavailable")
                val safeEvents = (0 until minOf(events?.length() ?: 0, 48)).mapNotNull { i ->
                    events?.optString(i)?.takeIf { it in capture ||
                        (it.startsWith("capture-error:") && it.substringAfter(':') in STATUSES) ||
                        (it.substringBefore(':') in setOf("track-start", "track-event", "track-set", "track-stop") &&
                            it.substringAfter(':') in setOf("enabled", "disabled", "muted", "ended")) }
                }
                appendLine("Zdarzenia mikrofonu: " + safeEvents.ifEmpty { listOf("brak") }.joinToString(" → "))
                append(outboundReport(trace.optJSONObject("outbound")))
                trace.optJSONObject("call")?.let { call ->
                    appendLine("--- Ostatnia rozmowa, pomiar automatyczny (${call.optInt("checks").coerceIn(0, 9)}) ---")
                    appendLine("Sygnał: " + (call.optString("signal").takeIf { it in SIGNALS } ?: "signal-unavailable"))
                    append(outboundReport(call.optJSONObject("outbound")))
                }
            } else appendLine("Śledzenie mikrofonu: niedostępne lub wyłączone")
            val markers = data.optJSONObject("markers")
            listOf("pack", "mobile", "callsTab").forEach { appendLine("Znacznik $it: ${boolean(markers, it)}") }
        }
    }
}
