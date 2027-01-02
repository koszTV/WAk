package com.wak.app

import android.content.Context
import android.webkit.WebSettings
import android.webkit.WebView
import androidx.webkit.UserAgentMetadata
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/** Both visible and service-owned WebViews must use the same linked browser identity. */
internal object WakBrowserIdentity {
    private const val DEFAULT_CHROME_MAJOR = 145

    fun buildDesktopUa(major: Int): String =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$major.0.0.0 Safari/537.36"

    fun detectChromeMajorVersion(context: Context): Int {
        return try {
            val defaultUa = WebSettings.getDefaultUserAgent(context)
            val match = Regex("Chrome/(\\d+)").find(defaultUa)
            val parsed = match?.groupValues?.getOrNull(1)?.toIntOrNull()
            if (parsed != null && parsed >= DEFAULT_CHROME_MAJOR) parsed else DEFAULT_CHROME_MAJOR
        } catch (_: Exception) {
            DEFAULT_CHROME_MAJOR
        }
    }

    fun applyDesktopBrowserIdentity(wv: WebView, desktopChromeMajor: Int) {
        val majorStr = desktopChromeMajor.toString()
        val fullVer = "$majorStr.0.0.0"

        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)) {
                val brands = listOf(
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Not(A:Brand")
                        .setMajorVersion("99")
                        .setFullVersion("99.0.0.0")
                        .build(),
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Google Chrome")
                        .setMajorVersion(majorStr)
                        .setFullVersion(fullVer)
                        .build(),
                    UserAgentMetadata.BrandVersion.Builder()
                        .setBrand("Chromium")
                        .setMajorVersion(majorStr)
                        .setFullVersion(fullVer)
                        .build()
                )
                val metadata = UserAgentMetadata.Builder()
                    .setBrandVersionList(brands)
                    .setFullVersion(fullVer)
                    .setPlatform("Windows")
                    .setPlatformVersion("10.0.0")
                    .setArchitecture("x86")
                    .setModel("")
                    .setMobile(false)
                    .setBitness(64)
                    .setWow64(false)
                    .build()
                WebSettingsCompat.setUserAgentMetadata(wv.settings, metadata)
            }
        } catch (_: Exception) {
        }

        try {
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                val spoofJs = """
                    (() => {
                      try {
                        Object.defineProperty(navigator, 'platform', {
                          get: () => 'Win32',
                          configurable: true
                        });
                      } catch (_) {}
                      try {
                        const brands = [
                          { brand: 'Not(A:Brand', version: '99' },
                          { brand: 'Google Chrome', version: '$majorStr' },
                          { brand: 'Chromium', version: '$majorStr' }
                        ];
                        const fullVersionList = [
                          { brand: 'Not(A:Brand', version: '99.0.0.0' },
                          { brand: 'Google Chrome', version: '$fullVer' },
                          { brand: 'Chromium', version: '$fullVer' }
                        ];
                        const fakeUaData = {
                          brands,
                          mobile: false,
                          platform: 'Windows',
                          getHighEntropyValues: async (hints) => {
                            const out = { brands, mobile: false, platform: 'Windows' };
                            const all = {
                              architecture: 'x86',
                              bitness: '64',
                              fullVersionList,
                              model: '',
                              platformVersion: '10.0.0',
                              uaFullVersion: '$fullVer',
                              wow64: false,
                              formFactors: ['Desktop']
                            };
                            if (Array.isArray(hints)) {
                              for (const h of hints) {
                                if (h in all) out[h] = all[h];
                              }
                            }
                            return out;
                          },
                          toJSON: () => ({ brands, mobile: false, platform: 'Windows' })
                        };
                        Object.defineProperty(navigator, 'userAgentData', {
                          get: () => fakeUaData,
                          configurable: true
                        });
                      } catch (_) {}
                      try {
                        if (typeof window.chrome === 'undefined') {
                          window.chrome = {};
                        }
                      } catch (_) {}
                    })();
                """.trimIndent()
                WebViewCompat.addDocumentStartJavaScript(wv, spoofJs, setOf("https://web.whatsapp.com"))
            }
        } catch (_: Exception) {
        }
    }

}
