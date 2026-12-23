(() => {
  if (window.__wakCallsTabFixV6) return;
  window.__wakCallsTabFixV6 = true;
  window.__wakCallsTabFixV5 = true;
  window.__wakCallsTabFixV4 = true;
  window.__wakCallsTabFixV3 = true;
  window.__wakCallsTabFixV2 = true;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v6-style";
  [
    "wak-calls-tab-fix-v1-style",
    "wak-calls-tab-fix-v2-style",
    "wak-calls-tab-fix-v3-style",
    "wak-calls-tab-fix-v4-style",
    "wak-calls-tab-fix-v5-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-ctf-panel",
    "data-wak-ctf-host",
    "data-wak-ctf-header",
    "data-wak-ctf-body",
    "data-wak-ctf-side",
    "data-wak-ctf-hideside",
    "data-wak-ctf-anc",
    "data-wak-ctf-shared"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    html.wak-ctf-active [data-wak-ctf-shared="1"] {
      transform: none !important;
      translate: none !important;
      scale: none !important;
      filter: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      contain: none !important;
      clip-path: none !important;
      will-change: auto !important;
    }

    html.wak-ctf-active [data-wak-ctf-host="1"] {
      display: flex !important;
      flex-direction: column !important;
      position: fixed !important;
      left: 0 !important;
      top: 0 !important;
      right: 0 !important;
      bottom: 56px !important;
      width: 100vw !important;
      min-width: 0 !important;
      max-width: 100vw !important;
      height: calc(100dvh - 56px) !important;
      margin: 0 !important;
      transform: none !important;
      translate: none !important;
      scale: 1 !important;
      clip-path: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      background-color: #111b21 !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
      z-index: 220 !important;
    }

    html.wak-ctf-active [data-wak-ctf-header="1"] {
      position: relative !important;
      flex: 0 0 auto !important;
      width: 100% !important;
      max-width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
    }

    html.wak-ctf-active [data-wak-ctf-body="1"] {
      position: relative !important;
      flex: 1 1 0% !important;
      min-height: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      margin: 0 !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      box-sizing: border-box !important;
    }

    /* Kiedy lista połączeń siedzi WEWNĄTRZ #side (standard w nowym WA Web) — trzymaj #side widoczne i dopasowane w body! */
    html.wak-ctf-active #side[data-wak-ctf-side="1"] {
      position: relative !important;
      inset: auto !important;
      left: 0 !important;
      top: 0 !important;
      right: auto !important;
      bottom: auto !important;
      flex: 1 1 0% !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      height: 100% !important;
      min-height: 0 !important;
      margin: 0 !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      box-sizing: border-box !important;
    }

    /* Ukryj #side WYŁĄCZNIE wtedy, gdy jest osobną listą czatów POZA kontenerem Połączeń */
    html.wak-ctf-active [data-wak-ctf-hideside="1"] {
      display: none !important;
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-ctf-on");

  let callsTabWanted = false;
  let activeHeaderEl = null;
  let activeHostEl = null;
  let activeMode = "none";
  let lastStopWhy = "none";
  let pendingTimers = [];
  let lastTriggerAt = 0;

  // Zapamiętane oryginalne style inline — przywracane 1:1 po wyjściu z zakładki Połączenia
  const savedInlineStyles = new Map();

  const CALL_MATCH_RE = /(połączeni|połącz|rozmow|call|phone|voip|telephone|słuchawk)/i;
  const CALL_EXCLUDE_RE = /(status|kanał|channel|newsletter|społeczno|communit|ustawien|setting|profil|profile|czat|chat|archiw|archiv|gwiazd|star|meta\s*ai|nowy|new\s+chat)/i;

  const OTHER_TAB_HEADING_SET = new Set([
    "czaty", "chats", "whatsapp",
    "status",
    "kanały", "channels",
    "społeczności", "communities",
    "ustawienia", "settings",
    "profil", "profile",
    "zarchiwizowane", "archived"
  ]);

  function applyInlineStyles(el, props) {
    if (!el || !el.style) return;
    if (!savedInlineStyles.has(el)) {
      savedInlineStyles.set(el, el.getAttribute("style"));
    }
    for (const [k, v] of Object.entries(props)) {
      el.style.setProperty(k, v, "important");
    }
  }

  function restoreAllInlineStyles() {
    savedInlineStyles.forEach((origStyle, el) => {
      if (!el) return;
      try {
        if (origStyle === null) el.removeAttribute("style");
        else el.setAttribute("style", origStyle);
      } catch (_) {}
    });
    savedInlineStyles.clear();
  }

  function clearAllMarks() {
    [
      "data-wak-ctf-panel",
      "data-wak-ctf-host",
      "data-wak-ctf-header",
      "data-wak-ctf-body",
      "data-wak-ctf-side",
      "data-wak-ctf-anc",
      "data-wak-ctf-shared",
      "data-wak-ctf-hideside"
    ].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });
  }

  function clearPendingTimers() {
    while (pendingTimers.length > 0) {
      clearTimeout(pendingTimers.pop());
    }
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 12 && r.height > 12;
  }

  function getBtnDescriptor(btn) {
    if (!btn) return { label: "", icon: "", full: "" };
    const aria = (btn.getAttribute("aria-label") || "").trim();
    const title = (btn.getAttribute("title") || "").trim();
    const txt = (btn.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40);
    const icons = Array.from(btn.querySelectorAll("[data-icon]"))
      .map(n => (n.getAttribute("data-icon") || "").trim())
      .filter(Boolean);
    const ownIcon = (btn.getAttribute("data-icon") || "").trim();
    if (ownIcon) icons.unshift(ownIcon);
    const svgTitles = Array.from(btn.querySelectorAll("svg title"))
      .map(t => (t.textContent || "").trim())
      .filter(Boolean);
    const icon = Array.from(new Set(icons)).join(",");
    const label = aria || title || svgTitles[0] || txt || "";
    const full = `${aria} ${title} ${svgTitles.join(" ")} ${txt} ${icon}`.trim();
    return { label, icon, full };
  }

  function findNativeLeftRail() {
    const lrfRail = document.querySelector('[data-wak-lrf-rail="1"]');
    if (lrfRail && lrfRail.querySelector('button, [role="button"]')) return lrfRail;

    const app = document.getElementById("app");
    if (!app) return null;

    const headers = app.querySelectorAll("header, nav");
    for (const h of headers) {
      if (h.closest("#main, #side, #wak-bottom-nav, #wak-con-panel")) continue;
      if (h.querySelectorAll('button, [role="button"]').length >= 3) return h;
    }

    const anchor = app.querySelector(
      '[data-icon*="status"], [data-icon*="newsletter"], [data-icon*="channel"], [data-icon*="community"]'
    );
    if (anchor && !anchor.closest("#main, #side, #wak-bottom-nav")) {
      let cur = anchor.parentElement;
      for (let i = 0; i < 6 && cur && cur !== app; i++, cur = cur.parentElement) {
        if (cur.querySelector("#main, #side")) break;
        if (cur.querySelectorAll('button, [role="button"]').length >= 3) return cur;
      }
    }
    return null;
  }

  function listRailButtons(rail) {
    if (!rail) return [];
    const seen = new Set();
    const out = [];
    for (const btn of rail.querySelectorAll('button, [role="button"]')) {
      if (seen.has(btn)) continue;
      seen.add(btn);
      out.push({ btn, ...getBtnDescriptor(btn) });
    }
    return out;
  }

  function findNativeCallButton(railBtns) {
    for (const item of railBtns) {
      if (CALL_MATCH_RE.test(item.full) && !CALL_EXCLUDE_RE.test(item.full)) return item;
    }
    const app = document.getElementById("app");
    if (!app) return null;
    for (const btn of app.querySelectorAll('button, [role="button"]')) {
      if (btn.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, #wak-fabs-wrap, #wak-calls-fab")) continue;
      const d = getBtnDescriptor(btn);
      if (CALL_MATCH_RE.test(d.full) && !CALL_EXCLUDE_RE.test(d.full)) {
        return { btn, ...d };
      }
    }
    return null;
  }

  function isButtonMarkedActive(btn) {
    if (!btn) return false;
    if (btn.getAttribute("aria-pressed") === "true" || btn.getAttribute("aria-selected") === "true") return true;
    const icon = (btn.querySelector("[data-icon]")?.getAttribute("data-icon") || "").toLowerCase();
    return icon.includes("filled") || icon.includes("active");
  }

  function clickElementHard(el, fullSequence) {
    if (!el || !el.isConnected) return;
    try {
      if (fullSequence) {
        const r = el.getBoundingClientRect();
        const cx = Math.round(r.left + Math.max(4, r.width / 2));
        const cy = Math.round(r.top + Math.max(4, r.height / 2));
        ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach(type => {
          try {
            el.dispatchEvent(new MouseEvent(type, {
              bubbles: true,
              cancelable: true,
              view: window,
              clientX: cx,
              clientY: cy
            }));
          } catch (_) {}
        });
      }
      el.click();
    } catch (_) {}
  }

  function hasDifferentTabHeading(el) {
    if (!el || !el.querySelectorAll) return false;
    const hs = el.querySelectorAll("h1, h2");
    for (const h of hs) {
      const t = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (OTHER_TAB_HEADING_SET.has(t)) return true;
    }
    return false;
  }

  function climbToCallsHeaderOrPanel(startEl, app) {
    let best = startEl;
    let stopWhy = "max-depth";
    let cur = startEl.parentElement;

    for (let i = 0; i < 20 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
      if (cur.classList.contains("wak-workspace")) {
        stopWhy = "wak-workspace";
        break;
      }
      if (cur.getAttribute("data-wak-lrf-rail") === "1") {
        stopWhy = "self-rail";
        break;
      }
      if (cur.querySelector(".wak-workspace")) {
        stopWhy = "has-workspace";
        break;
      }
      if (cur.querySelector("#side")) {
        stopWhy = "has-#side";
        break;
      }
      if (cur.querySelector("#pane-side")) {
        stopWhy = "has-#pane-side";
        break;
      }
      if (cur.querySelector("#main")) {
        stopWhy = "has-#main";
        break;
      }
      if (cur.querySelector('[data-wak-lrf-rail="1"]')) {
        stopWhy = "has-rail";
        break;
      }
      if (hasDifferentTabHeading(cur)) {
        stopWhy = "other-tab-heading";
        break;
      }
      best = cur;
    }

    if (cur === app) stopWhy = "hit-#app";
    return { el: best, stopWhy };
  }

  function findCallsAnchorInDom() {
    const app = document.getElementById("app");
    if (!app) return null;

    const results = [];
    const seen = new Set();

    const headings = app.querySelectorAll("h1, h2, h3, header");
    for (const h of headings) {
      if (h.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) continue;
      const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls")) {
        const res = climbToCallsHeaderOrPanel(h, app);
        if (res.el && res.el !== h && !seen.has(res.el)) {
          seen.add(res.el);
          results.push(res);
        }
      }
    }

    if (results.length === 0) {
      const newCallBtns = app.querySelectorAll(
        '[aria-label*="Nowa rozmowa" i], [title*="Nowa rozmowa" i], [aria-label*="New call" i], [title*="New call" i]'
      );
      for (const b of newCallBtns) {
        if (b.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) continue;
        const res = climbToCallsHeaderOrPanel(b, app);
        if (res.el && res.el !== b && !seen.has(res.el)) {
          seen.add(res.el);
          results.push(res);
        }
      }
    }

    if (results.length === 0) return null;

    let bestRes = results[0];
    let bestScore = -1;
    for (const r of results) {
      const el = r.el;
      const txtLen = (el.textContent || "").trim().length;
      const btnCnt = el.querySelectorAll('button, [role="button"], input, [contenteditable="true"]').length;
      const score = txtLen + btnCnt * 35 + el.childElementCount * 10;
      if (score > bestScore) {
        bestScore = score;
        bestRes = r;
      }
    }

    lastStopWhy = bestRes.stopWhy;
    return bestRes;
  }

  function isIgnoredSibling(el) {
    if (!el || el.nodeType !== 1) return true;
    if (
      el.id === "main" ||
      el.id === "wak-bottom-nav" ||
      el.id === "wak-fabs-wrap" ||
      el.id === "wak-calls-fab" ||
      el.id === "wak-con-panel" ||
      el.id === "wak-con-btn"
    ) {
      return true;
    }
    if (el.getAttribute("data-wak-lrf-rail") === "1") return true;
    if (el.querySelector("#main, .wak-workspace, [data-wak-lrf-rail='1']")) return true;
    return false;
  }

  function collectCallsBodySiblings(host, headerEl) {
    if (!host) return [];
    const out = [];
    for (const ch of host.children) {
      if (ch === headerEl || isIgnoredSibling(ch)) continue;
      const txt = (ch.textContent || "").replace(/\s+/g, " ").trim();
      const hasInteractive = !!ch.querySelector(
        'button, [role="button"], [role="listitem"], [role="row"], input, [contenteditable="true"], svg'
      );
      if (txt.length > 0 || hasInteractive) {
        out.push(ch);
      }
    }
    return out;
  }

  function freeSharedAncestors(startEl) {
    let ancFixed = 0;
    let p = startEl ? startEl.parentElement : null;
    while (p && p !== document.body && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      const isHidden =
        cs.display === "none" ||
        cs.visibility === "hidden" ||
        Number(cs.opacity) <= 0.02 ||
        p.classList.contains("wak-pane-hide");

      p.setAttribute("data-wak-ctf-shared", "1");
      const fixes = {
        "transform": "none",
        "translate": "none",
        "scale": "none",
        "filter": "none",
        "backdrop-filter": "none",
        "contain": "none",
        "clip-path": "none",
        "will-change": "auto"
      };
      if (isHidden) {
        p.classList.remove("wak-pane-hide");
        fixes["display"] = "flex";
        fixes["visibility"] = "visible";
        fixes["opacity"] = "1";
      }
      applyInlineStyles(p, fixes);
      ancFixed++;
      if (p.id === "app") break;
      p = p.parentElement;
    }
    return ancFixed;
  }

  function revealSideAsCallsBody(sideEl) {
    if (!sideEl || !sideEl.isConnected) return;
    sideEl.classList.remove("wak-pane-hide");
    sideEl.removeAttribute("data-wak-ctf-hideside");
    sideEl.setAttribute("data-wak-ctf-side", "1");
    const scs = getComputedStyle(sideEl);
    const props = {
      "position": "relative",
      "inset": "auto",
      "left": "0px",
      "top": "0px",
      "right": "auto",
      "bottom": "auto",
      "flex": "1 1 0%",
      "width": "100%",
      "min-width": "0px",
      "max-width": "100%",
      "height": "100%",
      "min-height": "0px",
      "margin": "0px",
      "transform": "none",
      "opacity": "1",
      "visibility": "visible",
      "pointer-events": "auto",
      "box-sizing": "border-box"
    };
    if (scs.display === "none") {
      props["display"] = "flex";
      props["flex-direction"] = "column";
    }
    applyInlineStyles(sideEl, props);
  }

  // KLUCZOWA NAPRAWA v6:
  // W nowym WhatsApp Web lista połączeń ("Ulubione", "Zobacz wszystkie", kontakty z ikonami kamery i słuchawki)
  // renderuje się BEZPOŚREDNIO WEWNĄTRZ #side (pod nagłówkiem "Połączenia")!
  // Dlatego ukrywamy #side WYŁĄCZNIE wtedy, gdy #side leży POZA naszym kontenerem Połączeń (host).
  // Jeśli #side leży WEWNĄTRZ hosta/body -> ODSŁANIAMY je jako listę połączeń!
  function handleSideVisibility(hostOrPanel, bodySibs) {
    const side = document.getElementById("side");
    const sideInsideCalls = !!(
      side &&
      (hostOrPanel === side ||
        hostOrPanel.contains(side) ||
        bodySibs.some(b => b === side || b.contains(side)))
    );

    if (sideInsideCalls) {
      revealSideAsCallsBody(side);
      // Jeśli istnieje #pane-side wewnątrz #side (np. scrollowalna lista połączeń), upewnij się że też jest widoczne!
      const paneSide = document.getElementById("pane-side");
      if (paneSide && side.contains(paneSide)) {
        paneSide.classList.remove("wak-pane-hide");
        paneSide.removeAttribute("data-wak-ctf-hideside");
        const pcs = getComputedStyle(paneSide);
        if (pcs.display === "none" || pcs.visibility === "hidden" || Number(pcs.opacity) <= 0.02) {
          applyInlineStyles(paneSide, {
            "display": pcs.display === "none" ? "block" : pcs.display,
            "opacity": "1",
            "visibility": "visible",
            "pointer-events": "auto"
          });
        }
      }
      return true;
    }

    // #side jest osobnym panelem czatów poza naszym oknem Połączeń -> schowaj go
    if (side) {
      side.setAttribute("data-wak-ctf-hideside", "1");
      applyInlineStyles(side, {
        "display": "none",
        "opacity": "0",
        "visibility": "hidden",
        "pointer-events": "none"
      });
    }
    const paneSide = document.getElementById("pane-side");
    if (paneSide && (!hostOrPanel.contains(paneSide))) {
      paneSide.setAttribute("data-wak-ctf-hideside", "1");
      applyInlineStyles(paneSide, {
        "display": "none",
        "opacity": "0",
        "visibility": "hidden",
        "pointer-events": "none"
      });
    }
    return false;
  }

  function deactivateCallsOverlay() {
    callsTabWanted = false;
    clearPendingTimers();
    activeHeaderEl = null;
    activeHostEl = null;
    activeMode = "none";
    document.documentElement.classList.remove("wak-ctf-active");
    restoreAllInlineStyles();
    clearAllMarks();
  }

  function showCallsView(anchorRes) {
    if (!anchorRes || !anchorRes.el || !anchorRes.el.isConnected) return null;

    const headerEl = anchorRes.el;
    const host = headerEl.parentElement;
    const bodySibs = collectCallsBodySiblings(host, headerEl);

    const canUseHostAsFlexShell = !!(
      host &&
      host !== document.body &&
      host.id !== "app" &&
      !host.classList.contains("wak-workspace") &&
      !host.querySelector("#main") &&
      !host.querySelector(".wak-workspace") &&
      !host.querySelector('[data-wak-lrf-rail="1"]') &&
      bodySibs.length > 0
    );

    const nextMode = canUseHostAsFlexShell
      ? "host-flex"
      : (bodySibs.length > 0 ? "split-fixed" : "single-panel");

    const targetHost = canUseHostAsFlexShell ? host : headerEl;

    if (activeHeaderEl !== headerEl || activeHostEl !== targetHost || activeMode !== nextMode) {
      restoreAllInlineStyles();
      clearAllMarks();
    }

    activeHeaderEl = headerEl;
    activeHostEl = targetHost;
    activeMode = nextMode;
    document.documentElement.classList.add("wak-ctf-active");

    let ancFixed = 0;

    if (nextMode === "host-flex") {
      host.classList.remove("wak-pane-hide");
      host.setAttribute("data-wak-ctf-host", "1");

      applyInlineStyles(host, {
        "display": "flex",
        "flex-direction": "column",
        "position": "fixed",
        "left": "0px",
        "top": "0px",
        "right": "0px",
        "bottom": "56px",
        "width": "100vw",
        "min-width": "0px",
        "max-width": "100vw",
        "height": "calc(100dvh - 56px)",
        "margin": "0px",
        "transform": "none",
        "translate": "none",
        "scale": "1",
        "clip-path": "none",
        "opacity": "1",
        "visibility": "visible",
        "pointer-events": "auto",
        "background-color": "#111b21",
        "overflow": "hidden",
        "box-sizing": "border-box",
        "z-index": "220"
      });

      headerEl.classList.remove("wak-pane-hide");
      headerEl.setAttribute("data-wak-ctf-header", "1");
      applyInlineStyles(headerEl, {
        "position": "relative",
        "inset": "auto",
        "flex": "0 0 auto",
        "width": "100%",
        "max-width": "100%",
        "height": "auto",
        "min-height": "0px",
        "margin": "0px",
        "transform": "none",
        "opacity": "1",
        "visibility": "visible",
        "pointer-events": "auto",
        "box-sizing": "border-box"
      });

      bodySibs.forEach(bodyEl => {
        bodyEl.classList.remove("wak-pane-hide");
        bodyEl.setAttribute("data-wak-ctf-body", "1");
        const bcs = getComputedStyle(bodyEl);
        const bodyProps = {
          "position": "relative",
          "inset": "auto",
          "left": "0px",
          "top": "0px",
          "right": "auto",
          "bottom": "auto",
          "flex": "1 1 0%",
          "min-height": "0px",
          "width": "100%",
          "max-width": "100%",
          "margin": "0px",
          "transform": "none",
          "opacity": "1",
          "visibility": "visible",
          "pointer-events": "auto",
          "overflow-y": "auto",
          "overflow-x": "hidden",
          "box-sizing": "border-box"
        };
        if (bcs.display === "none") bodyProps["display"] = "flex";
        applyInlineStyles(bodyEl, bodyProps);

        bodyEl.querySelectorAll(".wak-pane-hide").forEach(el => {
          el.classList.remove("wak-pane-hide");
          applyInlineStyles(el, { "visibility": "visible", "opacity": "1" });
        });
      });

      handleSideVisibility(host, bodySibs);
      ancFixed = freeSharedAncestors(host);
    } else if (nextMode === "split-fixed") {
      headerEl.classList.remove("wak-pane-hide");
      headerEl.setAttribute("data-wak-ctf-header", "1");
      applyInlineStyles(headerEl, {
        "position": "fixed",
        "left": "0px",
        "top": "0px",
        "right": "0px",
        "width": "100vw",
        "max-width": "100vw",
        "height": "auto",
        "margin": "0px",
        "transform": "none",
        "opacity": "1",
        "visibility": "visible",
        "pointer-events": "auto",
        "background-color": "#111b21",
        "box-sizing": "border-box",
        "z-index": "225"
      });

      const hdrH = Math.max(52, Math.min(130, Math.round(headerEl.getBoundingClientRect().height || 64)));
      const mainBody = bodySibs[0];
      mainBody.classList.remove("wak-pane-hide");
      mainBody.setAttribute("data-wak-ctf-body", "1");
      const bcs = getComputedStyle(mainBody);
      const bodyProps = {
        "position": "fixed",
        "left": "0px",
        "top": `${hdrH}px`,
        "right": "0px",
        "bottom": "56px",
        "width": "100vw",
        "max-width": "100vw",
        "height": `calc(100dvh - ${hdrH + 56}px)`,
        "margin": "0px",
        "transform": "none",
        "opacity": "1",
        "visibility": "visible",
        "pointer-events": "auto",
        "background-color": "#111b21",
        "overflow-y": "auto",
        "overflow-x": "hidden",
        "box-sizing": "border-box",
        "z-index": "220"
      };
      if (bcs.display === "none") bodyProps["display"] = "flex";
      applyInlineStyles(mainBody, bodyProps);

      handleSideVisibility(mainBody, bodySibs);
      ancFixed = freeSharedAncestors(headerEl);
    } else {
      headerEl.classList.remove("wak-pane-hide");
      headerEl.setAttribute("data-wak-ctf-host", "1");
      applyInlineStyles(headerEl, {
        "display": "flex",
        "flex-direction": "column",
        "position": "fixed",
        "left": "0px",
        "top": "0px",
        "right": "0px",
        "bottom": "56px",
        "width": "100vw",
        "min-width": "0px",
        "max-width": "100vw",
        "height": "calc(100dvh - 56px)",
        "margin": "0px",
        "transform": "none",
        "opacity": "1",
        "visibility": "visible",
        "pointer-events": "auto",
        "background-color": "#111b21",
        "overflow-y": "auto",
        "overflow-x": "hidden",
        "box-sizing": "border-box",
        "z-index": "220"
      });
      handleSideVisibility(headerEl, []);
      ancFixed = freeSharedAncestors(headerEl);
    }

    return { headerEl, host, bodySibs, mode: nextMode, ancFixed };
  }

  function buildDebugSummary(view, nativeCall) {
    const hr = view.headerEl.getBoundingClientRect();
    const side = document.getElementById("side");
    const sr = side ? side.getBoundingClientRect() : null;
    const scs = side ? getComputedStyle(side) : null;
    const bodies = view.bodySibs.map(b => {
      const r = b.getBoundingClientRect();
      const visTxt = (b.innerText || "").replace(/\s+/g, " ").trim().slice(0, 60);
      return `${b.tagName}[${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} vis="${visTxt}"]`;
    });

    return {
      mode: view.mode,
      header: `${Math.round(hr.width)}x${Math.round(hr.height)}`,
      side: side ? `d=${scs.display},op=${scs.opacity},${Math.round(sr.width)}x${Math.round(sr.height)}` : "NO_SIDE",
      bodies,
      nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK"
    };
  }

  function runCallsTabActivation() {
    clearPendingTimers();
    callsTabWanted = true;
    lastTriggerAt = Date.now();

    const rail = findNativeLeftRail();
    const railBtns = listRailButtons(rail);
    const nativeCall = findNativeCallButton(railBtns);

    let loggedDone = false;

    const tryStep = (allowClick, fullClick, logFinal) => {
      if (!callsTabWanted) return;

      if (allowClick && nativeCall && nativeCall.btn && !isButtonMarkedActive(nativeCall.btn)) {
        clickElementHard(nativeCall.btn, fullClick);
      }

      const anchor = findCallsAnchorInDom();
      if (anchor) {
        const view = showCallsView(anchor);
        if (view && !loggedDone) {
          const hasBody = view.bodySibs.length > 0;
          if (hasBody || logFinal) {
            loggedDone = true;
            pendingTimers.push(setTimeout(() => {
              if (!callsTabWanted) return;
              const fresh = findCallsAnchorInDom() || anchor;
              const freshView = showCallsView(fresh);
              if (freshView) {
                console.log("[WAk Calls Tab Fix v6] OK:", buildDebugSummary(freshView, nativeCall));
              }
            }, 350));
            return;
          }
        }
      }

      if (allowClick && nativeCall && nativeCall.btn && fullClick) {
        clickElementHard(nativeCall.btn, true);
      }

      if (logFinal && !loggedDone) {
        loggedDone = true;
        console.log("[WAk Calls Tab Fix v6] BRAK PANELU:", {
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
          htmlCls: document.documentElement.className
        });
      }
    };

    pendingTimers.push(setTimeout(() => tryStep(true, false, false), 100));
    pendingTimers.push(setTimeout(() => tryStep(true, true, false), 360));
    pendingTimers.push(setTimeout(() => tryStep(false, false, true), 850));
  }

  function isBottomNavCallsBtn(btn) {
    if (!btn) return false;
    const raw = (
      (btn.textContent || "") + " " +
      (btn.getAttribute("aria-label") || "") + " " +
      (btn.dataset ? (btn.dataset.tab || btn.dataset.key || "") : "") + " " +
      (btn.id || "")
    ).toLowerCase();
    return raw.includes("poł") || raw.includes("call") || raw.includes("rozmow");
  }

  window.addEventListener("click", e => {
    const t = e.target;
    if (!t || !t.closest) return;

    const nav = t.closest("#wak-bottom-nav");
    if (nav) {
      const btn = t.closest('button, [role="button"], a') || t;
      if (isBottomNavCallsBtn(btn)) {
        runCallsTabActivation();
      } else {
        deactivateCallsOverlay();
      }
    }
  }, true);

  const htmlObserver = new MutationObserver(() => {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat") || cl.contains("wak-vsf-open")) {
      if (callsTabWanted || activeHostEl) {
        deactivateCallsOverlay();
      }
    }
  });

  function keepCallsPanelAlive() {
    if (!callsTabWanted) return;
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat") || cl.contains("wak-vsf-open")) {
      deactivateCallsOverlay();
      return;
    }

    const anchor = findCallsAnchorInDom();
    if (!anchor) return;

    const side = document.getElementById("side");
    const sideHiddenInsideHost = !!(
      side &&
      activeHostEl &&
      activeHostEl.contains(side) &&
      !isVisible(side)
    );

    const needRefresh =
      !activeHeaderEl ||
      !activeHeaderEl.isConnected ||
      !activeHostEl ||
      !activeHostEl.isConnected ||
      activeHeaderEl !== anchor.el ||
      !isVisible(activeHostEl) ||
      activeHostEl.classList.contains("wak-pane-hide") ||
      sideHiddenInsideHost;

    if (needRefresh) {
      showCallsView(anchor);
    }
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV6Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (callsTabWanted && activeHostEl && activeHostEl.isConnected) {
        deactivateCallsOverlay();
        const chatsBtn = Array.from(document.querySelectorAll("#wak-bottom-nav button, #wak-bottom-nav [role='button']"))
          .find(b => /czat|chat/i.test((b.textContent || "") + " " + (b.getAttribute("aria-label") || "")));
        if (chatsBtn) {
          try { chatsBtn.click(); } catch (_) {}
        }
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__ctfV6Wrapped = true;
    window.__wakHandleBack = wrapped;
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    hookBack();
    htmlObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"]
    });
    setInterval(keepCallsPanelAlive, 350);
    console.log("[WAk Calls Tab Fix v6] Aktywny!");
  }

  start();
})();
