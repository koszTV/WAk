package com.wak.app

/** Main-thread ownership of the one linked WAk page. No Activity references. */
internal class BackgroundOwnership {
    var uiOwner: String? = null
        private set

    fun attach(token: String) { uiOwner = token }

    /** A stale Activity's onDestroy must not remove its replacement's ownership. */
    fun detach(token: String): Boolean {
        if (uiOwner != token) return false
        uiOwner = null
        return true
    }

    fun canRunWorker(enabled: Boolean): Boolean = enabled && uiOwner == null
}
