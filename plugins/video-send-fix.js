(() => {
  if (window.__wakVideoSendFixV2) return;
  window.__wakVideoSendFixV2 = true;
  window.__wakVideoSendFixV1 = true;

  const STYLE_ID = "wak-video-send-fix-v2-style";
  ["wak-video-send-fix-v1-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  document.documentElement.classList.remove("wak-vsf-open");
  [
    "data-wak-vsf-editor", "data-wak-vsf-anc", "data-wak-vsf-col",
    "data-wak-vsf-hide", "data-wak-vsf-close", "data-wak-vsf-stage",
    "data-wak-vsf-bot", "data-wak-vsf-top", "data-wak-vsf-vcol",
    "data-wak-vsf-spacer", "data-wak-vsf-pass"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Złam WSZYSTKIE właściwości tworzące containing block dla position:fixed w Chromium/WebView! */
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

    /* Jeśli przodek edytora siedzi w 3-kolumnowym układzie (np. left: 238px), schowaj puste lewe kolumny i rozciągnij edytorową na 100vw */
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

    /* Główny kontener ekranu wysyłania filmu / zdjęcia / pliku — zawsze 0,0 -> 100vw x 100vh! */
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

    /* Wewnętrzne pionowe wrappery */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-vcol="1"] {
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

    /* Górny pasek narzędzi (X, przycinanie, naklejki, rysowanie, HD, GIF) */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-top="1"] {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      z-index: 10 !important;
    }

    /* Środkowa scena podglądu (wideo / zdjęcie / dokument) */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-stage="1"] {
      flex: 1 1 0% !important;
      min-height: 120px !important;
      max-height: var(--wak-vsf-stage-h, 58vh) !important;
      width: 100% !important;
      max-width: 100% !important;
      overflow: hidden !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      position: relative !important;
    }

    /* Twardy limit wysokości <video>, <canvas>, <img> — pionowe nagrania ekranu mieszczą się razem z Wyślij! */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] video,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] canvas,
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-stage="1"] img {
      max-width: 100% !important;
      max-height: var(--wak-vsf-media-h, 50vh) !important;
      width: auto !important;
      height: auto !important;
      object-fit: contain !important;
      margin: 0 auto !important;
    }

    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] video {
      background-color: #000 !important;
      border-radius: 8px !important;
    }

    /* Dolny pasek (Dodaj opis + miniatury + zielony przycisk Wyślij) */
    html.wak-v62.wak-vsf-on [data-wak-vsf-editor="1"] [data-wak-vsf-bot="1"] {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      padding-bottom: 12px !important;
      z-index: 15 !important;
      background-color: #0b141a !important;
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

    /* Zewnętrzny przycisk X zawsze na wierzchu w lewym górnym rogu */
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

    /* Schowaj dolną nawigację i FAB-y z v6.8 gdy edytor mediów jest otwarty */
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
    const stageH = Math.max(130, vh - (kbd ? 150 : 215));
    const mediaH = Math.max(115, stageH - 16);
    document.documentElement.style.setProperty("--wak-vsf-stage-h", `${stageH}px`);
    document.documentElement.style.setProperty("--wak-vsf-media-h", `${mediaH}px`);
  }

  function isInIgnoredZone(el) {
    if (!el || !el.closest) return true;
    if (
      el.closest("#side") ||
      el.closest("#main header") ||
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

  function looksLikeGreenSendFab(btn) {
    if (!btn || !btn.isConnected) return false;
    const r = btn.getBoundingClientRect();
    if (r.width < 36 || r.width > 76 || r.height < 36 || r.height > 76) return false;
    if (r.top < getVh() * 0.45) return false;
    const cs = getComputedStyle(btn);
    const m = (cs.backgroundColor || "").match(RGB_RE);
    if (!m) return false;
    const rr = Number(m[1]), gg = Number(m[2]), bb = Number(m[3]);
    return gg >= 130 && gg > rr + 40 && gg > bb + 15 && !!btn.querySelector("svg");
  }

  function isEditorSendBtn(btn) {
    if (!btn || !btn.isConnected) return false;
    if (isInIgnoredZone(btn)) return false;
    const svgTitle = btn.querySelector("svg title") ? btn.querySelector("svg title").textContent || "" : "";
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "") + " " + svgTitle).trim().toLowerCase();
    if (lbl.includes("dokument") || lbl.includes("document") || lbl.includes("naklejk") || lbl.includes("sticker") || lbl.includes("gif")) {
      return false;
    }
    const hasIcon = !!btn.querySelector('[data-icon*="send"]');
    const hasLbl = lbl === "wyślij" || lbl === "send" || lbl.startsWith("wyślij ") || lbl.startsWith("send ");
    return hasIcon || hasLbl || looksLikeGreenSendFab(btn);
  }

  function findGlobalPreviewSendBtn() {
    const nodes = document.querySelectorAll('button, [role="button"]');
    for (const btn of nodes) {
      if (getComputedStyle(btn).display === "none") continue;
      if (isEditorSendBtn(btn)) {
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
    const hasSend = Array.from(el.querySelectorAll('button, [role="button"]')).some(isEditorSendBtn);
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
      if (isInIgnoredZone(im)) return false;
      const r = im.getBoundingClientRect();
      return r.width >= 60 && r.height >= 60;
    });
    if (bigImg) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("brak dostępnego podglądu") || txt.includes("no preview available") || FILE_SIZE_RE.test(txt);
  }

  function hasEditorBottom(el) {
    if (!el || !el.isConnected) return false;
    if (Array.from(el.querySelectorAll('button, [role="button"]')).some(isEditorSendBtn)) return true;
    const txt = (el.textContent || "").toLowerCase();
    return txt.includes("dodaj opis") || txt.includes("dodaj podpis") || txt.includes("add a caption");
  }

  function findEditorAnchor() {
    // 1. <video> poza wiadomościami
    const videos = document.querySelectorAll("video");
    for (const vid of videos) {
      if (isInIgnoredZone(vid)) continue;
      if (getComputedStyle(vid).display === "none") continue;
      const parentCheck = vid.parentElement && vid.parentElement.parentElement && vid.parentElement.parentElement.parentElement;
      if (parentCheck && isFullscreenReceivedViewer(parentCheck)) continue;
      return { anchor: vid, kind: "video" };
    }

    // 2. Przycisk Wyślij poza #main footer
    const sendBtn = findGlobalPreviewSendBtn();
    if (sendBtn) return { anchor: sendBtn, kind: "send" };

    // 3. Pasek narzędzi edytora
    const toolNodes = document.querySelectorAll(
      '[data-icon*="crop"], [data-icon*="undo"], [data-icon*="rotate"], [data-icon*="hd"], button[aria-label*="Przytnij" i], button[aria-label*="Crop" i]'
    );
    for (const node of toolNodes) {
      const btn = node.closest('button, [role="button"]') || node;
      if (isInIgnoredZone(btn) || getComputedStyle(btn).display === "none") continue;
      return { anchor: btn, kind: "tool" };
    }

    // 4. Tekst "Brak dostępnego podglądu"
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

  // Wspinaj się od kotwicy aż złapiesz ZARÓWNO podgląd/narzędzia, JAK I przycisk Wyślij (jeśli istnieje w DOM!)
  function findSendEditorRoot() {
    const found = findEditorAnchor();
    if (!found) return null;

    const globalSend = findGlobalPreviewSendBtn();
    let cur = found.anchor;
    let bestWithSend = null;
    let bestComplete = null;
    let bestPartial = null;

    for (let depth = 0; depth < 24 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.id === "side") break;
      if (cur.querySelector("#side")) break;
      if (
        cur.querySelector('.message-in, .message-out, [data-testid="conversation-panel-messages"]') ||
        cur.querySelector("#main header") ||
        cur.querySelector("#main footer")
      ) {
        break;
      }
      if (isRealEmojiPanelEl(cur)) break;

      const hasMedia = hasEditorMediaOrTools(cur);
      const hasSend = !!(globalSend && cur.contains(globalSend));
      const hasBot = hasSend || hasEditorBottom(cur);

      if (hasMedia && hasSend) {
        bestWithSend = cur;
        break;
      }
      if (hasMedia && hasBot && !bestComplete) {
        bestComplete = cur;
      }
      if (hasMedia || hasBot) {
        bestPartial = cur;
      }
      cur = cur.parentElement;
    }

    const root = bestWithSend || bestComplete || bestPartial;
    if (root && isFullscreenReceivedViewer(root)) return null;
    return root;
  }

  function findCloseAndSendButtons(editor) {
    const closeSel = '[data-icon="x"], [data-icon="x-alt"], button[aria-label*="Zamknij" i], [role="button"][aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]';
    let sendBtn = null;
    let closeBtn = null;
    let externalClose = null;

    if (editor) {
      const sends = Array.from(editor.querySelectorAll('button, [role="button"]')).filter(b => isEditorSendBtn(b) && isVisible(b));
      if (sends.length > 0) sendBtn = sends[sends.length - 1];

      // Szukaj X w lewym górnym rogu edytora (nie myl z małymi ikonkami w środku!)
      const edRect = editor.getBoundingClientRect();
      closeBtn = Array.from(editor.querySelectorAll(closeSel))
        .map(n => n.closest('button, [role="button"]') || n)
        .find(b => {
          if (!isVisible(b)) return false;
          const r = b.getBoundingClientRect();
          return r.top < 160 && (r.left - edRect.left) < 120;
        }) || null;
    }

    if (!closeBtn) {
      const all = document.querySelectorAll(closeSel);
      for (const n of all) {
        const b = n.closest('button, [role="button"]') || n;
        if (!isVisible(b) || (editor && editor.contains(b)) || isInIgnoredZone(b)) continue;
        const r = b.getBoundingClientRect();
        if (r.top >= 0 && r.top <= 160 && r.left >= 0 && r.left <= 140) {
          externalClose = b;
          break;
        }
      }
    }

    return { sendBtn, closeBtn: closeBtn || externalClose, externalClose };
  }

  function inspectContainingBlockTraps(editor) {
    const traps = [];
    let p = editor ? editor.parentElement : null;
    for (let i = 0; i < 16 && p && p !== document.documentElement; i++, p = p.parentElement) {
      const cs = getComputedStyle(p);
      const r = p.getBoundingClientRect();
      const flags = [];
      if (cs.transform && cs.transform !== "none") flags.push("tr:" + cs.transform.slice(0, 24));
      if (cs.translate && cs.translate !== "none") flags.push("tl:" + cs.translate);
      if (cs.contain && cs.contain !== "none") flags.push("ct:" + cs.contain);
      if (cs.containerType && cs.containerType !== "normal") flags.push("ctype:" + cs.containerType);
      if (cs.contentVisibility && cs.contentVisibility !== "visible") flags.push("cv:" + cs.contentVisibility);
      if (cs.filter && cs.filter !== "none") flags.push("fl:" + cs.filter.slice(0, 16));
      if (cs.backdropFilter && cs.backdropFilter !== "none") flags.push("bf");
      if (cs.willChange && cs.willChange !== "auto") flags.push("wc:" + cs.willChange);
      if (Math.round(r.left) !== 0 || flags.length > 0) {
        traps.push(`${p.tagName}${p.id ? "#" + p.id : ""}[L=${Math.round(r.left)},W=${Math.round(r.width)},pos=${cs.position}${flags.length ? "," + flags.join("|") : ""}]`);
      }
    }
    return traps;
  }

  // Złam WSZYSTKIE containing blocks na KAŻDYM przodku (aż do <html> włącznie!) i zlikwiduj przesunięcie +238px!
  function breakAllContainingBlocksAndLeftColumns(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    editor.classList.remove("wak-pane-hide", "wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit", "wak-emoji-panel");
    editor.setAttribute("data-wak-vsf-editor", "1");
    editor.setAttribute("data-wak-media-editor", "1");
    editor.setAttribute("data-wak-mef-notemoji", "1");
    editor.setAttribute("data-wak-emoji-closing", "1");
    editor.removeAttribute("data-wak-emoji-panel");

    editor.querySelectorAll('[data-wak-emoji-panel="1"], [data-wak-emoji-body="1"], [data-wak-emoji-shell="1"]').forEach(el => {
      el.removeAttribute("data-wak-emoji-panel");
      el.removeAttribute("data-wak-emoji-body");
      el.removeAttribute("data-wak-emoji-shell");
      el.classList.remove("wak-emoji-panel");
    });

    // 1. Przejdź od rodzica aż do document.documentElement (WŁĄCZNIE Z #app i <body>!)
    let p = editor.parentElement;
    let child = editor;
    while (p && p !== document.documentElement) {
      p.classList.remove("wak-pane-hide");
      if (p.getAttribute("data-wak-vsf-anc") !== "1") p.setAttribute("data-wak-vsf-anc", "1");
      if (p !== document.body && p.id !== "app") {
        if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
        if (p.getAttribute("data-wak-emoji-closing") !== "1") p.setAttribute("data-wak-emoji-closing", "1");
      }

      // Jeśli child jest przesunięty w prawo (np. left >= 24px -> trzecia kolumna 238px!), schowaj lewe paski-rodzeństwo i rozciągnij kolumnę!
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

      // Sprawdź, czy jakakolwiek właściwość containing-block wciąż żyje (np. przez inline !important z innego skryptu) -> nadpisz inline!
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

    // 2. Zresetuj --wak-vsf-left/top do 0px i sprawdź rzeczywistą pozycję po złamaniu containing blocks!
    editor.style.setProperty("--wak-vsf-left", "0px");
    editor.style.setProperty("--wak-vsf-top", "0px");

    const rAfter = editor.getBoundingClientRect();
    if (Math.abs(rAfter.left) > 2) {
      editor.style.setProperty("--wak-vsf-left", `${Math.round(-rAfter.left)}px`);
    }
    if (Math.abs(rAfter.top) > 2) {
      editor.style.setProperty("--wak-vsf-top", `${Math.round(-rAfter.top)}px`);
    }
  }

  function layoutEditorVertically(editor, vw, vh) {
    if (!editor || !editor.isConnected) return;

    let cur = editor;
    for (let depth = 0; depth < 8 && cur; depth++) {
      const kids = Array.from(cur.children).filter(ch => {
        if (ch.nodeType !== 1 || ch.tagName === "SCRIPT" || ch.tagName === "STYLE") return false;
        if (ch.getAttribute("data-wak-vsf-spacer") === "1" || ch.getAttribute("data-wak-vsf-hide") === "1") return false;
        return getComputedStyle(ch).display !== "none";
      });

      if (kids.length === 1) {
        if (kids[0].getAttribute("data-wak-vsf-vcol") !== "1") kids[0].setAttribute("data-wak-vsf-vcol", "1");
        cur = kids[0];
        continue;
      }

      if (kids.length >= 2) {
        const ccs = getComputedStyle(cur);
        const isRow = (ccs.display.includes("flex") && ccs.flexDirection.startsWith("row")) || ccs.display.includes("grid");
        if (isRow) {
          let hidAny = false;
          kids.forEach(k => {
            const kr = k.getBoundingClientRect();
            const empty =
              (k.textContent || "").trim().length === 0 &&
              !k.querySelector("video, canvas, img, svg, button, [role='button'], input, [contenteditable='true']");
            if (empty && kr.height >= vh * 0.35) {
              k.setAttribute("data-wak-vsf-spacer", "1");
              hidAny = true;
            }
          });
          if (hidAny) continue;
          break;
        }

        if (cur !== editor && cur.getAttribute("data-wak-vsf-vcol") !== "1") {
          cur.setAttribute("data-wak-vsf-vcol", "1");
        }

        let topH = 0;
        let botH = 0;
        let hasStage = false;

        kids.forEach(kid => {
          const hasSend = Array.from(kid.querySelectorAll('button, [role="button"]')).some(isEditorSendBtn);
          const hasCaption = !!kid.querySelector('[contenteditable="true"], [role="textbox"]') || (kid.textContent || "").toLowerCase().includes("dodaj opis") || (kid.textContent || "").toLowerCase().includes("dodaj podpis");
          const hasMedia = !!kid.querySelector("video, canvas") || Array.from(kid.querySelectorAll("img")).some(im => im.getBoundingClientRect().height >= 60) || (kid.textContent || "").toLowerCase().includes("brak dostępnego podglądu");
          const hasTools = !!kid.querySelector('[data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="hd"], [data-icon="x"], [data-icon="x-alt"]');
          const kr = kid.getBoundingClientRect();

          if ((hasSend || hasCaption) && !hasMedia) {
            kid.setAttribute("data-wak-vsf-bot", "1");
            kid.removeAttribute("data-wak-vsf-stage");
            kid.removeAttribute("data-wak-vsf-top");
            botH += Math.max(48, Math.min(210, Math.round(kr.height || 90)));
          } else if (hasTools && !hasMedia && !hasSend && kr.height <= 120) {
            kid.setAttribute("data-wak-vsf-top", "1");
            kid.removeAttribute("data-wak-vsf-stage");
            kid.removeAttribute("data-wak-vsf-bot");
            topH += Math.max(44, Math.min(96, Math.round(kr.height || 56)));
          } else {
            hasStage = true;
            kid.setAttribute("data-wak-vsf-stage", "1");
            kid.removeAttribute("data-wak-vsf-top");
            kid.removeAttribute("data-wak-vsf-bot");
          }
        });

        if (hasStage) {
          const safeStage = Math.max(130, vh - Math.max(52, topH) - Math.max(140, botH) - 16);
          const safeMedia = Math.max(115, safeStage - 16);
          editor.style.setProperty("--wak-vsf-stage-h", `${safeStage}px`);
          editor.style.setProperty("--wak-vsf-media-h", `${safeMedia}px`);
        }
        break;
      }
      break;
    }

    const { sendBtn } = findCloseAndSendButtons(editor);
    if (sendBtn) {
      const sr = sendBtn.getBoundingClientRect();
      if (sr.bottom > vh - 8) {
        const overflow = Math.ceil(sr.bottom - (vh - 12));
        const curStage = parseInt(editor.style.getPropertyValue("--wak-vsf-stage-h"), 10) || Math.round(vh * 0.52);
        const nextStage = Math.max(110, curStage - overflow - 8);
        editor.style.setProperty("--wak-vsf-stage-h", `${nextStage}px`);
        editor.style.setProperty("--wak-vsf-media-h", `${Math.max(95, nextStage - 14)}px`);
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
      "data-wak-vsf-bot", "data-wak-vsf-top", "data-wak-vsf-vcol",
      "data-wak-vsf-spacer", "data-wak-vsf-pass"
    ].forEach(a => {
      document.querySelectorAll(`[${a}]`).forEach(el => el.removeAttribute(a));
    });
    document.documentElement.classList.remove("wak-vsf-open");
  }

  function unhideHiddenVideoDrafts() {
    document.querySelectorAll(".wak-pane-hide").forEach(el => {
      if (el.id === "side" || el.querySelector("#side")) return;
      if (el.querySelector("video") || hasEditorMediaOrTools(el) || (Date.now() < expectingPickerUntil && el.querySelector('[role="progressbar"]'))) {
        el.classList.remove("wak-pane-hide");
        el.setAttribute("data-wak-media-editor", "1");
      }
    });
  }

  function syncVideoEditor() {
    syncVhVars();
    unhideHiddenVideoDrafts();

    const globalSend = findGlobalPreviewSendBtn();
    let editor = null;

    if (
      activeEditor &&
      activeEditor.isConnected &&
      getComputedStyle(activeEditor).display !== "none" &&
      hasEditorMediaOrTools(activeEditor) &&
      (!globalSend || activeEditor.contains(globalSend))
    ) {
      editor = activeEditor;
    } else {
      editor = findSendEditorRoot();
      if (!editor && activeEditor && activeEditor.isConnected && (hasEditorMediaOrTools(activeEditor) || hasEditorBottom(activeEditor))) {
        editor = activeEditor;
      }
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
      setTimeout(() => {
        if (activeEditor === editor && editor.isConnected) {
          try { window.dispatchEvent(new Event("resize")); } catch (_) {}
          breakAllContainingBlocksAndLeftColumns(editor, window.innerWidth || vw, getVh());
          layoutEditorVertically(editor, window.innerWidth || vw, getVh());
        }
      }, 100);
    }

    if (loggedForEditor !== editor) {
      loggedForEditor = editor;
      setTimeout(() => {
        if (activeEditor === editor) window.__wakVideoDiag();
      }, 300);
    }
  }

  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncVideoEditor();
      } catch (e) {
        console.error("[WAk Video Fix v2]", e);
      }
    });
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__vsfV2Wrapped) return;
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
    wrapped.__vsfV2Wrapped = true;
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

  let tx = 0;
  let ty = 0;
  window.addEventListener("touchstart", e => {
    if (e.touches && e.touches.length === 1) {
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
    }
    const t = e.target;
    if (t && t.closest && t.closest('[data-wak-attach-menu="1"]')) {
      expectingPickerUntil = Date.now() + 30000;
    }
  }, { capture: true, passive: true });

  window.addEventListener("touchend", e => {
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
    const vid = document.querySelector("video");
    const btns = activeEditor ? findCloseAndSendButtons(activeEditor) : { sendBtn: null, closeBtn: null };
    const globalSend = findGlobalPreviewSendBtn();
    const info = {
      ver: "VSF-v2",
      vp: `${window.innerWidth}x${getVh()}`,
      scrollX: Math.round(window.scrollX),
      editor: rStr(activeEditor),
      edLeftVar: activeEditor ? activeEditor.style.getPropertyValue("--wak-vsf-left") : "",
      sendBtn: rStr(btns.sendBtn),
      globalSend: rStr(globalSend),
      closeBtn: rStr(btns.closeBtn),
      video: rStr(vid),
      traps: activeEditor ? inspectContainingBlockTraps(activeEditor).slice(0, 8) : []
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
    syncVhVars();
    hookBack();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(syncVideoEditor, 350);
    syncVideoEditor();
    console.log("[WAk Video Send Fix v2] Aktywny!");
  }

  start();
})();
