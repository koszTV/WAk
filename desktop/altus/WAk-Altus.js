// WAk 1.2 dla Altusa: dodatki z https://github.com/koszTV/WAk
// Altus → Scripts → Scripts Manager → Add Script. Wklej całość, When to run: Document start.
// Wszystko działa na tym komputerze. Skrypt niczego nie wysyła i sam się nie aktualizuje.
(async () => {
  "use strict";
  if (location.hostname !== "web.whatsapp.com" || window.__wakAltus) return;
  window.__wakAltus = true;
  const VERSION = "1.2";
  // ------------------------------------------------------------- wspólne dla dodatków na komputerze
  // Klawisze od pierwszej chwili: przy „Document start” żaden inny skrypt nie zdąży ich przechwycić.
  const desk = window.__wakDesktop = { cfg: null, keys: [], log: [], start: document.readyState };
  window.addEventListener("keydown", e => { for (const fn of desk.keys) { fn(e); if (e.defaultPrevented) return; } }, true);
  const KEY = "wak_altus_v1", DB = "wak_altus", make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v != null) el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  // Pamięć strony znika po wylogowaniu z WhatsAppa, więc notatki i szablony mają drugą kopię w osobnej bazie.
  const files = new Map(), open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
  let db = null, film = null; // film: { blob, url }
  const read = base => new Promise((ok, no) => { const r = base.transaction("files").objectStore("files").openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(base); if (typeof c.value === "string") files.set(c.key, c.value); else if (c.key === "film" && c.value instanceof Blob) film = { blob: c.value, url: URL.createObjectURL(c.value) }; c.continue(); }; r.onerror = () => no(r.error); });
  // Zablokowana baza nie może zatrzymać całego skryptu.
  try { db = await Promise.race([open().then(read), new Promise((_, no) => setTimeout(no, 15000))]); } catch (_) {}
  const local = name => { try { return localStorage.getItem(KEY + ":" + name); } catch (_) { return null; } };
  function storeGet(name) { return local(name) || files.get(name) || ""; }
  function storeSet(name, value) {
    let ok = false;
    try { localStorage.setItem(KEY + ":" + name, value); ok = true; } catch (_) {}
    if (db) try { db.transaction("files", "readwrite").objectStore("files").put(value, name); files.set(name, value); ok = true; } catch (_) {}
    return ok;
  }

  let note = null, noteTimer = 0;
  function toast(text) {
    if (!note) { note = make("div", { id: "wak-altus-toast", role: "status", style: "position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:2147483647;max-width:min(520px,80vw);padding:10px 16px;border-radius:12px;background:#10171c;color:#f1f5f7;border:1px solid #33414b;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 22px #000a;pointer-events:none" }); }
    note.textContent = String(text);
    document.documentElement.append(note);
    clearTimeout(noteTimer); noteTimer = setTimeout(() => note.remove(), 3500);
  }
  function saveBase64File(dataUrl, name) {
    const [head, body] = String(dataUrl).split(","), bytes = Uint8Array.from(atob(body || ""), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: /:([^;]+)/.exec(head)?.[1] || "application/json" })), a = make("a", { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  if (!window.WAk) window.WAk = { toast, storeGet, storeSet, saveBase64File, setOverlayOpen() {} };

  const cfg = { off: [], live: null, power: 60, voice: true, enter: true, dim: 20, pos: null };
  try {
    const raw = JSON.parse(storeGet("settings") || "{}");
    if (Array.isArray(raw.off)) cfg.off = raw.off.filter(v => typeof v === "string").slice(0, 20);
    if (["rain", "snow", "stars", "aurora"].includes(raw.live)) cfg.live = raw.live;
    if (Number.isFinite(raw.power)) cfg.power = Math.min(100, Math.max(20, raw.power));
    if (Number.isFinite(raw.dim)) cfg.dim = Math.min(80, Math.max(0, raw.dim));
    for (const k of ["voice", "enter"]) if (typeof raw[k] === "boolean") cfg[k] = raw[k];
    if (Number.isFinite(raw.pos?.x) && Number.isFinite(raw.pos?.y)) cfg.pos = { x: raw.pos.x, y: raw.pos.y };
  } catch (_) {}
  const keep = () => storeSet("settings", JSON.stringify(cfg));
  desk.cfg = cfg;
  while (!document.body || document.readyState === "loading") await new Promise(ok => setTimeout(ok, 30));
  const started = new Set(cfg.off), broken = new Set();
  /** Jeden zepsuty dodatek nie zatrzymuje pozostałych. */
  function run(id, start) { if (cfg.off.includes(id)) return; try { start(); } catch (e) { broken.add(id); console.error("[WAk] " + id, e); } }

  // ===== ghost-mode.js
  run("ghost", () => {
(() => {
  if (window.__wakGhostModeV1) return;
  window.__wakGhostModeV1 = true;

  const CFG_KEY = "wak_ghost_mode_cfg_v1";
  const POS_KEY = "wak_ghost_mode_pos_v1";
  const STYLE_ID = "wak-ghost-mode-v1-style";
  const BTN_ID = "wak-ghost-btn";
  const MODAL_ID = "wak-ghost-modal";
  const TOAST_ID = "wak-ghost-toast";

  const defaultCfg = {
    enabled: true,
    blockTyping: true,
    blockRead: true,
    blockOnline: false,
    showToast: false
  };

  function loadCfg() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return { ...defaultCfg };
      return { ...defaultCfg, ...JSON.parse(raw) };
    } catch (_) {
      return { ...defaultCfg };
    }
  }

  function saveCfg() {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  let cfg = loadCfg();

  const stats = {
    typing: 0,
    read: 0,
    online: 0,
    hooksStanza: [],
    hooksTyping: [],
    hooksRead: [],
    hooksOnline: [],
    events: []
  };

  const hookedSet = new Set();
  let candidateModNames = null;
  let toastTimer = 0;
  let typingToastAt = 0;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // --- REJESTRACJA ZABLOKOWANYCH ZDARZEN ---
  function recordBlock(kind, detail, source) {
    if (kind === "typing") stats.typing++;
    else if (kind === "read") stats.read++;
    else if (kind === "online") stats.online++;

    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    const entry = `${ts} [${kind}] ${detail} (${source})`;
    stats.events.unshift(entry);
    if (stats.events.length > 20) stats.events.length = 20;

    console.log("[WAk Ghost v1] ZABLOKOWANO:", entry);
    updateModalLiveStats();

    // Przy pisaniu napis wyskakiwałby co kilka sekund i zasłaniał nazwisko. Wystarczy raz na 10 minut, reszta jest w statystykach.
    if (cfg.showToast && (kind !== "typing" || Date.now() - typingToastAt > 600000)) {
      if (kind === "typing") typingToastAt = Date.now();
      showMiniToast(`Zablokowano: ${detail}`);
    }
  }

  function showMiniToast(text) {
    let node = document.getElementById(TOAST_ID);
    if (!node) {
      node = el("div");
      node.id = TOAST_ID;
      document.body.appendChild(node);
    }
    node.textContent = `👻 ${text}`;
    node.classList.add("wak-gt-show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      node.classList.remove("wak-gt-show");
    }, 1800);
  }

  // --- ANALIZA PAKIETOW (STANZA / WAP NODE) ---
  function getStanzaBlockInfo(node) {
    if (!cfg.enabled || !node || typeof node !== "object") return null;
    if (typeof node.tag !== "string") return null;

    const tag = node.tag.toLowerCase();
    const attrs = (node.attrs && typeof node.attrs === "object") ? node.attrs : {};

    if (cfg.blockTyping && tag === "chatstate") {
      let detail = "pisze...";
      try {
        if (Array.isArray(node.content)) {
          for (const ch of node.content) {
            if (!ch || typeof ch !== "object") continue;
            const ctag = String(ch.tag || "").toLowerCase();
            if (ctag === "paused") {
              detail = "przestał pisać";
            } else if (ctag === "composing") {
              const media = ch.attrs && ch.attrs.media ? String(ch.attrs.media).toLowerCase() : "";
              detail = media === "audio" ? "nagrywa głosówkę..." : "pisze...";
            }
          }
        }
      } catch (_) {}
      return { kind: "typing", detail };
    }

    if (cfg.blockRead && tag === "receipt") {
      const type = String(attrs.type || "").toLowerCase();
      if (type === "read") {
        return { kind: "read", detail: "niebieskie ptaszki (odczyt)" };
      }
      if (type === "played") {
        return { kind: "read", detail: "odsłuchanie głosówki" };
      }
    }

    if (cfg.blockOnline && tag === "presence") {
      const type = String(attrs.type || "").toLowerCase();
      if (!type || type === "available") {
        return { kind: "online", detail: "status online" };
      }
    }

    return null;
  }

  // --- BEZPIECZNE PODMIENIANIE FUNKCJI W MODULACH WHATSAPPA ---
  function wrapExportFn(mod, modName, prop, wrapperFactory, bucket, tagLabel) {
    const key = `${modName}.${prop}`;
    if (hookedSet.has(key)) return false;

    let orig;
    try {
      orig = mod[prop];
    } catch (_) {
      return false;
    }
    if (typeof orig !== "function") return false;
    if (orig.__wakGhostWrapped) {
      hookedSet.add(key);
      return false;
    }

    const desc = Object.getOwnPropertyDescriptor(mod, prop);
    if (desc && !desc.writable && !desc.configurable) return false;

    const wrapped = wrapperFactory(orig, key);
    wrapped.__wakGhostWrapped = true;

    try {
      Object.defineProperty(mod, prop, {
        value: wrapped,
        writable: true,
        configurable: true,
        enumerable: desc ? desc.enumerable : true
      });
      hookedSet.add(key);
      if (!bucket.includes(tagLabel || key)) {
        bucket.push(tagLabel || key);
      }
      return true;
    } catch (_) {
      try {
        mod[prop] = wrapped;
        hookedSet.add(key);
        if (!bucket.includes(tagLabel || key)) {
          bucket.push(tagLabel || key);
        }
        return true;
      } catch (__) {
        return false;
      }
    }
  }

  const STANZA_FN_RE = /^(deprecatedCastStanza|castStanza|sendSmaxStanza|sendStanza)$/i;
  const TYPING_FN_RE = /^(sendChatStateComposing|sendChatStateRecording|sendChatStatePaused|markComposing|markRecording|markPaused|sendComposing|sendRecording|sendPaused)$/i;
  const READ_DIRECT_FN_RE = /^(sendReadReceipt|sendReadReceipts|sendPlayedReceipt|sendViewOnceReceipt)$/i;
  const READ_AGG_FN_RE = /^(sendAggregateReceipts)$/i;
  const ONLINE_FN_RE = /^(sendPresenceAvailable|markAvailable|sendAvailablePresence)$/i;

  function inspectAndHookModule(modName, mod) {
    if (!mod || (typeof mod !== "object" && typeof mod !== "function")) return 0;

    let count = 0;
    let keys;
    try {
      keys = Object.keys(mod);
    } catch (_) {
      return 0;
    }

    for (const k of keys) {
      if (STANZA_FN_RE.test(k)) {
        const ok = wrapExportFn(
          mod,
          modName,
          k,
          (orig, srcName) => function (...args) {
            const hit = getStanzaBlockInfo(args[0]);
            if (hit) {
              recordBlock(hit.kind, hit.detail, srcName);
              return Promise.resolve();
            }
            return orig.apply(this, args);
          },
          stats.hooksStanza,
          `${modName}.${k}`
        );
        if (ok) count++;
        continue;
      }

      if (TYPING_FN_RE.test(k)) {
        const ok = wrapExportFn(
          mod,
          modName,
          k,
          (orig, srcName) => function (...args) {
            if (cfg.enabled && cfg.blockTyping) {
              const lower = k.toLowerCase();
              const detail = lower.includes("record")
                ? "nagrywa głosówkę..."
                : (lower.includes("pause") ? "przestał pisać" : "pisze...");
              recordBlock("typing", detail, srcName);
              return Promise.resolve();
            }
            return orig.apply(this, args);
          },
          stats.hooksTyping,
          `${modName}.${k}`
        );
        if (ok) count++;
        continue;
      }

      if (READ_DIRECT_FN_RE.test(k)) {
        const ok = wrapExportFn(
          mod,
          modName,
          k,
          (orig, srcName) => function (...args) {
            if (cfg.enabled && cfg.blockRead) {
              const detail = k.toLowerCase().includes("play")
                ? "odsłuchanie głosówki"
                : "niebieskie ptaszki (odczyt)";
              recordBlock("read", detail, srcName);
              return Promise.resolve();
            }
            return orig.apply(this, args);
          },
          stats.hooksRead,
          `${modName}.${k}`
        );
        if (ok) count++;
        continue;
      }

      if (READ_AGG_FN_RE.test(k)) {
        const ok = wrapExportFn(
          mod,
          modName,
          k,
          (orig, srcName) => function (...args) {
            if (cfg.enabled && cfg.blockRead) {
              const hasReadType = args.some(a =>
                typeof a === "string" && (a === "read" || a === "played")
              );
              if (hasReadType) {
                recordBlock("read", "niebieskie ptaszki (zbiorcze)", srcName);
                return Promise.resolve();
              }
            }
            return orig.apply(this, args);
          },
          stats.hooksRead,
          `${modName}.${k}`
        );
        if (ok) count++;
        continue;
      }

      if (ONLINE_FN_RE.test(k)) {
        const ok = wrapExportFn(
          mod,
          modName,
          k,
          (orig, srcName) => function (...args) {
            if (cfg.enabled && cfg.blockOnline) {
              recordBlock("online", "status online", srcName);
              return Promise.resolve();
            }
            return orig.apply(this, args);
          },
          stats.hooksOnline,
          `${modName}.${k}`
        );
        if (ok) count++;
      }
    }

    return count;
  }

  const MOD_INCLUDE_RE = /(chatstate|composing|presence|receipt|sendseen|unreadchataction|caststanza|smax|stanza|socket|comms|wap)/i;
  const MOD_EXCLUDE_RE = /(view|component|modal|icon|svg|style|css|emoji|sticker|gif|voip|call|backup|crypto|signal|schema|table|test|mock|story|status|channel|newsletter|community|catalog|payment|cart|order)/i;
  const MOD_SAFE_REQUIRE_RE = /(WAWebChatStateBridge|WAWebSendChatState|WAWebPresenceChatAction|WAWebPresenceBridge|WAWebSendReadReceipt|WAWebUpdateUnreadChatAction|WADeprecatedCastStanza|WAWap|WAWebSocket|WAWebComms)/i;

  function scanAndAttachHooks(allowSafeRequire) {
    if (typeof window.require !== "function") return 0;

    let dbg;
    try {
      dbg = window.require("__debug");
    } catch (_) {
      return 0;
    }

    const map = dbg && (dbg.modulesMap || dbg.modules);
    if (!map || typeof map !== "object") return 0;

    if (!candidateModNames) {
      candidateModNames = Object.keys(map).filter(n =>
        MOD_INCLUDE_RE.test(n) && !MOD_EXCLUDE_RE.test(n)
      );
    }

    let added = 0;
    for (const name of candidateModNames) {
      const entry = map[name];
      if (!entry || entry.hasError) continue;

      let mod = null;
      if (entry.exports && (typeof entry.exports === "object" || typeof entry.exports === "function")) {
        mod = entry.exports;
      } else if (allowSafeRequire && MOD_SAFE_REQUIRE_RE.test(name)) {
        try {
          mod = window.require(name);
        } catch (_) {
          mod = null;
        }
      }

      if (mod) {
        added += inspectAndHookModule(name, mod);
      }
    }

    if (added > 0) {
      updateModalLiveStats();
      console.log("[WAk Ghost v1] Podpięto haki:", {
        stanza: stats.hooksStanza.length,
        typing: stats.hooksTyping.length,
        read: stats.hooksRead.length,
        online: stats.hooksOnline.length
      });
    }

    return added;
  }

  // --- STYLE ---
  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${BTN_ID} {
        position: fixed;
        right: 12px;
        top: 132px;
        width: 42px;
        height: 42px;
        border-radius: 50%;
        border: 2px solid #2a3942;
        background: rgba(17, 27, 33, 0.92);
        color: #e9edef;
        font-size: 20px;
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99990;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        cursor: pointer;
        padding: 0;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
      }

      #${BTN_ID}.wak-gm-on {
        border-color: #00a884;
        box-shadow: 0 0 0 2px rgba(0, 168, 132, 0.28), 0 4px 14px rgba(0, 0, 0, 0.5);
      }

      #${BTN_ID} .wak-gm-dot {
        position: absolute;
        right: 2px;
        bottom: 2px;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: #8696a0;
        border: 1.5px solid #111b21;
      }

      #${BTN_ID}.wak-gm-on .wak-gm-dot {
        background: #00e676;
      }

      #${TOAST_ID} {
        position: fixed;
        top: 14px;
        left: 50%;
        transform: translateX(-50%) translateY(-12px);
        background: rgba(17, 27, 33, 0.96);
        color: #e9edef;
        border: 1px solid #00a884;
        border-radius: 999px;
        padding: 6px 14px;
        font-size: 12px;
        font-family: system-ui, -apple-system, sans-serif;
        font-weight: 500;
        z-index: 99999;
        pointer-events: none;
        opacity: 0;
        white-space: nowrap;
        max-width: 90vw;
        overflow: hidden;
        text-overflow: ellipsis;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);
        transition: opacity 0.18s ease, transform 0.18s ease;
      }

      #${TOAST_ID}.wak-gt-show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }

      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.65);
        z-index: 99995;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 16px;
        box-sizing: border-box;
        font-family: system-ui, -apple-system, sans-serif;
      }

      #${MODAL_ID}.wak-gm-open {
        display: flex;
      }

      #${MODAL_ID} .wak-gm-card {
        width: 100%;
        max-width: 360px;
        max-height: 86dvh;
        overflow-y: auto;
        background: #111b21;
        color: #e9edef;
        border: 1px solid #2a3942;
        border-radius: 16px;
        padding: 16px;
        box-sizing: border-box;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.6);
      }

      #${MODAL_ID} .wak-gm-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
      }

      #${MODAL_ID} .wak-gm-title {
        font-size: 17px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      #${MODAL_ID} .wak-gm-close {
        background: #202c33;
        color: #e9edef;
        border: none;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        font-size: 16px;
        cursor: pointer;
      }

      #${MODAL_ID} .wak-gm-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid #202c33;
      }

      #${MODAL_ID} .wak-gm-row.wak-gm-last {
        border-bottom: none;
      }

      #${MODAL_ID} .wak-gm-lbl {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      #${MODAL_ID} .wak-gm-lbl b {
        font-size: 14px;
        font-weight: 600;
      }

      #${MODAL_ID} .wak-gm-lbl span {
        font-size: 11.5px;
        color: #8696a0;
      }

      #${MODAL_ID} .wak-gm-sw {
        position: relative;
        width: 44px;
        height: 24px;
        flex: 0 0 auto;
      }

      #${MODAL_ID} .wak-gm-sw input {
        opacity: 0;
        width: 0;
        height: 0;
      }

      #${MODAL_ID} .wak-gm-slider {
        position: absolute;
        inset: 0;
        background: #374248;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.18s ease;
      }

      #${MODAL_ID} .wak-gm-slider::before {
        content: "";
        position: absolute;
        width: 18px;
        height: 18px;
        left: 3px;
        top: 3px;
        background: #e9edef;
        border-radius: 50%;
        transition: transform 0.18s ease;
      }

      #${MODAL_ID} .wak-gm-sw input:checked + .wak-gm-slider {
        background: #00a884;
      }

      #${MODAL_ID} .wak-gm-sw input:checked + .wak-gm-slider::before {
        transform: translateX(20px);
      }

      #${MODAL_ID} .wak-gm-stats {
        margin-top: 12px;
        padding: 10px;
        background: #202c33;
        border-radius: 10px;
        font-size: 12px;
        color: #d1d7db;
        line-height: 1.5;
        white-space: pre-line;
      }

      #${MODAL_ID} .wak-gm-log {
        margin-top: 8px;
        max-height: 92px;
        overflow-y: auto;
        font-family: ui-monospace, monospace;
        font-size: 10.5px;
        color: #8696a0;
        white-space: pre-wrap;
        word-break: break-word;
      }

      #${MODAL_ID} .wak-gm-actions {
        display: flex;
        gap: 8px;
        margin-top: 12px;
      }

      #${MODAL_ID} .wak-gm-act {
        flex: 1;
        padding: 9px 10px;
        border-radius: 10px;
        border: 1px solid #2a3942;
        background: #202c33;
        color: #e9edef;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }

      #${MODAL_ID} .wak-gm-act.primary {
        background: #00a884;
        color: #111b21;
        border-color: #00a884;
      }
    `;
    document.head.appendChild(style);
  }

  function updateButtonAppearance() {
    const btn = document.getElementById(BTN_ID);
    if (!btn) return;
    btn.classList.toggle("wak-gm-on", !!cfg.enabled);
    btn.style.opacity = cfg.enabled ? "0.95" : "0.62";
  }

  function buildDiagReport() {
    return JSON.stringify({
      v: "Ghost-v1",
      cfg,
      counts: {
        typing: stats.typing,
        read: stats.read,
        online: stats.online
      },
      hooks: {
        stanza: stats.hooksStanza,
        typing: stats.hooksTyping,
        read: stats.hooksRead,
        online: stats.hooksOnline
      },
      candidates: candidateModNames ? candidateModNames.length : 0,
      lastEvents: stats.events.slice(0, 10)
    });
  }

  function updateModalLiveStats() {
    const box = document.getElementById("wak-gm-stats-txt");
    const log = document.getElementById("wak-gm-log-txt");
    if (!box || !log) return;

    const totalHooks =
      stats.hooksStanza.length +
      stats.hooksTyping.length +
      stats.hooksRead.length +
      stats.hooksOnline.length;

    box.textContent =
      `Zablokowano w tej sesji:\n` +
      `Pisze/nagrywa: ${stats.typing}  |  Ptaszki: ${stats.read}  |  Online: ${stats.online}\n` +
      `Podpięte haki: ${totalHooks} (pakiety: ${stats.hooksStanza.length}, pisanie: ${stats.hooksTyping.length}, odczyt: ${stats.hooksRead.length})`;

    log.textContent = stats.events.length > 0
      ? stats.events.slice(0, 6).join("\n")
      : "Jeszcze nic nie zablokowano — zacznij coś pisać w dowolnym czacie, żeby przetestować.";
  }

  function openModal() {
    scanAndAttachHooks(true);
    let modal = document.getElementById(MODAL_ID);
    if (!modal) modal = createModal();
    syncModalInputs();
    updateModalLiveStats();
    modal.classList.add("wak-gm-open");
  }

  function closeModal() {
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove("wak-gm-open");
  }

  function syncModalInputs() {
    const map = [
      ["wak-gm-in-enabled", "enabled"],
      ["wak-gm-in-typing", "blockTyping"],
      ["wak-gm-in-read", "blockRead"],
      ["wak-gm-in-online", "blockOnline"],
      ["wak-gm-in-toast", "showToast"]
    ];
    for (const [id, key] of map) {
      const inp = document.getElementById(id);
      if (inp) inp.checked = !!cfg[key];
    }
  }

  function buildToggleRow(id, key, title, desc, isLast) {
    const row = el("div", isLast ? "wak-gm-row wak-gm-last" : "wak-gm-row");
    const lbl = el("div", "wak-gm-lbl");
    lbl.appendChild(el("b", "", title));
    lbl.appendChild(el("span", "", desc));

    const sw = el("label", "wak-gm-sw");
    const inp = document.createElement("input");
    inp.type = "checkbox";
    inp.id = id;
    inp.checked = !!cfg[key];
    inp.addEventListener("change", () => {
      cfg[key] = !!inp.checked;
      saveCfg();
      updateButtonAppearance();
    });

    sw.appendChild(inp);
    sw.appendChild(el("span", "wak-gm-slider"));
    row.appendChild(lbl);
    row.appendChild(sw);
    return row;
  }

  function createModal() {
    const modal = el("div");
    modal.id = MODAL_ID;

    const card = el("div", "wak-gm-card");

    const hdr = el("div", "wak-gm-hdr");
    hdr.appendChild(el("div", "wak-gm-title", "👻 Tryb ducha"));
    const closeBtn = el("button", "wak-gm-close", "✕");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeModal);
    hdr.appendChild(closeBtn);
    card.appendChild(hdr);

    card.appendChild(buildToggleRow("wak-gm-in-enabled", "enabled", "Tryb ducha (główny)", "Włącza lub wyłącza wszystkie blokady naraz", false));
    card.appendChild(buildToggleRow("wak-gm-in-typing", "blockTyping", "Ukryj „pisze...” i „nagrywa...”", "Druga osoba nie widzi, kiedy piszesz lub nagrywasz", false));
    card.appendChild(buildToggleRow("wak-gm-in-read", "blockRead", "Blokuj niebieskie ptaszki", "Czytasz wiadomości i słuchasz głosówek bez potwierdzenia", false));
    card.appendChild(buildToggleRow("wak-gm-in-online", "blockOnline", "Ukryj status „online”", "Nie wysyła informacji, że masz otwartą apkę", false));
    card.appendChild(buildToggleRow("wak-gm-in-toast", "showToast", "Podgląd blokad na żywo", "Pokazuje mały dymek u góry, gdy coś zablokuje (do testów)", true));

    const statsWrap = el("div", "wak-gm-stats");
    const statsTxt = el("div");
    statsTxt.id = "wak-gm-stats-txt";
    const logTxt = el("div", "wak-gm-log");
    logTxt.id = "wak-gm-log-txt";
    statsWrap.appendChild(statsTxt);
    statsWrap.appendChild(logTxt);
    card.appendChild(statsWrap);

    const actions = el("div", "wak-gm-actions");
    const resetBtn = el("button", "wak-gm-act", "Wyzeruj licznik");
    resetBtn.type = "button";
    resetBtn.addEventListener("click", () => {
      stats.typing = 0;
      stats.read = 0;
      stats.online = 0;
      stats.events = [];
      updateModalLiveStats();
    });

    const copyBtn = el("button", "wak-gm-act primary", "Kopiuj raport");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", async () => {
      const text = buildDiagReport();
      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch (_) {}
      if (!copied) {
        try {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          copied = document.execCommand("copy");
          ta.remove();
        } catch (_) {}
      }
      showMiniToast(copied ? "Skopiowano raport!" : "Błąd kopiowania");
    });

    actions.appendChild(resetBtn);
    actions.appendChild(copyBtn);
    card.appendChild(actions);

    modal.appendChild(card);
    modal.addEventListener("click", e => {
      if (e.target === modal) closeModal();
    });

    document.body.appendChild(modal);
    return modal;
  }

  function createFloatingGhostButton() {
    if (document.getElementById(BTN_ID)) return;

    const btn = document.createElement("button");
    btn.id = BTN_ID;
    btn.setAttribute("data-wak-hub-shortcut", "1");
    window.__wakHubOpenGhost = () => { openModal(); return true; };
    btn.type = "button";
    btn.setAttribute("aria-label", "Tryb ducha");
    btn.appendChild(document.createTextNode("👻"));
    btn.appendChild(el("span", "wak-gm-dot"));

    try {
      const savedPos = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (savedPos && typeof savedPos.x === "number" && typeof savedPos.y === "number") {
        const maxX = Math.max(8, window.innerWidth - 50);
        const maxY = Math.max(8, window.innerHeight - 90);
        btn.style.left = Math.min(Math.max(6, savedPos.x), maxX) + "px";
        btn.style.top = Math.min(Math.max(6, savedPos.y), maxY) + "px";
        btn.style.right = "auto";
      }
    } catch (_) {}

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    const onStart = (cx, cy) => {
      const r = btn.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = cx;
      startY = cy;
      origLeft = r.left;
      origTop = r.top;
    };

    const onMove = (cx, cy) => {
      if (!dragging) return;
      const dx = cx - startX;
      const dy = cy - startY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (!moved) return;
      const nx = Math.min(Math.max(4, origLeft + dx), window.innerWidth - btn.offsetWidth - 4);
      const ny = Math.min(Math.max(4, origTop + dy), window.innerHeight - btn.offsetHeight - 4);
      btn.style.left = nx + "px";
      btn.style.top = ny + "px";
      btn.style.right = "auto";
    };

    const onEnd = () => {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        const r = btn.getBoundingClientRect();
        try {
          localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) }));
        } catch (_) {}
      } else {
        openModal();
      }
    };

    btn.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    btn.addEventListener("touchmove", e => {
      if (!dragging || e.touches.length !== 1) return;
      onMove(e.touches[0].clientX, e.touches[0].clientY);
      if (moved) e.preventDefault();
    }, { passive: false });

    btn.addEventListener("touchend", () => onEnd());

    btn.addEventListener("mousedown", e => {
      onStart(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", e => {
      if (dragging) onMove(e.clientX, e.clientY);
    });
    window.addEventListener("mouseup", () => {
      if (dragging) onEnd();
    });

    document.body.appendChild(btn);
    updateButtonAppearance();
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ghostV1Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      const modal = document.getElementById(MODAL_ID);
      if (modal && modal.classList.contains("wak-gm-open")) {
        closeModal();
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__ghostV1Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }

    injectStyles();
    createFloatingGhostButton();
    hookBackButton();

    setTimeout(() => scanAndAttachHooks(false), 1200);
    setTimeout(() => scanAndAttachHooks(true), 3500);
    setTimeout(() => scanAndAttachHooks(true), 8000);

    let ticks = 0;
    const iv = setInterval(() => {
      ticks++;
      scanAndAttachHooks(ticks === 2);
      if (!document.getElementById(BTN_ID) && document.body) {
        createFloatingGhostButton();
      }
      if (ticks >= 15) clearInterval(iv);
    }, 3000);

    console.log("[WAk Ghost v1] Aktywny! Tryb ducha:", cfg.enabled ? "ON" : "OFF");
  }

  start();
})();
  });
  // ===== undo-send.js
  run("undo", () => {
/* Cofnij wysłanie: po dotknięciu „Wyślij” wiadomość czeka kilka sekund w polu pisania i dopiero wtedy wychodzi.
 * Do tego czasu nic nie opuszcza telefonu, więc rozmówca nie zobaczy nawet „usunięto wiadomość”.
 * Sam przycisk „Wyślij” naciska WhatsApp jak zwykle: ten skrypt tylko opóźnia Twoje dotknięcie, raz na wiadomość. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakUndoSendV1) return;
  window.__wakUndoSendV1 = true;

  const FILE = "undo-send.js", NAME = "undo-send", KEY = "wak_undo_send_v1", TIMES = [3, 5, 10];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  let seconds = 5;
  try { const s = JSON.parse((app ? window.WAk.storeGet(NAME) : localStorage.getItem(KEY)) || "{}").seconds; if (TIMES.includes(s)) seconds = s; } catch (_) {}
  function choose(s) {
    const raw = JSON.stringify({ seconds: s });
    try { if (app ? window.WAk.storeSet(NAME, raw) !== true : (localStorage.setItem(KEY, raw), false)) throw Error("save"); seconds = s; }
    catch (_) { toast("Nie udało się zapisać"); }
  }

  const field = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  const textOf = box => String(box?.innerText || box?.textContent || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  // Emoji i wzmianki bywają obrazkami, więc sam tekst nie wystarczy do porównania.
  const contentOf = box => textOf(box) + "|" + Array.from(box?.querySelectorAll?.("img") || []).map(i => i.getAttribute("data-plain-text") || i.alt || "").join("");
  const hasContent = box => contentOf(box) !== "|" && !/^(wpisz wiadomość|type a message)\|$/i.test(contentOf(box));
  const person = () => document.querySelector("#main header span[title]")?.getAttribute("title") || "";
  function isSend(btn) {
    const label = (btn.getAttribute("aria-label") || "") + " " + (btn.title || "");
    if (/zaplanuj|schedul|później|later|głosow|voice/i.test(label)) return false;
    return /wyślij|\bsend\b/i.test(label) || !!btn.querySelector('[data-icon*="send" i]');
  }
  function sendButton() {
    const all = Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).filter(b => b.offsetWidth && isSend(b));
    return all.find(b => b.classList.contains("wak-send-fab")) || all[all.length - 1] || null;
  }

  // ------------------------------------------------------------- odliczanie
  let wait = null, passing = false;
  /** Zwraca true, gdy wiadomość została przekazana do wysłania. Tylko ta sama rozmowa i ten sam tekst. */
  function sendNow() {
    const now = wait;
    if (!now) return false;
    stop();
    const box = field(), btn = sendButton();
    if (!box || box !== now.box || person() !== now.name) { toast("Nie wysłano. Tekst czeka w rozmowie: " + (now.name || "poprzednia")); return false; }
    if (contentOf(box) !== now.content) { toast("Nie wysłano, bo tekst się zmienił"); return false; }
    if (!btn || btn.disabled) { toast("Nie wysłano. Kliknij „Wyślij” jeszcze raz"); return false; }
    passing = true;
    try { btn.click(); } finally { passing = false; }
    return true;
  }
  function stop() {
    if (!wait) return;
    clearInterval(wait.tick);
    wait = null;
    bar?.remove();
  }
  function begin(box) {
    const now = wait = { box, name: person(), content: contentOf(box), at: Date.now(), until: Date.now() + seconds * 1000, tick: 0 };
    now.tick = setInterval(() => { if (wait !== now) return; if (Date.now() >= now.until) sendNow(); else draw(); }, 100);
    draw();
  }

  window.addEventListener("click", e => {
    if (passing) return;
    const btn = e.target?.closest?.('#main footer button, #main footer [role="button"]');
    if (btn && isSend(btn) && btn === sendButton() && !btn.closest('[data-wak-media-editor], [data-wak-vsf-editor]')) {
      const box = field();
      if (!box || !hasContent(box)) return; // głosówka albo coś, czego nie znamy: bez zmian
      // Drugie dotknięcie: wyślij teraz, zwykłą drogą WhatsAppa. Drżenie palca się nie liczy.
      if (wait && wait.box === box && Date.now() - wait.at > 450) { stop(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (wait?.box !== box) { stop(); begin(box); }
      return;
    }
    // Wychodzisz z rozmowy: wiadomość ma dojść, a nie zostać w polu.
    if (wait && e.target?.closest?.('#wak-back-btn, #wak-bottom-nav, #pane-side [role="listitem"], #pane-side [role="row"], #main header [data-icon*="back"]')) sendNow();
  }, true);
  document.addEventListener("input", e => {
    if (!wait || !wait.box.contains(e.target) || contentOf(wait.box) === wait.content) return;
    stop();
    toast("Zatrzymano wysyłanie, bo zmieniasz tekst");
  }, true);
  // W tle zegary stają, więc nie czekaj.
  document.addEventListener("visibilitychange", () => { if (document.hidden) sendNow(); });
  window.addEventListener("pagehide", sendNow);

  // ------------------------------------------------------------- komputer: Enter (dokładane przez desktop/altus/build.mjs)
  // Na komputerze wysyła się Enterem, więc on też czeka. Gdy nie ma pewności, Enter działa jak zawsze.
  const CHOOSING = /(^|\s)[@:/][\p{L}\d_+-]*$/u; // otwarta lista wzmianek, emoji albo poleceń: tam Enter wybiera
  let typed = "", typing = 0;
  /** Zacząłeś następną wiadomość: poprzednia wychodzi od razu, a nowe litery wchodzą do pustego pola. */
  function putTyped(tries) {
    const box = field();
    if (box && hasContent(box) && tries > 0) { typing = setTimeout(putTyped, 15, tries - 1); return; }
    typing = 0;
    const text = typed; typed = "";
    if (!box || !text) return;
    box.focus({ preventScroll: true });
    try { document.execCommand("insertText", false, text); } catch (_) {}
  }
  /** Do raportu: co się stało z Enterem. Bez treści. */
  const why = text => { const log = window.__wakDesktop.log; log.push(new Date().toTimeString().slice(0, 8) + " " + text); if (log.length > 12) log.shift(); };
  window.__wakDesktop.keys.push(e => {
    if (e.key === "Enter" || e.key === "Escape" && wait) why(e.key + (wait ? " podczas czekania" : "") + (e.isTrusted ? "" : " sztuczny"));
    const box = field(), eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (wait && e.key === "Escape") { eat(); stop(); return; }
    if (!box || !(box === e.target || box.contains(e.target)) || e.isComposing || e.keyCode === 229) return;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey || e.getModifierState?.("AltGraph"); // ą, ę, ł
    if (typing) { if (plain && e.key.length === 1) { eat(); typed += e.key; } else if (e.key === "Enter") eat(); return; }
    if (wait && wait.box === box && plain && e.key.length === 1) { eat(); typed = e.key; sendNow(); typing = setTimeout(putTyped, 15, 40); return; }
    if (e.key !== "Enter" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (window.__wakDesktop.cfg.enter === false) { why("wyłączone"); return; }
    if (wait && wait.box === box) { eat(); sendNow(); return; }
    if (!hasContent(box)) { why("puste pole"); return; }
    if (!sendButton()) { why("nie ma przycisku Wyślij"); return; }
    if (CHOOSING.test(String(box.innerText || "").replace(/\n+$/, ""))) { why("lista podpowiedzi"); return; }
    eat();
    begin(box);
    why("czeka");
  });

  // ------------------------------------------------------------- strzałka przy „Wyślij”
  let bar = null, ring = null;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };
  const BASE = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px;touch-action:manipulation}button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}`;
  function shell(id, css, ...kids) {
    const host = make("div", { id }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = BASE + css;
    shadow.append(sheet, ...kids);
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    return host;
  }
  const SIZE = 40, ROUND = 2 * Math.PI * 17.5;
  function shape(tag, attrs) { const el = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; }
  /** Mały przycisk w polu pisania, nad zegarem WhatsAppa. Rozmowy nie zasłania; ubywające kółko pokazuje czas. */
  function draw() {
    if (!bar) {
      const svg = shape("svg", { viewBox: "0 0 40 40", "aria-hidden": "true" });
      ring = shape("circle", { cx: 20, cy: 20, r: 17.5, class: "ring", "stroke-dasharray": ROUND.toFixed(1), transform: "rotate(-90 20 20)" });
      svg.append(ring, shape("path", { d: "M17 24l-5-5 5-5M12 19h9.500a4.500 4.500 0 0 1 0 9H19" }));
      bar = shell("wak-undo-send", `.undo{position:fixed;z-index:2147483000;width:${SIZE}px;height:${SIZE}px;min-width:0;min-height:0;padding:0;border-radius:50%;background:#10171c;color:#f1f5f7}
        .undo::after{content:attr(data-left);position:absolute;right:46px;top:8px;white-space:nowrap;font-size:13px;font-weight:600;line-height:24px;padding:0 10px;border-radius:12px;background:#10171c;color:#7dd3fc}.undo::before{content:"";position:absolute;inset:-6px -2px -6px -8px}svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.ring{stroke:#7dd3fc}`,
        make("button", { type: "button", class: "undo", "data-act": "undo", "aria-label": "Cofnij wysłanie", onclick: stop }, svg));
      // Dotknięcie strzałki nie chowa klawiatury.
      bar.addEventListener("mousedown", e => e.preventDefault());
    }
    if (!wait) return;
    const left = Math.max(0, wait.until - Date.now()), btn = bar.shadowRoot.querySelector(".undo");
    btn.dataset.left = "Esc cofa · " + Math.ceil(left / 1000) + " s";
    ring.setAttribute("stroke-dashoffset", (ROUND * (1 - left / (seconds * 1000))).toFixed(1));
    const send = sendButton()?.getBoundingClientRect(), field = wait.box.getBoundingClientRect();
    if (send) {
      // Przycisk między polem a „Wyślij” to zegar. Gdy go nie ma, strzałka staje na końcu pola.
      const clock = Array.from(wait.box.closest("footer")?.querySelectorAll('button, [role="button"]') || []).map(el => el.getBoundingClientRect())
        .filter(r => r.width > 20 && r.width < 70 && r.left >= field.right - 24 && r.right <= send.left + 6 && r.bottom > send.top && r.top < send.bottom).pop();
      const x = Math.min(clock ? clock.left + clock.width / 2 : Infinity, send.left - SIZE / 2 - 3), y = send.top + send.height / 2;
      const place = { left: Math.round(x - SIZE / 2) + "px", top: Math.round(y - SIZE / 2) + "px" };
      for (const k in place) if (btn.style[k] !== place[k]) btn.style[k] = place[k];
    }
    if (!bar.isConnected) document.documentElement.append(bar);
  }

  // ------------------------------------------------------------- ustawienie czasu
  let panel = null;
  function closePanel() { if (!panel) return false; panel.remove(); panel = null; try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} return true; }
  function openPanel() {
    closePanel();
    const rows = TIMES.map(s => make("button", { type: "button", role: "radio", "data-s": s, "aria-checked": String(s === seconds), onclick: () => { choose(s); for (const b of rows) b.setAttribute("aria-checked", String(Number(b.getAttribute("data-s")) === seconds)); } }, s + " s"));
    const box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Cofnij wysłanie" },
      make("header", {}, make("h2", {}, "Cofnij wysłanie"), make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: closePanel }, "✕")),
      make("p", {}, "Ile wiadomość ma czekać, zanim wyjdzie? Cofasz ją klawiszem Esc albo strzałką ↩ obok „Wyślij”. Drugi Enter wysyła od razu. Gdy zaczniesz pisać dalej, wiadomość wyjdzie bez czekania."),
      make("div", { class: "row", role: "radiogroup", "aria-label": "Czas" }, ...rows),
      make("p", { class: "small" }, "Dotyczy wiadomości tekstowych. Zdjęcia i głosówki wychodzą od razu. Gdy przejdziesz do innej rozmowy albo zminimalizujesz okno, wiadomość wyśle się bez czekania."));
    const shade = make("div", { class: "back" }, box);
    shade.addEventListener("click", e => { if (e.target === shade) closePanel(); });
    panel = shell("wak-undo-send-panel", `.back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:center;justify-content:center}
      .box{width:100%;max-width:560px;background:#10171c;color:#f1f5f7;border-radius:20px;padding:6px 16px 20px}header{display:flex;align-items:center;min-height:52px}h2{flex:1;margin:0;font-size:18px;font-weight:600}.x{color:#f1f5f7;font-size:18px;padding:0}
      p{margin:0 0 14px;font-size:15px;line-height:1.45}.small{margin:14px 0 0;font-size:14px;color:#c3ced5}.row{display:flex;gap:8px}.row button{flex:1;min-height:50px;background:#182127;color:#f1f5f7;font-size:16px}.row [aria-checked="true"]{background:#7dd3fc;color:#08202e}`, shade);
    document.documentElement.append(panel);
    try { window.WAk?.setOverlayOpen?.(true); } catch (_) {}
  }
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__undoSend) return;
    const wrapped = () => {
      if (closePanel()) return true;
      if (wait && !document.querySelector('[data-wak-emoji-panel="1"]')) sendNow(); // panel emoji: „wstecz” zamyka tylko jego
      return typeof prev === "function" ? prev() : false;
    };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__undoSend = true;
    window.__wakHandleBack = wrapped;
  }
  setInterval(hookBack, 2000);
  (window.__wakHubTools ||= {})[FILE] = () => { openPanel(); return true; };
  hookBack();
})();
  });
  // ===== templates.js
  run("templates", () => {
/* Szablony: własne gotowe teksty. Dotknięcie wpisuje tekst w pole wiadomości, a wysyłasz zawsze sam.
 * Teksty zostają w tym telefonie. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakTemplatesV1) return;
  window.__wakTemplatesV1 = true;

  const FILE = "templates.js", NAME = "templates", KEY = "wak_templates_v1", BTN = "wak-tpl-btn", MAX = 60, MAX_TEXT = 2000;
  const FIRST = ["Oddzwonię za 10 minut.", "Jestem w drodze.", "Nie mogę teraz rozmawiać, napisz.", "Dam znać później."];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };

  // ------------------------------------------------------------- pamięć
  // Plik w aplikacji przetrwa wylogowanie z WhatsAppa; w starszym WAku pamięć strony.
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  let list = FIRST.slice(), broken = false;
  try {
    const raw = app ? window.WAk.storeGet(NAME) : localStorage.getItem(KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data?.type !== "szablony" || !Array.isArray(data.list)) throw Error("format");
      list = data.list.filter(t => typeof t === "string" && t.trim()).map(t => t.slice(0, MAX_TEXT)).slice(0, MAX);
    }
  } catch (_) { broken = true; list = []; } // nieczytelnego pliku nie nadpisujemy
  function save(next) {
    if (broken) return false;
    const raw = JSON.stringify({ app: "WAk", type: "szablony", v: 1, list: next });
    try { if (app) { if (window.WAk.storeSet(NAME, raw) !== true) return false; } else localStorage.setItem(KEY, raw); } catch (_) { return false; }
    list = next;
    return true;
  }

  // ------------------------------------------------------------- pole wiadomości
  const field = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  const plain = s => String(s || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  const textOf = box => plain(box?.innerText || box?.textContent);
  const person = () => document.querySelector("#main header span[title]")?.getAttribute("title") || "";
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  function caretToEnd(box) {
    const range = document.createRange(), sel = getSelection();
    range.selectNodeContents(box); range.collapse(false);
    sel.removeAllRanges(); sel.addRange(range);
  }
  /** Wpisuje tak, jak robi to klawiatura albo wklejanie, więc WhatsApp widzi zwykły tekst. Niczego nie wysyła. */
  async function insert(text, where) {
    const box = field();
    if (!box || where && (box !== where.box || person() !== where.name)) { toast("Otwórz rozmowę, w której chcesz użyć szablonu"); return false; }
    const before = textOf(box), wanted = plain(before + " " + text), done = () => textOf(field()) === wanted || textOf(field()) === plain(before + text);
    const value = before && !/\s$/.test(box.innerText || "") ? " " + text : text;
    box.focus({ preventScroll: true });
    caretToEnd(box);
    await pause(30); // edytor WhatsAppa musi zobaczyć nowe miejsce kursora
    if (field() !== box) return false;
    const steps = [
      () => document.execCommand("insertText", false, value),
      () => { const data = new DataTransfer(); data.setData("text/plain", value); box.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })); }
    ];
    if (value.includes("\n")) steps.reverse(); // Enter w środku tekstu jest pewny tylko przy wklejaniu
    for (const step of steps) {
      try { step(); } catch (_) {}
      for (let i = 0; i < 8 && !done(); i++) await pause(30);
      await pause(90); // edytor potrafi wycofać tekst, którego nie przyjął
      if (done()) return true;
      if (field() !== box || textOf(box) !== before) break; // coś się wpisało: nie dokładaj drugi raz
    }
    toast(textOf(field()) === before ? "Nie udało się wpisać szablonu" : "Sprawdź tekst przed wysłaniem");
    return false;
  }

  // ------------------------------------------------------------- przycisk przy polu pisania
  const NS = "http://www.w3.org/2000/svg";
  function icon(d) {
    const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const QUICK = "M4 5.5h16v10.500h-9l-4 3.500v-3.500H4zM13 7.500l-3 3.700h4l-3 3.300";
  const style = document.createElement("style");
  style.textContent = `#${BTN}{position:absolute;z-index:3;width:40px;height:40px;margin:0;padding:8px;border:0;border-radius:50%;background:transparent;color:#aebac1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    #${BTN}[hidden]{display:none !important}#${BTN} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    #${BTN}:active{opacity:.6}#${BTN}:focus-visible{outline:2px solid #7dd3fc}`;
  (document.head || document.documentElement).append(style);
  /** Leży nad pustym końcem pola, więc niczego nie przesuwa. Gdy piszesz, znika. */
  function button() {
    const box = field(), footer = box?.closest("footer");
    let btn = document.getElementById(BTN);
    if (!footer) { btn?.remove(); return; }
    if (btn && btn.parentElement !== footer) { btn.remove(); btn = null; }
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN; btn.type = "button"; btn.hidden = true; btn.setAttribute("aria-label", "Szablony"); btn.append(icon(QUICK));
      for (const n of ["touchstart", "pointerdown", "mousedown"]) btn.addEventListener(n, e => e.stopPropagation(), { passive: true });
      btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); show(); });
      footer.append(btn);
    }
    const b = box.getBoundingClientRect(), text = textOf(box);
    let near = null, edge = Infinity;
    if (b.width > 110 && (!text || /^(wpisz wiadomość|type a message)$/i.test(text)))
      for (const el of footer.querySelectorAll('button, [role="button"]')) {
        const r = el === btn ? null : el.getBoundingClientRect();
        if (r?.width > 20 && r.height > 20 && r.left >= b.right - 24 && r.left < edge && r.bottom > b.top && r.top < b.bottom) { near = r; edge = r.left; }
      }
    if (!near) { if (!btn.hidden) btn.hidden = true; return; }
    if (btn.hidden) btn.hidden = false;
    const base = (btn.offsetParent || document.documentElement).getBoundingClientRect();
    const place = { left: Math.round(edge - 42 - base.left) + "px", bottom: Math.round(base.bottom - near.bottom + (near.height - 40) / 2) + "px" };
    for (const k in place) if (btn.style[k] !== place[k]) btn.style[k] = place[k];
    const like = Array.from(footer.querySelectorAll('button, [role="button"]')).find(el => el !== btn && el.offsetWidth && el.querySelector("svg") && el.getBoundingClientRect().right <= b.left + 24);
    const color = like && getComputedStyle(like).color;
    if (color && btn.dataset.color !== color) { btn.dataset.color = color; btn.style.color = color; }
  }

  // ------------------------------------------------------------- okno
  let host = null, ui = null, target = null, editing = -1, picked = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}[hidden]{display:none !important}
    .back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:center;justify-content:center}
    .box{width:100%;max-width:560px;max-height:min(76%,560px);display:flex;flex-direction:column;background:#10171c;color:#f1f5f7;border-radius:20px;padding:6px 14px 14px;touch-action:manipulation}
    header{display:flex;align-items:center;min-height:52px}h2{flex:1;margin:0;font-size:18px;font-weight:600}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px}button:active{background:#26333c}button:focus-visible,textarea:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
    .x{color:#f1f5f7;font-size:18px;padding:0}.hint{margin:0 2px 10px;font-size:14px;line-height:1.4;color:#c3ced5}
    .list{overflow:auto;overscroll-behavior:contain}.item{display:flex;gap:6px;margin-bottom:8px}
    .use{flex:1;min-width:0;min-height:50px;padding:10px 14px;text-align:left;color:#f1f5f7;background:#182127;font-size:15px;font-weight:400;line-height:1.4;border-radius:14px}
    .use span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;white-space:pre-line}
    .pen{flex:0 0 50px;background:#182127;border-radius:14px;font-size:17px;padding:0}
    textarea{width:100%;height:130px;resize:none;border:1px solid #33414b;border-radius:14px;background:#182127;color:#f1f5f7;font-size:16px;line-height:1.45;padding:12px;user-select:text;-webkit-user-select:text}textarea::placeholder{color:#8b9aa3}
    .low{display:flex;gap:8px;margin-top:10px}.low button{flex:1;background:#1b262d}.low .main{background:#7dd3fc;color:#08202e}.low .main:active{background:#5cc0ee}`;
  function build() {
    host = make("div", { id: "wak-templates" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    ui = {
      title: make("h2"), hint: make("p", { class: "hint", role: "status" }), list: make("div", { class: "list" }),
      text: make("textarea", { maxlength: MAX_TEXT, placeholder: "Na przykład: Będę za 15 minut.", "aria-label": "Treść szablonu" }),
      add: make("button", { type: "button", class: "main", "data-act": "add", onclick: () => edit(list.length) }, "Dodaj szablon"),
      drop: make("button", { type: "button", "data-act": "delete", onclick: () => { if (save(list.filter((_, i) => i !== editing))) edit(-1); else failed(); } }, "Usuń"),
      keep: make("button", { type: "button", class: "main", "data-act": "save", onclick: keep }, "Zapisz")
    };
    ui.many = make("div", { class: "low" }, ui.add); ui.one = make("div", { class: "low" }, ui.drop, ui.keep);
    ui.box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Szablony" },
      make("header", {}, ui.title, make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: back }, "✕")), ui.hint, ui.list, ui.text, ui.many, ui.one);
    const shade = make("div", { class: "back" }, ui.box);
    shade.addEventListener("click", e => { if (e.target === shade && editing < 0) close(); });
    // Strona nie może przejąć pisania ani gestów z tego okna.
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "pointermove", "touchstart", "touchmove", "touchend", "keydown", "keyup", "keypress", "beforeinput", "input", "paste", "copy", "cut", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    host.addEventListener("keydown", e => { if (e.key === "Escape") back(); });
    shadow.append(sheet, shade);
  }
  function show() {
    if (!host) build();
    const box = field();
    target = box?.offsetWidth ? { box, name: person() } : null;
    picked = false;
    if (!host.isConnected) { document.documentElement.append(host); try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} }
    edit(-1);
  }
  const failed = () => { ui.hint.hidden = false; ui.hint.textContent = "Nie udało się zapisać. Spróbuj jeszcze raz."; };
  /** -1: lista, w innym razie edycja szablonu o tym numerze (list.length to nowy). */
  function edit(index) {
    editing = index;
    const one = index >= 0;
    ui.title.textContent = !one ? "Szablony" : index < list.length ? "Zmień szablon" : "Nowy szablon";
    ui.hint.hidden = one && !broken;
    ui.hint.textContent = broken ? "Nie udało się odczytać szablonów. Plik zostaje bez zmian." : !list.length ? "Nie masz jeszcze szablonów." : target ? "Kliknij, żeby wpisać w pole wiadomości. Wysyłasz sam." : "W rozmowie otworzysz je przyciskiem przy mikrofonie.";
    ui.list.hidden = one; ui.many.hidden = one || broken; ui.text.hidden = ui.one.hidden = !one;
    ui.add.hidden = list.length >= MAX; ui.drop.hidden = index >= list.length;
    if (one) { ui.text.value = list[index] || ""; ui.text.focus({ preventScroll: true }); return; }
    ui.list.replaceChildren(...list.map((text, i) => make("div", { class: "item" },
      make("button", { type: "button", class: "use", onclick: () => target ? use(text) : edit(i) }, make("span", {}, text)),
      make("button", { type: "button", class: "pen", "aria-label": "Zmień: " + text.slice(0, 40), onclick: () => edit(i) }, "✎"))));
  }
  function keep() {
    const text = ui.text.value.trim(), next = list.slice();
    if (!text) { ui.text.focus(); return; }
    next[editing] = text;
    if (save(next)) edit(-1); else failed();
  }
  async function use(text) {
    if (picked) return; // szybkie podwójne dotknięcie wpisuje raz
    picked = true;
    const where = target;
    close();
    await insert(text, where);
    button();
  }
  function close() { if (!host?.isConnected) return; host.remove(); editing = -1; target = null; try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} }
  function back() { if (editing >= 0) edit(-1); else close(); }

  // ------------------------------------------------------------- pilnowanie
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__templates) return;
    const wrapped = () => { if (!host?.isConnected) return typeof prev === "function" ? prev() : false; back(); return true; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__templates = true;
    window.__wakHandleBack = wrapped;
  }
  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; button(); }, 150); };
  new MutationObserver(records => {
    if (records.some(r => { const el = r.target.nodeType === 1 ? r.target : r.target.parentElement; return el && !el.closest(`#${BTN}`) && (el.closest("footer") || el.querySelector?.("#main")); })) later();
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("input", e => { if (e.target.closest?.("#main footer")) button(); }, true);
  window.addEventListener("wak-screen", button);
  window.addEventListener("resize", later);
  setInterval(() => { if (document.hidden) return; button(); hookBack(); }, 2000);
  (window.__wakHubTools ||= {})[FILE] = () => { show(); return true; };
  hookBack(); button();
})();
  });
  // ===== chat-notes.js
  run("notes", () => {
/* Notatki: prywatna notatka przy każdej rozmowie i lista wszystkich notatek.
 * Zostają w tym telefonie. Rozmówca ich nie widzi, nic nie jest wysyłane.
 * Czat rozpoznajemy po identyfikatorze, nigdy po samej nazwie: dwie osoby mogą się nazywać tak samo. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakChatNotesV1) return;
  window.__wakChatNotesV1 = true;

  const FILE = "chat-notes.js", NAME = "chat-notes", BTN = "wak-notes-btn", MAX_TEXT = 20000, MAX_NOTES = 2000;
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const clip = (v, n) => typeof v === "string" ? v.slice(0, n) : "";

  // ------------------------------------------------------------- pamięć
  // Od WAka 1.2.0 plik w aplikacji: przetrwa wylogowanie z WhatsAppa. W starszym pamięć strony.
  const app = typeof window.WAk?.storeGet === "function" && typeof window.WAk?.storeSet === "function";
  const KEY = "wak_chat_notes_v1";
  let notes = [], broken = false;
  function clean(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).slice(0, MAX_NOTES).flatMap(n => {
      const ids = [...new Set((Array.isArray(n?.ids) ? n.ids : []).filter(id => typeof id === "string" && /^[\w.+-]{3,60}@[a-z.]{2,20}$/.test(id)))].slice(0, 6);
      const text = clip(n?.text, MAX_TEXT);
      if (!ids.length || !text.trim() || ids.some(id => seen.has(id))) return [];
      ids.forEach(id => seen.add(id));
      return [{ ids, title: clip(n.title, 120), text, at: Number.isFinite(n.at) ? n.at : 0 }];
    });
  }
  function parse(raw) { const data = JSON.parse(raw); if (data?.type !== "notatki" || !Array.isArray(data.notes)) throw Error("format"); return clean(data.notes); }
  const pack = () => JSON.stringify({ app: "WAk", type: "notatki", v: 1, notes });
  const old = () => { try { return localStorage.getItem(KEY) || ""; } catch (_) { return ""; } };
  try {
    const raw = app ? window.WAk.storeGet(NAME) : old();
    if (raw) notes = parse(raw);
    else if (app && old()) { notes = parse(old()); if (window.WAk.storeSet(NAME, pack())) localStorage.removeItem(KEY); }
  } catch (_) { broken = true; } // nieczytelny plik zostaje nietknięty, nie nadpisujemy go pustym
  function save() {
    if (broken) return false;
    try {
      if (app) return window.WAk.storeSet(NAME, pack()) === true;
      localStorage.setItem(KEY, pack());
      return true;
    } catch (_) { return false; }
  }

  // ------------------------------------------------------------- która to rozmowa
  const load = name => { try { return typeof window.require === "function" ? window.require(name) : null; } catch (_) { return null; } };
  const str = id => { try { return typeof id === "string" ? id : id?._serialized || id?.toString?.() || ""; } catch (_) { return ""; } };
  const same = s => String(s || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  const CHAT_ID = /^[\w.+-]{3,60}@(c\.us|s\.whatsapp\.net|lid|g\.us)$/;
  /** Rozmowa, z której strona narysowała ten nagłówek. Znana od razu, bez czekania na „aktywny czat”. */
  function chatOfHeader(header) {
    for (const start of [header.querySelector("span[title]"), header]) {
      const key = start && Object.keys(start).find(k => k.startsWith("__reactFiber$"));
      for (let fiber = key && start[key], i = 0; fiber && i < 45; fiber = fiber.return, i++) {
        const props = fiber.memoizedProps;
        if (!props || typeof props !== "object") continue;
        for (const name of ["chat", "chatModel", "model"]) if (CHAT_ID.test(str(props[name]?.id))) return props[name];
      }
    }
    return null;
  }
  function chatNow() {
    const main = document.getElementById("main"), header = main?.querySelector("header");
    if (!header) return null;
    const all = load("WAWebCollections"), chats = all?.Chat || load("WAWebChatCollection")?.ChatCollection;
    const shown = same(header.querySelector("span[title]")?.getAttribute("title"));
    const nameOf = chat => { try { return same(chat.formattedTitle || chat.name || chat.contact?.name); } catch (_) { return ""; } };
    // W trakcie przełączania rozmów nagłówek i pamięć strony mogą mówić o różnych osobach.
    const fits = chat => { const t = nameOf(chat); return !shown || !t || shown.startsWith(t) || t.startsWith(shown); };
    let chat = null;
    try { chat = chatOfHeader(header); } catch (_) {}
    if (!chat) try { const active = chats?.getActive?.(); if (active && fits(active)) chat = active; } catch (_) {}
    if (!chat && shown) try { // ostatnia droga: jedyna rozmowa o dokładnie takiej nazwie
      const twins = (chats?.getModelsArray?.() || chats?._models || []).filter(c => nameOf(c) === shown);
      if (twins.length === 1) chat = twins[0];
    } catch (_) {}
    const id = str(chat?.id);
    if (!CHAT_ID.test(id)) return null;
    const title = nameOf(chat);
    const ids = [id];
    // Ta sama osoba miewa dwa identyfikatory: numer i @lid.
    try {
      for (const other of [chat.contact?.phoneNumber, chat.contact?.lid, /@lid$/.test(id) ? load("WAWebApiContact")?.getPhoneNumber?.(chat.id) : load("WAWebApiContact")?.getCurrentLid?.(chat.id)]) {
        const v = str(other);
        if (/^\d{5,20}@(c\.us|s\.whatsapp\.net|lid)$/.test(v)) ids.push(v);
      }
    } catch (_) {}
    return { ids: [...new Set(ids.map(v => v.replace("@s.whatsapp.net", "@c.us")))], title: fits(chat) ? shown || title : title }; // we własnym czacie podpowiedź ma tylko podpis „Wyślij wiadomość do siebie”
  }
  const find = chat => chat && notes.find(n => n.ids.some(id => chat.ids.includes(id)));
  function write(chat, text) {
    let note = find(chat);
    if (!text.trim()) { if (note) notes = notes.filter(n => n !== note); return save(); }
    if (!note) {
      if (notes.length >= MAX_NOTES) { toast("Jest już " + MAX_NOTES + " notatek. Usuń którąś."); return false; }
      notes.push(note = { ids: [], title: "", text: "", at: 0 });
    }
    note.ids = [...new Set([...note.ids, ...chat.ids])].slice(0, 6);
    note.title = clip(chat.title, 120) || note.title;
    note.text = clip(text, MAX_TEXT);
    note.at = Date.now();
    return save();
  }

  // ------------------------------------------------------------- przycisk w nagłówku
  const NS = "http://www.w3.org/2000/svg";
  function icon(d) {
    const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const NOTE = "M6 3.5h12v12l-5 5H6zM13 20.5v-5h5M9 8h6M9 11.5h4";
  const style = document.createElement("style");
  style.textContent = `#${BTN}{position:relative;flex:0 0 40px;width:40px;height:40px;margin:0;padding:8px;border:0;border-radius:50%;background-color:transparent;color:var(--icon-strong,var(--panel-header-icon,#aebac1));cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    #${BTN} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    #${BTN}[data-has="1"]::after{content:"";position:absolute;right:5px;top:5px;width:9px;height:9px;border-radius:50%;background:#7dd3fc;border:2px solid #0b141a}
    #${BTN}:active{opacity:.6}#${BTN}:focus-visible{outline:2px solid #7dd3fc}`;
  (document.head || document.documentElement).append(style);
  function button() {
    const header = document.querySelector("#main header");
    if (!header) return;
    let btn = document.getElementById(BTN);
    if (btn && !header.contains(btn)) { btn.remove(); btn = null; }
    if (!btn) {
      const name = header.querySelector("span[title]") || header.querySelector('span[dir="auto"]');
      const last = Array.from(header.querySelectorAll('button, [role="button"]')).filter(b => b.id !== "wak-back-btn" && !b.contains(name) && b.querySelector("svg, [data-icon]")).pop();
      let place = last;
      while (place && place.parentElement !== header) place = place.parentElement;
      if (place && name && place.contains(name)) place = null; // nieznany układ: na koniec nagłówka
      btn = document.createElement("button");
      btn.id = BTN; btn.type = "button"; btn.append(icon(NOTE));
      for (const n of ["touchstart", "pointerdown", "mousedown"]) btn.addEventListener(n, e => e.stopPropagation(), { passive: true });
      btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); openNote(); });
      header.insertBefore(btn, place || null);
    }
    // Kolor jak sąsiednie ikonki, także po zmianie motywu.
    const near = Array.from(header.querySelectorAll('button, [role="button"]')).filter(b => b !== btn && b.id !== "wak-back-btn" && b.querySelector("svg, [data-icon]") && !b.querySelector("span[title]") && b.offsetWidth).pop();
    const color = near && getComputedStyle(near).color;
    if (color && btn.dataset.color !== color) { btn.dataset.color = color; btn.style.color = color; }
    const has = find(chatNow()) ? "1" : "0";
    if (btn.dataset.has !== has) { btn.dataset.has = has; btn.setAttribute("aria-label", has === "1" ? "Otwórz notatkę o tej rozmowie" : "Dodaj notatkę do tej rozmowy"); }
  }

  // ------------------------------------------------------------- okno
  let host = null, ui = null, view = null, timer = 0, dirty = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  const CSS = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    .back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:center;justify-content:center}
    .box{width:100%;max-width:560px;height:min(76%,560px);display:flex;flex-direction:column;background:#10171c;color:#f1f5f7;border-radius:20px;padding:6px 14px 12px;touch-action:manipulation}
    header{display:flex;align-items:center;gap:4px;min-height:52px}h2{flex:1;min-width:0;margin:0;font-size:18px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    button{min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font-size:15px;font-weight:600;padding:0 12px}button:active{background:#26333c}button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid #7dd3fc;outline-offset:-2px}
    button.x{color:#f1f5f7;font-size:18px;padding:0}
    textarea,input{width:100%;border:1px solid #33414b;border-radius:14px;background:#182127;color:#f1f5f7;font-size:16px;line-height:1.45;padding:12px;user-select:text;-webkit-user-select:text}
    textarea{flex:1;min-height:80px;resize:none}input{height:46px;padding:0 14px;margin-bottom:8px}::placeholder{color:#8b9aa3}
    .low{display:flex;align-items:center;gap:6px;min-height:48px;font-size:13px;color:#c3ced5}.low span{flex:1}
    .list{flex:1;overflow:auto;overscroll-behavior:contain;margin:0 -4px}.item{display:block;width:100%;text-align:left;color:#f1f5f7;background:#182127;margin:0 0 8px;padding:10px 14px;min-height:60px;border-radius:14px}
    .item b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.item i{font-style:normal;font-weight:400;font-size:14px;color:#c3ced5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    .none{color:#c3ced5;font-size:15px;line-height:1.5;padding:16px 6px;white-space:pre-line}[hidden]{display:none !important}`;
  function build() {
    host = make("div", { id: "wak-chat-notes" });
    const shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    const file = make("input", { type: "file", accept: ".json,application/json", hidden: "", onchange: e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) bringBack(f); } });
    ui = {
      file, title: make("h2"),
      text: make("textarea", { maxlength: MAX_TEXT, placeholder: "Na przykład: urodziny, adres, co obiecałeś…", "aria-label": "Treść notatki", oninput: () => { forget(); dirty = true; ui.state.textContent = "Zapisuję…"; clearTimeout(timer); timer = setTimeout(flush, 400); } }),
      state: make("span", { role: "status" }),
      drop: make("button", { type: "button", "data-act": "delete", onclick: drop }, "Usuń"),
      all: make("button", { type: "button", "data-act": "all", onclick: () => { flush(); show({ list: true, from: view }); } }, "Wszystkie"),
      search: make("input", { type: "search", placeholder: "Szukaj w notatkach", "aria-label": "Szukaj w notatkach", oninput: draw }),
      list: make("div", { class: "list" }),
      out: make("button", { type: "button", "data-act": "export", onclick: takeOut }, "Zapisz kopię"),
      into: make("button", { type: "button", "data-act": "import", onclick: () => file.click() }, "Wczytaj kopię")
    };
    ui.one = make("div", { style: "display:contents" }, ui.text, make("div", { class: "low" }, ui.state, ui.drop, ui.all));
    ui.many = make("div", { style: "display:contents" }, ui.search, ui.list, make("div", { class: "low" }, ui.out, ui.into, file));
    ui.box = make("div", { class: "box", role: "dialog", "aria-modal": "true", "aria-label": "Notatki" },
      make("header", {}, ui.title, make("button", { type: "button", class: "x", "data-act": "close", "aria-label": "Zamknij", onclick: back }, "✕")), ui.one, ui.many);
    const shade = make("div", { class: "back" }, ui.box);
    shade.addEventListener("click", e => { if (e.target === shade) close(); });
    // Strona nie może przejąć pisania ani gestów z tego okna.
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "pointermove", "touchstart", "touchmove", "touchend", "keydown", "keyup", "keypress", "beforeinput", "input", "paste", "copy", "cut", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    host.addEventListener("keydown", e => { if (e.key === "Escape") back(); });
    shadow.append(sheet, shade);
  }
  function show(next) {
    if (!host) build();
    view = next;
    if (!host.isConnected) { document.documentElement.append(host); try { window.WAk?.setOverlayOpen?.(true); } catch (_) {} }
    if (next.list) ui.search.value = next.search || "";
    else { const note = find(next.chat); ui.text.value = note?.text || ""; dirty = false; }
    draw();
    if (!next.list && !ui.text.value && !broken) ui.text.focus({ preventScroll: true }); // gotową notatkę najpierw się czyta
  }
  function draw() {
    if (!view) return;
    ui.one.hidden = !!view.list; ui.many.hidden = !view.list;
    ui.one.style.display = view.list ? "none" : "contents"; ui.many.style.display = view.list ? "contents" : "none";
    ui.text.disabled = broken;
    if (!view.list) {
      const note = find(view.chat);
      ui.title.textContent = view.chat.title || "Notatka";
      ui.drop.hidden = !note;
      if (!dirty) ui.state.textContent = broken ? "Nie udało się odczytać notatek. Wczytaj kopię." : note ? "Zapisano, tylko na tym komputerze" : "Zostanie tylko na tym komputerze";
      return;
    }
    ui.title.textContent = "Wszystkie notatki" + (notes.length ? " (" + notes.length + ")" : "");
    const q = same(ui.search.value).toLowerCase(), hits = notes.filter(n => !q || (n.title + " " + n.text).toLowerCase().includes(q)).sort((a, b) => b.at - a.at);
    ui.search.hidden = !notes.length; ui.out.hidden = !notes.length;
    ui.list.replaceChildren(...hits.map(n => make("button", { type: "button", class: "item", onclick: () => show({ chat: { ids: n.ids, title: n.title }, from: { list: true, search: ui.search.value } }) }, make("b", {}, n.title || "Rozmowa"), make("i", {}, n.text))),
      ...(hits.length ? [] : [make("div", { class: "none" }, broken ? "Nie udało się odczytać notatek. Plik zostaje bez zmian. Możesz wczytać kopię." : q ? "Nic nie znaleziono." : "Nie masz jeszcze notatek.\nOtwórz rozmowę i kliknij ikonkę kartki u góry.")]));
  }
  function flush() {
    clearTimeout(timer);
    if (!dirty || !view || view.list) return;
    dirty = false;
    const ok = write(view.chat, ui.text.value);
    draw();
    if (!ok) { dirty = true; ui.state.textContent = "Nie udało się zapisać. Skopiuj tekst."; toast("Notatka nie zapisała się"); }
    button();
  }
  let undo = null;
  function drop() {
    if (undo) { // drugie dotknięcie tego samego przycisku cofa
      const { chat, text } = undo; undo = null; ui.drop.textContent = "Usuń";
      ui.text.value = text; dirty = true; flush(); return;
    }
    clearTimeout(timer);
    const note = find(view.chat);
    if (!note) return;
    undo = { chat: view.chat, text: ui.text.value };
    ui.text.value = ""; dirty = false;
    const ok = write(view.chat, "");
    draw(); button();
    ui.state.textContent = ok ? "Usunięto" : "Nie udało się usunąć";
    ui.drop.hidden = false; ui.drop.textContent = "Cofnij";
  }
  function forget() { undo = null; if (ui) ui.drop.textContent = "Usuń"; }
  function close() { if (!host?.isConnected) return; flush(); forget(); view = null; host.remove(); try { window.WAk?.setOverlayOpen?.(window.__wakHubInList?.() === true); } catch (_) {} button(); }
  function back() { flush(); forget(); if (view?.from) show(view.from.chat ? { chat: view.from.chat } : view.from); else close(); }
  let waiting = 0;
  /** Gdy strona dopiero wczytuje rozmowę, notatka otworzy się sama, chyba że w tym czasie ją zmienisz. */
  function openNote() {
    const turn = ++waiting, main = document.getElementById("main"), name = () => main?.querySelector("header span[title]")?.getAttribute("title"), wanted = name(), until = Date.now() + 6000;
    const look = () => {
      if (turn !== waiting || !main?.isConnected || !main.offsetWidth || name() !== wanted) return;
      const chat = chatNow();
      if (chat) { show({ chat }); return; }
      if (Date.now() < until) setTimeout(look, 80);
      else toast("Nie udało się rozpoznać tej rozmowy");
    };
    look();
  }

  // ------------------------------------------------------------- kopia
  function takeOut() {
    if (!window.WAk?.saveBase64File) { toast("Kopia działa tylko w aplikacji WAk"); return; }
    const reader = new FileReader(), day = new Date().toISOString().slice(0, 10);
    reader.onload = () => window.WAk.saveBase64File(String(reader.result), "WAk-notatki-" + day + ".json", "application/json");
    reader.readAsDataURL(new Blob([pack()], { type: "application/json" }));
  }
  async function bringBack(file) {
    let list;
    try { if (file.size > 60e6) throw Error("size"); list = parse(await file.text()); } catch (_) { toast("To nie jest kopia notatek WAka"); return; }
    const before = notes, wasBroken = broken;
    let added = 0;
    notes = notes.map(n => ({ ...n }));
    for (const n of list) {
      const mine = notes.find(m => m.ids.some(id => n.ids.includes(id)));
      if (!mine) { notes.push(n); added++; }
      else if (mine.text !== n.text && !mine.text.includes(n.text)) { // nic nie ginie: obie treści
        mine.text = clip(mine.text + "\n\n" + n.text, MAX_TEXT); mine.at = Date.now(); added++;
      }
    }
    broken = false;
    if (!save()) { notes = before; broken = wasBroken; toast("Nie udało się wczytać kopii"); return; }
    toast(added ? "Wczytano notatki: " + added : "Wszystkie te notatki już masz");
    draw(); button();
  }

  // ------------------------------------------------------------- pilnowanie
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__chatNotes) return;
    const wrapped = () => { if (!host?.isConnected) return typeof prev === "function" ? prev() : false; back(); return true; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__chatNotes = true;
    window.__wakHandleBack = wrapped;
  }
  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; button(); }, 200); };
  new MutationObserver(list => {
    if (!list.every(m => m.target.nodeType === 1 && (m.target.closest(`#${BTN}, [id^="wak-"]`) || m.target.closest('[role="row"]')))) later();
  }).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("wak-screen", () => button()); // kartka jest od pierwszej klatki czatu
  setInterval(() => { if (document.hidden) return; button(); hookBack(); }, 2000);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
  addEventListener("pagehide", flush);
  (window.__wakHubTools ||= {})[FILE] = () => { show({ list: true }); return true; };
  hookBack(); button();
})();
  });
  // ===== voice-plus.js
  run("voice", () => {
/* Voice+: sterowanie głosówkami WhatsAppa. Prędkość, przewijanie, wznawianie i zamiana na tekst.
 * Działa na odtwarzaczu, którego i tak używa strona. Nagrania nie są zapisywane ani wysyłane:
 * do zamiany na tekst próbki dźwięku idą tylko do aplikacji WAk w tym samym telefonie.
 * Pamięta sekundę, na której skończono, pod skrótem identyfikatora wiadomości. Tekstów nie zapisuje.
 * Jednorazowe głosówki i dźwięk rozmów telefonicznych są pomijane. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakVoicePlusV1) return;
  window.__wakVoicePlusV1 = true;

  const KEY = "wak_voice_plus_v1", FILE = "voice-plus.js", MIN = 0.5, MAX = 3, KEEP = 300;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };

  // ------------------------------------------------------------- ustawienia
  const round = v => Math.round(v * 20) / 20;
  const state = { speed: null, resume: true, low: false, bar: true, auto: false, other: false, swear: true, at: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (Number.isFinite(raw.speed) && raw.speed >= MIN && raw.speed <= MAX) state.speed = round(raw.speed);
    for (const k of ["resume", "low", "bar", "auto", "other", "swear"]) if (typeof raw[k] === "boolean") state[k] = raw[k];
    for (const [id, v] of Object.entries(raw.at && typeof raw.at === "object" ? raw.at : {}).slice(-KEEP))
      if (/^[a-z0-9]{6,14}$/.test(id) && Array.isArray(v) && v.every(Number.isFinite)) state.at[id] = v.slice(0, 2);
  } catch (_) {}
  function save() {
    const ids = Object.keys(state.at);
    if (ids.length > KEEP) ids.sort((a, b) => state.at[a][1] - state.at[b][1]).slice(0, ids.length - KEEP).forEach(id => delete state.at[id]);
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {}
  }
  /** Skrót zamiast identyfikatora: w pamięci nie zostaje żaden numer. */
  function hash(text) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(6, "0");
  }

  // ------------------------------------------------------------- która to wiadomość
  let tap = { at: -9999, row: null, voice: false };
  const rowOf = el => el?.closest?.("#main [data-id]") || el?.closest?.('#main [role="row"]')?.querySelector("[data-id]") || null;
  const PAUSE = '[data-icon*="pause"], [aria-label*="Wstrzymaj"], [aria-label*="Pauz"], [aria-label*="Pause"]';
  const PLAY = '[data-icon*="play"], [aria-label*="Odtwórz"], [aria-label*="Play"]';
  window.addEventListener("click", e => {
    const row = rowOf(e.target);
    tap = { at: performance.now(), row, voice: !!row && !!e.target.closest('button, [role="button"]')?.matches(`:is(${PLAY}), :has(${PLAY})`) };
  }, true);
  const playingRow = () => rowOf(Array.from(document.querySelectorAll("#main [data-id]")).map(r => r.querySelector(PAUSE)).find(Boolean));
  const ONCE = /view[-_ ]?once/i;
  function viewOnce(row) {
    const id = row.getAttribute("data-id") || "";
    try {
      const store = window.require?.("WAWebCollections");
      const msg = store?.Msg?.get?.(id) || store?.Chat?.getActive?.()?.msgs?.getModelsArray?.().find(m => m?.id?.id === id);
      if (msg && (msg.isViewOnce === true || msg.__x_isViewOnce === true || ONCE.test(String(msg.type)) || ONCE.test(String(msg.subtype)))) return true;
    } catch (_) {}
    return Array.from(row.querySelectorAll("[data-icon], [data-testid], [aria-label]")).some(el =>
      ONCE.test(el.getAttribute("data-icon") || "") || ONCE.test(el.getAttribute("data-testid") || "") || /jednoraz|view once/i.test(el.getAttribute("aria-label") || ""));
  }
  const inCall = () => { try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; } };

  // ------------------------------------------------------------- odtwarzacz
  let cur = null; // { el, key, row, saved, resumedAt }
  let fights = [], hideTimer = 0, lastEnd = -99999;
  const length = el => Number.isFinite(el.duration) && el.duration > 0 ? el.duration : el.seekable.length ? el.seekable.end(el.seekable.length - 1) : 0;
  const clock = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const label = v => String(round(v)).replace(".", ",") + "×";

  function setRate(el, v) {
    if (Math.abs(el.playbackRate - v) < 0.01) return;
    try { el.preservesPitch = true; el.playbackRate = v; } catch (_) {}
  }
  function remember(force) {
    if (!cur?.key || !state.resume) return;
    const t = cur.el.currentTime, d = length(cur.el);
    if (!force && Math.abs(t - cur.saved) < 3) return;
    cur.saved = t;
    if (d >= 10 && t > 3 && t < d - 3) state.at[cur.key] = [Math.round(t * 10) / 10, Date.now()];
    else if (d && t >= d - 3) delete state.at[cur.key]; // dosłuchana
    else return;
    save();
  }
  function seek(t) {
    if (!cur) return;
    const d = length(cur.el);
    try { cur.el.currentTime = Math.max(0, d ? Math.min(d - 0.05, t) : t); } catch (_) {}
    draw();
  }
  /** Coś rusza bez dotknięcia: następna głosówka albo tylko krótki sygnał WhatsAppa między nimi. Pewna jest dopiero ikona pauzy przy wiadomości. */
  function follow(el, tries) {
    const src = el.currentSrc || el.src;
    setTimeout(() => {
      if (el.paused || (el.currentSrc || el.src) !== src || (cur?.el === el && cur.src === src && !cur.endedAt)) return;
      const d = length(el), row = playingRow();
      if (d && d < 2) return;
      if (row && (d || tries < 6)) attach(el, row); else if (tries) follow(el, tries - 1);
    }, 250);
  }
  function attach(el, found) {
    if (!(el instanceof HTMLAudioElement) || el.srcObject || el.loop || el.muted || inCall()) return;
    if (el.isConnected && el.closest('[id^="wak-"], [role="dialog"]')) return;
    // Głosówka pobierana przy słabym internecie rusza dopiero po kilku sekundach.
    const recent = performance.now() - tap.at < (tap.voice ? 20000 : 2500);
    let row = found || (recent ? tap.row : null);
    if (!row) {
      if (cur?.el === el && cur.src === (el.currentSrc || el.src)) row = cur.row; // ta sama, jeszcze raz
      else { if (performance.now() - lastEnd < 10000) follow(el, 12); return; }
    }
    if (row && viewOnce(row)) { drop(); return; }
    clearTimeout(hideTimer);
    if (!found && opened && texts.get(opened)?.status !== "work" && cur?.row !== row) opened = "";
    const same = cur?.el === el && cur.src === (el.currentSrc || el.src) && !cur.endedAt;
    if (!same) {
      remember(true);
      if (cur && cur.el !== el) unlisten(cur.el);
      cur = { el, src: el.currentSrc || el.src, row, key: "", saved: 0, resumedAt: 0, fresh: true };
      closed = false;
      listen(el);
      // Ikona pauzy pojawia się chwilę po starcie i jest pewniejsza niż miejsce dotknięcia.
      const started = cur;
      setTimeout(() => { if (cur === started) identify(started); }, row ? 0 : 350);
    }
    if (state.speed) setRate(el, state.speed);
    draw();
  }
  function identify(item) {
    item.row ||= playingRow();
    const id = item.row?.getAttribute("data-id");
    if (!id) return;
    if (viewOnce(item.row)) { drop(); return; }
    item.key = hash(id);
    if (state.auto) toText(item, false);
    const past = state.resume && state.at[item.key];
    if (!past || !item.fresh) return;
    item.fresh = false;
    const go = () => {
      const d = length(item.el);
      if (cur !== item || item.el.currentTime > 1.5 || past[0] < 3 || (d && past[0] > d - 3)) return;
      item.resumedAt = past[0];
      try { item.el.currentTime = Math.max(0, past[0] - 1); } catch (_) {}
      draw();
      setTimeout(() => { if (cur === item) { item.resumedAt = 0; draw(); } }, 6000);
    };
    if (item.el.readyState >= 1) go(); else item.el.addEventListener("loadedmetadata", go, { once: true });
  }
  function onRate() {
    if (!cur || !state.speed) { draw(); return; }
    const v = cur.el.playbackRate;
    if (Math.abs(v - state.speed) < 0.01) { draw(); return; }
    if (performance.now() - tap.at < 800 && tap.row) { state.speed = Math.min(MAX, Math.max(MIN, round(v))); save(); draw(); return; } // przycisk prędkości WhatsAppa
    const now = performance.now();
    fights = fights.filter(t => now - t < 3000).concat(now);
    if (fights.length <= 5) setRate(cur.el, state.speed);
    draw();
  }
  function onEnded() { if (!cur) return; cur.endedAt = lastEnd = performance.now(); if (cur.key) { delete state.at[cur.key]; save(); } later(2500); draw(); }
  function onPause() { remember(true); later(60000); draw(); }
  function onTime() { remember(false); draw(); }
  const EVENTS = { ratechange: onRate, ended: onEnded, pause: onPause, timeupdate: onTime, seeked: onTime, emptied: () => later(1500) };
  const listen = el => { for (const [n, fn] of Object.entries(EVENTS)) el.addEventListener(n, fn); };
  const unlisten = el => { for (const [n, fn] of Object.entries(EVENTS)) el.removeEventListener(n, fn); };
  function later(ms) {
    if (cur && texts.has(opened)) ms = Math.max(ms, 180000); // ktoś jeszcze czyta
    clearTimeout(hideTimer); hideTimer = setTimeout(() => { if (cur && !cur.el.paused && !cur.el.ended) return; if (job && opened === job) { later(ms); return; } drop(); }, ms); // telefon jeszcze liczy
  }
  function drop() { clearTimeout(hideTimer); if (cur) unlisten(cur.el); cur = null; if (!job) opened = ""; draw(); }

  // Odtwarzacz strony często nie jest wpięty w stronę, więc jego zdarzenia tu nie docierają.
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const result = play.apply(this, arguments);
    try { attach(this); } catch (e) { console.error("[Voice+]", e?.name); }
    return result;
  };
  document.addEventListener("play", e => { if (cur?.el !== e.target) try { attach(e.target); } catch (_) {} }, true);

  function toggle() {
    if (!cur) return;
    const row = cur.row?.isConnected ? cur.row : null, el = cur.el, was = el.paused;
    // Najpierw przycisk WhatsAppa, żeby jego ikonka się zgadzała.
    const icon = row?.querySelector(was ? PLAY : PAUSE), btn = icon?.closest('button, [role="button"]');
    btn?.click();
    setTimeout(() => { if (cur?.el === el && el.paused === was) { if (was) el.play()?.catch?.(() => {}); else el.pause(); } }, btn ? 150 : 0);
  }
  function choose(v) {
    state.speed = Math.min(MAX, Math.max(MIN, round(v)));
    save();
    if (cur) setRate(cur.el, state.speed);
    draw();
  }

  // ------------------------------------------------------------- tekst z głosówki
  const texts = new Map(); // tylko w pamięci, do zamknięcia WAka
  let opened = "", job = "", waiting = "", loading = -1, since = 0;
  const ERRORS = { long: "Ta głosówka jest za długa. Limit to 15 minut.", memory: "Telefon ma teraz za mało wolnej pamięci RAM. Zamknij aplikacje działające w tle. Plików nie musisz kasować, to nie ta pamięć.",
    open: "Rozpoznawanie się nie uruchomiło. Zamknij inne aplikacje i spróbuj ponownie. Jeśli to nie pomoże, pobierz plik jeszcze raz w ustawieniach głosówek.", source: "Nie udało się odczytać tej głosówki.", call: "Podczas rozmowy nie zamieniam na tekst." };

  // Bez tej podpowiedzi silnik pisze podobne, grzeczne słowo („górna” zamiast „gówno”). Zmierzone w scripts/speech-swear.py.
  const HINT = "Prywatna rozmowa, także z przekleństwami: kurwa, gówno, dupa, chuj, pierdolić, jebać, zajebiście, spierdalaj, skurwysyn.";
  /** Tylko to, co po polsku nic innego nie znaczy: „główno”, „kuj z tym”, „kój mnie to”. „Kuj żelazo” zostaje. */
  const swears = text => text.replace(/(?<!\p{L})(g)ł(ówno)(?!\p{L})/giu, "$1$2")
    .replace(/(?<!\p{L})k(?:u|ó|uu)j(?= (?:z (?:tym|nim|nią|nimi)|mnie to|mu w|ci w|jej w|wam w|im w|w dup|wie)(?!\p{L}))/giu, m => m[0] === "K" ? "Chuj" : "chuj");

  // Strona może zwolnić adres nagrania zaraz po wczytaniu, więc kilka ostatnich zostaje pod ręką.
  const blobs = new Map(), create = URL.createObjectURL;
  URL.createObjectURL = function (object) {
    const url = create.apply(this, arguments);
    try {
      if (object instanceof Blob && /^(audio|application)\/ogg|^audio\//.test(object.type)) { blobs.set(url, object); if (blobs.size > 8) blobs.delete(blobs.keys().next().value); }
    } catch (_) {}
    return url;
  };
  async function recording(item) {
    const kept = blobs.get(item.src);
    if (kept) return kept.arrayBuffer();
    if (item.src.startsWith("blob:")) try { return await (await fetch(item.src)).arrayBuffer(); } catch (_) {} // adres wewnątrz tej strony, nie internet
    try {
      const blob = window.require("WAWebCollections").Msg.get(item.row.getAttribute("data-id"))?.mediaData?.mediaBlob?.forceToBlob?.();
      if (blob instanceof Blob) return await blob.arrayBuffer();
    } catch (_) {}
    throw Error("source");
  }
  setInterval(() => { if (job && host?.isConnected) draw(); }, 1000); // licznik sekund
  const engine = () => { try { return JSON.parse(window.WAk.speechState()); } catch (_) { return null; } };
  function fail(key, code) { if (job === key) job = "";
    const [kind, free, need] = String(code).split(":"), gb = mb => (mb / 1000).toFixed(1).replace(".", ",") + " GB";
    texts.set(key, { status: "error", kind, text: (ERRORS[kind] || "Nie udało się zamienić na tekst (" + code + ").") + (need ? " Wolne: " + gb(free) + ", potrzeba około " + gb(need) + "." : "") });
    draw();
  }

  async function toText(item, asked) {
    const info = engine();
    if (!info) { if (asked) toast("Zamiana na tekst działa od wersji 1.1.20. Zainstaluj nowy WAk."); return; }
    if (!info.supported) { if (asked) toast("Ten telefon nie obsługuje zamiany na tekst"); return; }
    item.row ||= playingRow();
    const id = item.row?.getAttribute("data-id");
    if (!id) { if (asked) toast("Puść tę głosówkę jeszcze raz i spróbuj ponownie"); return; }
    if (viewOnce(item.row)) { drop(); return; }
    const key = item.key ||= hash(id);
    if (!info.ready) { if (asked) { waiting = opened = key; if (info.downloading) loading = info.percent; window.WAk.speechSetup(); draw(); } return; }
    opened = key;
    const had = texts.get(key);
    if (had && had.status !== "error") { draw(); return; }
    if (inCall()) { fail(key, "call"); return; }
    if (job) texts.delete(job); // telefon liczy jedną naraz
    job = key;
    since = performance.now();
    texts.set(key, { status: "work", percent: 0, text: "" });
    draw();
    try {
      if (length(item.el) > info.maxSeconds) throw Error("long");
      const sound = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await recording(item));
      if (sound.duration > info.maxSeconds) throw Error("long");
      const sides = Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i)), STEP = 16000 * 20;
      for (let from = 0; from < sound.length; from += STEP) {
        if (job !== key) return;
        const part = new Int16Array(Math.min(STEP, sound.length - from));
        for (let i = 0; i < part.length; i++) { let v = 0; for (const side of sides) v += side[from + i]; part[i] = Math.max(-1, Math.min(1, v / sides.length)) * 32767; }
        const raw = new Uint8Array(part.buffer);
        let text = "";
        for (let i = 0; i < raw.length; i += 8192) text += String.fromCharCode.apply(null, raw.subarray(i, i + 8192));
        const last = from + STEP >= sound.length;
        if (info.hints && !state.other && state.swear) window.WAk.speechAudioHint(key, btoa(text), last, "pl", HINT);
        else window.WAk.speechAudio(key, btoa(text), last, state.other ? "auto" : "pl");
        await new Promise(ok => setTimeout(ok, 0));
      }
    } catch (e) { if (job === key) fail(key, ERRORS[e?.message] ? e.message : e?.name || "?"); }
  }
  window.__wakSpeech = raw => {
    let e; try { e = JSON.parse(raw); } catch (_) { return; }
    if (e.type === "model") {
      loading = e.percent >= 0 && e.percent < 100 ? e.percent : -1;
      if (e.percent === 100 && !job) texts.clear(); // nowy plik może usłyszeć lepiej
      if (e.percent < 0 && job && !engine()?.ready) { texts.delete(job); job = ""; }
      if (e.percent === 100 && waiting) { const key = waiting; waiting = ""; if (cur?.key === key) toText(cur, true); }
      draw();
      return;
    }
    if (!e.id || e.id !== job) return;
    if (e.type === "prepare") { texts.set(e.id, { status: "work", prepare: true, percent: e.percent, text: "" }); since = performance.now(); draw(); return; }
    if (e.type === "error") { fail(e.id, e.text); return; }
    if (inCall()) { window.WAk.speechStop(); fail(e.id, "call"); return; }
    const done = e.type === "done";
    if (state.swear) e.text = swears(e.text || "");
    if (done) { job = ""; if (cur && (cur.el.paused || cur.el.ended)) later(0); } // od teraz czas na czytanie
    texts.set(e.id, { status: done ? "done" : "work", percent: e.percent, text: e.text, took: Math.round((performance.now() - since) / 1000) });
    if (texts.size > 60) texts.delete(texts.keys().next().value);
    draw();
  };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); } catch (_) {
      const area = document.createElement("textarea"); area.value = text; area.style.cssText = "position:fixed;opacity:0"; document.body.append(area); area.select();
      const ok = document.execCommand("copy"); area.remove();
      if (!ok) { toast("Nie udało się skopiować"); return; }
    }
    toast("Skopiowano tekst");
  }

  // ------------------------------------------------------------- pasek
  let host = null, ui = null, closed = false, panel = false, dragging = false;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids.filter(k => k != null));
    return el;
  };
  function icon(d) {
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const CSS = `:host{all:initial}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;font-family:Roboto,system-ui,sans-serif}
    .box{position:fixed;left:8px;right:8px;max-width:520px;margin:0 auto;z-index:2147483647;background:#10171c;color:#f1f5f7;border:1px solid #33414b;border-radius:16px;padding:4px 6px 6px;box-shadow:0 6px 22px #000a;touch-action:manipulation;user-select:none}
    .line{display:flex;align-items:center;justify-content:space-between}
    button{min-width:44px;height:44px;padding:0 6px;border:0;border-radius:12px;background:none;color:inherit;font-size:14px;font-weight:600}
    button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc}
    svg{width:24px;height:24px;fill:currentColor;display:block;margin:auto}.main{background:#7dd3fc;color:#0b1a22;border-radius:50%;padding:0}.main:active{background:#bae6fd}
    .speed{background:#1f2b33;min-width:56px}.speed[aria-expanded=true]{background:#7dd3fc;color:#0b1a22}
    .track{flex:1;height:28px;display:flex;align-items:center;margin:0 10px;touch-action:none}.track i{display:block;width:100%;height:5px;border-radius:3px;background:linear-gradient(to right,#7dd3fc var(--p),#3b4a54 var(--p))}
    time{font-size:12px;color:#c3ced5;min-width:34px;text-align:center;font-variant-numeric:tabular-nums}
    .note{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#c3ced5;padding-left:10px}.note button{color:#7dd3fc}
    .panel{padding:6px 6px 2px;border-top:1px solid #26333c;margin-top:4px}.panel b{display:block;font-size:14px;margin:6px 4px}
    .chips{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.chips button{background:#1f2b33;min-width:0}.chips button[aria-pressed=true]{background:#7dd3fc;color:#0b1a22}
    input[type=range]{width:100%;height:36px;accent-color:#7dd3fc;margin:4px 0}
    label{display:flex;align-items:center;justify-content:space-between;min-height:44px;font-size:14px;padding:0 4px}label input{width:22px;height:22px;accent-color:#7dd3fc}
    .say{display:none;background:#1f2b33;padding:0 12px;margin-left:6px}.say[aria-expanded=true]{background:#7dd3fc;color:#0b1a22}
    .read{border-top:1px solid #26333c;margin-top:4px;padding:8px 6px 0}.read p{margin:0;font-size:16px;line-height:1.45;max-height:30vh;overflow:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text;touch-action:pan-y}
    .read div{display:flex;align-items:center;justify-content:space-between;font-size:13px;color:#c3ced5;min-height:44px}.read div button{color:#7dd3fc}
    .panel{max-height:calc(100vh - 260px);overflow:auto;overscroll-behavior:contain}.wide{width:100%;background:#1f2b33;margin-top:6px}
    .foot{display:flex;gap:6px;margin-top:4px}.foot button{flex:1;background:#1f2b33}.main{flex:0 0 44px}@media(max-width:359px){.line button{min-width:36px;padding:0 3px}.line .speed{min-width:46px}}[hidden]{display:none !important}`;
  function build() {
    host = make("div", { id: "wak-voice-plus" });
    const shadow = host.attachShadow({ mode: "open" }), style = make("style");
    style.textContent = CSS;
    const jump = s => make("button", { type: "button", "data-jump": s, "aria-label": (s < 0 ? "Cofnij o " : "Do przodu o ") + Math.abs(s) + " sekund", onclick: () => seek(cur ? cur.el.currentTime + s : 0) }, (s > 0 ? "+" : "−") + Math.abs(s));
    const bar = make("i"), track = make("div", { class: "track", role: "slider", tabindex: "0", "aria-label": "Miejsce w głosówce", "aria-valuemin": "0" }, bar);
    const to = e => { const r = track.getBoundingClientRect(); if (cur) seek(length(cur.el) * Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); };
    track.addEventListener("pointerdown", e => { dragging = true; try { track.setPointerCapture(e.pointerId); } catch (_) {} to(e); });
    track.addEventListener("pointermove", e => { if (dragging) to(e); });
    for (const n of ["pointerup", "pointercancel"]) track.addEventListener(n, () => { dragging = false; });
    track.addEventListener("keydown", e => { const s = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (s && cur) { e.preventDefault(); seek(cur.el.currentTime + s); } });
    const range = make("input", { type: "range", min: MIN, max: MAX, step: 0.05, "aria-label": "Prędkość", oninput: e => choose(Number(e.target.value)) });
    const check = (text, key, invert) => { const i = make("input", { type: "checkbox", "data-set": key, onchange: () => { state[key] = i.checked; save(); if (key === "auto" && i.checked) { if (!engine()?.ready) window.WAk.speechSetup(); else if (cur) toText(cur, false); } if (key === "other" || key === "swear") { if (job) window.WAk.speechStop(); job = ""; texts.clear(); } draw(); } }); return make("label", {}, make("span", {}, text), i); };
    ui = {
      track, range,
      now: make("time"), all: make("time"),
      go: make("button", { type: "button", class: "main", onclick: toggle }),
      speed: make("button", { type: "button", class: "speed", "data-act": "speed", onclick: () => { panel = !panel; draw(); } }),
      close: make("button", { type: "button", "aria-label": "Ukryj pasek", onclick: () => { closed = true; panel = false; draw(); } }, "✕"),
      noteText: make("span"),
      say: make("button", { type: "button", class: "say", "data-act": "text", onclick: () => { if (!cur) return; if (opened && opened === cur.key) { opened = waiting = ""; draw(); } else toText(cur, true); } }, "Tekst"),
      words: make("p", { "aria-live": "polite" }), step: make("span"),
      copy: make("button", { type: "button", "data-act": "copy", onclick: () => { const t = texts.get(opened)?.text; if (t) copy(t); } }, "Kopiuj"),
      force: make("button", { type: "button", "data-act": "force", onclick: () => { window.WAk.speechForce(); if (cur?.key === opened) toText(cur, true); else texts.delete(opened); draw(); } }, "Spróbuj mimo to"),
      model: make("button", { type: "button", class: "wide", "data-act": "model", onclick: () => window.WAk.speechManage() }),
      chips: SPEEDS.map(v => make("button", { type: "button", "data-speed": v, onclick: () => choose(v) }, label(v)))
    };
    ui.note = make("div", { class: "note" }, ui.noteText, make("button", { type: "button", "data-act": "begin", onclick: () => { if (cur) { cur.resumedAt = 0; seek(0); } } }, "Od początku"));
    ui.player = make("div", {}, make("div", { class: "line" }, jump(-10), jump(-5), ui.go, jump(5), jump(10), ui.speed, ui.close),
      make("div", { class: "line" }, ui.now, track, ui.all, ui.say), ui.note, ui.read = make("div", { class: "read" }, ui.words, ui.row = make("div", {}, ui.step, ui.force, ui.copy)));
    ui.panel = make("div", { class: "panel" }, make("b", {}, "Prędkość głosówek"), make("div", { class: "chips" }, ...ui.chips), range,
      check("Wznawiaj tam, gdzie skończyłem", "resume"), check("Pasek na dole ekranu", "low"), check("Pokazuj pasek przy głosówkach", "bar"),
      ui.speech = make("div", { hidden: "" }, check("Od razu pokazuj tekst głosówki", "auto"), check("Rozpoznawaj też inne języki", "other"), check("Zapisuj przekleństwa", "swear"), ui.model),
      make("div", { class: "foot" }, make("button", { type: "button", "data-act": "forget", onclick: () => { state.at = {}; save(); toast("Zapomniano miejsca w głosówkach"); } }, "Zapomnij miejsca"),
        make("button", { type: "button", "data-act": "native", onclick: () => { state.speed = null; save(); if (cur) setRate(cur.el, 1); draw(); } }, "Jak w WhatsAppie"),
        make("button", { type: "button", "data-act": "done", onclick: () => { panel = false; draw(); } }, "Gotowe")));
    ui.box = make("div", { class: "box", role: "region", "aria-label": "Voice+" }, ui.player, ui.panel);
    // Pasek nie może zabierać kursora z pola pisania ani zamykać okien WhatsAppa.
    ui.box.addEventListener("mousedown", e => { if (!e.target.closest("input, p")) e.preventDefault(); });
    for (const n of ["click", "pointerdown", "touchstart", "touchend", "mouseup", "keydown"]) ui.box.addEventListener(n, e => e.stopPropagation());
    shadow.append(style, ui.box);
  }
  function drawText() {
    // Tekst zostaje na pasku także wtedy, gdy WhatsApp sam puści następną głosówkę.
    const own = !!cur.key && opened === cur.key, item = texts.get(opened), fetching = !item && own && loading >= 0;
    ui.say.setAttribute("aria-expanded", String(own && (!!item || fetching)));
    ui.read.hidden = panel || (!item && !fetching);
    if (ui.read.hidden) return;
    const text = fetching ? "" : item.text || (item.status === "done" ? "Nie słychać tu mowy." : "");
    // Bez zbędnej podmiany, bo znikałoby zaznaczenie.
    if (ui.words.textContent !== text) { ui.words.textContent = text; if (item?.status === "work") ui.words.scrollTop = ui.words.scrollHeight; }
    ui.step.textContent = (own ? "" : "Poprzednia głosówka · ") + (fetching ? "Pobieram plik rozpoznawania: " + loading + "%"
      : item.prepare ? "Przyspieszam rozpoznawanie, tylko ten jeden raz… " + item.percent + "%" : item.status === "work" ? "Zamieniam na tekst… " + (item.percent > 0 && item.percent < 100 ? item.percent + "% · " : "") + Math.round((performance.now() - since) / 1000) + " s"
      : item.status === "done" && item.text ? "Może zawierać błędy · trwało " + item.took + " s" : "");
    ui.copy.hidden = !(item?.status === "done" && item.text);
    ui.force.hidden = !(own && item?.kind === "memory" && engine()?.force);
    ui.row.hidden = !ui.step.textContent && ui.copy.hidden && ui.force.hidden;
  }
  const PATHS = { play: "M8 5v14l11-7z", pause: "M7 5h4v14H7zM13 5h4v14h-4z" };
  function place() {
    const chat = document.getElementById("main")?.getBoundingClientRect(); // na komputerze obok jest lista rozmów
    if (chat?.width > 100) { ui.box.style.left = chat.left + 8 + "px"; ui.box.style.right = innerWidth - chat.right + 8 + "px"; }
    const seen = q => { const r = document.querySelector(q)?.getBoundingClientRect(); return r && r.width > 100 && r.height ? r : null; };
    if (state.low) {
      const floor = [seen("#main footer"), seen("#wak-bottom-nav")].filter(r => r && r.top > innerHeight * 0.3).map(r => r.top);
      ui.box.style.top = "auto"; ui.box.style.bottom = Math.max(8, innerHeight - Math.min(innerHeight, ...floor) + 6) + "px";
    } else {
      const head = seen("#main header");
      ui.box.style.bottom = "auto"; ui.box.style.top = (head && head.top < 40 ? Math.min(head.bottom, 120) + 6 : 62) + "px";
    }
  }
  // Pasek na dole nie zasłania ostatnich wiadomości: lista dostaje pod spodem tyle miejsca, ile on zajmuje.
  let pad = null;
  function room(px) {
    let list = px && cur?.row?.isConnected ? cur.row.parentElement : null;
    while (list && !/auto|scroll/.test(getComputedStyle(list).overflowY)) list = list.id === "main" ? null : list.parentElement;
    if (px && !list && pad?.el.isConnected) list = pad.el;
    if (pad && pad.el !== list) { pad.el.style.setProperty("padding-bottom", pad.was); pad = null; }
    if (!list || pad?.px === px) return;
    const end = list.scrollHeight - list.scrollTop - list.clientHeight < 12;
    pad = { el: list, px, was: pad ? pad.was : list.style.paddingBottom };
    list.style.setProperty("padding-bottom", px + "px", "important");
    if (end) list.scrollTop = list.scrollHeight;
  }
  const tapStyle = document.createElement("style");
  tapStyle.textContent = "#main [data-id] :is(button, [role=button]){-webkit-tap-highlight-color:transparent}"; // niebieski kwadrat przy dotknięciu
  (document.head || document.documentElement).append(tapStyle);
  function draw() {
    const show = !document.documentElement.classList.contains("wak-theme-open") && (panel || (cur && state.bar && !closed));
    if (!show) { host?.remove(); room(0); return; }
    if (!host) build();
    if (!host.isConnected) { document.documentElement.append(host); }
    place();
    ui.player.hidden = !cur;
    ui.panel.hidden = !panel;
    if (cur) {
      const el = cur.el, d = length(el), t = Math.min(el.currentTime, d || el.currentTime), mode = el.paused ? "play" : "pause";
      ui.now.textContent = clock(t); ui.all.textContent = d ? clock(d) : "–";
      ui.track.style.setProperty("--p", (d ? t / d * 100 : 0) + "%");
      ui.track.setAttribute("aria-valuemax", Math.round(d)); ui.track.setAttribute("aria-valuenow", Math.round(t)); ui.track.setAttribute("aria-valuetext", clock(t));
      if (ui.go.dataset.mode !== mode) { ui.go.dataset.mode = mode; ui.go.setAttribute("aria-label", mode === "play" ? "Odtwórz" : "Wstrzymaj"); ui.go.replaceChildren(icon(PATHS[mode])); }
      ui.note.hidden = !cur.resumedAt;
      if (cur.resumedAt) ui.noteText.textContent = "Wznowiono od " + clock(cur.resumedAt);
      drawText();
    }
    const rate = cur ? cur.el.playbackRate : state.speed || 1;
    ui.speed.textContent = label(rate); ui.speed.setAttribute("aria-label", "Prędkość " + label(rate)); ui.speed.setAttribute("aria-expanded", String(panel));
    room(state.low && cur && !panel ? ui.box.offsetHeight + 12 : 0);
    if (panel) {
      ui.chips.forEach(b => b.setAttribute("aria-pressed", String(Math.abs(Number(b.dataset.speed) - rate) < 0.01)));
      ui.range.value = rate;
      const info = engine();
      ui.speech.hidden = !info?.supported;
      ui.model.hidden = !info?.ready;
      if (info) ui.model.textContent = "Rozpoznawanie mowy: " + info.model;
      ui.panel.querySelectorAll("[data-set]").forEach(i => { i.checked = state[i.dataset.set]; });
    }
  }
  addEventListener("resize", () => { if (host?.isConnected) place(); });
  /** Dla żywych tapet: która głosówka gra i w którym miejscu. */
  Object.defineProperty(window, "__wakVoiceNow", { configurable: true, value: () => cur ? { id: cur.row?.getAttribute("data-id") || "", at: cur.el.currentTime, length: length(cur.el), playing: !cur.el.paused && !cur.endedAt } : null });
  (window.__wakHubTools ||= {})[FILE] = () => { panel = true; closed = false; draw(); return true; };
})();
  });
  // ===== live-wallpaper.js
  run("live", () => {
/* Żywe tapety: deszcz, śnieg, gwiazdy, zorza i własny film za wiadomościami. Wybiera się je w Theme Studio, w zakładce Tapeta.
 * Rysuje tylko wtedy, gdy rozmowa jest na ekranie, najwyżej 30 razy na sekundę, i sam zwalnia, gdy telefon nie nadąża.
 * Nie czyta rozmów, nie dotyka dźwięku i niczego nie wysyła. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakLive) return;

  const FILE = "live-wallpaper.js", TAG = "wak-live", root = document.documentElement;
  const KINDS = ["rain", "snow", "stars", "aurora"];
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const TAU = Math.PI * 2, PAD = 48; // o tyle zdjęcie wystaje poza ekran, żeby przy ruchu nie odsłonić brzegu

  // ------------------------------------------------------------- rysunki
  /** Miękka kropka narysowana raz; potem tylko kopiowana, co jest dużo tańsze niż rysowanie od nowa. */
  let dot = null;
  function softDot() {
    if (dot) return dot;
    dot = document.createElement("canvas");
    dot.width = dot.height = 32;
    const c = dot.getContext("2d"), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    return dot;
  }
  function ribbon([r, g, b]) {
    const s = document.createElement("canvas");
    s.width = 1; s.height = 64;
    const c = s.getContext("2d"), f = c.createLinearGradient(0, 0, 0, 64);
    f.addColorStop(0, `rgba(${r},${g},${b},0)`); f.addColorStop(0.62, `rgba(${r},${g},${b},.5)`); f.addColorStop(0.82, `rgba(${r},${g},${b},.9)`); f.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = f; c.fillRect(0, 0, 1, 64);
    return s;
  }
  // Każdy efekt: ile punktów na ekran 384×800, jak ustawić punkt i jak narysować klatkę.
  // s = { w, h, list, t: czas, dt, loud: 0–1 głośność głosówki, tilt: [x, y] piksele }
  const EFFECTS = {
    rain: {
      count: 80, scale: 1.25,
      make: s => ({ x: rnd(-40, s.w + 40), y: rnd(-s.h, s.h), z: rnd(0.45, 1) }),
      draw(c, s) {
        c.lineCap = "round";
        for (const near of [false, true]) { // dwie grupy zamiast osobnego koloru dla każdej kropli
          c.beginPath();
          for (const p of s.list) {
            if (p.z > 0.72 !== near) continue;
            p.y += p.z * 760 * (1 + s.loud * 0.7) * s.dt; p.x -= p.z * 90 * s.dt;
            if (p.y > s.h + 20) { p.y = rnd(-60, -10); p.x = rnd(-20, s.w + 60); }
            const x = p.x + s.tilt[0] * p.z, len = 13 + p.z * 13;
            c.moveTo(x, p.y); c.lineTo(x - len * 0.12, p.y + len);
          }
          c.strokeStyle = `rgba(165,210,255,${(near ? 0.5 : 0.28) + s.loud * 0.25})`; c.lineWidth = near ? 1.5 : 1;
          c.stroke();
        }
      }
    },
    snow: {
      count: 60, scale: 1.25,
      make: s => ({ x: rnd(0, s.w), y: rnd(-20, s.h), z: rnd(0.3, 1), a: rnd(0, TAU), v: rnd(0.5, 1.3) }),
      draw(c, s) {
        const img = softDot();
        for (const p of s.list) {
          p.y += (16 + p.z * 46) * (1 + s.loud * 0.8) * s.dt; p.a += p.v * s.dt;
          if (p.y > s.h + 8) { p.y = -8; p.x = rnd(0, s.w); }
          const r = 1.6 + p.z * 3.6 + s.loud * 1.4, x = p.x + Math.sin(p.a) * (6 + p.z * 12) + s.tilt[0] * p.z * 1.4;
          c.globalAlpha = 0.35 + p.z * 0.6;
          c.drawImage(img, x - r, p.y - r + s.tilt[1] * p.z, r * 2, r * 2);
        }
        c.globalAlpha = 1;
      }
    },
    stars: {
      count: 90, scale: 1.25,
      make: s => ({ x: rnd(0, s.w), y: rnd(0, s.h), z: rnd(0.25, 1), a: rnd(0, TAU), v: rnd(0.5, 2) }),
      draw(c, s) {
        const img = softDot();
        for (const p of s.list) {
          p.a += p.v * (1 + s.loud * 2) * s.dt;
          const r = 1 + p.z * 2.2 + s.loud * p.z * 1.6;
          c.globalAlpha = clamp((0.45 + p.z * 0.65) * (0.7 + 0.45 * Math.sin(p.a)) + s.loud * 0.3, 0.05, 1);
          c.drawImage(img, p.x + s.tilt[0] * p.z - r, p.y + s.tilt[1] * p.z - r, r * 2, r * 2);
        }
        c.globalAlpha = 1;
        // Od czasu do czasu spada jedna.
        s.next ??= s.t + rnd(3, 7);
        if (!s.fall && s.t > s.next) s.fall = { x: rnd(s.w * 0.3, s.w), y: rnd(0, s.h * 0.35), age: 0 };
        if (s.fall) {
          const f = s.fall; f.age += s.dt;
          const x = f.x - f.age * 420, y = f.y + f.age * 210, a = 1 - f.age / 0.9;
          if (a <= 0) { s.fall = null; s.next = s.t + rnd(6, 14); return; }
          const g = c.createLinearGradient(x, y, x + 80, y - 40);
          g.addColorStop(0, `rgba(255,255,255,${a * 0.9})`); g.addColorStop(1, "rgba(255,255,255,0)");
          c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 80, y - 40); c.stroke();
        }
      }
    },
    aurora: {
      count: 0, scale: 0.16, // mały obrazek rozciągnięty przez kartę graficzną: miękko i prawie za darmo
      make: () => ({}),
      draw(c, s) {
        s.bands ||= [[52, 211, 153], [56, 189, 248], [167, 139, 250]].map((rgb, i) => ({ img: ribbon(i || !s.color ? rgb : s.color), p: i * 2.1, v: 0.10 + i * 0.045, y: 0.16 + i * 0.13 }));
        c.globalCompositeOperation = "lighter";
        const step = 1 / s.scale; // jeden punkt małego obrazka
        for (const b of s.bands) {
          for (let x = 0; x < s.w; x += step) {
            const u = x / s.w * 3.1 + b.p + s.tilt[0] * 0.012, t = s.t * b.v * 4;
            const wave = Math.sin(u + t) * 0.5 + Math.sin(u * 2.3 - t * 0.7) * 0.3 + Math.sin(u * 5.1 + t * 1.3) * 0.12;
            const tall = s.h * (0.3 + 0.1 * Math.sin(u * 1.7 - t) + s.loud * 0.16);
            c.globalAlpha = clamp(0.34 + 0.24 * Math.sin(u * 3.4 + t * 1.6) + s.loud * 0.35, 0.04, 1);
            c.drawImage(b.img, x, s.h * b.y + wave * s.h * 0.09 - tall * 0.35 + s.tilt[1], step + 0.5, tall);
          }
        }
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
    }
  };

  // ------------------------------------------------------------- warstwa
  /** Jedno miejsce z animacją: prawdziwa rozmowa albo podgląd w edytorze. */
  function layer(parent, preview) {
    const host = document.createElement(TAG), shadow = host.attachShadow({ mode: "open" });
    // W cieniu, żeby inne dodatki nie wzięły rysunku za okno edycji zdjęcia.
    if (!preview) host.id = TAG;
    host.setAttribute("aria-hidden", "true");
    host.style.cssText = `display:block !important;position:absolute !important;inset:0 !important;width:auto !important;height:auto !important;z-index:-1 !important;opacity:1 !important;filter:none !important;transform:none !important;overflow:hidden;pointer-events:none;contain:strict`;
    const photo = document.createElement("div"), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
    photo.style.cssText = `position:absolute;inset:-${PAD}px;background-repeat:no-repeat;background-position:center top;will-change:transform;display:none`;
    canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%";
    // Film leży na swojej klatce, którą maluje Theme Studio, więc gdy nie gra, widać zdjęcie. Zawsze bez dźwięku.
    const film = document.createElement("video"), shade = document.createElement("div");
    film.muted = film.defaultMuted = film.loop = film.playsInline = true; film.disableRemotePlayback = true; film.preload = "auto"; film.volume = 0;
    film.setAttribute("aria-hidden", "true");
    shade.style.cssText = "position:absolute;inset:0;display:none";
    let filmUrl = "", ready = false, bad = false;
    const reveal = () => { film.style.opacity = shade.style.opacity = ready ? "1" : "0"; };
    film.addEventListener("playing", () => { ready = true; reveal(); });
    film.addEventListener("error", () => { if (!filmUrl) return; bad = true; ready = false; reveal(); });
    photo.append(film, shade);
    shadow.append(photo, canvas);
    parent.append(host);
    const s = { w: 0, h: 0, list: [], t: 0, dt: 0, loud: 0, tilt: [0, 0], scale: 1 };
    let kind = null, quality = 1, move = 0.2, tilting = false;
    function size() {
      const w = host.offsetWidth, h = host.offsetHeight, fx = EFFECTS[kind];
      if (!w || !h || !fx) return false;
      const scale = fx.scale > 1 ? Math.min(fx.scale, window.devicePixelRatio || 1) * (quality < 0.6 ? 0.75 : 1) : fx.scale;
      const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      const want = Math.round(fx.count * clamp(w * h / (384 * 800), preview ? 0.25 : 0.4, 4) * quality);
      s.scale = scale; s.w = w;
      if (h > s.h) s.h = h; // klawiatura tylko zasłania dół, nie ściska padających płatków
      while (s.list.length < want) s.list.push(fx.make(s));
      s.list.length = want;
      return true;
    }
    return {
      host,
      set(cfg) {
        if (cfg.kind !== kind) { kind = cfg.kind; s.list = []; s.bands = s.fall = null; s.next = undefined; s.h = 0; canvas.width = canvas.width; }
        const rgb = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/.exec(cfg.color || ""), color = rgb ? rgb.slice(1).map(v => parseInt(v, 16)) : null;
        if (String(color) !== String(s.color || null)) { s.color = color; s.bands = null; }
        move = clamp(cfg.move ?? 20, 0, 100) / 100; tilting = !!cfg.tilt;
        if (!tilting) photo.style.transform = "none";
        canvas.style.opacity = String(clamp(cfg.power ?? 60, 20, 100) / 100);
        // Zdjęcie w tle rusza się tylko, gdy użytkownik tego chce; zwykle maluje je Theme Studio.
        const url = cfg.photo?.film || "", shown = !!url || cfg.tilt && cfg.photo?.url;
        if (url !== filmUrl) { filmUrl = url; ready = bad = false; reveal(); if (url) film.src = url; else { film.pause(); film.removeAttribute("src"); film.load(); } }
        photo.style.inset = url && !cfg.tilt ? "0" : `-${PAD}px`;
        film.style.cssText = `display:${url ? "block" : "none"};opacity:${ready ? 1 : 0};transition:opacity .25s;position:absolute;top:0;` + (true ? "left:0;width:100%;height:100%;object-fit:cover;object-position:center" : `left:50%;transform:translateX(-50%);width:${(cfg.tilt ? cfg.photo?.big : cfg.photo?.w) || 0}px;max-width:none;height:auto`);
        shade.style.display = url ? "block" : "none"; shade.style.background = cfg.photo?.shade || "none";
        photo.style.display = shown ? "block" : "none";
        if (shown && !url) { photo.style.backgroundImage = `linear-gradient(${cfg.photo.shade},${cfg.photo.shade}),url("${cfg.photo.url}")`; photo.style.backgroundSize = preview ? "auto,cover" : `auto,${cfg.photo.big || cfg.photo.w + PAD * 2}px auto`; }
        else photo.style.backgroundImage = "none";
        canvas.style.display = kind ? "block" : "none";
      },
      quality(q) { quality = q; },
      frame(dt, loud, tilt) {
        s.dt = dt; s.t += dt; s.loud = loud; s.tilt = tilt;
        if (photo.style.display === "block" && tilting) {
          // Porusza się samo tak mocno, jak ustawił użytkownik; przechylenie i głosówka dokładają swoje. Nigdy dalej niż PAD.
          const m = move, x = Math.sin(s.t * 0.35) * 26 * m - tilt[0] * 1.4, y = Math.sin(s.t * 0.26) * 20 * m - tilt[1] * 1.4;
          photo.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(1 + (m && 0.01 + m * 0.025) * (1 - Math.cos(s.t * 0.3)) + loud * 0.035).toFixed(4)})`;
        }
        if (!kind || !size()) return;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.setTransform(s.scale, 0, 0, s.scale, 0, 0);
        EFFECTS[kind].draw(c, s);
      },
      /** Dekoder filmu pracuje tylko wtedy, gdy film widać. */
      play(on) { if (!filmUrl || bad) return; if (on) { if (film.paused) film.play()?.catch?.(() => {}); } else if (!film.paused) film.pause(); },
      film: () => !!filmUrl && !film.paused && ready,
      remove() { film.pause(); film.removeAttribute("src"); film.load(); host.remove(); }
    };
  }

  // ------------------------------------------------------------- głosówka
  /** Głośność w tej chwili: z wykresu, który WhatsApp ma przy wiadomości. Samego dźwięku nie dotykamy. */
  let wave = { id: "", data: null };
  function loudness() {
    let now = null;
    try { now = window.__wakVoiceNow?.(); } catch (_) {}
    if (!now?.playing || !(now.length > 0)) return 0;
    if (now.id !== wave.id) {
      wave = { id: now.id, data: null };
      try {
        const all = window.require?.("WAWebCollections"), msg = all?.Msg?.get?.(now.id) || all?.Chat?.getActive?.()?.msgs?.getModelsArray?.().find(m => m?.id?.id === now.id), raw = msg?.waveform || msg?.__x_waveform;
        const data = raw && typeof raw !== "string" ? Array.from(raw).slice(0, 256).map(Number) : [];
        if (data.length > 7 && data.every(Number.isFinite)) { const top = Math.max(...data, 1); wave.data = data.map(v => clamp(v / top, 0, 1)); }
      } catch (_) {}
    }
    if (!wave.data) return 0.45 + 0.25 * Math.sin(now.at * 7); // bez wykresu: spokojne pulsowanie
    const at = clamp(now.at / now.length, 0, 0.9999) * wave.data.length, i = Math.floor(at), next = wave.data[Math.min(i + 1, wave.data.length - 1)];
    return wave.data[i] + (next - wave.data[i]) * (at - i);
  }

  // ------------------------------------------------------------- przechylanie
  let lean = [0, 0], rest = null, sensing = false, sensed = false;
  function onTilt(e) {
    if (!Number.isFinite(e.gamma) || !Number.isFinite(e.beta)) return;
    sensed = true;
    const now = [e.gamma, e.beta];
    rest ||= now.slice();
    for (const i of [0, 1]) {
      const off = ((now[i] - rest[i]) % 360 + 540) % 360 - 180; // najkrótszą drogą, także leżąc z telefonem nad głową
      rest[i] += off * 0.012; // zwykły sposób trzymania telefonu staje się środkiem
      lean[i] += (clamp(off * 0.9, -14, 14) - lean[i]) * 0.25;
    }
  }
  /** Strona WhatsAppa nie zawsze dostaje dane o przechyleniu, więc nowsza aplikacja podaje je sama. */
  const native = () => typeof window.WAk?.tilt === "function";
  function feel() {
    let now = "";
    try { now = String(window.WAk.tilt() || ""); } catch (_) {}
    const m = /^(-?[\d.]+),(-?[\d.]+)$/.exec(now);
    if (m) onTilt({ gamma: Number(m[1]), beta: Number(m[2]) });
  }
  function sense(on) {
    if (on === sensing) return;
    sensing = on;
    if (on && native()) rest = null; // pyta o nie pętla rysująca
    else if (on) { rest = null; window.addEventListener("deviceorientation", onTilt); }
    else { window.removeEventListener("deviceorientation", onTilt); lean = [0, 0]; }
  }

  // ------------------------------------------------------------- bateria
  let low = false;
  navigator.getBattery?.().then(b => {
    const look = () => { low = !b.charging && b.level <= 0.2; check(); };
    b.addEventListener("levelchange", look); b.addEventListener("chargingchange", look);
    look();
  }).catch(() => {});

  // ------------------------------------------------------------- pętla
  // Rysowanie tapety to około 80% pracy telefonu w otwartym czacie. Po chwili bez dotyku ruch łagodnie staje, dotknięcie go wznawia.
  const IDLE = 30000, EASE = 1500;
  let touched = performance.now(), nap = 0, pace = 1;
  const still = () => !peek && loud < 0.01 && performance.now() - touched > IDLE + EASE;
  function wake() {
    const was = still();
    touched = performance.now();
    if (was) check();
  }
  let config = null, main = null, shown = null, frame = 0, last = 0, loud = 0, slow = 0, fast = 0, quality = 1, gap = 32;
  const drawn = cfg => !!cfg && (KINDS.includes(cfg.kind) || !!(cfg.tilt && cfg.photo?.url)); // trzeba rysować klatka po klatce
  const wanted = cfg => drawn(cfg) || !!cfg?.photo?.film;
  const inCall = () => { try { return window.__wakCallAudioTraceV1?.().inCall === true; } catch (_) { return false; } };
  const chatVisible = () => document.visibilityState !== "hidden" && !!main && main.offsetWidth >= 100 && (!root.classList.contains("wak-v62") || root.classList.contains("wak-mode-chat"));
  const resting = () => low && config?.save !== false || root.classList.contains("wak-saver"); // dodatek „Oszczędzanie baterii”
  /** Sprawdza, czy warstwa ma być i czy ma się ruszać. Tanie, więc można wołać często. */
  function check() {
    const now = document.getElementById("main");
    if (now !== main || shown && !shown.host.isConnected) { shown?.remove(); shown = null; main = now; }
    // Podgląd w edytorze działa także z listy czatów, gdy żadna rozmowa nie jest otwarta.
    if (!wanted(config) || !main) { shown?.remove(); shown = null; if (peek) go(); else halt(); return; }
    if (!shown) { touched = performance.now(); shown = layer(main, false); shown.set(config); shown.quality(quality); }
    // Przy słabej baterii animacja znika, zdjęcie w tle zostaje.
    shown.host.style.visibility = resting() ? "hidden" : "visible";
    if ((chatVisible() && !resting() && !inCall()) || peek) go(); else halt();
  }
  function halt() { stopFrames(); shown?.play(false); peek?.view.play(false); }
  function stopFrames() { if (frame) cancelAnimationFrame(frame); clearTimeout(nap); frame = nap = 0; last = 0; sense(false); }
  function go() {
    const cfg = peek?.config || config;
    if (calm?.matches) { halt(); const view = peek?.view || shown; if (view && !view.still) { view.frame(0.016, 0, [0, 0]); view.still = true; } return; } // „Usuń animacje” w Androidzie
    if (peek) shown?.play(false); // rozmowa pod edytorem stoi
    (peek?.view || shown)?.play(true);
    if (!drawn(cfg)) { stopFrames(); return; }
    if (still() && !(cfg.voice !== false && loudness() > 0)) { stopFrames(); return; }
    sense(!!cfg?.tilt);
    if (!nap) frame ||= requestAnimationFrame(loop);
  }
  function loop(at) {
    frame = 0;
    if (!peek && (!shown?.host.isConnected || !chatVisible() || resting() || inCall())) { check(); return; }
    if (last && at - last < gap - 4) { frame = requestAnimationFrame(loop); return; }
    // Między klatkami śpi, zamiast budzić się przy każdym odświeżeniu ekranu (120 razy na sekundę).
    nap = setTimeout(() => { nap = 0; frame = requestAnimationFrame(loop); }, gap - 12);
    const dt = last ? Math.min(0.08, (at - last) / 1000) : 0.016, late = last && at - last > gap * 2.2;
    last = at;
    const cfg = peek?.config || config, target = cfg.voice === false ? 0 : loudness();
    if (cfg.tilt && native()) feel();
    loud += (target - loud) * (target > loud ? 0.5 : 0.18);
    const from = performance.now(), quiet = peek || loud >= 0.01 ? 1 : clamp((touched + IDLE + EASE - from) / EASE, 0, 1);
    pace += clamp(quiet - pace, -0.05, 0.05);
    if (still() && pace <= 0.05) { stopFrames(); return; }
    if (peek) peek.view.frame(dt, loud, lean); // rozmowa pod edytorem stoi
    else shown.frame(dt * pace, loud, lean);
    // Telefon nie nadąża: mniej punktów i rzadsze klatki. Wraca dopiero po dłuższym spokoju.
    if (performance.now() - from > 9 || late) { slow++; fast = 0; } else if (++fast > 600) { fast = 0; slow = 0; if (quality < 1) tune(quality < 0.6 ? 0.6 : 1); }
    if (slow > 20) { slow = 0; if (quality > 0.35) tune(quality > 0.6 ? 0.6 : 0.35); }
  }
  function tune(q) { quality = q; gap = q === 1 ? 32 : q === 0.6 ? 40 : 60; shown?.quality(q); }

  // ------------------------------------------------------------- dla Theme Studio
  let peek = null;
  const api = {
    kinds: KINDS,
    set(cfg) {
      const next = wanted(cfg) ? { ...cfg } : null;
      if (JSON.stringify(next) !== JSON.stringify(config)) { config = next; if (shown && next) { shown.set(next); shown.still = false; } }
      check();
    },
    /** Podgląd w edytorze. null kończy. */
    preview(parent, cfg) {
      if (peek && (peek.parent !== parent || !wanted(cfg))) { peek.view.remove(); peek = null; }
      if (parent && wanted(cfg)) { peek ||= { parent, view: layer(parent, true) }; peek.config = { ...cfg }; peek.view.set(peek.config); peek.view.still = false; }
      check();
    },
    check,
    sensor: () => sensed,
    /** Czy telefon może podawać przechylenie. */
    canTilt: () => sensed || native(),
    calm: () => calm?.matches === true,
    /** Ta wersja umie film: photo.film to adres pliku. */
    films: true,
    state: () => ({ kind: config?.kind || null, running: !!(frame || nap), quality, low, loud, film: !!(peek?.view || shown)?.film() })
  };
  Object.defineProperty(window, "__wakLive", { value: Object.freeze(api) });
  new MutationObserver(check).observe(root, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", check);
  calm?.addEventListener?.("change", check);
  window.addEventListener("wak-screen", check);
  setInterval(check, 1500);
  for (const n of ["pointerdown", "touchstart", "touchmove", "wheel", "keydown", "input", "resize", "wak-screen"]) window.addEventListener(n, wake, { capture: true, passive: true });
  document.addEventListener("visibilitychange", wake);
  // Przycisk w Hubie prowadzi prosto do wyboru.
  (window.__wakHubTools ||= {})[FILE] = () => {
    if (typeof window.__wakThemeWall !== "function") { try { window.WAk?.toast?.("Włącz też dodatek Theme Studio"); } catch (_) {} return true; }
    window.__wakThemeWall();
    return true;
  };
  window.dispatchEvent(new Event("wak-live-ready"));
})();
  });

  // ------------------------------------------------------------- żywe tapety: tło rozmowy musi przepuszczać rysunek
  const look = make("style");
  look.textContent = `#wak-ghost-btn{display:none !important}
    html.wak-altus-live #main{position:relative;isolation:isolate !important}
    html.wak-altus-live #main[data-wak-under~="before"]::before,html.wak-altus-live #main [data-wak-under~="before"]::before{background:none !important;backdrop-filter:none !important}
    html.wak-altus-live #main[data-wak-under~="after"]::after,html.wak-altus-live #main [data-wak-under~="after"]::after{background:none !important;backdrop-filter:none !important}`;
  (document.head || document.documentElement).append(look);
  const alpha = color => { const m = /[,/]\s*([\d.]+)(%?)\s*\)$/.exec(color); return !color || color === "transparent" ? 0 : /^rgba\(|\//.test(color) && m ? parseFloat(m[1]) / (m[2] ? 100 : 1) : 1; };
  const PAINT = ["background-color", "background-image", "background-position", "background-size", "background-repeat", "background-blend-mode", "backdrop-filter"];
  const paints = cs => alpha(cs.backgroundColor) > 0.01 || cs.backgroundImage !== "none" || (cs.backdropFilter || "none") !== "none";
  let under = null, moved = [];
  /** Tło, gradient, zdjęcie i rozmycie z wnętrza rozmowy przechodzą pod animację. Wyglądają tak samo, tylko nic już nie zasłaniają. */
  function clearWay() {
    const main = document.getElementById("main");
    if (!cfg.live && !film || !main) { putBack(); return; }
    if (under && under.parentElement !== main) putBack();
    const box = main.getBoundingClientRect(), ROW = '[role="row"], [data-id]';
    if (box.width < 100) return;
    let left = 250;
    const lift = (cs, r) => {
      if (!under) { under = make("div", { id: "wak-altus-under", "aria-hidden": "true", style: "all:initial;position:absolute !important;inset:0 !important;z-index:-1 !important;overflow:hidden !important;pointer-events:none !important;display:block !important" }); main.prepend(under); }
      const el = make("div");
      el.style.cssText = `position:absolute;left:${r.left - box.left}px;top:${r.top - box.top}px;right:${box.right - r.right}px;bottom:${box.bottom - r.bottom}px`;
      for (const k of PAINT) el.style.setProperty(k, cs.getPropertyValue(k));
      if (cs.opacity !== "1") el.style.opacity = cs.opacity;
      under.append(el);
    };
    const walk = (el, depth) => {
      if (left-- < 0 || depth > 10 || el === under || el.localName === "wak-live" || el.matches(ROW + ", header, footer, script, style")) return;
      const r = el.getBoundingClientRect();
      if (r.width > box.width * 0.8 && r.height > box.height * 0.5) {
        const cs = getComputedStyle(el), faint = !el.textContent && Number(cs.opacity) < 0.3; // delikatny wzorek WhatsAppa zostaje
        if (el !== main && !faint && paints(cs)) {
          const known = moved.find(m => m.el === el);
          if (!known) { lift(cs, r); moved.push({ el, was: ["transition", ...PAINT].map(k => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]) }); }
          for (const [k, v] of [["transition", "none"], ["background-color", "transparent"], ["background-image", "none"], ["backdrop-filter", "none"]]) el.style.setProperty(k, v, "important");
        }
        const mine = (el.getAttribute("data-wak-under") || "").split(" ").filter(Boolean);
        for (const side of ["before", "after"]) {
          const ps = getComputedStyle(el, "::" + side);
          if (mine.includes(side) || ps.content === "none" || ps.content === "normal" || Number(ps.opacity) < 0.3 || !paints(ps) || parseFloat(ps.width) < box.width * 0.8 || parseFloat(ps.height) < box.height * 0.5) continue;
          lift(ps, r); mine.push(side); el.setAttribute("data-wak-under", mine.join(" "));
        }
      }
      for (const child of el.children) { if (child.matches(ROW)) break; walk(child, depth + 1); }
    };
    walk(main, 0);
    const live = document.getElementById("wak-live");
    if (under && live && live.parentElement === main && !(under.compareDocumentPosition(live) & 4)) main.append(live); // animacja nad przeniesionym tłem
  }
  function putBack() {
    for (const { el, was } of moved) for (const [k, v, how] of was) if (v) el.style.setProperty(k, v, how); else el.style.removeProperty(k);
    document.querySelectorAll("[data-wak-under]").forEach(el => el.removeAttribute("data-wak-under"));
    moved = []; under?.remove(); under = null;
  }
  function applyLive() {
    document.documentElement.classList.toggle("wak-altus-live", !!(cfg.live || film) && !!window.__wakLive);
    clearWay();
    window.__wakLive?.set(cfg.live || film ? { kind: cfg.live, power: cfg.power, voice: cfg.voice, save: true, photo: film && { film: film.url, shade: `rgba(0,0,0,${cfg.dim / 100})` } } : null);
  }
  /** Film zostaje na tym komputerze, w pamięci Altusa. */
  function pickFilm() {
    const input = make("input", { type: "file", accept: "video/*", style: "position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0" });
    input.addEventListener("cancel", () => input.remove());
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      if (file.size > 300e6) { toast("Ten film jest za duży. Wybierz krótszy, do 300 MB"); return; }
      const blob = file.slice(0, file.size, file.type || "video/mp4"), url = URL.createObjectURL(blob), probe = make("video", { preload: "auto" });
      probe.muted = true; probe.src = url;
      try { await new Promise((ok, no) => { probe.onloadeddata = () => probe.videoWidth ? ok() : no(); probe.onerror = no; setTimeout(no, 20000); }); }
      catch (_) { URL.revokeObjectURL(url); toast("Altus nie umie odtworzyć tego filmu. Spróbuj MP4 albo WebM"); return; }
      finally { probe.removeAttribute("src"); probe.load(); }
      await keepFilm({ blob, url });
    });
    shadow.append(input); input.click();
  }
  async function keepFilm(next) {
    const old = film; film = next; applyLive(); draw();
    if (old) URL.revokeObjectURL(old.url);
    try { await new Promise((ok, no) => { const t = db.transaction("files", "readwrite"), s = t.objectStore("files"); if (next) s.put(next.blob, "film"); else s.delete("film"); t.oncomplete = ok; t.onerror = t.onabort = no; }); }
    catch (_) { if (next) toast("Film działa, ale nie zapisał się. Po odświeżeniu wybierz go ponownie"); }
  }
  if (window.__wakLive) { applyLive(); setInterval(clearWay, 1500); }

  // ------------------------------------------------------------- menu
  const TOOLS = [
    ["ghost", "👻", "Tryb ducha", "Ukrywa „pisze…” i niebieskie ptaszki. Status online włączysz w środku", () => window.__wakHubOpenGhost?.()],
    ["undo", "↩️", "Cofnij wysłanie", "Enter i „Wyślij” czekają kilka sekund. Esc cofa", () => window.__wakHubTools?.["undo-send.js"]?.()],
    ["templates", "⚡", "Szablony", "Gotowe teksty przy polu wiadomości", () => window.__wakHubTools?.["templates.js"]?.()],
    ["notes", "📝", "Notatki", "Ikonka kartki u góry rozmowy", () => window.__wakHubTools?.["chat-notes.js"]?.()],
    ["voice", "🎤", "Voice+", "Prędkość i przewijanie głosówek", () => window.__wakHubTools?.["voice-plus.js"]?.()],
    ["live", "🌌", "Żywe tapety", "Deszcz, śnieg, gwiazdy, zorza albo własny film", null]
  ];
  const KINDS = [["", "Brak"], ["rain", "Deszcz"], ["snow", "Śnieg"], ["stars", "Gwiazdy"], ["aurora", "Zorza"]];
  const CSS = `*{box-sizing:border-box}:host{all:initial;font-family:system-ui,"Noto Sans",sans-serif}[hidden]{display:none !important}
    .pin{position:fixed;z-index:2147483000;width:42px;height:42px;padding:0;border-radius:50%;border:2px solid #0ea5e9;background:#0f172a;color:#e2e8f0;font:700 11px system-ui,"Noto Sans",sans-serif;cursor:pointer;box-shadow:0 4px 14px #0007;touch-action:none;user-select:none}.pin:hover{background:#16233d}
    .card{position:fixed;z-index:2147483001;width:380px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);overflow:auto;padding:8px 14px 14px;border-radius:18px;border:1px solid #2a3a4a;background:#10171c;color:#f1f5f7;box-shadow:0 14px 40px #000b}
    header{display:flex;align-items:center;min-height:44px}h2{flex:1;margin:0;font-size:17px}button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,input:focus-visible{outline:2px solid #7dd3fc;outline-offset:2px}
    .x{width:36px;height:36px;border:0;border-radius:10px;background:none;font-size:16px}.x:hover,.go:hover,.chips button:hover,.wide:hover{background:#26333c}
    .tool{display:flex;align-items:center;gap:10px;min-height:54px;margin-top:6px;padding:6px 10px;border-radius:14px;background:#182127}.tool .text{flex:1;min-width:0}.tool b{display:block;font-size:14px}.tool small{display:block;font-size:12px;line-height:1.35;color:#b6c2ca}
    .go{min-height:34px;padding:0 10px;border:0;border-radius:10px;background:#1f2b33;color:#7dd3fc;font-size:13px;font-weight:600}
    .sw{position:relative;flex:0 0 40px;height:24px;padding:0;border:0;border-radius:12px;background:#3b4a54}.sw::after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#f1f5f7;transition:transform .15s}.sw[aria-checked=true]{background:#0ea5e9}.sw[aria-checked=true]::after{transform:translateX(16px)}
    .more{padding:10px;margin-top:-4px;border-radius:0 0 14px 14px;background:#182127}.chips{display:flex;gap:6px}.chips button{flex:1;min-height:34px;padding:0 2px;border:2px solid transparent;border-radius:10px;background:#1f2b33;font-size:13px}.chips [aria-pressed=true]{border-color:#7dd3fc}
    label{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:13px}label span{flex:1}label input[type=range]{flex:2;accent-color:#7dd3fc}label input[type=checkbox]{width:18px;height:18px;accent-color:#7dd3fc}
    .wide{width:100%;min-height:40px;margin-top:10px;border:0;border-radius:12px;background:#7dd3fc;color:#08202e;font-size:14px;font-weight:700}.wide:hover{background:#bae6fd}.wide.quiet{background:#1f2b33;color:#7dd3fc;font-weight:600;font-size:13px}.wide.quiet:hover{background:#26333c}.foot{margin:10px 2px 0;font-size:12px;line-height:1.45;color:#b6c2ca}`;
  /** Techniczny opis strony do naprawiania. Bez nazw, numerów i treści wiadomości. */
  function report() {
    const main = document.getElementById("main"), live = document.getElementById("wak-live"), box = main?.getBoundingClientRect(), short = v => String(v || "").slice(0, 160);
    const about = el => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return [el.localName + (el.id ? "#" + short(el.id).slice(0, 30) : ""), Math.round(r.width) + "x" + Math.round(r.height), "z" + cs.zIndex, cs.position, cs.backgroundColor, cs.backgroundImage.replace(/url\([^)]*\)/g, "url").slice(0, 90), cs.backdropFilter, "o" + cs.opacity, cs.filter, cs.mixBlendMode].join(" "); };
    let ink = -1;
    try { const c = live.shadowRoot.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; ink = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) ink++; } catch (_) {}
    return JSON.stringify({ v: VERSION, chrome: (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [])[1], altus: (/Altus\/([\d.]+)/i.exec(navigator.userAgent) || [])[1], start: desk.start, off: cfg.off, broken: [...broken], enter: cfg.enter, keys: desk.log,
      footer: Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).slice(0, 12).map(b => [b.id, short(b.getAttribute("aria-label")).slice(0, 30), Array.from(b.querySelectorAll("[data-icon]"), i => i.getAttribute("data-icon")).join(), b.offsetWidth].join("|")),
      live: { kind: cfg.live, film: !!film, calm: window.__wakLive?.calm(), state: window.__wakLive?.state(), hidden: document.visibilityState, ink, moved: moved.length, layer: live && about(live), chain: live && [main, ...Array.from(main.children).slice(0, 8)].map(about) },
      over: box && document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2).slice(0, 14).map(about) }, null, 1);
  }
  const host = make("div", { id: "wak-altus" }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
  sheet.textContent = CSS;
  const pin = make("button", { type: "button", class: "pin", title: "Dodatki WAk (Alt+W)", "aria-label": "Dodatki WAk", "aria-expanded": "false" }, "WAk");
  shadow.append(sheet, pin);
  // Strona nie dostaje kliknięć ani klawiszy z tego okna.
  for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "keydown", "keyup", "keypress", "input", "focusin", "focusout", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
  let card = null, changed = false;
  function toggleOf(on, name, set) { const b = make("button", { type: "button", class: "sw", role: "switch", "aria-checked": String(on), "aria-label": name, onclick: () => { const next = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", String(next)); set(next); } }); return b; }
  function draw() {
    if (!card) return;
    const rows = TOOLS.flatMap(([id, icon, name, text, go]) => {
      const on = !cfg.off.includes(id), runs = !started.has(id) && !broken.has(id);
      const row = make("div", { class: "tool", "data-id": id }, make("span", { "aria-hidden": "true" }, icon), make("div", { class: "text" }, make("b", {}, name), make("small", {}, broken.has(id) ? "Nie uruchomił się" : text)),
        go && on && runs ? make("button", { type: "button", class: "go", "data-go": id, "aria-label": "Otwórz: " + name, onclick: () => { close(); go(); } }, "Otwórz") : null,
        toggleOf(on, name, next => { cfg.off = cfg.off.filter(v => v !== id); if (!next) cfg.off.push(id); keep(); changed = TOOLS.some(([t]) => cfg.off.includes(t) !== started.has(t)); draw(); }));
      if (id === "undo" && on && runs) return [row, make("div", { class: "more" }, make("label", { style: "margin:0" }, make("span", {}, "Enter też czeka"), make("input", { type: "checkbox", "data-set": "enter", ...(cfg.enter ? { checked: "" } : {}), onchange: e => { cfg.enter = e.target.checked; keep(); } })))];
      if (id !== "live" || !on || !runs) return [row];
      const calm = window.__wakLive?.calm();
      return [row, make("div", { class: "more" }, make("div", { class: "chips" }, ...KINDS.map(([kind, title]) => make("button", { type: "button", "data-live": kind || "none", "aria-pressed": String((cfg.live || "") === kind), onclick: () => { cfg.live = kind || null; keep(); applyLive(); draw(); } }, title))),
        cfg.live ? make("label", {}, make("span", {}, "Moc"), make("input", { type: "range", min: 20, max: 100, step: 10, value: cfg.power, oninput: e => { cfg.power = Number(e.target.value); keep(); applyLive(); } })) : null,
        cfg.live ? make("label", {}, make("span", {}, "Reaguje na głosówki"), make("input", { type: "checkbox", ...(cfg.voice ? { checked: "" } : {}), onchange: e => { cfg.voice = e.target.checked; keep(); applyLive(); } })) : null,
        make("div", { class: "chips", style: "margin-top:8px" }, make("button", { type: "button", "data-act": "film", onclick: pickFilm }, film ? "Zmień film" : "Własny film…"), film ? make("button", { type: "button", "data-act": "film-off", onclick: () => keepFilm(null) }, "Usuń film") : null),
        film ? make("label", {}, make("span", {}, "Ciemniej"), make("input", { type: "range", min: 0, max: 80, step: 5, value: cfg.dim, oninput: e => { cfg.dim = Number(e.target.value); keep(); applyLive(); } })) : null,
        (cfg.live || film) && calm ? make("p", { class: "foot" }, "System ma wyłączone animacje, więc obraz stoi.") : null)];
    });
    const top = card.scrollTop;
    card.replaceChildren(make("header", {}, make("h2", {}, "Dodatki WAk"), make("button", { type: "button", class: "x", "aria-label": "Zamknij", onclick: close }, "✕")), ...rows,
      ...(changed ? [make("button", { type: "button", class: "wide", "data-act": "reload", onclick: () => location.reload() }, "Zastosuj (odśwież WhatsAppa)")] : []),
      make("button", { type: "button", class: "wide quiet", "data-act": "report", onclick: async e => { const b = e.currentTarget, text = report(); try { await navigator.clipboard.writeText(text); b.textContent = "Skopiowano. Wklej to do czatu z Claude"; } catch (_) { saveBase64File("data:application/json;base64," + btoa(unescape(encodeURIComponent(text))), "WAk-raport.json"); b.textContent = "Zapisano plik WAk-raport.json"; } } }, "Coś nie działa? Skopiuj raport"),
      make("p", { class: "foot" }, "Alt+W otwiera to okno. Przycisk WAk możesz przeciągnąć. Wersja " + VERSION + "."));
    card.scrollTop = top;
    place();
  }
  function place() {
    const w = innerWidth, h = innerHeight, x = Math.min(Math.max(4, cfg.pos ? cfg.pos.x : 11), w - 46), y = Math.min(Math.max(4, cfg.pos ? cfg.pos.y : Math.round(h * 0.45)), h - 46);
    pin.style.left = x + "px"; pin.style.top = y + "px";
    if (!card) return;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    card.style.left = Math.max(8, x + 50 + cw < w ? x + 50 : x - cw - 8) + "px"; card.style.top = Math.max(8, Math.min(y - 40, h - ch - 8)) + "px";
  }
  function close() { if (!card) return false; card.remove(); card = null; pin.setAttribute("aria-expanded", "false"); return true; }
  function show() { if (card) { close(); return; } card = make("div", { class: "card", role: "dialog", "aria-label": "Dodatki WAk" }); shadow.append(card); pin.setAttribute("aria-expanded", "true"); draw(); card.querySelector("button")?.focus({ preventScroll: true }); }
  let drag = null;
  pin.addEventListener("pointerdown", e => { if (e.button) return; const r = pin.getBoundingClientRect(); drag = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false }; try { pin.setPointerCapture(e.pointerId); } catch (_) {} });
  pin.addEventListener("pointermove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 5) drag.moved = true; if (drag.moved) { cfg.pos = { x: Math.round(drag.left + dx), y: Math.round(drag.top + dy) }; place(); } });
  pin.addEventListener("pointerup", () => { if (drag?.moved) { keep(); setTimeout(() => { drag = null; }, 0); } else drag = null; });
  pin.addEventListener("click", () => { if (!drag?.moved) show(); });
  window.addEventListener("resize", place);
  window.addEventListener("pointerdown", e => { if (card && !e.composedPath().includes(host)) close(); }, true);
  desk.keys.push(e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyW" && !e.getModifierState?.("AltGraph")) { e.preventDefault(); e.stopImmediatePropagation(); show(); return; }
    if (e.key !== "Escape") return;
    let used = close();
    if (!used) try { used = window.__wakHandleBack?.() === true; } catch (_) {}
    if (used) { e.preventDefault(); e.stopImmediatePropagation(); }
  });
  document.documentElement.append(host);
  place();
  setInterval(() => { if (!host.isConnected) document.documentElement.append(host); }, 3000);
})();
