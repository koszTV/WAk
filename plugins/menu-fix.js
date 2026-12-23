(() => {
  if (window.__wakMenuFixV5) return;
  window.__wakMenuFixV5 = true;
  window.__wakMenuFixV4 = true;
  window.__wakMenuFixV3 = true;
  window.__wakMenuFixV2 = true;
  window.__wakMenuFixV1 = true;

  const STYLE_ID = "wak-menu-fix-v5-style";
  [
    "wak-menu-fix-v1-style",
    "wak-menu-fix-v2-style",
    "wak-menu-fix-v3-style",
    "wak-menu-fix-v4-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-mf-menu", "data-wak-mf-portal", "data-wak-mf-card",
    "data-wak-mf-inner", "data-wak-mf-list", "data-wak-mf-item",
    "data-wak-mf-anc", "data-wak-mf-backdrop", "data-wak-mf-fallbackbg"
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
    /* Przodkowie karty menu (poza .wak-workspace): złam containing block, overflow:hidden, isolation i niski z-index */
    html.wak-v62.wak-mf-on [data-wak-mf-anc="1"] {
      transform: none !important;
      translate: none !important;
      scale: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      contain: none !important;
      clip-path: none !important;
      isolation: auto !important;
      will-change: auto !important;
      overflow: visible !important;
      opacity: 1 !important;
      visibility: visible !important;
      z-index: 9840 !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-backdrop="1"] {
      z-index: 9840 !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }

    /* Właściwa karta rozwijanego menu — ZAWSZE nad #main/#side, dopasowana do realnej szerokości i wysokości pozycji */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] {
      position: fixed !important;
      left: var(--wak-mf-left, 8px) !important;
      top: var(--wak-mf-top, 56px) !important;
      right: auto !important;
      bottom: auto !important;
      width: max-content !important;
      min-width: 195px !important;
      max-width: calc(100vw - 16px) !important;
      height: auto !important;
      max-height: calc(100dvh - 72px) !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      clip-path: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
      z-index: 9850 !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-card="1"][data-wak-mf-fallbackbg="1"] {
      background-color: #233138 !important;
      border-radius: 10px !important;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55) !important;
      padding: 6px 0 !important;
    }

    /* Każdy pośredni wrapper między kartą a listą pozycji — w normalnym przepływie (ZERO position:absolute, ZERO translate3d, ZERO clip!) */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] [data-wak-mf-inner="1"] {
      position: relative !important;
      inset: auto !important;
      left: auto !important;
      top: auto !important;
      right: auto !important;
      bottom: auto !important;
      width: auto !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: none !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      clip-path: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      overflow: visible !important;
      box-sizing: border-box !important;
    }

    /* Kontener bezpośrednio trzymający pozycje menu (LCA wszystkich pozycji) */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] [data-wak-mf-list="1"] {
      position: relative !important;
      inset: auto !important;
      left: auto !important;
      top: auto !important;
      right: auto !important;
      bottom: auto !important;
      display: flex !important;
      flex-direction: column !important;
      width: auto !important;
      max-width: 100% !important;
      height: auto !important;
      max-height: none !important;
      margin: 0 !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      clip-path: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      overflow: visible !important;
      box-sizing: border-box !important;
    }

    /* Gdy sama karta JEST jednocześnie listą pozycji (nie nadpisuj position:fixed!) */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"][data-wak-mf-list="1"] {
      display: flex !important;
      flex-direction: column !important;
    }

    /* Pojedyncze pozycje menu — zawsze widoczne, w normalnym przepływie i klikalne */
    html.wak-v62.wak-mf-on [data-wak-mf-card="1"] [data-wak-mf-item="1"] {
      position: relative !important;
      left: auto !important;
      top: auto !important;
      right: auto !important;
      bottom: auto !important;
      max-width: 100% !important;
      opacity: 1 !important;
      visibility: visible !important;
      transform: none !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mf-on");

  const TRIGGER_LABEL_RE = /(wyślij|send|przytnij|crop|cofnij|undo|ponów|redo|obróć|rotate)/gi;
  const TRIGGER_ICON_RE = /(send|crop|undo|redo|rotate|pencil|draw|magic|hd)/i;

  const FOREIGN_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "translate", "scale", "clip-path",
    "z-index", "background-color", "opacity", "visibility", "pointer-events", "display"
  ];

  const CB_PROPS = [
    "transform", "translate", "scale", "filter", "backdrop-filter",
    "-webkit-backdrop-filter", "contain", "clip-path", "isolation",
    "will-change", "overflow", "z-index"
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

  // Zablokuj fałszywe (syntetyczne) eventy `resize` z innych skryptów podczas otwartego menu
  if (!window.__wakMfDispatchPatched) {
    window.__wakMfDispatchPatched = true;
    const origDispatch = window.dispatchEvent.bind(window);
    window.dispatchEvent = function (ev) {
      if (ev && ev.type === "resize" && ev.isTrusted === false) {
        const hasOpen = Array.from(activeCards).some(c => c && c.isConnected && getMenuItems(c).length >= 2);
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
    return !!(el && el.parentElement && isAppPortalSpan(el.parentElement));
  }

  function hasVisibleBg(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    const bg = cs.backgroundColor || "";
    return !!(bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)");
  }

  function hasVisibleBgOrShadow(el) {
    if (!el || !el.isConnected) return false;
    if (hasVisibleBg(el)) return true;
    const cs = getComputedStyle(el);
    return !!(cs.boxShadow && cs.boxShadow !== "none");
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

  // Zbierz unikalne pozycje menu (NIE mieszaj data-animate-dropdown-item z zagnieżdżonym role="menuitem"!)
  function getMenuItems(root) {
    if (!root || !root.querySelectorAll) return [];
    const lis = Array.from(root.querySelectorAll("li"));
    if (lis.length >= 2) return lis;
    const dd = Array.from(root.querySelectorAll('[data-animate-dropdown-item="true"]'));
    if (dd.length >= 2) return dd;
    const mi = Array.from(root.querySelectorAll('[role="menuitem"]'));
    if (mi.length >= 2) return mi;
    return [];
  }

  function findLCA(els) {
    if (!els || els.length === 0) return null;
    let cur = els[0];
    while (cur && cur !== document.body && cur.id !== "app") {
      if (els.every(e => cur.contains(e))) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function isDisallowedMenuText(el) {
    const txt = (el.textContent || "").toLowerCase();
    if (
      txt.includes("pobierz whatsapp") ||
      txt.includes("download whatsapp") ||
      txt.includes("pobierz aplikację") ||
      txt.includes("pełne szyfrowanie") ||
      txt.includes("end-to-end encrypted")
    ) {
      return true;
    }
    if (txt.includes("zdjęcia i filmy") && txt.includes("dokument") && txt.includes("ankieta")) return true;
    if (txt.includes("photos & videos") && txt.includes("document") && txt.includes("poll")) return true;
    return false;
  }

  // KLUCZOWA NAPRAWA v5:
  // Zaczynamy od FAKTYCZNYCH pozycji menu (<li> / [data-animate-dropdown-item="true"] / [role="menuitem"]),
  // wyznaczamy ich najciaśniejszego wspólnego przodka `listEl`, a dopiero stamtąd szukamy najbliższej wizualnej karty `cardEl`!
  // Dzięki temu NIGDY nie łapiemy zewnętrznego wrappera Floating-UI / [role="application"] z position:absolute w środku!
  function resolveMenuFromNode(node) {
    if (!node || node.nodeType !== 1 || !node.isConnected) return null;
    if (isForbiddenZone(node)) return null;

    // Znajdź rozsądny podkontener zawierający wszystkie pozycje tego dropdownu
    let scope = null;
    const item = node.matches && node.matches('li, [data-animate-dropdown-item="true"], [role="menuitem"]')
      ? node
      : (node.closest ? node.closest('li, [data-animate-dropdown-item="true"], [role="menuitem"]') : null);

    if (item) {
      let p = item.parentElement;
      for (let d = 0; d < 6 && p && p !== document.body && p.id !== "app"; d++, p = p.parentElement) {
        if (isForbiddenZone(p) || isAppPortalSpan(p)) break;
        if (p.querySelector(".wak-workspace, #side, #main, #pane-side")) break;
        if (getMenuItems(p).length >= 2) {
          scope = p;
          break;
        }
      }
    } else if (!node.querySelector(".wak-workspace, #side, #main, #pane-side") && getMenuItems(node).length >= 2) {
      scope = node;
    }

    if (!scope || isForbiddenZone(scope)) return null;
    if (isRealMediaEditor(scope) || isEmojiPanel(scope)) return null;
    if (isDisallowedMenuText(scope) || hasLargeIllustrationOrHeading(scope)) return null;

    const items = getMenuItems(scope);
    if (items.length < 2 || items.length > 25) return null;

    const listEl = findLCA(items);
    if (!listEl || isForbiddenZone(listEl) || listEl === document.body || listEl.id === "app") return null;

    // Wspnij się max 4 poziomy od `listEl` TYLKO do najbliższej karty z realnym tłem / cieniem (nie wyżej!)
    const vw = window.innerWidth || 384;
    const vh = getVh();
    let cardEl = listEl;
    let cur = listEl;

    for (let depth = 0; depth <= 4 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur) || isAppPortalSpan(cur)) break;
      if (cur.querySelector(".wak-workspace, #side, #main, #pane-side")) break;

      const r = cur.getBoundingClientRect();
      if (r.width >= vw - 8 && r.height >= vh - 8) {
        if (cur.getAttribute("data-wak-mf-backdrop") !== "1") {
          cur.setAttribute("data-wak-mf-backdrop", "1");
        }
        break;
      }

      if (depth > 0 && isPersistentPortalHost(cur) && !hasVisibleBg(cur)) {
        break;
      }

      if (hasVisibleBgOrShadow(cur)) {
        cardEl = cur;
        break;
      }
    }

    return { cardEl, listEl, items };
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
    else if (el.hasAttribute("data-wak-emoji-body")) reason = "emoji-body";
    else if (el.hasAttribute("data-wak-emoji-shell")) reason = "emoji-shell";
    else if (el.classList.contains("wak-emoji-panel")) reason = "class-emoji-panel";
    else if (el.classList.contains("wak-menu-fit")) reason = "wak-menu-fit";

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
      FOREIGN_PROPS.forEach(p => {
        if (el.style.getPropertyValue(p)) el.style.removeProperty(p);
      });
    }

    if (el.hasAttribute("data-wak-vsf-anc")) el.removeAttribute("data-wak-vsf-anc");
    if (el.hasAttribute("data-wak-mef-anc")) el.removeAttribute("data-wak-mef-anc");
    if (el.getAttribute("data-wak-mef-notemoji") !== "1") el.setAttribute("data-wak-mef-notemoji", "1");
    return reason;
  }

  function rescueFromForeignScripts(cardEl) {
    if (!cardEl || !cardEl.isConnected || isForbiddenZone(cardEl)) return;
    let rescuedReason = null;

    // 1. Karta i przodkowie do #app
    let cur = cardEl;
    for (let depth = 0; depth < 8 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur)) break;
      const r = cleanForeignMarksOnNode(cur);
      if (r && !rescuedReason) rescuedReason = r;
    }

    // 2. Wszyscy potomkowie wewnątrz karty (zabezpiecz przed v6.8 oznaczając notemoji i zdejmując obce style!)
    const allDesc = cardEl.querySelectorAll("*");
    for (const el of allDesc) {
      const r = cleanForeignMarksOnNode(el);
      if (r && !rescuedReason) rescuedReason = r;
    }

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

  function markInternalHierarchy(cardEl, listEl, items) {
    // Oznacz listę pozycji
    if (listEl.getAttribute("data-wak-mf-list") !== "1") listEl.setAttribute("data-wak-mf-list", "1");

    // Oznacz KAŻDY pośredni kontener między `listEl` a `cardEl` (żeby żaden pośredni `position:absolute` ani `scale(0)` nie ciął listy!)
    let cur = listEl.parentElement;
    while (cur && cur !== cardEl && cardEl.contains(cur)) {
      if (cur.getAttribute("data-wak-mf-inner") !== "1") cur.setAttribute("data-wak-mf-inner", "1");
      cur = cur.parentElement;
    }

    // Oznacz same pozycje menu i ewentualne bezpośrednie wrappery między `items` a `listEl`
    for (const it of items) {
      if (it.getAttribute("data-wak-mf-item") !== "1") it.setAttribute("data-wak-mf-item", "1");
      let p = it.parentElement;
      while (p && p !== listEl && listEl.contains(p)) {
        if (p.getAttribute("data-wak-mf-inner") !== "1") p.setAttribute("data-wak-mf-inner", "1");
        p = p.parentElement;
      }
    }
  }

  function freeCardAncestors(cardEl) {
    let p = cardEl.parentElement;
    while (p && p !== document.documentElement && p !== document.body && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector(".wak-workspace, #side, #main")) break;
      if (p.getAttribute("data-wak-mef-notemoji") !== "1") p.setAttribute("data-wak-mef-notemoji", "1");
      if (p.getAttribute("data-wak-mf-anc") !== "1") p.setAttribute("data-wak-mf-anc", "1");
      p = p.parentElement;
    }
  }

  function releaseCard(cardEl) {
    if (!cardEl) return;
    cardEl.removeAttribute("data-wak-mf-card");
    cardEl.removeAttribute("data-wak-mf-list");
    cardEl.removeAttribute("data-wak-mf-fallbackbg");
    cardEl.style.removeProperty("--wak-mf-left");
    cardEl.style.removeProperty("--wak-mf-top");
    delete cardEl.dataset.wakMfPlaced;
    if (cardEl.querySelectorAll) {
      cardEl.querySelectorAll('[data-wak-mf-inner="1"], [data-wak-mf-list="1"], [data-wak-mf-item="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-inner");
        el.removeAttribute("data-wak-mf-list");
        el.removeAttribute("data-wak-mf-item");
      });
    }
    activeCards.delete(cardEl);
  }

  function cleanupClosedCards() {
    let anyOpen = false;
    Array.from(activeCards).forEach(card => {
      if (!card || !card.isConnected || getMenuItems(card).length < 2) {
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
    const items = getMenuItems(cardEl);
    if (items.length < 2) {
      releaseCard(cardEl);
      return;
    }

    // Sprawdź tło wyłącznie na samej karcie (nie na dziecku, które mogło zniknąć)
    if (!hasVisibleBg(cardEl)) {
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
    const resolved = resolveMenuFromNode(node);
    if (!resolved) return false;

    const { cardEl, listEl, items } = resolved;
    const isNew = !activeCards.has(cardEl);

    cardEl.setAttribute("data-wak-mf-card", "1");
    cardEl.setAttribute("data-wak-mef-notemoji", "1");

    markInternalHierarchy(cardEl, listEl, items);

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
      [25, 90, 200, 380].forEach(ms => {
        setTimeout(() => {
          if (cardEl.isConnected && getMenuItems(cardEl).length >= 2) {
            const freshItems = getMenuItems(cardEl);
            const freshList = findLCA(freshItems) || listEl;
            markInternalHierarchy(cardEl, freshList, freshItems);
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
      if (c && c.isConnected && getMenuItems(c).length >= 2) {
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
    const candidates = document.querySelectorAll('ul, [data-animate-dropdown-item="true"], [role="menuitem"], [role="menu"], [role="application"]');
    let found = false;
    for (const el of candidates) {
      if (isForbiddenZone(el)) continue;
      if (el.closest('[data-wak-mf-card="1"]')) continue;
      if (processMenu(el)) found = true;
    }
    if (found) scheduleReposition();
  }

  function buildChainDebug(el) {
    const out = [];
    let c = el;
    for (let i = 0; i < 7 && c && c !== document.body; i++, c = c.parentElement) {
      const r = c.getBoundingClientRect();
      const cs = getComputedStyle(c);
      out.push(`${c.tagName}[d=${cs.display},pos=${cs.position},ov=${cs.overflowY},op=${cs.opacity},tr=${cs.transform === "none" ? "0" : "T"},${Math.round(r.width)}x${Math.round(r.height)}]`);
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
        const open = Array.from(activeCards).filter(c => c && c.isConnected && getMenuItems(c).length >= 2);
        if (open.length > 0) {
          const card = open[0];
          const pr = card.getBoundingClientRect();
          const items = getMenuItems(card);
          const list = findLCA(items);
          const lr = list ? list.getBoundingClientRect() : null;
          const fi = items[0];
          const fr = fi ? fi.getBoundingClientRect() : null;
          const payload = {
            btn: lbl || "?",
            card: `${card.tagName} (${Math.round(pr.left)},${Math.round(pr.top)} ${Math.round(pr.width)}x${Math.round(pr.height)})`,
            list: lr ? `${list.tagName} (${Math.round(lr.width)}x${Math.round(lr.height)})` : "none",
            items: items.length,
            firstItem: fi ? `${Math.round(fr.width)}x${Math.round(fr.height)} "${(fi.textContent || "").trim().slice(0, 22)}"` : "none",
            sanitized: sanitizedCount,
            rescued: `${rescuedCount} (${lastRescuedReason})`
          };
          if (pr.height < 100 || (fr && fr.height < 16)) {
            payload.chain = buildChainDebug(fi || list || card);
          }
          console.log("[WAk Menu Fix v5] OK:", payload);
        }
      }, 280);
    }
  }

  window.addEventListener("touchstart", recordTriggerFromEvent, { capture: true, passive: true });
  window.addEventListener("click", recordTriggerFromEvent, { capture: true, passive: true });

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mfV5Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      cleanupClosedCards();
      const hasOpen = Array.from(activeCards).some(c => c && c.isConnected && getMenuItems(c).length >= 2);
      if (hasOpen) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(cleanupClosedCards, 120);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__mfV5Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  const observer = new MutationObserver(mutations => {
    let touched = false;

    for (const m of mutations) {
      if (m.type === "attributes") {
        const t = m.target;
        if (!t || t.nodeType !== 1 || isForbiddenZone(t)) continue;
        const card = t.hasAttribute("data-wak-mf-card") ? t : (t.closest ? t.closest('[data-wak-mf-card="1"]') : null);
        if (card) {
          sanitizeNodeAttributes(t);
          rescueFromForeignScripts(card);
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
              const firstItem = n.querySelector('li, [data-animate-dropdown-item="true"], [role="menuitem"]');
              if (firstItem && processMenu(firstItem)) {
                touched = true;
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
      return `${c.tagName}(${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} items=${getMenuItems(c).length})`;
    });
    const firstCard = Array.from(activeCards)[0];
    const fi = firstCard ? getMenuItems(firstCard)[0] : null;
    const info = {
      ver: "MF-v5",
      sanitizedCount,
      rescued: `${rescuedCount} (${lastRescuedReason})`,
      lastTrigger: lastTriggerLabel || "none",
      activeCards: cards,
      chain: fi ? buildChainDebug(fi) : (firstCard ? buildChainDebug(firstCard) : [])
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
      attributeFilter: [
        "aria-label", "title", "data-icon", "class", "style",
        "data-wak-vsf-editor", "data-wak-mef-editor", "data-wak-media-editor",
        "data-wak-emoji-panel", "data-wak-emoji-closing", "data-wak-emoji-body", "data-wak-emoji-shell"
      ]
    });
    scanAllOpenMenusSync();
    console.log("[WAk Menu Fix v5] Aktywny!");
  }

  start();
})();
