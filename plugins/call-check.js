(() => {
  if (window.__wakCallCheckV3) return;
  window.__wakCallCheckV3 = true;
  window.__wakCallCheckV2 = true;
  window.__wakCallCheckV1 = true;

  let envDone = false;
  let fiberLogged = false;

  function testBlobWorker() {
    return new Promise(resolve => {
      let settled = false;
      const done = val => {
        if (!settled) {
          settled = true;
          resolve(val);
        }
      };
      setTimeout(() => done("timeout"), 1200);
      try {
        const code = `
          const uad = self.navigator.userAgentData;
          self.postMessage({
            ua: self.navigator.userAgent,
            plat: self.navigator.platform,
            uad: uad ? (uad.platform + "/mob=" + uad.mobile) : "brak",
            hasRTC: typeof RTCPeerConnection !== "undefined"
          });
        `;
        const blob = new Blob([code], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        const w = new Worker(url);
        w.onmessage = ev => {
          try { w.terminate(); URL.revokeObjectURL(url); } catch (_) {}
          done(ev.data);
        };
        w.onerror = ev => {
          try { w.terminate(); URL.revokeObjectURL(url); } catch (_) {}
          done("err:" + (ev.message || "worker"));
        };
      } catch (e) {
        done("catch:" + e.message);
      }
    });
  }

  function scanWhatsAppModules() {
    const out = {
      hasRequire: typeof window.require === "function",
      hasD: typeof window.__d === "function",
      hasWebpack: Array.isArray(window.webpackChunkwhatsapp_web_client),
      matchedMods: [],
      checks: []
    };

    if (typeof window.require !== "function") return out;

    try {
      const dbg = window.require("__debug");
      const map = dbg && (dbg.modulesMap || dbg.modules);
      if (!map || typeof map !== "object") {
        out.debugInfo = "brak modulesMap";
        return out;
      }

      const allNames = Object.keys(map);
      out.totalMods = allNames.length;

      const prioRe = /(voip|call).*(support|browser|compat|eligib|capab|gating|check|web)|browser.*(voip|call|support)/i;
      const broadRe = /(voip|calling)/i;

      const prio = allNames.filter(n => prioRe.test(n)).slice(0, 20);
      const broad = allNames.filter(n => broadRe.test(n) && !prio.includes(n)).slice(0, 20);

      out.matchedMods = prio.concat(broad.slice(0, 10));

      const toInspect = prio.slice(0, 12);
      for (const name of toInspect) {
        try {
          const mod = window.require(name);
          if (!mod || (typeof mod !== "object" && typeof mod !== "function")) continue;
          const keys = Object.keys(mod);
          for (const k of keys) {
            if (!/(support|browser|compat|eligib|can.*call|voip|reason|check|enabl|web)/i.test(k)) continue;
            const v = mod[k];
            if (typeof v === "boolean" || typeof v === "string" || typeof v === "number") {
              out.checks.push(`${name}.${k}=${JSON.stringify(v)}`);
            } else if (typeof v === "function") {
              let resStr = "";
              if (v.length === 0 && /^(is|can|has|get|supports|check)/i.test(k)) {
                try {
                  const r = v();
                  if (typeof r === "boolean" || typeof r === "string" || typeof r === "number" || r === null || r === undefined) {
                    resStr = ` => ${JSON.stringify(r)}`;
                  }
                } catch (ce) {
                  resStr = ` => ERR(${ce.message})`;
                }
              }
              const src = Function.prototype.toString.call(v).replace(/\s+/g, " ").slice(0, 240);
              out.checks.push(`${name}.${k}()${resStr} | ${src}`);
            }
            if (out.checks.length >= 18) break;
          }
        } catch (_) {}
        if (out.checks.length >= 18) break;
      }
    } catch (e) {
      out.err = e.message;
    }

    return out;
  }

  async function runDiagnostics() {
    if (envDone) return;
    envDone = true;

    const workerRes = await testBlobWorker();

    const api = {
      SharedWorker: typeof SharedWorker !== "undefined",
      Worker: typeof Worker !== "undefined",
      gdm: !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
      setSinkId: !!(window.HTMLMediaElement && HTMLMediaElement.prototype && "setSinkId" in HTMLMediaElement.prototype),
      pip: !!document.pictureInPictureEnabled,
      docPip: "documentPictureInPicture" in window,
      mediaRec: typeof MediaRecorder !== "undefined",
      trackGen: typeof MediaStreamTrackGenerator !== "undefined",
      audioEnc: typeof AudioEncoder !== "undefined",
      transceiver: !!(window.RTCPeerConnection && RTCPeerConnection.prototype && "addTransceiver" in RTCPeerConnection.prototype),
      locks: !!navigator.locks,
      bc: typeof BroadcastChannel !== "undefined",
      storageDir: !!(navigator.storage && navigator.storage.getDirectory),
      worker: workerRes
    };

    console.log("[WAk Call Check v3] API:", JSON.stringify(api));

    const mods = scanWhatsAppModules();
    console.log("[WAk Call Check v3] MODS:", JSON.stringify({
      req: mods.hasRequire,
      d: mods.hasD,
      wp: mods.hasWebpack,
      total: mods.totalMods || 0,
      names: mods.matchedMods,
      err: mods.err || mods.debugInfo || ""
    }));

    if (mods.checks && mods.checks.length > 0) {
      mods.checks.forEach((c, idx) => {
        console.log(`[WAk Call Check v3] CHK${idx}:`, c);
      });
    }
  }

  function inspectDisabledCallButtonFiber() {
    if (fiberLogged) return;
    const header = document.querySelector("#main header");
    if (!header) return;

    const btns = Array.from(header.querySelectorAll('button, [role="button"]'));
    const target = btns.find(b => {
      const a = (b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || "");
      return /nie obsługuje|doesn.?t support|połącz|call/i.test(a) || b.disabled;
    });
    if (!target) return;

    fiberLogged = true;
    const fiberKey = Object.keys(target).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
    if (!fiberKey) {
      console.log("[WAk Call Check v3] FIBER: brak klucza React na przycisku");
      return;
    }

    const trail = [];
    let f = target[fiberKey];
    for (let i = 0; i < 14 && f; i++, f = f.return) {
      const t = f.type;
      const name = typeof t === "string"
        ? t
        : (t && (t.displayName || t.name)) || "anon";
      const props = f.memoizedProps || {};
      const interesting = {};
      for (const k of Object.keys(props)) {
        if (/disabl|support|reason|call|voip|browser|eligib|tooltip|aria|title|gating/i.test(k)) {
          const val = props[k];
          if (typeof val === "boolean" || typeof val === "string" || typeof val === "number") {
            interesting[k] = val;
          }
        }
      }
      if (Object.keys(interesting).length > 0 || (typeof t !== "string" && name !== "anon")) {
        trail.push({ i, name, props: interesting });
      }
    }

    console.log("[WAk Call Check v3] FIBER:", JSON.stringify(trail));
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    setTimeout(runDiagnostics, 1800);

    const obs = new MutationObserver(() => {
      if (!fiberLogged && document.querySelector("#main header")) {
        setTimeout(inspectDisabledCallButtonFiber, 500);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });

    console.log("[WAk Call Check v3] Aktywny!");
  }

  start();
})();
