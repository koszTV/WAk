(() => {
  if (window.__wakMediaEmojiFixV9) return;
  window.__wakMediaEmojiFixV9 = true;
  window.__wakMediaEmojiFixV8 = true;
  window.__wakMediaEmojiFixV7 = true;
  window.__wakMediaEmojiFixV6 = true;
  window.__wakMediaEmojiFixV5 = true;
  window.__wakMediaEmojiFixV4 = true;
  window.__wakMediaEmojiFixV3 = true;
  window.__wakMediaEmojiFixV2 = true;
  window.__wakMediaEmojiFixV1 = true;

  const STYLE_ID = "wak-media-emoji-fix-v9-style";
  [
    "wak-media-emoji-fix-v1-style",
    "wak-media-emoji-fix-v2-style",
    "wak-media-emoji-fix-v3-style",
    "wak-media-emoji-fix-v4-style",
    "wak-media-emoji-fix-v5-style",
    "wak-media-emoji-fix-v6-style",
    "wak-media-emoji-fix-v7-style",
    "wak-media-emoji-fix-v8-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  // Wyczyść stare znaczniki po v1–v8
  document.documentElement.classList.remove("wak-mef-editor-open", "wak-mef-viewer-open", "wak-mef-searching");
  [
    "data-wak-mef-editor", "data-wak-mef-portal", "data-wak-mef-anc",
    "data-wak-mef-edcol", "data-wak-mef-edhide", "data-wak-mef-close",
    "data-wak-mef-spacer", "data-wak-mef-passthrough",
    "data-wak-mef-edflex", "data-wak-mef-edtop", "data-wak-mef-edstage", "data-wak-mef-edbot",
    "data-wak-mef-erow", "data-wak-mef-etile", "data-wak-mef-ewide",
    "data-wak-mef-noscroll", "data-wak-mef-prepin", "data-wak-mef-notemoji",
    "data-wak-mef-suggest"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });
  const oldBridge = document.getElementById("wak-mef-kbd-bridge");
  if (oldBridge) oldBridge.remove();

  // =========================================================================
  // 0. BEZPIECZNE OCZYSZCZENIE KONFLIKTOWYCH REGUŁ Z v6.8 W PAMIĘCI
  //    (plik mobile-view-v68.js na GitHubie zostaje w 100% nietknięty!)
  // =========================================================================
  function neutralizeConflictingV68Css() {
    const v68Style = document.getElementById("wak-mobile-view-v62-style");
    if (!v68Style || v68Style.dataset.wakMefPatched === "9") return;
    let css = v68Style.textContent || "";

    // 1. Usuń stare reguły gridrow oraz media-editor z v6.8
    css = css.replace(
      /[^{}]*(?:data-wak-emoji-gridrow|data-wak-media-editor|data-wak-media-portal|wak-media-editor-open)[^{}]*\{[^{}]*\}/gs,
      ""
    );

    // 2. Wyłącz ukrywanie [data-wak-emoji-closing="1"] dla elementów chronionych [data-wak-mef-notemoji="1"]
    //    (czyli listy wiadomości i edytora zdjęć/filmów/dokumentów -> v6.8 NIGDY ich nie przejmie jako panel emotek!)
    css = css.replace(
      /\[data-wak-emoji-closing="1"\](?!:not\(\[data-wak-mef-notemoji="1"\]\))/g,
      '[data-wak-emoji-closing="1"]:not([data-wak-mef-notemoji="1"])'
    );

    // 3. Wyłącz reguły [data-wak-emoji-panel="1"] dla elementów chronionych [data-wak-mef-notemoji="1"]
    css = css.replace(
      /\[data-wak-emoji-panel="1"\](?!:not\(\[data-wak-mef-notemoji="1"\]\))/g,
      '[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"])'
    );

    v68Style.textContent = css;
    v68Style.dataset.wakMefPatched = "9";
  }

  // =========================================================================
  // 0.5. CHIRURGICZNA BLOKADA NIECHCIANEGO AUTO-FOKUSA
  //      - Na <input> przy otwieraniu emotek
  //      - Na polu pisania / "Dodaj opis" przy wejściu w czat lub powrocie z wyboru zdjęcia/filmu
  //      - Na przyciskach zakładek podczas przełączania na Naklejki przy otwartej klawiaturze
  //      (zdejmuje się natychmiast w touchstart, gdy sam tapniesz pole!)
  // =========================================================================
  if (!window.__wakMefOrigFocus) {
    window.__wakMefOrigFocus = HTMLElement.prototype.focus;
  }
  const origFocus = window.__wakMefOrigFocus;
  let blockSearchAutoFocusUntil = 0;
  let blockComposeAutoFocusUntil = 0;
  let blockEditorCaptionFocusUntil = 0;
  let keepKbdBridgeFocusUntil = 0;
  let allowedFocusEl = null;

  HTMLElement.prototype.focus = function () {
    try {
      const now = Date.now();
      if (
        this &&
        this.nodeType === 1 &&
        this !== allowedFocusEl &&
        this.id !== "wak-mef-kbd-bridge" &&
        !(this.closest && (this.closest("#side") || this.closest("#wak-con-panel")))
      ) {
        if (now < keepKbdBridgeFocusUntil && (this.tagName === "BUTTON" || this.getAttribute("role") === "button" || this.getAttribute("role") === "tab" || this.tagName === "DIV")) {
          return;
        }
        if (now < blockSearchAutoFocusUntil && (this.tagName === "INPUT" || this.tagName === "TEXTAREA")) {
          return;
        }
        if (
          now < blockComposeAutoFocusUntil &&
          this.matches &&
          this.matches('#main footer div[contenteditable="true"], #main footer [role="textbox"]')
        ) {
          return;
        }
        if (
          now < blockEditorCaptionFocusUntil &&
          (this.isContentEditable || this.getAttribute("role") === "textbox" || this.tagName === "INPUT" || this.tagName === "TEXTAREA") &&
          (!this.closest || !this.closest('[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"])'))
        ) {
          return;
        }
      }
    } catch (_) {}
    return origFocus.apply(this, arguments);
  };

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* =====================================================================
       0. STABILNOŚĆ CZATU: WIADOMOŚCI NIGDY NIE ZGNIATAJĄ SIĘ POD FOOTEREM
       ===================================================================== */
    html.wak-v62.wak-mef-on.wak-mode-chat #main [role="row"] {
      flex-shrink: 0 !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat #main > footer {
      flex-shrink: 0 !important;
      z-index: 25 !important;
    }

    /* =====================================================================
       1. EKRAN PODGLĄDU I WYSYŁANIA ZDJĘĆ / FILMÓW / DOKUMENTÓW (PEŁNE 100vw x 100vh)
          Zachowuje natywny wewnętrzny układ WA Web i chroni przed przejęciem przez v6.8!
       ===================================================================== */
    html.wak-v62.wak-mef-on [data-wak-mef-anc="1"] {
      transform: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      perspective: none !important;
      contain: none !important;
      will-change: auto !important;
      clip-path: none !important;
      overflow: visible !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-edcol="1"] {
      flex: 1 1 100% !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      left: 0 !important;
      margin-left: 0 !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-edhide="1"] {
      display: none !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] {
      position: fixed !important;
      inset: 0 !important;
      left: 0 !important;
      top: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: var(--wak-mef-vh, 100dvh) !important;
      max-height: var(--wak-mef-vh, 100dvh) !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 0 8px 0 !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      background-color: #0b141a !important;
      z-index: 9800 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] * {
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] video,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] img,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] canvas {
      max-width: 100% !important;
      max-height: var(--wak-mef-media-maxh, 62vh) !important;
      object-fit: contain !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] button,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [role="button"],
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [contenteditable="true"],
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [role="textbox"],
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] input,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] textarea {
      pointer-events: auto !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-spacer="1"] {
      display: none !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-passthrough="1"] {
      pointer-events: none !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-close="1"] {
      position: fixed !important;
      left: 10px !important;
      top: 12px !important;
      right: auto !important;
      bottom: auto !important;
      z-index: 9950 !important;
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      min-height: 40px !important;
      border-radius: 50% !important;
      background: rgba(17, 27, 33, 0.88) !important;
      color: #e9edef !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45) !important;
      pointer-events: auto !important;
    }

    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-bottom-nav,
    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-fabs-wrap,
    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-calls-fab,
    html.wak-v62.wak-mef-on.wak-mef-viewer-open #wak-bottom-nav,
    html.wak-v62.wak-mef-on.wak-mef-viewer-open #wak-fabs-wrap,
    html.wak-v62.wak-mef-on.wak-mef-viewer-open #wak-calls-fab {
      display: none !important;
    }

    /* =====================================================================
       2. PODPOWIEDZI NAKLEJEK ("Pokaż więcej wyników") — DOPASOWANE DO 100vw
       ===================================================================== */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-mef-suggest="1"] {
      position: fixed !important;
      left: 6px !important;
      right: 6px !important;
      top: auto !important;
      bottom: var(--wak-mef-suggest-bottom, 68px) !important;
      width: calc(100vw - 12px) !important;
      max-width: calc(100vw - 12px) !important;
      max-height: 48dvh !important;
      margin: 0 !important;
      transform: none !important;
      border-radius: 16px !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      z-index: 8870 !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-mef-suggest="1"] * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* =====================================================================
       3. PANEL EMOTEK / NAKLEJEK — 9 KOLUMN OD 1. KLATKI, ZERO BŁYSKÓW
       ===================================================================== */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-mef-prepin="1"]:not([data-wak-emoji-panel="1"]) {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      top: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      height: var(--wak-mef-emoji-h, 320px) !important;
      max-height: var(--wak-mef-emoji-h, 320px) !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
      z-index: 8800 !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      top: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      height: var(--wak-mef-emoji-h, 320px) !important;
      max-height: var(--wak-mef-emoji-h, 320px) !important;
      z-index: 8800 !important;
      overflow: hidden !important;
      transform: none !important;
      animation: none !important;
      transition: none !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
    html.wak-v62.wak-mef-on.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main {
      height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 320px)) !important;
      max-height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 320px)) !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-ewide="1"] {
      width: 100% !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      padding-left: 4px !important;
      padding-right: 4px !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-erow="1"] {
      width: 100% !important;
      max-width: 100vw !important;
      padding-left: 4px !important;
      padding-right: 4px !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      gap: 0 !important;
      column-gap: 0 !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-erow="1"] > * {
      width: var(--wak-mef-tile, 38px) !important;
      min-width: 0 !important;
      max-width: var(--wak-mef-tile, 38px) !important;
      flex: 0 0 var(--wak-mef-tile, 38px) !important;
      padding-left: 0 !important;
      padding-right: 0 !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-erow="1"] span.emojik,
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-erow="1"] img.emoji {
      transform: scale(var(--wak-mef-escale, 0.90)) !important;
      transform-origin: center center !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]) [data-wak-mef-noscroll="1"] {
      overflow-y: hidden !important;
      overflow-x: hidden !important;
    }

    #wak-mef-kbd-bridge {
      position: fixed !important;
      left: 0 !important;
      top: 0 !important;
      width: 2px !important;
      height: 2px !important;
      opacity: 0.01 !important;
      border: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      background: transparent !important;
      color: transparent !important;
      caret-color: transparent !important;
      z-index: 1 !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mef-on");

  const kbdBridge = document.createElement("input");
  kbdBridge.id = "wak-mef-kbd-bridge";
  kbdBridge.type = "text";
  kbdBridge.setAttribute("autocomplete", "off");
  kbdBridge.setAttribute("aria-hidden", "true");
  kbdBridge.tabIndex = -1;

  const EDITOR_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color",
    "opacity", "visibility", "pointer-events"
  ];
  const EMOJI_INLINE_PROPS = [
    "position", "transform", "left", "right", "top", "bottom",
    "width", "max-width", "height", "max-height", "z-index", "opacity", "visibility", "pointer-events"
  ];
  const EMOJI_DATA_ATTRS = [
    "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
    "data-wak-emoji-stage", "data-wak-emoji-bottombar", "data-wak-emoji-body",
    "data-wak-emoji-bar", "data-wak-emoji-row", "data-wak-emoji-flex",
    "data-wak-emoji-gridrow", "data-wak-emoji-widefix"
  ];

  let activeEditorEl = null;
  let activeEditorObserver = null;
  let activeCloseEl = null;
  let activeSuggestEl = null;
  let editorResizeFiredFor = null;
  let expectingMediaEditorUntil = 0;
  let lastVh = 0;
  let maxVh = window.innerHeight || 720;

  let kbdToEmojiTouch = null;
  let kbdToEmojiPoll = 0;
  let kbdToEmojiTimer = 0;
  let emojiPrepinUntil = 0;

  let searchTapPending = null;
  let searchActiveUntil = 0;
  let searchInputEl = null;
  let searchHandoffInFlight = false;
  let searchHandoffPoll = 0;
  let searchHandoffTimer = 0;

  let lastEmojiRowScanAt = 0;
  let lastFallbackClickAt = 0;
  let scanRaf = 0;
  let emojiMutRaf = 0;

  function ensureBridgeMounted() {
    if (document.body && !kbdBridge.isConnected) document.body.appendChild(kbdBridge);
  }

  function getComposeBox() {
    return document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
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

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  }

  function setImp(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function syncVhVar() {
    const h = getVh();
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    if (h !== lastVh) {
      lastVh = h;
      document.documentElement.style.setProperty("--wak-mef-vh", `${h}px`);
    }
    const emojiH = h < 520 ? Math.max(178, Math.min(242, h - 112)) : window.__wakEmojiTall ? Math.max(300, h - 210) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
    document.documentElement.style.setProperty("--wak-mef-emoji-h", `${emojiH}px`);

    const tilePx = Math.max(30, Math.floor((vw - 10) / 9));
    const scale = tilePx < 41 ? Math.max(0.78, Number(((tilePx - 2) / 40).toFixed(2))) : 1;
    document.documentElement.style.setProperty("--wak-mef-tile", `${tilePx}px`);
    document.documentElement.style.setProperty("--wak-mef-escale", String(scale));

    const footer = document.querySelector("#main footer");
    const suggestBottom = footer ? Math.max(60, Math.round(h - footer.getBoundingClientRect().top + 6)) : 68;
    document.documentElement.style.setProperty("--wak-mef-suggest-bottom", `${suggestBottom}px`);
  }

  function clickEmojiTriggerBypassV68(btn) {
    if (!btn || !btn.isConnected) return false;
    const origAria = btn.getAttribute("aria-label");
    const origTitle = btn.getAttribute("title");
    btn.setAttribute("aria-label", "attach");
    if (origTitle !== null) btn.removeAttribute("title");
    try {
      btn.click();
    } finally {
      if (origAria === null) btn.removeAttribute("aria-label");
      else btn.setAttribute("aria-label", origAria);
      if (origTitle !== null) btn.setAttribute("title", origTitle);
    }
    return true;
  }

  function clickNativeBtn(btn) {
    if (!btn || !btn.isConnected) return false;
    try {
      btn.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  // =========================================================================
  // 1. OCHRONA LISTY WIADOMOŚCI + OCHRONA EDYTORA MEDIÓW PRZED PRZEJĘCIEM JAKO EMOTKI
  // =========================================================================

  function isElementPartOfChatMessages(el) {
    if (!el || !el.isConnected) return false;
    const main = document.getElementById("main");
    if (!main) return false;
    const footer = main.querySelector("footer");
    if (footer && footer.contains(el)) return false;

    if (main.contains(el)) return true;
    return !!el.querySelector('.message-in, .message-out, [data-pre-plain-text], [data-testid="conversation-panel-messages"]');
  }

  function isPreviewSendBtn(btn) {
    if (!btn || !btn.isConnected) return false;
    if (
      btn.closest("#main footer") ||
      btn.closest("#side") ||
      btn.closest("#wak-bottom-nav") ||
      btn.closest("#wak-con-panel") ||
      btn.closest("#wak-fabs-wrap") ||
      btn.closest("#wak-calls-fab") ||
      btn.closest('[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"])')
    ) {
      return false;
    }
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).trim().toLowerCase();
    if (lbl.includes("dokument") || lbl.includes("document") || lbl.includes("naklejk") || lbl.includes("sticker") || lbl.includes("gif")) {
      return false;
    }
    const hasSendIcon = !!btn.querySelector('[data-icon*="send"]');
    const hasSendLbl = lbl === "wyślij" || lbl === "send" || lbl.startsWith("wyślij ") || lbl.startsWith("send ");
    return hasSendIcon || hasSendLbl;
  }

  function containsRealMediaEditor(el) {
    if (!el || !el.isConnected || !el.querySelector) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"], [data-icon*="hd"]')) {
      return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    if (txt.includes("brak dostępnego podglądu") || txt.includes("no preview available") || txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption")) {
      return true;
    }
    return Array.from(el.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn);
  }

  function isOrContainsExpressionsPanel(el) {
    if (!el || !el.isConnected) return false;
    if (isElementPartOfChatMessages(el)) return false;
    if (el.getAttribute("data-wak-mef-notemoji") === "1") return false;
    if (containsRealMediaEditor(el)) return false;

    if (el.getAttribute("data-wak-emoji-panel") === "1" || el.classList.contains("wak-emoji-panel")) return true;
    if (el.closest && el.closest('[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]), .wak-emoji-panel:not([data-wak-mef-notemoji="1"])')) return true;
    if (el.querySelector && el.querySelector('[data-testid="expressions-panel"], [data-testid="emoji-panel"]')) return true;

    const inputs = el.querySelectorAll ? el.querySelectorAll("input, textarea") : [];
    for (const inp of inputs) {
      const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (ph.includes("emotik") || ph.includes("emoji") || ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy") || ph.includes("gif")) {
        return true;
      }
    }
    return false;
  }

  // Zabezpiecz element (wiadomości lub edytor mediów) przed przejęciem przez v6.8 jako panel emotek!
  function immunizeFromV68Emoji(el, preserveEditorStyles) {
    if (!el || !el.isConnected) return;
    if (el.getAttribute("data-wak-mef-notemoji") !== "1") el.setAttribute("data-wak-mef-notemoji", "1");
    // data-wak-emoji-closing="1" sprawia, że isRealEmojiPanel() w v6.8 ZAWSZE zwraca false,
    // a nasz patch CSS wyłącza ukrywanie dla [data-wak-mef-notemoji="1"]!
    if (el.getAttribute("data-wak-emoji-closing") !== "1") el.setAttribute("data-wak-emoji-closing", "1");

    if (el.classList.contains("wak-emoji-panel")) el.classList.remove("wak-emoji-panel");
    EMOJI_DATA_ATTRS.forEach(a => {
      if (el.hasAttribute(a)) el.removeAttribute(a);
    });

    if (!preserveEditorStyles) {
      EMOJI_INLINE_PROPS.forEach(p => {
        if (el.style.getPropertyValue(p)) el.style.removeProperty(p);
      });
    } else {
      // Jeśli v6.8 zdążył ukryć edytor przez clearEmojiMarks(true) (opacity:0 / visibility:hidden / pointer-events:none), przywróć go natychmiast!
      if (el.style.opacity === "0") setImp(el, "opacity", "1");
      if (el.style.visibility === "hidden") setImp(el, "visibility", "visible");
      if (el.style.pointerEvents === "none") setImp(el, "pointer-events", "auto");
    }

    const innerSel = EMOJI_DATA_ATTRS.map(a => `[${a}]`).join(", ") + ", .wak-emoji-panel";
    el.querySelectorAll(innerSel).forEach(child => {
      child.classList.remove("wak-emoji-panel");
      EMOJI_DATA_ATTRS.forEach(a => child.removeAttribute(a));
      EMOJI_INLINE_PROPS.forEach(p => {
        if (child.style.getPropertyValue(p)) child.style.removeProperty(p);
      });
    });
  }

  function protectChatMessagesFromEmojiHijack() {
    const main = document.getElementById("main");
    if (!main) return;
    const footer = main.querySelector("footer");

    Array.from(main.children).forEach(ch => {
      if (ch.tagName === "HEADER" || ch.tagName === "FOOTER") return;
      if (ch.getAttribute("data-wak-mef-notemoji") !== "1") ch.setAttribute("data-wak-mef-notemoji", "1");
      if (ch.getAttribute("data-wak-emoji-closing") !== "1") ch.setAttribute("data-wak-emoji-closing", "1");
    });

    const scroller = main.querySelector('[data-testid="conversation-panel-messages"], [role="application"]');
    if (scroller && (!footer || !footer.contains(scroller))) {
      let cur = scroller;
      while (cur && cur !== main && main.contains(cur)) {
        if (cur.getAttribute("data-wak-mef-notemoji") !== "1") cur.setAttribute("data-wak-mef-notemoji", "1");
        if (cur.getAttribute("data-wak-emoji-closing") !== "1") cur.setAttribute("data-wak-emoji-closing", "1");
        cur = cur.parentElement;
      }
    }

    document.querySelectorAll('[data-wak-emoji-panel="1"], .wak-emoji-panel').forEach(el => {
      if (isElementPartOfChatMessages(el)) {
        immunizeFromV68Emoji(el, false);
      } else if (containsRealMediaEditor(el)) {
        immunizeFromV68Emoji(el, true);
      }
    });

    main.querySelectorAll('[data-wak-emoji-body="1"], [data-wak-emoji-shell="1"], [data-wak-emoji-stage="1"], [data-wak-emoji-wrap="1"]').forEach(el => {
      if (footer && footer.contains(el)) return;
      immunizeFromV68Emoji(el, false);
    });

    if (document.documentElement.classList.contains("wak-emoji-open") && !getActiveEmojiPanel()) {
      document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
      const compose = getComposeBox();
      if (compose && compose.dataset.wakEmojiLock === "1" && Date.now() > emojiPrepinUntil) {
        compose.removeAttribute("inputmode");
        delete compose.dataset.wakEmojiLock;
      }
    }
  }

  // =========================================================================
  // 2. PEŁNOEKRANOWY PODGLĄD NAKLEJEK / ZDJĘĆ W CZACIE + PODPOWIEDZI NAKLEJEK
  // =========================================================================

  function findFullscreenMediaViewer() {
    const xViewer = document.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]');
    if (xViewer && isVisible(xViewer)) return xViewer;

    const btns = document.querySelectorAll('button, [role="button"]');
    for (const b of btns) {
      if (b.closest("#side") || b.closest("#main") || b.closest("#wak-con-panel")) continue;
      if (!isVisible(b)) continue;
      const t = (b.textContent || "").trim().toLowerCase();
      if (t === "dodaj do ulubionych" || t === "usuń z ulubionych" || t === "add to favorites" || t === "remove from favorites") {
        return b;
      }
    }

    const closeBtns = document.querySelectorAll('[data-icon="x"], [data-icon="x-alt"], button[aria-label="Zamknij" i], button[aria-label="Close" i]');
    for (const node of closeBtns) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!isVisible(btn) || btn.closest("#side") || btn.closest("#main") || btn.closest("#wak-con-panel") || btn.closest('[data-wak-emoji-panel="1"]')) continue;
      const r = btn.getBoundingClientRect();
      if (r.top > 120) continue;
      const bar = btn.parentElement && btn.parentElement.parentElement;
      if (bar && bar.querySelector('[data-icon*="forward"], [data-icon*="star"], [data-icon*="delete"], [data-icon*="download"]')) {
        return btn;
      }
    }
    return null;
  }

  function syncFullscreenViewer() {
    const isOpen = !!findFullscreenMediaViewer();
    document.documentElement.classList.toggle("wak-mef-viewer-open", isOpen);
    return isOpen;
  }

  function syncStickerSuggestionPopover() {
    if (activeSuggestEl && (!activeSuggestEl.isConnected || !isVisible(activeSuggestEl))) {
      activeSuggestEl.removeAttribute("data-wak-mef-suggest");
      activeSuggestEl = null;
    }

    // Najpierw tani test samych napisów, dopiero potem dokładne sprawdzenie ich otoczenia.
    const candidates = [];
    findText(n => n.matches('#side, #main, #wak-con-panel, script, style, svg'), (t, el) => {
      if (/więcej wynik|more results|partner/.test(t)) for (let i = 0; i < 4 && el && el !== document.body; i++, el = el.parentElement) if (el.matches('div, section, [role="dialog"], [role="application"]')) candidates.push(el);
      return null;
    });
    let foundRoot = null;
    for (const el of candidates) {
      if (
        el.id === "app" || el.id === "main" || el.id === "side" ||
        el.closest("#side") || el.closest("#main") || el.closest("#wak-con-panel") ||
        el.closest('[data-wak-emoji-panel="1"]') || el.closest('[data-wak-attach-menu="1"]') ||
        el.querySelector("#main, #side")
      ) {
        continue;
      }
      if (el.childElementCount > 4) continue;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t.length < 12 || t.length > 140) continue;
      if (
        t === "pokaż więcej wyników" ||
        t === "show more results" ||
        t.includes("partnerów dostarczających naklejki") ||
        t.includes("sticker and gif partners")
      ) {
        if (!isVisible(el)) continue;
        let cur = el.parentElement;
        let best = null;
        for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
          if (cur.id === "main" || cur.id === "side" || cur.querySelector("#main, #side")) break;
          const r = cur.getBoundingClientRect();
          const cs = getComputedStyle(cur);
          if (r.height >= 120 && r.height <= window.innerHeight * 0.75 && (cs.position === "fixed" || cs.position === "absolute" || r.width >= 220)) {
            best = cur;
          }
        }
        if (best) {
          foundRoot = best;
          break;
        }
      }
    }

    if (foundRoot) {
      if (activeSuggestEl && activeSuggestEl !== foundRoot) {
        activeSuggestEl.removeAttribute("data-wak-mef-suggest");
      }
      activeSuggestEl = foundRoot;
      if (foundRoot.getAttribute("data-wak-mef-suggest") !== "1") {
        foundRoot.setAttribute("data-wak-mef-suggest", "1");
      }
    } else if (activeSuggestEl) {
      activeSuggestEl.removeAttribute("data-wak-mef-suggest");
      activeSuggestEl = null;
    }
  }

  // =========================================================================
  // 3. EKRAN PODGLĄDU I WYSYŁANIA ZDJĘĆ / FILMÓW / DOKUMENTÓW
  //    - NAJCIŚNIEJSZY kontener (nigdy nie wciąga lewego paska z linią x=16%!)
  //    - PEŁNA ODPORNOŚĆ na v6.8 (nigdy nie zostaje przejęty jako panel emotek ani ukryty opacity:0!)
  //    - NATYWNY wewnętrzny układ (zero sztucznego flex-column rozdzielającego ekran na pół!)
  // =========================================================================

  function purgeV68MediaEditorInterference() {
    document.querySelectorAll('[data-wak-media-editor="1"]').forEach(el => {
      if (isOrContainsExpressionsPanel(el)) {
        el.removeAttribute("data-wak-media-editor");
        const h = getVh();
        const emojiH = h < 520 ? Math.max(178, Math.min(242, h - 112)) : window.__wakEmojiTall ? Math.max(300, h - 210) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
        setImp(el, "position", "fixed");
        setImp(el, "left", "0px");
        setImp(el, "right", "0px");
        setImp(el, "top", "auto");
        setImp(el, "bottom", "0px");
        setImp(el, "width", "100vw");
        setImp(el, "max-width", "100vw");
        setImp(el, "height", `${emojiH}px`);
        setImp(el, "max-height", `${emojiH}px`);
        setImp(el, "z-index", "8800");
      } else if (el !== activeEditorEl && !containsRealMediaEditor(el)) {
        el.removeAttribute("data-wak-media-editor");
        EDITOR_PROPS.forEach(p => el.style.removeProperty(p));
      }
    });
    if (!activeEditorEl) {
      document.documentElement.classList.remove("wak-media-editor-open");
    }
  }

  // Natychmiast zdejmij .wak-pane-hide z edytora (również gdy film dopiero się ładuje ze spinnerem!)
  function unhideMediaEditorFromV68() {
    document.querySelectorAll(".wak-pane-hide").forEach(el => {
      if (el.id === "side" || el.querySelector("#side")) return;
      const isLoadingEditor =
        Date.now() < expectingMediaEditorUntil &&
        !!el.querySelector('[role="progressbar"], [data-icon="x"], [data-icon="x-alt"], video, canvas');
      if (containsRealMediaEditor(el) || isLoadingEditor) {
        el.classList.remove("wak-pane-hide");
        el.setAttribute("data-wak-media-editor", "1");
        immunizeFromV68Emoji(el, true);
      }
    });
  }

  function hasPreviewMediaOrTools(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"], [data-icon*="hd"]')) {
      return true;
    }
    const bigImg = Array.from(el.querySelectorAll("img")).some(im => {
      const r = im.getBoundingClientRect();
      return r.width >= 64 && r.height >= 64;
    });
    if (bigImg) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("brak dostępnego podglądu") || txt.includes("no preview available") || /\b\d+(\.\d+)?\s*(b|kb|mb|gb)\s*[-–—]/i.test(txt);
  }

  function hasPreviewSendOrCaption(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn)) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption");
  }

  function hasPreviewSignals(el) {
    if (!el || !el.isConnected) return false;
    if (isOrContainsExpressionsPanel(el)) return false;
    return hasPreviewMediaOrTools(el) || hasPreviewSendOrCaption(el);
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

  function findPreviewAnchor() {
    // 1. Po przycisku Wyślij spoza #main footer (NIE odrzucaj jeśli v6.8 tymczasowo ustawił opacity:0/visibility:hidden!)
    const sendCandidates = document.querySelectorAll(
      '[data-icon*="send"], button[aria-label*="Wyślij" i], [role="button"][aria-label*="Wyślij" i], button[aria-label*="Send" i], [role="button"][aria-label*="Send" i]'
    );
    for (const node of sendCandidates) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!isPreviewSendBtn(btn)) continue;
      if (getComputedStyle(btn).display === "none") continue;
      if (isElementPartOfChatMessages(btn)) continue;
      const modal = btn.closest('[data-animate-modal-popup="true"]');
      if (modal && !hasPreviewSignals(modal)) continue;
      return { anchor: btn, hasSend: true };
    }

    // 2. Po ikonach paska narzędzi edytora zdjęć/filmów
    const toolCandidates = document.querySelectorAll(
      '[data-icon*="crop"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="rotate"], [data-icon*="pencil"], [data-icon*="draw"], [data-icon*="magic"], [data-icon*="hd"], button[aria-label*="Przytnij" i], button[aria-label*="Crop" i], button[aria-label*="Cofnij" i], button[aria-label*="Undo" i]'
    );
    for (const node of toolCandidates) {
      const btn = node.closest('button, [role="button"]') || node;
      if (getComputedStyle(btn).display === "none") continue;
      if (
        btn.closest("#side") ||
        btn.closest("#main header") ||
        btn.closest("#main footer") ||
        btn.closest("#wak-con-panel") ||
        btn.closest("#wak-bottom-nav") ||
        isElementPartOfChatMessages(btn)
      ) {
        continue;
      }
      return { anchor: btn, hasSend: false };
    }

    // 3. Jawne selektory WA Web
    const explicit = document.querySelector('[data-testid*="media-editor"], [data-testid*="media-preview"], [data-animate-media-editor]');
    if (explicit && getComputedStyle(explicit).display !== "none" && !explicit.querySelector("#side")) {
      return { anchor: explicit, hasSend: false };
    }

    // 4. Tekst "Brak dostępnego podglądu"
    return findText(
      n => n.matches('#side, #wak-con-panel, script, style, svg, .message-in, .message-out') || (n.parentElement?.id === "main" && n.tagName !== "FOOTER"),
      (t, el) => (t === "brak dostępnego podglądu" || t === "no preview available") && getComputedStyle(el).display !== "none" ? { anchor: el, hasSend: false } : null
    );
  }

  // Zwraca NAJCIŚNIEJSZY (najniższy!) kontener zawierający kompletny edytor (podgląd/narzędzia + Wyślij/podpis)
  // — NIGDY nie wspina się wyżej do rodzica z pustym lewym paskiem x=16%!
  function findMediaEditorContainer() {
    const found = findPreviewAnchor();
    if (!found) return null;

    let cur = found.anchor;
    let tightestComplete = null;
    let bestFallback = null;

    for (let depth = 0; depth < 20 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.id === "side" || cur.id === "main") break;
      if (cur.querySelector("#side") || cur.querySelector("#main")) break;
      if (cur.querySelector('.message-in, .message-out, [data-pre-plain-text], [data-testid="conversation-panel-messages"]')) break;
      if (isOrContainsExpressionsPanel(cur)) break;

      const hasMedia = hasPreviewMediaOrTools(cur);
      const hasBottom = hasPreviewSendOrCaption(cur);

      if (hasMedia && hasBottom) {
        tightestComplete = cur;
        // Sprawdź jeszcze TYLKO czy bezpośredni rodzic dokłada sam górny pasek z X (bez wciągania pustych kolumn bocznych!)
        let parent = cur.parentElement;
        for (let step = 0; step < 2 && parent && parent !== document.body && parent.id !== "app"; step++) {
          if (parent.id === "side" || parent.id === "main" || parent.querySelector("#side") || parent.querySelector("#main")) break;
          const hasCloseAlready = !!tightestComplete.querySelector('[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], button[aria-label*="Close" i]');
          if (hasCloseAlready) break;
          const parentHasClose = !!parent.querySelector('[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], button[aria-label*="Close" i]');
          if (parentHasClose) {
            const otherSibs = Array.from(parent.children).filter(ch => ch !== tightestComplete && !ch.contains(tightestComplete));
            const onlySmallTopBar = otherSibs.length > 0 && otherSibs.every(s => s.getBoundingClientRect().height <= 120);
            if (onlySmallTopBar) tightestComplete = parent;
            break;
          }
          parent = parent.parentElement;
        }
        break;
      }

      if (hasMedia || hasBottom) {
        const r = cur.getBoundingClientRect();
        if (r.height >= 220 && r.width >= 90) {
          bestFallback = cur;
        }
      }

      cur = cur.parentElement;
    }

    return tightestComplete || bestFallback;
  }

  function findEditorButtons(editorEl) {
    const closeSel = '[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], [role="button"][aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]';
    let sendBtn = null;
    let closeBtn = null;

    if (editorEl) {
      const sendList = Array.from(editorEl.querySelectorAll('button, [role="button"]')).filter(b => isPreviewSendBtn(b) && isVisible(b));
      if (sendList.length > 0) sendBtn = sendList[sendList.length - 1];

      closeBtn = Array.from(editorEl.querySelectorAll(closeSel))
        .map(n => n.closest('button, [role="button"]') || n)
        .find(b => {
          if (!isVisible(b)) return false;
          const r = b.getBoundingClientRect();
          return r.top < 170;
        }) || null;
    }

    let externalClose = null;
    if (!closeBtn) {
      const allCloses = document.querySelectorAll(closeSel);
      for (const node of allCloses) {
        const btn = node.closest('button, [role="button"]') || node;
        if (
          !isVisible(btn) ||
          (editorEl && editorEl.contains(btn)) ||
          btn.closest("#side") ||
          btn.closest("#main header") ||
          btn.closest("#main footer") ||
          btn.closest("#wak-con-panel") ||
          btn.closest("#wak-bottom-nav") ||
          btn.closest('[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"])')
        ) {
          continue;
        }
        const r = btn.getBoundingClientRect();
        if (r.top >= 0 && r.top <= 160 && r.left >= 0 && r.left <= 140) {
          externalClose = btn;
          break;
        }
      }
    }

    return { sendBtn, closeBtn: closeBtn || externalClose, externalClose };
  }

  function freeEditorAncestors(editor, vw, vh) {
    let p = editor ? editor.parentElement : null;
    let child = editor;
    while (p && p !== document.body && p !== document.documentElement) {
      p.classList.remove("wak-pane-hide");
      if (p.id !== "app") {
        if (p.getAttribute("data-wak-mef-anc") !== "1") p.setAttribute("data-wak-mef-anc", "1");
        if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
        if (p.getAttribute("data-wak-emoji-closing") !== "1") p.setAttribute("data-wak-emoji-closing", "1");
      }

      const cr = child.getBoundingClientRect();
      if (cr.left >= 32 && cr.width < vw - 30) {
        if (child !== editor && child.getAttribute("data-wak-mef-edcol") !== "1") {
          child.setAttribute("data-wak-mef-edcol", "1");
        }
        Array.from(p.children).forEach(sib => {
          if (sib === child || sib.contains(child)) return;
          if (sib.id === "wak-con-btn" || sib.id === "wak-con-panel" || sib.id === "wa-tux-hub-btn") return;
          const sr = sib.getBoundingClientRect();
          if (sr.width >= 20 && sr.height >= vh * 0.35 && sr.right <= cr.left + 20) {
            const hasExtX = !!sib.querySelector('[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"]');
            if (!hasExtX && sib.getAttribute("data-wak-mef-edhide") !== "1") {
              sib.setAttribute("data-wak-mef-edhide", "1");
            }
          }
        });
      }

      child = p;
      p = p.parentElement;
    }
  }

  function unblockButtonHitArea(btn) {
    if (!btn || !isVisible(btn)) return;
    const r = btn.getBoundingClientRect();
    const cx = Math.round(r.left + r.width / 2);
    const cy = Math.round(r.top + r.height / 2);
    if (cx <= 0 || cy <= 0 || cx >= window.innerWidth || cy >= window.innerHeight) return;

    const stack = document.elementsFromPoint(cx, cy);
    const btnIdx = stack.findIndex(el => el === btn || btn.contains(el));

    if (btnIdx > 0) {
      for (let i = 0; i < btnIdx; i++) {
        const blocker = stack[i];
        if (!blocker || blocker === document.body || blocker === document.documentElement) continue;
        if (blocker.contains(btn)) continue;
        if (blocker.closest("#wak-con-btn, #wak-con-panel, #wa-tux-hub-btn")) continue;
        if (blocker.getAttribute("data-wak-mef-passthrough") !== "1") {
          blocker.setAttribute("data-wak-mef-passthrough", "1");
        }
      }
    }
  }

  function enforceEditorFullscreenProps(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;
    immunizeFromV68Emoji(editor, true);
    editor.setAttribute("data-wak-media-editor", "1");
    editor.setAttribute("data-wak-mef-editor", "1");
    editor.classList.remove("wak-pane-hide", "wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit", "wak-emoji-panel");

    setImp(editor, "position", "fixed");
    setImp(editor, "transform", "none");
    setImp(editor, "margin", "0px");
    setImp(editor, "left", "0px");
    setImp(editor, "top", "0px");
    setImp(editor, "right", "0px");
    setImp(editor, "bottom", "0px");
    setImp(editor, "width", `${vw}px`);
    setImp(editor, "max-width", `${vw}px`);
    setImp(editor, "min-width", "0px");
    setImp(editor, "height", `${vh}px`);
    setImp(editor, "max-height", `${vh}px`);
    setImp(editor, "opacity", "1");
    setImp(editor, "visibility", "visible");
    setImp(editor, "pointer-events", "auto");
    setImp(editor, "z-index", "9800");
  }

  function attachEditorGuardObserver(editor) {
    if (activeEditorObserver) {
      activeEditorObserver.disconnect();
      activeEditorObserver = null;
    }
    if (!editor) return;
    // Błyskawiczna straż na samym edytorze: jeśli v6.8 spróbuje ustawić na nim data-wak-emoji-panel albo opacity:0 -> cofamy w 0ms!
    let guardBusy = false;
    activeEditorObserver = new MutationObserver(() => {
      if (guardBusy || !activeEditorEl || activeEditorEl !== editor || !editor.isConnected) return;
      const needsFix =
        editor.hasAttribute("data-wak-emoji-panel") ||
        editor.classList.contains("wak-emoji-panel") ||
        editor.classList.contains("wak-pane-hide") ||
        editor.style.opacity === "0" ||
        editor.style.visibility === "hidden" ||
        editor.style.top === "auto" ||
        !!editor.querySelector('[data-wak-emoji-panel="1"], [data-wak-emoji-body="1"], [data-wak-emoji-shell="1"]');
      if (needsFix) {
        guardBusy = true;
        try {
          enforceEditorFullscreenProps(editor, window.innerWidth || 384, getVh());
        } finally {
          guardBusy = false;
        }
      }
    });
    activeEditorObserver.observe(editor, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class", "style", "data-wak-emoji-panel", "data-wak-emoji-closing", "data-wak-emoji-body", "data-wak-emoji-shell"]
    });
  }

  function clearMediaEditor() {
    const wasOpen = !!activeEditorEl;
    if (activeEditorObserver) {
      activeEditorObserver.disconnect();
      activeEditorObserver = null;
    }
    if (activeEditorEl) {
      activeEditorEl.removeAttribute("data-wak-mef-editor");
      activeEditorEl.removeAttribute("data-wak-media-editor");
      activeEditorEl.removeAttribute("data-wak-mef-notemoji");
      activeEditorEl.removeAttribute("data-wak-emoji-closing");
      activeEditorEl.style.removeProperty("--wak-mef-media-maxh");
      EDITOR_PROPS.forEach(prop => activeEditorEl.style.removeProperty(prop));
      activeEditorEl = null;
      editorResizeFiredFor = null;
    }
    if (activeCloseEl) {
      activeCloseEl.removeAttribute("data-wak-mef-close");
      activeCloseEl = null;
    }
    [
      "data-wak-mef-anc", "data-wak-mef-edcol", "data-wak-mef-edhide",
      "data-wak-mef-spacer", "data-wak-mef-passthrough"
    ].forEach(a => {
      document.querySelectorAll(`[${a}]`).forEach(el => {
        el.removeAttribute(a);
        if (a === "data-wak-mef-anc") {
          el.removeAttribute("data-wak-mef-notemoji");
          el.removeAttribute("data-wak-emoji-closing");
        }
      });
    });
    document.documentElement.classList.remove("wak-mef-editor-open");

    if (wasOpen) {
      blockComposeAutoFocusUntil = Date.now() + 1000;
      setTimeout(() => {
        try { window.dispatchEvent(new Event("resize")); } catch (_) {}
      }, 60);
    }
  }

  function syncMediaEditor() {
    unhideMediaEditorFromV68();

    let editor = null;
    // Jeśli mamy już dobry, kompletny activeEditorEl -> TRZYMAJ SIĘ GO (nie przeskakuj wyżej na rodzica z pustą kolumną!)
    if (
      activeEditorEl &&
      activeEditorEl.isConnected &&
      getComputedStyle(activeEditorEl).display !== "none" &&
      !isOrContainsExpressionsPanel(activeEditorEl) &&
      hasPreviewMediaOrTools(activeEditorEl) &&
      hasPreviewSendOrCaption(activeEditorEl)
    ) {
      editor = activeEditorEl;
    } else {
      editor = findMediaEditorContainer();
      if (!editor && activeEditorEl && activeEditorEl.isConnected && hasPreviewSignals(activeEditorEl)) {
        editor = activeEditorEl;
      }
    }

    if (!editor || isOrContainsExpressionsPanel(editor)) {
      if (activeEditorEl || activeCloseEl || document.documentElement.classList.contains("wak-mef-editor-open")) {
        clearMediaEditor();
      }
      return false;
    }

    const isNewEditor = activeEditorEl !== editor;
    if (isNewEditor) {
      if (activeEditorEl) clearMediaEditor();
      activeEditorEl = editor;
      // Zablokuj automatyczne wyskoczenie klawiatury na "Dodaj opis" tuż po wybraniu zdjęcia/filmu!
      blockEditorCaptionFocusUntil = Date.now() + 1400;
      blockComposeAutoFocusUntil = Date.now() + 1400;
      const act = document.activeElement;
      if (act && act !== document.body && (act.isContentEditable || act.tagName === "INPUT" || act.tagName === "TEXTAREA")) {
        try { act.blur(); } catch (_) {}
      }
      attachEditorGuardObserver(editor);
    }

    document.documentElement.classList.add("wak-mef-editor-open");
    // Jeśli v6.8 błędnie ustawił wak-emoji-open przez edytor mediów -> natychmiast zdejmij!
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();

    freeEditorAncestors(editor, vw, vh);
    enforceEditorFullscreenProps(editor, vw, vh);

    // Dopasuj max-height samego media (<video>/<canvas>/<img>) tak, żeby przycisk Wyślij ZAWSZE mieścił się na dole!
    const safeMediaH = Math.max(150, vh - (isKbdOpen() ? 165 : 230));
    editor.style.setProperty("--wak-mef-media-maxh", `${safeMediaH}px`);

    // Ukryj wyłącznie puste lewe kolumny-spacery wewnątrz edytora
    Array.from(editor.children).forEach(ch => {
      const r = ch.getBoundingClientRect();
      if (r.height >= vh * 0.45 && r.width >= 35 && r.width <= vw * 0.65 && r.left <= 20) {
        const hasContent =
          (ch.textContent || "").trim().length > 0 ||
          !!ch.querySelector("img, video, canvas, svg, input, textarea, [contenteditable='true'], button, [role='button']");
        if (!hasContent) ch.setAttribute("data-wak-mef-spacer", "1");
      }
    });

    const { sendBtn, closeBtn, externalClose } = findEditorButtons(editor);
    if (externalClose) {
      if (activeCloseEl && activeCloseEl !== externalClose) activeCloseEl.removeAttribute("data-wak-mef-close");
      activeCloseEl = externalClose;
      externalClose.setAttribute("data-wak-mef-close", "1");
    } else if (activeCloseEl && !activeCloseEl.isConnected) {
      activeCloseEl = null;
    }

    editor.querySelectorAll("div").forEach(d => {
      const dr = d.getBoundingClientRect();
      if (dr.width > vw + 4) {
        setImp(d, "width", "100%");
        setImp(d, "max-width", "100%");
        setImp(d, "min-width", "0px");
      }
    });

    if (closeBtn) unblockButtonHitArea(closeBtn);
    if (sendBtn) {
      unblockButtonHitArea(sendBtn);
      // Jeśli mimo wszystko przycisk Wyślij schodzi poniżej ekranu, zmniejsz --wak-mef-media-maxh
      const sr = sendBtn.getBoundingClientRect();
      if (sr.bottom > vh - 6) {
        const shrink = Math.ceil(sr.bottom - (vh - 10));
        editor.style.setProperty("--wak-mef-media-maxh", `${Math.max(120, safeMediaH - shrink - 8)}px`);
      }
    }
    const captionBox = editor.querySelector('[contenteditable="true"], [role="textbox"]');
    if (captionBox) unblockButtonHitArea(captionBox);

    if (editorResizeFiredFor !== editor) {
      editorResizeFiredFor = editor;
      setTimeout(() => {
        if (activeEditorEl === editor && editor.isConnected) {
          try { window.dispatchEvent(new Event("resize")); } catch (_) {}
          enforceEditorFullscreenProps(editor, window.innerWidth || vw, getVh());
        }
      }, 90);
    }

    return true;
  }

  function pointInRectWithPad(x, y, rect, pad) {
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  }

  function handleEditorTapFallback(clientX, clientY, target) {
    if (!activeEditorEl || !isVisible(activeEditorEl)) return false;
    const now = Date.now();
    if (now - lastFallbackClickAt < 380) return false;

    const { sendBtn, closeBtn } = findEditorButtons(activeEditorEl);

    if (closeBtn && pointInRectWithPad(clientX, clientY, closeBtn.getBoundingClientRect(), 12)) {
      unblockButtonHitArea(closeBtn);
      if (target !== closeBtn && !closeBtn.contains(target)) {
        lastFallbackClickAt = now;
        clickNativeBtn(closeBtn);
        setTimeout(scheduleScan, 150);
        return true;
      }
      return false;
    }

    if (sendBtn && pointInRectWithPad(clientX, clientY, sendBtn.getBoundingClientRect(), 10)) {
      unblockButtonHitArea(sendBtn);
      if (target !== sendBtn && !sendBtn.contains(target)) {
        lastFallbackClickAt = now;
        clickNativeBtn(sendBtn);
        setTimeout(scheduleScan, 180);
        return true;
      }
    }

    return false;
  }

  // =========================================================================
  // 4. PANEL EMOTEK / NAKLEJEK — 9 KOLUMN + NATYWNE OTWIERANIE SZUKANIA Z KLAWIATURĄ
  // =========================================================================

  function getActiveEmojiPanel() {
    const candidates = document.querySelectorAll('[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]), .wak-emoji-panel:not([data-wak-mef-notemoji="1"])');
    for (const p of candidates) {
      if (p.getAttribute("data-wak-emoji-closing") === "1") continue;
      if (isElementPartOfChatMessages(p) || containsRealMediaEditor(p)) continue;
      if (isVisible(p)) return p;
    }
    return null;
  }

  function detectActiveEmojiTab(panel) {
    if (!panel) return "emoji";
    const inputs = panel.querySelectorAll("input, textarea");
    for (const inp of inputs) {
      if (!isVisible(inp) && !inp.closest('[data-wak-xp="search"]')) continue; // pole schowane pod lupą też mówi, która to zakładka
      const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (ph.includes("naklejk") || ph.includes("sticker")) return "sticker";
      if (ph.includes("gif") || ph.includes("giphy")) return "gif";
      if (ph.includes("emotik") || ph.includes("emoji")) return "emoji";
    }
    return "emoji";
  }

  function findSearchInputInPanel(panel) {
    if (!panel) return null;
    const list = panel.querySelectorAll('input, textarea, [contenteditable="true"], [role="textbox"]');
    for (const inp of list) {
      if (isVisible(inp)) return inp;
    }
    return null;
  }

  function findSearchInputFromTarget(t, panel) {
    if (!t || !panel || !panel.contains(t)) return null;
    if (panel.hasAttribute("data-wak-xp") && !(t.closest('[data-wak-xp="search"]') && document.documentElement.classList.contains("wak-xp-search"))) return null;
    const SEL = 'input, textarea, [contenteditable="true"], [role="textbox"]';
    if (t.matches && t.matches(SEL)) return t;
    if (t.closest('img, [data-emoji], span.emojik, [role="tab"], [data-wak-emoji-bottombar="1"]')) return null;
    let cur = t;
    for (let i = 0; i < 5 && cur && cur !== panel; i++, cur = cur.parentElement) {
      const r = cur.getBoundingClientRect();
      if (r.height > 68) break;
      const inp = cur.querySelector(SEL);
      if (inp) return inp;
    }
    return null;
  }

  function isFullEmojiRow(row) {
    if (!row || !row.isConnected) return false;
    if (row.closest('[role="tablist"]') || row.closest('[data-wak-emoji-bottombar="1"]') || row.closest('[data-wak-emoji-bar="1"]')) {
      return false;
    }
    if (row.querySelector("input, textarea, [role='tablist'], h1, h2, h3")) return false;
    if (row.querySelector('img[src^="blob:"], img[src*="sticker"], canvas')) return false;

    const kids = Array.from(row.children).filter(ch => ch.nodeType === 1 && getComputedStyle(ch).display !== "none");
    if (kids.length < 7 || kids.length > 10) return false;

    const rawTxt = (row.textContent || "").replace(/[\s\u200B-\u200D\uFEFF]/g, "");
    if (/[a-ząćęłńóśźż0-9]{2,}/i.test(rawTxt)) return false;

    let emojiTiles = 0;
    for (const k of kids) {
      const hasEmoji = !!(
        k.matches('span[data-emoji], button[data-emoji], span.emojik, img.emoji, [role="gridcell"], [role="option"]') ||
        k.querySelector('span[data-emoji], button[data-emoji], span.emojik, img.emoji')
      );
      const r = k.getBoundingClientRect();
      if (hasEmoji || (r.width >= 20 && r.width <= 62 && r.height >= 20 && r.height <= 62)) {
        emojiTiles++;
      }
    }
    return emojiTiles >= kids.length - 1;
  }

  function stabilizeEmojiPanel(panel, forceNow) {
    if (!panel || !panel.isConnected) return;
    const now = Date.now();
    if (!forceNow && now - lastEmojiRowScanAt < 35) return;
    lastEmojiRowScanAt = now;

    const vw = window.innerWidth || 360;
    const bodyEl = panel.querySelector('[data-wak-emoji-body="1"]');

    if (bodyEl) {
      const innerScroller = Array.from(bodyEl.querySelectorAll("div")).find(d => {
        if (d === bodyEl) return false;
        const oy = getComputedStyle(d).overflowY;
        return (oy === "auto" || oy === "scroll") && d.scrollHeight > d.clientHeight + 20;
      });
      if (innerScroller) {
        if (bodyEl.getAttribute("data-wak-mef-noscroll") !== "1") bodyEl.setAttribute("data-wak-mef-noscroll", "1");
      } else if (bodyEl.hasAttribute("data-wak-mef-noscroll")) {
        bodyEl.removeAttribute("data-wak-mef-noscroll");
      }
    }

    panel.querySelectorAll('[data-wak-mef-erow="1"]').forEach(row => {
      if (!isFullEmojiRow(row)) row.removeAttribute("data-wak-mef-erow");
    });

    xpDress(panel);
    if (panel.hasAttribute(XP)) return; // ułożony panel ma własne reguły
    const tab = detectActiveEmojiTab(panel);
    if (tab !== "emoji") return;

    const scope = bodyEl || panel;

    scope.querySelectorAll("div").forEach(d => {
      if (d.getAttribute("data-wak-mef-erow") === "1") return;
      const r = d.getBoundingClientRect();
      if (r.width > vw - 1 || r.right > vw + 1) {
        if (d.getAttribute("data-wak-mef-ewide") !== "1") d.setAttribute("data-wak-mef-ewide", "1");
      }
    });

    const rowsFound = new Set();
    scope.querySelectorAll('[role="row"]').forEach(r => {
      if (isFullEmojiRow(r)) rowsFound.add(r);
    });

    const seeds = scope.querySelectorAll('span[data-emoji], button[data-emoji], span.emojik, img.emoji');
    seeds.forEach(node => {
      let cur = node.parentElement;
      for (let i = 0; i < 3 && cur && scope.contains(cur); i++, cur = cur.parentElement) {
        if (isFullEmojiRow(cur)) {
          rowsFound.add(cur);
          break;
        }
      }
    });

    rowsFound.forEach(row => {
      if (row.getAttribute("data-wak-mef-erow") !== "1") {
        row.setAttribute("data-wak-mef-erow", "1");
      }
    });
  }

  function isFooterEmojiTrigger(btn) {
    if (!btn || !btn.closest || !btn.closest("#main footer")) return false;
    const svgTitle = btn.querySelector("svg title") ? btn.querySelector("svg title").textContent || "" : "";
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "") + " " + svgTitle).toLowerCase();
    const iconEl = btn.querySelector("[data-icon]");
    const icon = (iconEl ? iconEl.getAttribute("data-icon") || "" : "").toLowerCase();
    if (
      lbl.includes("załącz") || lbl.includes("attach") || lbl.includes("wyślij") || lbl.includes("send") ||
      lbl.includes("głosow") || lbl.includes("voice") || icon.includes("plus") || icon.includes("clip") ||
      icon.includes("attach") || icon.includes("send") || icon.includes("ptt") || icon.includes("mic")
    ) {
      return false;
    }
    return (
      lbl.includes("emoji") || lbl.includes("emotikon") || lbl.includes("wyrażen") || lbl.includes("expression") ||
      lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("smiley") || icon.includes("emoji") || icon.includes("expression")
    );
  }

  function findFooterEmojiButton() {
    const footer = document.querySelector("#main footer");
    if (!footer) return null;
    const matches = Array.from(footer.querySelectorAll('button, [role="button"]')).filter(b => isFooterEmojiTrigger(b) && isVisible(b));
    if (matches.length === 0) return null;
    matches.sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left);
    return matches[0];
  }

  function clickTabInsidePanelSafe(panel, tabType) {
    if (!panel || tabType === "emoji") return;
    const btns = Array.from(panel.querySelectorAll('button, [role="button"], [role="tab"]'));
    const target = btns.find(b => {
      const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "") + " " + (b.textContent || "")).toLowerCase();
      const icon = b.querySelector("[data-icon]") ? (b.querySelector("[data-icon]").getAttribute("data-icon") || "").toLowerCase() : "";
      if (tabType === "sticker") return lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("sticker");
      if (tabType === "gif") return lbl.trim() === "gif" || lbl.includes("gif") || icon.includes("gif");
      return false;
    });
    if (target) {
      keepKbdBridgeFocusUntil = Date.now() + 250;
      try { target.click(); } catch (_) {}
    }
  }

  function cancelKbdToEmoji() {
    if (kbdToEmojiPoll) { clearInterval(kbdToEmojiPoll); kbdToEmojiPoll = 0; }
    if (kbdToEmojiTimer) { clearTimeout(kbdToEmojiTimer); kbdToEmojiTimer = 0; }
  }

  function cancelSearchHandoff() {
    searchHandoffInFlight = false;
    if (searchHandoffPoll) { clearInterval(searchHandoffPoll); searchHandoffPoll = 0; }
    if (searchHandoffTimer) { clearTimeout(searchHandoffTimer); searchHandoffTimer = 0; }
  }

  function openEmojiCleanlyFromKeyboard(triggerBtn) {
    cancelKbdToEmoji();
    cancelSearchHandoff();
    allowedFocusEl = null;
    blockSearchAutoFocusUntil = Date.now() + 1400;
    blockComposeAutoFocusUntil = Date.now() + 1400;
    emojiPrepinUntil = Date.now() + 1400;

    const compose = getComposeBox();
    if (compose) {
      compose.setAttribute("inputmode", "none");
      compose.dataset.wakEmojiLock = "1";
      try { compose.blur(); } catch (_) {}
    }

    const startTime = Date.now();
    let stableCount = 0;
    let lastSeenH = getVh();
    let fired = false;

    const fireOpen = () => {
      if (fired) return;
      fired = true;
      cancelKbdToEmoji();
      syncVhVar();

      if (getActiveEmojiPanel()) return;

      allowedFocusEl = null;
      blockSearchAutoFocusUntil = Date.now() + 750;
      blockComposeAutoFocusUntil = Date.now() + 450;
      emojiPrepinUntil = Date.now() + 650;

      const c = getComposeBox();
      if (c) {
        c.setAttribute("inputmode", "none");
        c.dataset.wakEmojiLock = "1";
      }

      if (triggerBtn && triggerBtn.isConnected) clickEmojiTriggerBypassV68(triggerBtn);

      [20, 75, 160, 280].forEach(ms => setTimeout(() => {
        const p = getActiveEmojiPanel();
        if (p) stabilizeEmojiPanel(p, true);
        scheduleScan();
      }, ms));
    };

    kbdToEmojiPoll = setInterval(() => {
      const curH = getVh();
      const elapsed = Date.now() - startTime;
      const kbdGone = maxVh <= 450 || curH >= maxVh - 45;

      if (curH === lastSeenH) stableCount++;
      else {
        lastSeenH = curH;
        stableCount = 0;
      }

      if ((kbdGone && stableCount >= 2 && elapsed >= 110) || elapsed >= 440) {
        if (kbdToEmojiPoll) { clearInterval(kbdToEmojiPoll); kbdToEmojiPoll = 0; }
        kbdToEmojiTimer = setTimeout(fireOpen, 45);
      }
    }, 25);
  }

  function focusRealSearchInput() {
    const panel = getActiveEmojiPanel();
    if (!panel) return false;
    const inp = findSearchInputInPanel(panel);
    if (!inp) return false;
    keepKbdBridgeFocusUntil = 0;
    blockSearchAutoFocusUntil = 0;
    blockComposeAutoFocusUntil = 0;
    allowedFocusEl = inp;
    searchInputEl = inp;
    searchActiveUntil = Date.now() + 25000;
    inp.removeAttribute("inputmode");
    if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
    try { origFocus.call(inp, { preventScroll: true }); } catch (_) { try { origFocus.call(inp); } catch (__) {} }
    document.documentElement.classList.toggle("wak-mef-searching", isKbdOpen());
    stabilizeEmojiPanel(panel, true);
    return true;
  }

  /** WhatsApp zamyka swoje okienko, gdy klawiatura zmienia wysokość strony. Zdarzenia nie da się zatrzymać: jego odbiorca zgłosił się
   * przed naszymi skryptami, a dla okna liczy się tylko kolejność. Wyłączamy więc to ustawienie temu jednemu panelowi. */
  function keepPanelOnResize(panel) {
    let kept = false;
    try {
      const uim = Object.values(window.require("WAWebUim")).find(x => x?.Manager);
      const walk = item => {
        const node = item.getNode?.();
        if (node && item.dismissOnWindowResize && (node.contains(panel) || panel.contains(node))) item.dismissOnWindowResize = false;
        if (node && item.dismissOnWindowResize === false && (node.contains(panel) || panel.contains(node))) kept = true;
        for (const child of item.children || []) walk(child);
      };
      walk(uim.Manager.root);
    } catch (_) {}
    return kept;
  }

  function startKeyboardHandoffForSearch(wantedTab) {
    cancelKbdToEmoji();
    cancelSearchHandoff();
    const here = getActiveEmojiPanel();
    if (here && keepPanelOnResize(here) && focusRealSearchInput()) return; // bez objazdu przez ukryte pole
    ensureBridgeMounted();

    blockSearchAutoFocusUntil = 0;
    blockComposeAutoFocusUntil = 0;
    keepKbdBridgeFocusUntil = Date.now() + 800;
    allowedFocusEl = kbdBridge;
    searchHandoffInFlight = true;
    searchActiveUntil = Date.now() + 25000;
    document.documentElement.classList.add("wak-mef-searching");

    kbdBridge.value = "";
    try { origFocus.call(kbdBridge, { preventScroll: true }); } catch (_) { try { origFocus.call(kbdBridge); } catch (__) {} }

    const startTime = Date.now();
    let lastSeenH = getVh();
    let stableCount = 0;
    let finished = false;

    const finishHandoff = () => {
      if (finished) return;
      finished = true;
      cancelSearchHandoff();
      syncVhVar();

      if (getActiveEmojiPanel()) {
        focusRealSearchInput();
        return;
      }

      const triggerBtn = findFooterEmojiButton();
      if (!triggerBtn) {
        keepKbdBridgeFocusUntil = 0;
        return;
      }

      emojiPrepinUntil = Date.now() + 650;
      keepKbdBridgeFocusUntil = Date.now() + 400;
      clickEmojiTriggerBypassV68(triggerBtn);

      let tries = 0;
      const waitPanel = () => {
        tries++;
        const panel = getActiveEmojiPanel();
        if (panel) {
          if (wantedTab !== "emoji" && detectActiveEmojiTab(panel) !== wantedTab) {
            clickTabInsidePanelSafe(panel, wantedTab);
            setTimeout(() => focusRealSearchInput(), 95);
          } else {
            focusRealSearchInput();
          }
          return;
        }
        if (tries < 6) setTimeout(waitPanel, 55);
        else keepKbdBridgeFocusUntil = 0;
      };
      setTimeout(waitPanel, 65);
    };

    searchHandoffPoll = setInterval(() => {
      const curH = getVh();
      const elapsed = Date.now() - startTime;
      const opened = isKbdOpen();

      if (curH === lastSeenH) stableCount++;
      else {
        lastSeenH = curH;
        stableCount = 0;
      }

      if ((opened && stableCount >= 2 && elapsed >= 120) || elapsed >= 450) {
        if (searchHandoffPoll) { clearInterval(searchHandoffPoll); searchHandoffPoll = 0; }
        searchHandoffTimer = setTimeout(finishHandoff, 45);
      }
    }, 25);
  }

  function isSearchingNow() {
    if (searchHandoffInFlight) return true;
    const panel = getActiveEmojiPanel();
    if (!panel) return false;
    const act = document.activeElement;
    const focusedIn = !!(act && panel.contains(act) && (act.tagName === "INPUT" || act.tagName === "TEXTAREA" || act.isContentEditable));
    return focusedIn || Date.now() < searchActiveUntil;
  }

  function prepinFreshEmojiShell(node) {
    if (!node || node.nodeType !== 1) return;
    if (Date.now() > emojiPrepinUntil) return;
    if (node.id === "main" || node.id === "side" || node.id === "app") return;
    if (isElementPartOfChatMessages(node) || containsRealMediaEditor(node)) return;
    if (node.closest && (node.closest("#side") || node.closest("#main") || node.closest("#wak-bottom-nav"))) return;
    if (node.querySelector && node.querySelector("#main, #side")) return;

    if (Date.now() < blockSearchAutoFocusUntil && node.querySelectorAll) {
      node.querySelectorAll("input, textarea").forEach(inp => {
        if (inp.id === "wak-mef-kbd-bridge") return;
        inp.removeAttribute("autofocus");
        inp.setAttribute("inputmode", "none");
        inp.readOnly = true;
      });
    }

    const cs = getComputedStyle(node);
    const r = node.getBoundingClientRect();
    if ((cs.position === "fixed" || cs.position === "absolute") && r.width >= 180 && r.height >= 120 && r.height <= window.innerHeight * 0.85) {
      if (node.getAttribute("data-wak-emoji-panel") !== "1" && !node.hasAttribute("data-wak-attach-menu") && !node.hasAttribute("data-wak-ctx-menu")) {
        node.setAttribute("data-wak-mef-prepin", "1");
      }
    }
  }

  // =========================================================================
  // 5. PANEL UŁOŻONY JAK W ZWYKŁYM WHATSAPPIE
  //    Góra: uchwyt, lupa, Emotki / GIF / Naklejki, kasowanie. Dół: kategorie. Naklejki po pięć w rzędzie.
  //    Przestawiamy tylko części, które na pewno rozpoznaliśmy. Bez nich panel zostaje taki, jaki był.
  // =========================================================================
  const XP = "data-wak-xp", XP_TOP = 58, XP_CAT = 46;
  const xpStyle = document.createElement("style");
  xpStyle.id = "wak-xp-style";
  const xpOn = 'html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"][data-wak-xp~="on"]:not([data-wak-mef-notemoji="1"])';
  xpStyle.textContent = `
    ${xpOn}{border-radius:18px 18px 0 0 !important;padding:${XP_TOP}px 0 0 !important}
    ${xpOn}[${XP}~="cat"]{padding-bottom:${XP_CAT}px !important}
    ${xpOn} [${XP}="way"][${XP}]{position:static !important;transform:none !important;translate:none !important;scale:none !important;contain:none !important;filter:none !important;backdrop-filter:none !important;perspective:none !important;will-change:auto !important;padding-left:0 !important;padding-right:0 !important}
    ${xpOn} [${XP}="grid"][${XP}]{position:absolute !important;inset:calc(${XP_TOP}px / var(--wak-xp-z,1)) 0 0 0 !important;width:auto !important;max-width:none !important;height:auto !important;max-height:none !important;min-height:0 !important;margin:0 !important;padding-left:0 !important;padding-right:0 !important;
      transform:none !important;overflow-x:hidden !important;overflow-y:auto !important;zoom:var(--wak-xp-z,1) !important;z-index:1 !important}
    ${xpOn}[${XP}~="cat"] [${XP}="grid"][${XP}]{bottom:calc(${XP_CAT}px / var(--wak-xp-z,1)) !important}
    ${xpOn.replace("html", "html.wak-xp-search")}[${XP}~="in"] [${XP}="grid"][${XP}]{top:0 !important;padding-top:calc(${XP_TOP}px / var(--wak-xp-z,1)) !important}
    ${xpOn} [${XP}="tabs"]{position:absolute !important;top:12px !important;bottom:auto !important;left:56px !important;right:56px !important;width:auto !important;height:44px !important;min-height:0 !important;margin:0 !important;padding:0 !important;
      display:flex !important;align-items:center !important;justify-content:center !important;border:0 !important;background:none !important;box-shadow:none !important;z-index:4 !important}
    ${xpOn} [${XP}="cat"]{position:absolute !important;top:auto !important;bottom:0 !important;left:0 !important;right:0 !important;width:100% !important;height:${XP_CAT}px !important;min-height:0 !important;margin:0 !important;z-index:4 !important}
    ${xpOn} [${XP}="search"]{position:absolute !important;top:10px !important;bottom:auto !important;left:48px !important;right:4px !important;width:auto !important;height:48px !important;min-height:0 !important;margin:0 !important;padding:0 !important;
      display:flex !important;align-items:center !important;border:0 !important;background:none !important;z-index:5 !important}
    ${xpOn} [${XP}="search"]>*{flex:1 1 auto !important;margin-top:0 !important;margin-bottom:0 !important}
    ${xpOn.replace("html", "html:not(.wak-xp-search)")} [${XP}="search"]{visibility:hidden !important;pointer-events:none !important}
    ${xpOn.replace("html", "html.wak-xp-search")} [${XP}="tabs"]{visibility:hidden !important;pointer-events:none !important}
    ${xpOn} [${XP}="grid"][data-wak-xp-fit]>:not(.wak-xp-recent){scale:var(--wak-xp-w,1) 1 !important;translate:var(--wak-xp-x,0) 0 !important;transform-origin:0 0 !important}
    ${xpOn} [${XP}="grid"][data-wak-xp-big] :is(span.emojik,img.emoji){scale:1.26 !important}
    .wak-xp-top{position:absolute !important;left:0;right:0;top:0;height:${XP_TOP}px;z-index:6;pointer-events:none;color:#e9edef}
    .wak-xp-top button{position:absolute;top:12px;width:48px;height:44px;padding:0;margin:0;border:0;background:none;color:inherit;display:flex;align-items:center;justify-content:center;pointer-events:auto;-webkit-tap-highlight-color:transparent}
    .wak-xp-top button:active{opacity:.55}
    .wak-xp-top svg{width:24px;height:24px;fill:currentColor}
    .wak-xp-top .xp-grab{top:0;left:25%;width:50%;height:20px;align-items:flex-start;touch-action:none}
    .wak-xp-top .xp-grab::before{content:"";width:32px;height:4px;margin-top:6px;border-radius:2px;background:currentColor;opacity:.42}
    .wak-xp-top .xp-find{left:4px}.wak-xp-top .xp-del{right:4px}
    .wak-xp-top:not([data-tab="emoji"]) .xp-del,html.wak-xp-search .wak-xp-top .xp-del,html:not(.wak-xp-search) .wak-xp-top .xp-shut,html.wak-xp-search .wak-xp-top .xp-find{display:none !important}
    .wak-xp-top .xp-shut{left:2px}
    .wak-xp-recent{position:absolute !important;left:0;right:0;top:0;padding:4px 10px 0 !important;color:#aebac1;font-size:13px;line-height:20px}
    .wak-xp-recent div{display:grid !important;grid-template-columns:repeat(8,minmax(0,1fr));margin-top:4px}
    .wak-xp-recent button{height:42px;padding:0;border:0;background:none;display:flex;align-items:center;justify-content:center;font-size:27px;line-height:1;overflow:hidden;-webkit-tap-highlight-color:transparent}
    .wak-xp-recent button:active{opacity:.55}
  `;
  document.head.appendChild(xpStyle);

  const XP_ZOOM = "wak_xp_five", XP_FIT = "data-wak-xp-fit", XP_NOTES = "wak_xp_notes", XP_RECENT = "wak_xp_recent";
  const xpRead = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch (_) { return or; } };
  const xpSave = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const xpMark = (el, value) => { if (el && el.getAttribute(XP) !== value) el.setAttribute(XP, value); };
  const xpScrolls = el => /auto|scroll/.test(getComputedStyle(el).overflowY);
  const xpHtml = document.documentElement;

  /** Najwyższy przodek, w którym wszystkie ikonki stoją w tym samym rzędzie i nie ma żadnej z pozostałych części. */
  function xpBranch(el, panel, others, units) {
    const line = at => at.top + at.height / 2, y = line(el.getBoundingClientRect());
    while (el.parentElement && el.parentElement !== panel && !others.some(o => o && el.parentElement.contains(o)) &&
      units.every(u => !el.parentElement.contains(u.el) || Math.abs(line(u.at) - y) < 16)) el = el.parentElement;
    return el;
  }
  const xpOwn = el => !el.closest(".wak-xp-top, .wak-xp-recent");
  /** Wszystko, czym pasek może się przedstawić: napis, podpis przycisku i nazwa rysunku. */
  const xpWords = el => (el.textContent + " " + [el, ...el.querySelectorAll("[aria-label], [title], [data-icon]")].map(e => [e.getAttribute("aria-label"), e.getAttribute("title"), e.getAttribute("data-icon")].join(" ")).join(" ")).toLowerCase();

  /** Rozpoznaje części po układzie: WhatsApp zmienia podpisy i role, a pasek trzech zakładek i rząd kategorii zostają. */
  function xpParts(panel) {
    const kept = name => Array.from(panel.querySelectorAll(`[${XP}="${name}"]`)).find(el => el.offsetWidth > 0) || null;
    const input = Array.from(panel.querySelectorAll('input, textarea, [contenteditable="true"], [role="textbox"]')).find(xpOwn);
    if (!input) return null;
    let tabs = kept("tabs"), cat = kept("cat");
    if (cat && cat.contains(input)) cat = null;
    // Kolejność na ekranie jest stała: kategorie, szukanie, siatka, zakładki. Po niej poznajemy paski, zanim cokolwiek przestawimy.
    const line = at => at.top + at.height / 2, own = input.getBoundingClientRect(), y = line(own.height ? own : (input.parentElement || input).getBoundingClientRect());
    const units = Array.from(panel.querySelectorAll('svg, [data-icon], button, [role="button"], [role="tab"], [role="radio"]')).filter(el => xpOwn(el) && !el.contains(input))
      .map(el => ({ el, at: el.getBoundingClientRect() })).filter(u => u.at.width >= 8 && u.at.height >= 8 && u.at.width <= 160 && u.at.height <= 72);
    /** Paski z tylu ikonkami, ile trzeba. */
    const bars = (some, others, from, to) => {
      const found = new Map();
      for (const { el, at } of some) {
        const bar = xpBranch(el, panel, others, units), mid = at.left + at.width / 2, spots = found.get(bar) || found.set(bar, []).get(bar);
        if (!spots.some(x => Math.abs(x - mid) < 9)) spots.push(mid);
      }
      return [...found].filter(([, spots]) => spots.length >= from && spots.length <= to).map(([bar]) => bar);
    };
    if (!tabs) {
      const low = bars(units.filter(u => line(u.at) > y + 20 && !u.el.closest('[role="row"], [role="listitem"], [role="gridcell"]')), [input], 2, 4).filter(bar => !bar.querySelector("img, canvas, video")).sort((a, b) => line(b.getBoundingClientRect()) - line(a.getBoundingClientRect()));
      tabs = low.find(bar => /gif/.test(xpWords(bar))) || low[0];
    }
    if (!tabs) return null;
    cat ||= bars(units.filter(u => line(u.at) < y - 12 && !tabs.contains(u.el)), [input, tabs], 5, 40)[0] || null;
    // Siatka: najgłębsze pudełko, które się przewija i nie trzyma w sobie żadnego paska. Krótka siatka się nie przewija, ale jest wysoka.
    const lists = Array.from(panel.querySelectorAll("div, ul, section")).filter(el => xpOwn(el) && el.clientHeight >= 40 && el.clientWidth >= 200 && xpScrolls(el) && !el.contains(tabs) && !(cat && (el.contains(cat) || cat.contains(el))));
    const inner = list => list.filter(el => !list.some(other => other !== el && el.contains(other))).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
    const long = lists.filter(el => el.scrollHeight > el.clientHeight + 20), free = el => !el.contains(input);
    const scroll = inner(long.filter(free)) || inner(long) || inner(lists.filter(el => free(el) && el.clientHeight > 110)) || null;
    const old = kept("search");
    return { tabs, input, scroll, cat, search: old?.contains(input) ? old : xpBranch(input, panel, [scroll, cat, tabs], units) };
  }

  /** Ostatni stan każdej zakładki, zapisany w telefonie, żeby raport miał go też po ponownym uruchomieniu WAka. */
  function xpNote(panel, tab, head) {
    window.__wakPanelNote = head + "\n" + xpShape(panel);
    xpSave(XP_NOTES, { ...xpRead(XP_NOTES, {}), [tab || "?"]: new Date().toLocaleString("pl-PL") + " · " + window.__wakPanelNote });
  }
  /** Budowa panelu bez treści: same rodzaje elementów i wymiary. Trafia do raportu, gdy czegoś nie rozpoznamy. */
  function xpShape(panel) {
    const grid = panel.querySelector(`[${XP}="grid"]`);
    const lines = [], walk = (el, deep, most) => {
      if (lines.length > 90 || deep > 24) return;
      const at = el.getBoundingClientRect(), cs = getComputedStyle(el), icons = el.querySelectorAll("svg").length, inGrid = grid?.contains(el), pic = el.matches("img, .emojik, [data-emoji]");
      lines.push(" ".repeat(deep) + el.tagName.toLowerCase() + (el.getAttribute("role") ? "[" + el.getAttribute("role") + "]" : "") + (pic ? " emotka" : "") + " " + [at.left, at.top, at.width, at.height].map(Math.round).join(",") +
        (cs.position !== "static" ? " " + cs.position : "") + (cs.display !== "block" ? " " + cs.display : "") + (el === grid ? " siatka " + el.scrollHeight : /auto|scroll/.test(cs.overflowY) ? " przewija" : "") + (cs.transform !== "none" ? " przesunięte" : "") + (inGrid && el.style.cssText ? " {" + el.style.cssText.replace(/url\([^)]*\)/g, "obraz").slice(0, 90) + "}" : "") + (icons && !inGrid ? " ikon:" + icons : "") + (inGrid && el.childElementCount > 3 ? " dzieci:" + el.childElementCount : "") + (el.getAttribute(XP) ? " =" + el.getAttribute(XP) : ""));
      if (/^svg$/i.test(el.tagName) || pic && !el.childElementCount || !inGrid && at.height < 34 && icons <= 1 && el.offsetWidth) return;
      Array.from(el.children).slice(0, inGrid ? 2 : most).forEach(child => walk(child, deep + 1, most));
    };
    if (grid) { lines.push("siatka:"); walk(grid, 0, 2); lines.push(xpTwelve(grid)); }
    lines.push("panel:");
    walk(panel, 0, 6);
    return lines.join("\n");
  }
  /** Skąd strona bierze liczbę emotek w rzędzie: same miejsca i liczby. */
  function xpTwelve(grid) {
    const key = Object.keys(grid).find(k => k.startsWith("__reactFiber$")), out = [], seen = xpColumns;
    if (!key || seen < 7) return "liczba w rzędzie: brak danych";
    const from = Array.from(grid.querySelectorAll("div")).slice(0, 6).concat(grid), done = new Set();
    for (const el of from) for (let f = el[key], up = 0; f && up < 30 && out.length < 30; f = f.return, up++) {
      if (done.has(f)) continue;
      done.add(f);
      const name = typeof f.type === "function" ? f.type.displayName || f.type.name || "fn" : typeof f.type === "string" ? f.type : f.type ? "obj" : "?";
      for (const [k, v] of Object.entries(f.memoizedProps || {})) {
        if (v === seen || v === seen * 44) out.push(name + "." + k + "=" + v);
        else if (Array.isArray(v) && Array.isArray(v[0]) && v.some(x => x?.length === seen)) out.push(name + "." + k + "[" + v.length + "][" + seen + "]");
      }
      if (typeof f.type === "string") continue;
      let hook = f.memoizedState;
      for (let n = 0; hook && typeof hook === "object" && "next" in hook && n < 40; hook = hook.next, n++) {
        const m = hook.memoizedState, v = Array.isArray(m) && m.length === 2 ? m[0] : m?.current ?? m;
        if (v === seen) out.push(name + "#" + n + "=" + v + (Array.isArray(m) ? " z " + (m[1] || []).filter(x => typeof x === "number").join("/") : ""));
        else if (Array.isArray(v) && v.some(x => (Array.isArray(x) ? x : x?.items || x?.emojis || x?.row)?.length === seen)) out.push(name + "#" + n + "[" + v.length + "][" + seen + "]" + (Array.isArray(m) && m[1] ? " z " + m[1].map(x => typeof x === "number" ? x : typeof x).join("/") : ""));
      }
    }
    return "liczba w rzędzie " + seen + ": " + (out.join(" ; ") || "nie znaleziono");
  }

  function xpTop(panel) {
    let top = panel.querySelector(":scope > .wak-xp-top");
    if (top) return top;
    top = document.createElement("div");
    top.className = "wak-xp-top";
    top.id = "wak-xp-top";
    const button = (cls, label, d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("aria-label", label);
      if (d) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        svg.setAttribute("viewBox", "0 0 24 24");
        path.setAttribute("d", d);
        svg.append(path);
        b.append(svg);
      }
      top.append(b);
      return b;
    };
    const grab = button("xp-grab", "Rozciągnij panel");
    const find = button("xp-find", "Szukaj w panelu", "M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z");
    const shut = button("xp-shut", "Zamknij szukanie", "M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z");
    const del = button("xp-del", "Skasuj znak", "M22 3H7a2 2 0 0 0-1.7.9L0 12l5.3 8.1A2 2 0 0 0 7 21h15a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H7l-4.6-7L7 5h15v14zm-11.6-2L14 13.4l3.6 3.6 1.4-1.4-3.6-3.6L19 8.4 17.6 7 14 10.6 10.4 7 9 8.4l3.6 3.6L9 15.6z");
    // Pole wiadomości nie traci kursora, a dotknięcie nie dochodzi do WhatsAppa.
    top.addEventListener("mousedown", e => e.preventDefault());
    for (const n of ["click", "pointerdown", "mousedown"]) top.addEventListener(n, e => e.stopPropagation());
    find.addEventListener("click", () => {
      xpHtml.classList.add("wak-xp-search");
      xpSearchAt = Date.now();
      startKeyboardHandoffForSearch(detectActiveEmojiTab(panel));
    });
    shut.addEventListener("click", () => xpEndSearch(true));
    del.addEventListener("click", () => {
      const box = getComposeBox();
      if (!box) return;
      allowedFocusEl = box;
      if (document.activeElement !== box) { origFocus.call(box, { preventScroll: true }); const s = getSelection(); s.selectAllChildren(box); s.collapseToEnd(); }
      if (!window.__wakBackspace?.(box)) document.execCommand("delete");
    });
    let from = 0, moved = false;
    grab.addEventListener("pointerdown", e => { from = e.clientY; moved = false; try { grab.setPointerCapture(e.pointerId); } catch (_) {} });
    grab.addEventListener("pointermove", e => {
      if (moved || !e.buttons || Math.abs(e.clientY - from) < 22) return;
      moved = true;
      xpTall(e.clientY < from);
    });
    grab.addEventListener("click", () => { if (!moved) xpTall(!window.__wakEmojiTall); });
    panel.append(top);
    return top;
  }

  /** Rozciągnięty panel zostawia nagłówek, pole pisania i kawałek rozmowy, tak jak w WhatsAppie. */
  function xpTall(yes) {
    if (!!window.__wakEmojiTall === yes) return;
    window.__wakEmojiTall = yes;
    syncVhVar();
    const h = xpHtml.style.getPropertyValue("--wak-mef-emoji-h"), panel = getActiveEmojiPanel();
    xpHtml.style.setProperty("--wak-emoji-h", h);
    if (panel && !xpHtml.classList.contains("wak-emoji-inside")) { setImp(panel, "height", h); setImp(panel, "max-height", h); }
  }

  let xpSearchAt = 0;
  function xpEndSearch(clean) {
    if (!xpHtml.classList.contains("wak-xp-search")) return;
    xpHtml.classList.remove("wak-xp-search");
    if (!clean) return;
    cancelSearchHandoff();
    keepKbdBridgeFocusUntil = 0;
    searchActiveUntil = 0;
    const panel = getActiveEmojiPanel(), input = panel && xpParts(panel)?.input;
    if (input && "value" in input && input.value) {
      Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value").set.call(input, "");
      input.dispatchEvent(new Event("input", { bubbles: true }));
      searchActiveUntil = 0;
    }
    try { document.activeElement?.blur(); kbdBridge.blur(); } catch (_) {}
  }

  /** Środki naklejek w rzędach, w wymiarach samej siatki. Środek, bo obrazki mają różną szerokość, a ruchome wczytują się później. */
  function xpRows(scroll, zoom, what) {
    const rows = [], box = scroll.getBoundingClientRect();
    for (const el of scroll.querySelectorAll(what)) {
      const at = el.getBoundingClientRect();
      if (at.width / zoom < 24 || at.width > box.width * 0.45 || el.closest(".wak-xp-recent")) continue;
      const x = (at.left + at.width / 2 - box.left) / zoom, y = at.top + at.height / 2, row = rows.find(r => Math.abs(r.y - y) < 14 * zoom + 4) || rows[rows.push({ y, xs: [] }) - 1];
      if (!row.xs.some(other => Math.abs(other - x) < 10)) row.xs.push(x);
    }
    return rows.map(r => r.xs.sort((a, b) => a - b));
  }
  /** Odstęp między sąsiednimi naklejkami. Brakująca naklejka robi większą dziurę, więc liczy się najmniejszy. */
  function xpPitch(rows) {
    const steps = rows.flatMap(xs => xs.slice(1).map((x, i) => x - xs[i])).filter(step => step > 50);
    return steps.length ? Math.min(...steps) : 0;
  }
  const xpSize = (el, z) => { if (el.style.getPropertyValue("--wak-xp-z") !== String(z)) el.style.setProperty("--wak-xp-z", String(z)); };
  /** Dopasowanie bez zmiany układu: WhatsApp dalej widzi swoje wymiary, więc nie dokłada kolumn. */
  function xpFit(scroll, wide, move) {
    if (wide === 1 && !move) { if (scroll.hasAttribute(XP_FIT)) { scroll.removeAttribute(XP_FIT); scroll.style.removeProperty("--wak-xp-w"); scroll.style.removeProperty("--wak-xp-x"); } return; }
    const w = String(Number(wide.toFixed(4))), x = Math.round(move) + "px";
    if (scroll.style.getPropertyValue("--wak-xp-w") !== w) scroll.style.setProperty("--wak-xp-w", w);
    if (scroll.style.getPropertyValue("--wak-xp-x") !== x) scroll.style.setProperty("--wak-xp-x", x);
    if (!scroll.hasAttribute(XP_FIT)) scroll.setAttribute(XP_FIT, "");
  }
  /** Rzędy naklejek razem z szarymi kwadratami, które stoją, zanim wczyta się obrazek. */
  function xpTileRows(scroll, zoom) {
    const rows = [], box = scroll.getBoundingClientRect(), move = parseFloat(scroll.style.getPropertyValue("--wak-xp-x")) || 0;
    let big = 0;
    for (const el of scroll.querySelectorAll('img, canvas, video, svg, button, [role="button"], div')) {
      if (rows.length > 40 || el.closest(".wak-xp-recent")) continue;
      const at = el.getBoundingClientRect(), w = at.width / zoom, h = at.height / zoom;
      const pic = /^(img|canvas|video)$/i.test(el.tagName);
      if (w < (pic ? 40 : 58) || w > 122 || h < 34 || h > 122 || !pic && Math.abs(w - h) > 24) continue;
      if (pic) big = Math.max(big, w);
      const x = (at.left + at.width / 2 - box.left) / zoom - move, y = at.top + at.height / 2, row = rows.find(o => Math.abs(o.y - y) < 16 * zoom + 3) || rows[rows.push({ y, xs: [] }) - 1];
      if (!row.xs.some(o => Math.abs(o - x) < 26)) row.xs.push(x);
    }
    return { rows: rows.map(o => o.xs.sort((a, b) => a - b)), big };
  }
  /**
   * WhatsApp dzieli szerokość przez stały rozmiar naklejki. W pomniejszonej siatce ma więcej miejsca i sam układa ich pięć.
   * Rozmiar liczymy raz i trzymamy. Gdy siatka liczy kolumny tylko przy tworzeniu, próbujemy znów przy zmianie kategorii.
   */
  let xpZoom = (z => z >= 0.62 && z <= 1 ? z : 0)(Number(xpRead(XP_ZOOM, 0))), xpGiveUps = 0, xpColumns = 0;
  const xpState = new WeakMap(), xpOf = el => xpState.get(el) || xpState.set(el, { at: Date.now(), step: 0, plain: false }).get(el);
  function xpGrid(scroll, tab) {
    const now = Date.now(), st = xpOf(scroll);
    if (st.tab !== tab) Object.assign(st, { tab, at: now, step: 0, plain: false, small: 0 });
    if (tab === "emoji") {
      // WhatsApp mieści tu o pół emotki za dużo. Zwężamy rzędy o parę procent, a układ zostaje jego.
      if (!st.small && xpSmall && !st.free) st.small = xpSmall; // tak było ostatnio: bez mrugnięcia dużymi emotkami
      xpSize(scroll, st.small || 1);
      const z = st.small || 1, wide = Number(scroll.style.getPropertyValue("--wak-xp-w")) || 1, width = scroll.clientWidth;
      const rows = xpRows(scroll, z, "span.emojik, img.emoji, [data-emoji]").slice(0, 12), end = Math.max(0, ...rows.map(xs => xs.at(-1))) / wide;
      xpColumns = Math.max(0, ...rows.map(xs => xs.length));
      if (!end) { xpBig(scroll, !!st.small); return; }
      if (st.small && xpColumns && xpColumns < 10) { st.small = 0; st.free = true; xpSmall = 0; xpSave(XP_SMALL, 0); xpBig(scroll, false); xpSize(scroll, 1); xpLater(120); return; } // ta wersja strony ma mniej emotek w rzędzie
      const need = end + 21, fit = Math.min(1, width / need);
      if (fit >= 0.86 || st.small) { xpBig(scroll, !!st.small); xpFit(scroll, Math.max(0.86, fit), 0); return; }
      // Rzędy zostały po dużo szerszej siatce: prosimy o nowe, a w ostateczności pokazujemy całe, choć mniejsze.
      // WhatsApp ma tu stałą liczbę emotek w rzędzie, za dużą na telefon. Mieścimy je wszystkie od razu, a same znaki powiększamy.
      st.small = Math.max(0.66, Number(fit.toFixed(4)));
      xpFit(scroll, 1, 0);
      xpSize(scroll, st.small);
      xpBig(scroll, true);
      if (!xpMetrics && xpSmall !== st.small) { xpSmall = st.small; xpSave(XP_SMALL, xpSmall); }
      return;
    }
    xpBig(scroll, false);
    if (tab !== "sticker") { xpSize(scroll, 1); xpFit(scroll, 1, 0); return; }
    const z = st.plain || !xpZoom ? 1 : xpZoom;
    xpSize(scroll, z);
    const { rows, big } = xpTileRows(scroll, z), full = rows.filter(xs => xs.length > 1), gap = xpPitch(full);
    if (!gap) return;
    const width = scroll.clientWidth * z, first = Math.min(...full.map(xs => xs[0])), last = Math.max(...full.map(xs => xs.at(-1)));
    xpColumns = Math.round((last - first) / gap) + 1;
    if (st.plain) { // zwykła wielkość: przynajmniej bez dziury z prawej strony
      const right = width - last - gap / 2, left = first - gap / 2;
      xpFit(scroll, 1, xpColumns >= 3 && right - left > 12 ? (right - left) / 2 : 0);
      return;
    }
    xpFit(scroll, 1, 0);
    if (!xpZoom) {
      const pitch = big > 50 ? Math.min(gap, big + 14) : gap; // „Ostatnie” potrafi rozciągnąć kolumny na całą szerokość
      if (pitch < 70 || pitch > 150) return; // nieznany układ: zostaje rozmiar WhatsAppa
      xpZoom = Math.min(1, Math.max(0.62, Number((width / (5 * pitch + 2 * Math.min(Math.max(0, first - gap / 2), 24) + 20)).toFixed(4)))); // zapas na pasek przewijania i odstęp z prawej
      xpSave(XP_ZOOM, xpZoom);
      xpSize(scroll, xpZoom);
      st.at = now;
      xpLater();
      return;
    }
    if (xpColumns >= 5) { xpGiveUps = 0; return; }
    if (full.length < 2) { st.at = now; return; } // za mało widać, żeby oceniać
    if (now - st.at < 700) { xpLater(); return; }
    st.at = now;
    if (++st.step === 1) { if (!xpTellWidth(scroll, scroll.clientWidth)) window.dispatchEvent(new Event("resize")); xpLater(300); }
    else if (st.step === 2) { // schowanie i pokazanie: strona mierzy się wtedy od nowa
      scroll.style.setProperty("display", "none", "important");
      setTimeout(() => scroll.style.removeProperty("display"), 40);
      xpLater();
    } else { st.plain = true; xpGiveUps++; xpSize(scroll, 1); xpLater(); }
  }
  /**
   * WhatsApp mierzy szerokość panelu raz, przy otwarciu, i liczy z niej kolumny w każdej zakładce. Naklejki mają szerszą siatkę niż emotki,
   * więc po zmianie zakładki trzeba mu podać nową. Szukamy tej liczby w stanie komponentów nad siatką i zmieniamy tylko ją.
   */
  let xpWidths = "";
  function xpTellWidth(scroll, width) {
    const key = Object.keys(scroll).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
    const known = [scroll.clientWidth, innerWidth, xpZoom ? innerWidth / xpZoom : 0, ...xpSeenWidths].filter(Boolean), fits = xpColumns >= 7 && detectActiveEmojiTab(scroll.closest(`[${XP}~="on"]`)) === "emoji" ? v => Math.floor((v + 21) / 44) === xpColumns : () => false; // z tej liczby wyszłoby dokładnie tyle kolumn, ile widać
    const like = v => Math.abs(v - width) > 1 && (known.some(k => Math.abs(k - v) <= 3) || fits(v));
    const found = [];
    let told = 0;
    for (let f = key && scroll[key], up = 0; f && up < 45; f = f.return, up++) {
      if (typeof f.type !== "function" && typeof f.type !== "object") continue;
      let hook = f.memoizedState;
      for (let n = 0; hook && typeof hook === "object" && "next" in hook && n < 40; hook = hook.next, n++) {
        const v = hook.memoizedState, set = hook.queue?.dispatch;
        if (v && typeof v === "object" && typeof v.current === "number" && v.current >= 200 && v.current <= 1200) found.push(up + ":" + Math.round(v.current) + "r");
        const size = typeof v === "number" ? v : v && typeof v === "object" && typeof v.width === "number" ? v.width : null;
        if (size === null || typeof set !== "function" || size < 200 || size > 1200) continue;
        found.push(up + ":" + Math.round(size) + (typeof v === "number" ? "" : "o"));
        if (!like(size)) continue;
        try { set(typeof v === "number" ? width : { ...v, width }); told++; } catch (_) {}
      }
    }
    xpWidths = "szerokości w stronie " + (found.join(" ") || (key ? "brak" : "bez dostępu")) + " → " + Math.round(width) + " (" + told + ")";
    return told > 0;
  }
  const xpSeenWidths = new Set();
  const XP_SMALL = "wak_xp_emoji";
  let xpSmall = (z => z >= 0.6 && z < 1 ? z : 0)(Number(xpRead(XP_SMALL, 0)));
  /**
   * Panel emotek dostaje w WhatsAppie stałą szerokość z komputera (573 px), więc zawsze wychodzi 12 w rzędzie.
   * Liczbę liczy jedna funkcja strony. Pilnujemy tylko, żeby nie dała więcej, niż mieści ekran. Bez niej zostaje zmniejszanie siatki.
   */
  const XP_METRICS = "WAWebEmojiPanelGridMetrics";
  let xpMetrics = false;
  function xpFitColumns() {
    if (xpMetrics || typeof window.require !== "function") return xpMetrics;
    try {
      const known = window.require("__debug")?.modulesMap;
      if (known && !known[XP_METRICS]) return false; // strona jeszcze jej nie wczytała
      const m = window.require(XP_METRICS), was = m?.getNumColumns, cell = m?.getEmojiPanelWidthForColumns?.(2) - m?.getEmojiPanelWidthForColumns?.(1);
      if (typeof was !== "function" || !(cell >= 24 && cell <= 80) || !(was(573) >= 1)) return false;
      const fit = function (width) { return Math.max(1, Math.min(was.apply(this, arguments), Math.floor((innerWidth - 28) / cell))); };
      m.getNumColumns = fit;
      xpMetrics = m.getNumColumns === fit;
      if (xpMetrics && xpSmall) { xpSmall = 0; xpSave(XP_SMALL, 0); }
    } catch (_) {}
    return xpMetrics;
  }
  const xpBig = (scroll, yes) => { if (scroll.hasAttribute("data-wak-xp-big") !== yes) scroll.toggleAttribute("data-wak-xp-big", yes); };
  const xpTabButtons = tabs => Array.from(tabs.querySelectorAll('button, [role="button"], [role="tab"], [role="radio"]')).filter(el => el.offsetWidth > 20 && !el.querySelector('button, [role="button"], [role="tab"], [role="radio"]'));
  /**
   * Siatka to jeden element dla wszystkich zakładek i zostaje na nim pomniejszenie z naklejek.
   * WhatsApp układał przez to 12 emotek w rzędzie. Zmieniamy je, zanim dostanie kliknięcie.
   */
  function xpSwitch(panel, e) {
    const scroll = panel.querySelector(`[${XP}="grid"]`), tabs = panel.querySelector(`[${XP}="tabs"]`);
    if (!scroll || !tabs) return;
    xpSeenWidths.add(scroll.clientWidth);
    const list = xpTabButtons(tabs);
    let to = list.length === 3 ? list.findIndex(el => el.contains(e.target)) : -1;
    if (to < 0 && e.isTrusted) { const away = e.clientX - innerWidth / 2; to = away < -30 ? 0 : away > 30 ? 2 : 1; }
    if (to < 0 || ["emoji", "gif", "sticker"][to] === detectActiveEmojiTab(panel)) return;
    xpFit(scroll, 1, 0);
    xpSize(scroll, to === 2 && xpZoom ? xpZoom : to === 0 && xpSmall ? xpSmall : 1);
    if (to !== 1) xpTellWidth(scroll, scroll.clientWidth);
  }
  /** Nowa kategoria albo zakładka to nowa siatka. Dostaje dobrą wielkość, zanim WhatsApp policzy kolumny. */
  function xpFresh(panel) {
    if (xpGiveUps >= 4) return;
    const scroll = panel.querySelector(`[${XP}="grid"]`), st = scroll && xpState.get(scroll);
    if (!st || st.tab !== "sticker" || !st.plain || !xpZoom) return;
    Object.assign(st, { at: Date.now(), step: 0, plain: false });
    xpFit(scroll, 1, 0);
    xpSize(scroll, xpZoom);
    xpLater();
  }
  let xpAgain = 0;
  /** Jedno sprawdzenie, czy siatka po zmianie wielkości ma pięć naklejek w rzędzie. */
  function xpLater(ms = 750) {
    clearTimeout(xpAgain);
    xpAgain = setTimeout(() => { const p = getActiveEmojiPanel(); if (p) xpDress(p); }, ms);
  }

  // Ostatnio wysłane emotki: tylko znaki i położenie na obrazku WhatsAppa, zapisane w telefonie.
  const xpSafe = url => /^url\(["']?(https:\/\/[\w.-]+\.whatsapp\.(com|net)\/|data:image\/)[^"')]*["']?\)$/.test(url);
  function xpEmojiOf(target) {
    const node = target.closest?.("[data-emoji], span.emojik, img.emoji") || target.querySelector?.("[data-emoji], span.emojik, img.emoji");
    if (!node) return null;
    const pic = node.matches("span.emojik, img.emoji") ? node : node.querySelector("span.emojik, img.emoji") || node;
    const sign = node.getAttribute("data-emoji") || node.closest("[data-emoji]")?.getAttribute("data-emoji") || pic.getAttribute("alt") || pic.textContent;
    if (!sign || sign.length > 24 || !/\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]\uFE0F?\u20E3/u.test(sign)) return null;
    const cs = getComputedStyle(pic), item = { e: sign };
    if (xpSafe(cs.backgroundImage) && pic.offsetWidth) item.s = [cs.backgroundImage, cs.backgroundPosition, cs.backgroundSize, pic.offsetWidth, pic.offsetHeight];
    return item;
  }
  function xpRemember(item) {
    const list = xpRead(XP_RECENT, []).filter(x => x && x.e !== item.e);
    xpSave(XP_RECENT, [item, ...list].slice(0, 16));
  }
  function xpRecent(parts, tab) {
    const { scroll } = parts;
    let box = scroll.querySelector(":scope > .wak-xp-recent");
    const list = tab === "emoji" && !xpHtml.classList.contains("wak-xp-search") ? xpRead(XP_RECENT, []) : [];
    const content = Array.from(scroll.children).filter(el => el !== box).sort((a, b) => b.offsetHeight - a.offsetHeight)[0];
    const native = content && Array.from(content.querySelectorAll("span, div")).slice(0, 60).some(el => !el.childElementCount && /^\s*(ostatni|recent)/i.test(el.textContent));
    if (!list.length || native || !content || content.offsetHeight < scroll.clientHeight) {
      if (box) { box.remove(); for (const el of scroll.children) el.style.removeProperty("margin-top"); }
      return;
    }
    if (!box) {
      if (scroll.scrollTop > 4) return; // nie przesuwamy tego, co ktoś właśnie ogląda
      box = document.createElement("section");
      box.className = "wak-xp-recent";
      box.append("Ostatnio wysłane", document.createElement("div"));
      box.addEventListener("mousedown", e => { e.preventDefault(); e.stopPropagation(); });
      box.addEventListener("click", e => {
        e.stopPropagation();
        const sign = e.target.closest("button")?.dataset.e, compose = getComposeBox();
        if (!sign || !compose) return;
        allowedFocusEl = compose;
        if (document.activeElement !== compose) { origFocus.call(compose, { preventScroll: true }); const s = getSelection(); s.selectAllChildren(compose); s.collapseToEnd(); }
        document.execCommand("insertText", false, sign);
      });
      // Pod paskiem kategorii WhatsApp liczy położenie bez naszego nagłówka, więc przy skoku chowamy go.
      scroll.append(box);
    }
    const key = list.map(x => x.e).join(" ");
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.lastElementChild.replaceChildren(...list.map(item => {
        const b = document.createElement("button"), s = Array.isArray(item.s) && xpSafe(String(item.s[0])) ? item.s : null;
        b.type = "button";
        b.dataset.e = item.e;
        b.setAttribute("aria-label", item.e);
        if (s) {
          const pic = document.createElement("i");
          Object.assign(pic.style, { display: "block", flex: "none", backgroundImage: s[0], backgroundPosition: s[1], backgroundSize: s[2], width: s[3] + "px", height: s[4] + "px" });
          b.append(pic);
        } else b.textContent = item.e;
        return b;
      }));
    }
    const room = box.offsetHeight + "px";
    if (content.style.getPropertyValue("margin-top") !== room) setImp(content, "margin-top", room);
  }

  function xpUndress(panel) {
    if (!panel) return;
    panel.removeAttribute(XP);
    panel.querySelectorAll(`[${XP}]`).forEach(el => el.removeAttribute(XP));
    panel.querySelectorAll(".wak-xp-top, .wak-xp-recent").forEach(el => el.remove());
  }

  let xpMissed = 0, xpTold = false, xpShapeTimer = 0;
  // Bezpiecznik: ułożony panel bez widocznych naklejek jest gorszy niż zwykły układ WhatsAppa.
  const xpOff = new WeakMap();
  let xpIllAt = 0, xpHeals = 0, xpSoon = 0;
  function xpIll(panel) {
    if (!panel.hasAttribute(XP) || xpHtml.classList.contains("wak-xp-search") || detectActiveEmojiTab(panel) === "gif") return false;
    const box = panel.getBoundingClientRect(), grid = panel.querySelector(`[${XP}="grid"]`), cat = panel.querySelector(`[${XP}="cat"]`);
    if (box.height < 150) return false;
    if (cat && Math.abs(cat.getBoundingClientRect().bottom - box.bottom) > 12) return true;
    if (!grid) return true;
    return !Array.from(grid.querySelectorAll('img, canvas, video, svg, [data-emoji], span, [role="button"], button')).some(el => {
      const at = el.getBoundingClientRect();
      return at.width > 14 && at.height > 10 && at.bottom > box.top + XP_TOP && at.top < box.bottom - XP_CAT;
    });
  }
  function xpHeal(panel) {
    if (!xpIll(panel)) { xpIllAt = 0; return; }
    xpIllAt ||= Date.now();
    if (Date.now() - xpIllAt < (xpHeals ? 2500 : 1300)) { // naklejki właśnie się wczytują: sprawdzamy często, czy siatka już jest
      clearTimeout(xpSoon);
      xpSoon = setTimeout(() => {
        const p = getActiveEmojiPanel();
        if (!p) return;
        // Stare znaczniki potrafią zgnieść pudełko nowej listy do zera i wtedy jej nie widać. Od zera i od razu, w jednej klatce.
        const list = p.querySelector(`[${XP}="grid"]`);
        if (xpIll(p) && !p.matches(":active") && (!list || !list.scrollTop && list.scrollHeight <= list.clientHeight + 20)) xpUndress(p);
        xpDress(p);
        p.querySelector(`[${XP}="grid"]`)?.dispatchEvent(new Event("scroll"));
        xpHeal(p);
      }, 90);
      return;
    }
    xpIllAt = 0;
    console.log("[WAk Panel] pusty panel, próba " + (xpHeals + 1) + "\n" + xpShape(panel));
    xpUndress(panel);
    if (++xpHeals < 3) { xpDress(panel); return; } // jeszcze raz, od zera
    xpHeals = 0;
    xpOff.set(panel, detectActiveEmojiTab(panel));
    xpNote(panel, detectActiveEmojiTab(panel), "oddany WhatsAppowi · pusta siatka");
  }
  function xpDress(panel) {
    if (xpOff.has(panel)) {
      if (xpOff.get(panel) === detectActiveEmojiTab(panel)) return;
      xpOff.delete(panel);
    }
    const parts = xpParts(panel);
    if (!parts) {
      if (panel.hasAttribute(XP)) xpUndress(panel);
      xpMissed ||= Date.now();
      if (!xpTold && Date.now() - xpMissed > 1500) {
        xpTold = true;
        xpNote(panel, detectActiveEmojiTab(panel), "nieułożony");
        console.log("[WAk Panel] " + window.__wakPanelNote);
      }
      return;
    }
    xpMissed = 0;
    // Stary układ traktował środek siatki jak kolejne paski i ściskał naklejki w jedną kolumnę.
    const old = [...EMOJI_DATA_ATTRS.slice(1), "data-wak-mef-erow", "data-wak-mef-ewide", "data-wak-mef-noscroll"];
    panel.querySelectorAll(old.map(a => `[${a}]`).join()).forEach(el => old.forEach(a => el.removeAttribute(a)));
    const { tabs, scroll, cat, search } = parts, keep = new Set([tabs, cat, search, scroll]), ways = new Set();
    for (const part of [tabs, cat, search, scroll]) for (let el = part?.parentElement; el && el !== panel; el = el.parentElement) if (!keep.has(el)) ways.add(el);
    panel.querySelectorAll(`[${XP}]`).forEach(el => { if (!keep.has(el) && !ways.has(el)) el.removeAttribute(XP); });
    xpMark(panel, "on" + (cat ? " cat" : "") + (scroll?.contains(search) ? " in" : ""));
    ways.forEach(el => xpMark(el, "way"));
    xpMark(tabs, "tabs");
    xpMark(cat, "cat");
    xpMark(search, "search");
    xpMark(scroll, "grid");
    const tab = detectActiveEmojiTab(panel), top = xpTop(panel);
    if (top.dataset.tab !== tab) top.dataset.tab = tab;
    window.__wakPanelNote = "ułożony · " + tab + " · naklejki x" + (xpZoom || 1) + " · wycofane " + xpGiveUps + (xpMetrics ? " · kolumny z ekranu" : "") + (cat ? "" : " · bez kategorii") + (scroll ? "" : " · bez siatki");
    xpShapeTimer ||= setTimeout(() => { xpShapeTimer = 0; if (panel.isConnected && panel.hasAttribute(XP)) xpNote(panel, detectActiveEmojiTab(panel), window.__wakPanelNote.split("\n")[0] + " · w rzędzie " + xpColumns + (xpWidths ? " · " + xpWidths : "")); }, 1200);
    if (!scroll) return;
    xpGrid(scroll, tab);
    xpRecent(parts, tab);
  }

  window.addEventListener("click", e => {
    const panel = e.target?.closest?.('[data-wak-xp~="on"]');
    if (!panel || e.target.closest(".wak-xp-top, .wak-xp-recent")) return;
    if (e.target.closest('[data-wak-xp="cat"]')) { // skok do kategorii
      xpFresh(panel);
      const box = panel.querySelector(".wak-xp-recent");
      if (box) { for (const el of box.parentElement.children) el.style.removeProperty("margin-top"); box.remove(); }
      return;
    }
    if (e.target.closest('[data-wak-xp="tabs"]')) { xpSwitch(panel, e); return; }
    if (e.target.closest('[data-wak-xp="search"]')) return;
    const item = xpEmojiOf(e.target);
    if (item) xpRemember(item);
  }, true);

  let xpGoneAt = 0;
  setInterval(() => {
    if (document.hidden) return;
    const shown = getActiveEmojiPanel();
    if (shown) {
      xpGoneAt = 0;
      xpHeal(shown);
      if (xpHtml.classList.contains("wak-xp-search") && Date.now() - xpSearchAt > 1500 && !isKbdOpen() && !isSearchingNow()) xpEndSearch(false);
      return;
    }
    xpIllAt = xpHeals = 0;
    if (!window.__wakEmojiTall && !xpHtml.classList.contains("wak-xp-search")) return;
    xpGoneAt ||= Date.now();
    if (Date.now() - xpGoneAt < 900 || searchHandoffInFlight) return; // na czas otwierania klawiatury panel znika i wraca
    xpGoneAt = 0;
    xpHtml.classList.remove("wak-xp-search");
    xpTall(false);
  }, 300);

  let lastScanAt = 0, laterScan = 0, domChanged = true;
  /** Otwarty panel, edytor albo wyszukiwanie: wtedy liczy się każda klatka. */
  const busyNow = () => !!activeEditorEl || !!activeSuggestEl || searchHandoffInFlight || isSearchingNow() || Date.now() < emojiPrepinUntil ||
    document.documentElement.classList.contains("wak-emoji-open") || !!getActiveEmojiPanel();
  /** Zmiany na stronie: pierwsza od razu, następne zbiorczo. Pełne szukanie w każdej klatce zacinało telefon. */
  function scanAfterChange() {
    domChanged = true;
    const rest = 150 - (performance.now() - lastScanAt);
    if (rest <= 0 || busyNow()) scheduleScan();
    else laterScan ||= setTimeout(() => { laterScan = 0; scheduleScan(); }, rest);
  }

  function runScan() {
    lastScanAt = performance.now();
    domChanged = false;
    neutralizeConflictingV68Css();
    ensureBridgeMounted();
    syncVhVar();

    protectChatMessagesFromEmojiHijack();
    purgeV68MediaEditorInterference();
    syncFullscreenViewer();

    const editorOpen = syncMediaEditor();
    if (editorOpen) {
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    syncStickerSuggestionPopover();

    const panel = getActiveEmojiPanel();
    const kbd = isKbdOpen();
    const searching = isSearchingNow();
    document.documentElement.classList.toggle("wak-mef-searching", !!(searching && (kbd || searchHandoffInFlight)));

    if (panel) {
      if (panel.hasAttribute("data-wak-mef-prepin")) panel.removeAttribute("data-wak-mef-prepin");
      stabilizeEmojiPanel(panel, false);
      if (searching) {
        const inp = searchInputEl && panel.contains(searchInputEl) ? searchInputEl : findSearchInputInPanel(panel);
        if (inp) {
          if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
          if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && inp.readOnly) inp.readOnly = false;
        }
      }
    } else {
      if (Date.now() > emojiPrepinUntil) {
        document.querySelectorAll('[data-wak-mef-prepin="1"]').forEach(el => el.removeAttribute("data-wak-mef-prepin"));
      }
      if (!searchHandoffInFlight && !kbd) {
        searchActiveUntil = 0;
        searchInputEl = null;
      }
    }
  }

  function scheduleScan() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        runScan();
      } catch (e) {
        console.error("[WAk MEF v9]", e);
      }
    });
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mefV9Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditorEl && isVisible(activeEditorEl)) {
        const openModal = document.querySelector('[data-animate-modal-popup="true"]');
        if (openModal && isVisible(openModal)) {
          return typeof prevBack === "function" ? prevBack() : false;
        }
        const { closeBtn } = findEditorButtons(activeEditorEl);
        if (closeBtn) clickNativeBtn(closeBtn);
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 140);
        return true;
      }

      if (activeSuggestEl && isVisible(activeSuggestEl)) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 80);
        return true;
      }

      if (searchHandoffInFlight || document.activeElement === kbdBridge) {
        cancelSearchHandoff();
        keepKbdBridgeFocusUntil = 0;
        try { kbdBridge.blur(); } catch (_) {}
      }

      if (document.documentElement.classList.contains("wak-mef-viewer-open")) {
        const xBtn =
          document.querySelector('[data-icon="x-viewer"]') ||
          Array.from(document.querySelectorAll('[data-icon="x"], [data-icon="x-alt"], button[aria-label="Zamknij" i], button[aria-label="Close" i]'))
            .map(n => n.closest('button, [role="button"]') || n)
            .find(b => isVisible(b) && !b.closest("#side") && !b.closest("#main") && !b.closest("#wak-con-panel") && b.getBoundingClientRect().top < 140);
        if (xBtn) clickNativeBtn(xBtn);
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 100);
        return true;
      }

      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__mefV9Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // === ZDARZENIA ===

  let edTouchX = 0;
  let edTouchY = 0;

  // Po powrocie z systemowego wyboru plików Androida: zablokuj niechcianą klawiaturę i szybko wyłap edytor!
  // Raz na wybór pliku. Zdarzenie „focus” zgłasza też każde pole, a nie tylko okno: przez 25 s po użyciu spinacza zabierało to
  // kursor z pola pisania i walczyło ze skryptem, który go oddaje. Tysiące takich rund zatykały zegary strony i WAk stawał.
  let pickerOpen = false;
  function onReturnFromFilePicker(e) {
    if (e && e.target !== window && e.target !== document) return;
    if (!pickerOpen || Date.now() > expectingMediaEditorUntil) return;
    pickerOpen = false;
    blockEditorCaptionFocusUntil = Date.now() + 1800;
    blockComposeAutoFocusUntil = Date.now() + 1800;
    const act = document.activeElement;
    if (act && act !== document.body && (act.isContentEditable || act.tagName === "INPUT" || act.tagName === "TEXTAREA")) {
      try { act.blur(); } catch (_) {}
    }
    [40, 120, 260, 480, 800, 1250, 1800].forEach(ms => setTimeout(runScan, ms));
  }

  window.addEventListener("focus", onReturnFromFilePicker, true);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) onReturnFromFilePicker();
  }, true);

  window.addEventListener("touchstart", e => {
    kbdToEmojiTouch = null;
    searchTapPending = null;
    if (!e.touches || e.touches.length !== 1) return;
    const touch = e.touches[0];
    edTouchX = touch.clientX;
    edTouchY = touch.clientY;

    const t = e.target;
    if (!t || !t.closest) return;

    // 1. Tapnięcie pozycji w menu spinacza (Dokument / Zdjęcia i filmy / Kamera / Audio) -> oczekuj powrotu z pliku
    if (t.closest('[data-wak-attach-menu="1"]')) {
      expectingMediaEditorUntil = Date.now() + 25000;
      pickerOpen = true;
      return;
    }

    // 2. Tapnięcie pola "Dodaj opis" WEWNĄTRZ edytora mediów -> natychmiast odblokuj klawiaturę!
    if (activeEditorEl && activeEditorEl.contains(t)) {
      const cap = t.closest('[contenteditable="true"], [role="textbox"], input, textarea');
      if (cap) {
        blockEditorCaptionFocusUntil = 0;
        allowedFocusEl = cap;
      }
      return;
    }

    // 3. Kliknięcie czatu na liście -> blokuj auto-fokus klawiatury
    if (t.closest('#pane-side [role="listitem"], #pane-side [role="row"]')) {
      blockComposeAutoFocusUntil = Date.now() + 1100;
      allowedFocusEl = null;
      return;
    }

    // 4. Tapnięcie ikonki buźki w stopce
    const footerBtn = t.closest('#main footer button, #main footer [role="button"]');
    if (footerBtn && isFooterEmojiTrigger(footerBtn)) {
      if (!getActiveEmojiPanel()) {
        blockSearchAutoFocusUntil = Date.now() + 1400;
        blockComposeAutoFocusUntil = Date.now() + 1400;
        emojiPrepinUntil = Date.now() + 1400;
        allowedFocusEl = null;

        if (isKbdOpen()) {
          kbdToEmojiTouch = { x: touch.clientX, y: touch.clientY, btn: footerBtn, time: Date.now() };
          const compose = getComposeBox();
          if (compose) {
            compose.setAttribute("inputmode", "none");
            compose.dataset.wakEmojiLock = "1";
          }
        }
      } else {
        cancelSearchHandoff();
        keepKbdBridgeFocusUntil = 0;
        blockSearchAutoFocusUntil = 0;
        blockComposeAutoFocusUntil = 0;
        searchActiveUntil = 0;
        searchInputEl = null;
        document.documentElement.classList.remove("wak-mef-searching");
      }
      return;
    }

    // 5. Tapnięcie pola "Wpisz wiadomość" -> natychmiast odblokuj klawiaturę!
    const composeTap = t.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
    if (composeTap) {
      cancelKbdToEmoji();
      cancelSearchHandoff();
      keepKbdBridgeFocusUntil = 0;
      blockSearchAutoFocusUntil = 0;
      blockComposeAutoFocusUntil = 0;
      blockEditorCaptionFocusUntil = 0;
      allowedFocusEl = composeTap;
      searchActiveUntil = 0;
      searchInputEl = null;
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    // 6. Tapnięcie wewnątrz panelu emotek / naklejek
    const panel = getActiveEmojiPanel();
    if (panel && panel.contains(t)) {
      blockComposeAutoFocusUntil = 0;
      const inp = findSearchInputFromTarget(t, panel);
      if (inp) {
        blockSearchAutoFocusUntil = 0;
        if (!isKbdOpen()) {
          searchTapPending = { x: touch.clientX, y: touch.clientY, tab: detectActiveEmojiTab(panel), time: Date.now() };
        } else {
          allowedFocusEl = inp;
          searchInputEl = inp;
          searchActiveUntil = Date.now() + 25000;
          inp.removeAttribute("inputmode");
          if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
        }
      } else {
        cancelSearchHandoff();
        keepKbdBridgeFocusUntil = 0;
        searchActiveUntil = 0;
        searchInputEl = null;
        document.documentElement.classList.remove("wak-mef-searching");
        holdSearchFocus();
      }
    }
  }, { capture: true, passive: true });

  /** Po dotknięciu kategorii, zakładki albo naklejki WhatsApp sam ustawia kursor w szukaniu i wyskakiwała klawiatura. */
  function holdSearchFocus() {
    if (isKbdOpen()) return;
    blockSearchAutoFocusUntil = Date.now() + 1500;
    allowedFocusEl = null;
  }
  document.addEventListener("focusin", e => {
    const box = e.target;
    if (Date.now() >= blockSearchAutoFocusUntil || box === allowedFocusEl || box === kbdBridge || !/^(INPUT|TEXTAREA)$/.test(box?.tagName || "") || !box.closest('[data-wak-emoji-panel="1"]')) return;
    box.blur();
  }, true);

  window.addEventListener("touchend", e => {
    if (kbdToEmojiTouch && e.changedTouches && e.changedTouches.length === 1) {
      const ct = e.changedTouches[0];
      const info = kbdToEmojiTouch;
      kbdToEmojiTouch = null;
      if (Math.hypot(ct.clientX - info.x, ct.clientY - info.y) <= 18 && Date.now() - info.time < 550) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openEmojiCleanlyFromKeyboard(info.btn);
        return;
      }
    }

    if (searchTapPending && e.changedTouches && e.changedTouches.length === 1) {
      const ct = e.changedTouches[0];
      const info = searchTapPending;
      searchTapPending = null;
      if (Math.hypot(ct.clientX - info.x, ct.clientY - info.y) <= 18 && Date.now() - info.time < 550) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startKeyboardHandoffForSearch(info.tab);
        return;
      }
    }

    if (!activeEditorEl || !isVisible(activeEditorEl)) return;
    if (!e.changedTouches || e.changedTouches.length !== 1) return;
    const ct = e.changedTouches[0];
    if (Math.hypot(ct.clientX - edTouchX, ct.clientY - edTouchY) > 14) return;
    handleEditorTapFallback(ct.clientX, ct.clientY, e.target);
  }, { capture: true, passive: false });

  window.addEventListener("touchcancel", () => {
    kbdToEmojiTouch = null;
    searchTapPending = null;
  }, { capture: true, passive: true });

  window.addEventListener("click", e => {
    const t = e.target;
    if (!t || !t.closest) return;

    if (activeEditorEl && isVisible(activeEditorEl)) {
      if (handleEditorTapFallback(e.clientX, e.clientY, t)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
    }

    const panel = getActiveEmojiPanel();
    if (!panel || !panel.contains(t)) return;

    const inp = findSearchInputFromTarget(t, panel);
    if (inp) {
      blockSearchAutoFocusUntil = 0;
      blockComposeAutoFocusUntil = 0;
      if (!isKbdOpen() && !searchHandoffInFlight) {
        e.preventDefault();
        e.stopImmediatePropagation();
        startKeyboardHandoffForSearch(detectActiveEmojiTab(panel));
      } else {
        allowedFocusEl = inp;
        searchInputEl = inp;
        searchActiveUntil = Date.now() + 25000;
        inp.removeAttribute("inputmode");
        if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
        if (document.activeElement !== inp) {
          try { origFocus.call(inp, { preventScroll: true }); } catch (_) { try { origFocus.call(inp); } catch (__) {} }
        }
      }
      return;
    }

    if (!t.closest(".wak-xp-top")) holdSearchFocus();

    [25, 100, 220].forEach(ms => setTimeout(() => {
      protectChatMessagesFromEmojiHijack();
      purgeV68MediaEditorInterference();
      const p = getActiveEmojiPanel();
      if (p) stabilizeEmojiPanel(p, true);
    }, ms));
  }, true);

  document.addEventListener("input", e => {
    const panel = getActiveEmojiPanel();
    if (panel && e.target && panel.contains(e.target)) {
      searchInputEl = e.target;
      searchActiveUntil = Date.now() + 25000;
    }
  }, true);

  let emojiScrollRaf = 0;
  document.addEventListener("scroll", e => {
    const panel = getActiveEmojiPanel();
    if (!panel || !e.target) return;
    if (e.target === panel || panel.contains(e.target)) {
      if (!emojiScrollRaf) {
        emojiScrollRaf = requestAnimationFrame(() => {
          emojiScrollRaf = 0;
          const p = getActiveEmojiPanel();
          if (p) stabilizeEmojiPanel(p, true);
        });
      }
    }
  }, true);

  window.addEventListener("resize", e => {
    syncVhVar();
    if (!getActiveEmojiPanel()) {
      document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    }
    if (isSearchingNow()) {
      try { e.stopImmediatePropagation(); } catch (_) {}
      scheduleScan();
      setTimeout(scheduleScan, 120);
      return;
    }
    scheduleScan();
    setTimeout(scheduleScan, 110);
  }, true);

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", e => {
      syncVhVar();
      if (!getActiveEmojiPanel()) {
        document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
      }
      if (isSearchingNow()) {
        try { e.stopImmediatePropagation(); } catch (_) {}
        scheduleScan();
        setTimeout(scheduleScan, 120);
        return;
      }
      scheduleScan();
      setTimeout(scheduleScan, 110);
    }, true);
  }

  const observer = new MutationObserver(mutations => {
    protectChatMessagesFromEmojiHijack();
    purgeV68MediaEditorInterference();

    const activePanel = getActiveEmojiPanel();
    let emojiDomChanged = false;
    let sawNewMedia = false;

    for (const m of mutations) {
      if (activePanel && m.target && (m.target === activePanel || activePanel.contains(m.target))) {
        emojiDomChanged = true;
      }
      if (m.addedNodes && m.addedNodes.length > 0) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (containsRealMediaEditor(node)) {
            immunizeFromV68Emoji(node, true);
            sawNewMedia = true;
          } else if (!activePanel && Date.now() < emojiPrepinUntil) {
            prepinFreshEmojiShell(node);
          }
        }
      }
    }

    if (sawNewMedia) {
      syncMediaEditor();
    }

    if (emojiDomChanged && activePanel && !emojiMutRaf) {
      emojiMutRaf = requestAnimationFrame(() => {
        emojiMutRaf = 0;
        const p = getActiveEmojiPanel();
        if (p) stabilizeEmojiPanel(p, true);
      });
    }

    scanAfterChange();
  });

  window.__wakFixDiag = () => {
    const panel = getActiveEmojiPanel();
    const rStr = el => {
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return `${el.tagName}#${el.id || ""} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`;
    };
    let edDetails = "null";
    if (activeEditorEl) {
      const { sendBtn, closeBtn } = findEditorButtons(activeEditorEl);
      const vid = activeEditorEl.querySelector("video");
      const cvs = activeEditorEl.querySelector("canvas");
      edDetails = {
        rect: rStr(activeEditorEl),
        op: getComputedStyle(activeEditorEl).opacity,
        vis: getComputedStyle(activeEditorEl).visibility,
        video: rStr(vid),
        canvas: rStr(cvs),
        sendBtn: rStr(sendBtn),
        closeBtn: rStr(closeBtn),
        ancs: document.querySelectorAll('[data-wak-mef-anc="1"]').length
      };
    }
    const info = {
      ver: "MEF-v9",
      vw: window.innerWidth,
      vh: getVh(),
      maxVh,
      kbd: isKbdOpen(),
      tilePx: getComputedStyle(document.documentElement).getPropertyValue("--wak-mef-tile").trim(),
      editor: edDetails,
      suggest: rStr(activeSuggestEl),
      viewerOpen: document.documentElement.classList.contains("wak-mef-viewer-open"),
      emojiPanel: rStr(panel),
      emojiTab: detectActiveEmojiTab(panel),
      fullEmojiRows: panel ? panel.querySelectorAll('[data-wak-mef-erow="1"]').length : 0,
      searching: isSearchingNow(),
      htmlEmojiOpen: document.documentElement.classList.contains("wak-emoji-open")
    };
    console.log("[WAk MEF v9 Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    neutralizeConflictingV68Css();
    ensureBridgeMounted();
    syncVhVar();
    hookBackButton();
    observer.observe(document.body, { childList: true, subtree: true });
    for (const n of ["touchend", "click", "focusin"]) window.addEventListener(n, () => { domChanged = true; }, { capture: true, passive: true });
    let tries = 0;
    const early = setInterval(() => { if (xpFitColumns() || ++tries > 300) clearInterval(early); }, 1000);
    window.addEventListener("touchstart", e => { if (!xpMetrics && e.target instanceof Element && e.target.closest("#main footer")) xpFitColumns(); }, { capture: true, passive: true });
    setInterval(() => { if (document.hidden) return; if (domChanged || performance.now() - lastScanAt > 2400 || busyNow()) runScan(); }, 400);
    runScan();
    console.log("[WAk Media & Emoji Fix v9] Aktywny!");
  }

  start();
})();
