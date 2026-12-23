(() => {
  if (window.__wakModalFixV2) return;
  window.__wakModalFixV2 = true;
  window.__wakModalFixV1 = true;

  const STYLE_ID = "wak-modal-fix-v2-style";
  const RESCUE_BAR_ID = "wak-mod-rescue-send";

  [
    "wak-modal-fix-v1-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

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
    "data-wak-mef-anc", "data-wak-vsf-anc", "data-wak-mef-edcol", "data-wak-mef-edhide",
    "data-wak-mef-spacer", "data-wak-mef-passthrough", "data-wak-mef-close"
  ];

  const FOREIGN_INLINE_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height", "min-height",
    "transform", "translate", "scale", "opacity", "visibility", "pointer-events", "z-index", "display"
  ];

  // =========================================================================
  // 1. CHIRURGICZNA BLOKADA AUTO-FOKUSA W NOWO OTWARTYCH MODALACH
  //    (nie wyskakuje klawiatura przy wejsciu w "Przekaz", ale tapniecie w "Wyszukaj" ja wlacza)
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
      /* #main nigdy nie kurczy sie pod otwartym modalem */
      html.wak-v62.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mod-open #main,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open #main {
        height: 100% !important;
        max-height: 100% !important;
      }

      /* Ukryj dolna nawigacje i FAB-y pod pelnoekranowym pickerem */
      html.wak-v62.wak-mod-picker-open #wak-bottom-nav,
      html.wak-v62.wak-mod-picker-open #wak-fabs-wrap,
      html.wak-v62.wak-mod-picker-open #wak-calls-fab {
        display: none !important;
      }

      /* Zlam zawierajacy blok przodkow modalu */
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

      /* Tlo modalu */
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

      /* TYP 1: Pelny modal z lista kontaktow ("Przekaz wiadomosc do", "Dodaj czlonkow") */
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

      /* Lancuch kontenerow flex wewnatrz pickera — scisle dopasowany do wysokosci karty (ZERO wypychania stopki!) */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-flex="1"] {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 0% !important;
        min-height: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: 100% !important;
        max-height: 100% !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }

      /* Przewijana lista kontaktow (BEZ naglowka i BEZ stopki!) */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        flex: 1 1 0% !important;
        min-height: 0 !important;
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

      /* Przypiete paski (naglowek, wyszukiwarka) — nigdy nie uciekaja przy scrollowaniu! */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-bar="1"] {
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      /* Stopka z wybranymi odbiorcami i zielonym przyciskiem Wyslij — ZAWSZE na dole, w 100% widoczna i klikalna! */
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-footer="1"] {
        position: relative !important;
        inset: auto !important;
        left: auto !important;
        right: auto !important;
        top: auto !important;
        bottom: auto !important;
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        min-height: 58px !important;
        height: auto !important;
        transform: none !important;
        translate: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        overflow: visible !important;
        box-sizing: border-box !important;
        z-index: 9935 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-footer="1"] * {
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-sendbtn="1"] {
        flex-shrink: 0 !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9940 !important;
      }

      /* TYP 2: Kompaktowe okna potwierdzen ("Usunac wiadomosc?", "Przypnij") */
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

      /* Awaryjny pasek Wyslij — pokazuje sie TYLKO jesli natywny przycisk Wyslij jest schowany poza ekranem */
      #${RESCUE_BAR_ID} {
        position: fixed !important;
        left: 16px !important;
        right: 16px !important;
        bottom: 16px !important;
        z-index: 99985 !important;
        background: #202c33 !important;
        border: 1px solid #2f3f48 !important;
        border-radius: 16px !important;
        padding: 10px 12px 10px 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.65) !important;
        font-family: system-ui, -apple-system, sans-serif !important;
        box-sizing: border-box !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-names {
        color: #e9edef !important;
        font-size: 14px !important;
        font-weight: 500 !important;
        white-space: nowrap !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        flex: 1 1 auto !important;
        min-width: 0 !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-btn {
        background: #00a884 !important;
        color: #111b21 !important;
        border: none !important;
        border-radius: 999px !important;
        padding: 10px 18px !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        display: inline-flex !important;
        align-items: center !important;
        gap: 6px !important;
        flex: 0 0 auto !important;
        cursor: pointer !important;
      }
      #${RESCUE_BAR_ID} .wak-rs-btn:active {
        background: #06cf9c !important;
        transform: scale(0.97) !important;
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

  function stripZeroWidth(str) {
    return (str || "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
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
    if (popup.querySelector('input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"]')) {
      return true;
    }
    if (popup.querySelector('[role="grid"], [role="listbox"], [role="list"], [role="checkbox"], input[type="checkbox"]')) {
      return true;
    }
    return false;
  }

  function isSendButtonEl(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.closest(`#${RESCUE_BAR_ID}, #main, #side, #wak-con-panel, #wak-msg-sheet-host`)) return false;
    if (el.closest('[role="listitem"], [role="row"]')) return false;

    const aria = stripZeroWidth(el.getAttribute("aria-label")).toLowerCase();
    const title = stripZeroWidth(el.getAttribute("title")).toLowerCase();
    const lbl = aria || title;
    if (lbl === "wyślij" || lbl === "send" || lbl.startsWith("wyślij ") || lbl.startsWith("send ")) {
      return true;
    }
    if (el.querySelector('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i]')) {
      return true;
    }
    const svgTitle = el.querySelector("svg title");
    if (svgTitle) {
      const st = stripZeroWidth(svgTitle.textContent).toLowerCase();
      if (/send|przekaż|forward|paper-plane/.test(st)) return true;
    }
    return false;
  }

  function findSendButtonInModal(popup, backdrop) {
    const scopes = [popup, backdrop].filter(Boolean);
    for (const scope of scopes) {
      const btns = scope.querySelectorAll('button, [role="button"]');
      for (const btn of btns) {
        if (isSendButtonEl(btn)) return btn;
      }
      // Szukaj tez bezposrednio po ikonie/SVG title
      const icons = scope.querySelectorAll('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i], svg title');
      for (const ic of icons) {
        if (ic.tagName.toLowerCase() === "title") {
          const st = stripZeroWidth(ic.textContent).toLowerCase();
          if (!/send|wds-ic-send/.test(st)) continue;
        }
        const btn = ic.closest('button, [role="button"], div[tabindex="0"]');
        if (btn && !btn.closest('[role="listitem"], [role="row"]')) return btn;
      }
    }

    // Zapasowo: jesli WhatsApp wyrenderowal przycisk Wyslij w osobnym portalu poza backdropem
    const globalBtns = document.querySelectorAll('button, [role="button"]');
    for (const btn of globalBtns) {
      if (isSendButtonEl(btn)) return btn;
    }
    return null;
  }

  function getCheckedCountAndNames(popup) {
    if (!popup || !popup.isConnected) return { count: 0, names: [] };
    const checked = Array.from(
      popup.querySelectorAll('input[type="checkbox"]:checked, [role="checkbox"][aria-checked="true"], [aria-checked="true"]')
    );
    const names = [];
    for (const ch of checked) {
      const row = ch.closest('[role="listitem"], [role="row"], [role="button"], div');
      if (row) {
        const titleEl = row.querySelector('span[title], span[dir="auto"]');
        const nm = titleEl ? (titleEl.getAttribute("title") || titleEl.textContent || "").trim() : "";
        if (nm && !names.includes(nm)) names.push(nm);
      }
    }
    return { count: checked.length, names };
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

    if (
      node.classList.contains("wak-emoji-panel") ||
      node.classList.contains("wak-modal-fit") ||
      node.classList.contains("wak-pane-hide")
    ) {
      node.classList.remove("wak-emoji-panel", "wak-modal-fit", "wak-pane-hide");
      touched = true;
    }

    let hadForeign = false;
    for (const attr of V68_EMOJI_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadForeign = true;
        touched = true;
      }
    }
    for (const attr of FOREIGN_EDITOR_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadForeign = true;
        touched = true;
      }
    }

    if (hadForeign) {
      for (const prop of FOREIGN_INLINE_PROPS) {
        if (node.style.getPropertyValue(prop)) {
          node.style.removeProperty(prop);
        }
      }
    }

    return touched;
  }

  function shieldSendButtonsFromMediaEditor(popup) {
    if (!popup || !popup.isConnected) return;
    const targets = popup.querySelectorAll('[data-icon*="send" i], button[aria-label], [role="button"][aria-label], [title]');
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

  function containsHeaderOrSearch(el) {
    if (!el || !el.querySelector) return false;
    return !!el.querySelector('header, input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"]');
  }

  // KLUCZOWA NAPRAWA v2: NIGDY nie zwracaj kontenera, ktory zawiera <header> lub pole wyszukiwania!
  // Dzieki temu naglowek "Przekaz wiadomosc do" i stopka z przyciskiem Wyslij sa ZAWSZE przypiete!
  function findScrollableListContainer(popup) {
    if (!popup || !popup.isConnected) return null;

    const listSeed =
      popup.querySelector('[role="grid"], [role="listbox"], [role="list"]') ||
      popup.querySelector('[role="checkbox"], input[type="checkbox"]');

    if (listSeed) {
      let cur = listSeed;
      let highestSafe = null;
      while (cur && cur !== popup && popup.contains(cur)) {
        if (containsHeaderOrSearch(cur)) break;
        highestSafe = cur;
        const cs = getComputedStyle(cur);
        if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
          return cur;
        }
        cur = cur.parentElement;
      }
      if (highestSafe) return highestSafe;
    }

    const divs = popup.querySelectorAll("div");
    let best = null;
    let bestScore = -1;
    for (const d of divs) {
      if (containsHeaderOrSearch(d)) continue;
      if (d.hasAttribute("data-wak-mod-footer") || d.querySelector('[data-wak-mod-sendbtn="1"]')) continue;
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

  function findFooterContainerFromSendBtn(sendBtn, popup, scrollEl) {
    if (!sendBtn || !popup || !popup.contains(sendBtn)) return null;
    let cur = sendBtn;
    let best = sendBtn.parentElement && popup.contains(sendBtn.parentElement) ? sendBtn.parentElement : sendBtn;
    while (cur && cur !== popup && popup.contains(cur)) {
      if (containsHeaderOrSearch(cur)) break;
      if (scrollEl && (cur === scrollEl || cur.contains(scrollEl))) break;
      if (cur.querySelector('[role="checkbox"], input[type="checkbox"], [role="list"], [role="grid"]')) break;
      best = cur;
      cur = cur.parentElement;
    }
    return best;
  }

  function removeRescueBar() {
    const bar = document.getElementById(RESCUE_BAR_ID);
    if (bar) bar.remove();
  }

  function isElementVisiblyOnScreen(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.15) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || 360;
    const vh = getVh();
    return (
      r.width >= 24 &&
      r.height >= 24 &&
      r.left >= -4 &&
      r.right <= vw + 4 &&
      r.top >= 40 &&
      r.bottom <= vh + 4
    );
  }

  function syncRescueSendBar(sendBtn, checkedInfo) {
    if (!checkedInfo || checkedInfo.count === 0) {
      removeRescueBar();
      return;
    }

    // Jesli natywny przycisk Wyslij jest normalnie widoczny na ekranie -> nie pokazuj naszego paska awaryjnego!
    if (sendBtn && isElementVisiblyOnScreen(sendBtn)) {
      removeRescueBar();
      return;
    }

    if (!sendBtn) {
      removeRescueBar();
      return;
    }

    let bar = document.getElementById(RESCUE_BAR_ID);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = RESCUE_BAR_ID;
      bar.setAttribute("data-wak-mef-notemoji", "1");
      bar.setAttribute("data-wak-emoji-closing", "1");

      const namesEl = document.createElement("div");
      namesEl.className = "wak-rs-names";
      bar.appendChild(namesEl);

      const btnEl = document.createElement("button");
      btnEl.type = "button";
      btnEl.className = "wak-rs-btn";
      btnEl.textContent = "Wyślij ➤";
      bar.appendChild(btnEl);

      document.body.appendChild(bar);
    }

    const namesEl = bar.querySelector(".wak-rs-names");
    const btnEl = bar.querySelector(".wak-rs-btn");
    if (namesEl) {
      namesEl.textContent =
        checkedInfo.names.length > 0
          ? checkedInfo.names.join(", ")
          : `Wybrano: ${checkedInfo.count}`;
    }
    if (btnEl) {
      btnEl.onclick = ev => {
        ev.stopPropagation();
        const liveBtn = findSendButtonInModal(activePopup, activeBackdrop) || sendBtn;
        if (liveBtn && liveBtn.isConnected) {
          try {
            liveBtn.click();
          } catch (_) {}
          removeRescueBar();
          setTimeout(scheduleSync, 150);
        }
      };
    }
  }

  let lastLoggedCheckedCount = -1;

  function layoutPickerInternals(popup, backdrop) {
    if (!popup || !popup.isConnected) return;

    // Wyczysc stare oznaczenia scroll/bar/footer, jesli kiedys trafily na kontener z naglowkiem
    popup.querySelectorAll('[data-wak-mod-scroll="1"]').forEach(el => {
      if (containsHeaderOrSearch(el)) {
        el.removeAttribute("data-wak-mod-scroll");
      }
    });

    const scrollEl = findScrollableListContainer(popup);

    // 1. Zabezpiecz przycisk Wyslij i jego stopke (jesli juz sa w DOM)
    const sendBtn = findSendButtonInModal(popup, backdrop);
    let footerEl = null;
    if (sendBtn) {
      if (sendBtn.getAttribute("data-wak-mod-sendbtn") !== "1") {
        sendBtn.setAttribute("data-wak-mod-sendbtn", "1");
      }
      footerEl = findFooterContainerFromSendBtn(sendBtn, popup, scrollEl);
      if (footerEl) {
        if (footerEl.getAttribute("data-wak-mod-footer") !== "1") {
          footerEl.setAttribute("data-wak-mod-footer", "1");
        }
        footerEl.removeAttribute("data-wak-mod-scroll");
      }
    }

    // 2. Zbuduj czysty pionowy flex: naglowek (bar) + wyszukiwarka (bar) + lista (scroll flex:1) + stopka (footer)
    if (!scrollEl) {
      if (popup.children.length === 1) {
        const onlyChild = popup.firstElementChild;
        if (onlyChild && onlyChild.nodeType === 1) {
          onlyChild.setAttribute("data-wak-mod-flex", "1");
        }
      }
    } else {
      if (scrollEl.getAttribute("data-wak-mod-scroll") !== "1") {
        scrollEl.setAttribute("data-wak-mod-scroll", "1");
      }
      scrollEl.removeAttribute("data-wak-mod-bar");
      scrollEl.removeAttribute("data-wak-mod-flex");

      let cur = scrollEl;
      while (cur && cur !== popup && popup.contains(cur)) {
        const parent = cur.parentElement;
        if (!parent || !popup.contains(parent)) break;
        if (parent !== popup) {
          if (parent.getAttribute("data-wak-mod-flex") !== "1") {
            parent.setAttribute("data-wak-mod-flex", "1");
          }
          parent.removeAttribute("data-wak-mod-scroll");
          parent.removeAttribute("data-wak-mod-bar");
        }
        for (const sib of Array.from(parent.children)) {
          if (sib === cur || sib.nodeType !== 1) continue;
          if (sib.getAttribute("data-wak-mod-footer") === "1") continue;
          if (footerEl && (sib === footerEl || sib.contains(footerEl))) {
            sib.setAttribute("data-wak-mod-footer", "1");
            continue;
          }
          if (sib.getAttribute("data-wak-mod-bar") !== "1") {
            sib.setAttribute("data-wak-mod-bar", "1");
          }
        }
        cur = parent;
      }
    }

    // 3. Sprawdz, czy po zaznaczeniu kontaktu przycisk Wyslij jest widoczny; jak nie — pokaz pasek awaryjny!
    const checkedInfo = getCheckedCountAndNames(popup);
    syncRescueSendBar(sendBtn, checkedInfo);

    if (checkedInfo.count !== lastLoggedCheckedCount && checkedInfo.count > 0) {
      lastLoggedCheckedCount = checkedInfo.count;
      const sr = sendBtn ? sendBtn.getBoundingClientRect() : null;
      const fr = footerEl ? footerEl.getBoundingClientRect() : null;
      console.log("[WAk Modal Fix v2] Wybrano odbiorce:", {
        count: checkedInfo.count,
        sendBtn: sr ? `${Math.round(sr.left)},${Math.round(sr.top)} ${Math.round(sr.width)}x${Math.round(sr.height)}` : "BRAK",
        footer: fr ? `${Math.round(fr.top)}..${Math.round(fr.bottom)} (${Math.round(fr.width)}x${Math.round(fr.height)})` : "BRAK",
        rescueShown: !!document.getElementById(RESCUE_BAR_ID)
      });
    } else if (checkedInfo.count === 0) {
      lastLoggedCheckedCount = 0;
    }
  }

  function findActiveModal() {
    const popups = Array.from(document.querySelectorAll('[data-animate-modal-popup="true"]')).filter(p => {
      if (!p.isConnected) return false;
      if (p.closest(`#wak-msg-sheet-host, #wak-con-panel, #${RESCUE_BAR_ID}`)) return false;
      if (isRealMediaEditor(p)) return false;
      const cs = getComputedStyle(p);
      return cs.display !== "none";
    });

    let popup = popups[popups.length - 1] || null;

    if (!popup) {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(d => {
        if (!d.isConnected) return false;
        if (d.closest(`#main, #side, #pane-side, #wak-con-panel, #wak-msg-sheet-host, #${RESCUE_BAR_ID}, [data-wak-react-bar="1"]`)) return false;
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
    removeRescueBar();
    lastLoggedCheckedCount = -1;

    document.documentElement.classList.remove("wak-mod-open", "wak-mod-picker-open");

    [
      "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop",
      "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll",
      "data-wak-mod-bar", "data-wak-mod-footer", "data-wak-mod-sendbtn"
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

    let p = root.parentElement;
    while (p && p !== document.body && p !== document.documentElement && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector("#main, #side, .wak-workspace")) break;
      stripForeignInterference(p);
      if (p.getAttribute("data-wak-mod-anc") !== "1") {
        p.setAttribute("data-wak-mod-anc", "1");
      }
      p = p.parentElement;
    }

    const hasRealEmojiPanel = !!document.querySelector(
      '[data-wak-emoji-panel="1"]:not([data-wak-mef-notemoji="1"]):not([data-wak-emoji-closing="1"])'
    );
    if (!hasRealEmojiPanel) {
      document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    }
    document.documentElement.classList.remove("wak-mef-editor-open", "wak-vsf-open");
  }

  function attachModalGuard(root) {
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
          layoutPickerInternals(activePopup, activeBackdrop);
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
        "class", "style", "data-icon", "aria-label", "aria-checked", "checked",
        "data-wak-emoji-panel", "data-wak-emoji-body", "data-wak-emoji-shell",
        "data-wak-emoji-stage", "data-wak-mef-prepin", "data-wak-mef-editor",
        "data-wak-media-editor", "data-wak-vsf-editor", "data-wak-mef-edhide", "data-wak-mef-spacer"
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

      allowedModalFocusEl = null;
      blockModalAutoFocusUntil = Date.now() + 1100;
      const act = document.activeElement;
      if (act && act !== document.body && popup.contains(act)) {
        try { act.blur(); } catch (_) {}
      }

      attachModalGuard(backdrop || popup);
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
      layoutPickerInternals(popup, backdrop);
    }

    if (isNew) {
      console.log("[WAk Modal Fix v2] Zabezpieczono modal:", {
        type,
        vh: getVh(),
        title: (popup.textContent || "").trim().slice(0, 36)
      });
      if (resizePingTimer) clearTimeout(resizePingTimer);
      resizePingTimer = setTimeout(() => {
        if (!activePopup || !activePopup.isConnected) return;
        immunizeWholeModalTree(activeBackdrop, activePopup);
        if (activePopup.getAttribute("data-wak-mod-type") === "picker") {
          shieldSendButtonsFromMediaEditor(activePopup);
          layoutPickerInternals(activePopup, activeBackdrop);
          triggerVirtualizerResize();
        }
        setTimeout(() => {
          if (activePopup && activePopup.isConnected && activePopup.getAttribute("data-wak-mod-type") === "picker") {
            shieldSendButtonsFromMediaEditor(activePopup);
            layoutPickerInternals(activePopup, activeBackdrop);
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
        console.error("[WAk Modal Fix v2]", e);
      }
    });
  }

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

  // Po kazdym kliknieciu w checkbox od razu sprawdz stopke i przycisk Wyslij
  window.addEventListener(
    "click",
    e => {
      if (!activePopup || !e.target || !activePopup.contains(e.target)) return;
      [30, 120, 260].forEach(ms => setTimeout(scheduleSync, ms));
    },
    true
  );

  window.addEventListener("resize", scheduleSync, true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, true);
  }

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__modalFixV2Wrapped) return;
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
    wrapped.__modalFixV2Wrapped = true;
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
    console.log("[WAk Modal Fix v2] Aktywny! (Przypiety naglowek + widoczny przycisk Wyslij w Przekaz)");
  }

  start();
})();
