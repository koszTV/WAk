(() => {
  if (window.__wakModalFixV1) return;
  window.__wakModalFixV1 = true;

  const STYLE_ID = "wak-modal-fix-v1-style";
  const PICKER_TITLE_RE = /(przekaż wiadomość|przekaż|forward message|forward to|wybierz czat|wybierz kontakt|wybierz odbiorc|dodaj członków|dodaj uczestników|nowa grupa|nowa społeczność|zaproś do grupy|select chat|select contact|add members|add participants|new group|share to|wyślij kontakty|send contacts)/i;
  const MEDIA_EDITOR_RE = /(dodaj opis|dodaj podpis|add a caption|brak dostępnego podglądu|no preview available)/i;
  const SEND_WORD_RE = /(wyślij|send)/gi;

  const V68_EMOJI_ATTRS = [
    "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
    "data-wak-emoji-stage", "data-wak-emoji-bottombar", "data-wak-emoji-body",
    "data-wak-emoji-bar", "data-wak-emoji-row", "data-wak-emoji-flex",
    "data-wak-emoji-gridrow", "data-wak-emoji-widefix",
    "data-wak-mef-prepin", "data-wak-mef-erow", "data-wak-mef-ewide", "data-wak-mef-noscroll"
  ];

  const FOREIGN_EDITOR_ATTRS = [
    "data-wak-mef-editor", "data-wak-media-editor", "data-wak-vsf-editor",
    "data-wak-mef-anc", "data-wak-vsf-anc", "data-wak-mef-edcol", "data-wak-mef-edhide"
  ];

  const FOREIGN_INLINE_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height", "min-height",
    "transform", "translate", "scale", "opacity", "visibility", "pointer-events", "z-index"
  ];

  // =========================================================================
  // 1. CHIRURGICZNA BLOKADA AUTO-FOKUSA W NOWO OTWARTYCH MODALACH
  //    (zeby przy otwarciu "Przekaz wiadomosc do" nie wyskakiwala od razu klawiatura!
  //     Tapniecie w pole "Wyszukaj..." natychmiast ja odblokowuje.)
  // =========================================================================
  const prevFocus = HTMLElement.prototype.focus;
  let blockModalAutoFocusUntil = 0;
  let allowedModalFocusEl = null;

  HTMLElement.prototype.focus = function () {
    try {
      const now = Date.now();
      if (
        now < blockModalAutoFocusUntil &&
        this &&
        this.nodeType === 1 &&
        this !== allowedModalFocusEl &&
        (this.tagName === "INPUT" || this.tagName === "TEXTAREA" || this.isContentEditable || this.getAttribute("role") === "textbox") &&
        this.closest &&
        this.closest('[data-animate-modal-popup="true"], [data-animate-modal-backdrop="true"], [data-wak-mod-popup="1"]')
      ) {
        return;
      }
    } catch (_) {}
    return prevFocus.apply(this, arguments);
  };

  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* Gdy otwarty jest modal WhatsAppa, #main NIGDY nie moze sie skurczyc do polowy ekranu! */
      html.wak-v62.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mod-open #main,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open #main {
        height: 100% !important;
        max-height: 100% !important;
      }

      /* Ukryj dolna nawigacje i FAB-y pod otwartym pelnoekranowym pickerem (zostawiamy konsole >_) */
      html.wak-v62.wak-mod-picker-open #wak-bottom-nav,
      html.wak-v62.wak-mod-picker-open #wak-fabs-wrap,
      html.wak-v62.wak-mod-picker-open #wak-calls-fab {
        display: none !important;
      }

      /* Zlam zawierajacy blok przodkow modalu (transform / overflow / niski z-index) */
      html.wak-v62.wak-mod-on [data-wak-mod-anc="1"] {
        transform: none !important;
        translate: none !important;
        filter: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        contain: none !important;
        clip-path: none !important;
        overflow: visible !important;
        z-index: 9910 !important;
      }

      /* Tlo modalu (backdrop) — zawsze pelne 100vw x realna wysokosc okna (z klawiatura lub bez) */
      html.wak-v62.wak-mod-on [data-wak-mod-backdrop="1"] {
        position: fixed !important;
        inset: 0 !important;
        left: 0 !important;
        top: 0 !important;
        right: 0 !important;
        bottom: auto !important;
        width: 100vw !important;
        max-width: 100vw !important;
        height: var(--wak-mod-vh, 100dvh) !important;
        max-height: var(--wak-mod-vh, 100dvh) !important;
        margin: 0 !important;
        padding: 8px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-sizing: border-box !important;
        z-index: 9920 !important;
        overflow: hidden !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }

      /* TYP 1: Pelny modal z lista kontaktow ("Przekaz wiadomosc do", "Dodaj czlonkow" itp.) */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] {
        position: relative !important;
        inset: auto !important;
        left: auto !important;
        top: auto !important;
        right: auto !important;
        bottom: auto !important;
        width: calc(100vw - 16px) !important;
        max-width: 440px !important;
        min-width: 0 !important;
        height: calc(var(--wak-mod-vh, 100dvh) - 16px) !important;
        max-height: calc(var(--wak-mod-vh, 100dvh) - 16px) !important;
        min-height: 220px !important;
        margin: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        border-radius: 16px !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9925 !important;
      }

      /* Posredni kontener flex wewnatrz pickera — musi rozciagac sie na pelna wysokosc karty */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-flex="1"] {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 auto !important;
        min-height: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: auto !important;
        max-height: none !important;
        box-sizing: border-box !important;
      }

      /* Przewijana lista kontaktow wewnatrz pickera — ZAWSZE widoczna i przewijalna palcem */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        flex: 1 1 auto !important;
        min-height: 120px !important;
        height: auto !important;
        max-height: none !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        box-sizing: border-box !important;
      }

      /* Naglowek, pasek wyszukiwania i dolny pasek z przyciskiem Wyslij nie moga sie zgniatac */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-bar="1"] {
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      /* TYP 2: Kompaktowe okna potwierdzen ("Usunac wiadomosc?", "Przypnij wiadomosc" itp.) */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="dialog"] {
        position: relative !important;
        inset: auto !important;
        left: auto !important;
        top: auto !important;
        right: auto !important;
        bottom: auto !important;
        width: min(calc(100vw - 24px), 380px) !important;
        max-width: calc(100vw - 24px) !important;
        min-width: 0 !important;
        height: auto !important;
        max-height: calc(var(--wak-mod-vh, 100dvh) - 24px) !important;
        margin: 0 !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        box-sizing: border-box !important;
        border-radius: 16px !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9925 !important;
      }
    `;
    document.head.appendChild(style);
    document.documentElement.classList.add("wak-mod-on");
  }

  function getVh() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 720;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    return Math.max(240, Math.min(ih, vvh));
  }

  let lastVh = 0;
  function syncVhVar() {
    const h = getVh();
    if (h !== lastVh) {
      lastVh = h;
      document.documentElement.style.setProperty("--wak-mod-vh", `${h}px`);
    }
    return h;
  }

  function isRealMediaEditor(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector('video, canvas, [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="undo"], [data-icon*="redo"], [data-icon*="pencil"], [data-icon*="draw"]')) {
      return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    return MEDIA_EDITOR_RE.test(txt);
  }

  function isPickerModal(popup) {
    if (!popup || !popup.isConnected) return false;
    if (popup.getAttribute("data-wak-mod-type") === "picker") return true;

    const txt = (popup.textContent || "").slice(0, 600);
    if (PICKER_TITLE_RE.test(txt)) return true;

    // Kazdy modal z polem wyszukiwania lub lista kontaktow/checkboxow jest pickerem!
    if (popup.querySelector('input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"]')) {
      return true;
    }
    if (popup.querySelector('[role="grid"], [role="listbox"], [role="list"], [role="checkbox"], input[type="checkbox"]')) {
      return true;
    }
    return false;
  }

  function stripForeignInterference(node) {
    if (!node || node.nodeType !== 1) return false;
    let touched = false;

    if (node.getAttribute("data-wak-mef-notemoji") !== "1") {
      node.setAttribute("data-wak-mef-notemoji", "1");
    }
    if (node.getAttribute("data-wak-emoji-closing") !== "1") {
      node.setAttribute("data-wak-emoji-closing", "1");
    }

    if (node.classList.contains("wak-emoji-panel") || node.classList.contains("wak-modal-fit") || node.classList.contains("wak-pane-hide")) {
      node.classList.remove("wak-emoji-panel", "wak-modal-fit", "wak-pane-hide");
      touched = true;
    }

    let hadEmojiMark = false;
    for (const attr of V68_EMOJI_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadEmojiMark = true;
        touched = true;
      }
    }

    let hadEditorMark = false;
    for (const attr of FOREIGN_EDITOR_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadEditorMark = true;
        touched = true;
      }
    }

    // Czyscimy inline style TYLKO na elementach, ktore faktycznie skazily v6.8 lub media-emoji-fix
    // (dzieki temu NIGDY nie psujemy translateY() wirtualnej listy kontaktow WhatsAppa!)
    if (hadEmojiMark || hadEditorMark) {
      for (const prop of FOREIGN_INLINE_PROPS) {
        if (node.style.getPropertyValue(prop)) {
          node.style.removeProperty(prop);
        }
      }
    }

    return touched;
  }

  // Chroni przycisk "Wyslij" w modalu "Przekaz wiadomosc do" przed przejeciem przez media-emoji-fix.js jako edytor mediow!
  function shieldSendButtonsFromMediaEditor(popup) {
    if (!popup || !popup.isConnected) return;
    const targets = popup.querySelectorAll('[data-icon*="send"], button[aria-label], [role="button"][aria-label], [title]');
    for (const el of targets) {
      const icon = el.getAttribute("data-icon");
      if (icon && /send/i.test(icon)) {
        el.setAttribute("data-wak-mod-orig-icon", icon);
        el.setAttribute("data-icon", "wak-mod-send");
      }
      for (const attr of ["aria-label", "title"]) {
        const val = el.getAttribute(attr);
        if (val && SEND_WORD_RE.test(val)) {
          SEND_WORD_RE.lastIndex = 0;
          const safe = val.replace(SEND_WORD_RE, m => m.charAt(0) + "\u200B" + m.slice(1));
          if (safe !== val) el.setAttribute(attr, safe);
        }
        SEND_WORD_RE.lastIndex = 0;
      }
    }
  }

  function findScrollableListContainer(popup) {
    if (!popup || !popup.isConnected) return null;

    // 1. Najpierw szukaj elementu z jawna lista kontaktow (grid / list / listbox / checkboxy)
    const listSeed =
      popup.querySelector('[role="grid"], [role="listbox"], [role="list"]') ||
      popup.querySelector('[role="checkbox"], input[type="checkbox"]');

    if (listSeed) {
      let cur = listSeed;
      while (cur && cur !== popup && popup.contains(cur)) {
        const cs = getComputedStyle(cur);
        if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
          return cur;
        }
        cur = cur.parentElement;
      }
      // Jesli sam element jeszcze nie ma overflowY, wez jego bezposredni kontener ponizej popupu
      let c2 = listSeed;
      while (c2 && c2.parentElement && c2.parentElement !== popup) {
        if (c2.querySelector("header, input, [contenteditable='true']")) break;
        c2 = c2.parentElement;
      }
      if (c2 && c2 !== popup && !c2.querySelector("header, input, [contenteditable='true']")) {
        return c2;
      }
    }

    // 2. Zapasowo: dowolny kontener ze scrollowaniem pionowym, ktory nie zawiera naglowka ani pola wyszukiwania
    const divs = popup.querySelectorAll("div");
    let best = null;
    let bestScore = -1;
    for (const d of divs) {
      if (d.querySelector('header, input, [contenteditable="true"], [role="textbox"]')) continue;
      const cs = getComputedStyle(d);
      const isScrollable = cs.overflowY === "auto" || cs.overflowY === "scroll" || d.scrollHeight > d.clientHeight + 20;
      if (!isScrollable) continue;
      const r = d.getBoundingClientRect();
      const score = r.width * Math.max(1, r.height) + (d.scrollHeight > 100 ? 100000 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return best;
  }

  function layoutPickerInternals(popup) {
    if (!popup || !popup.isConnected) return;

    const scrollEl = findScrollableListContainer(popup);
    if (!scrollEl) {
      // Nawet gdy trwa jeszcze ladowanie (spinner C), rozciagnij glownego wrappera na 100% wysokosci
      if (popup.children.length === 1) {
        const onlyChild = popup.firstElementChild;
        if (onlyChild && onlyChild.nodeType === 1) {
          onlyChild.setAttribute("data-wak-mod-flex", "1");
        }
      }
      return;
    }

    if (scrollEl.getAttribute("data-wak-mod-scroll") !== "1") {
      scrollEl.setAttribute("data-wak-mod-scroll", "1");
    }

    // Oznacz lancuch flex od scrollEl w gore az do popup, a rodzenstwo (naglowek / search / dolny pasek Wyslij) oznacz jako flex-shrink: 0
    let cur = scrollEl;
    while (cur && cur !== popup && popup.contains(cur)) {
      const parent = cur.parentElement;
      if (!parent || !popup.contains(parent)) break;
      if (parent !== popup && parent.getAttribute("data-wak-mod-flex") !== "1") {
        parent.setAttribute("data-wak-mod-flex", "1");
      }
      for (const sib of Array.from(parent.children)) {
        if (sib === cur || sib.nodeType !== 1) continue;
        if (sib.getAttribute("data-wak-mod-bar") !== "1") {
          sib.setAttribute("data-wak-mod-bar", "1");
        }
      }
      cur = parent;
    }
  }

  function findActiveModal() {
    const popups = Array.from(document.querySelectorAll('[data-animate-modal-popup="true"]')).filter(p => {
      if (!p.isConnected) return false;
      if (p.closest("#wak-msg-sheet-host, #wak-con-panel")) return false;
      if (isRealMediaEditor(p)) return false;
      const cs = getComputedStyle(p);
      return cs.display !== "none";
    });

    let popup = popups[popups.length - 1] || null;

    if (!popup) {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(d => {
        if (!d.isConnected) return false;
        if (d.closest("#main, #side, #pane-side, #wak-con-panel, #wak-msg-sheet-host, [data-wak-react-bar='1']")) return false;
        if (isRealMediaEditor(d)) return false;
        const cs = getComputedStyle(d);
        if (cs.display === "none") return false;
        const txt = (d.textContent || "").trim();
        if (txt.length < 4) return false;
        return PICKER_TITLE_RE.test(txt) || !!d.querySelector('[data-animate-modal-body="true"]');
      });
      popup = dialogs[dialogs.length - 1] || null;
    }

    if (!popup) return null;

    let backdrop =
      popup.closest('[data-animate-modal-backdrop="true"]') ||
      (popup.parentElement && popup.parentElement !== document.body && popup.parentElement.id !== "app" ? popup.parentElement : null);

    // Jesli bezposredni rodzic jest wewnatrz wiekszego overlayu (np. position:fixed; inset:0), podnies backdrop o 1 poziom
    if (backdrop && backdrop.parentElement && backdrop.parentElement !== document.body && backdrop.parentElement.id !== "app") {
      const pcs = getComputedStyle(backdrop.parentElement);
      const pr = backdrop.parentElement.getBoundingClientRect();
      if (
        !backdrop.parentElement.querySelector("#main, #side, .wak-workspace") &&
        (pcs.position === "fixed" || pcs.position === "absolute") &&
        pr.width >= (window.innerWidth || 360) - 20 &&
        pr.height >= 200
      ) {
        backdrop = backdrop.parentElement;
      }
    }

    return { popup, backdrop };
  }

  let activePopup = null;
  let activeBackdrop = null;
  let activeModalObserver = null;
  let resizePingTimer = 0;

  function triggerVirtualizerResize() {
    try {
      window.dispatchEvent(new Event("resize"));
    } catch (_) {}
  }

  function clearActiveModal() {
    if (activeModalObserver) {
      activeModalObserver.disconnect();
      activeModalObserver = null;
    }
    if (resizePingTimer) {
      clearTimeout(resizePingTimer);
      resizePingTimer = 0;
    }

    document.documentElement.classList.remove("wak-mod-open", "wak-mod-picker-open");

    [
      "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop",
      "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll", "data-wak-mod-bar"
    ].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });

    activePopup = null;
    activeBackdrop = null;
    allowedModalFocusEl = null;
  }

  function immunizeWholeModalTree(backdrop, popup) {
    const root = backdrop || popup;
    if (!root || !root.isConnected) return;

    stripForeignInterference(root);
    if (popup && popup !== root) stripForeignInterference(popup);

    const desc = root.querySelectorAll("*");
    for (const el of desc) {
      stripForeignInterference(el);
    }

    // Przodkowie do #app (zatrzymaj przed #main / #side / .wak-workspace)
    let p = root.parentElement;
    while (p && p !== document.body && p !== document.documentElement && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector("#main, #side, .wak-workspace")) break;
      stripForeignInterference(p);
      if (p.getAttribute("data-wak-mod-anc") !== "1") {
        p.setAttribute("data-wak-mod-anc", "1");
      }
      p = p.parentElement;
    }

    // Jesli v6.8 albo media-emoji-fix mylnie wlaczyl wak-emoji-open przez ten modal -> natychmiast zdejmij!
    const hasRealEmojiPanel = !!document.querySelector(
      '[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]):not([data-wak-emoji-closing="1"])'
    );
    if (!hasRealEmojiPanel) {
      document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    }
    document.documentElement.classList.remove("wak-mef-editor-open", "wak-vsf-open");
  }

  function attachModalGuard(root, popup) {
    if (activeModalObserver) {
      activeModalObserver.disconnect();
      activeModalObserver = null;
    }
    if (!root) return;

    let busy = false;
    activeModalObserver = new MutationObserver(() => {
      if (busy || !activePopup || !activePopup.isConnected) return;
      busy = true;
      try {
        immunizeWholeModalTree(activeBackdrop, activePopup);
        const type = isPickerModal(activePopup) ? "picker" : "dialog";
        if (activePopup.getAttribute("data-wak-mod-type") !== type) {
          activePopup.setAttribute("data-wak-mod-type", type);
        }
        document.documentElement.classList.toggle("wak-mod-picker-open", type === "picker");
        if (type === "picker") {
          shieldSendButtonsFromMediaEditor(activePopup);
          layoutPickerInternals(activePopup);
        }
      } finally {
        busy = false;
      }
    });

    activeModalObserver.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "class", "style", "data-icon", "aria-label",
        "data-wak-emoji-panel", "data-wak-emoji-body", "data-wak-emoji-shell",
        "data-wak-emoji-stage", "data-wak-mef-prepin", "data-wak-mef-editor", "data-wak-media-editor"
      ]
    });
  }

  function syncActiveModal() {
    syncVhVar();

    const found = findActiveModal();
    if (!found) {
      if (activePopup || document.documentElement.classList.contains("wak-mod-open")) {
        clearActiveModal();
      }
      return;
    }

    const { popup, backdrop } = found;
    const isNew = popup !== activePopup;

    if (isNew) {
      if (activePopup) clearActiveModal();
      activePopup = popup;
      activeBackdrop = backdrop;

      // Zablokuj automatyczne wyskoczenie klawiatury na polu wyszukiwania przez pierwsze 1100ms
      allowedModalFocusEl = null;
      blockModalAutoFocusUntil = Date.now() + 1100;
      const act = document.activeElement;
      if (act && act !== document.body && popup.contains(act)) {
        try { act.blur(); } catch (_) {}
      }

      attachModalGuard(backdrop || popup, popup);
    }

    const type = isPickerModal(popup) ? "picker" : "dialog";

    document.documentElement.classList.add("wak-mod-open");
    document.documentElement.classList.toggle("wak-mod-picker-open", type === "picker");

    if (backdrop && backdrop.getAttribute("data-wak-mod-backdrop") !== "1") {
      backdrop.setAttribute("data-wak-mod-backdrop", "1");
    }
    if (popup.getAttribute("data-wak-mod-popup") !== "1") {
      popup.setAttribute("data-wak-mod-popup", "1");
    }
    if (popup.getAttribute("data-wak-mod-type") !== type) {
      popup.setAttribute("data-wak-mod-type", type);
    }

    immunizeWholeModalTree(backdrop, popup);

    if (type === "picker") {
      shieldSendButtonsFromMediaEditor(popup);
      layoutPickerInternals(popup);
    }

    if (isNew) {
      console.log("[WAk Modal Fix v1] Zabezpieczono modal:", {
        type,
        vh: getVh(),
        title: (popup.textContent || "").trim().slice(0, 36)
      });
      // Po ustawieniu poprawnej wysokosci pickera odswiez wirtualna liste kontaktow
      if (resizePingTimer) clearTimeout(resizePingTimer);
      resizePingTimer = setTimeout(() => {
        if (!activePopup || !activePopup.isConnected) return;
        immunizeWholeModalTree(activeBackdrop, activePopup);
        if (activePopup.getAttribute("data-wak-mod-type") === "picker") {
          layoutPickerInternals(activePopup);
          triggerVirtualizerResize();
        }
        setTimeout(() => {
          if (activePopup && activePopup.isConnected && activePopup.getAttribute("data-wak-mod-type") === "picker") {
            layoutPickerInternals(activePopup);
            triggerVirtualizerResize();
          }
        }, 220);
      }, 90);
    }
  }

  let scanRaf = 0;
  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncActiveModal();
      } catch (e) {
        console.error("[WAk Modal Fix v1]", e);
      }
    });
  }

  // Swiadome tapniecie uzytkownika w pole wyszukiwania wewnatrz modalu od razu pozwala na fokus i klawiature
  window.addEventListener(
    "touchstart",
    e => {
      if (!activePopup || !e.target || !activePopup.contains(e.target)) return;
      const inp = e.target.closest && e.target.closest('input, textarea, [contenteditable="true"], [role="textbox"]');
      if (inp) {
        blockModalAutoFocusUntil = 0;
        allowedModalFocusEl = inp;
      }
    },
    { capture: true, passive: true }
  );

  window.addEventListener("resize", scheduleSync, true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, true);
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__modalFixV1Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (activePopup && activePopup.isConnected) {
        const closeBtn = activePopup.querySelector(
          'button[aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Zamknij" i], [role="button"][aria-label*="Close" i], [data-icon="x"], [data-icon="ic-close"]'
        );
        const btn = closeBtn ? (closeBtn.closest('button, [role="button"]') || closeBtn) : null;
        if (btn) {
          try { btn.click(); } catch (_) {}
        } else {
          try {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", keyCode: 27, bubbles: true }));
          } catch (_) {}
        }
        setTimeout(scheduleSync, 120);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__modalFixV1Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    injectStyles();
    syncVhVar();
    hookBackButton();

    const bodyObs = new MutationObserver(scheduleSync);
    bodyObs.observe(document.body, { childList: true, subtree: true });

    setInterval(syncActiveModal, 350);
    syncActiveModal();
    console.log("[WAk Modal Fix v1] Aktywny! (Chroni Przekaz/modale przed v6.8 i media-emoji-fix + blokada auto-klawiatury)");
  }

  start();
})();
