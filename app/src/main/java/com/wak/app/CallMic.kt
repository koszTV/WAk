package com.wak.app

/** Which microphone settings WhatsApp gets in call mode. */
internal enum class CallMic(val label: String, val hint: String) {
    AUTO("Automatyczny (zalecany)", "WAk sprawdza, który sposób naprawdę daje dźwięk na tym telefonie."),
    RAW("Bez obróbki", "Bez redukcji echa i szumów. Na części telefonów daje same zera."),
    SYSTEM("Z redukcją echa Androida", "Tak było w wersjach 1.1.8–1.1.13."),
    WHATSAPP("Wybór WhatsAppa", "Bez zmian WAka, ze wszystkimi funkcjami WhatsAppa.");

    fun configure(script: String): String = when (this) {
        AUTO -> script.replace("const autoMic = false;", "const autoMic = true;")
        RAW -> script.replace("const rawMic = false;", "const rawMic = true;")
        SYSTEM -> script.replace("const systemMic = false;", "const systemMic = true;")
        WHATSAPP -> script
    }
}
