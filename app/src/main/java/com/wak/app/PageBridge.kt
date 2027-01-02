package com.wak.app

import org.json.JSONArray
import org.json.JSONObject

/**
 * `window.WAk` for the scripts of WAk. Android puts an object of [android.webkit.WebView.addJavascriptInterface] into every frame and every
 * page, whatever its address. That object therefore answers only to a key, and only the main frame of exactly WhatsApp Web gets the key:
 * it stays inside the functions of `window.WAk`, which look the same to add-ons as before.
 */
internal object PageBridge {
    const val RAW = "WAkNative"
    const val ORIGIN = "https://web.whatsapp.com"

    /** Names of everything the page may call. */
    fun methods(bridge: Class<*>): List<String> = bridge.declaredMethods
        .filter { it.isAnnotationPresent(android.webkit.JavascriptInterface::class.java) }.map { it.name }.distinct().sorted()

    fun script(key: String, names: List<String>): String = """
        (() => {
            if (location.origin !== "$ORIGIN" || window.top !== window) return;
            const raw = window.$RAW, key = ${JSONObject.quote(key)};
            if (!raw) return;
            const api = {};
            for (const name of ${JSONArray(names)}) api[name] = (...args) => raw[name](key, ...args);
            window.WAk = api;
            try { delete window.$RAW; } catch (_) {}
        })();
    """.trimIndent()
}
