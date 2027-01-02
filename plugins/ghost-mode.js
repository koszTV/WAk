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
    showToast: true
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
