(() => {
  if (window.__wakComposerFixV2) return;
  window.__wakComposerFixV2 = true;

  const STYLE_ID = "wak-composer-fix-v2-style";
  ["wak-composer-fix-v1-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* === 1. PANEL EMOTEK / GIF / NAKLEJEK POD PASKIEM PISANIA (JAK KLAWIATURA) === */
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

    /* Jeśli WhatsApp renderuje panel WEWNĄTRZ #main footer — ustaw go pod paskiem pisania */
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

    /* Wnętrze panelu emotek dopasowane równo do ekranu telefonu */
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

    /* Podniesienie całej rozmowy i pola "Wpisz wiadomość" dokładnie nad panel emotek */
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

    html.wak-mode-chat.wak-emoji-open.wak-emoji-footer-fixed:not(.wak-emoji-inside) #main footer {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: var(--wak-emoji-h, 300px) !important;
      top: auto !important;
      z-index: 8850 !important;
    }

    /* === 2. MENU SPINACZA JAKO SIATKA IKON (3 KOLUMNY) NAD PASKIEM PISANIA === */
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
  let lastEmojiScrollSig = "";
  let lastKbdHeight = window.innerHeight || 0;
  let isApplying = false;

  function isChatMode() {
    return document.documentElement.classList.contains("wak-mode-chat") && !!document.getElementById("main");
  }

  function calcEmojiHeight() {
    const h = window.innerHeight || document.documentElement.clientHeight || 720;
    // Gdy użytkownik otworzył wyszukiwarkę emoji i wyskoczyła klawiatura (mniejszy ekran)
    if (h < 500) {
      return Math.max(150, Math.min(230, Math.round(h * 0.48)));
    }
    return Math.max(250, Math.min(340, Math.round(h * 0.41)));
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    return el.getClientRects().length > 0;
  }

  function climbFloatingRoot(startEl, stopAtFooter) {
    let cur = startEl;
    while (cur && cur.parentElement && cur.parentElement !== document.body && cur.parentElement.id !== "app") {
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
    if (!isChatMode()) return null;

    // 1. Stabilne selektory WA Web + klasa nadawana przez v6.2
    const direct = document.querySelector(
      '#expressions-panel-container, [data-testid="expressions-panel"], [data-testid="emoji-panel"], [data-testid="panel-expressions"], .wak-emoji-panel'
    );
    if (direct && isVisible(direct)) return climbFloatingRoot(direct, true);

    // 2. Po przycisku GIF / zakładkach panelu wyrażeń (zgodne z v6.2)
    const gifBtns = Array.from(document.querySelectorAll('button, [role="button"], [role="tab"]')).filter(b => {
      if (b.closest("#side") || b.closest('#main [role="row"]') || b.closest("#wak-bottom-nav")) return false;
      const t = (b.textContent || "").trim().toUpperCase();
      const lbl = (b.getAttribute("aria-label") || b.title || "").toUpperCase();
      return t === "GIF" || lbl.includes("GIF") || !!b.querySelector('[data-icon*="gif"]');
    });
    for (const gb of gifBtns) {
      let cur = gb.parentElement;
      for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app" && cur.id !== "main"; i++, cur = cur.parentElement) {
        if (cur.tagName === "FOOTER") break;
        const r = cur.getBoundingClientRect();
        if (r.height >= 120 && r.height <= window.innerHeight * 0.85 && r.width >= 180) {
          const cs = getComputedStyle(cur);
          if (
            cs.position === "fixed" ||
            cs.position === "absolute" ||
            cur.querySelector('[data-icon*="sticker"], [aria-label*="Naklejk" i], [aria-label*="Sticker" i], img.emoji, [data-emoji]')
          ) {
            return climbFloatingRoot(cur, true);
          }
        }
      }
    }

    // 3. Po polu wyszukiwania emoji / GIF / naklejek
    const inputs = document.querySelectorAll("input[placeholder], input[aria-label]");
    for (const inp of inputs) {
      if (inp.closest("#side") || !isVisible(inp)) continue;
      const meta = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (
        meta.includes("emoji") ||
        meta.includes("emotikon") ||
        meta.includes("gif") ||
        meta.includes("naklejk") ||
        meta.includes("sticker")
      ) {
        let cur = inp.parentElement;
        while (cur && cur !== document.body && cur.id !== "app" && cur.id !== "main" && cur.tagName !== "FOOTER") {
          const btns = cur.querySelectorAll('button, [role="tab"]').length;
          if (btns >= 3 && cur.getBoundingClientRect().height >= 120) {
            return climbFloatingRoot(cur, true);
          }
          cur = cur.parentElement;
        }
      }
    }

    return null;
  }

  function findAttachMenu() {
    if (!isChatMode()) return null;

    const candidates = document.querySelectorAll(
      '[role="application"], [role="menu"], [role="dialog"], div[tabindex="-1"]'
    );
    for (const el of candidates) {
      if (
        el.id === "main" ||
        el.id === "app" ||
        el.closest("#side") ||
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
      if (el.getBoundingClientRect().height > window.innerHeight * 0.78) continue;

      let gridContainer = el.querySelector("ul") || el;
      if (!el.querySelector("ul")) {
        const mItems = Array.from(el.querySelectorAll('li, [role="menuitem"], button, [role="button"]'));
        if (mItems.length >= 3 && mItems[0].parentElement && el.contains(mItems[0].parentElement)) {
          const p = mItems[0].parentElement;
          const sameParent = mItems.filter(it => it.parentElement === p);
          if (sameParent.length >= 3) {
            gridContainer = p;
          } else {
            while (gridContainer.children.length === 1 && gridContainer.firstElementChild) {
              gridContainer = gridContainer.firstElementChild;
            }
          }
        }
      }

      const items = gridContainer.querySelectorAll('li, [role="menuitem"], button, [role="button"]');
      if (items.length >= 3 && items.length <= 24) {
        return { root: climbFloatingRoot(el, true), listContainer: gridContainer };
      }
    }
    return null;
  }

  function enforceEmojiInlineStyles(el, emojiH, insideFooter) {
    if (!el) return;
    if (insideFooter) {
      ["position", "left", "right", "top", "bottom", "width", "max-width", "max-height", "transform"].forEach(prop => {
        el.style.removeProperty(prop);
      });
      return;
    }
    // Nadpisuje ewentualne inline style z v6.2 (bottom: bottomPx !important) i trzyma panel na samym dole
    el.style.setProperty("position", "fixed", "important");
    el.style.setProperty("transform", "none", "important");
    el.style.setProperty("left", "0px", "important");
    el.style.setProperty("right", "0px", "important");
    el.style.setProperty("top", "auto", "important");
    el.style.setProperty("bottom", "0px", "important");
    el.style.setProperty("width", "100vw", "important");
    el.style.setProperty("max-width", "100vw", "important");
    el.style.setProperty("height", `${emojiH}px`, "important");
    el.style.setProperty("max-height", `${emojiH}px`, "important");
    el.style.setProperty("z-index", "8800", "important");
  }

  function enforceAttachInlineStyles(el, bottomGap) {
    if (!el) return;
    // Trzyma okno spinacza w bezpiecznych granicach (left=10, right=10, bottom>=64),
    // dzięki czemu fitModalsAndMenus() z v6.2 nie przerzuca go na górę
    el.style.setProperty("position", "fixed", "important");
    el.style.setProperty("transform", "none", "important");
    el.style.setProperty("left", "10px", "important");
    el.style.setProperty("right", "10px", "important");
    el.style.setProperty("top", "auto", "important");
    el.style.setProperty("bottom", `${bottomGap}px`, "important");
    el.style.setProperty("width", "calc(100vw - 20px)", "important");
    el.style.setProperty("max-width", "calc(100vw - 20px)", "important");
    el.style.setProperty("z-index", "8860", "important");
  }

  function clearEmojiMarks() {
    if (activeEmojiEl) {
      activeEmojiEl.removeAttribute("data-wak-emoji-panel");
      activeEmojiEl = null;
    }
    document.querySelectorAll("[data-wak-emoji-row], [data-wak-emoji-flex]").forEach(el => {
      el.removeAttribute("data-wak-emoji-row");
      el.removeAttribute("data-wak-emoji-flex");
    });
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside", "wak-emoji-footer-fixed");
    lastEmojiScrollSig = "";
  }

  function clearAttachMarks() {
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
    let best = null;
    for (const d of divs) {
      if (d.closest("header") || d.closest("footer")) continue;
      if (d.scrollHeight > d.clientHeight + 40) {
        const oy = getComputedStyle(d).overflowY;
        if (oy === "auto" || oy === "scroll") best = d;
      }
    }
    return best;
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
        splitParent.setAttribute("data-wak-emoji-flex", "1");
        Array.from(splitParent.children).forEach(ch => {
          ch.setAttribute("data-wak-emoji-row", ch === panelBranch ? "panel" : "compose");
        });
        return;
      }
      if (splitParent === footer) break;
      panelBranch = splitParent;
      splitParent = splitParent.parentElement;
    }
    let row = emojiPanel;
    while (row.parentElement && row.parentElement !== footer) row = row.parentElement;
    footer.setAttribute("data-wak-emoji-flex", "1");
    Array.from(footer.children).forEach(ch => {
      ch.setAttribute("data-wak-emoji-row", ch === row ? "panel" : "compose");
    });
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
      scanUI();
    }, 50);
  }

  function scanUI() {
    if (isApplying) return;
    isApplying = true;
    try {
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
        emojiPanel.setAttribute("data-wak-emoji-panel", "1");
        emojiPanel.classList.add("wak-emoji-panel");

        const insideFooter = !!(footer && footer.contains(emojiPanel));
        document.documentElement.classList.add("wak-emoji-open");
        document.documentElement.classList.toggle("wak-emoji-inside", insideFooter);

        if (insideFooter && footer) {
          document.documentElement.classList.remove("wak-emoji-footer-fixed");
          markInsideFooterRows(footer, emojiPanel);
        } else {
          const footerFixed = !!(footer && getComputedStyle(footer).position === "fixed");
          document.documentElement.classList.toggle("wak-emoji-footer-fixed", footerFixed);
        }

        enforceEmojiInlineStyles(emojiPanel, emojiH, insideFooter);

        const sig = `${emojiH}:${insideFooter}`;
        if (sig !== lastEmojiScrollSig) {
          lastEmojiScrollSig = sig;
          scrollChatIfNearBottom();
        }
      } else if (activeEmojiEl || document.documentElement.classList.contains("wak-emoji-open")) {
        clearEmojiMarks();
      }

      // 2. Menu spinacza
      const attachBottom = getAttachBottomOffset();
      document.documentElement.style.setProperty("--wak-attach-bottom", `${attachBottom}px`);

      if (activeAttachEl && isVisible(activeAttachEl)) {
        enforceAttachInlineStyles(activeAttachEl, attachBottom);
        return;
      }

      const attach = findAttachMenu();
      if (attach) {
        if (activeAttachEl && activeAttachEl !== attach.root) {
          clearAttachMarks();
        }
        activeAttachEl = attach.root;
        attach.root.setAttribute("data-wak-attach-menu", "1");
        enforceAttachInlineStyles(attach.root, attachBottom);

        const gridEl = attach.listContainer;
        gridEl.setAttribute("data-wak-attach-grid", "1");

        const directChildren = Array.from(gridEl.children).filter(
          ch => ch.tagName !== "HR" && ch.getAttribute("role") !== "separator"
        );
        const roleItems = Array.from(gridEl.querySelectorAll('li, [role="menuitem"]')).filter(
          it => it.parentElement === gridEl
        );
        const finalItems = directChildren.length >= 3 ? directChildren : roleItems;

        finalItems.forEach(item => {
          item.setAttribute("data-wak-attach-item", "1");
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
              iconWrap.setAttribute("data-wak-attach-icon", "1");
            }
          }
        });
      } else if (activeAttachEl) {
        clearAttachMarks();
      }
    } finally {
      isApplying = false;
    }
  }

  function installBackHook() {
    if (window.__wakHandleBack && window.__wakHandleBack.__composerV2Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeAttachEl && isVisible(activeAttachEl)) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scanUI, 40);
        return true;
      }
      if (activeEmojiEl && isVisible(activeEmojiEl)) {
        closeEmojiPanel();
        return true;
      }
      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__composerV2Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  const observer = new MutationObserver(() => {
    scanUI();
  });

  function start() {
    if (!document.body) {
      setTimeout(start, 50);
      return;
    }
    installBackHook();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style", "aria-expanded"]
    });

    // Płynne przejście: kliknięcie pola "Wpisz wiadomość" przy otwartych emotkach zamyka emotki i otwiera klawiaturę
    document.addEventListener("touchstart", e => {
      const target = e.target;
      if (!target || !target.closest) return;
      const tappedCompose = target.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
      if (tappedCompose && activeEmojiEl && isVisible(activeEmojiEl)) {
        closeEmojiPanel();
      }
    }, { passive: true, capture: true });

    document.addEventListener("click", () => {
      installBackHook();
      setTimeout(scanUI, 0);
      setTimeout(scanUI, 90);
      setTimeout(scanUI, 240);
    }, true);

    window.addEventListener("resize", () => {
      const curH = window.innerHeight || 0;
      if (lastKbdHeight - curH > 120 && isChatMode()) {
        scrollChatIfNearBottom();
      }
      lastKbdHeight = curH;
      scanUI();
    }, { passive: true });

    scanUI();
    console.log("[WAk Composer Fix v2 (v6.2 compatible)] Aktywny!");
  }

  start();
})();
