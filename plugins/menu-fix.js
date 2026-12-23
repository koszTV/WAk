(() => {
  if (window.__wakMenuFixV3) return;
  window.__wakMenuFixV3 = true;
  window.__wakMenuFixV2 = true;
  window.__wakMenuFixV1 = true;

  const STYLE_ID = "wak-menu-fix-v3-style";
  ["wak-menu-fix-v1-style", "wak-menu-fix-v2-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-mf-menu", "data-wak-mf-portal", "data-wak-mf-anc", "data-wak-mf-backdrop"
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
    /* Złam containing block / clip / niski z-index na przodkach portalu otwartego menu (TYLKO poza .wak-workspace!) */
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

    /* Kontener rozwijanego menu (3 kropki, strzałka na wiadomości, filtry) — ZAWSZE nad #main/#side i w granicach ekranu */
    html.wak-v62.wak-mf-on [data-wak-mf-portal="1"] {
      position: fixed !important;
      left: var(--wak-mf-left, 8px) !important;
      top: var(--wak-mf-top, 56px) !important;
      right: auto !important;
      bottom: auto !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      max-width: calc(100vw - 16px) !important;
      max-height: calc(100dvh - 72px) !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      box-sizing: border-box !important;
      z-index: 9760 !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-portal="1"] * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-portal="1"] [data-wak-mf-menu="1"] {
      opacity: 1 !important;
      visibility: visible !important;
      transform: none !important;
      pointer-events: auto !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mf-on");

  // Słowa i ikony, przez które media-emoji-fix.js / video-send-fix.js mylą pozycje menu (np. "Wyślij link do rozmowy") z edytorem mediów
  const TRIGGER_LABEL_RE = /(wyślij|send|przytnij|crop|cofnij|undo|ponów|redo|obróć|rotate)/gi;
  const TRIGGER_ICON_RE = /(send|crop|undo|redo|rotate|pencil|draw|magic|hd)/i;

  const FOREIGN_EDITOR_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color",
    "opacity", "visibility", "pointer-events"
  ];

  const CB_PROPS = [
    "transform", "translate", "scale", "filter", "backdrop-filter",
    "-webkit-backdrop-filter", "contain", "clip-path", "will-change", "z-index"
  ];

  let sanitizedCount = 0;
  let rescuedCount = 0;
  let lastTriggerRect = null;
  let lastTriggerAt = 0;
  let lastTriggerLabel = "";
  let activePortals = new Set();
  let repositionRaf = 0;
  let tapCheckTimer = 0;

  // Zablokuj fałszywe (syntetyczne) eventy `resize` z innych skryptów, gdy menu jest otwarte,
  // bo WhatsApp Web zamyka każde otwarte menu na `window` resize!
  if (!window.__wakMfDispatchPatched) {
    window.__wakMfDispatchPatched = true;
    const origDispatch = window.dispatchEvent.bind(window);
    window.dispatchEvent = function (ev) {
      if (ev && ev.type === "resize" && ev.isTrusted === false) {
        const hasOpenPortal = Array.from(activePortals).some(p => p && p.isConnected && getComputedStyle(p).display !== "none");
        if (hasOpenPortal || Date.now() - lastTriggerAt < 550) {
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

  // TWARDA BLOKADA: NIGDY nie dotykaj niczego wewnątrz głównego obszaru aplikacji (.wak-workspace: #side, #main, ekran powitalny "Pobierz WhatsApp na Androida", Status, Połączenia, Ustawienia)!
  // Prawdziwe menu rozwijane w WhatsApp Web to portale Reacta poza .wak-workspace (w #app > div > span lub bezpośrednio pod body).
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

  function isInsideAppPortalSpan(el) {
    if (!el || !el.parentElement) return false;
    let cur = el.parentElement;
    for (let i = 0; i < 12 && cur && cur !== document.body; i++, cur = cur.parentElement) {
      if (cur.tagName === "SPAN" && cur.parentElement && cur.parentElement.parentElement && cur.parentElement.parentElement.id === "app") {
        return true;
      }
    }
    return false;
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
    return el.querySelectorAll('li, [role="menuitem"], [data-animate-dropdown-item="true"]').length;
  }

  function looksLikeRealDropdownMenu(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (isForbiddenZone(el)) return false;
    if (el.querySelector(".wak-workspace, #side, #main, #pane-side, header, footer, .message-in, .message-out")) return false;
    if (isRealMediaEditor(el) || isEmojiPanel(el)) return false;

    const cs = getComputedStyle(el);
    if (cs.display === "none") return false;

    // Odrzuć ekran powitalny / marketingowy / menu załączników po treści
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

    // Ścieżka 1 (pewna): prawdziwe elementy listy menu (<li>, [role="menuitem"], [data-animate-dropdown-item="true"])
    const strictItems = countStrictMenuItems(el);
    if (strictItems >= 2 && strictItems <= 25) return true;

    // Ścieżka 2 (tylko dla floating portalu w #app > div > span): pionowy stos przycisków menu bez <ul>/<li>
    if (isInsideAppPortalSpan(el)) {
      const r = el.getBoundingClientRect();
      if (r.width >= 100 && r.width <= 340 && r.height >= 64 && r.height <= 680) {
        const btns = Array.from(el.querySelectorAll('button, [role="button"]')).filter(b => {
          const br = b.getBoundingClientRect();
          const t = (b.textContent || "").trim();
          return br.height >= 24 && br.height <= 64 && br.width >= 80 && t.length >= 2 && t.length <= 55;
        });
        if (btns.length >= 2 && btns.length <= 22) {
          // Wymagaj pionowego ułożenia (różne współrzędne Y, nie pasek poziomy!)
          const ys = btns.map(b => Math.round(b.getBoundingClientRect().top));
          const spanY = Math.max(...ys) - Math.min(...ys);
          if (spanY >= 28) return true;
        }
      }
    }

    return false;
  }

  function resolveMenuAndPortal(node) {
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

    // Wspnij się do zewnętrznego pozycjonowanego wrappera portalu, zatrzymując się PRZED pełnoekranowym backdropem / <span> / #app / .wak-workspace
    const vw = window.innerWidth || 384;
    const vh = getVh();
    let portalEl = menuCore;
    let cur = menuCore.parentElement;

    for (let depth = 0; depth < 7 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur)) break;
      if (cur.querySelector(".wak-workspace, #side, #main, #pane-side")) break;
      if (cur.tagName === "SPAN" && cur.parentElement && cur.parentElement.parentElement && cur.parentElement.parentElement.id === "app") {
        break;
      }

      const r = cur.getBoundingClientRect();
      const cs = getComputedStyle(cur);
      const isFullScreenBackdrop = r.width >= vw - 8 && r.height >= vh - 8;
      if (isFullScreenBackdrop) {
        if (cur.getAttribute("data-wak-mf-backdrop") !== "1") {
          cur.setAttribute("data-wak-mf-backdrop", "1");
        }
        break;
      }

      const isPositioned = cs.position === "fixed" || cs.position === "absolute";
      const hasInlinePos = !!(cur.style && (cur.style.top || cur.style.left || cur.style.right || cur.style.transformOrigin || cur.style.transform));
      const isSingleWrapper = cur.childElementCount === 1;

      if (isPositioned || hasInlinePos || isSingleWrapper) {
        portalEl = cur;
        if (isPositioned && hasInlinePos) break;
      } else {
        break;
      }
    }

    return { menuCore, portalEl };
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

  function rescueFromForeignScripts(portalEl) {
    if (!portalEl || !portalEl.isConnected || isForbiddenZone(portalEl)) return;
    let cur = portalEl;
    let didRescue = false;

    for (let depth = 0; depth < 6 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      if (isForbiddenZone(cur)) break;
      const hijacked =
        cur.hasAttribute("data-wak-vsf-editor") ||
        cur.hasAttribute("data-wak-mef-editor") ||
        cur.hasAttribute("data-wak-media-editor") ||
        cur.hasAttribute("data-wak-emoji-panel") ||
        cur.hasAttribute("data-wak-emoji-closing") ||
        cur.classList.contains("wak-emoji-panel");

      if (hijacked && !isRealMediaEditor(cur) && !isEmojiPanel(cur)) {
        cur.classList.remove("wak-emoji-panel", "wak-menu-fit");
        cur.removeAttribute("data-wak-vsf-editor");
        cur.removeAttribute("data-wak-mef-editor");
        cur.removeAttribute("data-wak-media-editor");
        cur.removeAttribute("data-wak-emoji-panel");
        cur.removeAttribute("data-wak-emoji-closing");
        ["--wak-vsf-left", "--wak-vsf-top", "--wak-vsf-stage-h", "--wak-vsf-media-h", "--wak-mef-media-maxh"].forEach(v =>
          cur.style.removeProperty(v)
        );
        if (cur.style.zIndex === "9800" || cur.style.zIndex === "9900" || cur.style.opacity === "0" || cur.style.visibility === "hidden") {
          FOREIGN_EDITOR_PROPS.forEach(p => cur.style.removeProperty(p));
        }
        didRescue = true;
      }

      if (cur.hasAttribute("data-wak-vsf-anc")) cur.removeAttribute("data-wak-vsf-anc");
      if (cur.hasAttribute("data-wak-mef-anc")) cur.removeAttribute("data-wak-mef-anc");
    }

    portalEl.querySelectorAll('[data-wak-emoji-closing="1"], [data-wak-emoji-panel="1"], [data-wak-vsf-editor="1"], [data-wak-mef-editor="1"]').forEach(el => {
      el.classList.remove("wak-emoji-panel");
      el.removeAttribute("data-wak-emoji-closing");
      el.removeAttribute("data-wak-emoji-panel");
      el.removeAttribute("data-wak-vsf-editor");
      el.removeAttribute("data-wak-mef-editor");
    });

    if (didRescue) {
      rescuedCount++;
      const hasRealEditor = Array.from(
        document.querySelectorAll('[data-wak-vsf-editor="1"], [data-wak-mef-editor="1"]')
      ).some(isRealMediaEditor);
      if (!hasRealEditor) {
        document.documentElement.classList.remove("wak-vsf-open", "wak-mef-editor-open");
      }
    }
  }

  function freePortalAncestors(portalEl) {
    let p = portalEl.parentElement;
    while (p && p !== document.documentElement && p !== document.body && p.id !== "app") {
      if (p.classList.contains("wak-workspace") || p.querySelector(".wak-workspace, #side, #main")) break;
      const cs = getComputedStyle(p);
      const lowZ = cs.zIndex && cs.zIndex !== "auto" && Number(cs.zIndex) < 9750;
      const hasBlockingProp =
        lowZ ||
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

  function cleanupClosedPortals() {
    let anyConnected = false;
    activePortals.forEach(p => {
      if (!p || !p.isConnected) {
        activePortals.delete(p);
      } else {
        anyConnected = true;
      }
    });
    if (!anyConnected) {
      document.querySelectorAll('[data-wak-mf-anc="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-anc");
        CB_PROPS.forEach(prop => el.style.removeProperty(prop));
      });
      document.querySelectorAll('[data-wak-mf-backdrop="1"]').forEach(el => {
        el.removeAttribute("data-wak-mf-backdrop");
      });
    }
  }

  function positionPortalInViewport(portalEl) {
    if (!portalEl || !portalEl.isConnected) return;
    if (getComputedStyle(portalEl).display === "none") return;

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();
    const margin = 8;
    const topMin = 52;
    const botPad = 12;

    const r = portalEl.getBoundingClientRect();
    const w = Math.min(vw - margin * 2, Math.max(Math.round(portalEl.offsetWidth || 0), Math.round(portalEl.scrollWidth || 0), Math.round(r.width || 0), 180));
    const h = Math.min(vh - topMin - botPad, Math.max(Math.round(portalEl.offsetHeight || 0), Math.round(portalEl.scrollHeight || 0), Math.round(r.height || 0), 120));

    const hasFreshTrigger = !!(lastTriggerRect && Date.now() - lastTriggerAt < 2500);
    let left;
    let top;

    if (portalEl.dataset.wakMfPlaced === "1") {
      const prevL = parseFloat(portalEl.style.getPropertyValue("--wak-mf-left"));
      const prevT = parseFloat(portalEl.style.getPropertyValue("--wak-mf-top"));
      if (Number.isFinite(prevL) && Number.isFinite(prevT)) {
        left = prevL;
        top = prevT;
      }
    }

    if (left === undefined || top === undefined) {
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
      } else {
        if (r.left >= -20 && r.left <= vw - 40 && r.top >= 0 && r.top <= vh - 40) {
          left = Math.round(r.left);
          top = Math.round(r.top);
        } else {
          left = vw - w - 10;
          top = 56;
        }
      }
    }

    left = Math.max(margin, Math.min(vw - w - margin, Math.round(left)));
    top = Math.max(topMin, Math.min(vh - h - botPad, Math.round(top)));

    portalEl.style.setProperty("--wak-mf-left", `${left}px`);
    portalEl.style.setProperty("--wak-mf-top", `${top}px`);
    portalEl.dataset.wakMfPlaced = "1";

    const rAfter = portalEl.getBoundingClientRect();
    if (rAfter.width > 20 && (Math.abs(rAfter.left - left) > 3 || Math.abs(rAfter.top - top) > 3)) {
      const fixL = Math.round(left - (rAfter.left - left));
      const fixT = Math.round(top - (rAfter.top - top));
      portalEl.style.setProperty("--wak-mf-left", `${fixL}px`);
      portalEl.style.setProperty("--wak-mf-top", `${fixT}px`);
    }
  }

  function processMenu(node) {
    const resolved = resolveMenuAndPortal(node);
    if (!resolved) return false;

    const { menuCore, portalEl } = resolved;
    const isNew = !activePortals.has(portalEl);

    portalEl.setAttribute("data-wak-mf-portal", "1");
    portalEl.setAttribute("data-wak-mef-notemoji", "1");
    menuCore.setAttribute("data-wak-mf-menu", "1");
    menuCore.setAttribute("data-wak-mef-notemoji", "1");

    sanitizeNodeAttributes(portalEl);
    const targets = portalEl.querySelectorAll("[aria-label], [title], [data-icon], svg title");
    for (const el of targets) {
      sanitizeNodeAttributes(el);
    }

    rescueFromForeignScripts(portalEl);
    freePortalAncestors(portalEl);
    activePortals.add(portalEl);
    positionPortalInViewport(portalEl);

    if (isNew) {
      [30, 110, 250].forEach(ms => {
        setTimeout(() => {
          if (portalEl.isConnected) {
            rescueFromForeignScripts(portalEl);
            positionPortalInViewport(portalEl);
          }
        }, ms);
      });
    }
    return true;
  }

  function repositionAllActive() {
    cleanupClosedPortals();
    activePortals.forEach(p => {
      if (p && p.isConnected) {
        rescueFromForeignScripts(p);
        positionPortalInViewport(p);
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
    cleanupClosedPortals();
    const candidates = document.querySelectorAll('ul, [role="menu"], [role="application"], .wak-menu-fit');
    let found = false;
    for (const el of candidates) {
      if (isForbiddenZone(el)) continue;
      if (processMenu(el)) found = true;
    }
    // Sprawdź też ewentualne floating portale w #app > div > span bez <ul>
    const spanKids = document.querySelectorAll("#app > div > span > *");
    for (const el of spanKids) {
      if (isForbiddenZone(el)) continue;
      if (processMenu(el)) found = true;
    }
    if (found) scheduleReposition();
  }

  function recordTriggerFromEvent(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-wak-mf-portal="1"]')) return;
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
        const open = Array.from(activePortals).filter(p => p && p.isConnected);
        if (open.length > 0) {
          const pr = open[0].getBoundingClientRect();
          console.log("[WAk Menu Fix v3] OK:", {
            btn: lbl || "?",
            portal: `${open[0].tagName} (${Math.round(pr.left)},${Math.round(pr.top)} ${Math.round(pr.width)}x${Math.round(pr.height)})`,
            items: countStrictMenuItems(open[0]),
            sanitized: sanitizedCount,
            rescued: rescuedCount
          });
        } else {
          const rawPortals = Array.from(document.querySelectorAll("#app > div > span > *")).map(el => {
            const rr = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return `${el.tagName}[d=${cs.display},op=${cs.opacity},z=${cs.zIndex},L=${Math.round(rr.left)},T=${Math.round(rr.top)},${Math.round(rr.width)}x${Math.round(rr.height)} txt="${(el.textContent || "").trim().slice(0, 35)}"]`;
          });
          console.log("[WAk Menu Fix v3] BRAK MENU PO KLIKU:", { btn: lbl || "?", rawPortals });
        }
      }, 240);
    }
  }

  window.addEventListener("touchstart", recordTriggerFromEvent, { capture: true, passive: true });
  window.addEventListener("click", recordTriggerFromEvent, { capture: true, passive: true });

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__mfV3Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      cleanupClosedPortals();
      const hasOpen = Array.from(activePortals).some(p => p && p.isConnected && getComputedStyle(p).display !== "none");
      if (hasOpen) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
        setTimeout(cleanupClosedPortals, 120);
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__mfV3Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  const observer = new MutationObserver(mutations => {
    let touched = false;

    for (const m of mutations) {
      if (m.type === "attributes") {
        const t = m.target;
        if (!t || t.nodeType !== 1 || isForbiddenZone(t)) continue;
        if (t.hasAttribute("data-wak-mf-portal") || t.closest('[data-wak-mf-portal="1"]')) {
          sanitizeNodeAttributes(t);
          const portal = t.hasAttribute("data-wak-mf-portal") ? t : t.closest('[data-wak-mf-portal="1"]');
          if (portal) rescueFromForeignScripts(portal);
          touched = true;
        } else if (processMenu(t)) {
          touched = true;
        }
      } else if (m.type === "childList") {
        if (m.removedNodes && m.removedNodes.length > 0) {
          cleanupClosedPortals();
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
    cleanupClosedPortals();
    const rawSpans = Array.from(document.querySelectorAll("#app > div > span > *")).map(el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return `${el.tagName}[pos=${cs.position},z=${cs.zIndex},op=${cs.opacity},L=${Math.round(r.left)},T=${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)}]`;
    });
    const portals = Array.from(activePortals).map(p => {
      const r = p.getBoundingClientRect();
      return `${p.tagName}(${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} items=${countStrictMenuItems(p)})`;
    });
    const info = {
      ver: "MF-v3",
      sanitizedCount,
      rescuedCount,
      lastTrigger: lastTriggerLabel || "none",
      activePortals: portals,
      rawSpans,
      vsfOpen: document.documentElement.classList.contains("wak-vsf-open"),
      mefOpen: document.documentElement.classList.contains("wak-mef-editor-open")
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
    console.log("[WAk Menu Fix v3] Aktywny!");
  }

  start();
})();
