(() => {
  if (window.__wakHotfixV6) return;
  if (typeof window.__wakHotfixStop === "function") {
    try { window.__wakHotfixStop(); } catch {}
  }
  window.__wakHotfixV6 = true;

  ["wak-hotfix-style", "wak-hf-send-btn"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });

  // 1. Wycisz spam "ResizeObserver loop"
  if (window.ResizeObserver && !window.__wakROPatched) {
    window.__wakROPatched = true;
    const NativeRO = window.ResizeObserver;
    window.ResizeObserver = class extends NativeRO {
      constructor(cb) {
        super((entries, obs) => {
          window.requestAnimationFrame(() => {
            try { cb(entries, obs); } catch {}
          });
        });
      }
    };
  }

  function onWindowErrorCapture(e) {
    const msg = String((e && e.message) || (e && e.error && e.error.message) || "");
    if (msg.includes("ResizeObserver loop")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return false;
    }
  }
  window.addEventListener("error", onWindowErrorCapture, true);

  // 2. Style (nie ruszają starego skryptu v6.2 ani listy czatów)
  const style = document.createElement("style");
  style.id = "wak-hotfix-style";
  style.textContent = `
    :root {
      --wak-hf-vvh: 100dvh;
    }

    /* Niewidzialna tarcza blokująca nadpisywanie menu/reakcji przez 800ms timer z v6.2 */
    .wak-hf-shield,
    html.wak-v62 .wak-emoji-panel.wak-hf-shield {
      display: none !important;
      width: 0 !important;
      height: 0 !important;
      max-width: 0 !important;
      max-height: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      position: static !important;
      pointer-events: none !important;
      overflow: hidden !important;
    }

    /* W otwartym czacie sztywno dopasuj kontener nad klawiaturę */
    html.wak-v62.wak-mode-chat,
    html.wak-v62.wak-mode-chat body,
    html.wak-v62.wak-mode-chat #app,
    html.wak-v62.wak-mode-chat #app > div,
    html.wak-v62.wak-mode-chat .wak-outer-row,
    html.wak-v62.wak-mode-chat .wak-workspace,
    html.wak-v62.wak-mode-chat #main {
      height: var(--wak-hf-vvh, 100dvh) !important;
      max-height: var(--wak-hf-vvh, 100dvh) !important;
    }

    /* Natychmiastowa zielona strzałka Wyślij nad mikrofonem */
    #wak-hf-send-btn {
      position: fixed !important;
      z-index: 99990 !important;
      display: none;
      align-items: center !important;
      justify-content: center !important;
      border: none !important;
      border-radius: 50% !important;
      background: #21c063 !important;
      color: #0b141a !important;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45) !important;
      padding: 0 !important;
      margin: 0 !important;
      cursor: pointer !important;
      touch-action: manipulation !important;
      -webkit-tap-highlight-color: transparent !important;
      transition: transform 0.1s ease !important;
    }
    #wak-hf-send-btn:active {
      transform: scale(0.92) !important;
    }
    html.wa-glass-on #wak-hf-send-btn {
      background: linear-gradient(135deg, #3b82f6, #0ea5e9) !important;
      color: #ffffff !important;
    }

    /* Konsola pod otwartym modalem edycji, panel konsoli na wierzchu */
    #wak-con-btn {
      z-index: 2147482000 !important;
    }
    #wak-con-panel {
      bottom: 10px !important;
      max-height: 44vh !important;
      z-index: 2147483647 !important;
    }

    /* === PASEK REAKCJI (👍 ❤️ 😂 😮 😢 🙏 +) — cały widoczny razem z "+", 1 stabilny wiersz === */
    .wak-hf-reactions {
      width: max-content !important;
      min-width: 0 !important;
      max-width: calc(100vw - 16px) !important;
      height: auto !important;
      min-height: 0 !important;
      max-height: 54px !important;
      padding: 4px 8px !important;
      border-radius: 999px !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      box-sizing: border-box !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55) !important;
      z-index: 10010 !important;
    }
    .wak-hf-reactions > div,
    .wak-hf-reactions-row {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 3px !important;
      width: max-content !important;
      min-width: 0 !important;
      max-width: none !important;
      padding: 0 !important;
      margin: 0 !important;
      overflow: visible !important;
    }
    .wak-hf-reactions-row > * {
      flex: 0 0 auto !important;
      width: auto !important;
      margin: 0 !important;
      padding: 0 !important;
    }
    .wak-hf-reactions button,
    .wak-hf-reactions [role="button"] {
      flex: 0 0 auto !important;
      width: 34px !important;
      height: 34px !important;
      min-width: 32px !important;
      min-height: 32px !important;
      padding: 0 !important;
      margin: 0 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      touch-action: manipulation !important;
    }

    /* Menu kontekstowe: całe na ekranie, klikalne i przewijalne */
    .wak-hf-menu,
    .wak-menu-fit {
      pointer-events: auto !important;
      touch-action: pan-y !important;
      -webkit-overflow-scrolling: touch !important;
      border-radius: 14px !important;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55) !important;
      box-sizing: border-box !important;
    }

    /* Modale (Edycja / Usuwanie) zawsze na wierzchu i mieszczą się nad klawiaturą */
    [data-animate-modal-backdrop="true"] {
      z-index: 2147483000 !important;
      pointer-events: auto !important;
      height: var(--wak-hf-vvh, 100dvh) !important;
      max-height: var(--wak-hf-vvh, 100dvh) !important;
    }
    [data-animate-modal-popup="true"] {
      z-index: 2147483001 !important;
      pointer-events: auto !important;
      max-height: calc(var(--wak-hf-vvh, 100dvh) - 24px) !important;
    }

    /* === OKNO "EDYTUJ WIADOMOŚĆ" === */
    .wak-hf-edit-bg {
      align-items: flex-start !important;
      justify-content: center !important;
      padding: 46px 8px 8px 8px !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-modal {
      width: calc(100vw - 16px) !important;
      max-width: calc(100vw - 16px) !important;
      min-width: 0 !important;
      max-height: calc(var(--wak-hf-vvh, 100dvh) - 56px) !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      border-radius: 16px !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-modal .wak-hf-edit-widefix {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-row {
      display: flex !important;
      flex-direction: row !important;
      align-items: flex-end !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      gap: 6px !important;
      padding: 8px 10px 10px 10px !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }
    .wak-hf-edit-grow {
      flex: 1 1 0% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      width: auto !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-inner {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-textbox {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      max-height: 96px !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      white-space: pre-wrap !important;
      word-break: break-word !important;
      overflow-wrap: anywhere !important;
      box-sizing: border-box !important;
    }
    .wak-hf-edit-action {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
      width: auto !important;
      max-width: 64px !important;
      margin: 0 !important;
      position: relative !important;
    }
  `;
  document.head.appendChild(style);

  // === DYNAMICZNY VIEWPORT POD KLAWIATURĘ ===
  let lastVVH = window.innerHeight;
  function syncVisualViewport() {
    const vvH = window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight;
    if (vvH > 150) {
      document.documentElement.style.setProperty("--wak-hf-vvh", vvH + "px");
      if (vvH !== lastVVH) {
        try {
          window.scrollTo(0, 0);
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
        } catch {}
      }
      lastVVH = vvH;
    }
  }

  // Wstawia niewidzialną tarczę w sam kontener I jego najgłębsze [role="menu"]/ul,
  // dzięki czemu 800ms timer z v6.2 nigdy nie ruszy ani menu, ani paska reakcji
  function shieldFromV62(rootEl) {
    if (!rootEl || rootEl.nodeType !== 1) return;
    const targets = [rootEl];
    const deep = rootEl.querySelector('[role="menu"], [role="listbox"], [role="toolbar"], [role="application"], ul');
    if (deep && deep !== rootEl) targets.push(deep);

    targets.forEach(el => {
      if (!el.querySelector(":scope > .wak-hf-shield")) {
        const s = document.createElement("span");
        s.className = "wak-emoji-panel wak-hf-shield";
        s.setAttribute("aria-hidden", "true");
        el.appendChild(s);
      }
    });
  }

  function invokeReactOnClick(el) {
    let cur = el;
    for (let i = 0; i < 7 && cur && cur !== document.body; i++, cur = cur.parentElement) {
      const propKey = Object.keys(cur).find(k => k.startsWith("__reactProps$"));
      if (propKey && cur[propKey] && typeof cur[propKey].onClick === "function") {
        try {
          cur[propKey].onClick({
            type: "click",
            target: cur,
            currentTarget: cur,
            preventDefault() {},
            stopPropagation() {},
            persist() {},
            nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true })
          });
          return true;
        } catch (err) {
          console.error("[WAk Hotfix] Błąd React onClick:", err);
        }
      }
      if (cur.tagName === "UL" || cur.getAttribute("role") === "menu") break;
    }
    return false;
  }

  // === CZĘŚĆ A: ENTER (↵) WSTAWIA NOWĄ LINIĘ W LEXICALU ===
  let allowProgrammaticSendEnter = false;
  let isSyntheticNewline = false;
  let lastEnterRedirectAt = 0;

  function insertLexicalLineBreak(box) {
    if (!box) return;
    isSyntheticNewline = true;
    try {
      const bi = new InputEvent("beforeinput", {
        inputType: "insertLineBreak",
        bubbles: true,
        cancelable: true,
        composed: true
      });
      const handledByBeforeInput = !box.dispatchEvent(bi);
      if (!handledByBeforeInput) {
        box.dispatchEvent(new KeyboardEvent("keydown", {
          key: "Enter",
          code: "Enter",
          keyCode: 13,
          which: 13,
          shiftKey: true,
          bubbles: true,
          cancelable: true
        }));
      }
    } catch (err) {
      console.error("[WAk Hotfix] Błąd nowej linii:", err);
    } finally {
      isSyntheticNewline = false;
    }
    setTimeout(scheduleFix, 30);
  }

  function onComposeKeyDown(e) {
    if (allowProgrammaticSendEnter || isSyntheticNewline) return;
    if (e.isComposing) return;
    const box = e.target && e.target.closest && e.target.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
    if (!box) return;

    const isEnter = e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter" || e.keyCode === 13;
    if (isEnter && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      e.stopImmediatePropagation();
      lastEnterRedirectAt = Date.now();
      insertLexicalLineBreak(box);
    }
  }

  function onComposeBeforeInput(e) {
    if (allowProgrammaticSendEnter || isSyntheticNewline) return;
    const box = e.target && e.target.closest && e.target.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
    if (!box) return;

    if (e.inputType === "insertParagraph") {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (Date.now() - lastEnterRedirectAt < 120) return;
      lastEnterRedirectAt = Date.now();
      insertLexicalLineBreak(box);
    }
  }

  // === CZĘŚĆ B: NATYCHMIASTOWA ZIELONA STRZAŁKA WYŚLIJ ===
  const sendOverlay = document.createElement("button");
  sendOverlay.id = "wak-hf-send-btn";
  sendOverlay.type = "button";
  sendOverlay.setAttribute("aria-label", "Wyślij wiadomość");
  sendOverlay.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>`;

  function ensureSendBtnMounted() {
    if (document.body && !sendOverlay.isConnected) {
      document.body.appendChild(sendOverlay);
    }
  }

  function configureComposeBox(el) {
    if (!el || el.dataset.wakNoAc === "1") return;
    el.dataset.wakNoAc = "1";
    el.setAttribute("autocorrect", "off");
    el.setAttribute("autocomplete", "off");
    el.setAttribute("spellcheck", "false");
    el.setAttribute("enterkeyhint", "enter");
  }

  function findChatComposeBox() {
    return document.querySelector('#main footer [contenteditable="true"], #main footer [role="textbox"]');
  }

  function isMicButton(btn) {
    if (!btn || btn.id === "wak-hf-send-btn") return false;
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
    if (
      lbl.includes("głosow") ||
      lbl.includes("voice") ||
      lbl.includes("nagraj") ||
      lbl.includes("record") ||
      lbl.includes("audio") ||
      lbl.includes("mikrofon")
    ) {
      return true;
    }
    return !!btn.querySelector(
      '[data-icon="ptt"], [data-icon="mic"], [data-icon*="ptt"], [data-icon*="mic"], [data-icon*="audio"], [data-testid="ptt"]'
    );
  }

  function isRealSendButton(btn) {
    if (!btn || btn.id === "wak-hf-send-btn") return false;
    if (isMicButton(btn)) return false;
    if (btn.querySelector('[data-icon="send"], [data-icon="wds-ic-send-filled"], [data-icon*="send"], [data-testid="send"]')) {
      return true;
    }
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).trim().toLowerCase();
    return lbl === "wyślij" || lbl === "send" || lbl === "wyślij wiadomość" || lbl === "send message";
  }

  function findRealSendBtn(footer) {
    if (!footer) return null;
    const btns = Array.from(footer.querySelectorAll('button, [role="button"]'));
    return btns.find(isRealSendButton) || null;
  }

  function findMicBtn(footer) {
    if (!footer) return null;
    const btns = Array.from(footer.querySelectorAll('button, [role="button"]'));
    const exact = btns.find(isMicButton);
    if (exact) return exact;
    const fab = footer.querySelector(".wak-send-fab");
    return fab && !isRealSendButton(fab) ? fab : null;
  }

  let sendingInProgress = false;

  function updateDirectSendOverlay() {
    ensureSendBtnMounted();
    if (sendingInProgress) return;

    const modalOpen = !!document.querySelector('[data-animate-modal-popup="true"]');
    const footer = document.querySelector("#main footer");
    const box = findChatComposeBox();

    if (box) configureComposeBox(box);

    if (modalOpen || !footer || !box || !document.documentElement.classList.contains("wak-mode-chat")) {
      sendOverlay.style.display = "none";
      return;
    }

    const txt = (box.textContent || "").replace(/[\u200B\uFEFF\u00A0]/g, "").trim();
    const hasContent = txt.length > 0 || !!box.querySelector("img");
    const realSend = findRealSendBtn(footer);

    if (!hasContent || realSend) {
      sendOverlay.style.display = "none";
      return;
    }

    const micBtn = findMicBtn(footer);
    if (!micBtn) {
      sendOverlay.style.display = "none";
      return;
    }

    const r = micBtn.getBoundingClientRect();
    if (r.width < 20 || r.height < 20 || r.bottom < 0 || r.top > window.innerHeight) {
      sendOverlay.style.display = "none";
      return;
    }

    const size = Math.max(44, Math.round(Math.max(r.width, r.height)));
    sendOverlay.style.width = size + "px";
    sendOverlay.style.height = size + "px";
    sendOverlay.style.left = Math.round(r.left + (r.width - size) / 2) + "px";
    sendOverlay.style.top = Math.round(r.top + (r.height - size) / 2) + "px";
    sendOverlay.style.display = "flex";
  }

  function triggerDirectSend(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (sendingInProgress) return;

    const footer = document.querySelector("#main footer");
    const box = findChatComposeBox();
    if (!footer || !box) return;

    sendingInProgress = true;
    try { box.blur(); } catch {}

    let tries = 0;
    const poll = () => {
      tries++;
      const f = document.querySelector("#main footer");
      const real = findRealSendBtn(f);
      if (real) {
        sendOverlay.style.display = "none";
        try { real.click(); } catch { invokeReactOnClick(real); }
        setTimeout(() => {
          sendingInProgress = false;
          updateDirectSendOverlay();
        }, 120);
        return;
      }

      if (tries === 4) {
        const b = findChatComposeBox();
        if (b) {
          try {
            b.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: b.textContent || "" }));
            b.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
          } catch {}
        }
      }

      if (tries === 9) {
        const b = findChatComposeBox();
        if (b) {
          allowProgrammaticSendEnter = true;
          try {
            b.focus();
            const ev = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
            b.dispatchEvent(new KeyboardEvent("keydown", ev));
            b.dispatchEvent(new KeyboardEvent("keyup", ev));
          } catch {}
          allowProgrammaticSendEnter = false;
        }
      }

      if (tries < 18) {
        setTimeout(poll, 25);
      } else {
        sendingInProgress = false;
        sendOverlay.style.display = "none";
        updateDirectSendOverlay();
      }
    };
    setTimeout(poll, 25);
  }

  sendOverlay.addEventListener("touchstart", e => { e.stopPropagation(); }, { passive: true });
  sendOverlay.addEventListener("touchend", triggerDirectSend, { passive: false });
  sendOverlay.addEventListener("click", triggerDirectSend);

  // === CZĘŚĆ C: BLOKADA PODWÓJNEGO MENU (NATYWNY CONTEXTMENU ANDROIDA) + GHOST-CLICK PO PUSZCZENIU PALCA ===
  let lpFingerStillDown = false;
  let lpOpenedAt = 0;
  let blockGhostUntil = 0;

  function onContextMenuCapture(e) {
    const t = e.target;
    const isTextInput = !!(t && t.closest && t.closest('input, textarea, [contenteditable="true"]'));

    // 1. Twarda blokada NATYWNEGO contextmenu Androida (~500ms), który zamykał menu wiadomości
    //    i otwierał niechciane menu czatu ("Informacje o kontakcie / Szukaj")!
    if (e.isTrusted && !isTextInput) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }

    // 2. Syntetyczny contextmenu z v6.2 (380ms) -> zapamiętaj, że palec nadal leży na ekranie
    if (!e.isTrusted && t && t.closest && (t.closest('#main [role="row"]') || t.closest('#pane-side [role="listitem"], #pane-side [role="row"]'))) {
      lpFingerStillDown = true;
      lpOpenedAt = Date.now();
      blockGhostUntil = 0;
    }
  }

  function onGhostGuardTouchStart() {
    if (!lpFingerStillDown) {
      blockGhostUntil = 0;
    } else if (Date.now() - lpOpenedAt > 80) {
      lpFingerStillDown = false;
      blockGhostUntil = 0;
    }
  }

  function onGhostGuardTouchEnd(e) {
    if (lpFingerStillDown) {
      lpFingerStillDown = false;
      blockGhostUntil = Date.now() + 500;
      e.preventDefault();
    }
  }

  function onGhostGuardTouchCancel() {
    if (lpFingerStillDown) {
      lpFingerStillDown = false;
      blockGhostUntil = Date.now() + 450;
    }
  }

  function onGhostPointerOrMouse(e) {
    if (!e.isTrusted) return;
    if (lpFingerStillDown || Date.now() < blockGhostUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }

  // === CZĘŚĆ D: PEŁNE MENU NA EKRANIE + STABILNY PASEK REAKCJI (Z PEŁNYM "+") ===
  function isChatHeaderMenuText(txt) {
    return /informacje o kontakcie|wybierz wiadomości|znikające wiadomości|motyw czatu|wyczyść czat|zamknij czat|contact info|select messages|disappearing messages|clear chat|close chat/i.test(txt);
  }

  function isContextMenuEl(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest("#side, #main, #wak-con-panel, [data-animate-modal-popup='true']")) return false;
    const txt = (el.textContent || "").trim();
    if (txt.length < 12) return false;
    return /informacje|odpowiedz|kopiuj|zareaguj|przekaż|przypnij|edytuj|usuń|wycisz|motyw|wyczyść|zamknij czat|zablokuj|zgłoś|nowa grupa|wyloguj|ustawienia|reply|copy|react|forward|pin|edit|delete|message info|mute|clear chat/i.test(txt);
  }

  function findFloatingContainer(el) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let box = el;
    let cur = el;
    for (let i = 0; i < 9 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
      const cs = getComputedStyle(cur);
      if (cs.position === "fixed" || cs.position === "absolute") {
        const cr = cur.getBoundingClientRect();
        if (cr.width >= vw * 0.96 && cr.height >= vh * 0.92) break;
        box = cur;
      }
    }
    return box;
  }

  function findOpenContextMenu() {
    const seeds = Array.from(document.querySelectorAll('.wak-hf-menu, .wak-menu-fit, [role="menu"], [role="application"], ul'));
    for (const el of seeds) {
      if (el.closest("#side, #main, #wak-con-panel, [data-animate-modal-popup='true']")) continue;
      if (!isContextMenuEl(el)) continue;
      const box = findFloatingContainer(el);
      const r = box.getBoundingClientRect();
      if (r.width > 110 && r.height > 60) return box;
    }
    return null;
  }

  function isReactionBar(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest("#side, #main, #wak-con-panel, #wak-con-btn, #wak-hf-send-btn, [data-animate-modal-popup='true']")) return false;
    if (isContextMenuEl(el)) return false;

    const r = el.getBoundingClientRect();
    if (r.width < 120 || r.height < 28 || r.height > 150) return false;

    const btns = el.querySelectorAll('button, [role="button"]');
    if (btns.length < 5 || btns.length > 10) return false;

    const plainWords = (el.textContent || "").replace(/[^\p{L}]/gu, "");
    if (plainWords.length > 12) return false;

    return (
      el.querySelectorAll("img").length >= 4 ||
      Array.from(btns).some(b => {
        const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
        return /reakcj|react|więcej|more|👍|❤|😂|😮|😢|🙏/.test(lbl);
      })
    );
  }

  function findOpenReactionBar() {
    const seeds = document.querySelectorAll('.wak-hf-reactions, .wak-menu-fit, [role="application"], [role="toolbar"], [role="menu"]');
    for (const s of seeds) {
      if (s.closest("#side, #main, #wak-con-panel, [data-animate-modal-popup='true']")) continue;
      let cur = s;
      let best = null;
      for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
        const cs = getComputedStyle(cur);
        if (cs.position === "fixed" || cs.position === "absolute") {
          const cr = cur.getBoundingClientRect();
          if (cr.width >= window.innerWidth * 0.96 && cr.height >= window.innerHeight * 0.92) break;
          if (isReactionBar(cur)) best = cur;
        }
      }
      if (best) return best;
    }
    return null;
  }

  function fixReactionBarAndMenu() {
    const vw = window.innerWidth;
    const vh = window.visualViewport ? Math.round(window.visualViewport.height) : window.innerHeight;

    const menu = findOpenContextMenu();
    const bar = findOpenReactionBar();

    let menuTop = 0;
    let menuRight = vw - 8;

    if (menu) {
      shieldFromV62(menu);
      menu.classList.remove("wak-menu-fit");
      menu.classList.add("wak-hf-menu");

      const menuTxt = (menu.textContent || "").trim();
      const isHeaderMenu = !bar && isChatHeaderMenuText(menuTxt);

      const mr = menu.getBoundingClientRect();
      const menuW = Math.min(Math.max(mr.width, menu.offsetWidth || 210), vw - 16);
      const minTop = bar ? 112 : 52;
      const maxAvailH = Math.max(200, vh - minTop - 16);

      const innerList = menu.querySelector("ul, [role='menu']") || menu;
      const naturalH = Math.max(menu.scrollHeight || 0, innerList.scrollHeight || 0, mr.height || 0);
      const desiredH = Math.min(Math.max(naturalH + 6, 180), maxAvailH);

      let targetTop = isHeaderMenu ? 54 : mr.top;
      if (targetTop + desiredH > vh - 16) {
        targetTop = vh - desiredH - 16;
      }
      targetTop = Math.max(minTop, Math.round(targetTop));

      const targetLeft = isHeaderMenu
        ? Math.max(8, Math.round(vw - menuW - 8))
        : Math.max(8, Math.min(Math.round(mr.left), Math.round(vw - menuW - 8)));
      const finalMaxH = Math.max(180, vh - targetTop - 16);

      menu.style.setProperty("position", "fixed", "important");
      menu.style.setProperty("transform", "none", "important");
      menu.style.setProperty("left", targetLeft + "px", "important");
      menu.style.setProperty("top", targetTop + "px", "important");
      menu.style.setProperty("right", "auto", "important");
      menu.style.setProperty("bottom", "auto", "important");
      menu.style.setProperty("max-width", (vw - 16) + "px", "important");
      menu.style.setProperty("max-height", finalMaxH + "px", "important");
      menu.style.setProperty("overflow-y", "auto", "important");
      menu.style.setProperty("overflow-x", "hidden", "important");
      menu.style.setProperty("z-index", "10002", "important");

      menuTop = targetTop;
      menuRight = targetLeft + menuW;
    }

    if (bar) {
      shieldFromV62(bar);
      bar.classList.remove("wak-menu-fit");
      bar.classList.add("wak-hf-reactions");

      const btns = Array.from(bar.querySelectorAll('button, [role="button"]'));
      if (btns.length >= 5) {
        const commonRow = findLowestCommonAncestor(btns[0], btns[btns.length - 1], bar) || btns[0].parentElement;
        if (commonRow && commonRow !== bar) commonRow.classList.add("wak-hf-reactions-row");
        bar.querySelectorAll("ul, div").forEach(d => {
          if (d.querySelectorAll('button, [role="button"]').length >= 5) {
            d.classList.add("wak-hf-reactions-row");
          }
        });
      }

      bar.style.setProperty("position", "fixed", "important");
      bar.style.setProperty("transform", "none", "important");
      bar.style.setProperty("width", "max-content", "important");
      bar.style.setProperty("max-width", (vw - 16) + "px", "important");
      bar.style.setProperty("height", "auto", "important");
      bar.style.setProperty("max-height", "54px", "important");
      bar.style.setProperty("bottom", "auto", "important");
      bar.style.setProperty("z-index", "10010", "important");

      // Zmierz rzeczywistą szerokość po ustawieniu max-content, żeby cały pasek razem z "+" mieścił się na ekranie
      const br = bar.getBoundingClientRect();
      const barH = Math.min(52, Math.max(42, Math.round(br.height || 44)));
      const barW = Math.min(vw - 16, Math.max(Math.round(br.width), Math.round(bar.scrollWidth || 0), 270));

      const targetBarTop = menu
        ? Math.max(50, Math.round(menuTop - barH - 8))
        : Math.max(50, Math.min(vh - barH - 16, Math.round(br.top)));
      const targetBarLeft = menu
        ? Math.max(8, Math.min(vw - barW - 8, Math.round(menuRight - barW)))
        : Math.max(8, Math.min(vw - barW - 8, Math.round(br.left)));

      bar.style.setProperty("top", targetBarTop + "px", "important");
      bar.style.setProperty("left", targetBarLeft + "px", "important");
      bar.style.setProperty("right", "auto", "important");
    }
  }

  // === CZĘŚĆ E: NAPRAWA OKNA "EDYTUJ WIADOMOŚĆ" ===
  function findLowestCommonAncestor(a, b, limit) {
    if (!a || !b) return null;
    const seen = new Set();
    let cur = a;
    while (cur && cur !== limit && cur !== document.body) {
      seen.add(cur);
      cur = cur.parentElement;
    }
    cur = b;
    while (cur && cur !== limit && cur !== document.body) {
      if (seen.has(cur)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function directChildOf(parent, desc) {
    let c = desc;
    while (c && c.parentElement && c.parentElement !== parent) c = c.parentElement;
    return c && c.parentElement === parent ? c : null;
  }

  function fixEditModals() {
    const vw = window.innerWidth;
    const popups = document.querySelectorAll('[data-animate-modal-popup="true"]');
    popups.forEach(popup => {
      const tb = popup.querySelector('[contenteditable="true"], [role="textbox"]');
      if (!tb) return;

      configureComposeBox(tb);
      popup.classList.add("wak-hf-edit-modal");
      const bg = popup.closest('[data-animate-modal-backdrop="true"]');
      if (bg) bg.classList.add("wak-hf-edit-bg");

      tb.classList.add("wak-hf-edit-textbox");

      popup.querySelectorAll("div").forEach(d => {
        const iw = parseFloat(d.style.width) || 0;
        const imw = parseFloat(d.style.minWidth) || 0;
        if (iw > vw - 20 || imw > 220) {
          d.classList.add("wak-hf-edit-widefix");
        }
      });

      const btns = Array.from(popup.querySelectorAll('button, [role="button"]'));
      const confirmBtn =
        btns.find(b => {
          const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
          return (
            lbl.includes("zatwierdź") ||
            lbl.includes("zapisz") ||
            lbl.includes("confirm") ||
            lbl.includes("done") ||
            lbl.includes("save") ||
            !!b.querySelector('[data-icon*="check"], [data-testid*="confirm"]')
          );
        }) ||
        btns.filter(b => {
          const r = b.getBoundingClientRect();
          const tr = tb.getBoundingClientRect();
          return r.top >= tr.top - 30;
        }).slice(-1)[0] ||
        null;

      if (confirmBtn) {
        const row = findLowestCommonAncestor(tb, confirmBtn, popup);
        if (row && row !== popup) {
          row.classList.add("wak-hf-edit-row");
          const tbChild = directChildOf(row, tb);
          if (tbChild) {
            tbChild.classList.add("wak-hf-edit-grow");
            let cur = tb.parentElement;
            while (cur && cur !== tbChild) {
              cur.classList.add("wak-hf-edit-inner");
              cur = cur.parentElement;
            }
          }
          Array.from(row.children).forEach(ch => {
            if (ch !== tbChild) ch.classList.add("wak-hf-edit-action");
          });
        }

        if (confirmBtn.dataset.wakHfEditBound !== "1") {
          confirmBtn.dataset.wakHfEditBound = "1";
          confirmBtn.addEventListener("touchend", ev => {
            if (document.activeElement === tb) {
              ev.preventDefault();
              ev.stopPropagation();
              try { tb.blur(); } catch {}
              setTimeout(() => {
                try { confirmBtn.click(); } catch { invokeReactOnClick(confirmBtn); }
              }, 55);
            }
          }, { passive: false, capture: true });
        }
      }
    });
  }

  // Pewne klikanie opcji w menu kontekstowym ORAZ przycisków na pasku reakcji
  function findPopupActionTarget(target) {
    if (!target || !target.closest) return null;
    if (target.closest("#side, #main, #wak-bottom-nav, #wak-con-panel, #wak-con-btn, #wak-hf-send-btn")) {
      return null;
    }
    const reactBtn = target.closest('.wak-hf-reactions button, .wak-hf-reactions [role="button"]');
    if (reactBtn) return reactBtn;

    const item = target.closest(
      '[data-animate-dropdown-item="true"], [role="menuitem"], .wak-hf-menu li, .wak-menu-fit li, [role="application"] li, [role="menu"] li'
    );
    if (!item || isReactionBar(item.parentElement)) return null;
    return item;
  }

  let tapItem = null;
  let tapX = 0;
  let tapY = 0;
  let tapMoved = false;

  function onMenuTouchStart(e) {
    tapItem = null;
    tapMoved = false;
    if (lpFingerStillDown) return;
    if (!e.touches || e.touches.length !== 1) return;
    const item = findPopupActionTarget(e.target);
    if (!item) return;
    tapItem = item;
    tapX = e.touches[0].clientX;
    tapY = e.touches[0].clientY;
  }

  function onMenuTouchMove(e) {
    if (!tapItem || !e.touches || e.touches.length !== 1) return;
    if (Math.hypot(e.touches[0].clientX - tapX, e.touches[0].clientY - tapY) > 12) {
      tapMoved = true;
    }
  }

  function onMenuTouchEnd(e) {
    if (!tapItem) return;
    const item = tapItem;
    const wasMoved = tapMoved;
    tapItem = null;
    tapMoved = false;
    if (wasMoved || !item.isConnected) return;

    const clickTarget = item.matches('button, [role="button"]')
      ? item
      : (item.querySelector('[role="button"], button, [role="menuitem"], [aria-label]') || item);

    e.preventDefault();
    e.stopPropagation();

    let clickReached = false;
    const markReached = () => { clickReached = true; };
    clickTarget.addEventListener("click", markReached, { once: true });

    try {
      clickTarget.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, view: window, clientX: tapX, clientY: tapY, button: 0 }));
      clickTarget.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true, view: window, clientX: tapX, clientY: tapY, button: 0 }));
      clickTarget.click();
    } catch {}

    clickTarget.removeEventListener("click", markReached);

    if (!clickReached) {
      invokeReactOnClick(clickTarget);
    }
  }

  function onMenuTouchCancel() {
    tapItem = null;
    tapMoved = false;
  }

  // === OBSERWATORY I ZDARZENIA ===
  function runAllFixes() {
    syncVisualViewport();
    fixReactionBarAndMenu();
    fixEditModals();
    updateDirectSendOverlay();
  }

  let rafPending = false;
  function scheduleFix() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      runAllFixes();
    });
  }

  function onTypingEvent(e) {
    const t = e.target;
    if (t && t.closest && (t.closest("#main footer") || t.closest('[data-animate-modal-popup="true"]'))) {
      scheduleFix();
      setTimeout(runAllFixes, 35);
    }
  }

  function onFocusChange() {
    scheduleFix();
    setTimeout(runAllFixes, 60);
    setTimeout(runAllFixes, 180);
    setTimeout(runAllFixes, 380);
  }

  window.addEventListener("contextmenu", onContextMenuCapture, true);
  window.addEventListener("touchstart", onGhostGuardTouchStart, { passive: true, capture: true });
  window.addEventListener("touchend", onGhostGuardTouchEnd, { passive: false, capture: true });
  window.addEventListener("touchcancel", onGhostGuardTouchCancel, { passive: true, capture: true });
  ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(ev => {
    window.addEventListener(ev, onGhostPointerOrMouse, true);
  });

  window.addEventListener("keydown", onComposeKeyDown, true);
  window.addEventListener("beforeinput", onComposeBeforeInput, true);

  window.addEventListener("touchstart", onMenuTouchStart, { passive: true, capture: true });
  window.addEventListener("touchmove", onMenuTouchMove, { passive: true, capture: true });
  window.addEventListener("touchend", onMenuTouchEnd, { passive: false, capture: true });
  window.addEventListener("touchcancel", onMenuTouchCancel, { passive: true, capture: true });

  document.addEventListener("beforeinput", onTypingEvent, true);
  document.addEventListener("input", onTypingEvent, true);
  document.addEventListener("compositionstart", onTypingEvent, true);
  document.addEventListener("compositionupdate", onTypingEvent, true);
  document.addEventListener("compositionend", onTypingEvent, true);
  document.addEventListener("keyup", onTypingEvent, true);
  document.addEventListener("focusin", onFocusChange, true);
  document.addEventListener("focusout", onFocusChange, true);
  window.addEventListener("resize", scheduleFix);
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", scheduleFix);
    window.visualViewport.addEventListener("scroll", scheduleFix);
  }

  const observer = new MutationObserver(mutations => {
    for (const m of mutations) {
      const t = m.target && m.target.nodeType === 1 ? m.target : m.target && m.target.parentElement;
      if (t && t.closest && t.closest("#wak-hf-send-btn, #wak-con-btn, #wak-con-panel, .wak-hf-shield")) continue;
      scheduleFix();
      break;
    }
  });
  if (document.body) {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style"]
    });
  }
  const iv = setInterval(runAllFixes, 250);
  runAllFixes();

  console.log("[WAk Hotfix v6] Aktywny (Blokada podwójnego menu przy przytrzymaniu + pełny pasek reakcji)!");

  window.__wakHotfixStop = () => {
    window.removeEventListener("error", onWindowErrorCapture, true);
    window.removeEventListener("contextmenu", onContextMenuCapture, true);
    window.removeEventListener("touchstart", onGhostGuardTouchStart, { capture: true });
    window.removeEventListener("touchend", onGhostGuardTouchEnd, { capture: true });
    window.removeEventListener("touchcancel", onGhostGuardTouchCancel, { capture: true });
    ["pointerdown", "mousedown", "pointerup", "mouseup", "click"].forEach(ev => {
      window.removeEventListener(ev, onGhostPointerOrMouse, true);
    });
    window.removeEventListener("keydown", onComposeKeyDown, true);
    window.removeEventListener("beforeinput", onComposeBeforeInput, true);
    window.removeEventListener("touchstart", onMenuTouchStart, { capture: true });
    window.removeEventListener("touchmove", onMenuTouchMove, { capture: true });
    window.removeEventListener("touchend", onMenuTouchEnd, { capture: true });
    window.removeEventListener("touchcancel", onMenuTouchCancel, { capture: true });
    document.removeEventListener("beforeinput", onTypingEvent, true);
    document.removeEventListener("input", onTypingEvent, true);
    document.removeEventListener("compositionstart", onTypingEvent, true);
    document.removeEventListener("compositionupdate", onTypingEvent, true);
    document.removeEventListener("compositionend", onTypingEvent, true);
    document.removeEventListener("keyup", onTypingEvent, true);
    document.removeEventListener("focusin", onFocusChange, true);
    document.removeEventListener("focusout", onFocusChange, true);
    window.removeEventListener("resize", scheduleFix);
    if (window.visualViewport) {
      window.visualViewport.removeEventListener("resize", scheduleFix);
      window.visualViewport.removeEventListener("scroll", scheduleFix);
    }
    observer.disconnect();
    clearInterval(iv);
    sendOverlay.remove();
    window.__wakHotfixV6 = false;
  };
})();
