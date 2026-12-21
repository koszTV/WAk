(() => {
  if (window.__wakComposerFixV3) return;
  window.__wakComposerFixV3 = true;

  const STYLE_ID = "wak-composer-fix-v3-style";
  ["wak-composer-fix-v1-style", "wak-composer-fix-v2-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* === 1. PANEL EMOTEK / GIF / NAKLEJEK NA DOLE (POD PASKIEM PISANIA) === */
    html.wak-mode-chat #expressions-panel-container,
    html.wak-mode-chat [data-testid="expressions-panel"],
    html.wak-mode-chat [data-testid="emoji-panel"],
    html.wak-mode-chat [data-wak-emoji-panel="1"] {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      top: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: var(--wak-emoji-h, 300px) !important;
      max-height: 48dvh !important;
      margin: 0 !important;
      transform: none !important;
      transform-origin: bottom center !important;
      animation: none !important;
      transition: none !important;
      border-radius: 16px 16px 0 0 !important;
      z-index: 8800 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.45) !important;
    }

    html.wak-mode-chat:not(.wa-glass-on) [data-wak-emoji-panel="1"] {
      background-color: #111b21 !important;
      border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
    }

    html.wak-mode-chat.wa-glass-on [data-wak-emoji-panel="1"] {
      background-color: rgba(11, 16, 28, 0.94) !important;
      backdrop-filter: blur(18px) saturate(140%) !important;
      -webkit-backdrop-filter: blur(18px) saturate(140%) !important;
      border-top: 1px solid rgba(255, 255, 255, 0.12) !important;
    }

    /* Jeśli panel jest WEWNĄTRZ #main footer — ustawiamy go pod paskiem pisania */
    html.wak-mode-chat.wak-emoji-inside [data-wak-emoji-panel="1"] {
      position: relative !important;
      left: auto !important;
      right: auto !important;
      bottom: auto !important;
      top: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      height: var(--wak-emoji-h, 300px) !important;
      z-index: 2 !important;
      box-shadow: none !important;
    }

    html.wak-mode-chat.wak-emoji-inside [data-wak-emoji-flex="1"] {
      display: flex !important;
      flex-direction: column !important;
    }

    html.wak-mode-chat.wak-emoji-inside #main footer {
      padding-bottom: 0 !important;
    }

    html.wak-mode-chat.wak-emoji-inside [data-wak-emoji-row="compose"] {
      order: 1 !important;
      position: relative !important;
      z-index: 3 !important;
    }

    html.wak-mode-chat.wak-emoji-inside [data-wak-emoji-row="panel"] {
      order: 2 !important;
      width: 100% !important;
      max-width: 100% !important;
      height: var(--wak-emoji-h, 300px) !important;
      max-height: 48dvh !important;
      overflow: hidden !important;
    }

    html.wak-mode-chat [data-wak-emoji-panel="1"] > div {
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-mode-chat [data-wak-emoji-panel="1"] * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* Podniesienie rozmowy i pola "Wpisz wiadomość" nad panel emotek */
    html.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
    html.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main {
      height: calc(100dvh - var(--wak-emoji-h, 300px)) !important;
      max-height: calc(100dvh - var(--wak-emoji-h, 300px)) !important;
      align-self: flex-start !important;
      box-sizing: border-box !important;
    }

    html.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main footer {
      position: relative !important;
      z-index: 8850 !important;
      padding-bottom: 6px !important;
    }

    /* === 2. MENU SPINACZA JAKO SIATKA 3 KOLUMNY NAD PASKIEM PISANIA === */
    html.wak-mode-chat [data-wak-attach-menu="1"] {
      position: fixed !important;
      left: 10px !important;
      right: 10px !important;
      bottom: var(--wak-attach-bottom, 70px) !important;
      top: auto !important;
      width: calc(100vw - 20px) !important;
      max-width: calc(100vw - 20px) !important;
      min-width: 0 !important;
      height: auto !important;
      max-height: 50dvh !important;
      margin: 0 !important;
      padding: 0 !important;
      transform: none !important;
      transform-origin: bottom center !important;
      animation: none !important;
      transition: none !important;
      border-radius: 22px !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      z-index: 8860 !important;
      box-sizing: border-box !important;
      box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.48) !important;
    }

    html.wak-mode-chat:not(.wa-glass-on) [data-wak-attach-menu="1"] {
      background-color: #1f2c34 !important;
      border: 1px solid rgba(255, 255, 255, 0.08) !important;
    }

    html.wak-mode-chat.wa-glass-on [data-wak-attach-menu="1"] {
      background-color: rgba(15, 23, 42, 0.92) !important;
      backdrop-filter: blur(18px) saturate(140%) !important;
      -webkit-backdrop-filter: blur(18px) saturate(140%) !important;
      border: 1px solid rgba(255, 255, 255, 0.12) !important;
    }

    html.wak-mode-chat [data-wak-attach-menu="1"] hr,
    html.wak-mode-chat [data-wak-attach-menu="1"] [role="separator"] {
      display: none !important;
    }

    html.wak-mode-chat [data-wak-attach-grid="1"] {
      display: grid !important;
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
      gap: 10px 6px !important;
      width: 100% !important;
      max-width: 100% !important;
      padding: 16px 10px !important;
      margin: 0 !important;
      list-style: none !important;
      box-sizing: border-box !important;
    }

    html.wak-mode-chat [data-wak-attach-item="1"] {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      width: 100% !important;
      height: auto !important;
      min-height: 82px !important;
      padding: 10px 4px !important;
      margin: 0 !important;
      border-radius: 14px !important;
      text-align: center !important;
      box-sizing: border-box !important;
      background: transparent !important;
    }

    html.wak-mode-chat [data-wak-attach-item="1"]:active {
      background: rgba(255, 255, 255, 0.08) !important;
    }

    html.wak-mode-chat [data-wak-attach-item="1"] > div,
    html.wak-mode-chat [data-wak-attach-item="1"] > button,
    html.wak-mode-chat [data-wak-attach-item="1"] > [role="button"] {
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 7px !important;
      width: 100% !important;
      height: auto !important;
      padding: 0 !important;
      margin: 0 !important;
      background: transparent !important;
      text-align: center !important;
    }

    html.wak-mode-chat [data-wak-attach-icon="1"] {
      width: 48px !important;
      height: 48px !important;
      min-width: 48px !important;
      min-height: 48px !important;
      border-radius: 50% !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      background: rgba(255, 255, 255, 0.08) !important;
      margin: 0 auto !important;
      flex-shrink: 0 !important;
    }

    html.wak-mode-chat [data-wak-attach-item="1"] span {
      display: block !important;
      font-size: 11.5px !important;
      line-height: 1.25 !important;
      text-align: center !important;
      white-space: normal !important;
      word-break: break-word !important;
      margin: 0 !important;
    }
  `;
  document.head.appendChild(style);

  const ATTACH_KEYWORDS = [
    "dokument", "document",
    "zdjęcia i filmy", "zdjecia i filmy", "photos & videos", "photos and videos",
    "kamera", "camera",
    "audio",
    "kontakt", "contact",
    "ankieta", "poll",
    "nowa naklejka", "new sticker",
    "wydarzenie", "event"
  ];

  let activeEmojiEl = null;
  let activeAttachEl = null;
  let hasEmojiMarks = false;
  let hasAttachMarks = false;
  let lastEmojiScrollSig = "";
  let lastKbdHeight = window.innerHeight || 0;
  let scheduled = false;

  function isChatMode() {
    return document.documentElement.classList.contains("wak-mode-chat") && !!document.getElementById("main");
  }

  function calcEmojiHeight() {
    const h = window.innerHeight || document.documentElement.clientHeight || 720;
    if (h < 500) {
      return Math.max(150, Math.min(230, Math.round(h * 0.48)));
    }
    return Math.max(250, Math.min(340, Math.round(h * 0.41)));
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    return r.width > 10 && r.height > 10;
  }

  function setPropIfChanged(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function climbFloatingRoot(startEl, stopAtFooter) {
    let cur = startEl;
    let steps = 0;
    while (steps++ < 6 && cur && cur.parentElement && cur.parentElement !== document.body && cur.parentElement.id !== "app") {
      const p = cur.parentElement;
      if (p.id === "main" || p.id === "side" || p.querySelector("#main") || p.querySelector("#side")) break;
      if (stopAtFooter && p.tagName === "FOOTER") break;
      if (p.getAttribute("data-animate-modal-backdrop") === "true") break;
      const cs = getComputedStyle(p);
      if (cs.position === "fixed" || cs.position === "absolute" || p.getAttribute("role") === "dialog") {
        cur = p;
      } else {
        break;
      }
    }
    return cur;
  }

  function findEmojiPanel() {
    const direct = document.querySelector(
      '#expressions-panel-container, [data-testid="expressions-panel"], [data-testid="emoji-panel"], [data-testid="panel-expressions"], .wak-emoji-panel'
    );
    if (direct && isVisible(direct)) {
      const root = climbFloatingRoot(direct, true);
      if (!root.querySelector('#main footer [contenteditable="true"]')) return root;
    }

    // Fallback: szukamy panelu zawierającego przycisk GIF poza listą czatów, dymkami i paskiem pisania
    const gifBtns = document.querySelectorAll('button[aria-label*="GIF" i], [role="tab"][aria-label*="GIF" i], [data-icon*="gif"]');
    for (const gb of gifBtns) {
      if (gb.closest("#side") || gb.closest('#main [role="row"]') || gb.closest("#main footer") || gb.closest("#wak-bottom-nav")) {
        continue;
      }
      let cur = gb.parentElement;
      for (let i = 0; i < 7 && cur && cur !== document.body && cur.id !== "app" && cur.id !== "main"; i++, cur = cur.parentElement) {
        if (cur.tagName === "FOOTER") break;
        const r = cur.getBoundingClientRect();
        if (r.height >= 140 && r.height <= window.innerHeight * 0.85 && r.width >= 180) {
          const cs = getComputedStyle(cur);
          if (cs.position === "fixed" || cs.position === "absolute") {
            return climbFloatingRoot(cur, true);
          }
        }
      }
    }
    return null;
  }

  function findAttachMenu() {
    const candidates = new Set();

    document.querySelectorAll('[role="application"], [role="menu"], ul[role="menu"]').forEach(el => {
      candidates.add(el);
    });

    // Szybki skrót przez elementy dropdownu (bez skanowania wszystkich div[tabindex="-1"])
    const firstDropItem = document.querySelector('[data-animate-dropdown-item="true"]');
    if (firstDropItem) {
      const ul = firstDropItem.closest('ul, [role="application"], [role="menu"]');
      if (ul) candidates.add(ul);
    }

    for (const el of candidates) {
      if (
        el.id === "main" ||
        el.id === "app" ||
        el.closest("#side") ||
        el.closest("#main") ||
        el.closest("#wak-bottom-nav") ||
        el.closest('[data-wak-emoji-panel="1"]') ||
        el.querySelector("#main")
      ) {
        continue;
      }

      const text = (el.textContent || "").toLowerCase();
      if (text.length === 0 || text.length > 380) continue;

      let hits = 0;
      for (const kw of ATTACH_KEYWORDS) {
        if (text.includes(kw)) hits++;
      }
      if (hits < 3) continue;
      if (!isVisible(el)) continue;

      const gridContainer = el.querySelector("ul") || el;
      const items = gridContainer.querySelectorAll('li, [role="menuitem"], button, [role="button"]');
      if (items.length >= 3 && items.length <= 24) {
        return { root: climbFloatingRoot(el, true), listContainer: gridContainer };
      }
    }
    return null;
  }

  function enforceEmojiStyles(el, emojiH, insideFooter) {
    if (!el) return;
    if (insideFooter) {
      ["position", "left", "right", "top", "bottom", "width", "max-width", "height", "max-height", "transform"].forEach(prop => {
        if (el.style.getPropertyValue(prop)) el.style.removeProperty(prop);
      });
      return;
    }
    setPropIfChanged(el, "position", "fixed");
    setPropIfChanged(el, "transform", "none");
    setPropIfChanged(el, "left", "0px");
    setPropIfChanged(el, "right", "0px");
    setPropIfChanged(el, "top", "auto");
    setPropIfChanged(el, "bottom", "0px");
    setPropIfChanged(el, "width", "100vw");
    setPropIfChanged(el, "max-width", "100vw");
    setPropIfChanged(el, "height", `${emojiH}px`);
    setPropIfChanged(el, "max-height", `${emojiH}px`);
    setPropIfChanged(el, "z-index", "8800");
  }

  function enforceAttachStyles(el, bottomGap) {
    if (!el) return;
    setPropIfChanged(el, "position", "fixed");
    setPropIfChanged(el, "transform", "none");
    setPropIfChanged(el, "left", "10px");
    setPropIfChanged(el, "right", "10px");
    setPropIfChanged(el, "top", "auto");
    setPropIfChanged(el, "bottom", `${bottomGap}px`);
    setPropIfChanged(el, "width", "calc(100vw - 20px)");
    setPropIfChanged(el, "max-width", "calc(100vw - 20px)");
    setPropIfChanged(el, "z-index", "8860");
  }

  function clearEmojiMarks() {
    if (!hasEmojiMarks && !activeEmojiEl) return;
    hasEmojiMarks = false;
    if (activeEmojiEl) {
      activeEmojiEl.removeAttribute("data-wak-emoji-panel");
      activeEmojiEl = null;
    }
    document.querySelectorAll("[data-wak-emoji-row], [data-wak-emoji-flex]").forEach(el => {
      el.removeAttribute("data-wak-emoji-row");
      el.removeAttribute("data-wak-emoji-flex");
    });
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    lastEmojiScrollSig = "";
  }

  function clearAttachMarks() {
    if (!hasAttachMarks && !activeAttachEl) return;
    hasAttachMarks = false;
    if (activeAttachEl) {
      activeAttachEl.removeAttribute("data-wak-attach-menu");
      activeAttachEl = null;
    }
    document.querySelectorAll("[data-wak-attach-grid], [data-wak-attach-item], [data-wak-attach-icon]").forEach(el => {
      el.removeAttribute("data-wak-attach-grid");
      el.removeAttribute("data-wak-attach-item");
      el.removeAttribute("data-wak-attach-icon");
    });
  }

  function findChatScroller() {
    const main = document.getElementById("main");
    if (!main) return null;
    const named = main.querySelector('[data-testid="conversation-panel-messages"]');
    if (named) return named;
    const divs = main.querySelectorAll("div");
    for (const d of divs) {
      if (d.closest("header") || d.closest("footer")) continue;
      if (d.scrollHeight > d.clientHeight + 40) {
        const oy = getComputedStyle(d).overflowY;
        if (oy === "auto" || oy === "scroll") return d;
      }
    }
    return null;
  }

  function scrollChatIfNearBottom() {
    requestAnimationFrame(() => {
      const scroller = findChatScroller();
      if (!scroller) return;
      const dist = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
      if (dist < 320) scroller.scrollTop = scroller.scrollHeight;
    });
  }

  function getAttachBottomOffset() {
    const footer = document.querySelector("#main footer");
    if (!footer) return 70;
    const rect = footer.getBoundingClientRect();
    return Math.max(64, Math.round(window.innerHeight - rect.top + 8));
  }

  function markInsideFooterRows(footer, emojiPanel) {
    let splitParent = emojiPanel.parentElement;
    let panelBranch = emojiPanel;
    while (splitParent && splitParent !== document.body && footer.contains(splitParent)) {
      const otherHasInput = Array.from(splitParent.children).some(ch => {
        return ch !== panelBranch && !!ch.querySelector('div[contenteditable="true"], [data-testid="conversation-compose-box-input"]');
      });
      if (otherHasInput) {
        if (splitParent.getAttribute("data-wak-emoji-flex") !== "1") {
          splitParent.setAttribute("data-wak-emoji-flex", "1");
        }
        Array.from(splitParent.children).forEach(ch => {
          const val = ch === panelBranch ? "panel" : "compose";
          if (ch.getAttribute("data-wak-emoji-row") !== val) ch.setAttribute("data-wak-emoji-row", val);
        });
        return;
      }
      if (splitParent === footer) break;
      panelBranch = splitParent;
      splitParent = splitParent.parentElement;
    }
  }

  function closeEmojiPanel() {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    setTimeout(() => {
      if (activeEmojiEl && isVisible(activeEmojiEl)) {
        const closeBtn = document.querySelector(
          '#main footer button[aria-label*="zamknij" i], #main footer button[aria-label*="close" i], #main footer button[aria-label*="klawiatur" i], #main footer button[aria-label*="keyboard" i]'
        );
        if (closeBtn) closeBtn.click();
      }
      scheduleScan();
    }, 60);
  }

  function scanUI() {
    if (!isChatMode()) {
      clearEmojiMarks();
      clearAttachMarks();
      return;
    }

    const footer = document.querySelector("#main footer");
    const emojiH = calcEmojiHeight();
    document.documentElement.style.setProperty("--wak-emoji-h", `${emojiH}px`);

    // 1. Panel emotek
    const emojiPanel = (activeEmojiEl && isVisible(activeEmojiEl)) ? activeEmojiEl : findEmojiPanel();
    if (emojiPanel) {
      if (activeEmojiEl && activeEmojiEl !== emojiPanel) {
        activeEmojiEl.removeAttribute("data-wak-emoji-panel");
      }
      activeEmojiEl = emojiPanel;
      hasEmojiMarks = true;
      if (emojiPanel.getAttribute("data-wak-emoji-panel") !== "1") {
        emojiPanel.setAttribute("data-wak-emoji-panel", "1");
      }
      if (!emojiPanel.classList.contains("wak-emoji-panel")) {
        emojiPanel.classList.add("wak-emoji-panel");
      }

      const insideFooter = !!(footer && footer.contains(emojiPanel));
      document.documentElement.classList.add("wak-emoji-open");
      document.documentElement.classList.toggle("wak-emoji-inside", insideFooter);

      if (insideFooter && footer) {
        markInsideFooterRows(footer, emojiPanel);
      }
      enforceEmojiStyles(emojiPanel, emojiH, insideFooter);

      const sig = `${emojiH}:${insideFooter}`;
      if (sig !== lastEmojiScrollSig) {
        lastEmojiScrollSig = sig;
        scrollChatIfNearBottom();
      }
    } else if (hasEmojiMarks) {
      clearEmojiMarks();
    }

    // 2. Menu spinacza
    const attachBottom = getAttachBottomOffset();
    document.documentElement.style.setProperty("--wak-attach-bottom", `${attachBottom}px`);

    if (activeAttachEl && isVisible(activeAttachEl)) {
      enforceAttachStyles(activeAttachEl, attachBottom);
      return;
    }

    const attach = findAttachMenu();
    if (attach) {
      if (activeAttachEl && activeAttachEl !== attach.root) {
        clearAttachMarks();
      }
      activeAttachEl = attach.root;
      hasAttachMarks = true;
      if (attach.root.getAttribute("data-wak-attach-menu") !== "1") {
        attach.root.setAttribute("data-wak-attach-menu", "1");
      }
      enforceAttachStyles(attach.root, attachBottom);

      const gridEl = attach.listContainer;
      if (gridEl.getAttribute("data-wak-attach-grid") !== "1") {
        gridEl.setAttribute("data-wak-attach-grid", "1");
      }

      const directChildren = Array.from(gridEl.children).filter(
        ch => ch.tagName !== "HR" && ch.getAttribute("role") !== "separator"
      );
      const roleItems = Array.from(gridEl.querySelectorAll('li, [role="menuitem"]')).filter(
        it => it.parentElement === gridEl
      );
      const finalItems = directChildren.length >= 3 ? directChildren : roleItems;

      finalItems.forEach(item => {
        if (item.getAttribute("data-wak-attach-item") !== "1") {
          item.setAttribute("data-wak-attach-item", "1");
        }
        const svg = item.querySelector("svg");
        if (svg) {
          let iconWrap = svg.parentElement;
          while (
            iconWrap &&
            iconWrap !== item &&
            iconWrap.parentElement !== item &&
            (iconWrap.textContent || "").trim().length === 0
          ) {
            const next = iconWrap.parentElement;
            if (next && next !== item && (next.textContent || "").trim().length === 0) {
              iconWrap = next;
            } else {
              break;
            }
          }
          if (iconWrap && iconWrap !== item && (iconWrap.textContent || "").trim().length === 0) {
            if (iconWrap.getAttribute("data-wak-attach-icon") !== "1") {
              iconWrap.setAttribute("data-wak-attach-icon", "1");
            }
          }
        }
      });
    } else if (hasAttachMarks) {
      clearAttachMarks();
    }
  }

  function scheduleScan() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      try {
        scanUI();
      } catch (e) {
        console.error("[WAk Composer Fix v3]", e);
      }
    });
  }

  function installBackHook() {
    if (window.__wakHandleBack && window.__wakHandleBack.__composerV3Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeAttachEl && isVisible(activeAttachEl)) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 50);
        return true;
      }
      if (activeEmojiEl && isVisible(activeEmojiEl)) {
        closeEmojiPanel();
        return true;
      }
      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__composerV3Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // Tylko childList (bez attributes!) + requestAnimationFrame = brak pętli i zero zamrażania
  const observer = new MutationObserver(() => {
    if (isChatMode() || hasEmojiMarks || hasAttachMarks) {
      scheduleScan();
    }
  });

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    installBackHook();
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    document.addEventListener("touchstart", e => {
      if (!activeEmojiEl) return;
      const target = e.target;
      if (!target || !target.closest) return;
      const tappedCompose = target.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
      if (tappedCompose && isVisible(activeEmojiEl)) {
        closeEmojiPanel();
      }
    }, { passive: true, capture: true });

    document.addEventListener("click", () => {
      if (!isChatMode()) return;
      installBackHook();
      scheduleScan();
      setTimeout(scheduleScan, 120);
    }, true);

    window.addEventListener("resize", () => {
      const curH = window.innerHeight || 0;
      if (lastKbdHeight - curH > 120 && isChatMode()) {
        scrollChatIfNearBottom();
      }
      lastKbdHeight = curH;
      if (isChatMode()) scheduleScan();
    }, { passive: true });

    scheduleScan();
    console.log("[WAk Composer Fix v3 (anti-freeze)] Aktywny!");
  }

  start();
})();
