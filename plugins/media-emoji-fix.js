(() => {
  if (window.__wakMediaEmojiFixV7) return;
  window.__wakMediaEmojiFixV7 = true;
  window.__wakMediaEmojiFixV6 = true;
  window.__wakMediaEmojiFixV5 = true;
  window.__wakMediaEmojiFixV4 = true;
  window.__wakMediaEmojiFixV3 = true;
  window.__wakMediaEmojiFixV2 = true;
  window.__wakMediaEmojiFixV1 = true;

  const STYLE_ID = "wak-media-emoji-fix-v7-style";
  [
    "wak-media-emoji-fix-v1-style",
    "wak-media-emoji-fix-v2-style",
    "wak-media-emoji-fix-v3-style",
    "wak-media-emoji-fix-v4-style",
    "wak-media-emoji-fix-v5-style",
    "wak-media-emoji-fix-v6-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  // Wyczyść stare znaczniki po v1–v6
  document.documentElement.classList.remove("wak-mef-editor-open", "wak-mef-viewer-open", "wak-mef-searching");
  [
    "data-wak-mef-editor", "data-wak-mef-portal", "data-wak-mef-close",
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
    if (!v68Style || v68Style.dataset.wakMefPatched === "7") return;
    let css = v68Style.textContent || "";

    css = css.replace(
      /[^{}]*(?:data-wak-emoji-gridrow|data-wak-media-editor|data-wak-media-portal|wak-media-editor-open)[^{}]*\{[^{}]*\}/gs,
      ""
    );

    css = css.replace(
      /\[data-wak-emoji-closing="1"\](?!:not\(\[data-wak-mef-notemoji="1"\]\))/g,
      '[data-wak-emoji-closing="1"]:not([data-wak-mef-notemoji="1"])'
    );

    v68Style.textContent = css;
    v68Style.dataset.wakMefPatched = "7";
  }

  // =========================================================================
  // 0.5. CHIRURGICZNA BLOKADA NIECHCIANEGO AUTO-FOKUSA
  //      (zdejmuje się natychmiast w touchstart, gdy sam dotkniesz pole!)
  // =========================================================================
  if (!window.__wakMefOrigFocus) {
    window.__wakMefOrigFocus = HTMLElement.prototype.focus;
  }
  const origFocus = window.__wakMefOrigFocus;
  let blockSearchAutoFocusUntil = 0;
  let blockComposeAutoFocusUntil = 0;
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
       1. EKRAN PODGLĄDU I WYSYŁANIA ZDJĘĆ / FILMÓW / DOKUMENTÓW (100vw x 100vh)
       ===================================================================== */
    html.wak-v62.wak-mef-on [data-wak-mef-portal="1"] {
      transform: none !important;
      left: 0 !important;
      top: 0 !important;
      right: auto !important;
      bottom: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      margin: 0 !important;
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
      padding: 0 !important;
      transform: none !important;
      background-color: #0b141a !important;
      z-index: 9800 !important;
      display: flex !important;
      flex-direction: column !important;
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

    /* Wrapper kolumny pionowej wewnątrz edytora (zapobiega ucinaniu zielonego przycisku Wyślij u dołu!) */
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [data-wak-mef-edflex="1"] {
      display: flex !important;
      flex-direction: column !important;
      flex: 1 1 0% !important;
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }

    /* Górny pasek edytora (X, Przytnij, Naklejki, Rysuj, Tekst, HD, GIF) */
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [data-wak-mef-edtop="1"] {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
    }

    /* Środkowa scena podglądu zdjęcia / wideo / dokumentu — dopasowuje się między górnym i dolnym paskiem */
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [data-wak-mef-edstage="1"] {
      flex: 1 1 0% !important;
      height: 0 !important;
      min-height: 0 !important;
      max-height: var(--wak-mef-stage-maxh, 100%) !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow: hidden !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [data-wak-mef-edstage="1"] > div {
      max-width: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
    }

    /* Dolny pasek: Dodaj opis + miniatury + zielony przycisk Wyślij — ZAWSZE w całości nad paskiem Androida! */
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] [data-wak-mef-edbot="1"] {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      padding-bottom: 10px !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] video,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] img,
    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] canvas {
      max-width: 100% !important;
      max-height: 100% !important;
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

    /* Ukryty mostek klawiatury dla płynnego otwarcia wyszukiwarki naklejek/emotek bez zamykania panelu */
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
    "margin", "padding", "transform", "z-index", "background-color", "display", "flex-direction"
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
  let activeCloseEl = null;
  let activeSuggestEl = null;
  let editorResizeFiredFor = null;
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
    const emojiH = h < 520 ? Math.max(178, Math.min(242, h - 112)) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
    document.documentElement.style.setProperty("--wak-mef-emoji-h", `${emojiH}px`);

    const tilePx = Math.max(30, Math.floor((vw - 10) / 9));
    const scale = tilePx < 41 ? Math.max(0.78, Number(((tilePx - 2) / 40).toFixed(2))) : 1;
    document.documentElement.style.setProperty("--wak-mef-tile", `${tilePx}px`);
    document.documentElement.style.setProperty("--wak-mef-escale", String(scale));

    const footer = document.querySelector("#main footer");
    const suggestBottom = footer ? Math.max(60, Math.round(h - footer.getBoundingClientRect().top + 6)) : 68;
    document.documentElement.style.setProperty("--wak-mef-suggest-bottom", `${suggestBottom}px`);
  }

  function invokeReactClick(btn) {
    if (!btn || !btn.isConnected) return false;
    let cur = btn;
    for (let i = 0; i < 4 && cur; i++, cur = cur.parentElement) {
      const propKey = Object.keys(cur).find(k => k.startsWith("__reactProps$"));
      if (propKey && cur[propKey] && typeof cur[propKey].onClick === "function") {
        try {
          cur[propKey].onClick({
            preventDefault() {},
            stopPropagation() {},
            currentTarget: cur,
            target: btn,
            nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true })
          });
          return true;
        } catch (err) {
          console.warn("[WAk MEF v7] React onClick fallback:", err);
        }
      }
    }
    try { btn.click(); } catch (_) {}
    return true;
  }

  // =========================================================================
  // 1. OCHRONA LISTY WIADOMOŚCI W #main + ROZRÓŻNIENIE PANELU EMOTEK OD EDYTORA MEDIÓW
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

  // KRYTYCZNA FUNKCJA: Rozpoznaje, czy kontener zawiera prawdziwy edytor wysyłania mediów (wideo/zdjęcie/dokument).
  // Dzięki temu przycisk "GIF" na pasku edycji wideo NIGDY nie zmyli wykrywania panelu emotek!
  function containsRealMediaEditor(el) {
    if (!el || !el.isConnected || !el.querySelector) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="hd"]')) {
      return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    if (txt.includes("brak dostępnego podglądu") || txt.includes("no preview available") || txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption")) {
      return true;
    }
    const sendBtn = Array.from(el.querySelectorAll('button, [role="button"]')).find(isPreviewSendBtn);
    return !!sendBtn;
  }

  function isOrContainsExpressionsPanel(el) {
    if (!el || !el.isConnected) return false;
    if (isElementPartOfChatMessages(el)) return false;
    if (el.getAttribute("data-wak-mef-notemoji") === "1") return false;
    // NAJWAŻNIEJSZE: Edytor mediów (który ma przycisk GIF na wideo albo ikonkę buźki przy "Dodaj opis") NIE JEST panelem emotek!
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

  function stripFalseEmojiMarksFromEl(el) {
    if (!el || !el.isConnected) return;
    if (el.getAttribute("data-wak-mef-notemoji") !== "1") el.setAttribute("data-wak-mef-notemoji", "1");
    if (el.getAttribute("data-wak-emoji-closing") !== "1") el.setAttribute("data-wak-emoji-closing", "1");

    el.classList.remove("wak-emoji-panel");
    EMOJI_DATA_ATTRS.forEach(a => {
      if (el.hasAttribute(a)) el.removeAttribute(a);
    });
    EMOJI_INLINE_PROPS.forEach(p => {
      if (el.style.getPropertyValue(p)) el.style.removeProperty(p);
    });

    const innerSel = EMOJI_DATA_ATTRS.map(a => `[${a}]`).join(", ");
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
      if (isElementPartOfChatMessages(el) || containsRealMediaEditor(el)) {
        stripFalseEmojiMarksFromEl(el);
      }
    });

    main.querySelectorAll('[data-wak-emoji-body="1"], [data-wak-emoji-shell="1"], [data-wak-emoji-stage="1"], [data-wak-emoji-wrap="1"]').forEach(el => {
      if (footer && footer.contains(el)) return;
      stripFalseEmojiMarksFromEl(el);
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

    const candidates = document.querySelectorAll('div, section, [role="dialog"], [role="application"]');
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
  // 3. EKRAN PODGLĄDU I WYSYŁANIA ZDJĘĆ / FILMÓW / DOKUMENTÓW (KOMPLETNA NAPRAWA!)
  // =========================================================================

  function purgeV68MediaEditorInterference() {
    document.querySelectorAll('[data-wak-media-editor="1"]').forEach(el => {
      el.removeAttribute("data-wak-media-editor");
      if (isOrContainsExpressionsPanel(el)) {
        const h = getVh();
        const emojiH = h < 520 ? Math.max(178, Math.min(242, h - 112)) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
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
      } else if (el !== activeEditorEl) {
        EDITOR_PROPS.forEach(p => el.style.removeProperty(p));
      }
    });
    document.querySelectorAll('[data-wak-media-portal="1"]').forEach(el => {
      el.removeAttribute("data-wak-media-portal");
      if (!activeEditorEl || !el.contains(activeEditorEl)) {
        ["transform", "left", "top", "right", "bottom"].forEach(p => el.style.removeProperty(p));
      }
    });
    if (!activeEditorEl) {
      document.documentElement.classList.remove("wak-media-editor-open");
    }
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

  function hasPreviewSignals(el) {
    if (!el || !el.isConnected) return false;
    if (isOrContainsExpressionsPanel(el)) return false;
    if (hasPreviewMediaOrTools(el)) return true;
    const txt = (el.textContent || "").toLowerCase();
    return (
      txt.includes("dodaj podpis") ||
      txt.includes("dodaj opis") ||
      txt.includes("add a caption") ||
      !!el.querySelector('[data-icon*="send"]')
    );
  }

  function findPreviewAnchor() {
    // 1. Po przycisku Wyślij spoza #main footer
    const sendCandidates = document.querySelectorAll(
      '[data-icon*="send"], button[aria-label*="Wyślij" i], [role="button"][aria-label*="Wyślij" i], button[aria-label*="Send" i], [role="button"][aria-label*="Send" i]'
    );
    for (const node of sendCandidates) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!isPreviewSendBtn(btn) || !isVisible(btn)) continue;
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
      if (!isVisible(btn)) continue;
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
    if (explicit && isVisible(explicit) && !explicit.querySelector("#side")) {
      return { anchor: explicit, hasSend: false };
    }

    // 4. Tekst "Brak dostępnego podglądu"
    const allSpans = document.querySelectorAll("span, div");
    for (const el of allSpans) {
      if (el.childElementCount > 2) continue;
      if (el.closest("#side") || el.closest("#wak-con-panel") || isElementPartOfChatMessages(el)) continue;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t === "brak dostępnego podglądu" || t === "no preview available") {
        if (isVisible(el)) return { anchor: el, hasSend: false };
      }
    }
    return null;
  }

  function findMediaEditorContainer() {
    const found = findPreviewAnchor();
    if (!found) return null;

    const vh = getVh();
    let cur = found.anchor;
    let bestFull = null;     // Kontener zawierający ZARÓWNO media/narzędzia, JAK I dolny pasek Wyślij!
    let bestFallback = null; // Zapasowy (np. zanim wideo/obrazek się wyrenderuje w 1. klatce)

    for (let depth = 0; depth < 20 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.id === "side" || cur.id === "main") break;
      if (cur.querySelector("#side") || cur.querySelector("#main")) break;
      if (cur.querySelector('.message-in, .message-out, [data-pre-plain-text], [data-testid="conversation-panel-messages"]')) break;
      if (isOrContainsExpressionsPanel(cur)) break;

      const r = cur.getBoundingClientRect();
      const bigEnough = r.height >= Math.min(280, vh * 0.48) && r.width >= 90;

      // Jeśli już mamy PEŁNY edytor w prawej kolumnie (ma już podgląd/narzędzia!),
      // a rodzic wciąga puste lewe kolumny (bez wideo/obrazka/paska narzędzi) -> ZATRZYMAJ SIĘ na prawej kolumnie!
      if (bestFull) {
        const br = bestFull.getBoundingClientRect();
        const jumpedLeft = br.left >= 36 && r.left < 24 && r.width > br.width + 50;
        if (jumpedLeft) {
          const leftSibs = Array.from(cur.children).filter(ch => {
            if (ch === bestFull || ch.contains(bestFull)) return false;
            const sr = ch.getBoundingClientRect();
            return sr.width >= 30 && sr.height >= vh * 0.4 && sr.right <= br.left + 16;
          });
          const leftHasNoMediaOrTools = leftSibs.length > 0 && leftSibs.every(s => !hasPreviewMediaOrTools(s));
          if (leftHasNoMediaOrTools) break;
        }
      }

      if (bigEnough && hasPreviewSignals(cur)) {
        if (hasPreviewMediaOrTools(cur)) {
          bestFull = cur;
        } else {
          bestFallback = cur;
        }
      }
      cur = cur.parentElement;
    }

    return bestFull || bestFallback;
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

  // Inteligentne ułożenie pionowe wewnątrz edytora: góra (pasek narzędzi) + środek (wideo/zdjęcie flex:1) + dół (Dodaj opis + Wyślij NIGDY nie ucięte!)
  function fitMediaEditorVerticalLayout(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    // 1. Zjedź po jednoelementowych wrapperach w dół do faktycznej kolumny pionowej (top / stage / bottom)
    let cur = editor;
    for (let depth = 0; depth < 7 && cur; depth++) {
      const visKids = Array.from(cur.children).filter(ch => {
        if (ch.nodeType !== 1 || ch.tagName === "SCRIPT" || ch.tagName === "STYLE") return false;
        if (ch.getAttribute("data-wak-mef-spacer") === "1") return false;
        return getComputedStyle(ch).display !== "none";
      });

      if (visKids.length === 1) {
        const only = visKids[0];
        if (only.getAttribute("data-wak-mef-edflex") !== "1") only.setAttribute("data-wak-mef-edflex", "1");
        cur = only;
        continue;
      }

      if (visKids.length >= 2) {
        if (cur !== editor && cur.getAttribute("data-wak-mef-edflex") !== "1") {
          cur.setAttribute("data-wak-mef-edflex", "1");
        }

        // Rozpoznaj role poszczególnych pasów pionowych: góra (narzędzia), środek (podgląd), dół (podpis + Wyślij)
        let stageEl = null;
        let topHeightSum = 0;
        let botHeightSum = 0;

        visKids.forEach(kid => {
          const hasSend = Array.from(kid.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn);
          const hasCaption = !!kid.querySelector('[contenteditable="true"], [role="textbox"]') || (kid.textContent || "").toLowerCase().includes("dodaj opis") || (kid.textContent || "").toLowerCase().includes("dodaj podpis");
          const hasMedia = !!kid.querySelector("video, canvas") || Array.from(kid.querySelectorAll("img")).some(im => im.getBoundingClientRect().height >= 64) || (kid.textContent || "").toLowerCase().includes("brak dostępnego podglądu");
          const hasTopTools = !!kid.querySelector('[data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="hd"], [data-icon="x"], [data-icon="x-alt"]');
          const kr = kid.getBoundingClientRect();

          if ((hasSend || hasCaption) && !hasMedia) {
            kid.setAttribute("data-wak-mef-edbot", "1");
            kid.removeAttribute("data-wak-mef-edstage");
            kid.removeAttribute("data-wak-mef-edtop");
            botHeightSum += Math.max(44, Math.min(200, Math.round(kr.height || 80)));
          } else if (hasTopTools && !hasMedia && !hasSend && kr.height <= 110) {
            kid.setAttribute("data-wak-mef-edtop", "1");
            kid.removeAttribute("data-wak-mef-edstage");
            kid.removeAttribute("data-wak-mef-edbot");
            topHeightSum += Math.max(44, Math.min(96, Math.round(kr.height || 56)));
          } else if (hasMedia || (!hasSend && !hasCaption && !hasTopTools)) {
            stageEl = kid;
            kid.setAttribute("data-wak-mef-edstage", "1");
            kid.removeAttribute("data-wak-mef-edtop");
            kid.removeAttribute("data-wak-mef-edbot");
          }
        });

        // Zabezpieczenie: oblicz maksymalną bezpieczną wysokość dla sceny podglądu, żeby dół z Wyślij ZAWSZE się zmieścił!
        if (stageEl) {
          const safeStageMax = Math.max(180, vh - Math.max(52, topHeightSum) - Math.max(135, botHeightSum) - 16);
          editor.style.setProperty("--wak-mef-stage-maxh", `${safeStageMax}px`);
        }
        break;
      }
      break;
    }

    // 2. Dodatkowa kontrola: jeśli przycisk Wyślij mimo wszystko schodzi poniżej dolnej krawędzi ekranu, ściśnij scenę!
    const { sendBtn } = findEditorButtons(editor);
    if (sendBtn) {
      const sr = sendBtn.getBoundingClientRect();
      if (sr.bottom > vh - 6) {
        const overflow = Math.ceil(sr.bottom - (vh - 10));
        const stage = editor.querySelector('[data-wak-mef-edstage="1"]');
        if (stage) {
          const curStageH = stage.getBoundingClientRect().height || (vh - 200);
          const nextMax = Math.max(140, Math.round(curStageH - overflow - 6));
          editor.style.setProperty("--wak-mef-stage-maxh", `${nextMax}px`);
        }
      }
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

  function neutralizeEditorAncestors(el) {
    let p = el ? el.parentElement : null;
    while (p && p !== document.body && p.id !== "app") {
      if (p.id === "side" || p.querySelector("#side")) break;
      const cs = getComputedStyle(p);
      const hasTransform = cs.transform && cs.transform !== "none";
      const hasFilter = cs.filter && cs.filter !== "none";
      const hasOffset = (cs.position === "fixed" || cs.position === "absolute") && ((parseFloat(cs.left) || 0) !== 0 || (parseFloat(cs.top) || 0) !== 0);
      if (hasTransform || hasFilter || hasOffset) {
        if (p.getAttribute("data-wak-mef-portal") !== "1") p.setAttribute("data-wak-mef-portal", "1");
        setImp(p, "transform", "none");
        setImp(p, "left", "0px");
        setImp(p, "top", "0px");
        setImp(p, "right", "auto");
        setImp(p, "bottom", "auto");
      }
      p = p.parentElement;
    }
  }

  function clearMediaEditor() {
    const wasOpen = !!activeEditorEl;
    if (activeEditorEl) {
      activeEditorEl.removeAttribute("data-wak-mef-editor");
      activeEditorEl.style.removeProperty("--wak-mef-stage-maxh");
      EDITOR_PROPS.forEach(prop => activeEditorEl.style.removeProperty(prop));
      activeEditorEl = null;
      editorResizeFiredFor = null;
    }
    if (activeCloseEl) {
      activeCloseEl.removeAttribute("data-wak-mef-close");
      activeCloseEl = null;
    }
    document.querySelectorAll("[data-wak-mef-portal]").forEach(el => {
      el.removeAttribute("data-wak-mef-portal");
      ["transform", "left", "top", "right", "bottom"].forEach(prop => el.style.removeProperty(prop));
    });
    ["data-wak-mef-spacer", "data-wak-mef-passthrough", "data-wak-mef-edflex", "data-wak-mef-edtop", "data-wak-mef-edstage", "data-wak-mef-edbot"].forEach(a => {
      document.querySelectorAll(`[${a}]`).forEach(el => el.removeAttribute(a));
    });
    document.documentElement.classList.remove("wak-mef-editor-open");

    if (wasOpen) {
      blockComposeAutoFocusUntil = Date.now() + 900;
      setTimeout(() => {
        try { window.dispatchEvent(new Event("resize")); } catch (_) {}
      }, 60);
    }
  }

  function syncMediaEditor() {
    let editor = findMediaEditorContainer();

    // Jeśli wcześniej mieliśmy mniejszy kontener (np. bez <video>), a teraz jest pełniejszy kontener -> przełącz na pełniejszy!
    if (!editor && activeEditorEl && activeEditorEl.isConnected && isVisible(activeEditorEl) && !isOrContainsExpressionsPanel(activeEditorEl)) {
      const stillHasSend = Array.from(activeEditorEl.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn);
      if (stillHasSend || hasPreviewSignals(activeEditorEl)) editor = activeEditorEl;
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
    }

    editor.setAttribute("data-wak-mef-editor", "1");
    document.documentElement.classList.add("wak-mef-editor-open");

    neutralizeEditorAncestors(editor);

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();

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
    setImp(editor, "z-index", "9800");

    const rect = editor.getBoundingClientRect();
    if (Math.abs(rect.left) > 2) {
      setImp(editor, "left", `${Math.round(-rect.left)}px`);
      setImp(editor, "right", "auto");
    }
    if (Math.abs(rect.top) > 2) {
      setImp(editor, "top", `${Math.round(-rect.top)}px`);
      setImp(editor, "bottom", "auto");
    }

    // Ukryj puste lewe kolumny bez mediów i bez przycisków
    Array.from(editor.children).forEach(ch => {
      const r = ch.getBoundingClientRect();
      if (r.height >= vh * 0.45 && r.width >= 35 && r.width <= vw * 0.65 && r.left <= 20) {
        const hasContent =
          (ch.textContent || "").trim().length > 0 ||
          !!ch.querySelector("img, video, canvas, svg, input, textarea, [contenteditable='true'], button, [role='button']");
        if (!hasContent) ch.setAttribute("data-wak-mef-spacer", "1");
      }
    });

    // Ułóż pionowo: górny pasek narzędzi + środkowy podgląd zdjęcia/filmu + dolny pasek z całym Wyślij!
    fitMediaEditorVerticalLayout(editor, vw, vh);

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
    if (sendBtn) unblockButtonHitArea(sendBtn);
    const captionBox = editor.querySelector('[contenteditable="true"], [role="textbox"]');
    if (captionBox) unblockButtonHitArea(captionBox);

    // Jednorazowe przeliczenie canvas/video przez WA Web po rozszerzeniu z 40% do 100vw
    if (editorResizeFiredFor !== editor) {
      editorResizeFiredFor = editor;
      setTimeout(() => {
        if (activeEditorEl === editor && editor.isConnected) {
          try { window.dispatchEvent(new Event("resize")); } catch (_) {}
          fitMediaEditorVerticalLayout(editor, window.innerWidth || vw, getVh());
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
        invokeReactClick(closeBtn);
        setTimeout(scheduleScan, 150);
        return true;
      }
      return false;
    }

    if (sendBtn && pointInRectWithPad(clientX, clientY, sendBtn.getBoundingClientRect(), 10)) {
      unblockButtonHitArea(sendBtn);
      if (target !== sendBtn && !sendBtn.contains(target)) {
        lastFallbackClickAt = now;
        invokeReactClick(sendBtn);
        setTimeout(scheduleScan, 180);
        return true;
      }
    }

    return false;
  }

  // =========================================================================
  // 4. PANEL EMOTEK / NAKLEJEK — 9 KOLUMN + PŁYNNE SZUKANIE Z KLAWIATURĄ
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
      if (!isVisible(inp)) continue;
      const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy")) return "sticker";
      if (ph.includes("gif")) return "gif";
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
      icon.includes("send") || icon.includes("ptt") || icon.includes("mic")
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
    return Array.from(footer.querySelectorAll('button, [role="button"]')).find(isFooterEmojiTrigger) || null;
  }

  function clickTabInsidePanelReact(panel, tabType) {
    if (!panel || tabType === "emoji") return;
    const btns = Array.from(panel.querySelectorAll('button, [role="button"], [role="tab"]'));
    const target = btns.find(b => {
      const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "") + " " + (b.textContent || "")).toLowerCase();
      const icon = b.querySelector("[data-icon]") ? (b.querySelector("[data-icon]").getAttribute("data-icon") || "").toLowerCase() : "";
      if (tabType === "sticker") return lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("sticker");
      if (tabType === "gif") return lbl.trim() === "gif" || lbl.includes("gif") || icon.includes("gif");
      return false;
    });
    if (target) invokeReactClick(target);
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

      if (triggerBtn && triggerBtn.isConnected) invokeReactClick(triggerBtn);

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

  // Przejście Szukaj emotikonów/naklejek -> Klawiatura uruchamiane bezpośrednio w touchend (zaufany gest, 0 odbić!)
  function startKeyboardHandoffForSearch(wantedTab) {
    cancelKbdToEmoji();
    cancelSearchHandoff();
    ensureBridgeMounted();

    blockSearchAutoFocusUntil = 0;
    blockComposeAutoFocusUntil = 0;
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
      if (!triggerBtn) return;

      emojiPrepinUntil = Date.now() + 500;
      invokeReactClick(triggerBtn);

      setTimeout(() => {
        const panel = getActiveEmojiPanel();
        if (!panel) return;
        if (wantedTab !== "emoji") {
          clickTabInsidePanelReact(panel, wantedTab);
          setTimeout(() => focusRealSearchInput(), 85);
        } else {
          focusRealSearchInput();
        }
      }, 110);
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

  function runScan() {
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
        console.error("[WAk MEF v7]", e);
      }
    });
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mefV7Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditorEl && isVisible(activeEditorEl)) {
        const openModal = document.querySelector('[data-animate-modal-popup="true"]');
        if (openModal && isVisible(openModal)) {
          return typeof prevBack === "function" ? prevBack() : false;
        }
        const { closeBtn } = findEditorButtons(activeEditorEl);
        if (closeBtn) invokeReactClick(closeBtn);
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
        try { kbdBridge.blur(); } catch (_) {}
      }

      if (document.documentElement.classList.contains("wak-mef-viewer-open")) {
        const xBtn =
          document.querySelector('[data-icon="x-viewer"]') ||
          Array.from(document.querySelectorAll('[data-icon="x"], [data-icon="x-alt"], button[aria-label="Zamknij" i], button[aria-label="Close" i]'))
            .map(n => n.closest('button, [role="button"]') || n)
            .find(b => isVisible(b) && !b.closest("#side") && !b.closest("#main") && !b.closest("#wak-con-panel") && b.getBoundingClientRect().top < 140);
        if (xBtn) invokeReactClick(xBtn);
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 100);
        return true;
      }

      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__mefV7Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // === ZDARZENIA ===

  let edTouchX = 0;
  let edTouchY = 0;

  window.addEventListener("touchstart", e => {
    kbdToEmojiTouch = null;
    searchTapPending = null;
    if (!e.touches || e.touches.length !== 1) return;
    const touch = e.touches[0];
    edTouchX = touch.clientX;
    edTouchY = touch.clientY;

    const t = e.target;
    if (!t || !t.closest) return;

    if (t.closest('#pane-side [role="listitem"], #pane-side [role="row"]')) {
      blockComposeAutoFocusUntil = Date.now() + 1100;
      allowedFocusEl = null;
      return;
    }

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
        blockSearchAutoFocusUntil = 0;
        blockComposeAutoFocusUntil = 0;
        searchActiveUntil = 0;
        searchInputEl = null;
        document.documentElement.classList.remove("wak-mef-searching");
      }
      return;
    }

    const composeTap = t.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
    if (composeTap) {
      cancelKbdToEmoji();
      cancelSearchHandoff();
      blockSearchAutoFocusUntil = 0;
      blockComposeAutoFocusUntil = 0;
      allowedFocusEl = composeTap;
      searchActiveUntil = 0;
      searchInputEl = null;
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    const panel = getActiveEmojiPanel();
    if (panel && panel.contains(t)) {
      blockComposeAutoFocusUntil = 0;
      const inp = findSearchInputFromTarget(t, panel);
      if (inp) {
        blockSearchAutoFocusUntil = 0;
        if (!isKbdOpen()) {
          // Przejmij tapnięcie wyszukiwarki w touchend, żeby klawiatura otworzyła się stabilnie bez zamykania panelu!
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
        searchActiveUntil = 0;
        searchInputEl = null;
        document.documentElement.classList.remove("wak-mef-searching");
      }
    }
  }, { capture: true, passive: true });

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

    if (t.closest('[data-wak-emoji-bottombar="1"], [role="tab"]')) {
      blockSearchAutoFocusUntil = Date.now() + 650;
      allowedFocusEl = null;
    }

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

    for (const m of mutations) {
      if (activePanel && m.target && (m.target === activePanel || activePanel.contains(m.target))) {
        emojiDomChanged = true;
      }
      if (m.addedNodes && m.addedNodes.length > 0) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (!activePanel && Date.now() < emojiPrepinUntil) {
            prepinFreshEmojiShell(node);
          }
        }
      }
    }

    if (emojiDomChanged && activePanel && !emojiMutRaf) {
      emojiMutRaf = requestAnimationFrame(() => {
        emojiMutRaf = 0;
        const p = getActiveEmojiPanel();
        if (p) stabilizeEmojiPanel(p, true);
      });
    }

    scheduleScan();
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
      const stage = activeEditorEl.querySelector('[data-wak-mef-edstage="1"]');
      edDetails = {
        rect: rStr(activeEditorEl),
        video: rStr(vid),
        canvas: rStr(cvs),
        stage: rStr(stage),
        sendBtn: rStr(sendBtn),
        closeBtn: rStr(closeBtn),
        kids: activeEditorEl.children.length
      };
    }
    const info = {
      ver: "MEF-v7",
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
    console.log("[WAk MEF v7 Diag]", info);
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
    setInterval(runScan, 400);
    runScan();
    console.log("[WAk Media & Emoji Fix v7] Aktywny!");
  }

  start();
})();
