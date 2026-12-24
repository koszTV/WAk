package com.wak.app

/**
 * Session-only, explicit opt-in experiment. Platform APIs are exposed only if the
 * website itself opts in (Document-Isolation-Policy). Never synthesize headers.
 * The Android API relaxes renderer process isolation: the normal mode is always off.
 */
internal enum class CallIsolationStatus(val label: String) {
    UNAVAILABLE("WebView nie obsługuje API zgodności"),
    OFF("wyłączony"),
    ACTIVE("aktywny (eksperymentalny)"),
    FAILED("nie udało się włączyć; przywrócono zabezpieczenie"),
    BLOCKED("nie udało się przywrócić zabezpieczenia; wstrzymano ładowanie")
}

internal interface CallIsolationProfile {
    fun read(): Set<String>
    fun write(origins: Set<String>)
}

internal class CallIsolationExperiment(private val profile: CallIsolationProfile?) {
    var status: CallIsolationStatus = CallIsolationStatus.UNAVAILABLE
        private set

    /** Call on a freshly created WebView, before navigating to any website. */
    fun configure(requested: Boolean): CallIsolationStatus {
        if (profile == null) {
            status = CallIsolationStatus.UNAVAILABLE
            return status
        }
        try {
            // Clear a previous session even if the old Activity was killed.
            profile.write(emptySet())
            check(profile.read().isEmpty())
            if (requested) {
                // Chromium's OriginMatcher serializes the default HTTPS port explicitly.
                // Accept only the two spellings of the same single HTTPS origin. Do not
                // accept wildcard rules, other ports, other hosts or additional rules.
                val exactOrigin = setOf("https://web.whatsapp.com:443")
                profile.write(exactOrigin)
                val returned = profile.read()
                check(returned == exactOrigin || returned == setOf("https://web.whatsapp.com"))
            }
            status = if (requested) CallIsolationStatus.ACTIVE else CallIsolationStatus.OFF
        } catch (_: Exception) {
            status = try {
                profile.write(emptySet())
                check(profile.read().isEmpty())
                if (requested) CallIsolationStatus.FAILED else CallIsolationStatus.OFF
            } catch (_: Exception) {
                CallIsolationStatus.BLOCKED
            }
        }
        return status
    }

    /** Clearing the allowlist does not delete cookies, local storage or pairing. */
    fun close() {
        configure(false)
    }
}
