(() => {
  if (window.__wakVideoSendFixV5) return;
  window.__wakVideoSendFixV5 = true;
  window.__wakVideoSendFixV4 = true;
  window.__wakVideoSendFixV3 = true;
  window.__wakVideoSendFixV2 = true;
  window.__wakVideoSendFixV1 = true;

  const STYLE_ID = "wak-video-send-fix-v5-style";
  [
    "wak-video-send-fix-v1-style",
    "wak-video-send-fix-v2-style",
    "wak-video-send-fix-v3-style",
    "wak-video-send-fix-v4-style",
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
    "data-wak-vsf-top", "data-wak-vsf-vcol", "data-wak-vsf-spacer", "data-wak-vsf-pass"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  // Wyłącz konfliktujące reguły edytora mediów z media-emoji-fix.js (emotki/naklejki zostają w 100% nietknięte!)
  function neutralizeMefEditorCss() {
    document.querySelectorAll('style[id^="wak-media-emoji-fix-"]').forEach(st => {
      if (st.dataset.wakVsfPatched === "5") return;
      const raw = st.textContent || "";
      const cleaned = raw.replace(
        /[^{}]*(?:data-wak-mef-editor|data-wak-mef-anc|data-wak-mef-edcol|data-wak-mef-edhide|data-wak-mef-close|data-wak-mef-spacer|wak-mef-editor-open)[^{}]*\{[^{}]*\}/gs,
        ""
      );
      if (cleaned !== raw) st.textContent = cleaned;
      st.dataset.wakVsfPatched = "5";
    });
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

    /* Główny kontener ekranu wysyłania filmu / zdjęcia / dokumentu — dokładnie 0,0 -> 100vw x 100vh */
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
      display: flex !important;
      flex-direction: column !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] * {
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
      -webkit-tap-highlight-color: transparent !important;
    }

    /* Pionowe wrappery po drodze do sceny (flex: 1 1 0%, ZERO stałego height: 100% wypychającego Wyślij!) */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-vcol="1"] {
      order: 2 !important;
      display: flex !important;
      flex-direction: column !important;
      flex: 1 1 0% !important;
      width: 100% !important;
      max-width: 100% !important;
      height: 0 !important;
      min-height: 0 !important;
      max-height: 100% !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-top: 0 !important;
      padding-bottom: 0 !important;
      overflow: hidden !important;
    }

    /* 1. Górny pasek (X + narzędzia edycji) — kompaktowy u samej góry */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-top="1"] {
      order: 1 !important;
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      height: auto !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-top: 4px !important;
      padding-bottom: 4px !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      z-index: 12 !important;
    }

    /* 2. Środkowa scena podglądu (wideo / zdjęcie / dokument) — zajmuje TYLKO wolne miejsce między górą a dołem */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-stage="1"] {
      order: 2 !important;
      flex: 1 1 0% !important;
      height: 0 !important;
      min-height: 0 !important;
      max-height: var(--wak-vsf-stage-h, 100%) !important;
      width: 100% !important;
      max-width: 100% !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-top: 4px !important;
      padding-bottom: 4px !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      position: relative !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-stage="1"] > div {
      max-width: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] video,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] canvas,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-stage="1"] img {
      max-width: 100% !important;
      max-height: var(--wak-vsf-media-h, 52vh) !important;
      width: auto !important;
      height: auto !important;
      object-fit: contain !important;
      margin: 0 auto !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] video {
      background-color: #000 !important;
      border-radius: 8px !important;
    }

    /* 3. Pole "Dodaj opis" — kompaktowo zaraz pod podglądem */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-caption="1"] {
      order: 3 !important;
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      height: auto !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-top: 4px !important;
      padding-bottom: 4px !important;
      z-index: 14 !important;
    }

    /* 4. Pasek z miniaturą, "+" i zielonym przyciskiem Wyślij — ZAWSZE w całości nad dolną krawędzią! */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-sendbar="1"] {
      order: 4 !important;
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      height: auto !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin-top: 0 !important;
      margin-bottom: 0 !important;
      padding-top: 6px !important;
      padding-bottom: 12px !important;
      overflow: visible !important;
      z-index: 16 !important;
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

    /* Zewnętrzny przycisk X (tylko jeśli znajduje się poza kontenerem edytora) */
    html.wak-v62.wak-vsf-on [data-wak-vsf-close="1"] {
      position: fixed !important;
      left: 10px !important;
      top: 12px !important;
      right: auto !important;
      bottom: auto !important;
      z-index: 9980 !important;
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

  let activeEditor = null;
  let activeCloseBtn = null;
  let loggedForEditor = null;
  let resizedForEditor = null;
  let maxVh = window.innerHeight || 720;
  let lastVh = 0;
  let scanRaf = 0;
  let lastFallbackTapAt = 0;
  let expectingPickerUntil = 0;

  function isInChatMode() {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-list") || cl.contains("wak-mode-login") || cl.contains("wak-mode-info")) return false;
    return cl.contains("wak-mode-chat") || !!document.getElementById("main");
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

  function syncVhVars() {
    const vh = getVh();
    if (vh !== lastVh) {
      lastVh = vh;
      document.documentElement.style.setProperty("--wak-vsf-vh", `${vh}px`);
    }
    const kbd = isKbdOpen();
    const stageH = Math.max(120, vh - (kbd ? 160 : 235));
    const mediaH = Math.max(105, stageH - 16);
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

  function findGlobalPreviewSendBtn() {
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
    return null;
  }

  function isFullscreenReceivedViewer(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return true;
    const hasSend = Array.from(el.querySelectorAll('button, [role="button"], [data-icon*="send"]')).some(b => isEditorSendBtn(b, false));
    const hasCaption = !!el.querySelector('[contenteditable="true"], [role="textbox"]');
    if (hasSend || hasCaption) return false;
    return !!el.querySelector('[data-icon*="download"], [data-icon*="forward"]');
  }

  function hasEditorMediaOrTools(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"], [data-icon*="hd"]')) {
      return true;
    }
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
    if (el.querySelector('[contenteditable="true"], [role="textbox"]')) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption");
  }

  function hasEditorBottom(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('button, [role="button"], [data-icon*="send"]')).some(b => isEditorSendBtn(b, true))) return true;
    return hasCaptionBox(el);
  }

  // Znajdź konkretny główny element podglądu (największe <video>, <canvas>, duży <img> lub tekst "Brak dostępnego podglądu")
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

  function findEditorAnchor() {
    const videos = document.querySelectorAll("video");
    for (const vid of videos) {
      if (isInIgnoredZone(vid) || getComputedStyle(vid).display === "none") continue;
      const parentCheck = vid.parentElement && vid.parentElement.parentElement && vid.parentElement.parentElement.parentElement;
      if (parentCheck && isFullscreenReceivedViewer(parentCheck)) continue;
      return { anchor: vid, kind: "video" };
    }

    const sendBtn = findGlobalPreviewSendBtn();
    if (sendBtn) return { anchor: sendBtn, kind: "send" };

    const toolNodes = document.querySelectorAll(
      '[data-icon*="crop"], [data-icon*="undo"], [data-icon*="rotate"], [data-icon*="hd"], button[aria-label*="Przytnij" i], button[aria-label*="Crop" i]'
    );
    for (const node of toolNodes) {
      const btn = node.closest('button, [role="button"]') || node;
      if (isInIgnoredZone(btn) || getComputedStyle(btn).display === "none") continue;
      return { anchor: btn, kind: "tool" };
    }

    const spans = document.querySelectorAll("span, div");
    for (const el of spans) {
      if (el.childElementCount > 2 || isInIgnoredZone(el)) continue;
      const t = (el.textContent || "").trim().toLowerCase();
      if (t === "brak dostępnego podglądu" || t === "no preview available") {
        if (getComputedStyle(el).display !== "none") return { anchor: el, kind: "doc" };
      }
    }
    return null;
  }

  function findSendEditorRoot() {
    if (!isInChatMode()) return null;

    const found = findEditorAnchor();
    if (!found) return null;

    const vw = window.innerWidth || 384;
    const vh = getVh();
    let cur = found.anchor;
    let bestHighest = null;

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

      if (bestHighest && hasEditorMediaOrTools(bestHighest) && hasEditorBottom(bestHighest)) {
        const br = bestHighest.getBoundingClientRect();
        const r = cur.getBoundingClientRect();
        if (br.left >= 36 && r.left < 20 && r.width > br.width + 50) {
          const leftSibs = Array.from(cur.children).filter(ch => {
            if (ch === bestHighest || ch.contains(bestHighest)) return false;
            const sr = ch.getBoundingClientRect();
            return sr.width >= 30 && sr.height >= vh * 0.4 && sr.right <= br.left + 16;
          });
          const allLeftEmpty = leftSibs.length > 0 && leftSibs.every(s => !hasEditorMediaOrTools(s) && !hasEditorBottom(s));
          if (allLeftEmpty) break;
        }
      }

      if (cur.tagName !== "SPAN" && (hasEditorMediaOrTools(cur) || hasEditorBottom(cur))) {
        const r = cur.getBoundingClientRect();
        if (r.height >= Math.min(240, vh * 0.4) || r.width >= vw * 0.45) {
          bestHighest = cur;
        }
      }
      cur = cur.parentElement;
    }

    if (!bestHighest) return null;
    if (bestHighest.tagName === "HEADER" || bestHighest.tagName === "NAV") return null;
    if (isFullscreenReceivedViewer(bestHighest)) return null;
    const confirmed = hasEditorMediaOrTools(bestHighest) || hasCaptionBox(bestHighest) || !!bestHighest.querySelector('[data-icon*="send"]');
    return confirmed ? bestHighest : null;
  }

  function isRealSmallCloseBtn(b) {
    if (!isVisible(b)) return false;
    const r = b.getBoundingClientRect();
    // NIGDY nie łap pełnoekranowego kontenera 384x750 jako przycisku X!
    if (r.width > 96 || r.height > 96) return false;
    if (r.top < 0 || r.top > 160) return false;
    return true;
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

  function breakAllContainingBlocksAndLeftColumns(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    editor.classList.remove("wak-pane-hide", "wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit", "wak-emoji-panel");
    editor.setAttribute("data-wak-vsf-editor", "1");
    editor.setAttribute("data-wak-media-editor", "1");
    editor.setAttribute("data-wak-mef-notemoji", "1");
    editor.setAttribute("data-wak-emoji-closing", "1");
    editor.removeAttribute("data-wak-emoji-panel");
    editor.removeAttribute("data-wak-mef-editor");

    editor.querySelectorAll('[data-wak-emoji-panel="1"], [data-wak-emoji-body="1"], [data-wak-emoji-shell="1"], [data-wak-mef-editor="1"]').forEach(el => {
      el.removeAttribute("data-wak-emoji-panel");
      el.removeAttribute("data-wak-emoji-body");
      el.removeAttribute("data-wak-emoji-shell");
      el.removeAttribute("data-wak-mef-editor");
      el.classList.remove("wak-emoji-panel");
    });

    let p = editor.parentElement;
    let child = editor;
    while (p && p !== document.documentElement) {
      p.classList.remove("wak-pane-hide");
      if (p.getAttribute("data-wak-vsf-anc") !== "1") p.setAttribute("data-wak-vsf-anc", "1");
      if (p !== document.body && p.id !== "app") {
        if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
        if (p.getAttribute("data-wak-emoji-closing") !== "1") p.setAttribute("data-wak-emoji-closing", "1");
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

  function directChildOf(parent, descendant) {
    if (!parent || !descendant || !parent.contains(descendant) || parent === descendant) return null;
    let cur = descendant;
    while (cur && cur.parentElement && cur.parentElement !== parent) {
      cur = cur.parentElement;
    }
    return cur && cur.parentElement === parent ? cur : null;
  }

  function findLCA(a, b, stopEl) {
    if (!a || !b) return null;
    const set = new Set();
    let cur = a;
    while (cur) {
      set.add(cur);
      if (cur === stopEl) break;
      cur = cur.parentElement;
    }
    cur = b;
    while (cur) {
      if (set.has(cur)) return cur;
      if (cur === stopEl) break;
      cur = cur.parentElement;
    }
    return null;
  }

  function clearRoleAttrs(el) {
    ["data-wak-vsf-top", "data-wak-vsf-stage", "data-wak-vsf-caption", "data-wak-vsf-sendbar", "data-wak-vsf-vcol"].forEach(a => el.removeAttribute(a));
  }

  // ODDOLNY (LCA) UKŁAD PIONOWY — ZAWSZE znajduje exact `stage`, `caption`, `top` i `sendbar`
  // bez względu na głębokość wrapperów (koniec z stage:0, cap:0 i uciętym Wyślij na y=734!)
  function layoutEditorVertically(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    const mediaEl = findPrimaryMediaElement(editor);
    const captionEl = findPrimaryCaptionElement(editor);
    const { sendBtn, closeBtn } = findCloseAndSendButtons(editor);

    // 1. Wyznacz wszystkie węzły rozgałęzienia (LCA) dzielące media od (caption, sendBtn, closeBtn)
    const splitNodes = new Set();
    const otherAnchors = [captionEl, sendBtn, closeBtn].filter(el => el && editor.contains(el));
    if (mediaEl) {
      otherAnchors.forEach(anc => {
        const lca = findLCA(mediaEl, anc, editor);
        if (lca && editor.contains(lca)) splitNodes.add(lca);
      });
    }

    // 2. Zbuduj ścieżkę od najniższego LCA zawierającego media w górę do `editor`
    let lowestSplit = null;
    if (mediaEl && splitNodes.size > 0) {
      let cur = mediaEl.parentElement;
      while (cur && editor.contains(cur)) {
        if (splitNodes.has(cur)) {
          lowestSplit = cur;
          break;
        }
        if (cur === editor) break;
        cur = cur.parentElement;
      }
    }

    if (mediaEl && lowestSplit) {
      // Idź od `lowestSplit` w górę do `editor`, układając każdy poziom po roli dzieci!
      let level = lowestSplit;
      let isLowest = true;
      let guard = 0;

      while (level && editor.contains(level) && guard++ < 16) {
        if (level !== editor) {
          clearRoleAttrs(level);
          level.setAttribute("data-wak-vsf-vcol", "1");
        }

        const mediaBranch = directChildOf(level, mediaEl);
        const capBranch = captionEl ? directChildOf(level, captionEl) : null;
        const sendBranch = sendBtn ? directChildOf(level, sendBtn) : null;
        const closeBranch = closeBtn ? directChildOf(level, closeBtn) : null;

        const visKids = Array.from(level.children).filter(ch => ch.nodeType === 1 && ch.tagName !== "SCRIPT" && ch.tagName !== "STYLE" && getComputedStyle(ch).display !== "none");

        if (visKids.length >= 2 && mediaBranch) {
          visKids.forEach(kid => {
            if (kid === mediaBranch) {
              clearRoleAttrs(kid);
              if (isLowest) {
                kid.setAttribute("data-wak-vsf-stage", "1");
              } else {
                kid.setAttribute("data-wak-vsf-vcol", "1");
              }
              return;
            }
            clearRoleAttrs(kid);
            if (kid === sendBranch) {
              kid.setAttribute("data-wak-vsf-sendbar", "1");
            } else if (kid === capBranch) {
              kid.setAttribute("data-wak-vsf-caption", "1");
            } else if (kid === closeBranch || !!kid.querySelector('[data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="hd"], [data-icon="x"], [data-icon="x-alt"]')) {
              kid.setAttribute("data-wak-vsf-top", "1");
            } else if (hasEditorBottom(kid)) {
              kid.setAttribute("data-wak-vsf-sendbar", "1");
            } else {
              // Jeśli pusty kolumnowy spacer obok w poziomie -> schowaj, inaczej kompaktowy pasek
              const kr = kid.getBoundingClientRect();
              const isEmpty = (kid.textContent || "").trim().length === 0 && !kid.querySelector("video, canvas, img, svg, button, [role='button'], input, [contenteditable='true']");
              if (isEmpty && kr.height >= vh * 0.35) {
                kid.setAttribute("data-wak-vsf-spacer", "1");
              } else {
                kid.setAttribute("data-wak-vsf-top", "1");
              }
            }
          });
          isLowest = false;
        }

        if (level === editor) break;
        level = level.parentElement;
      }
    }

    // 3. Policz dokładną wysokość górnego i dolnych pasków oraz dopasuj --wak-vsf-stage-h i --wak-vsf-media-h!
    const topEls = Array.from(editor.querySelectorAll('[data-wak-vsf-top="1"]'));
    const capEls = Array.from(editor.querySelectorAll('[data-wak-vsf-caption="1"]'));
    const sendEls = Array.from(editor.querySelectorAll('[data-wak-vsf-sendbar="1"]'));

    const topH = topEls.reduce((sum, el) => sum + Math.max(40, Math.min(100, Math.round(el.getBoundingClientRect().height || 52))), 0);
    const capH = capEls.reduce((sum, el) => sum + Math.max(48, Math.min(100, Math.round(el.getBoundingClientRect().height || 60))), 0);
    const sendH = sendEls.reduce((sum, el) => sum + Math.max(66, Math.min(130, Math.round(el.getBoundingClientRect().height || 82))), 0);

    const reservedChrome = Math.max(52, topH) + Math.max(56, capH) + Math.max(82, sendH) + 18;
    const safeStage = Math.max(130, vh - reservedChrome);
    const safeMedia = Math.max(115, safeStage - 14);
    editor.style.setProperty("--wak-vsf-stage-h", `${safeStage}px`);
    editor.style.setProperty("--wak-vsf-media-h", `${safeMedia}px`);

    // 4. Twardy bezpiecznik po przeliczeniu layoutu: jeśli zielony przycisk Wyślij nadal dotyka dolnej krawędzi -> dociśnij media jeszcze bardziej!
    if (sendBtn && isVisible(sendBtn)) {
      const sr = sendBtn.getBoundingClientRect();
      if (sr.bottom > vh - 8) {
        const overflow = Math.ceil(sr.bottom - (vh - 14));
        const nextStage = Math.max(100, safeStage - overflow);
        editor.style.setProperty("--wak-vsf-stage-h", `${nextStage}px`);
        editor.style.setProperty("--wak-vsf-media-h", `${Math.max(90, nextStage - 14)}px`);
      }
    }
  }

  function unblockHitTarget(btn) {
    if (!btn || !isVisible(btn)) return;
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
        if (b.getAttribute("data-wak-vsf-pass") !== "1") b.setAttribute("data-wak-vsf-pass", "1");
      }
    }
  }

  function clearEditor() {
    if (activeEditor) {
      activeEditor.removeAttribute("data-wak-vsf-editor");
      activeEditor.removeAttribute("data-wak-media-editor");
      activeEditor.removeAttribute("data-wak-mef-notemoji");
      activeEditor.removeAttribute("data-wak-emoji-closing");
      ["--wak-vsf-left", "--wak-vsf-top", "--wak-vsf-stage-h", "--wak-vsf-media-h"].forEach(v => activeEditor.style.removeProperty(v));
      activeEditor = null;
      loggedForEditor = null;
      resizedForEditor = null;
    }
    if (activeCloseBtn) {
      activeCloseBtn.removeAttribute("data-wak-vsf-close");
      activeCloseBtn = null;
    }
    document.querySelectorAll('[data-wak-vsf-anc="1"]').forEach(el => {
      el.removeAttribute("data-wak-vsf-anc");
      el.removeAttribute("data-wak-mef-notemoji");
      el.removeAttribute("data-wak-emoji-closing");
      CB_PROPS.forEach(([prop]) => el.style.removeProperty(prop));
    });
    [
      "data-wak-vsf-col", "data-wak-vsf-hide", "data-wak-vsf-stage",
      "data-wak-vsf-bot", "data-wak-vsf-caption", "data-wak-vsf-sendbar",
      "data-wak-vsf-top", "data-wak-vsf-vcol", "data-wak-vsf-spacer", "data-wak-vsf-pass"
    ].forEach(a => {
      document.querySelectorAll(`[${a}]`).forEach(el => el.removeAttribute(a));
    });
    document.documentElement.classList.remove("wak-vsf-open");
  }

  function unhideHiddenVideoDrafts() {
    if (!isInChatMode()) return;
    document.querySelectorAll(".wak-pane-hide").forEach(el => {
      if (el.tagName === "HEADER" || el.id === "side" || el.querySelector("#side, #pane-side")) return;
      if (el.querySelector("video") || hasEditorMediaOrTools(el) || (Date.now() < expectingPickerUntil && el.querySelector('[role="progressbar"]'))) {
        el.classList.remove("wak-pane-hide");
        el.setAttribute("data-wak-media-editor", "1");
      }
    });
  }

  function syncVideoEditor() {
    neutralizeMefEditorCss();
    syncVhVars();

    if (!isInChatMode()) {
      if (activeEditor || document.documentElement.classList.contains("wak-vsf-open")) {
        clearEditor();
      }
      return;
    }

    unhideHiddenVideoDrafts();

    let editor = findSendEditorRoot();
    if (!editor && activeEditor && activeEditor.isConnected && getComputedStyle(activeEditor).display !== "none" && (hasEditorMediaOrTools(activeEditor) || hasCaptionBox(activeEditor))) {
      editor = activeEditor;
    }

    if (!editor || isRealEmojiPanelEl(editor)) {
      if (activeEditor || document.documentElement.classList.contains("wak-vsf-open")) {
        clearEditor();
      }
      return;
    }

    if (activeEditor && activeEditor !== editor) {
      clearEditor();
    }
    activeEditor = editor;
    document.documentElement.classList.add("wak-vsf-open");
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();

    breakAllContainingBlocksAndLeftColumns(editor, vw, vh);
    layoutEditorVertically(editor, vw, vh);

    const { sendBtn, closeBtn, externalClose } = findCloseAndSendButtons(editor);
    if (externalClose) {
      if (activeCloseBtn && activeCloseBtn !== externalClose) activeCloseBtn.removeAttribute("data-wak-vsf-close");
      activeCloseBtn = externalClose;
      externalClose.setAttribute("data-wak-vsf-close", "1");
    } else if (activeCloseBtn && !activeCloseBtn.isConnected) {
      activeCloseBtn = null;
    }

    editor.querySelectorAll("div").forEach(d => {
      const dr = d.getBoundingClientRect();
      if (dr.width > vw + 4) {
        setImp(d, "width", "100%");
        setImp(d, "max-width", "100%");
        setImp(d, "min-width", "0px");
      }
    });

    if (closeBtn) unblockHitTarget(closeBtn);
    if (sendBtn) unblockHitTarget(sendBtn);

    if (resizedForEditor !== editor) {
      resizedForEditor = editor;
      [120, 450, 950].forEach(ms => {
        setTimeout(() => {
          if (activeEditor === editor && editor.isConnected) {
            if (ms === 120) {
              try { window.dispatchEvent(new Event("resize")); } catch (_) {}
            }
            breakAllContainingBlocksAndLeftColumns(editor, window.innerWidth || vw, getVh());
            layoutEditorVertically(editor, window.innerWidth || vw, getVh());
          }
        }, ms);
      });
    }

    if (loggedForEditor !== editor) {
      loggedForEditor = editor;
      setTimeout(() => {
        if (activeEditor === editor) window.__wakVideoDiag();
      }, 600);
    }
  }

  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncVideoEditor();
      } catch (e) {
        console.error("[WAk Video Fix v5]", e);
      }
    });
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__vsfV5Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditor && isVisible(activeEditor)) {
        const openModal = document.querySelector('[data-animate-modal-popup="true"]');
        if (openModal && isVisible(openModal)) {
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
    wrapped.__vsfV5Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  function hitRect(x, y, r, pad) {
    return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  }

  function handleTapFallback(x, y, target) {
    if (!activeEditor || !isVisible(activeEditor)) return false;
    const now = Date.now();
    if (now - lastFallbackTapAt < 350) return false;
    const { sendBtn, closeBtn } = findCloseAndSendButtons(activeEditor);

    if (closeBtn && hitRect(x, y, closeBtn.getBoundingClientRect(), 12)) {
      unblockHitTarget(closeBtn);
      if (target !== closeBtn && !closeBtn.contains(target)) {
        lastFallbackTapAt = now;
        try { closeBtn.click(); } catch (_) {}
        setTimeout(scheduleSync, 140);
        return true;
      }
    }
    if (sendBtn && hitRect(x, y, sendBtn.getBoundingClientRect(), 12)) {
      unblockHitTarget(sendBtn);
      if (target !== sendBtn && !sendBtn.contains(target)) {
        lastFallbackTapAt = now;
        try { sendBtn.click(); } catch (_) {}
        setTimeout(scheduleSync, 160);
        return true;
      }
    }
    return false;
  }

  // Naprawa otwierania klawiatury za 1. tapnięciem w "Wpisz wiadomość" po zamknięciu naklejek/emotek:
  // Jeśli pole pisania zostało już sfokusowane w tle z inputmode="none", Android WebView ignoruje tapnięcie bez blur()+focus()!
  let needRefocusCompose = false;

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

    // Tapnięcie w pigułkę "Wpisz wiadomość" (także na tekst placeholdera, poza przyciskami!)
    const inFooter = t.closest("#main footer");
    if (inFooter && !activeEditor && !t.closest('button, [role="button"]')) {
      const compose = inFooter.querySelector('div[contenteditable="true"], [role="textbox"]');
      if (compose) {
        const hadNone = compose.getAttribute("inputmode") === "none";
        if (hadNone) compose.removeAttribute("inputmode");
        delete compose.dataset.wakEmojiLock;
        // Jeśli pole już ma fokus przy schowanej klawiaturze -> wymuś świeży blur+focus, żeby Android od razu podniósł klawiaturę!
        if (!isKbdOpen() && (document.activeElement === compose || hadNone)) {
          needRefocusCompose = true;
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
    handleTapFallback(ct.clientX, ct.clientY, e.target);
  }, { capture: true, passive: true });

  window.addEventListener("resize", scheduleSync, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, { passive: true });
  }
  window.addEventListener("focus", () => {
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
    const stageEl = activeEditor ? activeEditor.querySelector('[data-wak-vsf-stage="1"]') : null;
    const info = {
      ver: "VSF-v5",
      mode: document.documentElement.className.match(/wak-mode-\w+/)?.[0] || "?",
      vp: `${window.innerWidth}x${getVh()}`,
      editor: rStr(activeEditor),
      stage: rStr(stageEl),
      sendBtn: rStr(btns.sendBtn),
      closeBtn: rStr(btns.closeBtn),
      media: rStr(vid),
      top: activeEditor ? activeEditor.querySelectorAll('[data-wak-vsf-top="1"]').length : 0,
      stageN: activeEditor ? activeEditor.querySelectorAll('[data-wak-vsf-stage="1"]').length : 0,
      cap: activeEditor ? activeEditor.querySelectorAll('[data-wak-vsf-caption="1"]').length : 0,
      sendbar: activeEditor ? activeEditor.querySelectorAll('[data-wak-vsf-sendbar="1"]').length : 0
    };
    console.log("[WAk Video Diag]", info);
    return info;
  };

  const observer = new MutationObserver(() => {
    scheduleSync();
  });

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    neutralizeMefEditorCss();
    syncVhVars();
    hookBack();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(syncVideoEditor, 350);
    syncVideoEditor();
    console.log("[WAk Video Send Fix v5] Aktywny!");
  }

  start();
})();
