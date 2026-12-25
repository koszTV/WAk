package com.wak.app

/** Which microphone settings WhatsApp gets in call mode. */
internal enum class CallMic(val label: String, val hint: String) {
    RAW("Bez obróbki (zalecany)", "Omija błąd WebView, przez który mikrofon oddaje same zera. Rozmówca może słyszeć echo, pomogą słuchawki."),
    SYSTEM("Z redukcją echa Androida", "Tak było w wersjach 1.1.8–1.1.13."),
    WHATSAPP("Wybór WhatsAppa", "Bez zmian WAka, ze wszystkimi funkcjami WhatsAppa.");

    fun configure(script: String): String = when (this) {
        RAW -> script.replace("const rawMic = false;", "const rawMic = true;")
        SYSTEM -> script.replace("const systemMic = false;", "const systemMic = true;")
        WHATSAPP -> script
    }
}
