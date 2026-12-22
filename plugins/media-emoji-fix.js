(() => {
  if (window.__wakMediaEmojiFixV1) return;
  window.__wakMediaEmojiFixV1 = true;

  const STYLE_ID = "wak-media-emoji-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  // Wyczyść ewentualne stare znaczniki po przeładowaniu
  document.documentElement.classList.remove("wak-mef-editor-open", "wak-mef-searching");
  [
    "data-wak-mef-editor", "data-wak-mef-portal", "data-wak-mef-close",
    "data-wak-mef-spacer", "data-wak-mef-erow", "data-wak-mef-noscroll"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* =====================================================================
       1. NAPRAWA EKRANU PODGLĄDU I WYSYŁANIA PLIKÓW / ZDJĘĆ / FILMÓW (100vw)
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
      z-index: 9500 !important;
      display: flex !important;
      flex-direction: column !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    html.wak-v62.wak-mef-on [data-wak-mef-editor="1"] * {
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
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

    html.wak-v62.wak-mef-on [data-wak-mef-spacer="1"] {
      display: none !important;
    }

    /* Przycisk X (zamknij podgląd pliku/mediów) zawsze widoczny w lewym górnym rogu nad podglądem */
    html.wak-v62.wak-mef-on [data-wak-mef-close="1"] {
      position: fixed !important;
      left: 10px !important;
      top: 10px !important;
      right: auto !important;
      bottom: auto !important;
      z-index: 9650 !important;
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      min-height: 40px !important;
      border-radius: 50% !important;
      background: rgba(17, 27, 33, 0.82) !important;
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
       2. STOP SKAKANIU EMOTEK (NEUTRALIZACJA RECYKLOWANEGO GRIDU Z v6.8)
       ===================================================================== */
    /* Odwołaj agresywne display:grid z v6.8, które psuło recyklowane nagłówki i wirtualny scroll */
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

    /* Nasz czysty, stabilny wiersz emotek — nakładany WYŁĄCZNIE na aktywne wiersze z emotkami (zdejmowany przy recyklingu!) */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-erow="1"] {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      max-width: 100% !important;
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
      flex: 0 0 calc(100% / 9) !important;
      width: calc(100% / 9) !important;
      max-width: calc(100% / 9) !important;
      min-width: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-sizing: border-box !important;
    }

    /* Brak podwójnego scrolla (który powoduje skakanie listy emotek przy przesuwaniu palcem) */
    html.wak-v62.wak-mef-on.wak-mode-chat [data-wak-emoji-panel="1"] [data-wak-mef-noscroll="1"] {
      overflow-y: hidden !important;
      overflow-x: hidden !important;
    }

    /* Stabilna wysokość panelu podczas szukania emotek/naklejek z otwartą klawiaturą */
    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching [data-wak-emoji-panel="1"] {
      height: var(--wak-mef-emoji-h, 220px) !important;
      max-height: var(--wak-mef-emoji-h, 220px) !important;
    }

    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
    html.wak-v62.wak-mef-on.wak-mode-chat.wak-mef-searching.wak-emoji-open:not(.wak-emoji-inside) #main {
      height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 220px)) !important;
      max-height: calc(var(--wak-mef-vh, 100%) - var(--wak-mef-emoji-h, 220px)) !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mef-on");

  const EDITOR_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color", "display", "flex-direction"
  ];

  let activeEditorEl = null;
  let activeCloseEl = null;
  let lastVh = 0;
  let maxVh = window.innerHeight || 720;

  // Stan wyszukiwarki emotek/naklejek
  let searchActiveUntil = 0;
  let searchStartedAt = 0;
  let searchTabType = "emoji"; // "emoji" | "gif" | "sticker"
  let searchInputEl = null;
  let recoverInFlight = false;
  let lastEmojiRowScanAt = 0;
  let scanRaf = 0;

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
    const emojiH = h < 520 ? Math.max(180, Math.min(255, h - 108)) : Math.max(300, Math.min(365, Math.round(h * 0.44)));
    document.documentElement.style.setProperty("--wak-mef-emoji-h", `${emojiH}px`);
  }

  // =========================================================================
  // 1. EKRAN PODGLĄDU I WYSYŁANIA PLIKÓW / ZDJĘĆ / FILMÓW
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
    // Wyklucz "Wyślij dokument" z ekranu powitalnego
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
    // 1. Po przycisku Wyślij poza #main footer
    const candidates = document.querySelectorAll(
      '[data-icon*="send"], button[aria-label*="Wyślij" i], [role="button"][aria-label*="Wyślij" i], button[aria-label*="Send" i], [role="button"][aria-label*="Send" i]'
    );
    for (const node of candidates) {
      const btn = node.closest('button, [role="button"]') || node;
      if (!isPreviewSendBtn(btn) || !isVisible(btn)) continue;
      // Upewnij się, że nie jesteśmy w zwykłym modalu "Przekaż wiadomość dalej" bez podglądu pliku
      const modal = btn.closest('[data-animate-modal-popup="true"]');
      if (modal && !hasPreviewSignals(modal)) continue;
      return { anchor: btn, hasSend: true };
    }

    // 2. Fallback: po tekście "Brak dostępnego podglądu" / "Dodaj podpis" (np. podczas ładowania)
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

    const vw = window.innerWidth || 384;
    const vh = getVh();
    let cur = found.anchor;
    let best = null;

    for (let depth = 0; depth < 16 && cur && cur !== document.body && cur.id !== "app"; depth++) {
      if (cur.id === "side" || cur.id === "main") break;
      if (cur.querySelector("#side")) break;
      if (cur.querySelector('#main [role="row"]')) break;
      if (cur.querySelector("#main")) break;

      const r = cur.getBoundingClientRect();
      const bigEnough = r.height >= Math.min(260, vh * 0.45) && r.width >= 100;

      // Jeśli już mamy solidną kolumnę podglądu (np. Column 3 od x=60%..100%),
      // a kolejny rodzic nagle skacze w lewo na x<20 (wciągając puste lewe kolumny) — ZATRZYMAJ SIĘ na kolumnie podglądu!
      if (best) {
        const br = best.getBoundingClientRect();
        const jumpedLeft = br.left >= 40 && r.left < 20 && r.width > br.width + 60;
        if (jumpedLeft) {
          const leftSibs = Array.from(cur.children).filter(ch => {
            if (ch === best || ch.contains(best)) return false;
            const sr = ch.getBoundingClientRect();
            return sr.width >= 35 && sr.height >= vh * 0.4 && sr.right <= br.left + 12;
          });
          if (leftSibs.length > 0) {
            break;
          }
        }
      }

      if (bigEnough && (hasPreviewSignals(cur) || (found.hasSend && cur.querySelector('[data-icon*="send"], button, [role="button"]')))) {
        best = cur;
      }

      cur = cur.parentElement;
    }

    return best;
  }

  function findExternalCloseButton(editorEl) {
    if (!editorEl) return null;
    // Sprawdź czy X jest już widoczny w lewym górnym rogu WEWNĄTRZ edytora
    const closeSel = '[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], [role="button"][aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Close" i]';
    const insideClose = Array.from(editorEl.querySelectorAll(closeSel))
      .map(n => n.closest('button, [role="button"]') || n)
      .find(b => {
        if (!isVisible(b)) return false;
        const r = b.getBoundingClientRect();
        return r.top < 140 && r.left < 120;
      });
    if (insideClose) return null;

    // Szukaj X poza edytorem w lewym górnym rogu ekranu (jak na screenie: x≈15, y≈55!)
    const allCloses = document.querySelectorAll(closeSel);
    for (const node of allCloses) {
      const btn = node.closest('button, [role="button"]') || node;
      if (
        !isVisible(btn) ||
        editorEl.contains(btn) ||
        btn.closest("#side") ||
        btn.closest("#main header") ||
        btn.closest("#main footer") ||
        btn.closest("#wak-con-panel") ||
        btn.closest("#wak-bottom-nav")
      ) {
        continue;
      }
      const r = btn.getBoundingClientRect();
      if (r.top >= 0 && r.top <= 160 && r.left >= 0 && r.left <= 120) {
        return btn;
      }
    }
    return null;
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
    document.querySelectorAll("[data-wak-mef-spacer]").forEach(el => {
      el.removeAttribute("data-wak-mef-spacer");
    });
    document.documentElement.classList.remove("wak-mef-editor-open");
  }

  function syncMediaEditor() {
    // Sprawdź czy poprzednio wykryty edytor nadal jest aktywny
    let editor = null;
    if (activeEditorEl && activeEditorEl.isConnected && isVisible(activeEditorEl)) {
      const stillHasSend = Array.from(activeEditorEl.querySelectorAll('button, [role="button"]')).some(isPreviewSendBtn);
      if (stillHasSend || hasPreviewSignals(activeEditorEl)) {
        editor = activeEditorEl;
      }
    }
    if (!editor) {
      editor = findMediaEditorContainer();
    }

    if (!editor) {
      if (activeEditorEl || activeCloseEl || document.documentElement.classList.contains("wak-mef-editor-open")) {
        clearMediaEditor();
      }
      return false;
    }

    if (activeEditorEl && activeEditorEl !== editor) {
      clearMediaEditor();
    }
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
    setImp(editor, "z-index", "9500");

    // Kompensacja geometryczna na wypadek kontenera zawierającego (perspective/contain/will-change)
    const rect = editor.getBoundingClientRect();
    if (Math.abs(rect.left) > 2) {
      setImp(editor, "left", `${Math.round(-rect.left)}px`);
      setImp(editor, "right", "auto");
    }
    if (Math.abs(rect.top) > 2) {
      setImp(editor, "top", `${Math.round(-rect.top)}px`);
      setImp(editor, "bottom", "auto");
    }

    // Jeśli wewnątrz samego edytora są puste lewe kolumny-spacery (>40px bez treści), ukryj je
    Array.from(editor.children).forEach(ch => {
      const r = ch.getBoundingClientRect();
      if (r.height >= vh * 0.45 && r.width >= 35 && r.width <= vw * 0.65 && r.left <= 20) {
        const hasContent =
          (ch.textContent || "").trim().length > 0 ||
          !!ch.querySelector("img, video, canvas, input, textarea, [contenteditable='true'], button, [role='button']");
        if (!hasContent) {
          ch.setAttribute("data-wak-mef-spacer", "1");
        }
      }
    });

    // Wyciągnij zewnętrzny przycisk X na wierzch (lewy górny róg), jeśli siedzi poza kolumną podglądu
    const extClose = findExternalCloseButton(editor);
    if (extClose) {
      if (activeCloseEl && activeCloseEl !== extClose) {
        activeCloseEl.removeAttribute("data-wak-mef-close");
      }
      activeCloseEl = extClose;
      extClose.setAttribute("data-wak-mef-close", "1");
    } else if (activeCloseEl && !activeCloseEl.isConnected) {
      activeCloseEl = null;
    }

    // Pilnuj żeby wewnętrzne bloki nie wystawały poza ekran i nie ucinały dolnego przycisku Wyślij
    editor.querySelectorAll("div").forEach(d => {
      const dr = d.getBoundingClientRect();
      if (dr.width > vw + 4) {
        setImp(d, "width", "100%");
        setImp(d, "max-width", "100%");
        setImp(d, "min-width", "0px");
      }
    });

    return true;
  }

  // =========================================================================
  // 2. STOP SKAKANIU EMOTEK + STABILNA WYSZUKIWARKA EMOTEK / NAKLEJEK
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

  // Stabilne oznaczanie TYLKO prawdziwych, aktualnych wierszy emotek (z aktywnym czyszczeniem po recyklingu!)
  function stabilizeEmojiPanel(panel) {
    if (!panel || !panel.isConnected) return;
    const now = Date.now();
    if (now - lastEmojiRowScanAt < 80) return;
    lastEmojiRowScanAt = now;

    // 1. Zapobiegnij podwójnemu scrollowi (zewnętrzny [data-wak-emoji-body] vs wewnętrzny scroller WA Web)
    const bodyEl = panel.querySelector('[data-wak-emoji-body="1"]');
    if (bodyEl) {
      const innerScroller = Array.from(bodyEl.querySelectorAll("div")).find(d => {
        if (d === bodyEl) return false;
        const oy = getComputedStyle(d).overflowY;
        return (oy === "auto" || oy === "scroll") && d.scrollHeight > d.clientHeight + 20;
      });
      if (innerScroller) {
        if (bodyEl.getAttribute("data-wak-mef-noscroll") !== "1") {
          bodyEl.setAttribute("data-wak-mef-noscroll", "1");
        }
      } else if (bodyEl.hasAttribute("data-wak-mef-noscroll")) {
        bodyEl.removeAttribute("data-wak-mef-noscroll");
      }
    }

    // 2. Wyczyść stare data-wak-mef-erow z recyklowanych wierszy (np. gdy wiersz stał się nagłówkiem lub naklejką!)
    panel.querySelectorAll('[data-wak-mef-erow="1"]').forEach(row => {
      const kids = row.children.length;
      const hasHeadingOrInput = !!row.querySelector("input, textarea, [role='tablist'], h1, h2, h3");
      const emojiCount = row.querySelectorAll('span[data-emoji], button[data-emoji], span.emojik, img.emoji').length;
      const hasSticker = !!row.querySelector('img[src^="blob:"], img[src*="sticker"], canvas');
      const stillEmojiRow = !hasHeadingOrInput && !hasSticker && kids >= 1 && kids <= 9 && emojiCount >= kids;
      if (!stillEmojiRow) {
        row.removeAttribute("data-wak-mef-erow");
      }
    });

    // 3. Zaznacz wyłącznie prawdziwe wiersze emotek (bez ruszania naklejek ani GIF-ów!)
    const tab = detectActiveEmojiTab(panel);
    if (tab !== "emoji") return;

    const scope = bodyEl || panel;
    const emojiNodes = scope.querySelectorAll('span[data-emoji], button[data-emoji], span.emojik, img.emoji');
    const candidateRows = new Map();

    emojiNodes.forEach(node => {
      if (node.closest('[role="tablist"]') || node.closest('[data-wak-emoji-bottombar="1"]') || node.closest('[data-wak-emoji-bar="1"]')) {
        return;
      }
      let tile = node.closest('button, [role="option"], [role="gridcell"]') || node.closest('span[data-emoji]') || node;
      while (tile.parentElement && scope.contains(tile.parentElement) && tile.parentElement.children.length === 1) {
        tile = tile.parentElement;
      }
      const row = tile.parentElement;
      if (!row || !scope.contains(row)) return;
      if (row.querySelector("input, textarea, [role='tablist'], h1, h2, h3")) return;
      if (!candidateRows.has(row)) candidateRows.set(row, new Set());
      candidateRows.get(row).add(tile);
    });

    candidateRows.forEach((tiles, row) => {
      const total = row.children.length;
      // Wiersz ma 1..9 bezpośrednich dzieci i KAŻDE z nich to pojedynczy kafelek emotki (brak tekstu nagłówka!)
      const rawTxt = (row.textContent || "").replace(/[\s\u200B-\u200D\uFEFF]/g, "");
      const hasWordText = /[a-ząćęłńóśźż0-9]{2,}/i.test(rawTxt);
      if (!hasWordText && total >= 1 && total <= 9 && tiles.size === total) {
        if (row.getAttribute("data-wak-mef-erow") !== "1") {
          row.setAttribute("data-wak-mef-erow", "1");
        }
      }
    });
  }

  // Wywołanie React onClick na przycisku bez uruchamiania window click listenera v6.8 (nie zamyka klawiatury!)
  function invokeReactClick(btn) {
    if (!btn || !btn.isConnected) return false;
    const propKey = Object.keys(btn).find(k => k.startsWith("__reactProps$"));
    if (propKey && btn[propKey] && typeof btn[propKey].onClick === "function") {
      try {
        btn[propKey].onClick({
          preventDefault() {},
          stopPropagation() {},
          currentTarget: btn,
          target: btn,
          nativeEvent: new MouseEvent("click", { bubbles: true })
        });
        return true;
      } catch (err) {
        console.warn("[WAk MEF] React onClick fallback:", err);
      }
    }
    btn.click();
    return true;
  }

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
      if (tabType === "sticker") {
        return lbl.includes("naklejk") || lbl.includes("sticker") || icon.includes("sticker");
      }
      if (tabType === "gif") {
        return lbl.trim() === "gif" || lbl.includes("gif") || icon.includes("gif");
      }
      return false;
    });
    if (target) target.click();
  }

  // Jeśli WA Web zamknął panel emotek/naklejek na resize z otwierającej się klawiatury -> otwórz go z powrotem przy już otwartej klawiaturze!
  function maybeRecoverSearchPanel() {
    const now = Date.now();
    if (recoverInFlight) return;
    if (now - searchStartedAt > 1500) return;
    if (now > searchActiveUntil) return;
    if (getActiveEmojiPanel()) return;
    if (!isKbdOpen()) return;

    const triggerBtn = findFooterEmojiButton();
    if (!triggerBtn) return;

    recoverInFlight = true;
    const wantedTab = searchTabType;
    console.log("[WAk MEF] Odzyskuję panel wyszukiwania (" + wantedTab + ") przy otwartej klawiaturze");

    setTimeout(() => {
      if (getActiveEmojiPanel()) {
        recoverInFlight = false;
        return;
      }
      invokeReactClick(triggerBtn);

      setTimeout(() => {
        const panel = getActiveEmojiPanel();
        if (panel) {
          if (wantedTab !== "emoji") {
            clickTabInsidePanel(panel, wantedTab);
          }
          setTimeout(() => {
            const p2 = getActiveEmojiPanel();
            const inp = findSearchInputInPanel(p2);
            if (inp) {
              searchInputEl = inp;
              searchActiveUntil = Date.now() + 20000;
              inp.removeAttribute("inputmode");
              if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
              try { inp.focus(); } catch {}
            }
            recoverInFlight = false;
          }, 120);
        } else {
          recoverInFlight = false;
        }
      }, 140);
    }, 90);
  }

  function isSearchingNow() {
    const now = Date.now();
    const panel = getActiveEmojiPanel();
    if (!panel) return now - searchStartedAt < 1500 && now < searchActiveUntil;
    const act = document.activeElement;
    const focusedIn = !!(act && panel.contains(act) && (act.tagName === "INPUT" || act.tagName === "TEXTAREA" || act.isContentEditable));
    return focusedIn || now < searchActiveUntil;
  }

  function runScan() {
    syncVhVar();
    const editorOpen = syncMediaEditor();
    if (editorOpen) {
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    const panel = getActiveEmojiPanel();
    const searching = isSearchingNow();
    document.documentElement.classList.toggle("wak-mef-searching", !!(panel && searching && isKbdOpen()));

    if (panel) {
      stabilizeEmojiPanel(panel);
      // Jeśli użytkownik szuka w panelu — pilnuj, żeby pole nie zostało ponownie zablokowane przez v6.8
      if (searching) {
        const inp = searchInputEl && panel.contains(searchInputEl) ? searchInputEl : findSearchInputInPanel(panel);
        if (inp) {
          if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
          if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && inp.readOnly) inp.readOnly = false;
        }
      }
    } else {
      maybeRecoverSearchPanel();
    }
  }

  function scheduleScan() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        runScan();
      } catch (e) {
        console.error("[WAk MEF]", e);
      }
    });
  }

  // Obsługa przycisku Wstecz dla otwartego ekranu podglądu pliku/mediów
  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mefWrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeEditorEl && isVisible(activeEditorEl)) {
        const closeBtn =
          activeCloseEl ||
          activeEditorEl.querySelector('[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], button[aria-label*="Close" i]');
        clearMediaEditor();
        if (closeBtn) (closeBtn.closest('button, [role="button"]') || closeBtn).click();
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        return true;
      }
      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__mefWrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // Nasłuchiwacze wyszukiwarki emotek/naklejek
  document.addEventListener("touchstart", e => {
    const panel = getActiveEmojiPanel();
    const t = e.target;
    if (!t || !t.closest) return;

    if (panel && panel.contains(t)) {
      const inp = findSearchInputFromTarget(t, panel);
      if (inp) {
        searchInputEl = inp;
        searchTabType = detectActiveEmojiTab(panel);
        searchStartedAt = Date.now();
        searchActiveUntil = Date.now() + 20000;
        inp.removeAttribute("inputmode");
        if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = false;
        scheduleScan();
        return;
      }
      // Tapnięcie zwykłej emotki/naklejki/zakładki
      searchActiveUntil = 0;
      searchStartedAt = 0;
      searchInputEl = null;
      document.documentElement.classList.remove("wak-mef-searching");
      return;
    }

    // Tap poza panelem (np. pole pisania) kończy tryb wyszukiwania
    if (t.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]')) {
      searchActiveUntil = 0;
      searchStartedAt = 0;
      searchInputEl = null;
      document.documentElement.classList.remove("wak-mef-searching");
    }
  }, { passive: true, capture: true });

  document.addEventListener("input", e => {
    const panel = getActiveEmojiPanel();
    if (panel && e.target && panel.contains(e.target)) {
      searchInputEl = e.target;
      searchActiveUntil = Date.now() + 20000;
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

  document.addEventListener("click", () => {
    hookBackButton();
    scheduleScan();
    setTimeout(scheduleScan, 100);
    setTimeout(scheduleScan, 280);
  }, true);

  // Obserwator DOM tylko na childList (lekki, bez pętli na attributes!)
  const observer = new MutationObserver(() => {
    scheduleScan();
  });

  // Diagnostyka do Mini Konsoli (wpisz __wakFixDiag() albo kliknij Diag)
  window.__wakFixDiag = () => {
    const panel = getActiveEmojiPanel();
    const rStr = el => {
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return `${el.tagName}#${el.id || ""} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`;
    };
    const info = {
      vh: getVh(),
      maxVh,
      kbd: isKbdOpen(),
      editor: rStr(activeEditorEl),
      extClose: rStr(activeCloseEl),
      emojiPanel: rStr(panel),
      emojiTab: detectActiveEmojiTab(panel),
      emojiRows: panel ? panel.querySelectorAll('[data-wak-mef-erow="1"]').length : 0,
      searching: isSearchingNow()
    };
    console.log("[WAk MEF Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    syncVhVar();
    hookBackButton();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(runScan, 500);
    runScan();
    console.log("[WAk Media & Emoji Fix v1] Aktywny!");
  }

  start();
})();
