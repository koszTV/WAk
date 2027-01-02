(() => {
  if (window.__wakVideoSendFixV10) return;
  window.__wakVideoSendFixV10 = true;
  window.__wakVideoSendFixV9 = true;
  window.__wakVideoSendFixV8 = true;
  window.__wakVideoSendFixV7 = true;
  window.__wakVideoSendFixV6 = true;
  window.__wakVideoSendFixV5 = true;
  window.__wakVideoSendFixV4 = true;
  window.__wakVideoSendFixV3 = true;
  window.__wakVideoSendFixV2 = true;
  window.__wakVideoSendFixV1 = true;

  const STYLE_ID = "wak-video-send-fix-v10-style";
  [
    "wak-video-send-fix-v1-style",
    "wak-video-send-fix-v2-style",
    "wak-video-send-fix-v3-style",
    "wak-video-send-fix-v4-style",
    "wak-video-send-fix-v5-style",
    "wak-video-send-fix-v6-style",
    "wak-video-send-fix-v7-style",
    "wak-video-send-fix-v8-style",
    "wak-video-send-fix-v9-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  document.documentElement.classList.remove("wak-vsf-open");
  [
    "data-wak-vsf-editor", "data-wak-vsf-anc", "data-wak-vsf-col",
    "data-wak-vsf-hide", "data-wak-vsf-close", "data-wak-vsf-stage",
    "data-wak-vsf-bot", "data-wak-vsf-caption", "data-wak-vsf-sendbar",
    "data-wak-vsf-top", "data-wak-vsf-vcol", "data-wak-vsf-spacer",
    "data-wak-vsf-pass", "data-wak-vsf-mbranch", "data-wak-vsf-tallfix",
    "data-wak-vsf-lifted"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  // Wyłącz konfliktujące reguły edytora mediów z media-emoji-fix.js i zabezpiecz CSS z v6.8 przed przejmowaniem edytora jako emotek
  function neutralizeConflictingCss() {
    document.querySelectorAll('style[id^="wak-media-emoji-fix-"]').forEach(st => {
      if (st.dataset.wakVsfPatched === "10") return;
      const raw = st.textContent || "";
      const cleaned = raw.replace(
        /[^{}]*(?:data-wak-mef-editor|data-wak-mef-anc|data-wak-mef-edcol|data-wak-mef-edhide|data-wak-mef-close|data-wak-mef-spacer|wak-mef-editor-open)[^{}]*\{[^{}]*\}/gs,
        ""
      );
      if (cleaned !== raw) st.textContent = cleaned;
      st.dataset.wakVsfPatched = "10";
    });

    const v68Style = document.getElementById("wak-mobile-view-v62-style");
    if (v68Style && v68Style.dataset.wakVsfPatched !== "10") {
      let css = v68Style.textContent || "";
      css = css.replace(
        /\[data-wak-emoji-closing="1"\](?!:not\(\[data-wak-mef-notemoji="1"\]\))/g,
        '[data-wak-emoji-closing="1"]:not([data-wak-mef-notemoji="1"])'
      );
      css = css.replace(
        /\[data-wak-emoji-panel="1"\](?!:not\(\[data-wak-mef-notemoji="1"\]\))/g,
        '[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"])'
      );
      v68Style.textContent = css;
      v68Style.dataset.wakVsfPatched = "10";
    }
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Złam WSZYSTKIE właściwości tworzące containing block dla position:fixed w Chromium/WebView */
    html.wak-v62.wak-vsf-on [data-wak-vsf-anc="1"] {
      transform: none !important;
      translate: none !important;
      scale: none !important;
      rotate: none !important;
      perspective: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      contain: none !important;
      container-type: normal !important;
      container: none !important;
      content-visibility: visible !important;
      will-change: auto !important;
      clip-path: none !important;
      overflow: visible !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-hide="1"] {
      display: none !important;
      width: 0 !important;
      min-width: 0 !important;
      max-width: 0 !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-col="1"] {
      flex: 1 1 100% !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      left: 0 !important;
      margin-left: 0 !important;
      padding-left: 0 !important;
    }

    /* Główny kontener ekranu wysyłania filmu / zdjęcia / dokumentu — stabilne 0,0 -> 100vw x vh */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] {
      position: fixed !important;
      inset: 0 !important;
      left: var(--wak-vsf-left, 0px) !important;
      top: var(--wak-vsf-top, 0px) !important;
      right: auto !important;
      bottom: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: var(--wak-vsf-vh, 100dvh) !important;
      max-height: var(--wak-vsf-vh, 100dvh) !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      transform: none !important;
      translate: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      background-color: #0b141a !important;
      z-index: 9900 !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
      overflow-y: hidden !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] * {
      max-width: 100% !important;
      max-height: var(--wak-vsf-vh, 100dvh) !important;
      box-sizing: border-box !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    /* min-width/min-height: 0 TYLKO na kontenerach blokowych — NIGDY na <textarea>, <input> i polu tekstowym "Aa" ("Napisz coś")! */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] div:not([contenteditable="true"]):not([role="textbox"]) {
      min-width: 0 !important;
      min-height: 0 !important;
    }

    /* Pole tekstowe narzędzia "Aa" na zdjęciu ("Napisz coś") — zawsze klikalne i nie zgniecione */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] textarea,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-mbranch="1"] [contenteditable="true"],
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-mbranch="1"] [role="textbox"] {
      min-width: 90px !important;
      min-height: 36px !important;
      pointer-events: auto !important;
    }

    /* Zbij wewnętrzne kontenery z desktopowym height: 100vh (> vh) do realnej wysokości ekranu */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-tallfix="1"] {
      height: var(--wak-vsf-vh, 100dvh) !important;
      max-height: var(--wak-vsf-vh, 100dvh) !important;
    }

    /* Wyłącznie czysta gałąź podglądu (bez X, Dodaj opis i Wyślij) — bezpieczny limit max-height + overflow:hidden */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-mbranch="1"] {
      max-height: var(--wak-vsf-stage-h, 54vh) !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }

    /* Limit wysokości <video> / <canvas> / dużego podglądu <img> bez zwijania ich do 0x0 przed załadowaniem */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] video,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] canvas {
      max-width: 100% !important;
      max-height: var(--wak-vsf-media-h, 50vh) !important;
      object-fit: contain !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-mbranch="1"] img {
      max-width: 100% !important;
      max-height: var(--wak-vsf-media-h, 50vh) !important;
      object-fit: contain !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] button,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [role="button"],
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [contenteditable="true"],
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [role="textbox"],
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] input,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] textarea {
      pointer-events: auto !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-spacer="1"] {
      display: none !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-pass="1"] {
      pointer-events: none !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-close="1"] {
      position: fixed !important;
      left: 10px !important;
      top: 12px !important;
      right: auto !important;
      bottom: auto !important;
      z-index: 9960 !important;
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      min-height: 40px !important;
      border-radius: 50% !important;
      background: rgba(17, 27, 33, 0.90) !important;
      color: #e9edef !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5) !important;
      pointer-events: auto !important;
    }

    /* Okna dialogowe ("Odrzucić wybrane multimedia?", informacja o "Wyświetl raz" ①) ZAWSZE nad edytorem! */
    html.wak-v62.wak-vsf-on.wak-vsf-open [data-animate-modal-backdrop],
    html.wak-v62.wak-vsf-on.wak-vsf-open [data-animate-modal-popup="true"],
    html.wak-v62.wak-vsf-on.wak-vsf-open [role="dialog"],
    html.wak-v62.wak-vsf-on.wak-vsf-open [role="alertdialog"],
    html.wak-v62.wak-vsf-on.wak-vsf-open [data-wds-dialog-overlay] {
      z-index: 10050 !important;
      pointer-events: auto !important;
    }

    html.wak-v62.wak-vsf-on.wak-vsf-open #wak-bottom-nav,
    html.wak-v62.wak-vsf-on.wak-vsf-open #wak-fabs-wrap,
    html.wak-v62.wak-vsf-on.wak-vsf-open #wak-calls-fab {
      display: none !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-vsf-on");

  const RGB_RE = new RegExp("rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)");
  const FILE_SIZE_RE = new RegExp("\\b\\d+(?:\\.\\d+)?\\s*(?:b|kb|mb|gb)\\s*[-–—]", "i");

  const CB_PROPS = [
    ["transform", "none"],
    ["translate", "none"],
    ["scale", "none"],
    ["rotate", "none"],
    ["perspective", "none"],
    ["filter", "none"],
    ["backdrop-filter", "none"],
    ["-webkit-backdrop-filter", "none"],
    ["contain", "none"],
    ["container-type", "normal"],
    ["content-visibility", "visible"],
    ["will-change", "auto"],
    ["clip-path", "none"],
    ["overflow", "visible"]
  ];

  // Właściwości inline, które media-emoji-fix.js / v6.8 nakładają na wewnętrzny pod-kontener edytora zdjęć
  // (wyrywając go z układu flex i zrzucając pasek Wyślij + miniatury na samą górę y=0!)
  const FOREIGN_FIXED_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color",
    "opacity", "visibility", "pointer-events"
  ];

  let activeEditor = null;
  let innerGuardObserver = null;
  let activeCloseBtn = null;
  let loggedDiagKey = "";
  let canvasResizedEl = null;
  let innerFixedCleanedCount = 0;
  let maxVh = window.innerHeight || 720;
  let lastVh = 0;
  let scanRaf = 0;
  let lastFallbackTapAt = 0;
  let expectingPickerUntil = 0;

  let modalWasOpen = false;
  let modalOpenedAt = 0;

  let suppressPostSendKbdUntil = 0;
  let postSendUnlockTimer = 0;

  function canShowEditorNow() {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-list") || cl.contains("wak-mode-login")) return false;
    return cl.contains("wak-mode-chat") || cl.contains("wak-mode-info") || !!document.getElementById("main");
  }

  function getVh() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 0;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    const h = ih > 0 && vvh > 0 ? Math.min(ih, vvh) : (vvh || ih || 720);
    if (h > maxVh) maxVh = h;
    return Math.max(240, h);
  }

  function isKbdOpen() {
    return maxVh > 450 && getVh() < maxVh - 90;
  }

  function setImp(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 6 && r.height > 6;
  }

  // Nowe okienka WhatsAppa („Odrzucić wybrane multimedia?”) to role="alertdialog" w [data-wds-dialog-overlay]. Nierozpoznane przepuszczały dotyk na zdjęcie pod spodem.
  function getVisibleModalPopup() {
    const modals = document.querySelectorAll('[data-animate-modal-popup="true"], [role="dialog"], [role="alertdialog"]');
    for (const m of modals) {
      if (activeEditor && (m === activeEditor || m.contains(activeEditor))) continue;
      if (isVisible(m)) return m;
    }
    return null;
  }

  function syncModalGuard() {
    const m = getVisibleModalPopup();
    if (m && !modalWasOpen) {
      modalWasOpen = true;
      modalOpenedAt = Date.now();
    } else if (!m && modalWasOpen) {
      modalWasOpen = false;
    }
  }

  function lockComposeBrieflyAfterEditorClose() {
    suppressPostSendKbdUntil = Date.now() + 1150;
    const compose = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
    if (compose) {
      compose.setAttribute("inputmode", "none");
      compose.dataset.wakVsfPostLock = "1";
      try { compose.blur(); } catch (_) {}
    }
    if (document.activeElement && document.activeElement !== document.body) {
      const ae = document.activeElement;
      if (ae.isContentEditable || ae.tagName === "INPUT" || ae.tagName === "TEXTAREA") {
        try { ae.blur(); } catch (_) {}
      }
    }
    if (postSendUnlockTimer) clearTimeout(postSendUnlockTimer);
    postSendUnlockTimer = setTimeout(() => {
      postSendUnlockTimer = 0;
      const c = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
      if (c && c.dataset.wakVsfPostLock === "1") {
        c.removeAttribute("inputmode");
        delete c.dataset.wakVsfPostLock;
      }
    }, 1200);
  }

  function releaseComposePostLock() {
    suppressPostSendKbdUntil = 0;
    if (postSendUnlockTimer) {
      clearTimeout(postSendUnlockTimer);
      postSendUnlockTimer = 0;
    }
    const c = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
    if (c && c.dataset.wakVsfPostLock === "1") {
      c.removeAttribute("inputmode");
      delete c.dataset.wakVsfPostLock;
    }
  }

  function syncVhVars() {
    const vh = getVh();
    if (vh !== lastVh) {
      lastVh = vh;
      document.documentElement.style.setProperty("--wak-vsf-vh", `${vh}px`);
    }
    const kbd = isKbdOpen();
    const stageH = Math.max(130, vh - (kbd ? 165 : 275));
    const mediaH = Math.max(115, stageH - 16);
    document.documentElement.style.setProperty("--wak-vsf-stage-h", `${stageH}px`);
    document.documentElement.style.setProperty("--wak-vsf-media-h", `${mediaH}px`);
  }

  function isInIgnoredZone(el) {
    if (!el || !el.closest) return true;
    if (
      el.closest("header") ||
      el.closest("nav") ||
      el.closest("#side") ||
      el.closest("#pane-side") ||
      el.closest("#main footer") ||
      el.closest(".message-in") ||
      el.closest(".message-out") ||
      el.closest('#main [role="row"], #main [data-id]') || // telefon nie ma klas message-in/out i wysłany film udawał otwarty podgląd
      el.closest('[data-pre-plain-text]') ||
      el.closest('[data-testid="conversation-panel-messages"]') ||
      el.closest("#wak-bottom-nav") ||
      el.closest("#wak-fabs-wrap") ||
      el.closest("#wak-calls-fab") ||
      el.closest("#wak-con-panel") ||
      el.closest("#wak-con-btn") ||
      el.closest('[data-testid*="media-viewer"]')
    ) {
      return true;
    }
    const ep = el.closest('[data-wak-emoji-panel="1"], .wak-emoji-panel');
    if (ep && !ep.hasAttribute("data-wak-vsf-editor")) {
      const hasSearch = Array.from(ep.querySelectorAll("input, textarea")).some(inp => {
        const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
        return ph.includes("emotik") || ph.includes("emoji") || ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy");
      });
      if (hasSearch) return true;
    }
    return false;
  }

  function isRealEmojiPanelEl(el) {
    if (!el || !el.isConnected) return false;
    if (el.hasAttribute("data-wak-vsf-editor")) return false;
    if (el.querySelector && el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="hd"]')) {
      return false;
    }
    const inputs = el.querySelectorAll ? el.querySelectorAll("input, textarea") : [];
    for (const inp of inputs) {
      const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (ph.includes("emotik") || ph.includes("emoji") || ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy")) {
        return true;
      }
    }
    return false;
  }

  function hasGreenBg(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    const m = (cs.backgroundColor || "").match(RGB_RE);
    if (!m) return false;
    const rr = Number(m[1]), gg = Number(m[2]), bb = Number(m[3]);
    return gg >= 120 && gg > rr + 35 && gg > bb + 10;
  }

  function looksLikeGreenSendFab(btn) {
    if (!btn || !btn.isConnected) return false;
    const r = btn.getBoundingClientRect();
    if (r.width < 34 || r.width > 84 || r.height < 34 || r.height > 84) return false;
    if (!btn.querySelector("svg")) return false;
    if (hasGreenBg(btn)) return true;
    return Array.from(btn.querySelectorAll("div, span")).some(ch => {
      const cr = ch.getBoundingClientRect();
      return cr.width >= 34 && cr.height >= 34 && hasGreenBg(ch);
    });
  }

  function collectNodeLabels(el) {
    let out = (el.getAttribute("aria-label") || "") + " " + (el.title || "");
    const inner = el.querySelectorAll("[aria-label], [title], svg title");
    for (const n of inner) {
      if (n.tagName && n.tagName.toLowerCase() === "title") out += " " + (n.textContent || "");
      else out += " " + (n.getAttribute("aria-label") || "") + " " + (n.getAttribute("title") || "");
    }
    return out.trim().toLowerCase();
  }

  const BANNED_BTN_WORDS = [
    "nowy czat", "new chat", "menu", "dokument", "document",
    "naklejk", "sticker", "gif", "połącz", "call",
    "status", "kanał", "channel", "społeczno", "communit",
    "ustawien", "setting", "nowa grupa", "new group", "dodaj", "add"
  ];

  function isEditorSendBtn(btn, allowColorFallback) {
    if (!btn || !btn.isConnected) return false;
    if (isInIgnoredZone(btn)) return false;
    const lbl = collectNodeLabels(btn);
    if (BANNED_BTN_WORDS.some(w => lbl.includes(w))) return false;

    const hasIcon = !!btn.querySelector('[data-icon*="send"]') || (btn.getAttribute("data-icon") || "").toLowerCase().includes("send");
    const hasLbl =
      lbl === "wyślij" || lbl === "send" ||
      lbl.startsWith("wyślij ") || lbl.startsWith("send ") ||
      lbl.includes(" wyślij") || lbl.includes(" send");
    if (hasIcon || hasLbl) return true;
    return !!(allowColorFallback && looksLikeGreenSendFab(btn));
  }

  function findGlobalPreviewSendBtn(allowColorFallback) {
    const direct = document.querySelectorAll(
      '[data-icon*="send"], [aria-label="Wyślij" i], [aria-label="Send" i], [aria-label^="Wyślij " i], [aria-label^="Send " i]'
    );
    for (const node of direct) {
      const btn = node.closest('button, [role="button"]') || node;
      if (getComputedStyle(btn).display === "none") continue;
      if (isEditorSendBtn(btn, false)) {
        const modal = btn.closest('[data-animate-modal-popup="true"]');
        if (modal && !hasEditorMediaOrTools(modal)) continue;
        return btn;
      }
    }

    if (allowColorFallback) {
      const allBtns = document.querySelectorAll('button, [role="button"]');
      for (const btn of allBtns) {
        if (getComputedStyle(btn).display === "none") continue;
        if (isEditorSendBtn(btn, true)) {
          const modal = btn.closest('[data-animate-modal-popup="true"]');
          if (modal && !hasEditorMediaOrTools(modal)) continue;
          return btn;
        }
      }
    }
    return null;
  }

  function isFullscreenReceivedViewer(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return true;
    const hasSend = Array.from(el.querySelectorAll('button, [role="button"], [data-icon*="send"]')).some(b => isEditorSendBtn(b, true));
    const hasCaption = !!el.querySelector('[contenteditable="true"], [role="textbox"]');
    if (hasSend || hasCaption) return false;
    return !!el.querySelector('[data-icon*="download"], [data-icon*="forward"]');
  }

  function hasEditorMediaOrTools(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"], [data-icon*="hd"]')).some(n => !isInIgnoredZone(n))) {
      return true;
    }
    if (el.id === "main" || el.querySelector("#main")) return false; // cała rozmowa to nie podgląd, choć pisze w niej „6 MB”
    const bigImg = Array.from(el.querySelectorAll("img")).some(im => {
      if (isInIgnoredZone(im) || im.closest('button, [role="button"]')) return false;
      const r = im.getBoundingClientRect();
      return r.width >= 96 && r.height >= 96;
    });
    if (bigImg) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("brak dostępnego podglądu") || txt.includes("no preview available") || FILE_SIZE_RE.test(txt);
  }

  function hasCaptionBox(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('[contenteditable="true"], [role="textbox"]')).some(n => !n.closest("#main footer"))) return true;
    const txt = el.id === "main" || el.querySelector("#main") ? "" : (el.textContent || "").toLowerCase();
    return txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption");
  }

  function hasEditorBottom(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('button, [role="button"], [data-icon*="send"]')).some(b => isEditorSendBtn(b, true))) return true;
    return hasCaptionBox(el);
  }

  function findPrimaryMediaElement(editor) {
    if (!editor) return null;
    const videos = Array.from(editor.querySelectorAll("video")).filter(v => getComputedStyle(v).display !== "none");
    if (videos.length > 0) {
      videos.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (rb.width * rb.height) - (ra.width * ra.height);
      });
      return videos[0];
    }
    const canvases = Array.from(editor.querySelectorAll("canvas")).filter(c => getComputedStyle(c).display !== "none");
    if (canvases.length > 0) {
      canvases.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (rb.width * rb.height) - (ra.width * ra.height);
      });
      return canvases[0];
    }
    const bigImgs = Array.from(editor.querySelectorAll("img")).filter(im => {
      if (im.closest('button, [role="button"]') || getComputedStyle(im).display === "none") return false;
      const r = im.getBoundingClientRect();
      return r.width >= 96 && r.height >= 96;
    });
    if (bigImgs.length > 0) {
      bigImgs.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (rb.width * rb.height) - (ra.width * ra.height);
      });
      return bigImgs[0];
    }
    const spans = editor.querySelectorAll("span, div");
    for (const el of spans) {
      if (el.childElementCount > 2) continue;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t === "brak dostępnego podglądu" || t === "no preview available") return el;
    }
    return null;
  }

  function findPrimaryCaptionElement(editor) {
    if (!editor) return null;
    const box = editor.querySelector('[contenteditable="true"], [role="textbox"]');
    if (box) return box;
    const els = editor.querySelectorAll("span, div");
    for (const el of els) {
      if (el.childElementCount > 2) continue;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t === "dodaj opis" || t === "dodaj podpis" || t === "add a caption") return el;
    }
    return null;
  }

  /** Szuka napisu na stronie, omijając całe gałęzie z listą czatów i wiadomościami (to większość strony). */
  function findText(skip, hit) {
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.nodeType === 3 ? NodeFilter.FILTER_ACCEPT : skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP
    });
    for (let n; (n = walk.nextNode());) {
      if (n.data.length < 12 || n.data.length > 200) continue;
      const found = hit(n.data.trim().toLowerCase(), n.parentElement);
      if (found) return found;
    }
    return null;
  }

  function findEditorAnchor() {
    const videos = document.querySelectorAll("video");
    for (const vid of videos) {
      if (isInIgnoredZone(vid) || getComputedStyle(vid).display === "none") continue;
      const parentCheck = vid.parentElement && vid.parentElement.parentElement && vid.parentElement.parentElement.parentElement;
      if (parentCheck && isFullscreenReceivedViewer(parentCheck)) continue;
      return { anchor: vid, kind: "video" };
    }

    const sendBtn = findGlobalPreviewSendBtn(false);
    if (sendBtn) return { anchor: sendBtn, kind: "send" };

    const toolNodes = document.querySelectorAll(
      '[data-icon*="crop"], [data-icon*="undo"], [data-icon*="rotate"], [data-icon*="hd"], button[aria-label*="Przytnij" i], button[aria-label*="Crop" i]'
    );
    for (const node of toolNodes) {
      const btn = node.closest('button, [role="button"]') || node;
      if (isInIgnoredZone(btn) || getComputedStyle(btn).display === "none") continue;
      return { anchor: btn, kind: "tool" };
    }

    return findText(
      n => n.matches('header, nav, #side, #pane-side, .message-in, .message-out, [data-pre-plain-text], [data-testid="conversation-panel-messages"], #wak-con-panel, script, style, svg'),
      (t, el) => (t === "brak dostępnego podglądu" || t === "no preview available") && !isInIgnoredZone(el) && getComputedStyle(el).display !== "none" ? { anchor: el, kind: "doc" } : null
    );
  }

  function isRealSmallCloseBtn(b) {
    if (!isVisible(b)) return false;
    const r = b.getBoundingClientRect();
    if (r.width > 96 || r.height > 96) return false;
    if (r.top < 0 || r.top > 160) return false;
    return true;
  }

  function hasSmallCloseInside(el) {
    if (!el || !el.querySelectorAll) return false;
    const closeSel = '[data-icon="x"], [data-icon="x-alt"], [data-icon*="close"], button[aria-label*="Zamknij" i], [role="button"][aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]';
    return Array.from(el.querySelectorAll(closeSel))
      .map(n => n.closest('button, [role="button"]') || n)
      .some(b => {
        if (!b || getComputedStyle(b).display === "none") return false;
        const r = b.getBoundingClientRect();
        return r.width > 6 && r.width <= 96 && r.height > 6 && r.height <= 96;
      });
  }

  function hasSendBtnInside(el) {
    if (!el || !el.querySelectorAll) return false;
    return Array.from(el.querySelectorAll('button, [role="button"], [data-icon*="send"], [aria-label*="Wyślij" i], [aria-label*="Send" i]'))
      .map(n => n.closest('button, [role="button"]') || n)
      .some(b => getComputedStyle(b).display !== "none" && isEditorSendBtn(b, true));
  }

  function findSendEditorRoot() {
    if (!canShowEditorNow()) return null;

    const found = findEditorAnchor();
    if (!found) return null;

    const globalSend = findGlobalPreviewSendBtn(true);

    let cur = found.anchor;
    let tightestWithSend = null;
    let bestFallback = null;

    for (let depth = 0; depth < 24 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.tagName === "HEADER" || cur.tagName === "NAV" || cur.id === "side" || cur.id === "main" || cur.id === "pane-side") break;
      if (cur.querySelector("#side, #main, #pane-side")) break;
      if (
        cur.querySelector('.message-in, .message-out, [data-testid="conversation-panel-messages"]') ||
        cur.querySelector("#main header, #main footer")
      ) {
        break;
      }
      if (isRealEmojiPanelEl(cur)) break;

      const hasMedia = hasEditorMediaOrTools(cur);
      const hasSend = globalSend ? cur.contains(globalSend) : hasSendBtnInside(cur);

      if (hasMedia && hasSend && cur.tagName !== "SPAN") {
        tightestWithSend = cur;
        let parent = cur.parentElement;
        for (let step = 0; step < 2 && parent && parent !== document.body && parent.id !== "app"; step++, parent = parent.parentElement) {
          if (hasSmallCloseInside(tightestWithSend)) break;
          if (parent.tagName === "HEADER" || parent.tagName === "NAV" || parent.id === "side" || parent.id === "main") break;
          if (parent.querySelector("#side, #main, #pane-side, .message-in, .message-out")) break;
          if (hasSmallCloseInside(parent)) {
            const otherSibs = Array.from(parent.children).filter(ch => ch !== tightestWithSend && !ch.contains(tightestWithSend));
            const noTallSideCol = otherSibs.every(s => s.getBoundingClientRect().height <= 140);
            if (noTallSideCol) tightestWithSend = parent;
            break;
          }
        }
        break;
      }

      if (cur.tagName !== "SPAN" && (hasMedia || hasEditorBottom(cur))) {
        const r = cur.getBoundingClientRect();
        if (r.height >= 200 && r.width >= 90) {
          bestFallback = cur;
        }
      }
      cur = cur.parentElement;
    }

    const chosen = tightestWithSend || bestFallback;
    if (!chosen) return null;
    if (chosen.tagName === "HEADER" || chosen.tagName === "NAV") return null;
    if (isFullscreenReceivedViewer(chosen)) return null;
    const confirmed = hasEditorMediaOrTools(chosen) || hasCaptionBox(chosen) || hasSendBtnInside(chosen);
    return confirmed ? chosen : null;
  }

  function findCloseAndSendButtons(editor) {
    const closeSel = '[data-icon="x"], [data-icon="x-alt"], [data-icon*="close"], button[aria-label*="Zamknij" i], [role="button"][aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]';
    let sendBtn = null;
    let closeBtn = null;
    let externalClose = null;

    if (editor) {
      const sends = Array.from(editor.querySelectorAll('button, [role="button"], [data-icon*="send"], [aria-label*="Wyślij" i], [aria-label*="Send" i]'))
        .map(n => n.closest('button, [role="button"]') || n)
        .filter(b => isEditorSendBtn(b, true) && getComputedStyle(b).display !== "none");
      if (sends.length > 0) sendBtn = sends[sends.length - 1];

      closeBtn = Array.from(editor.querySelectorAll(closeSel))
        .map(n => n.closest('button, [role="button"]') || n)
        .find(isRealSmallCloseBtn) || null;
    }

    if (!closeBtn) {
      const all = document.querySelectorAll(closeSel);
      for (const n of all) {
        const b = n.closest('button, [role="button"]') || n;
        if ((editor && editor.contains(b)) || isInIgnoredZone(b)) continue;
        if (isRealSmallCloseBtn(b)) {
          externalClose = b;
          break;
        }
      }
    }

    return { sendBtn, closeBtn: closeBtn || externalClose, externalClose };
  }

  // KLUCZOWA NAPRAWA TRYBU ZDJĘĆ:
  // media-emoji-fix.js v9 (i v6.8) w trybie zdjęć łapią wewnętrzny pod-kontener (pasek narzędzi + <canvas> + Dodaj opis)
  // i wpisują mu inline `position: fixed !important; top: 0; height: 750px; z-index: 9800`!
  // To wyrywa go z normalnego układu flex, przez co pasek z miniaturami i zielonym Wyślij skacze na samą górę (y=0)!
  // Poniższa funkcja i mikro-strażnik usuwają te obce style SYNCHRONICZNIE przed odmalowaniem klatki!
  function isForeignFixedHijack(el, editor) {
    if (!el || el === editor || !el.isConnected) return false;
    if (el.getAttribute("data-wak-vsf-close") === "1") return false;
    if (el.closest('[data-animate-modal-backdrop], [data-animate-modal-popup="true"], [role="dialog"]')) return false;
    if (el.hasAttribute("data-wak-mef-editor") || el.hasAttribute("data-wak-media-editor")) return true;
    const pos = el.style && el.style.position;
    const z = el.style && el.style.zIndex;
    return pos === "fixed" && (z === "9800" || z === "9700" || z === "9600");
  }

  function stripForeignFixedFromNode(el) {
    let changed = false;
    if (el.hasAttribute("data-wak-mef-editor")) {
      el.removeAttribute("data-wak-mef-editor");
      changed = true;
    }
    if (el.hasAttribute("data-wak-media-editor")) {
      el.removeAttribute("data-wak-media-editor");
      changed = true;
    }
    if (el.style) {
      FOREIGN_FIXED_PROPS.forEach(prop => {
        if (el.style.getPropertyValue(prop)) {
          el.style.removeProperty(prop);
          changed = true;
        }
      });
    }
    if (changed) innerFixedCleanedCount++;
    return changed;
  }

  function cleanInnerForeignFixed(editor) {
    if (!editor || !editor.isConnected) return;
    const tagged = editor.querySelectorAll('[data-wak-mef-editor="1"], [data-wak-media-editor="1"], [style*="position: fixed"], [style*="position:fixed"]');
    tagged.forEach(el => {
      if (isForeignFixedHijack(el, editor)) {
        stripForeignFixedFromNode(el);
      }
    });
    // Zdejmij też ewentualne obce atrybuty pomocnicze MEF z dzieci wewnątrz edytora
    editor.querySelectorAll('[data-wak-mef-edhide="1"], [data-wak-mef-spacer="1"], [data-wak-mef-edcol="1"], [data-wak-mef-anc="1"]').forEach(el => {
      el.removeAttribute("data-wak-mef-edhide");
      el.removeAttribute("data-wak-mef-spacer");
      el.removeAttribute("data-wak-mef-edcol");
      el.removeAttribute("data-wak-mef-anc");
    });
  }

  function attachInnerGuardObserver(editor) {
    if (innerGuardObserver) {
      innerGuardObserver.disconnect();
      innerGuardObserver = null;
    }
    if (!editor) return;
    let busy = false;
    innerGuardObserver = new MutationObserver(mutations => {
      if (busy || activeEditor !== editor || !editor.isConnected) return;
      busy = true;
      try {
        for (const m of mutations) {
          const t = m.target;
          if (t && t.nodeType === 1 && t !== editor && isForeignFixedHijack(t, editor)) {
            stripForeignFixedFromNode(t);
          }
        }
      } finally {
        busy = false;
      }
    });
    innerGuardObserver.observe(editor, {
      attributes: true,
      subtree: true,
      attributeFilter: ["style", "data-wak-mef-editor", "data-wak-media-editor"]
    });
  }

  function breakAllContainingBlocksAndLeftColumns(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    editor.classList.remove("wak-pane-hide", "wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit", "wak-emoji-panel");
    editor.setAttribute("data-wak-vsf-editor", "1");
    editor.setAttribute("data-wak-media-editor", "1");
    editor.setAttribute("data-wak-mef-notemoji", "1");
    editor.setAttribute("data-wak-emoji-closing", "1");
    editor.removeAttribute("data-wak-emoji-panel");

    if (editor.style.opacity === "0") setImp(editor, "opacity", "1");
    if (editor.style.visibility === "hidden") setImp(editor, "visibility", "visible");
    if (editor.style.pointerEvents === "none") setImp(editor, "pointer-events", "auto");
    if (editor.style.top === "auto") editor.style.removeProperty("top");
    if (editor.style.bottom === "0px") editor.style.removeProperty("bottom");

    editor.querySelectorAll('[data-wak-emoji-panel="1"], [data-wak-emoji-body="1"], [data-wak-emoji-shell="1"]').forEach(el => {
      el.removeAttribute("data-wak-emoji-panel");
      el.removeAttribute("data-wak-emoji-body");
      el.removeAttribute("data-wak-emoji-shell");
      el.classList.remove("wak-emoji-panel");
    });

    cleanInnerForeignFixed(editor);

    let p = editor.parentElement;
    let child = editor;
    while (p && p !== document.documentElement) {
      p.classList.remove("wak-pane-hide");
      if (p.getAttribute("data-wak-vsf-anc") !== "1") p.setAttribute("data-wak-vsf-anc", "1");
      if (p !== document.body && p.id !== "app") {
        if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
        if (p.getAttribute("data-wak-emoji-closing") !== "1") p.setAttribute("data-wak-emoji-closing", "1");
        if (p.classList.contains("wak-workspace") && child !== editor && !child.querySelector("#side, #main")) {
          if (child.getAttribute("data-wak-media-editor") !== "1") child.setAttribute("data-wak-media-editor", "1");
        }
      }

      const cr = child.getBoundingClientRect();
      if (cr.left >= 24) {
        if (child !== editor && child.getAttribute("data-wak-vsf-col") !== "1") {
          child.setAttribute("data-wak-vsf-col", "1");
        }
        Array.from(p.children).forEach(sib => {
          if (sib === child || sib.contains(child)) return;
          if (sib.id === "wak-con-btn" || sib.id === "wak-con-panel" || sib.id === "wa-tux-hub-btn") return;
          const sr = sib.getBoundingClientRect();
          if (sr.width >= 20 && sr.height >= vh * 0.3 && sr.right <= cr.left + 20) {
            const hasExtX = !!sib.querySelector('[data-icon="x"], [data-icon="x-alt"]');
            if (!hasExtX && sib.getAttribute("data-wak-vsf-hide") !== "1") {
              sib.setAttribute("data-wak-vsf-hide", "1");
            }
          }
        });
      }

      const cs = getComputedStyle(p);
      if (cs.transform && cs.transform !== "none") setImp(p, "transform", "none");
      if (cs.translate && cs.translate !== "none") setImp(p, "translate", "none");
      if (cs.contain && cs.contain !== "none") setImp(p, "contain", "none");
      if (cs.containerType && cs.containerType !== "normal") setImp(p, "container-type", "normal");
      if (cs.contentVisibility && cs.contentVisibility !== "visible") setImp(p, "content-visibility", "visible");
      if (cs.filter && cs.filter !== "none") setImp(p, "filter", "none");
      if (cs.backdropFilter && cs.backdropFilter !== "none") setImp(p, "backdrop-filter", "none");
      if (cs.willChange && cs.willChange !== "auto") setImp(p, "will-change", "auto");

      child = p;
      p = p.parentElement;
    }

    editor.style.setProperty("--wak-vsf-left", "0px");
    editor.style.setProperty("--wak-vsf-top", "0px");

    const rAfter = editor.getBoundingClientRect();
    if (Math.abs(rAfter.left) > 0.5) {
      editor.style.setProperty("--wak-vsf-left", `${Math.round(-rAfter.left)}px`);
    }
    if (Math.abs(rAfter.top) > 0.5) {
      editor.style.setProperty("--wak-vsf-top", `${Math.round(-rAfter.top)}px`);
    }
  }

  function fitMediaSafelyInViewport(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    const mediaEl = findPrimaryMediaElement(editor);
    const captionEl = findPrimaryCaptionElement(editor);
    const { sendBtn, closeBtn } = findCloseAndSendButtons(editor);

    editor.querySelectorAll("div").forEach(d => {
      const dr = d.getBoundingClientRect();
      if (dr.width > vw + 4) {
        setImp(d, "width", "100%");
        setImp(d, "max-width", "100%");
        setImp(d, "min-width", "0px");
      }
      if (dr.height > vh + 4) {
        if (d.getAttribute("data-wak-vsf-tallfix") !== "1") d.setAttribute("data-wak-vsf-tallfix", "1");
      }
    });

    editor.querySelectorAll('[data-wak-vsf-mbranch="1"]').forEach(el => el.removeAttribute("data-wak-vsf-mbranch"));
    let topBranchEl = null;
    if (mediaEl && editor.contains(mediaEl)) {
      let cur = mediaEl.parentElement;
      for (let i = 0; i < 10 && cur && cur !== editor && editor.contains(cur); i++, cur = cur.parentElement) {
        const hasChrome =
          (sendBtn && (cur === sendBtn || cur.contains(sendBtn))) ||
          (captionEl && (cur === captionEl || cur.contains(captionEl))) ||
          (closeBtn && (cur === closeBtn || cur.contains(closeBtn)));
        if (hasChrome) break;
        cur.setAttribute("data-wak-vsf-mbranch", "1");
        topBranchEl = cur;
      }
    }

    const isPhotoEditor =
      !!editor.querySelector('canvas, [data-icon*="crop"], [data-icon*="pencil"], [data-icon*="draw"]') &&
      !editor.querySelector("video");

    const kbd = isKbdOpen();
    let reservePx = kbd ? 165 : (isPhotoEditor ? 310 : 270);
    let stageH = Math.max(130, vh - reservePx);
    let mediaH = Math.max(115, stageH - 16);
    editor.style.setProperty("--wak-vsf-stage-h", `${stageH}px`);
    editor.style.setProperty("--wak-vsf-media-h", `${mediaH}px`);

    if (sendBtn && isVisible(sendBtn)) {
      for (let step = 0; step < 5; step++) {
        const sr = sendBtn.getBoundingClientRect();
        if (sr.bottom <= vh - 10) break;
        const overflow = Math.ceil(sr.bottom - (vh - 12));
        const actualStage = topBranchEl ? Math.round(topBranchEl.getBoundingClientRect().height) : stageH;
        const actualMedia = mediaEl ? Math.round(mediaEl.getBoundingClientRect().height) : mediaH;
        const baseStage = actualStage > 120 ? Math.min(stageH, actualStage) : stageH;
        const baseMedia = actualMedia > 100 ? Math.min(mediaH, actualMedia) : mediaH;
        stageH = Math.max(110, baseStage - overflow - 4);
        mediaH = Math.max(95, Math.min(stageH - 10, baseMedia - overflow - 4));
        editor.style.setProperty("--wak-vsf-stage-h", `${stageH}px`);
        editor.style.setProperty("--wak-vsf-media-h", `${mediaH}px`);
      }
    }
  }

  function unblockHitTarget(btn) {
    if (!btn || !isVisible(btn)) return;
    if (getVisibleModalPopup()) return;
    const r = btn.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2);
    const cy = Math.round(r.top + r.height / 2);
    if (cx <= 0 || cy <= 0 || cx >= window.innerWidth || cy >= window.innerHeight) return;
    const stack = document.elementsFromPoint(cx, cy);
    const idx = stack.findIndex(el => el === btn || btn.contains(el));
    if (idx > 0) {
      for (let i = 0; i < idx; i++) {
        const b = stack[i];
        if (!b || b === document.body || b === document.documentElement || b.contains(btn)) continue;
        if (b.closest("#wak-con-btn, #wak-con-panel, #wa-tux-hub-btn")) continue;
        if (b.closest('[data-animate-modal-backdrop], [data-animate-modal-popup="true"], [role="dialog"], [role="alertdialog"], [data-wds-dialog-overlay]')) continue;
        if (b.getAttribute("data-wak-vsf-pass") !== "1") b.setAttribute("data-wak-vsf-pass", "1");
      }
    }
  }

  function clearEditor(isFullClose) {
    const wasOpen = !!activeEditor;
    if (innerGuardObserver) {
      innerGuardObserver.disconnect();
      innerGuardObserver = null;
    }
    if (activeEditor) {
      activeEditor.removeAttribute("data-wak-vsf-editor");
      activeEditor.removeAttribute("data-wak-media-editor");
      activeEditor.removeAttribute("data-wak-mef-notemoji");
      activeEditor.removeAttribute("data-wak-emoji-closing");
      ["--wak-vsf-left", "--wak-vsf-top", "--wak-vsf-stage-h", "--wak-vsf-media-h"].forEach(v => activeEditor.style.removeProperty(v));
      activeEditor = null;
      loggedDiagKey = "";
      canvasResizedEl = null;
    }
    if (activeCloseBtn) {
      activeCloseBtn.removeAttribute("data-wak-vsf-close");
      activeCloseBtn = null;
    }
    document.querySelectorAll('[data-wak-vsf-anc="1"]').forEach(el => {
      el.removeAttribute("data-wak-vsf-anc");
      el.removeAttribute("data-wak-mef-notemoji");
      el.removeAttribute("data-wak-emoji-closing");
      el.removeAttribute("data-wak-media-editor");
      CB_PROPS.forEach(([prop]) => el.style.removeProperty(prop));
    });
    [
      "data-wak-vsf-col", "data-wak-vsf-hide", "data-wak-vsf-mbranch",
      "data-wak-vsf-tallfix", "data-wak-vsf-spacer", "data-wak-vsf-pass"
    ].forEach(a => {
      document.querySelectorAll(`[${a}]`).forEach(el => el.removeAttribute(a));
    });
    document.documentElement.classList.remove("wak-vsf-open");

    if (wasOpen && isFullClose) {
      lockComposeBrieflyAfterEditorClose();
    }
  }

  function unhideHiddenVideoDrafts() {
    if (!canShowEditorNow()) return;
    document.querySelectorAll(".wak-pane-hide").forEach(el => {
      if (el.tagName === "HEADER" || el.id === "side" || el.querySelector("#side, #pane-side")) return;
      if (el.querySelector("video") || hasEditorMediaOrTools(el) || (Date.now() < expectingPickerUntil && el.querySelector('[role="progressbar"]'))) {
        el.classList.remove("wak-pane-hide");
        el.setAttribute("data-wak-media-editor", "1");
      }
    });
  }

  let lastSyncAt = 0, laterSync = 0, domChanged = true;
  const busyNow = () => !!activeEditor || Date.now() < expectingPickerUntil || modalWasOpen;
  /** Zmiany na stronie: pierwsza od razu, następne zbiorczo; film lub płótno zawsze natychmiast. */
  function syncAfterChange(mutations) {
    domChanged = true;
    const rest = 150 - (performance.now() - lastSyncAt);
    const media = () => mutations.some(m => Array.from(m.addedNodes).some(n => n.nodeType === 1 && (n.matches("video, canvas") || n.querySelector("video, canvas"))));
    if (rest <= 0 || busyNow() || media()) scheduleSync();
    else laterSync ||= setTimeout(() => { laterSync = 0; scheduleSync(); }, rest);
  }

  function syncVideoEditor() {
    lastSyncAt = performance.now();
    domChanged = false;
    neutralizeConflictingCss();
    syncVhVars();
    syncModalGuard();

    if (!canShowEditorNow()) {
      if (activeEditor || document.documentElement.classList.contains("wak-vsf-open")) {
        clearEditor(true);
      }
      return;
    }

    unhideHiddenVideoDrafts();

    const anchorExists = !!(activeEditor && activeEditor.isConnected) || !!findEditorAnchor();
    const globalSend = anchorExists ? findGlobalPreviewSendBtn(true) : null;
    let editor = null;

    if (
      activeEditor &&
      activeEditor.isConnected &&
      getComputedStyle(activeEditor).display !== "none" &&
      !isRealEmojiPanelEl(activeEditor) &&
      hasEditorMediaOrTools(activeEditor) &&
      (globalSend ? activeEditor.contains(globalSend) : hasSendBtnInside(activeEditor))
    ) {
      editor = activeEditor;
    } else {
      editor = findSendEditorRoot();
      if (
        !editor &&
        activeEditor &&
        activeEditor.isConnected &&
        getComputedStyle(activeEditor).display !== "none" &&
        (hasEditorMediaOrTools(activeEditor) || hasCaptionBox(activeEditor))
      ) {
        editor = activeEditor;
      }
    }

    if (!editor || isRealEmojiPanelEl(editor)) {
      if (activeEditor || document.documentElement.classList.contains("wak-vsf-open")) {
        clearEditor(true);
      }
      return;
    }

    const isNewEditor = activeEditor !== editor;
    if (isNewEditor) {
      if (activeEditor) clearEditor(false);
      activeEditor = editor;
      innerFixedCleanedCount = 0;
      attachInnerGuardObserver(editor);
    }

    document.documentElement.classList.add("wak-vsf-open");
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();

    breakAllContainingBlocksAndLeftColumns(editor, vw, vh);
    fitMediaSafelyInViewport(editor, vw, vh);

    const { sendBtn, closeBtn, externalClose } = findCloseAndSendButtons(editor);
    if (externalClose) {
      if (activeCloseBtn && activeCloseBtn !== externalClose) activeCloseBtn.removeAttribute("data-wak-vsf-close");
      activeCloseBtn = externalClose;
      externalClose.setAttribute("data-wak-vsf-close", "1");
    } else if (activeCloseBtn && !activeCloseBtn.isConnected) {
      activeCloseBtn = null;
    }

    if (closeBtn) unblockHitTarget(closeBtn);
    if (sendBtn) unblockHitTarget(sendBtn);

    const cvs = editor.querySelector("canvas");
    if (cvs && cvs !== canvasResizedEl) {
      canvasResizedEl = cvs;
      if (cvs.getBoundingClientRect().width < vw * 0.45) {
        setTimeout(() => {
          if (activeEditor === editor && editor.isConnected) {
            try { window.dispatchEvent(new Event("resize")); } catch (_) {}
          }
        }, 120);
      }
    }

    const mediaEl = findPrimaryMediaElement(editor);
    const diagKey = mediaEl ? mediaEl.tagName : "NONE";
    if (loggedDiagKey !== diagKey) {
      loggedDiagKey = diagKey;
      setTimeout(() => {
        if (activeEditor === editor) window.__wakVideoDiag();
      }, 450);
    }
  }

  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncVideoEditor();
      } catch (e) {
        console.error("[WAk Video Fix v10]", e);
      }
    });
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__vsfV10Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditor && isVisible(activeEditor)) {
        const openModal = getVisibleModalPopup();
        if (openModal) {
          if (openModal.matches('[role="alertdialog"]') && window.__wakEscape) { // samo pytanie; zdjęcia zostają
            window.__wakEscape(openModal);
            return true;
          }
          return typeof prev === "function" ? prev() : false;
        }
        const { closeBtn } = findCloseAndSendButtons(activeEditor);
        if (closeBtn) {
          try { closeBtn.click(); } catch (_) {}
        } else {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        }
        setTimeout(scheduleSync, 140);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__vsfV10Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  function hitRect(x, y, r, pad) {
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }

  function handleTapFallback(x, y, target, ev) {
    if (!activeEditor || !isVisible(activeEditor)) return false;
    if (getVisibleModalPopup()) return false;
    if (target && target.closest && target.closest('button, [role="button"], input, textarea, [contenteditable="true"], [role="textbox"]')) {
      return false;
    }
    const now = Date.now();
    if (now - lastFallbackTapAt < 400) return false;
    const { sendBtn, closeBtn } = findCloseAndSendButtons(activeEditor);

    if (closeBtn && hitRect(x, y, closeBtn.getBoundingClientRect(), 10)) {
      unblockHitTarget(closeBtn);
      lastFallbackTapAt = now;
      if (ev && ev.cancelable) ev.preventDefault();
      try { closeBtn.click(); } catch (_) {}
      setTimeout(scheduleSync, 140);
      return true;
    }
    if (sendBtn && hitRect(x, y, sendBtn.getBoundingClientRect(), 10)) {
      unblockHitTarget(sendBtn);
      lastFallbackTapAt = now;
      if (ev && ev.cancelable) ev.preventDefault();
      lockComposeBrieflyAfterEditorClose();
      try { sendBtn.click(); } catch (_) {}
      setTimeout(scheduleSync, 160);
      return true;
    }
    return false;
  }

  let needRefocusCompose = false, refocusedAt = 0;

  let tx = 0;
  let ty = 0;
  window.addEventListener("touchstart", e => {
    needRefocusCompose = false;
    if (e.touches && e.touches.length === 1) {
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
    }
    const t = e.target;
    if (!t || !t.closest) return;

    if (t.closest('[data-wak-attach-menu="1"]')) {
      expectingPickerUntil = Date.now() + 30000;
      return;
    }

    if (activeEditor && activeEditor.contains(t)) {
      const btn = t.closest('button, [role="button"]');
      if (btn && isEditorSendBtn(btn, true)) {
        suppressPostSendKbdUntil = Date.now() + 1400;
        return;
      }
      const txtEl = t.closest('textarea, input, [contenteditable="true"], [role="textbox"]');
      if (txtEl) {
        txtEl.removeAttribute("inputmode");
        if (txtEl.tagName === "TEXTAREA" || txtEl.tagName === "INPUT") txtEl.readOnly = false;
      }
      return;
    }

    const inFooter = t.closest("#main footer");
    if (inFooter && !activeEditor && !t.closest('button, [role="button"]')) {
      releaseComposePostLock();
      const compose = inFooter.querySelector('div[contenteditable="true"], [role="textbox"]');
      if (compose) {
        const hadNone = compose.getAttribute("inputmode") === "none";
        if (hadNone) compose.removeAttribute("inputmode");
        delete compose.dataset.wakEmojiLock;
        // Klawiatura wyjeżdża dopiero po chwili. Zabranie kursora przy następnym stuknięciu chowało ją, zanim się pokazała.
        if (!isKbdOpen() && (document.activeElement === compose || hadNone) && Date.now() - refocusedAt > 1500) {
          needRefocusCompose = true;
          refocusedAt = Date.now();
          try { compose.blur(); } catch (_) {}
        }
      }
    }
  }, { capture: true, passive: true });

  window.addEventListener("touchend", e => {
    if (needRefocusCompose) {
      needRefocusCompose = false;
      const compose = document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
      if (compose) {
        compose.removeAttribute("inputmode");
        delete compose.dataset.wakEmojiLock;
        try { compose.focus(); } catch (_) {}
      }
      return;
    }

    if (!activeEditor || !isVisible(activeEditor)) return;
    if (!e.changedTouches || e.changedTouches.length !== 1) return;
    const ct = e.changedTouches[0];
    if (Math.hypot(ct.clientX - tx, ct.clientY - ty) > 14) return;
    handleTapFallback(ct.clientX, ct.clientY, e.target, e);
  }, { capture: true, passive: false });

  window.addEventListener("click", e => {
    const modal = getVisibleModalPopup();
    if (modal && Date.now() - modalOpenedAt < 450) {
      const t = e.target;
      if (t && !modal.contains(t)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  }, true);

  document.addEventListener("focusin", e => {
    if (Date.now() < suppressPostSendKbdUntil && !activeEditor) {
      const t = e.target;
      if (t && t.closest && t.closest("#main footer")) {
        t.setAttribute("inputmode", "none");
        t.dataset.wakVsfPostLock = "1"; // bez tego blokada klawiatury zostawała na polu na stałe
        // Kursora nie zabieramy: WhatsApp od razu stawia go z powrotem i strona stawała. Sama blokada wystarcza, klawiatura nie wychodzi.
        clearTimeout(postSendUnlockTimer);
        postSendUnlockTimer = setTimeout(releaseComposePostLock, Math.max(100, suppressPostSendKbdUntil - Date.now() + 50));
      }
    }
  }, true);

  window.addEventListener("resize", scheduleSync, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, { passive: true });
  }
  window.addEventListener("focus", e => {
    if (e.target !== window && e.target !== document) return; // tylko powrót do okna, nie każde pole
    if (Date.now() < expectingPickerUntil) {
      [50, 150, 350, 700, 1200, 1800].forEach(ms => setTimeout(syncVideoEditor, ms));
    }
  }, true);

  window.__wakVideoDiag = () => {
    const rStr = el => {
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return `${el.tagName}${el.id ? "#" + el.id : ""} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`;
    };
    const vid = activeEditor ? findPrimaryMediaElement(activeEditor) : document.querySelector("video");
    const btns = activeEditor ? findCloseAndSendButtons(activeEditor) : { sendBtn: null, closeBtn: null };
    const globalSend = findGlobalPreviewSendBtn(true);
    const info = {
      ver: "VSF-v10",
      mode: document.documentElement.className.match(/wak-mode-\w+/)?.[0] || "?",
      vp: `${window.innerWidth}x${getVh()}`,
      editor: rStr(activeEditor),
      media: rStr(vid),
      sendBtn: rStr(btns.sendBtn),
      globalSend: rStr(globalSend),
      closeBtn: rStr(btns.closeBtn),
      mbranch: activeEditor ? activeEditor.querySelectorAll('[data-wak-vsf-mbranch="1"]').length : 0,
      cleanedInnerFixed: innerFixedCleanedCount
    };
    console.log("[WAk Video Diag]", info);
    return info;
  };

  const observer = new MutationObserver(mutations => {
    syncModalGuard();
    syncAfterChange(mutations);
  });

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    neutralizeConflictingCss();
    syncVhVars();
    hookBack();
    observer.observe(document.body, { childList: true, subtree: true });
    for (const n of ["touchend", "click", "focusin"]) window.addEventListener(n, () => { domChanged = true; }, { capture: true, passive: true });
    setInterval(() => { if (document.hidden) return; if (domChanged || performance.now() - lastSyncAt > 2100 || busyNow()) syncVideoEditor(); }, 350);
    syncVideoEditor();
    console.log("[WAk Video Send Fix v10] Aktywny!");
  }

  start();
})();

/* Film przed wysłaniem pokazuje swoją pierwszą klatkę, a nie wielką szarą ikonę WebView.
 * Pasek przycisków nad powiększonym zdjęciem mieści się na wąskim ekranie. */
(() => {
  if (window.__wakFirstFrame) return;
  window.__wakFirstFrame = true;
  const EMPTY = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  function firstFrame(video) {
    if (video.dataset.wakFrame || video.poster || video.closest('[id^="wak-"], wak-live')) return;
    video.dataset.wakFrame = "1";
    video.poster = EMPTY;
    const seek = () => { if (video.paused && !video.currentTime && video.duration > 0) try { video.currentTime = Math.min(0.1, video.duration / 2); } catch (_) {} };
    if (video.readyState >= 1) seek(); else video.addEventListener("loadedmetadata", seek, { once: true });
  }
  const css = document.createElement("style");
  css.textContent = `html.wak-v62 [data-wak-fitbar]{gap:0 !important;padding-left:4px !important;padding-right:4px !important;max-width:100vw !important;box-sizing:border-box !important}
    html.wak-v62 [data-wak-fitbar] [data-wak-fitbtn]{width:var(--wak-fit) !important;min-width:0 !important;max-width:var(--wak-fit) !important;padding-left:0 !important;padding-right:0 !important;margin:0 !important;flex:0 0 auto !important;box-sizing:border-box !important}
    html.wak-v62 [data-wak-fitbar] [data-wak-fitgap]{margin:0 !important;padding-left:0 !important;padding-right:0 !important;gap:0 !important;min-width:0 !important}`;
  (document.head || document.documentElement).append(css);
  function fitBar() {
    if (innerWidth > 700) return;
    for (const icon of document.querySelectorAll('[data-icon*="download"]')) {
      const at = icon.getBoundingClientRect();
      if (!at.width || at.top > 80 || at.bottom < 0 || icon.closest("#main, #side, [data-wak-fitbar]")) continue;
      let bar = icon.parentElement, list = [];
      while (bar && bar !== document.body) {
        list = Array.from(bar.querySelectorAll('button, [role="button"]')).filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.width < 90 && r.top < 80; });
        if (list.length >= 5) break;
        bar = bar.parentElement;
      }
      if (!bar || bar === document.body || list.length < 5) continue;
      list = list.filter(b => !list.some(o => o !== b && o.contains(b)));
      const r = list.map(b => b.getBoundingClientRect());
      if (Math.min(...r.map(b => b.left)) >= 0 && Math.max(...r.map(b => b.right)) <= innerWidth) continue;
      bar.style.setProperty("--wak-fit", Math.min(48, Math.floor((innerWidth - 8) / list.length)) + "px");
      bar.setAttribute("data-wak-fitbar", "");
      for (const b of list) { b.setAttribute("data-wak-fitbtn", ""); for (let q = b.parentElement; q && q !== bar; q = q.parentElement) q.setAttribute("data-wak-fitgap", ""); }
    }
  }
  let frame = 0, late = 0;
  new MutationObserver(records => {
    let any = false;
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) {
      any = true;
      if (n.tagName === "VIDEO") firstFrame(n); else n.querySelectorAll?.("video").forEach(firstFrame);
    }
    if (!any || frame) return;
    frame = setTimeout(() => { frame = 0; fitBar(); clearTimeout(late); late = setTimeout(fitBar, 500); }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
