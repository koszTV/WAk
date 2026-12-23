(() => {
  if (window.__wakMenuFixV4) return;
  window.__wakMenuFixV4 = true;
  window.__wakMenuFixV3 = true;
  window.__wakMenuFixV2 = true;
  window.__wakMenuFixV1 = true;

  const STYLE_ID = "wak-menu-fix-v4-style";
  [
    "wak-menu-fix-v1-style",
    "wak-menu-fix-v2-style",
    "wak-menu-fix-v3-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-mf-menu", "data-wak-mf-portal", "data-wak-mf-card",
    "data-wak-mf-inner", "data-wak-mf-anc", "data-wak-mf-backdrop",
    "data-wak-mf-fallbackbg"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => {
      el.removeAttribute(attr);
      el.style.removeProperty("--wak-mf-left");
      el.style.removeProperty("--wak-mf-top");
      delete el.dataset.wakMfPlaced;
    });
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Przodkowie portalu menu (wyłącznie poza .wak-workspace): złam containing block, overflow:hidden i niski z-index */
    html.wak-v62.wak-mf-on [data-wak-mf-anc="1"] {
      transform: none !important;
      translate: none !important;
      scale: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      contain: none !important;
      clip-path: none !important;
      will-change: auto !important;
      overflow: visible !important;
      opacity: 1 !important;
      visibility: visible !important;
      z-index: 9750 !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-backdrop="1"] {
      z-index: 9750 !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    /* Właściwa karta rozwijanego menu — ZAWSZE nad #main/#side, nigdy nie zwija się do 0x0! */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] {
      position: fixed !important;
      left: var(--wak-mf-left, 8px) !important;
      top: var(--wak-mf-top, 56px) !important;
      right: auto !important;
      bottom: auto !important;
      width: fit-content !important;
      min-width: 185px !important;
      max-width: calc(100vw - 16px) !important;
      height: auto !important;
      min-height: 44px !important;
      max-height: calc(100dvh - 72px) !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
      z-index: 9760 !important;
    }

    /* Zapasowe tło tylko gdyby karta menu miała przezroczyste tło (np. styl siedział poziom wyżej) */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"][data-wak-mf-fallbackbg="1"] {
      background-color: #233138 !important;
      border-radius: 10px !important;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55) !important;
      padding: 6px 0 !important;
    }

    /* Wewnętrzne wrappery między kartą a <ul> — ZAWSZE w normalnym przepływie, nigdy position:absolute ani scale(0)! */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] [data-wak-mf-inner="1"] {
      position: relative !important;
      left: auto !important;
      top: auto !important;
      right: auto !important;
      bottom: auto !important;
      width: auto !important;
      min-width: 175px !important;
      max-width: calc(100vw - 16px) !important;
      height: auto !important;
      max-height: none !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      overflow: visible !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] ul {
      position: relative !important;
      display: block !important;
      width: auto !important;
      max-width: calc(100vw - 16px) !important;
      height: auto !important;
      margin: 0 !important;
      opacity: 1 !important;
      visibility: visible !important;
      transform: none !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] li {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mf-on");

  // Słowa i ikony, przez które media-emoji-fix.js / video-send-fix.js mylą pozycje menu (np. "Wyślij link do rozmowy") z edytorem mediów
  const TRIGGER_LABEL_RE = /(wyślij|send|przytnij|crop|cofnij|undo|ponów|redo|obróć|rotate)/gi;
  const TRIGGER_ICON_RE = /(send|crop|undo|redo|rotate|pencil|draw|magic|hd)/i;

  const FOREIGN_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color",
    "opacity", "visibility", "pointer-events", "display"
  ];

  const CB_PROPS = [
    "transform", "translate", "scale", "filter", "backdrop-filter",
    "-webkit-backdrop-filter", "contain", "clip-path", "will-change",
    "overflow", "z-index"
  ];

  let sanitizedCount = 0;
  let rescuedCount = 0;
  let lastRescuedReason = "none";
  let lastTriggerRect = null;
  let lastTriggerAt = 0;
  let lastTriggerLabel = "";
  let activeCards = new Set();
  let repositionRaf = 0;
  let tapCheckTimer = 0;

  // Blokuj syntetyczne eventy `resize` z innych skryptów podczas otwartego menu (WA Web zamyka menu na resize!)
  if (!window.__wakMfDispatchPatched) {
    window.__wakMfDispatchPatched = true;
    const origDispatch = window.dispatchEvent.bind(window);
    window.dispatchEvent = function (ev) {
      if (ev && ev.type === "resize" && ev.isTrusted === false) {
        const hasOpen = Array.from(activeCards).some(c => c && c.isConnected && countStrictMenuItems(c) > 0);
        if (hasOpen || Date.now() - lastTriggerAt < 550) {
          return true;
        }
      }
      return origDispatch(ev);
    };
  }

  function getVh() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 750;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    return Math.max(240, Math.min(ih, vvh));
  }

  function breakTriggerWord(str) {
    if (!str) return str;
    return str.replace(TRIGGER_LABEL_RE, m => m.charAt(0) + "\u200B" + m.slice(1));
  }

  function isRealMediaEditor(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector("video, canvas, [contenteditable='true'], [role='textbox']")) return true;
    const imgs = el.querySelectorAll("img");
    for (const im of imgs) {
      if (im.closest('button, [role="button"]')) continue;
      const r = im.getBoundingClientRect();
      if (r.width >= 96 && r.height >= 96) return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    return (
      txt.includes("dodaj opis") ||
      txt.includes("dodaj podpis") ||
      txt.includes("add a caption") ||
      txt.includes("brak dostępnego podglądu") ||
      txt.includes("no preview available")
    );
  }

  function isEmojiPanel(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector && el.querySelector("input, textarea")) {
      const inputs = el.querySelectorAll("input, textarea");
      for (const inp of inputs) {
        const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
        if (ph.includes("emotik") || ph.includes("emoji") || ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy")) {
          return true;
        }
      }
    }
    return false;
  }

  function isForbiddenZone(el) {
    if (!el || !el.closest) return true;
    if (el === document.body || el === document.documentElement || el.id === "app") return true;
    if (
      el.closest(".wak-workspace") ||
      el.closest("#side") ||
      el.closest("#pane-side") ||
      el.closest("#main") ||
      el.closest('[data-wak-attach-menu="1"]') ||
      el.closest('[data-animate-modal-popup="true"]') ||
      el.closest('[role="dialog"]') ||
      el.closest('[data-testid*="media-viewer"]') ||
      el.closest("#wak-con-panel") ||
      el.closest("#wak-con-btn") ||
      el.closest("#wak-bottom-nav") ||
      el.closest("#wak-fabs-wrap") ||
      el.closest("#wak-calls-fab")
    ) {
      return true;
    }
    if (el.classList.contains("wak-workspace") || el.classList.contains("wak-pane-hide")) return true;
    return false;
  }

  function isAppPortalSpan(el) {
    return !!(
      el &&
      el.tagName === "SPAN" &&
      el.parentElement &&
      el.parentElement.parentElement &&
      el.parentElement.parentElement.id === "app"
    );
  }

  function isPersistentPortalHost(el) {
    // Bezpośrednie dziecko `#app > div > span` często jest stałym pustym hostem 0x0, który nie znika po zamknięciu menu!
    return !!(el && el.parentElement && isAppPortalSpan(el.parentElement));
  }

  function isInsideAppPortalSpan(el) {
    if (!el || !el.parentElement) return false;
    let cur = el.parentElement;
    for (let i = 0; i < 14 && cur && cur !== document.body; i++, cur = cur.parentElement) {
      if (isAppPortalSpan(cur)) return true;
    }
    return false;
  }

  function hasVisibleBgOrShadow(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor || "";
    const hasBg = !!(bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)");
    const hasShadow = !!(cs.boxShadow && cs.boxShadow !== "none");
    return hasBg || hasShadow;
  }

  function hasLargeIllustrationOrHeading(el) {
    if (!el || !el.querySelector) return false;
    if (el.querySelector("h1, h2, h3, video, canvas, input, textarea, [contenteditable='true']")) return true;
    const svgs = el.querySelectorAll("svg");
    for (const s of svgs) {
      const r = s.getBoundingClientRect();
      if (r.width > 64 || r.height > 64) return true;
    }
    const imgs = el.querySelectorAll("img");
    for (const im of imgs) {
      const r = im.getBoundingClientRect();
      if (r.width > 64 || r.height > 64) return true;
    }
    return false;
  }

  function countStrictMenuItems(el) {
    if (!el || !el.querySelectorAll) return 0;
    const lis = el.querySelectorAll("li").length;
    if (lis > 0) return lis;
    return el.querySelectorAll('[role="menuitem"], [data-animate-dropdown-item="true"]').length;
  }

  function looksLikeRealDropdownMenu(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (isForbiddenZone(el)) return false;
    if (el.querySelector(".wak-workspace, #side, #main, #pane-side, header, footer, .message-in, .message-out")) return false;
    if (isRealMediaEditor(el) || isEmojiPanel(el)) return false;

    const txt = (el.textContent || "").toLowerCase();
    if (
      txt.includes("pobierz whatsapp") ||
      txt.includes("download whatsapp") ||
      txt.includes("pobierz aplikację") ||
      txt.includes("pełne szyfrowanie") ||
      txt.includes("end-to-end encrypted")
    ) {
      return false;
    }
    if (txt.includes("zdjęcia i filmy") && txt.includes("dokument") && txt.includes("ankieta")) return false;
    if (txt.includes("photos & videos") && txt.includes("document") && txt.includes("poll")) return false;

    if (hasLargeIllustrationOrHeading(el)) return false;

    const strictItems = countStrictMenuItems(el);
    if (strictItems >= 2 && strictItems <= 25) return true;

    if (isInsideAppPortalSpan(el) && !isPersistentPortalHost(el)) {
      const r = el.getBoundingClientRect();
      if (r.width >= 100 && r.width <= 340 && r.height >= 64 && r.height <= 680) {
        const btns = Array.from(el.querySelectorAll('button, [role="button"]')).filter(b => {
          const br = b.getBoundingClientRect();
          const t = (b.textContent || "").trim();
          return br.height >= 24 && br.height <= 64 && br.width >= 80 && t.length >= 2 && t.length <= 55;
        });
        if (btns.length >= 2 && btns.length <= 22) {
          const ys = btns.map(b => Math.round(b.getBoundingClientRect().top));
          if (Math.max(...ys) - Math.min(...ys) >= 28) return true;
        }
      }
    }

    return false;
  }

  // Znajdź WŁAŚCIWĄ KARTĘ menu (`cardEl` z tłem/cieniem i pozycjami `<li>`),
  // NIGDY nie wspinając się do pustego stałego hosta `0x0` pod `#app > div > span`!
  function resolveMenuCard(node) {
    if (!node || node.nodeType !== 1 || !node.isConnected) return null;
    if (isForbiddenZone(node)) return null;

    let menuCore = null;
    const ul = node.tagName === "UL" ? node : (node.closest ? node.closest("ul") : null);
    if (ul && looksLikeRealDropdownMenu(ul)) {
      menuCore = ul;
    }

    if (!menuCore && node.closest) {
      const roleEl = node.closest('[role="menu"], [role="application"], .wak-menu-fit');
      if (roleEl && looksLikeRealDropdownMenu(roleEl)) {
        menuCore = roleEl;
      }
    }

    if (!menuCore && looksLikeRealDropdownMenu(node)) {
      menuCore = node;
    }

    if (!menuCore) return null;

    const vw = window.innerWidth || 384;
    const vh = getVh();

    // Zaczynamy od `menuCore` (najczęściej <ul>) i szukamy najbliższego wrappera-karty z tłem/cieniem lub role="application".
    // Zatrzymujemy się PRZED stałym hostem `0x0`, PRZED pełnoekranowym backdropem i PRZED `<span>`.
    let cardEl = menuCore;
    let cur = menuCore.parentElement;

    for (let depth = 0; depth < 5 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur) || isAppPortalSpan(cur)) break;
      if (cur.querySelector(".wak-workspace, #side, #main, #pane-side")) break;

      const r = cur.getBoundingClientRect();
      const isFullScreenBackdrop = r.width >= vw - 8 && r.height >= vh - 8;
      if (isFullScreenBackdrop) {
        if (cur.getAttribute("data-wak-mf-backdrop") !== "1") {
          cur.setAttribute("data-wak-mf-backdrop", "1");
        }
        break;
      }

      // Nie wspinaj się na stałego hosta bezpośrednio pod <span>, jeśli już mamy dobrą kartę z tłem albo `cur` ma 0x0!
      if (isPersistentPortalHost(cur)) {
        const curHasCardLook = hasVisibleBgOrShadow(cur) && r.width >= 80 && r.height >= 40;
        if (!curHasCardLook) break;
      }

      const role = (cur.getAttribute("role") || "").toLowerCase();
      const isCardRole = role === "application" || role === "menu";
      const hasCardLook = hasVisibleBgOrShadow(cur);

      if (hasCardLook || isCardRole) {
        cardEl = cur;
        // Jak trafiliśmy na kartę z tłem/cieniem, nie wspinaj się już wyżej na puste wrappery pozycjonujące!
        if (hasCardLook) break;
      } else if (cur.childElementCount === 1 && !hasVisibleBgOrShadow(cardEl)) {
        // Zanim znajdziemy tło karty, możemy przejść przez pojedynczy pośredni wrapper, ale tylko jeśli ma niezerowe tło lub sensowny rozmiar
        if (r.width >= 60 && r.height >= 40) {
          cardEl = cur;
        }
      } else {
        break;
      }
    }

    return { menuCore, cardEl };
  }

  function sanitizeNodeAttributes(el) {
    if (!el || el.nodeType !== 1) return false;
    let changed = false;

    const aria = el.getAttribute("aria-label");
    if (aria && TRIGGER_LABEL_RE.test(aria)) {
      TRIGGER_LABEL_RE.lastIndex = 0;
      const safe = breakTriggerWord(aria);
      if (safe !== aria) {
        el.setAttribute("aria-label", safe);
        changed = true;
      }
    }
    TRIGGER_LABEL_RE.lastIndex = 0;

    const title = el.getAttribute("title");
    if (title && TRIGGER_LABEL_RE.test(title)) {
      TRIGGER_LABEL_RE.lastIndex = 0;
      const safe = breakTriggerWord(title);
      if (safe !== title) {
        el.setAttribute("title", safe);
        changed = true;
      }
    }
    TRIGGER_LABEL_RE.lastIndex = 0;

    if (el.tagName && el.tagName.toLowerCase() === "title" && el.closest && el.closest("svg")) {
      const txt = el.textContent || "";
      if (TRIGGER_LABEL_RE.test(txt)) {
        TRIGGER_LABEL_RE.lastIndex = 0;
        const safe = breakTriggerWord(txt);
        if (safe !== txt) {
          el.textContent = safe;
          changed = true;
        }
      }
      TRIGGER_LABEL_RE.lastIndex = 0;
    }

    const icon = el.getAttribute("data-icon");
    if (icon && TRIGGER_ICON_RE.test(icon)) {
      el.setAttribute("data-wak-mf-icon", icon);
      el.setAttribute("data-icon", "wak-menu-safe");
      changed = true;
    }

    if (changed) sanitizedCount++;
    return changed;
  }

  function cleanForeignMarksOnNode(el) {
    if (!el || el.nodeType !== 1 || isForbiddenZone(el)) return null;
    if (isRealMediaEditor(el) || isEmojiPanel(el)) return null;

    let reason = null;
    if (el.hasAttribute("data-wak-vsf-editor")) reason = "vsf-editor";
    else if (el.hasAttribute("data-wak-mef-editor")) reason = "mef-editor";
    else if (el.hasAttribute("data-wak-media-editor")) reason = "media-editor";
    else if (el.hasAttribute("data-wak-emoji-panel")) reason = "emoji-panel";
    else if (el.hasAttribute("data-wak-emoji-closing")) reason = "emoji-closing";
    else if (el.classList.contains("wak-emoji-panel")) reason = "class-emoji-panel";

    if (reason) {
      el.classList.remove("wak-emoji-panel", "wak-menu-fit");
      el.removeAttribute("data-wak-vsf-editor");
      el.removeAttribute("data-wak-mef-editor");
      el.removeAttribute("data-wak-media-editor");
      el.removeAttribute("data-wak-emoji-panel");
      el.removeAttribute("data-wak-emoji-closing");
      el.removeAttribute("data-wak-emoji-body");
      el.removeAttribute("data-wak-emoji-shell");
      ["--wak-vsf-left", "--wak-vsf-top", "--wak-vsf-stage-h", "--wak-vsf-media-h", "--wak-mef-media-maxh"].forEach(v =>
        el.style.removeProperty(v)
      );
      if (
        el.style.zIndex === "9800" ||
        el.style.zIndex === "9900" ||
        el.style.opacity === "0" ||
        el.style.visibility === "hidden" ||
        el.style.display === "none" ||
        el.style.pointerEvents === "none" ||
        el.style.height === "0px" ||
        el.style.top === "auto"
      ) {
        FOREIGN_PROPS.forEach(p => el.style.removeProperty(p));
      }
    }

    if (el.hasAttribute("data-wak-vsf-anc")) el.removeAttribute("data-wak-vsf-anc");
    if (el.hasAttribute("data-wak-mef-anc")) el.removeAttribute("data-wak-mef-anc");
    if (el.getAttribute("data-wak-mef-notemoji") !== "1") el.setAttribute("data-wak-mef-notemoji", "1");
    return reason;
  }

  function rescueFromForeignScripts(cardEl) {
    if (!cardEl || !cardEl.isConnected || isForbiddenZone(cardEl)) return;
    let rescuedReason = null;

    let cur = cardEl;
    for (let depth = 0; depth < 7 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur)) break;
      const r = cleanForeignMarksOnNode(cur);
      if (r && !rescuedReason) rescuedReason = r;
    }

    cardEl.querySelectorAll(
      '[data-wak-emoji-closing="1"], [data-wak-emoji-panel="1"], [data-wak-vsf-editor="1"], [data-wak-mef-editor="1"], [data-wak-media-editor="1"], .wak-emoji-panel'
    ).forEach(el => {
      const r = cleanForeignMarksOnNode(el);
      if (r && !rescuedReason) rescuedReason = r;
    });

    if (rescuedReason) {
      rescuedCount++;
      lastRescuedReason = rescuedReason;
      const hasRealEditor = Array.from(
        document.querySelectorAll('[data-wak-vsf-editor="1"], [data-wak-mef-editor="1"]')
      ).some(isRealMediaEditor);
      if (!hasRealEditor) {
        document.documentElement.classList.remove("wak-vsf-open", "wak-mef-editor-open");
      }
    }
  }

  function markInnerChain(cardEl, menuCore) {
    let cur = menuCore;
    while (cur && cur !== cardEl && cardEl.contains(cur)) {
      if (cur.getAttribute("data-wak-mf-inner") !== "1") cur.setAttribute("data-wak-mf-inner", "1");
      if (cur.getAttribute("data-wak-mef-notemoji") !== "1") cur.setAttribute("data-wak-mef-notemoji", "1");
      cur = cur.parentElement;
    }
    // Jeśli w środku `cardEl` są jakieś bezpośrednie `position: absolute` divy owijające menu, też sprowadź je do normalnego przepływu
    const kids = cardEl.children;
    for (const ch of kids) {
      if (ch.nodeType !== 1) continue;
      if (ch.contains(menuCore) || ch === menuCore) {
        if (ch.getAttribute("data-wak-mf-inner") !== "1") ch.setAttribute("data-wak-mf-inner", "1");
      }
    }
  }

  function freeCardAncestors(cardEl) {
    let p = cardEl.parentElement;
    while (p && p !== document.documentElement && p !== document.body && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector(".wak-workspace, #side, #main")) break;
      if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
      const cs = getComputedStyle(p);
      const lowZ = cs.zIndex && cs.zIndex !== "auto" && Number(cs.zIndex) < 9750;
      const clips = cs.overflow === "hidden" || cs.overflowX === "hidden" || cs.overflowY === "hidden" || cs.overflow === "clip";
      const hasBlockingProp =
        lowZ ||
        clips ||
        (cs.transform && cs.transform !== "none") ||
        (cs.translate && cs.translate !== "none") ||
        (cs.contain && cs.contain !== "none") ||
        (cs.clipPath && cs.clipPath !== "none") ||
        (cs.filter && cs.filter !== "none") ||
        (cs.backdropFilter && cs.backdropFilter !== "none") ||
        Number(cs.opacity) < 0.9 ||
        cs.visibility === "hidden";

      if (hasBlockingProp) {
        if (p.getAttribute("data-wak-mf-anc") !== "1") p.setAttribute("data-wak-mf-anc", "1");
      }
      p = p.parentElement;
    }
  }

  function releaseCard(cardEl) {
    if (!cardEl) return;
    cardEl.removeAttribute("data-wak-mf-card");
    cardEl.removeAttribute("data-wak-mf-fallbackbg");
    cardEl.style.removeProperty("--wak-mf-left");
    cardEl.style.removeProperty("--wak-mf-top");
    delete cardEl.dataset.wakMfPlaced;
    if (cardEl.querySelectorAll) {
      cardEl.querySelectorAll('[data-wak-mf-inner="1"], [data-wak-mf-menu="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-inner");
        el.removeAttribute("data-wak-mf-menu");
      });
    }
    activeCards.delete(cardEl);
  }

  function cleanupClosedCards() {
    let anyOpen = false;
    Array.from(activeCards).forEach(card => {
      if (!card || !card.isConnected || countStrictMenuItems(card) === 0) {
        releaseCard(card);
      } else {
        anyOpen = true;
      }
    });
    if (!anyOpen) {
      document.querySelectorAll('[data-wak-mf-anc="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-anc");
        CB_PROPS.forEach(prop => el.style.removeProperty(prop));
      });
      document.querySelectorAll('[data-wak-mf-backdrop="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-backdrop");
      });
    }
  }

  function positionCardInViewport(cardEl) {
    if (!cardEl || !cardEl.isConnected) return;
    if (countStrictMenuItems(cardEl) === 0) {
      releaseCard(cardEl);
      return;
    }

    // Jeśli sama karta (ani jej pierwsze dziecko) nie ma tła, dodaj ciemne tło WA, żeby napisy nie wisiały gołe na czacie
    const hasBg = hasVisibleBgOrShadow(cardEl) || (cardEl.firstElementChild && hasVisibleBgOrShadow(cardEl.firstElementChild));
    if (!hasBg) {
      if (cardEl.getAttribute("data-wak-mf-fallbackbg") !== "1") cardEl.setAttribute("data-wak-mf-fallbackbg", "1");
    } else if (cardEl.hasAttribute("data-wak-mf-fallbackbg")) {
      cardEl.removeAttribute("data-wak-mf-fallbackbg");
    }

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();
    const margin = 8;
    const topMin = 52;
    const botPad = 12;

    const r = cardEl.getBoundingClientRect();
    const w = Math.min(vw - margin * 2, Math.max(Math.round(r.width || 0), Math.round(cardEl.offsetWidth || 0), 195));
    const h = Math.min(vh - topMin - botPad, Math.max(Math.round(r.height || 0), Math.round(cardEl.offsetHeight || 0), 120));

    const hasFreshTrigger = !!(lastTriggerRect && Date.now() - lastTriggerAt < 2500);
    let left;
    let top;

    if (hasFreshTrigger) {
      const tr = lastTriggerRect;
      const isTopRightHeader = tr.right > vw * 0.62 && tr.top < 115;
      const isTopLeftHeader = tr.left < vw * 0.35 && tr.top < 115;

      if (isTopRightHeader) {
        left = vw - w - 10;
        top = Math.max(topMin, Math.round(tr.bottom + 4));
      } else if (isTopLeftHeader) {
        left = 10;
        top = Math.max(topMin, Math.round(tr.bottom + 4));
      } else {
        left = tr.left > vw * 0.45 ? Math.round(tr.right - w) : Math.round(tr.left);
        top = Math.round(tr.bottom + 4);
        if (top + h > vh - botPad && tr.top - h - 4 >= topMin) {
          top = Math.round(tr.top - h - 4);
        }
      }
    } else if (cardEl.dataset.wakMfPlaced === "1") {
      const prevL = parseFloat(cardEl.style.getPropertyValue("--wak-mf-left"));
      const prevT = parseFloat(cardEl.style.getPropertyValue("--wak-mf-top"));
      left = Number.isFinite(prevL) ? prevL : vw - w - 10;
      top = Number.isFinite(prevT) ? prevT : 56;
    } else {
      left = vw - w - 10;
      top = 56;
    }

    left = Math.max(margin, Math.min(vw - w - margin, Math.round(left)));
    top = Math.max(topMin, Math.min(vh - h - botPad, Math.round(top)));

    cardEl.style.setProperty("--wak-mf-left", `${left}px`);
    cardEl.style.setProperty("--wak-mf-top", `${top}px`);
    cardEl.dataset.wakMfPlaced = "1";

    const rAfter = cardEl.getBoundingClientRect();
    if (rAfter.width > 20 && (Math.abs(rAfter.left - left) > 3 || Math.abs(rAfter.top - top) > 3)) {
      const fixL = Math.round(left - (rAfter.left - left));
      const fixT = Math.round(top - (rAfter.top - top));
      cardEl.style.setProperty("--wak-mf-left", `${fixL}px`);
      cardEl.style.setProperty("--wak-mf-top", `${fixT}px`);
    }
  }

  function processMenu(node) {
    const resolved = resolveMenuCard(node);
    if (!resolved) return false;

    const { menuCore, cardEl } = resolved;
    const isNew = !activeCards.has(cardEl);

    cardEl.setAttribute("data-wak-mf-card", "1");
    cardEl.setAttribute("data-wak-mef-notemoji", "1");
    menuCore.setAttribute("data-wak-mf-menu", "1");
    menuCore.setAttribute("data-wak-mef-notemoji", "1");

    markInnerChain(cardEl, menuCore);

    sanitizeNodeAttributes(cardEl);
    const targets = cardEl.querySelectorAll("[aria-label], [title], [data-icon], svg title");
    for (const el of targets) {
      sanitizeNodeAttributes(el);
    }

    rescueFromForeignScripts(cardEl);
    freeCardAncestors(cardEl);
    activeCards.add(cardEl);
    positionCardInViewport(cardEl);

    if (isNew) {
      [30, 110, 250].forEach(ms => {
        setTimeout(() => {
          if (cardEl.isConnected && countStrictMenuItems(cardEl) > 0) {
            rescueFromForeignScripts(cardEl);
            freeCardAncestors(cardEl);
            positionCardInViewport(cardEl);
          } else {
            cleanupClosedCards();
          }
        }, ms);
      });
    }
    return true;
  }

  function repositionAllActive() {
    cleanupClosedCards();
    activeCards.forEach(c => {
      if (c && c.isConnected && countStrictMenuItems(c) > 0) {
        rescueFromForeignScripts(c);
        freeCardAncestors(c);
        positionCardInViewport(c);
      }
    });
  }

  function scheduleReposition() {
    if (repositionRaf) return;
    repositionRaf = requestAnimationFrame(() => {
      repositionRaf = 0;
      repositionAllActive();
    });
  }

  function scanAllOpenMenusSync() {
    cleanupClosedCards();
    const candidates = document.querySelectorAll('ul, [role="menu"], [role="application"], .wak-menu-fit');
    let found = false;
    for (const el of candidates) {
      if (isForbiddenZone(el)) continue;
      if (processMenu(el)) found = true;
    }
    if (found) scheduleReposition();
  }

  function buildChainDebug(el) {
    const out = [];
    let c = el;
    for (let i = 0; i < 6 && c && c !== document.body; i++, c = c.parentElement) {
      const r = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      out.push(`${c.tagName}[d=${cs.display},pos=${cs.position},ov=${cs.overflow},op=${cs.opacity},${Math.round(r.width)}x${Math.round(r.height)}]`);
    }
    return out;
  }

  function recordTriggerFromEvent(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-wak-mf-card="1"]')) return;
    const btn = t.closest('button, [role="button"]');
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    if (r.width < 10 || r.height < 10 || r.width > 160 || r.height > 120) return;

    const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "") + " " + (btn.querySelector("[data-icon]")?.getAttribute("data-icon") || "")).trim();
    lastTriggerRect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    lastTriggerAt = Date.now();
    lastTriggerLabel = lbl;

    const low = lbl.toLowerCase();
    if (low.includes("menu") || low.includes("more") || low.includes("więcej") || low.includes("down-context") || low.includes("chevron")) {
      if (tapCheckTimer) clearTimeout(tapCheckTimer);
      tapCheckTimer = setTimeout(() => {
        tapCheckTimer = 0;
        scanAllOpenMenusSync();
        const open = Array.from(activeCards).filter(c => c && c.isConnected && countStrictMenuItems(c) > 0);
        if (open.length > 0) {
          const card = open[0];
          const pr = card.getBoundingClientRect();
          const ul = card.tagName === "UL" ? card : card.querySelector("ul");
          const ur = ul ? ul.getBoundingClientRect() : null;
          const payload = {
            btn: lbl || "?",
            card: `${card.tagName} (${Math.round(pr.left)},${Math.round(pr.top)} ${Math.round(pr.width)}x${Math.round(pr.height)})`,
            ul: ur ? `${Math.round(ur.width)}x${Math.round(ur.height)}` : "none",
            items: countStrictMenuItems(card),
            sanitized: sanitizedCount,
            rescued: `${rescuedCount} (${lastRescuedReason})`
          };
          if (pr.width < 40 || pr.height < 40) {
            payload.chain = buildChainDebug(ul || card);
          }
          console.log("[WAk Menu Fix v4] OK:", payload);
        }
      }, 240);
    }
  }

  window.addEventListener("touchstart", recordTriggerFromEvent, { capture: true, passive: true });
  window.addEventListener("click", recordTriggerFromEvent, { capture: true, passive: true });

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mfV4Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      cleanupClosedCards();
      const hasOpen = Array.from(activeCards).some(c => c && c.isConnected && countStrictMenuItems(c) > 0);
      if (hasOpen) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(cleanupClosedCards, 120);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__mfV4Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  const observer = new MutationObserver(mutations => {
    let touched = false;

    for (const m of mutations) {
      if (m.type === "attributes") {
        const t = m.target;
        if (!t || t.nodeType !== 1 || isForbiddenZone(t)) continue;
        if (t.hasAttribute("data-wak-mf-card") || t.closest('[data-wak-mf-card="1"]')) {
          sanitizeNodeAttributes(t);
          const card = t.hasAttribute("data-wak-mf-card") ? t : t.closest('[data-wak-mf-card="1"]');
          if (card) rescueFromForeignScripts(card);
          touched = true;
        } else if (processMenu(t)) {
          touched = true;
        }
      } else if (m.type === "childList") {
        if (m.removedNodes && m.removedNodes.length > 0) {
          cleanupClosedCards();
        }
        if (m.addedNodes && m.addedNodes.length > 0) {
          for (const n of m.addedNodes) {
            if (!n || n.nodeType !== 1 || isForbiddenZone(n)) continue;

            if (processMenu(n)) {
              touched = true;
              continue;
            }
            if (n.querySelectorAll) {
              const subs = n.querySelectorAll('ul, [role="menu"], [role="application"], .wak-menu-fit');
              for (const sm of subs) {
                if (processMenu(sm)) touched = true;
              }
            }
          }
        }
      }
    }

    if (touched) scheduleReposition();
  });

  window.__wakMenuDiag = () => {
    cleanupClosedCards();
    const cards = Array.from(activeCards).map(c => {
      const r = c.getBoundingClientRect();
      return `${c.tagName}(${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} items=${countStrictMenuItems(c)})`;
    });
    const info = {
      ver: "MF-v4",
      sanitizedCount,
      rescued: `${rescuedCount} (${lastRescuedReason})`,
      lastTrigger: lastTriggerLabel || "none",
      activeCards: cards,
      chain: activeCards.size > 0 ? buildChainDebug(Array.from(activeCards)[0]) : []
    };
    console.log("[WAk Menu Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    hookBack();
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-label", "title", "data-icon", "class", "style", "data-wak-vsf-editor", "data-wak-mef-editor", "data-wak-emoji-panel", "data-wak-emoji-closing"]
    });
    scanAllOpenMenusSync();
    console.log("[WAk Menu Fix v4] Aktywny!");
  }

  start();
})();
