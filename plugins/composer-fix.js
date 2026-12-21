(() => {
  if (window.__wakComposerFixV6) return;
  window.__wakComposerFixV6 = true;

  const STYLE_ID = "wak-composer-fix-v6-style";
  [
    "wak-composer-fix-v1-style",
    "wak-composer-fix-v2-style",
    "wak-composer-fix-v3-style",
    "wak-composer-fix-v4-style",
    "wak-composer-fix-v5-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  // Wyczyść ewentualne stare klasy/atrybuty po poprzednich wersjach
  document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside", "wak-emoji-footer-fixed");
  document.querySelectorAll(
    "[data-wak-emoji-panel], [data-wak-emoji-wrap], [data-wak-emoji-shell], [data-wak-emoji-body], [data-wak-emoji-bar], [data-wak-emoji-row], [data-wak-emoji-flex], [data-wak-attach-menu], [data-wak-attach-grid], [data-wak-attach-item], [data-wak-attach-icon], [data-wak-force-send], .wak-minh-unlock"
  ).forEach(el => {
    [
      "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
      "data-wak-emoji-body", "data-wak-emoji-bar", "data-wak-emoji-row",
      "data-wak-emoji-flex", "data-wak-attach-menu", "data-wak-attach-grid",
      "data-wak-attach-item", "data-wak-attach-icon", "data-wak-force-send"
    ].forEach(a => el.removeAttribute(a));
    el.classList.remove("wak-minh-unlock");
  });

  // Dopnij interactive-widget=resizes-content do viewport (dla Chromium WebView)
  const vp = document.querySelector('meta[name="viewport"]');
  if (vp && vp.content && !vp.content.includes("interactive-widget")) {
    vp.content = vp.content + ", interactive-widget=resizes-content";
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* === 0. NAPRAWA KLAWIATURY I MIN-HEIGHT (NAGŁÓWEK ZAWSZE NA GÓRZE, PISANIE NAD KLAWIATURĄ) === */
    html.wak-v62,
    html.wak-v62 body {
      height: var(--wak-vh, 100%) !important;
      max-height: var(--wak-vh, 100%) !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }

    html.wak-v62 #app,
    html.wak-v62 #app > div,
    html.wak-v62 .wak-unlock,
    html.wak-v62 .wak-minh-unlock,
    html.wak-v62 .wak-outer-row,
    html.wak-v62 .wak-workspace,
    html.wak-v62 .wak-pane-full {
      min-height: 0 !important;
    }

    html.wak-v62 #app,
    html.wak-v62 .wak-outer-row,
    html.wak-v62 .wak-workspace {
      height: var(--wak-vh, 100%) !important;
      max-height: var(--wak-vh, 100%) !important;
    }

    html.wak-v62.wak-mode-list:not(.wak-drawer-open):not(.wak-kbd-open) .wak-workspace {
      height: calc(var(--wak-vh, 100%) - 64px) !important;
      max-height: calc(var(--wak-vh, 100%) - 64px) !important;
    }

    html.wak-v62.wak-mode-chat #main {
      height: var(--wak-vh, 100%) !important;
      max-height: var(--wak-vh, 100%) !important;
      min-height: 0 !important;
      display: flex !important;
      flex-direction: column !important;
      overflow: hidden !important;
    }

    html.wak-v62.wak-mode-chat #main > div {
      min-height: 0 !important;
    }

    html.wak-v62.wak-mode-chat #main > header,
    html.wak-v62.wak-mode-chat #main > footer {
      flex-shrink: 0 !important;
    }

    /* === 0.5. PRZYCISK WYŚLIJ ZAMIAST MIKROFONU PODCZAS PISANIA (SAMSUNG IME) === */
    html.wak-mode-chat #main footer [data-wak-force-send="1"] svg {
      display: none !important;
    }

    html.wak-mode-chat #main footer [data-wak-force-send="1"]::after {
      content: "" !important;
      display: block !important;
      width: 21px !important;
      height: 21px !important;
      margin-left: 2px !important;
      background-color: #0b141a !important;
      clip-path: polygon(8% 12%, 96% 50%, 8% 88%, 8% 58%, 68% 50%, 8% 42%) !important;
      -webkit-clip-path: polygon(8% 12%, 96% 50%, 8% 88%, 8% 58%, 68% 50%, 8% 42%) !important;
      pointer-events: none !important;
    }

    /* === 1. PANEL EMOTEK / GIF / NAKLEJEK NA DOLE (BEZ BŁYSKU I BEZ UCINANIA DOŁU) === */
    html.wak-mode-chat [data-wak-emoji-panel="1"] {
      position: fixed !important;
      left: 0 !important;
      right: 0 !important;
      bottom: 0 !important;
      top: auto !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: var(--wak-emoji-h, 320px) !important;
      max-height: var(--wak-emoji-h, 320px) !important;
      min-height: 0 !important;
      margin: 0 !important;
      opacity: 1 !important;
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

    html.wak-mode-chat [data-wak-emoji-panel="1"] * {
      max-width: 100% !important;
      box-sizing: border-box !important;
      transition-duration: 0s !important;
      animation-duration: 0s !important;
    }

    html.wak-mode-chat [data-wak-emoji-wrap="1"] {
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
      position: relative !important;
      top: auto !important;
      left: auto !important;
      transform: none !important;
    }

    html.wak-mode-chat [data-wak-emoji-shell="1"] {
      display: flex !important;
      flex-direction: column !important;
      width: 100% !important;
      max-width: 100% !important;
      height: 100% !important;
      max-height: 100% !important;
      min-height: 0 !important;
      overflow: hidden !important;
    }

    html.wak-mode-chat [data-wak-emoji-bar="1"] {
      flex: 0 0 auto !important;
      flex-shrink: 0 !important;
    }

    html.wak-mode-chat [data-wak-emoji-body="1"] {
      flex: 1 1 auto !important;
      min-height: 0 !important;
      max-height: 100% !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
    }

    /* Gdy panel jest WEWNĄTRZ #main footer — ustawiamy go pod paskiem pisania */
    html.wak-mode-chat.wak-emoji-inside [data-wak-emoji-panel="1"] {
      position: relative !important;
      left: auto !important;
      right: auto !important;
      bottom: auto !important;
      top: auto !important;
      width: 100% !important;
      max-width: 100% !important;
      height: var(--wak-emoji-h, 320px) !important;
      max-height: var(--wak-emoji-h, 320px) !important;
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
      height: var(--wak-emoji-h, 320px) !important;
      max-height: var(--wak-emoji-h, 320px) !important;
      overflow: hidden !important;
    }

    /* Podniesienie rozmowy i pola "Wpisz wiadomość" dokładnie nad panel emotek */
    html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
    html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main {
      height: calc(var(--wak-vh, 100%) - var(--wak-emoji-h, 320px)) !important;
      max-height: calc(var(--wak-vh, 100%) - var(--wak-emoji-h, 320px)) !important;
      align-self: flex-start !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main footer {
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

  const EMOJI_PROPS = ["position", "transform", "left", "right", "top", "bottom", "width", "max-width", "height", "max-height", "z-index", "opacity"];
  const ATTACH_PROPS = ["position", "transform", "left", "right", "top", "bottom", "width", "max-width", "z-index"];

  let activeEmojiEl = null;
  let activeAttachEl = null;
  let hasEmojiMarks = false;
  let hasAttachMarks = false;
  let lastEmojiScrollSig = "";
  let lastViewportH = 0;
  let maxFullHeight = 0;
  let scheduled = false;

  // Kontrola płynnego przejścia Klawiatura -> Emotki (bez zamykania panelu przez resize!)
  let bypassEmojiClick = false;
  let pendingEmojiSince = 0;
  let pendingEmojiTimer = 0;
  let pendingEmojiPoll = 0;
  let emojiOpeningGuardUntil = 0;
  let userTappedEmojiSearchUntil = 0;
  let lastForceSendAt = 0;

  function isChatMode() {
    return document.documentElement.classList.contains("wak-mode-chat") && !!document.getElementById("main");
  }

  function getComposeBox() {
    return document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  }

  function hasComposeText() {
    const box = getComposeBox();
    if (!box) return false;
    const raw = (box.innerText || box.textContent || "").replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "").trim();
    if (!raw) return false;
    const low = raw.toLowerCase();
    return low !== "wpisz wiadomość" && low !== "type a message";
  }

  function getRealViewportHeight() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 0;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    const h = ih > 0 && vvh > 0 ? Math.min(ih, vvh) : (vvh || ih || 720);
    return Math.max(240, h);
  }

  function isKeyboardOpen() {
    const h = getRealViewportHeight();
    if (maxFullHeight > 450 && h < maxFullHeight - 90) return true;
    const active = document.activeElement;
    const compose = getComposeBox();
    if (compose && active === compose && compose.getAttribute("inputmode") !== "none") {
      // Klawiatura mogła jeszcze nie zmniejszyć viewportu, ale pole ma normalny fokus
      return maxFullHeight > 450 && h < maxFullHeight - 40;
    }
    return false;
  }

  function unlockMinHeights() {
    const main = document.getElementById("main");
    if (!main) return;
    let cur = main;
    while (cur && cur !== document.body) {
      if (!cur.classList.contains("wak-minh-unlock")) {
        cur.classList.add("wak-minh-unlock");
      }
      cur = cur.parentElement;
    }
  }

  function resetPageScroll() {
    if (window.scrollY !== 0 || window.scrollX !== 0) {
      window.scrollTo(0, 0);
    }
    if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
    if (document.body && document.body.scrollTop !== 0) document.body.scrollTop = 0;
  }

  function syncViewportHeight() {
    const h = getRealViewportHeight();
    if (h > maxFullHeight) maxFullHeight = h;

    if (h !== lastViewportH) {
      const shrank = lastViewportH > 0 && (lastViewportH - h > 80);
      lastViewportH = h;
      document.documentElement.style.setProperty("--wak-vh", `${h}px`);
      if (isChatMode()) {
        unlockMinHeights();
        if (shrank) scrollChatIfNearBottom();
      }
    }
    resetPageScroll();
  }

  function calcEmojiHeight() {
    const h = getRealViewportHeight();
    if (h < 500) {
      return Math.max(165, Math.min(230, Math.round(h * 0.48)));
    }
    return Math.max(290, Math.min(355, Math.round(h * 0.43)));
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.01) return false;
    const r = el.getBoundingClientRect();
    return r.width > 10 && r.height > 10;
  }

  function isRealEmojiPanel(el) {
    if (!el || !el.isConnected) return false;
    if (el.id === "main" || el.id === "app" || el.id === "side") return false;
    if (el.querySelector("#main, #side")) return false;
    if (el.querySelector('#main footer [contenteditable="true"]')) return false;
    if (el.childElementCount === 0) return false;

    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return false;

    const r = el.getBoundingClientRect();
    if (r.width < 150 || r.height < 110) return false;

    const hasEmojiMarkers = !!el.querySelector(
      'img.emoji, [data-emoji], [data-icon*="sticker"], [data-icon*="gif"], [role="tab"], input[placeholder], input[aria-label]'
    );
    if (!hasEmojiMarkers) return false;

    const interactiveCount = el.querySelectorAll('button, [role="button"], [role="tab"], img').length;
    return interactiveCount >= 4;
  }

  function isEmojiTriggerBtn(btn) {
    if (!btn || !btn.closest || !btn.closest("#main footer")) return false;
    const svgTitle = btn.querySelector("svg title") ? btn.querySelector("svg title").textContent || "" : "";
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "") + " " + svgTitle).toLowerCase();
    const iconEl = btn.querySelector("[data-icon]");
    const icon = (iconEl ? iconEl.getAttribute("data-icon") || "" : "").toLowerCase();

    if (
      lbl.includes("załącz") || lbl.includes("attach") ||
      lbl.includes("wyślij") || lbl.includes("send") ||
      lbl.includes("głosow") || lbl.includes("voice") ||
      icon.includes("plus") || icon.includes("clip") || icon.includes("attach") ||
      icon.includes("send") || icon.includes("ptt") || icon.includes("mic")
    ) {
      return false;
    }

    return (
      lbl.includes("emoji") ||
      lbl.includes("emotikon") ||
      lbl.includes("wyrażen") ||
      lbl.includes("expression") ||
      lbl.includes("naklejk") ||
      lbl.includes("sticker") ||
      lbl.includes("gif") ||
      icon.includes("smiley") ||
      icon.includes("emoji") ||
      icon.includes("expression") ||
      icon.includes("sticker")
    );
  }

  // ==================== NAPRAWA PRZYCISKU WYŚLIJ (SAMSUNG IME) ====================

  function findRightActionBtn() {
    const footer = document.querySelector("#main footer");
    if (!footer) return null;
    const tagged = footer.querySelector(".wak-send-fab");
    if (tagged && tagged.isConnected) return tagged;

    const btns = Array.from(footer.querySelectorAll('button, [role="button"]')).filter(b => {
      const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
      return (
        lbl.includes("wyślij") || lbl.includes("send") ||
        lbl.includes("głosow") || lbl.includes("voice") ||
        !!b.querySelector('[data-icon="send"], [data-icon="wds-ic-send-filled"], [data-icon="ptt"], [data-icon="mic"]')
      );
    });
    return btns.length > 0 ? btns[btns.length - 1] : null;
  }

  function isRealSendBtn(btn) {
    if (!btn) return false;
    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
    return lbl.includes("wyślij") || lbl.includes("send") || !!btn.querySelector('[data-icon*="send"]');
  }

  function syncSendButtonState() {
    if (!isChatMode()) return;
    const btn = findRightActionBtn();
    const hasText = hasComposeText();

    document.querySelectorAll('[data-wak-force-send="1"]').forEach(el => {
      if (el !== btn || !hasText || isRealSendBtn(el)) {
        el.removeAttribute("data-wak-force-send");
      }
    });

    if (btn && hasText && !isRealSendBtn(btn)) {
      if (btn.getAttribute("data-wak-force-send") !== "1") {
        btn.setAttribute("data-wak-force-send", "1");
      }
    }
  }

  function forceSendMessage() {
    const now = Date.now();
    if (now - lastForceSendAt < 350) return;
    lastForceSendAt = now;

    const compose = getComposeBox();
    if (!compose || !hasComposeText()) return;

    const wasKbdOpen = isKeyboardOpen();
    const realNow = findRightActionBtn();
    if (realNow && isRealSendBtn(realNow)) {
      realNow.click();
      setTimeout(syncSendButtonState, 60);
      return;
    }

    // 1. Najpierw spróbuj wysłać klawiszem Enter (działa natychmiast bez ruszania klawiatury!)
    compose.dispatchEvent(new KeyboardEvent("keydown", {
      key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
    }));

    // 2. Jeśli Samsung IME nadal trzymał kompozycję słowa — zatwierdź ją przez krótki blur i wyślij
    setTimeout(() => {
      if (!hasComposeText()) {
        syncSendButtonState();
        return;
      }
      try { compose.blur(); } catch {}
      setTimeout(() => {
        const sendBtn = findRightActionBtn();
        if (sendBtn && isRealSendBtn(sendBtn)) {
          sendBtn.click();
        } else if (hasComposeText()) {
          try { compose.focus(); } catch {}
          compose.dispatchEvent(new KeyboardEvent("keydown", {
            key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
          }));
        }
        setTimeout(() => {
          syncSendButtonState();
          if (wasKbdOpen && !activeEmojiEl) {
            const c = getComposeBox();
            if (c) {
              c.removeAttribute("inputmode");
              try { c.focus(); } catch {}
            }
          }
        }, 60);
      }, 40);
    }, 55);
  }

  // ==================== DWUETAPOWE OTWIERANIE EMOTEK Z KLAWIATURY ====================

  function cancelPendingEmojiOpen() {
    if (pendingEmojiTimer) {
      clearTimeout(pendingEmojiTimer);
      pendingEmojiTimer = 0;
    }
    if (pendingEmojiPoll) {
      clearInterval(pendingEmojiPoll);
      pendingEmojiPoll = 0;
    }
  }

  function waitForKeyboardCloseThenOpenEmoji(triggerBtn) {
    cancelPendingEmojiOpen();
    emojiOpeningGuardUntil = Date.now() + 1400;

    const compose = getComposeBox();
    if (compose) {
      compose.setAttribute("inputmode", "none");
      compose.dataset.wakEmojiLock = "1";
      try { compose.blur(); } catch {}
    }

    const startTime = Date.now();
    let fired = false;

    const fireClick = () => {
      if (fired) return;
      fired = true;
      cancelPendingEmojiOpen();
      syncViewportHeight();

      // Dopiero gdy klawiatura na 100% zjechała i nie polecą już eventy resize -> otwórz emotki!
      const c = getComposeBox();
      if (c) c.setAttribute("inputmode", "none");
      emojiOpeningGuardUntil = Date.now() + 1000;

      bypassEmojiClick = true;
      try {
        if (triggerBtn && triggerBtn.isConnected) {
          triggerBtn.click();
        }
      } finally {
        setTimeout(() => { bypassEmojiClick = false; }, 140);
      }
      [20, 80, 180].forEach(ms => setTimeout(scheduleScan, ms));
    };

    const checkReady = () => {
      const h = getRealViewportHeight();
      const elapsed = Date.now() - startTime;
      const kbdClosed = maxFullHeight <= 450 || h >= maxFullHeight - 60;
      if ((kbdClosed && elapsed >= 70) || elapsed >= 460) {
        if (pendingEmojiPoll) {
          clearInterval(pendingEmojiPoll);
          pendingEmojiPoll = 0;
        }
        // Krótki 60ms bufor po zamknięciu klawiatury, żeby Android nie wysłał spóźnionego resize
        pendingEmojiTimer = setTimeout(fireClick, 60);
      }
    };

    pendingEmojiPoll = setInterval(checkReady, 30);
    checkReady();
  }

  // ==================== PANEL EMOTEK I MENU SPINACZA ====================

  function setPropIfChanged(el, prop, val) {
    if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
      el.style.setProperty(prop, val, "important");
    }
  }

  function removeInlineProps(el, props) {
    if (!el) return;
    props.forEach(prop => {
      if (el.style.getPropertyValue(prop)) el.style.removeProperty(prop);
    });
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

  function findEmojiPanelInScope(scope) {
    if (!scope || !scope.querySelectorAll) return null;

    if (scope !== document && isRealEmojiPanel(scope)) {
      const root = climbFloatingRoot(scope, true);
      if (isRealEmojiPanel(root)) return root;
      return scope;
    }

    const directList = scope.querySelectorAll(
      '[data-testid="expressions-panel"], [data-testid="emoji-panel"], [data-testid="panel-expressions"], .wak-emoji-panel'
    );
    for (const direct of directList) {
      if (isRealEmojiPanel(direct)) {
        const root = climbFloatingRoot(direct, true);
        if (isRealEmojiPanel(root)) return root;
        return direct;
      }
    }

    const gifBtns = scope.querySelectorAll('button, [role="button"], [role="tab"]');
    for (const b of gifBtns) {
      if (
        b.closest("#side") ||
        b.closest('#main [role="row"]') ||
        b.closest("#main header") ||
        b.closest("#main footer") ||
        b.closest("#wak-bottom-nav")
      ) {
        continue;
      }
      const t = (b.textContent || "").trim().toUpperCase();
      const lbl = (b.getAttribute("aria-label") || b.title || "").toUpperCase();
      const isGif = t === "GIF" || lbl.includes("GIF") || !!b.querySelector('[data-icon*="gif"]');
      if (!isGif) continue;

      let cur = b.parentElement;
      for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app" && cur.id !== "main"; i++, cur = cur.parentElement) {
        if (cur.tagName === "FOOTER") break;
        const r = cur.getBoundingClientRect();
        if (r.height >= 120 && r.height <= window.innerHeight * 0.9 && r.width >= 160) {
          const cs = getComputedStyle(cur);
          if (cs.position === "fixed" || cs.position === "absolute") {
            const root = climbFloatingRoot(cur, true);
            if (isRealEmojiPanel(root)) return root;
          }
        }
      }
    }
    return null;
  }

  function lockEmojiSearchInputs(panelRoot) {
    if (Date.now() <= userTappedEmojiSearchUntil) return;
    panelRoot.querySelectorAll('input, textarea').forEach(inp => {
      if (inp.getAttribute("inputmode") !== "none") inp.setAttribute("inputmode", "none");
      if (!inp.readOnly) inp.readOnly = true;
    });
  }

  function layoutEmojiInternals(panelRoot) {
    let cur = panelRoot;
    for (let depth = 0; depth < 6 && cur; depth++) {
      const visibleKids = Array.from(cur.children).filter(ch => {
        if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE") return false;
        const cs = getComputedStyle(ch);
        return cs.display !== "none";
      });
      if (visibleKids.length === 1) {
        const only = visibleKids[0];
        if (only.getAttribute("data-wak-emoji-wrap") !== "1") {
          only.setAttribute("data-wak-emoji-wrap", "1");
        }
        cur = only;
      } else if (visibleKids.length >= 2) {
        if (cur.getAttribute("data-wak-emoji-shell") !== "1") {
          cur.setAttribute("data-wak-emoji-shell", "1");
        }
        visibleKids.forEach(kid => {
          const hasGridContent =
            kid.querySelectorAll('img.emoji, [data-emoji], button, [role="option"], [role="gridcell"]').length >= 12 ||
            kid.getBoundingClientRect().height >= 110;
          const hasSearchOrTabs =
            !!kid.querySelector('input, [role="tablist"]') && !kid.querySelector('img.emoji, [data-emoji]');
          if (hasGridContent && !hasSearchOrTabs) {
            if (kid.getAttribute("data-wak-emoji-body") !== "1") {
              kid.setAttribute("data-wak-emoji-body", "1");
              kid.removeAttribute("data-wak-emoji-bar");
            }
          } else {
            if (kid.getAttribute("data-wak-emoji-bar") !== "1") {
              kid.setAttribute("data-wak-emoji-bar", "1");
              kid.removeAttribute("data-wak-emoji-body");
            }
          }
        });
        break;
      } else {
        break;
      }
    }
  }

  function findAttachMenu() {
    const candidates = new Set();

    document.querySelectorAll('[role="application"], [role="menu"], ul[role="menu"]').forEach(el => {
      candidates.add(el);
    });

    const firstDropItem = document.querySelector('[data-animate-dropdown-item="true"]');
    if (firstDropItem) {
      const box = firstDropItem.closest('ul, [role="application"], [role="menu"]') || firstDropItem.parentElement;
      if (box) candidates.add(box);
    }

    for (const el of candidates) {
      if (
        el.id === "main" ||
        el.id === "app" ||
        el.closest("#side") ||
        el.closest('#main [role="row"]') ||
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
      removeInlineProps(el, EMOJI_PROPS);
      return;
    }
    setPropIfChanged(el, "position", "fixed");
    setPropIfChanged(el, "transform", "none");
    setPropIfChanged(el, "opacity", "1");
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
      removeInlineProps(activeEmojiEl, EMOJI_PROPS);
      activeEmojiEl = null;
    }
    document.querySelectorAll(
      "[data-wak-emoji-wrap], [data-wak-emoji-shell], [data-wak-emoji-body], [data-wak-emoji-bar], [data-wak-emoji-row], [data-wak-emoji-flex]"
    ).forEach(el => {
      el.removeAttribute("data-wak-emoji-wrap");
      el.removeAttribute("data-wak-emoji-shell");
      el.removeAttribute("data-wak-emoji-body");
      el.removeAttribute("data-wak-emoji-bar");
      el.removeAttribute("data-wak-emoji-row");
      el.removeAttribute("data-wak-emoji-flex");
    });
    document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
    lastEmojiScrollSig = "";

    const compose = getComposeBox();
    if (compose && Date.now() > emojiOpeningGuardUntil) {
      compose.removeAttribute("inputmode");
      delete compose.dataset.wakEmojiLock;
    }
  }

  function clearAttachMarks() {
    if (!hasAttachMarks && !activeAttachEl) return;
    hasAttachMarks = false;
    if (activeAttachEl) {
      activeAttachEl.removeAttribute("data-wak-attach-menu");
      removeInlineProps(activeAttachEl, ATTACH_PROPS);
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
      if (dist < 380) scroller.scrollTop = scroller.scrollHeight;
    });
  }

  function getAttachBottomOffset() {
    const footer = document.querySelector("#main footer");
    const vh = getRealViewportHeight();
    if (!footer) return 70;
    const rect = footer.getBoundingClientRect();
    return Math.max(64, Math.round(vh - rect.top + 8));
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

  function applyEmojiPanel(emojiPanel) {
    const footer = document.querySelector("#main footer");
    const emojiH = calcEmojiHeight();
    document.documentElement.style.setProperty("--wak-emoji-h", `${emojiH}px`);

    if (activeEmojiEl && activeEmojiEl !== emojiPanel) {
      activeEmojiEl.removeAttribute("data-wak-emoji-panel");
      removeInlineProps(activeEmojiEl, EMOJI_PROPS);
    }
    activeEmojiEl = emojiPanel;
    hasEmojiMarks = true;

    if (emojiPanel.getAttribute("data-wak-emoji-panel") !== "1") {
      emojiPanel.setAttribute("data-wak-emoji-panel", "1");
    }
    if (!emojiPanel.classList.contains("wak-emoji-panel")) {
      emojiPanel.classList.add("wak-emoji-panel");
    }

    lockEmojiSearchInputs(emojiPanel);

    const insideFooter = !!(footer && footer.contains(emojiPanel));
    document.documentElement.classList.add("wak-emoji-open");
    document.documentElement.classList.toggle("wak-emoji-inside", insideFooter);

    if (insideFooter && footer) {
      markInsideFooterRows(footer, emojiPanel);
    }
    enforceEmojiStyles(emojiPanel, emojiH, insideFooter);
    layoutEmojiInternals(emojiPanel);

    const sig = `${emojiH}:${insideFooter}`;
    if (sig !== lastEmojiScrollSig) {
      lastEmojiScrollSig = sig;
      scrollChatIfNearBottom();
    }
  }

  function closeRealEmojiPanelSafely() {
    if (!activeEmojiEl || !isRealEmojiPanel(activeEmojiEl)) {
      clearEmojiMarks();
      return false;
    }
    const closeBtn =
      document.querySelector('#main footer button[aria-expanded="true"]') ||
      document.querySelector(
        '#main footer button[aria-label*="zamknij" i], #main footer button[aria-label*="close" i], #main footer button[aria-label*="klawiatur" i], #main footer button[aria-label*="keyboard" i]'
      ) ||
      Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).find(b => isEmojiTriggerBtn(b));

    if (closeBtn) {
      clearEmojiMarks();
      bypassEmojiClick = true;
      try {
        closeBtn.click();
      } finally {
        setTimeout(() => { bypassEmojiClick = false; }, 120);
      }
      [40, 120, 260].forEach(ms => setTimeout(scheduleScan, ms));
      return true;
    }
    return false;
  }

  function scanUI() {
    syncViewportHeight();

    if (!isChatMode()) {
      clearEmojiMarks();
      clearAttachMarks();
      return;
    }

    unlockMinHeights();
    syncSendButtonState();

    // 1. Panel emotek
    const emojiPanel = (activeEmojiEl && isRealEmojiPanel(activeEmojiEl))
      ? activeEmojiEl
      : findEmojiPanelInScope(document);

    if (emojiPanel) {
      applyEmojiPanel(emojiPanel);
    } else if (hasEmojiMarks || activeEmojiEl) {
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
    } else if (hasAttachMarks || activeAttachEl) {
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
        console.error("[WAk Composer Fix v6]", e);
      }
    });
  }

  function installBackHook() {
    if (window.__wakHandleBack && window.__wakHandleBack.__composerV6Wrapped) return;
    const prevBack = window.__wakHandleBack;
    const wrapped = function () {
      if (activeAttachEl && isVisible(activeAttachEl)) {
        clearAttachMarks();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(scheduleScan, 50);
        return true;
      }
      if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
        if (!closeRealEmojiPanelSafely()) {
          clearEmojiMarks();
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
          setTimeout(scheduleScan, 60);
        }
        return true;
      }
      return typeof prevBack === "function" ? prevBack() : false;
    };
    wrapped.__composerV6Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  // Natychmiastowe przechwycenie panelu emotek w microtasku PRZED malowaniem klatki (zero błysku!)
  const observer = new MutationObserver(mutations => {
    if (!isChatMode()) {
      if (hasEmojiMarks || hasAttachMarks) scheduleScan();
      return;
    }

    let caughtNow = false;
    for (const m of mutations) {
      if (m.addedNodes && m.addedNodes.length > 0) {
        for (const node of m.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.id === "main" || node.id === "side" || (node.closest && node.closest('#main [role="row"]'))) continue;
          const found = findEmojiPanelInScope(node);
          if (found) {
            applyEmojiPanel(found);
            caughtNow = true;
            break;
          }
        }
      }
      if (caughtNow) break;
    }

    if (activeEmojiEl && (!activeEmojiEl.isConnected || !isRealEmojiPanel(activeEmojiEl))) {
      clearEmojiMarks();
    }

    scheduleScan();
  });

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    syncViewportHeight();
    installBackHook();

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // === CAPTURE NA WINDOW (wykonuje się ZANIM ruszy mobile-view-v62.js oraz React!) ===

    // 1. Przechwyć tapnięcie zielonego przycisku Wyślij (gdy Samsung IME trzyma podkreślone słowo)
    ["touchstart", "pointerdown", "mousedown", "click"].forEach(evName => {
      window.addEventListener(evName, e => {
        if (!isChatMode()) return;
        const t = e.target;
        if (!t || !t.closest) return;
        const forceBtn = t.closest('#main footer [data-wak-force-send="1"]');
        if (!forceBtn) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (evName === "touchstart" || evName === "click") {
          forceSendMessage();
        }
      }, true);
    });

    // 2. Przechwyć tapnięcie ikonki buźki, gdy klawiatura jest otwarta -> najpierw zamknij klawiaturę, potem otwórz emotki!
    window.addEventListener("touchstart", e => {
      if (!isChatMode()) return;
      const t = e.target;
      if (!t || !t.closest) return;

      // Tap w wyszukiwarkę wewnątrz panelu emotek -> odblokuj klawiaturę dla wyszukiwarki
      const emojiSearch = t.closest('[data-wak-emoji-panel="1"] input, [data-wak-emoji-panel="1"] textarea');
      if (emojiSearch) {
        userTappedEmojiSearchUntil = Date.now() + 6000;
        emojiSearch.removeAttribute("inputmode");
        emojiSearch.readOnly = false;
        return;
      }

      // Tap w pole "Wpisz wiadomość" -> zamknij emotki i odblokuj klawiaturę
      const tappedCompose = t.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
      if (tappedCompose) {
        cancelPendingEmojiOpen();
        tappedCompose.removeAttribute("inputmode");
        delete tappedCompose.dataset.wakEmojiLock;
        if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
          closeRealEmojiPanelSafely();
        }
        [60, 180, 320].forEach(ms => setTimeout(syncViewportHeight, ms));
        return;
      }

      // Tap w buźkę przy otwartej klawiaturze -> natychmiast zacznij chować klawiaturę
      const footerBtn = t.closest('#main footer button, #main footer [role="button"]');
      if (footerBtn && isEmojiTriggerBtn(footerBtn) && !activeEmojiEl && isKeyboardOpen()) {
        pendingEmojiSince = Date.now();
        const compose = getComposeBox();
        if (compose) {
          compose.setAttribute("inputmode", "none");
          compose.dataset.wakEmojiLock = "1";
          try { compose.blur(); } catch {}
        }
      }
    }, { passive: true, capture: true });

    window.addEventListener("click", e => {
      if (!isChatMode() || bypassEmojiClick) return;
      const t = e.target;
      if (!t || !t.closest) return;

      const footerBtn = t.closest('#main footer button, #main footer [role="button"]');
      if (footerBtn && isEmojiTriggerBtn(footerBtn)) {
        if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
          // Zamykanie już otwartych emotek
          clearEmojiMarks();
          return;
        }
        const kbdClosingNow = (Date.now() - pendingEmojiSince < 500) && (maxFullHeight > 450 && getRealViewportHeight() < maxFullHeight - 60);
        if (isKeyboardOpen() || kbdClosingNow) {
          e.preventDefault();
          e.stopImmediatePropagation();
          waitForKeyboardCloseThenOpenEmoji(footerBtn);
          return;
        }
        // Klawiatura już zamknięta — zablokuj jej przypadkowe wyskoczenie przy otwarciu emotek
        emojiOpeningGuardUntil = Date.now() + 900;
        const compose = getComposeBox();
        if (compose) {
          compose.setAttribute("inputmode", "none");
          compose.dataset.wakEmojiLock = "1";
        }
      }
    }, true);

    // 3. Blokada automatycznego focusa na polu wyszukiwania emoji przy otwieraniu (bez blur zamykającego popover!)
    window.addEventListener("focusin", e => {
      if (!isChatMode()) return;
      const t = e.target;
      if (!t) return;
      if (Date.now() > userTappedEmojiSearchUntil) {
        const inEmoji = !!(activeEmojiEl && activeEmojiEl.contains(t)) || !!(t.closest && t.closest('[data-wak-emoji-panel="1"], .wak-emoji-panel'));
        const duringOpen = Date.now() < emojiOpeningGuardUntil && !t.closest("#side");
        if ((inEmoji || duringOpen) && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
          t.setAttribute("inputmode", "none");
          t.readOnly = true;
          e.stopImmediatePropagation();
          return;
        }
      }
      [50, 160, 320].forEach(ms => setTimeout(syncViewportHeight, ms));
    }, true);

    // 4. Natychmiastowa aktualizacja ikony Wyślij podczas pisania i kompozycji IME
    ["input", "compositionstart", "compositionupdate", "compositionend", "keyup"].forEach(evName => {
      document.addEventListener(evName, () => {
        if (!isChatMode()) return;
        syncSendButtonState();
      }, true);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", () => {
        syncViewportHeight();
        scheduleScan();
      }, { passive: true });
      window.visualViewport.addEventListener("scroll", () => {
        syncViewportHeight();
      }, { passive: true });
    }

    window.addEventListener("resize", () => {
      syncViewportHeight();
      scheduleScan();
    }, { passive: true });

    window.addEventListener("orientationchange", () => {
      maxFullHeight = 0;
      setTimeout(syncViewportHeight, 250);
    }, { passive: true });

    window.addEventListener("scroll", () => {
      if (isChatMode()) resetPageScroll();
    }, { passive: true });

    document.addEventListener("focusout", () => {
      [80, 220, 380].forEach(ms => setTimeout(() => {
        syncViewportHeight();
        scheduleScan();
      }, ms));
    }, true);

    document.addEventListener("click", () => {
      if (!isChatMode()) return;
      installBackHook();
      scheduleScan();
      [60, 160, 300].forEach(ms => setTimeout(scheduleScan, ms));
    }, true);

    scheduleScan();
    console.log("[WAk Composer Fix v6 (Emoji Handoff + Instant Send + Keyboard)] Aktywny!");
  }

  start();
})();
