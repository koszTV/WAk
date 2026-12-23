(() => {
  if (window.__wakModalFixV5) return;
  window.__wakModalFixV5 = true;
  window.__wakModalFixV4 = true;
  window.__wakModalFixV3 = true;
  window.__wakModalFixV2 = true;
  window.__wakModalFixV1 = true;

  const STYLE_ID = "wak-modal-fix-v5-style";
  const RESCUE_BAR_ID = "wak-mod-rescue-send";

  [
    "wak-modal-fix-v1-style",
    "wak-modal-fix-v2-style",
    "wak-modal-fix-v3-style",
    "wak-modal-fix-v4-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop", "data-wak-mod-for",
    "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll",
    "data-wak-mod-bar", "data-wak-mod-footer", "data-wak-mod-sendbtn", "data-wak-mod-wide"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const PICKER_TITLE_RE = /(przekaż wiadomość|przekaż|forward message|forward to|wybierz czat|wybierz kontakt|wybierz odbiorc|dodaj członków|dodaj uczestników|nowa grupa|nowa społeczność|zaproś do grupy|select chat|select contact|add members|add participants|new group|share to|wyślij kontakty|send contacts)/i;
  const MEDIA_EDITOR_RE = /(dodaj opis|dodaj podpis|add a caption|brak dostępnego podglądu|no preview available)/i;
  const SEND_WORD_RE = /(wyślij|send)/gi;

  const FOREIGN_SELECTOR = [
    "[data-wak-emoji-panel]", "[data-wak-emoji-wrap]", "[data-wak-emoji-shell]",
    "[data-wak-emoji-stage]", "[data-wak-emoji-bottombar]", "[data-wak-emoji-body]",
    "[data-wak-emoji-bar]", "[data-wak-emoji-row]", "[data-wak-emoji-flex]",
    "[data-wak-emoji-gridrow]", "[data-wak-emoji-widefix]", "[data-wak-mef-prepin]",
    "[data-wak-mef-erow]", "[data-wak-mef-ewide]", "[data-wak-mef-noscroll]",
    "[data-wak-mef-editor]", "[data-wak-media-editor]", "[data-wak-vsf-editor]",
    "[data-wak-mef-anc]", "[data-wak-vsf-anc]", "[data-wak-mef-edcol]",
    "[data-wak-mef-edhide]", "[data-wak-mef-spacer]", "[data-wak-mef-passthrough]",
    "[data-wak-mef-close]", ".wak-emoji-panel", ".wak-modal-fit", ".wak-pane-hide"
  ].join(", ");

  const FOREIGN_ATTRS = [
    "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
    "data-wak-emoji-stage", "data-wak-emoji-bottombar", "data-wak-emoji-body",
    "data-wak-emoji-bar", "data-wak-emoji-row", "data-wak-emoji-flex",
    "data-wak-emoji-gridrow", "data-wak-emoji-widefix",
    "data-wak-mef-prepin", "data-wak-mef-erow", "data-wak-mef-ewide", "data-wak-mef-noscroll",
    "data-wak-mef-editor", "data-wak-media-editor", "data-wak-vsf-editor",
    "data-wak-mef-anc", "data-wak-vsf-anc", "data-wak-mef-edcol", "data-wak-mef-edhide",
    "data-wak-mef-spacer", "data-wak-mef-passthrough", "data-wak-mef-close"
  ];

  const FOREIGN_INLINE_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height", "min-height",
    "transform", "translate", "scale", "opacity", "visibility", "pointer-events", "z-index", "display"
  ];

  // Blokada auto-fokusa klawiatury przy otwieraniu modalu (tapniecie w pole szukania od razu ja wlacza)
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
      html.wak-v62.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mod-open #main,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open .wak-workspace,
      html.wak-v62.wak-mef-on.wak-mode-chat.wak-mod-open #main {
        height: 100% !important;
        max-height: 100% !important;
      }

      html.wak-v62.wak-mod-picker-open #wak-bottom-nav,
      html.wak-v62.wak-mod-picker-open #wak-fabs-wrap,
      html.wak-v62.wak-mod-picker-open #wak-calls-fab {
        display: none !important;
      }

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
        padding: 12px !important;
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

      html.wak-v62.wak-mod-on [data-wak-mod-backdrop="1"][data-wak-mod-for="picker"] {
        padding: 0 !important;
        margin: 0 !important;
        background: #111b21 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] {
        position: relative !important;
        inset: auto !important;
        left: auto !important;
        top: auto !important;
        right: auto !important;
        bottom: auto !important;
        width: 100vw !important;
        max-width: 100vw !important;
        min-width: 0 !important;
        height: var(--wak-mod-vh, 100dvh) !important;
        max-height: var(--wak-mod-vh, 100dvh) !important;
        min-height: 220px !important;
        margin: 0 !important;
        padding: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        border-radius: 0 !important;
        transform: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9925 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] * {
        max-width: 100% !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] div,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] section,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] header,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] footer,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] main,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] ul,
      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] li {
        min-width: 0 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"] [data-wak-mod-wide="1"] {
        width: 100% !important;
        max-width: 100% !important;
        min-width: 0 !important;
        left: auto !important;
        right: auto !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-flex="1"] {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 0% !important;
        min-height: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        margin: 0 !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        flex: 1 1 0% !important;
        min-height: 0 !important;
        max-height: none !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch !important;
        overscroll-behavior: contain !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        box-sizing: border-box !important;
      }

      /* Zostaw na dole miejsce na pasek Wyslij, zeby ostatni kontakt nie chowal sie pod przyciskiem */
      html.wak-v62.wak-mod-picker-has-rescue [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-scroll="1"] {
        padding-bottom: 76px !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-popup="1"][data-wak-mod-type="picker"] [data-wak-mod-bar="1"] {
        flex: 0 0 auto !important;
        flex-shrink: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow-x: hidden !important;
        box-sizing: border-box !important;
      }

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
        min-height: 60px !important;
        height: auto !important;
        padding-left: 12px !important;
        padding-right: 12px !important;
        transform: none !important;
        translate: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        overflow: visible !important;
        box-sizing: border-box !important;
        z-index: 9935 !important;
      }

      html.wak-v62.wak-mod-on [data-wak-mod-sendbtn="1"] {
        flex-shrink: 0 !important;
        opacity: 1 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        z-index: 9940 !important;
      }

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

      #${RESCUE_BAR_ID} {
        position: fixed !important;
        left: 10px !important;
        right: 10px !important;
        bottom: 10px !important;
        z-index: 99985 !important;
        background: #202c33 !important;
        border: 1px solid #2f3f48 !important;
        border-radius: 16px !important;
        padding: 10px 12px 10px 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 10px !important;
        box-shadow: 0 8px 26px rgba(0, 0, 0, 0.7) !important;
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

  function hasGreenAccentBg(el) {
    if (!el || !el.isConnected) return false;
    const bg = getComputedStyle(el).backgroundColor || "";
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return false;
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    return g >= 120 && r <= 90 && g > r + 40;
  }

  function isSendButtonEl(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.closest(`#${RESCUE_BAR_ID}, #main, #side, #wak-con-panel, #wak-msg-sheet-host`)) return false;
    if (el.closest('[role="listitem"], [role="row"], header')) return false;

    const aria = stripZeroWidth(el.getAttribute("aria-label")).toLowerCase();
    const title = stripZeroWidth(el.getAttribute("title")).toLowerCase();
    const lbl = aria || title;
    if (
      lbl === "wyślij" || lbl === "send" || lbl === "przekaż" || lbl === "forward" ||
      lbl.startsWith("wyślij ") || lbl.startsWith("send ")
    ) {
      return true;
    }
    if (el.querySelector('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i]')) {
      return true;
    }
    const svgTitle = el.querySelector("svg title");
    if (svgTitle) {
      const st = stripZeroWidth(svgTitle.textContent).toLowerCase();
      if (/send|wds-ic-send|przekaż|forward|paper-plane|checkmark/.test(st)) return true;
    }
    // Zielony okragly przycisk akcji (np. wyslij/dalej) poza naglowkiem i poza lista kontaktow
    if (el.querySelector("svg") && hasGreenAccentBg(el)) {
      const r = el.getBoundingClientRect();
      if (r.width >= 32 && r.width <= 84 && r.height >= 32 && r.height <= 84) {
        return true;
      }
    }
    return false;
  }

  function findSendButtonInModal(popup, backdrop) {
    const scopes = [popup, backdrop].filter(Boolean);
    for (const scope of scopes) {
      const btns = scope.querySelectorAll('button, [role="button"], div[tabindex="0"]');
      for (const btn of btns) {
        if (isSendButtonEl(btn)) return btn;
      }
      const icons = scope.querySelectorAll('[data-icon*="send" i], [data-wak-mod-orig-icon*="send" i], svg title');
      for (const ic of icons) {
        if (ic.tagName.toLowerCase() === "title") {
          const st = stripZeroWidth(ic.textContent).toLowerCase();
          if (!/send|wds-ic-send/.test(st)) continue;
        }
        const btn = ic.closest('button, [role="button"], div[tabindex="0"]');
        if (btn && !btn.closest('[role="listitem"], [role="row"], header')) return btn;
      }
    }

    const globalBtns = document.querySelectorAll('button, [role="button"]');
    for (const btn of globalBtns) {
      if (isSendButtonEl(btn)) return btn;
    }
    return null;
  }

  function isCheckboxChecked(el) {
    if (!el || !el.isConnected) return false;
    if (el.tagName === "INPUT" && el.type === "checkbox") return !!el.checked;
    if (el.getAttribute("aria-checked") === "true") return true;
    const innerInput = el.querySelector && el.querySelector('input[type="checkbox"]');
    if (innerInput) return !!innerInput.checked;
    return false;
  }

  function getCheckedCountAndNames(popup) {
    if (!popup || !popup.isConnected) return { count: 0, names: [] };
    const boxes = popup.querySelectorAll('input[type="checkbox"], [role="checkbox"]');
    const rowsSeen = new Set();
    const names = [];
    let count = 0;

    for (const box of boxes) {
      if (!isCheckboxChecked(box)) continue;
      const row = box.closest('[role="listitem"], [role="row"]') || box.parentElement || box;
      if (rowsSeen.has(row)) continue;
      rowsSeen.add(row);
      count++;

      const titleEl = row.querySelector('span[title], span[dir="auto"]');
      const nm = titleEl ? stripZeroWidth(titleEl.getAttribute("title") || titleEl.textContent) : "";
      if (nm && !names.includes(nm)) names.push(nm);
    }
    return { count, names };
  }

  function stripForeignOnSingleNode(node) {
    if (!node || node.nodeType !== 1) return false;
    let hadForeign = false;

    if (
      node.classList.contains("wak-emoji-panel") ||
      node.classList.contains("wak-modal-fit") ||
      node.classList.contains("wak-pane-hide")
    ) {
      node.classList.remove("wak-emoji-panel", "wak-modal-fit", "wak-pane-hide");
      hadForeign = true;
    }

    for (const attr of FOREIGN_ATTRS) {
      if (node.hasAttribute(attr)) {
        node.removeAttribute(attr);
        hadForeign = true;
      }
    }

    if (hadForeign) {
      for (const prop of FOREIGN_INLINE_PROPS) {
        if (node.style.getPropertyValue(prop)) {
          node.style.removeProperty(prop);
        }
      }
    }

    return hadForeign;
  }

  function markImmune(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.getAttribute("data-wak-mef-notemoji") !== "1") node.setAttribute("data-wak-mef-notemoji", "1");
    if (node.getAttribute("data-wak-emoji-closing") !== "1") node.setAttribute("data-wak-emoji-closing", "1");
  }

  function shieldSendButtonsFromMediaEditor(root) {
    if (!root || !root.isConnected) return;
    const targets = root.querySelectorAll(
      '[data-icon*="send" i], [aria-label*="Wyślij" i], [aria-label*="Send" i], [title*="Wyślij" i], [title*="Send" i]'
    );
    for (const el of targets) {
      if (el.closest('[role="listitem"], [role="row"]')) continue;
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

  function clampOverflowingChildren(popup) {
    if (!popup || !popup.isConnected) return;
    const vw = window.innerWidth || document.documentElement.clientWidth || 360;
    const divs = popup.querySelectorAll("div, header, footer, section");
    for (const el of divs) {
      if (el.closest('[role="listitem"], [role="row"]')) continue;
      const r = el.getBoundingClientRect();
      if (r.width > vw + 2 || r.right > vw + 2) {
        if (el.getAttribute("data-wak-mod-wide") !== "1") {
          el.setAttribute("data-wak-mod-wide", "1");
        }
      }
    }
  }

  function containsHeaderOrSearch(el) {
    if (!el || !el.querySelector) return false;
    return !!el.querySelector('header, input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"]');
  }

  function isVirtualCanvas(el) {
    if (!el || el.nodeType !== 1) return false;
    const role = el.getAttribute("role");
    if (role === "list" || role === "grid" || role === "listbox") return true;
    const hInline = el.style && el.style.height ? parseFloat(el.style.height) : 0;
    if (hInline >= 900) return true;
    return false;
  }

  function findRealScroller(popup) {
    if (!popup || !popup.isConnected) return null;

    const listSeed =
      popup.querySelector('[role="grid"], [role="listbox"], [role="list"]') ||
      popup.querySelector('[role="checkbox"], input[type="checkbox"]');

    if (listSeed) {
      let cur = listSeed.parentElement;
      while (cur && cur !== popup && popup.contains(cur)) {
        if (containsHeaderOrSearch(cur)) break;
        if (!isVirtualCanvas(cur)) {
          const cs = getComputedStyle(cur);
          if (cs.overflowY === "auto" || cs.overflowY === "scroll") {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
    }

    const divs = popup.querySelectorAll("div");
    let best = null;
    let bestScore = -1;
    for (const d of divs) {
      if (containsHeaderOrSearch(d) || isVirtualCanvas(d)) continue;
      if (d.hasAttribute("data-wak-mod-footer") || d.querySelector('[data-wak-mod-sendbtn="1"]')) continue;
      const cs = getComputedStyle(d);
      if (cs.overflowY !== "auto" && cs.overflowY !== "scroll") continue;
      const r = d.getBoundingClientRect();
      const score = r.width * Math.max(1, r.height) + (d.scrollHeight > 120 ? 100000 : 0);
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
    document.documentElement.classList.remove("wak-mod-picker-has-rescue");
  }

  function isElementVisiblyOnScreen(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.15) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || 360;
    const vh = getVh();
    return (
      r.width >= 22 &&
      r.height >= 22 &&
      r.left >= -2 &&
      r.right <= vw + 2 &&
      r.top >= 40 &&
      r.bottom <= vh + 2
    );
  }

  function fireClickWithReactFallback(btn) {
    if (!btn || !btn.isConnected) return;
    try { btn.click(); } catch (_) {}
    setTimeout(() => {
      if (!btn.isConnected) return;
      try {
        const key = Object.keys(btn).find(k => k.startsWith("__reactProps$"));
        const props = key ? btn[key] : null;
        if (props && typeof props.onClick === "function") {
          props.onClick({
            type: "click",
            target: btn,
            currentTarget: btn,
            bubbles: true,
            preventDefault() {},
            stopPropagation() {},
            nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true })
          });
        }
      } catch (_) {}
    }, 60);
  }

  function dispatchEnterToConfirm(popup) {
    const targets = [popup, document.activeElement, document].filter(Boolean);
    for (const t of targets) {
      try {
        t.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
        t.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
      } catch (_) {}
    }
  }

  function syncRescueSendBar(sendBtn, checkedInfo) {
    const hasSelection = checkedInfo && checkedInfo.count > 0;
    if (!hasSelection && !sendBtn) {
      removeRescueBar();
      return;
    }

    // Jesli natywny przycisk Wyslij jest w pelni widoczny i klikalny na ekranie -> nie pokazuj paska awaryjnego!
    if (sendBtn && isElementVisiblyOnScreen(sendBtn)) {
      removeRescueBar();
      return;
    }

    let bar = document.getElementById(RESCUE_BAR_ID);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = RESCUE_BAR_ID;
      markImmune(bar);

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

    document.documentElement.classList.add("wak-mod-picker-has-rescue");

    const namesEl = bar.querySelector(".wak-rs-names");
    const btnEl = bar.querySelector(".wak-rs-btn");
    if (namesEl) {
      if (checkedInfo && checkedInfo.names.length > 0) {
        namesEl.textContent = checkedInfo.names.join(", ");
      } else if (hasSelection) {
        namesEl.textContent = `Wybrano: ${checkedInfo.count}`;
      } else {
        namesEl.textContent = "Gotowe do wysłania";
      }
    }
    if (btnEl) {
      btnEl.onclick = ev => {
        ev.stopPropagation();
        const liveBtn = findSendButtonInModal(activePopup, activeBackdrop) || sendBtn;
        if (liveBtn && liveBtn.isConnected) {
          fireClickWithReactFallback(liveBtn);
          setTimeout(() => {
            if (activePopup && activePopup.isConnected) {
              dispatchEnterToConfirm(activePopup);
            }
          }, 140);
        } else {
          dispatchEnterToConfirm(activePopup);
        }
        removeRescueBar();
        setTimeout(scheduleSync, 200);
      };
    }
  }

  let activePopup = null;
  let activeBackdrop = null;
  let activeScroller = null;
  let activeModalObserver = null;
  let lastScrollAt = 0;
  let lastSendStateKey = "";
  let resizePingTimer = 0;

  function isScrollingNow() {
    return Date.now() - lastScrollAt < 220;
  }

  function layoutPickerInternals(popup, backdrop) {
    if (!popup || !popup.isConnected || isScrollingNow()) return;

    clampOverflowingChildren(popup);

    let scrollEl = activeScroller && activeScroller.isConnected && popup.contains(activeScroller)
      ? activeScroller
      : findRealScroller(popup);

    if (scrollEl && (containsHeaderOrSearch(scrollEl) || isVirtualCanvas(scrollEl))) {
      scrollEl = findRealScroller(popup);
    }
    activeScroller = scrollEl || null;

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
        footerEl.removeAttribute("data-wak-mod-flex");
      }
    }

    if (!scrollEl) {
      if (popup.children.length === 1) {
        const onlyChild = popup.firstElementChild;
        if (onlyChild && onlyChild.nodeType === 1 && onlyChild.getAttribute("data-wak-mod-flex") !== "1") {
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

    const checkedInfo = getCheckedCountAndNames(popup);
    syncRescueSendBar(sendBtn, checkedInfo);

    const stateKey = `${checkedInfo.count}|${!!sendBtn}|${!!document.getElementById(RESCUE_BAR_ID)}`;
    if ((checkedInfo.count > 0 || sendBtn) && stateKey !== lastSendStateKey) {
      lastSendStateKey = stateKey;
      const sr = sendBtn ? sendBtn.getBoundingClientRect() : null;
      console.log("[WAk Modal Fix v5] Odbiorcy/Wyslij:", {
        checked: checkedInfo.count,
        names: checkedInfo.names.slice(0, 2),
        sendBtn: sr ? `${Math.round(sr.left)},${Math.round(sr.top)} ${Math.round(sr.width)}x${Math.round(sr.height)}` : "BRAK",
        rescue: !!document.getElementById(RESCUE_BAR_ID)
      });
    } else if (checkedInfo.count === 0 && !sendBtn) {
      lastSendStateKey = "";
    }
  }

  function immunizeModalTargeted(backdrop, popup) {
    const root = backdrop || popup;
    if (!root || !root.isConnected) return;

    markImmune(root);
    stripForeignOnSingleNode(root);
    if (popup && popup !== root) {
      markImmune(popup);
      stripForeignOnSingleNode(popup);
    }

    const tainted = root.querySelectorAll(FOREIGN_SELECTOR);
    for (const el of tainted) {
      markImmune(el);
      stripForeignOnSingleNode(el);
    }

    let p = root.parentElement;
    while (p && p !== document.body && p !== document.documentElement && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector("#main, #side, .wak-workspace")) break;
      markImmune(p);
      stripForeignOnSingleNode(p);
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

  function findActiveModal() {
    const popups = Array.from(document.querySelectorAll('[data-animate-modal-popup="true"]')).filter(p => {
      if (!p.isConnected) return false;
      if (p.closest(`#wak-msg-sheet-host, #wak-con-panel, #${RESCUE_BAR_ID}`)) return false;
      if (isRealMediaEditor(p)) return false;
      return getComputedStyle(p).display !== "none";
    });

    let popup = popups[popups.length - 1] || null;

    if (!popup) {
      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]')).filter(d => {
        if (!d.isConnected) return false;
        if (d.closest(`#main, #side, #pane-side, #wak-con-panel, #wak-msg-sheet-host, #${RESCUE_BAR_ID}, [data-wak-react-bar="1"]`)) return false;
        if (isRealMediaEditor(d)) return false;
        if (getComputedStyle(d).display === "none") return false;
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
    lastSendStateKey = "";
    activeScroller = null;

    document.documentElement.classList.remove("wak-mod-open", "wak-mod-picker-open");

    [
      "data-wak-mod-popup", "data-wak-mod-type", "data-wak-mod-backdrop", "data-wak-mod-for",
      "data-wak-mod-anc", "data-wak-mod-flex", "data-wak-mod-scroll",
      "data-wak-mod-bar", "data-wak-mod-footer", "data-wak-mod-sendbtn", "data-wak-mod-wide"
    ].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });

    activePopup = null;
    activeBackdrop = null;
    allowedModalFocusEl = null;
  }

  function attachModalGuard(root) {
    if (activeModalObserver) {
      activeModalObserver.disconnect();
      activeModalObserver = null;
    }
    if (!root) return;

    activeModalObserver = new MutationObserver(() => {
      if (!activePopup || !activePopup.isConnected) return;
      if (isScrollingNow()) return;
      scheduleSync();
    });

    activeModalObserver.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        "data-icon", "aria-checked", "checked",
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
      activeScroller = null;

      allowedModalFocusEl = null;
      blockModalAutoFocusUntil = Date.now() + 950;
      const act = document.activeElement;
      if (act && act !== document.body && popup.contains(act)) {
        try { act.blur(); } catch (_) {}
      }

      attachModalGuard(backdrop || popup);
    }

    const type = isPickerModal(popup) ? "picker" : "dialog";

    document.documentElement.classList.add("wak-mod-open");
    document.documentElement.classList.toggle("wak-mod-picker-open", type === "picker");

    if (backdrop) {
      if (backdrop.getAttribute("data-wak-mod-backdrop") !== "1") {
        backdrop.setAttribute("data-wak-mod-backdrop", "1");
      }
      if (backdrop.getAttribute("data-wak-mod-for") !== type) {
        backdrop.setAttribute("data-wak-mod-for", type);
      }
    }
    if (popup.getAttribute("data-wak-mod-popup") !== "1") {
      popup.setAttribute("data-wak-mod-popup", "1");
    }
    if (popup.getAttribute("data-wak-mod-type") !== type) {
      popup.setAttribute("data-wak-mod-type", type);
    }

    immunizeModalTargeted(backdrop, popup);
    shieldSendButtonsFromMediaEditor(backdrop || popup);

    if (type === "picker") {
      layoutPickerInternals(popup, backdrop);
    } else {
      clampOverflowingChildren(popup);
    }

    if (isNew) {
      const pr = popup.getBoundingClientRect();
      console.log("[WAk Modal Fix v5] Modal:", {
        type,
        vw: window.innerWidth,
        vh: getVh(),
        rect: `${Math.round(pr.left)},${Math.round(pr.top)} ${Math.round(pr.width)}x${Math.round(pr.height)}`
      });
      if (resizePingTimer) clearTimeout(resizePingTimer);
      resizePingTimer = setTimeout(() => {
        if (!activePopup || !activePopup.isConnected) return;
        immunizeModalTargeted(activeBackdrop, activePopup);
        shieldSendButtonsFromMediaEditor(activeBackdrop || activePopup);
        if (activePopup.getAttribute("data-wak-mod-type") === "picker") {
          layoutPickerInternals(activePopup, activeBackdrop);
          try { window.dispatchEvent(new Event("resize")); } catch (_) {}
        }
      }, 120);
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
        console.error("[WAk Modal Fix v5]", e);
      }
    });
  }

  document.addEventListener(
    "scroll",
    e => {
      if (activePopup && e.target && activePopup.contains(e.target)) {
        lastScrollAt = Date.now();
      }
    },
    { capture: true, passive: true }
  );

  // NOWOSC v5: Pewne zaznaczanie kontaktu po tapnieciu w CALY wiersz (nawet po swiezym scrollu lub obok kwadracika!)
  let rowTapInfo = null;

  function findRowAndCheckbox(target) {
    if (!target || !activePopup || !activePopup.contains(target)) return null;
    if (target.closest('header, input[type="text"], input[type="search"], [contenteditable="true"], [role="textbox"], [data-wak-mod-footer="1"], [data-wak-mod-sendbtn="1"]')) {
      return null;
    }
    const row = target.closest('[role="listitem"], [role="row"]') ||
      (() => {
        let cur = target;
        for (let i = 0; i < 6 && cur && cur !== activePopup; i++, cur = cur.parentElement) {
          const boxes = cur.querySelectorAll('input[type="checkbox"], [role="checkbox"]');
          if (boxes.length === 1) return cur;
          if (boxes.length > 1) return null;
        }
        return null;
      })();
    if (!row) return null;
    const box = row.querySelector('input[type="checkbox"], [role="checkbox"]');
    if (!box) return null;
    return { row, box };
  }

  window.addEventListener(
    "touchstart",
    e => {
      rowTapInfo = null;
      if (!activePopup || !e.target || !activePopup.contains(e.target)) return;

      const inp = e.target.closest && e.target.closest('input[type="text"], input[type="search"], textarea, [contenteditable="true"], [role="textbox"]');
      if (inp) {
        blockModalAutoFocusUntil = 0;
        allowedModalFocusEl = inp;
        return;
      }

      if (e.touches && e.touches.length === 1) {
        const hit = findRowAndCheckbox(e.target);
        if (hit) {
          rowTapInfo = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            time: Date.now(),
            row: hit.row,
            box: hit.box,
            wasChecked: isCheckboxChecked(hit.box)
          };
        }
      }
    },
    { capture: true, passive: true }
  );

  window.addEventListener(
    "touchend",
    e => {
      if (!rowTapInfo || !e.changedTouches || e.changedTouches.length !== 1) return;
      const info = rowTapInfo;
      rowTapInfo = null;

      const ct = e.changedTouches[0];
      const dist = Math.hypot(ct.clientX - info.x, ct.clientY - info.y);
      if (dist > 12 || Date.now() - info.time > 450) return;

      // Jesli po 95ms WhatsApp sam nie przelaczyl checkboxa (np. tap obok kwadracika albo zatrzymanie scrolla), kliknij go recznie!
      setTimeout(() => {
        if (!activePopup || !activePopup.isConnected || !info.box.isConnected) return;
        const nowChecked = isCheckboxChecked(info.box);
        if (nowChecked === info.wasChecked) {
          const clickTarget = info.row.querySelector('[role="button"]') || info.box;
          try { clickTarget.click(); } catch (_) {}
          setTimeout(() => {
            if (info.box.isConnected && isCheckboxChecked(info.box) === info.wasChecked) {
              try { info.box.click(); } catch (_) {}
            }
            lastScrollAt = 0;
            scheduleSync();
          }, 50);
        } else {
          lastScrollAt = 0;
          scheduleSync();
        }
      }, 95);
    },
    { capture: true, passive: true }
  );

  window.addEventListener(
    "click",
    e => {
      if (!activePopup || !e.target || !activePopup.contains(e.target)) return;
      lastScrollAt = 0;
      [40, 160, 340].forEach(ms => setTimeout(scheduleSync, ms));
    },
    true
  );

  window.addEventListener("resize", scheduleSync, true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleSync, true);
  }

  window.__wakModalDiag = () => {
    const r = el => {
      if (!el) return "null";
      const b = el.getBoundingClientRect();
      return `${el.tagName}(${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)})`;
    };
    const sendBtn = activePopup ? findSendButtonInModal(activePopup, activeBackdrop) : null;
    const checked = activePopup ? getCheckedCountAndNames(activePopup) : { count: 0, names: [] };
    const extraBtns = activePopup
      ? Array.from(activePopup.querySelectorAll('button, [role="button"]'))
          .filter(b => !b.closest('[role="listitem"], [role="row"], header'))
          .slice(0, 8)
          .map(b => ({
            aria: stripZeroWidth(b.getAttribute("aria-label")),
            bg: getComputedStyle(b).backgroundColor,
            rect: r(b)
          }))
      : [];
    const info = {
      ver: "MF-Modal-v5",
      vw: window.innerWidth,
      vh: getVh(),
      popup: r(activePopup),
      scroller: r(activeScroller),
      sendBtn: r(sendBtn),
      checked: checked.count,
      rescue: !!document.getElementById(RESCUE_BAR_ID),
      extraBtns
    };
    console.log("[WAk Modal Diag]", info);
    return info;
  };

  function hookBackButton() {
    if (window.__wakHandleBack && window.__wakHandleBack.__modalFixV5Wrapped) return;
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
    wrapped.__modalFixV5Wrapped = true;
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

    const bodyObs = new MutationObserver(() => {
      if (activePopup && isScrollingNow()) return;
      scheduleSync();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    setInterval(() => {
      if (!isScrollingNow()) syncActiveModal();
    }, 650);
    syncActiveModal();
    console.log("[WAk Modal Fix v5] Aktywny! (Pewny klik w kontakt + pasek Wyslij na dole)");
  }

  start();
})();
