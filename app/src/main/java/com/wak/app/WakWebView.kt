package com.wak.app

import android.content.Context
import android.view.View
import android.webkit.WebView

/**
 * WebView freezes a page a few minutes after its window leaves the screen, also when a foreground
 * service is running, and then no message arrives. With [awake] the page keeps running; it learns
 * that nobody is looking from wak-page-visibility.js, so enable it only when that script is installed.
 */
internal class WakWebView(context: Context) : WebView(context) {
    var awake = false

    override fun onWindowVisibilityChanged(visibility: Int) {
        super.onWindowVisibilityChanged(if (awake) View.VISIBLE else visibility)
    }
}
