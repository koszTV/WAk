(() => {
  if (window.__wakCallCheckV4) return;
  window.__wakCallCheckV4 = true;
  window.__wakCallCheckV3 = true;
  window.__wakCallCheckV2 = true;
  window.__wakCallCheckV1 = true;

  let ran = false;

  async function runCheckAndUnlockTest() {
    if (ran) return;
    ran = true;

    // 1. Sprawdz naglowki COOP / COEP bezposrednio z serwera web.whatsapp.com
    let headersInfo = "err";
    try {
      const resp = await fetch(location.href, {
        cache: "no-store",
        credentials: "same-origin"
      });
      const coop = resp.headers.get("cross-origin-opener-policy") || "BRAK";
      const coep = resp.headers.get("cross-origin-embedder-policy") || "BRAK";
      const corp = resp.headers.get("cross-origin-resource-policy") || "BRAK";
      headersInfo = `status=${resp.status}, COOP=${coop}, COEP=${coep}, CORP=${corp}`;
    } catch (e) {
      headersInfo = "fetch_err:" + e.message;
    }

    // 2. Sprawdz, czy silnik V8 w WebView ma jakakolwiek obsluge pamieci wspoldzielonej WASM
    let wasmShared = "ok";
    try {
      new WebAssembly.Memory({ initial: 1, maximum: 2, shared: true });
    } catch (e) {
      wasmShared = "err:" + e.name + ":" + e.message;
    }

    console.log("[WAk Call Check v4] SAB_CHECK:", JSON.stringify({
      coi: !!window.crossOriginIsolated,
      sab: typeof SharedArrayBuffer !== "undefined",
      atomics: typeof Atomics !== "undefined",
      wasmShared,
      headers: headersInfo
    }));

    // 3. Zajrzyj WYŁĄCZNIE w istniejący moduł WAWebVoipGatingUtils (zero spamu bledow!)
    if (typeof window.require !== "function") {
      console.log("[WAk Call Check v4] GATING: brak window.require");
      return;
    }

    try {
      const mod = window.require("WAWebVoipGatingUtils");
      if (!mod) {
        console.log("[WAk Call Check v4] GATING: brak modulu WAWebVoipGatingUtils");
        return;
      }

      const fnReason = mod.getUnsupportedBrowserReason;
      const reasonBefore = typeof fnReason === "function" ? fnReason() : "brak_fn";
      const reasonSrc = typeof fnReason === "function"
        ? Function.prototype.toString.call(fnReason).replace(/\s+/g, " ").slice(0, 600)
        : "brak";

      const browserKeys = Object.keys(mod).filter(k => /browser|support|sab|shared|array|reason|eligib/i.test(k));
      const keySummary = {};
      for (const k of browserKeys) {
        const v = mod[k];
        if (typeof v === "function" && v.length === 0) {
          try {
            keySummary[k] = v();
          } catch (e) {
            keySummary[k] = "ERR:" + e.message;
          }
        } else {
          keySummary[k] = typeof v;
        }
      }

      console.log("[WAk Call Check v4] GATING_SRC:", reasonSrc);
      console.log("[WAk Call Check v4] GATING_KEYS:", JSON.stringify({
        reasonBefore,
        keys: keySummary
      }));

      // 4. Test obejscia samej blokady przycisku (zeby zobaczyc, czy dzwonienie po kliku faktycznie wymaga SAB)
      const patchResults = {};
      const desc = Object.getOwnPropertyDescriptor(mod, "getUnsupportedBrowserReason");
      if (desc && (desc.writable || desc.configurable)) {
        try {
          Object.defineProperty(mod, "getUnsupportedBrowserReason", {
            value: () => null,
            writable: true,
            configurable: true
          });
          patchResults.reasonPatched = true;
          patchResults.reasonAfter = mod.getUnsupportedBrowserReason();
        } catch (e) {
          patchResults.reasonPatched = "err:" + e.message;
        }
      } else {
        patchResults.reasonPatched = "frozen_or_nonwritable";
      }

      for (const k of browserKeys) {
        if (k === "getUnsupportedBrowserReason") continue;
        if (/isBrowserSupported|isVoipBrowserSupported|supportsWebCalling|isCallingSupported/i.test(k) && keySummary[k] === false) {
          const d = Object.getOwnPropertyDescriptor(mod, k);
          if (d && (d.writable || d.configurable)) {
            try {
              Object.defineProperty(mod, k, {
                value: () => true,
                writable: true,
                configurable: true
              });
              patchResults[k] = "patched->true";
            } catch (e) {
              patchResults[k] = "err:" + e.message;
            }
          }
        }
      }

      console.log("[WAk Call Check v4] PATCH_TEST:", JSON.stringify(patchResults));
    } catch (e) {
      console.log("[WAk Call Check v4] GATING_ERR:", e.message);
    }
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    setTimeout(runCheckAndUnlockTest, 1600);
    console.log("[WAk Call Check v4] Aktywny!");
  }

  start();
})();
