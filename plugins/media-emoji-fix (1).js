(() => {
  if (window.__wakMediaEmojiFixV2) return;
  window.__wakMediaEmojiFixV2 = true;
  window.__wakMediaEmojiFixV1 = true;

  const STYLE_ID = "wak-media-emoji-fix-v2-style";
  ["wak-media-emoji-fix-v1-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  // Wyczyść stare znaczniki po v1
  document.documentElement.classList.remove("wak-mef-editor-open", "wak-mef-searching");
  [
    "data-wak-mef-editor", "data-wak-mef-portal", "data-wak-mef-close",
    "data-wak-mef-spacer", "data-wak-mef-passthrough",
    "data-wak-mef-erow", "data-wak-mef-ewide", "data-wak-mef-noscroll"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });
  const oldBridge = document.getElementById("wak-mef-kbd-bridge");
  if (oldBridge) oldBridge.remove();

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* =====================================================================
       1. EKRAN PODGLĄDU I WYSYŁANIA PLIKÓW / ZDJĘĆ / FILMÓW (100vw + KLIKALNE X I WYŚLIJ)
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
      padding: 0 0 8px 0 !important;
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

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] > div {
      width: 100% !important;
      max-width: 100% !important;
      min-height: 0 !important;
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
      position: relative;
      z-index: 25;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-spacer="1"] {
      display: none !important;
    }

    /* Przezroczysty element wykryty dokładnie NAD przyciskiem X / Wyślij -> przepuszczaj dotyki! */
    html.wak-v62.wak-mef-on [data-wak-mef-passthrough="1"] {
      pointer-events: none !important;
    }

    /* Zewnętrzny przycisk X zawsze na wierzchu w lewym górnym rogu */
    html.wak-v62.wak-mef-on [data-wak-mef-close="1"] {
      position: fixed !important;
      left: 10px !important;
      top: 10px !important;
      right: auto !important;
      bottom: auto !important;
      z-index: 9900 !important;
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      min-height: 40px !important;
      border-radius: 50% !important;
      background: rgba(17, 27, 33, 0.85) !important;
      color: #e9edef !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45) !important;
      pointer-events: auto !important;
    }

    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-bottom-nav,
    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-fabs-wrap,
    html.wak-v62.wak-mef-on.wak-mef-editor-open #wak-calls-fab {
      display: none !important;
    }

    /* =====================================================================
       2. EMOTKI BEZ WYCHODZENIA POZA PRAWĄ KRAWĘDŹ I BEZ SKAKANIA
       ===================================================================== */
    /* Zneutralizuj stary recyklowany grid z v6.8 */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-emoji-gridrow="1"] {
      display: block !important;
      grid-template-columns: none !important;
      padding-left: 0 !important;
      padding-right: 0 !important;
      overflow: visible !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-emoji-gridrow="1"] > * {
      width: auto !important;
      max-width: 100% !important;
      display: inline-flex !important;
    }

    /* Zbicie wszelkich desktopowych kontenerów szerszych niż ekran telefonu wewnątrz panelu emotek */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-ewide="1"] {
      width: 100% !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      padding-left: 2px !important;
      padding-right: 2px !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
    }

    /* Równe 9 kolumn na 100% szerokości ekranu — ZERO uciętej 9. emotki po prawej! */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-erow="1"] {
      display: grid !important;
      grid-template-columns: repeat(var(--wak-mef-ecols, 9), minmax(0, 1fr)) !important;
      align-items: center !important;
      justify-items: center !important;
      width: 100% !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      padding-left: 4px !important;
      padding-right: 4px !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
      gap: 0 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-erow="1"] > * {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      margin: 0 !important;
      padding: 2px 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
      transform: scale(var(--wak-mef-escale, 1)) !important;
      transform-origin: center center !important;
    }

    /* Brak podwójnego scrolla (który powodował podskakiwanie listy) */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-noscroll="1"] {
      overflow-y: hidden !important;
      overflow-x: hidden !important;
    }

    /* Stabilna wysokość panelu podczas wyszukiwania emotek/naklejek z otwartą klawiaturą */
    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching [data-wak-emoji-panel="1"] {
      height: var(--wak-mef-emoji-h, 215px) !important;
      max-height: var(--wak-mef-emoji-h, 215px) !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching.wak-emoji-open:not(.wak-emoji-inside) #main {
      height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 215px)) !important;
      max-height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 215px)) !important;
    }

    /* Ukryty mostek klawiatury dla płynnego przejścia Szukaj emotikonów/naklejek -> Klawiatura */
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

  // Mostek trzymający otwartą klawiaturę podczas gdy WA Web przeładowuje panel na resize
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

  let activeEditorEl = null;
  let activeCloseEl = null;
  let lastVh = 0;
  let maxVh = window.innerHeight || 720;

  // Stan dwuetapowego otwierania wyszukiwarki emotek/naklejek
  let searchActiveUntil = 0;
  let searchInputEl = null;
  let searchHandoffInFlight = false;
  let searchHandoffPoll = 0;
  let searchHandoffTimer = 0;
  let lastEmojiRowScanAt = 0;
  let lastFallbackClickAt = 0;
  let scanRaf = 0;

  function ensureBridgeMounted() {
    if (document.body && !kbdBridge.isConnected) {
      document.body.appendChild(kbdBridge);
    }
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
    if (h !== lastVh) {
      lastVh = h;
      document.documentElement.style.setProperty("--wak-mef-vh", `${h}px`);
    }
    const emojiH = h < 520 ? Math.max(180, Math.min(250, h - 108)) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
    document.documentElement.style.setProperty("--wak-mef-emoji-h", `${emojiH}px`);
  }

  // Wywołanie React onClick bez przechodzenia przez blokujące listenery lub nakładki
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
          console.warn("[WAk MEF] React onClick error:", err);
        }
      }
    }
    try { btn.click(); } catch (_) {}
    return true;
  }

  // =========================================================================
  // 1. EKRAN PODGLĄDU I WYSYŁANIA PLIKÓW / ZDJĘĆ / FILMÓW + ODBLOKOWANIE X I WYŚLIJ
  // =========================================================================

  function isPreviewSendBtn(btn) {
    if (!btn || !btn.isConnected) return false;
    if (
      btn.closest("#main footer") ||
      btn.closest("#side") ||
      btn.closest("#wak-bottom-nav") ||
      btn.closest("#wak-con-panel") ||
      btn.closest("#wak-fabs-wrap") ||
      btn.closest("#wak-calls-fab")
    ) {
      return false;
    }
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).trim().toLowerCase();
    if (lbl.includes("dokument") || lbl.includes("document")) return false;
    const hasIcon = !!btn.querySelector('[data-icon*="send"]');
    const hasLbl = lbl === "wyślij" || lbl === "send" || lbl.startsWith("wyślij ") || lbl.startsWith("send ");
    return hasIcon || hasLbl;
  }

  function hasPreviewSignals(el) {
    if (!el || !el.isConnected) return false;
    const txt = (el.textContent || "").toLowerCase();
    if (
      txt.includes("brak dostępnego podglądu") ||
      txt.includes("no preview available") ||
      txt.includes("dodaj podpis") ||
      txt.includes("dodaj opis") ||
      txt.includes("add a caption")
    ) {
      return true;
    }
    if (/\b\d+(\.\d+)?\s*(b|kb|mb|gb)\s*[-–—]/i.test(txt)) return true;
    return !!el.querySelector(
      'video, canvas, [contenteditable="true"], [role="textbox"], [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="hd"], [data-icon*="smiley"], [data-icon*="emoji"]'
    );
  }

  function findPreviewAnchor() {
    const candidates = document.querySelectorAll(
      '[data-icon*="send"], button[aria-label*="Wyślij" i], [role="button"][aria-label*="Wyślij" i], button[aria-label*="Send" i], [role="button"][aria-label*="Send" i]'
    );
    for (const node of candidates) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!isPreviewSendBtn(btn) || !isVisible(btn)) continue;
      const modal = btn.closest('[data-animate-modal-popup="true"]');
      if (modal && !hasPreviewSignals(modal)) continue;
      return { anchor: btn, hasSend: true };
    }

    const explicit = document.querySelector('[data-testid*="media-editor"], [data-testid*="media-preview"], [data-animate-media-editor]');
    if (explicit && isVisible(explicit) && !explicit.querySelector("#side")) {
      return { anchor: explicit, hasSend: false };
    }

    const allSpans = document.querySelectorAll("span, div");
    for (const el of allSpans) {
      if (el.childElementCount > 2) continue;
      if (el.closest("#side") || el.closest('#main [role="row"]') || el.closest("#wak-con-panel")) continue;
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
    let best = null;

    for (let depth = 0; depth < 16 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.id === "side" || cur.id === "main") break;
      if (cur.querySelector("#side") || cur.querySelector("#main") || cur.querySelector('#main [role="row"]')) break;

      const r = cur.getBoundingClientRect();
      const bigEnough = r.height >= Math.min(260, vh * 0.45) && r.width >= 100;

      if (best) {
        const br = best.getBoundingClientRect();
        const jumpedLeft = br.left >= 40 && r.left < 20 && r.width > br.width + 60;
        if (jumpedLeft) {
          const leftSibs = Array.from(cur.children).filter(ch => {
            if (ch === best || ch.contains(best)) return false;
            const sr = ch.getBoundingClientRect();
            return sr.width >= 35 && sr.height >= vh * 0.4 && sr.right <= br.left + 12;
          });
          if (leftSibs.length > 0) break;
        }
      }

      if (bigEnough && (hasPreviewSignals(cur) || (found.hasSend && cur.querySelector('[data-icon*="send"], button, [role="button"]')))) {
        best = cur;
      }
      cur = cur.parentElement;
    }
    return best;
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
          return r.top < 160 && r.left < 140;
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
          btn.closest("#wak-bottom-nav")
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

  // Sprawdź przez elementsFromPoint(), czy COKOLWIEK zasłania przycisk X, Wyślij albo pole Dodaj opis!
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
        if (blocker.closest("#wak-con-btn, #wak-con-panel")) continue;
        if (blocker.getAttribute("data-wak-mef-passthrough") !== "1") {
          blocker.setAttribute("data-wak-mef-passthrough", "1");
          console.log("[WAk MEF] Zdjęto blokującą warstwę nad przyciskiem:", blocker.tagName, (blocker.className || "").toString().slice(0, 60));
        }
      }
    } else if (btnIdx === -1 && stack.length > 0) {
      const top = stack[0];
      if (top && top !== document.body && !top.contains(btn) && !top.closest("#wak-con-btn, #wak-con-panel")) {
        const tr = top.getBoundingClientRect();
        if (tr.width >= window.innerWidth * 0.8 && tr.height >= getVh() * 0.7) {
          if (top.getAttribute("data-wak-mef-passthrough") !== "1") {
            top.setAttribute("data-wak-mef-passthrough", "1");
            console.log("[WAk MEF] Zdjęto pełnoekranowy bloker:", top.tagName, (top.className || "").toString().slice(0, 60));
          }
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
    if (activeEditorEl) {
      activeEditorEl.removeAttribute("data-wak-mef-editor");
      EDITOR_PROPS.forEach(prop => activeEditorEl.style.removeProperty(prop));
      activeEditorEl = null;
    }
    if (activeCloseEl) {
      activeCloseEl.removeAttribute("data-wak-mef-close");
      activeCloseEl = null;
    }
    document.querySelectorAll("[data-wak-mef-portal]").forEach(el => {
      el.removeAttribute("data-wak-mef-portal");
      ["transform", "left", "top", "right", "bottom"].forEach(prop => el.style.removeProperty(prop));
    });
    document.querySelectorAll("[data-wak-mef-spacer], [data-wak-mef-passthrough]").forEach(el => {
      el.removeAttribute("data-wak-mef-spacer");
      el.removeAttribute("data-wak-mef-passthrough");
    });
    document.documentElement.classList.remove("wak-mef-editor-open");
  }

  function syncMediaEditor() {
    let editor = null;
    if (activeEditorEl && activeEditorEl.isConnected && isVisible(activeEditorEl)) {
      const stillHasSend = Array.from(activeEditorEl.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn);
      if (stillHasSend || hasPreviewSignals(activeEditorEl)) {
        editor = activeEditorEl;
      }
    }
    if (!editor) editor = findMediaEditorContainer();

    if (!editor) {
      if (activeEditorEl || activeCloseEl || document.documentElement.classList.contains("wak-mef-editor-open")) {
        clearMediaEditor();
      }
      return false;
    }

    if (activeEditorEl && activeEditorEl !== editor) clearMediaEditor();
    activeEditorEl = editor;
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

    // Ukryj puste lewe kolumny-spacery wewnątrz edytora
    Array.from(editor.children).forEach(ch => {
      const r = ch.getBoundingClientRect();
      if (r.height >= vh * 0.45 && r.width >= 35 && r.width <= vw * 0.65 && r.left <= 20) {
        const hasContent =
          (ch.textContent || "").trim().length > 0 ||
          !!ch.querySelector("img, video, canvas, input, textarea, [contenteditable='true'], button, [role='button']");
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

    // Odblokuj przezroczyste nakładki kradnące dotyki nad X, Wyślij oraz polem Dodaj opis
    if (closeBtn) unblockButtonHitArea(closeBtn);
    if (sendBtn) unblockButtonHitArea(sendBtn);
    const captionBox = editor.querySelector('[contenteditable="true"], [role="textbox"]');
    if (captionBox) unblockButtonHitArea(captionBox);

    return true;
  }

  function pointInRectWithPad(x, y, rect, pad) {
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  }

  // Awaryjne przekierowanie kliknięcia w X / Wyślij, jeśli dotyk trafił w okolice przycisku ale został przechwycony przez kontener tła
  function handleEditorTapFallback(clientX, clientY, target) {
    if (!activeEditorEl || !isVisible(activeEditorEl)) return false;
    const now = Date.now();
    if (now - lastFallbackClickAt < 350) return false;

    const { sendBtn, closeBtn } = findEditorButtons(activeEditorEl);

    if (closeBtn && pointInRectWithPad(clientX, clientY, closeBtn.getBoundingClientRect(), 12)) {
      unblockButtonHitArea(closeBtn);
      if (target !== closeBtn && !closeBtn.contains(target)) {
        lastFallbackClickAt = now;
        console.log("[WAk MEF] Przekierowuję tapnięcie na przycisk X");
        invokeReactClick(closeBtn);
        setTimeout(() => {
          if (activeEditorEl && isVisible(activeEditorEl)) {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
          }
          scheduleScan();
        }, 120);
        return true;
      }
      // Nawet jeśli target był w closeBtn, sprawdź po 180ms czy podgląd się zamknął
      setTimeout(() => {
        if (activeEditorEl && isVisible(activeEditorEl) && Date.now() - lastFallbackClickAt >= 300) {
          invokeReactClick(closeBtn);
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        }
      }, 180);
      return false;
    }

    if (sendBtn && pointInRectWithPad(clientX, clientY, sendBtn.getBoundingClientRect(), 10)) {
      unblockButtonHitArea(sendBtn);
      if (target !== sendBtn && !sendBtn.contains(target)) {
        lastFallbackClickAt = now;
        console.log("[WAk MEF] Przekierowuję tapnięcie na przycisk Wyślij");
        invokeReactClick(sendBtn);
        setTimeout(scheduleScan, 150);
        return true;
      }
    }

    return false;
  }

  // =========================================================================
  // 2. EMOTKI W 9 RÓWNYCH KOLUMNACH (ZERO UCIĘCIA PO PRAWEJ + ZERO SKAKANIA)
  // =========================================================================

  function getActiveEmojiPanel() {
    const p = document.querySelector('[data-wak-emoji-panel="1"], .wak-emoji-panel');
    if (p && isVisible(p) && p.getAttribute("data-wak-emoji-closing") !== "1") return p;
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
    let cur = t;
    for (let i = 0; i < 6 && cur && cur !== panel; i++, cur = cur.parentElement) {
      const r = cur.getBoundingClientRect();
      if (r.height > 88) break;
      const inp = cur.querySelector(SEL);
      if (inp) return inp;
    }
    return null;
  }

  function isRowPureEmojis(row) {
    if (!row || !row.isConnected) return false;
    if (row.closest('[role="tablist"]') || row.closest('[data-wak-emoji-bottombar="1"]') || row.closest('[data-wak-emoji-bar="1"]')) {
      return false;
    }
    if (row.querySelector("input, textarea, [role='tablist'], h1, h2, h3")) return false;
    if (row.querySelector('img[src^="blob:"], img[src*="sticker"], canvas')) return false;

    const kids = Array.from(row.children).filter(ch => ch.nodeType === 1 && getComputedStyle(ch).display !== "none");
    if (kids.length < 1 || kids.length > 10) return false;

    // Nagłówki kategorii ("Ostatnie", "Buźki i osoby") mają zwykłe słowa — odrzuć je!
    const rawTxt = (row.textContent || "").replace(/[\s\u200B-\u200D\uFEFF]/g, "");
    if (/[a-ząćęłńóśźż0-9]{2,}/i.test(rawTxt)) return false;

    // Sprawdź geometrycznie i po zawartości, czy każde dziecko to kafelek emotki (~24..58px)
    let tileCount = 0;
    for (const k of kids) {
      const r = k.getBoundingClientRect();
      const hasEmojiInside = !!(
        k.matches('span[data-emoji], button[data-emoji], span.emojik, img.emoji, [role="gridcell"], [role="option"]') ||
        k.querySelector('span[data-emoji], button[data-emoji], span.emojik, img.emoji, [data-icon]')
      );
      const smallSquare = r.width >= 22 && r.width <= 62 && r.height >= 22 && r.height <= 62;
      if (hasEmojiInside || smallSquare) tileCount++;
    }
    return tileCount === kids.length;
  }

  function stabilizeEmojiPanel(panel, forceNow) {
    if (!panel || !panel.isConnected) return;
    const now = Date.now();
    if (!forceNow && now - lastEmojiRowScanAt < 50) return;
    lastEmojiRowScanAt = now;

    const vw = window.innerWidth || 384;
    const bodyEl = panel.querySelector('[data-wak-emoji-body="1"]');

    // 1. Brak podwójnego scrolla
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

    // 2. Zbij KAŻDY kontener wewnątrz panelu, który ma szerokość > vw lub duży poziomy padding wypychający 9. emotkę!
    const scope = bodyEl || panel;
    scope.querySelectorAll("div").forEach(d => {
      if (d.getAttribute("data-wak-mef-erow") === "1") return;
      const r = d.getBoundingClientRect();
      const cs = getComputedStyle(d);
      const pl = parseFloat(cs.paddingLeft) || 0;
      const pr = parseFloat(cs.paddingRight) || 0;
      const tooWide = r.width > vw - 1 || r.right > vw + 1;
      const wideWithBigPad = r.width >= vw * 0.85 && (pl > 10 || pr > 10) && !d.querySelector("input, textarea");
      if (tooWide || wideWithBigPad) {
        if (d.getAttribute("data-wak-mef-ewide") !== "1") {
          d.setAttribute("data-wak-mef-ewide", "1");
        }
      }
    });

    // 3. Wyczyść stare data-wak-mef-erow z recyklowanych wierszy (żeby nagłówki kategorii nigdy nie skakały!)
    panel.querySelectorAll('[data-wak-mef-erow="1"]').forEach(row => {
      if (!isRowPureEmojis(row)) {
        row.removeAttribute("data-wak-mef-erow");
      }
    });

    const tab = detectActiveEmojiTab(panel);
    if (tab !== "emoji") return;

    // 4. Wykryj wiersze emotek — zarówno po selektorach, jak i po [role="row"] + geometrii!
    const rowsFound = new Set();

    // (a) Po [role="row"]
    scope.querySelectorAll('[role="row"]').forEach(r => {
      if (isRowPureEmojis(r)) rowsFound.add(r);
    });

    // (b) Po znanych elementach emotek + przyciskach wewnątrz listy
    const seedNodes = scope.querySelectorAll('span[data-emoji], button[data-emoji], span.emojik, img.emoji, [role="gridcell"], [role="option"]');
    seedNodes.forEach(node => {
      let cur = node.parentElement;
      for (let i = 0; i < 3 && cur && scope.contains(cur); i++, cur = cur.parentElement) {
        if (isRowPureEmojis(cur)) {
          rowsFound.add(cur);
          break;
        }
      }
    });

    // (c) Fallback czysto geometryczny (na wypadek zmiany atrybutów WA Web!)
    if (rowsFound.size === 0) {
      scope.querySelectorAll("div").forEach(d => {
        if (d.children.length >= 7 && d.children.length <= 10 && isRowPureEmojis(d)) {
          rowsFound.add(d);
          // Dodaj również sąsiednie wiersze tego samego rodzica (np. 1-emotkowy wiersz "Ostatnie")
          if (d.parentElement) {
            Array.from(d.parentElement.children).forEach(sib => {
              if (isRowPureEmojis(sib)) rowsFound.add(sib);
            });
          }
        }
      });
    }

    let cols = 9;
    let maxChildCount = 0;
    rowsFound.forEach(row => {
      const cnt = row.children.length;
      if (cnt >= 7 && cnt <= 10 && cnt > maxChildCount) maxChildCount = cnt;
    });
    if (maxChildCount >= 7) cols = maxChildCount;

    // Dopasuj delikatną skalę kafelka na węższych ekranach (< 390px), żeby 9 emotek miało pełny luz
    const cellW = (vw - 8) / cols;
    const scale = cellW < 40 ? Math.max(0.80, Number((cellW / 41).toFixed(2))) : 1;
    panel.style.setProperty("--wak-mef-ecols", String(cols));
    panel.style.setProperty("--wak-mef-escale", String(scale));

    rowsFound.forEach(row => {
      // Upewnij się, że bezpośredni przodkowie wiersza aż do bodyEl nie mają szerokości > 100vw
      let anc = row.parentElement;
      for (let i = 0; i < 5 && anc && anc !== panel && panel.contains(anc); i++, anc = anc.parentElement) {
        if (anc.getBoundingClientRect().width > vw - 1 && anc.getAttribute("data-wak-mef-ewide") !== "1") {
          anc.setAttribute("data-wak-mef-ewide", "1");
        }
      }
      if (row.getAttribute("data-wak-mef-erow") !== "1") {
        row.setAttribute("data-wak-mef-erow", "1");
      }
    });
  }

  // =========================================================================
  // 3. DWUETAPOWA WYSZUKIWARKA EMOTEK / NAKLEJEK (KLAWIATURA BEZ ZAMYKANIA PANELU!)
  // =========================================================================

  function findFooterEmojiButton() {
    const footer = document.querySelector("#main footer");
    if (!footer) return null;
    const btns = Array.from(footer.querySelectorAll('button, [role="button"]'));
    return btns.find(b => {
      const svgTitle = b.querySelector("svg title") ? b.querySelector("svg title").textContent || "" : "";
      const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "") + " " + svgTitle).toLowerCase();
      const iconEl = b.querySelector("[data-icon]");
      const icon = (iconEl ? iconEl.getAttribute("data-icon") || "" : "").toLowerCase();
      if (lbl.includes("załącz") || lbl.includes("attach") || lbl.includes("wyślij") || lbl.includes("send") || icon.includes("plus") || icon.includes("clip")) {
        return false;
      }
      return (
        lbl.includes("emoji") || lbl.includes("emotikon") || lbl.includes("wyrażen") || lbl.includes("expression") ||
        lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("smiley") || icon.includes("emoji") || icon.includes("expression")
      );
    }) || null;
  }

  function clickTabInsidePanel(panel, tabType) {
    if (!panel || tabType === "emoji") return;
    const btns = Array.from(panel.querySelectorAll('button, [role="button"], [role="tab"]'));
    const target = btns.find(b => {
      const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "") + " " + (b.textContent || "")).toLowerCase();
      const icon = b.querySelector("[data-icon]") ? (b.querySelector("[data-icon]").getAttribute("data-icon") || "").toLowerCase() : "";
      if (tabType === "sticker") return lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("sticker");
      if (tabType === "gif") return lbl.trim() === "gif" || lbl.includes("gif") || icon.includes("gif");
      return false;
    });
    if (target) target.click();
  }

  function cancelSearchHandoff() {
    searchHandoffInFlight = false;
    if (searchHandoffPoll) { clearInterval(searchHandoffPoll); searchHandoffPoll = 0; }
    if (searchHandoffTimer) { clearTimeout(searchHandoffTimer); searchHandoffTimer = 0; }
  }

  function focusRealSearchInput(wantedTab) {
    const panel = getActiveEmojiPanel();
    if (!panel) return false;
    const inp = findSearchInputInPanel(panel);
    if (!inp) return false;
    searchInputEl = inp;
    searchActiveUntil = Date.now() + 25000;
    inp.removeAttribute("inputmode");
    if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
    try { inp.focus(); } catch (_) {}
    document.documentElement.classList.toggle("wak-mef-searching", isKbdOpen());
    stabilizeEmojiPanel(panel, true);
    return true;
  }

  // Gdy użytkownik klika "Szukaj emotikonów" / "Wyszukaj naklejki" przy ZAMKNIĘTEJ klawiaturze:
  // 1) Najpierw otwieramy klawiaturę na ukrytym #wak-mef-kbd-bridge (nie znika przy resize!)
  // 2) Czekamy aż Android zakończy wysuwanie klawiatury i wszystkie eventy resize przelecą
  // 3) Jeśli WA Web w międzyczasie zamknął panel na resize -> otwieramy go przy JUŻ otwartej klawiaturze i przenosimy focus!
  function startKeyboardHandoffForSearch(wantedTab) {
    cancelSearchHandoff();
    ensureBridgeMounted();

    searchHandoffInFlight = true;
    searchActiveUntil = Date.now() + 25000;
    document.documentElement.classList.add("wak-mef-searching");

    kbdBridge.value = "";
    try { kbdBridge.focus({ preventScroll: true }); } catch (_) { try { kbdBridge.focus(); } catch (__) {} }

    const startTime = Date.now();
    let lastSeenH = getVh();
    let stableCount = 0;
    let finished = false;

    const finishHandoff = () => {
      if (finished) return;
      finished = true;
      cancelSearchHandoff();
      syncVhVar();

      // Jeśli panel przetrwał resize -> po prostu przenieś fokus na prawdziwe pole wyszukiwania!
      if (getActiveEmojiPanel()) {
        focusRealSearchInput(wantedTab);
        return;
      }

      // WA Web zamknął panel na resize -> klawiatura nadal stoi na #wak-mef-kbd-bridge -> otwórz panel teraz (0 nowych resize!)
      const triggerBtn = findFooterEmojiButton();
      if (!triggerBtn) return;

      invokeReactClick(triggerBtn);

      setTimeout(() => {
        const panel = getActiveEmojiPanel();
        if (!panel) return;
        if (wantedTab !== "emoji") {
          clickTabInsidePanel(panel, wantedTab);
          setTimeout(() => focusRealSearchInput(wantedTab), 130);
        } else {
          focusRealSearchInput(wantedTab);
        }
      }, 140);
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

      // Klawiatura otwarta i wysokość ustabilizowana (lub limit 460ms) -> przenoś fokus do wyszukiwarki!
      if ((opened && stableCount >= 3 && elapsed >= 140) || elapsed >= 480) {
        if (searchHandoffPoll) { clearInterval(searchHandoffPoll); searchHandoffPoll = 0; }
        searchHandoffTimer = setTimeout(finishHandoff, 60);
      }
    }, 30);
  }

  function isSearchingNow() {
    if (searchHandoffInFlight) return true;
    const panel = getActiveEmojiPanel();
    if (!panel) return false;
    const act = document.activeElement;
    const focusedIn = !!(act && panel.contains(act) && (act.tagName === "INPUT" || act.tagName === "TEXTAREA" || act.isContentEditable));
    return focusedIn || Date.now() < searchActiveUntil;
  }

  function runScan() {
    ensureBridgeMounted();
    syncVhVar();

    const editorOpen = syncMediaEditor();
    if (editorOpen) {
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    const panel = getActiveEmojiPanel();
    const kbd = isKbdOpen();
    const searching = isSearchingNow();
    document.documentElement.classList.toggle("wak-mef-searching", !!(searching && (kbd || searchHandoffInFlight)));

    if (panel) {
      stabilizeEmojiPanel(panel, false);
      if (searching) {
        const inp = searchInputEl && panel.contains(searchInputEl) ? searchInputEl : findSearchInputInPanel(panel);
        if (inp) {
          if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
          if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && inp.readOnly) inp.readOnly = false;
        }
      }
    } else if (!searchHandoffInFlight && !kbd) {
      searchActiveUntil = 0;
      searchInputEl = null;
    }
  }

  function scheduleScan() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        runScan();
      } catch (e) {
        console.error("[WAk MEF v2]", e);
      }
    });
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mefV2Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditorEl && isVisible(activeEditorEl)) {
        const { closeBtn } = findEditorButtons(activeEditorEl);
        clearMediaEditor();
        if (closeBtn) invokeReactClick(closeBtn);
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        return true;
      }
      if (searchHandoffInFlight || document.activeElement === kbdBridge) {
        cancelSearchHandoff();
        try { kbdBridge.blur(); } catch (_) {}
      }
      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__mefV2Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // === ZDARZENIA ===

  // 1. Przechwyć tapnięcie w "Szukaj emotikonów" / "Wyszukaj naklejki" ZANIM zamknie panel na resize!
  window.addEventListener("click", e => {
    // Obsługa awaryjna X / Wyślij na podglądzie pliku/mediów
    if (activeEditorEl && isVisible(activeEditorEl)) {
      if (handleEditorTapFallback(e.clientX, e.clientY, e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
    }

    const panel = getActiveEmojiPanel();
    const t = e.target;
    if (!panel || !t || !panel.contains(t)) return;

    const inp = findSearchInputFromTarget(t, panel);
    if (inp) {
      const wantedTab = detectActiveEmojiTab(panel);
      if (!isKbdOpen()) {
        // Klawiatura zamknięta -> odpal dwuetapowy mostek (najpierw klawiatura, potem panel + fokus -> zero zamykania!)
        e.preventDefault();
        e.stopImmediatePropagation();
        startKeyboardHandoffForSearch(wantedTab);
      } else {
        // Klawiatura już otwarta -> odblokuj i sfokusuj bez resize!
        searchInputEl = inp;
        searchActiveUntil = Date.now() + 25000;
        inp.removeAttribute("inputmode");
        if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
        if (document.activeElement !== inp) {
          try { inp.focus(); } catch (_) {}
        }
      }
      return;
    }

    // Zwykłe kliknięcie emotki / naklejki / zakładki
    setTimeout(() => {
      const p = getActiveEmojiPanel();
      if (p) stabilizeEmojiPanel(p, true);
    }, 60);
  }, true);

  // Obsługa touchend dla podglądu pliku (gdy nakładka zjadła nawet event click!)
  let edTouchX = 0;
  let edTouchY = 0;
  document.addEventListener("touchstart", e => {
    if (e.touches && e.touches.length === 1) {
      edTouchX = e.touches[0].clientX;
      edTouchY = e.touches[0].clientY;
    }

    const t = e.target;
    if (!t || !t.closest) return;

    // Tapnięcie pola "Wpisz wiadomość" kończy tryb wyszukiwania w panelu emotek
    if (t.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]')) {
      cancelSearchHandoff();
      searchActiveUntil = 0;
      searchInputEl = null;
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    const panel = getActiveEmojiPanel();
    if (panel && panel.contains(t)) {
      const inp = findSearchInputFromTarget(t, panel);
      if (!inp) {
        cancelSearchHandoff();
        searchActiveUntil = 0;
        searchInputEl = null;
        document.documentElement.classList.remove("wak-mef-searching");
      }
    }
  }, { passive: true, capture: true });

  document.addEventListener("touchend", e => {
    if (!activeEditorEl || !isVisible(activeEditorEl)) return;
    if (!e.changedTouches || e.changedTouches.length !== 1) return;
    const ct = e.changedTouches[0];
    if (Math.hypot(ct.clientX - edTouchX, ct.clientY - edTouchY) > 14) return;
    handleEditorTapFallback(ct.clientX, ct.clientY, e.target);
  }, { passive: true, capture: true });

  document.addEventListener("input", e => {
    const panel = getActiveEmojiPanel();
    if (panel && e.target && panel.contains(e.target)) {
      searchInputEl = e.target;
      searchActiveUntil = Date.now() + 25000;
    }
  }, true);

  // Aktualizuj siatkę emotek na bieżąco podczas przewijania (bez opóźnień i bez skakania)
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

  window.addEventListener("resize", () => {
    syncVhVar();
    scheduleScan();
    setTimeout(scheduleScan, 120);
  }, true);

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", () => {
      syncVhVar();
      scheduleScan();
      setTimeout(scheduleScan, 120);
    }, { passive: true });
  }

  const observer = new MutationObserver(() => {
    scheduleScan();
  });

  // Diagnostyka do Mini Konsoli: wpisz __wakFixDiag() i kliknij Run
  window.__wakFixDiag = () => {
    const panel = getActiveEmojiPanel();
    const rStr = el => {
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return `${el.tagName}#${el.id || ""} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`;
    };
    let sendTop = "n/a";
    let closeTop = "n/a";
    if (activeEditorEl) {
      const { sendBtn, closeBtn } = findEditorButtons(activeEditorEl);
      if (sendBtn) {
        const sr = sendBtn.getBoundingClientRect();
        const st = document.elementsFromPoint(sr.left + sr.width / 2, sr.top + sr.height / 2);
        sendTop = st.slice(0, 3).map(x => x.tagName + "." + (x.className || "").toString().slice(0, 18)).join(" > ");
      }
      if (closeBtn) {
        const cr = closeBtn.getBoundingClientRect();
        const ct = document.elementsFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2);
        closeTop = ct.slice(0, 3).map(x => x.tagName + "." + (x.className || "").toString().slice(0, 18)).join(" > ");
      }
    }
    const firstRow = panel ? panel.querySelector('[data-wak-mef-erow="1"]') : null;
    const info = {
      ver: "MEF-v2",
      vw: window.innerWidth,
      vh: getVh(),
      maxVh,
      kbd: isKbdOpen(),
      editor: rStr(activeEditorEl),
      sendTop,
      closeTop,
      emojiPanel: rStr(panel),
      emojiTab: detectActiveEmojiTab(panel),
      emojiRows: panel ? panel.querySelectorAll('[data-wak-mef-erow="1"]').length : 0,
      firstRow: rStr(firstRow),
      searching: isSearchingNow()
    };
    console.log("[WAk MEF v2 Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    ensureBridgeMounted();
    syncVhVar();
    hookBackButton();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(runScan, 500);
    runScan();
    console.log("[WAk Media & Emoji Fix v2] Aktywny!");
  }

  start();
})();
