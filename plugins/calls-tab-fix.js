(() => {
  if (window.__wakCallsTabFixV7) return;
  window.__wakCallsTabFixV7 = true;
  window.__wakCallsTabFixV6 = true;
  window.__wakCallsTabFixV5 = true;
  window.__wakCallsTabFixV4 = true;
  window.__wakCallsTabFixV3 = true;
  window.__wakCallsTabFixV2 = true;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v7-style";
  [
    "wak-calls-tab-fix-v1-style",
    "wak-calls-tab-fix-v2-style",
    "wak-calls-tab-fix-v3-style",
    "wak-calls-tab-fix-v4-style",
    "wak-calls-tab-fix-v5-style",
    "wak-calls-tab-fix-v6-style",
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
      background-color: var(--wak-app-bg, #111b21) !important;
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
  let pendingTimers = [];
  let leaveRetryTimer = 0;

  const savedInlineStyles = new Map();

  const CALL_MATCH_RE = /(połączeni|połącz|rozmow|call|phone|voip|telephone|słuchawk)/i;
  const CALL_EXCLUDE_RE = /(status|kanał|channel|newsletter|społeczno|społ\.|communit|ustawien|setting|profil|profile|czat|chat|archiw|archiv|gwiazd|star|meta\s*ai|nowy|new\s+chat)/i;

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
    if (leaveRetryTimer) {
      clearTimeout(leaveRetryTimer);
      leaveRetryTimer = 0;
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

  function findNativeTabButtonByKind(kind) {
    const rail = findNativeLeftRail();
    const railBtns = listRailButtons(rail);
    if (railBtns.length === 0) return null;

    if (kind === "chats") {
      return railBtns.find(b => /czat|chat/i.test(b.full) && !/nowy|new|archiw|archiv/i.test(b.full)) || null;
    }
    if (kind === "status") {
      return railBtns.find(b => /status/i.test(b.full)) || null;
    }
    if (kind === "channels") {
      return railBtns.find(b => /kanał|channel|newsletter/i.test(b.full)) || null;
    }
    if (kind === "communities") {
      return railBtns.find(b => /społeczno|communit/i.test(b.full)) || null;
    }
    if (kind === "settings") {
      return railBtns.find(b => /ustawien|setting/i.test(b.full)) || null;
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
    let cur = startEl.parentElement;

    for (let i = 0; i < 20 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
      if (cur.classList.contains("wak-workspace")) break;
      if (cur.getAttribute("data-wak-lrf-rail") === "1") break;
      if (cur.querySelector(".wak-workspace")) break;
      if (cur.querySelector("#side")) break;
      if (cur.querySelector("#pane-side")) break;
      if (cur.querySelector("#main")) break;
      if (cur.querySelector('[data-wak-lrf-rail="1"]')) break;
      if (hasDifferentTabHeading(cur)) break;
      best = cur;
    }

    return { el: best };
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
      if (p.id === "app") break;
      p = p.parentElement;
    }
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
    if (paneSide && !hostOrPanel.contains(paneSide)) {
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
        "background-color": "var(--wak-app-bg, #111b21)",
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
      freeSharedAncestors(host);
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
        "background-color": "var(--wak-app-bg, #111b21)",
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
        "background-color": "var(--wak-app-bg, #111b21)",
        "overflow-y": "auto",
        "overflow-x": "hidden",
        "box-sizing": "border-box",
        "z-index": "220"
      };
      if (bcs.display === "none") bodyProps["display"] = "flex";
      applyInlineStyles(mainBody, bodyProps);

      handleSideVisibility(mainBody, bodySibs);
      freeSharedAncestors(headerEl);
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
        "background-color": "var(--wak-app-bg, #111b21)",
        "overflow-y": "auto",
        "overflow-x": "hidden",
        "box-sizing": "border-box",
        "z-index": "220"
      });
      handleSideVisibility(headerEl, []);
      freeSharedAncestors(headerEl);
    }

    return { headerEl, host, bodySibs, mode: nextMode };
  }

  function runCallsTabActivation() {
    clearPendingTimers();
    callsTabWanted = true;

    const rail = findNativeLeftRail();
    const railBtns = listRailButtons(rail);
    const nativeCall = findNativeCallButton(railBtns);

    const tryStep = (allowClick, fullClick) => {
      if (!callsTabWanted) return;

      if (allowClick && nativeCall && nativeCall.btn && !isButtonMarkedActive(nativeCall.btn)) {
        clickElementHard(nativeCall.btn, fullClick);
      }

      const anchor = findCallsAnchorInDom();
      if (anchor) {
        showCallsView(anchor);
        return;
      }

      if (allowClick && nativeCall && nativeCall.btn && fullClick) {
        clickElementHard(nativeCall.btn, true);
      }
    };

    pendingTimers.push(setTimeout(() => tryStep(true, false), 90));
    pendingTimers.push(setTimeout(() => tryStep(true, true), 340));
    pendingTimers.push(setTimeout(() => tryStep(false, false), 750));
  }

  // KLUCZOWA POPRAWKA v7:
  // Rozpoznawanie zakładki na dolnym pasku — NAJPIERW wykluczamy "Społ." / "Społeczności",
  // bo w v6 `"społ.".includes("poł")` zwracało true i kliknięcie "Społ." otwierało Połączenia!
  function getBottomNavTabKind(btn) {
    if (!btn) return "other";
    const raw = (
      (btn.textContent || "") + " " +
      (btn.getAttribute("aria-label") || "") + " " +
      (btn.dataset ? (btn.dataset.tab || btn.dataset.key || "") : "") + " " +
      (btn.id || "")
    ).replace(/\s+/g, " ").trim().toLowerCase();

    if (raw.includes("społ") || raw.includes("communit")) return "communities";
    if (raw.includes("status")) return "status";
    if (raw.includes("kanał") || raw.includes("channel") || raw.includes("newsletter")) return "channels";
    if (raw.includes("czat") || raw.includes("chat")) return "chats";
    if (/(^|\s)ty(\s|$)|ustawien|setting|profil|profile/i.test(raw)) return "settings";
    if (/(^|[^a-ząćęłńóśźż])(poł\.?|połączeni|rozmow|call)/i.test(raw)) return "calls";
    return "other";
  }

  // Bezpiecznik przy wychodzeniu z "Poł." na inną zakładkę (np. Kanały / Społ.):
  // gdyby WhatsApp Web zignorował przełączenie w trakcie doczytywania Połączeń, po 220ms dograj klik w docelowy przycisk.
  function ensureLeftCallsToTab(targetKind) {
    if (!targetKind || targetKind === "calls" || targetKind === "other") return;
    if (leaveRetryTimer) clearTimeout(leaveRetryTimer);
    leaveRetryTimer = setTimeout(() => {
      leaveRetryTimer = 0;
      if (callsTabWanted) return;
      const stillCalls = findCallsAnchorInDom();
      if (!stillCalls || !isVisible(stillCalls.el)) return;
      const targetBtn = findNativeTabButtonByKind(targetKind);
      if (targetBtn && targetBtn.btn && !isButtonMarkedActive(targetBtn.btn)) {
        clickElementHard(targetBtn.btn, false);
      }
    }, 220);
  }

  window.addEventListener("click", e => {
    const t = e.target;
    if (!t || !t.closest) return;

    const nav = t.closest("#wak-bottom-nav");
    if (nav) {
      const btn = t.closest('button, [role="button"], a') || t;
      const kind = getBottomNavTabKind(btn);
      if (kind === "calls") {
        runCallsTabActivation();
      } else {
        const wasOnCalls = callsTabWanted || !!activeHostEl;
        const leave = () => {
          deactivateCallsOverlay();
          if (wasOnCalls) ensureLeftCallsToTab(kind);
        };
        if (wasOnCalls && kind === "settings" && typeof document.startViewTransition === "function") {
          // Pod Połączeniami leży lista czatów. Chowamy je dopiero, gdy przeglądarka trzyma już obraz, inaczej lista mignie.
          callsTabWanted = false;
          clearPendingTimers();
          let gone = false;
          const once = () => { if (gone) return; gone = true; window.removeEventListener("wak-screen", once); if (!callsTabWanted) leave(); };
          window.addEventListener("wak-screen", once);
          setTimeout(once, 260);
        } else leave();
      }
    }
  }, true);

  // === DOTKNIĘCIE ROZMOWY NA LIŚCIE „OSTATNIE” ===
  // W przeglądarce działa tylko mała strzałka przy wierszu (wiadomość, wideo, głosowa, usuń). Na telefonie
  // to samo menu otwiera dotknięcie całego wiersza. Niczego nie wybieramy, więc samo dotknięcie nigdy nie dzwoni.
  const rootEl = document.documentElement, SHEET = "wak-call-sheet";
  /** Menu tego wiersza poznajemy po tym, co w nim jest. Nazwy techniczne bywają też na elementach, które nie są menu. */
  const ITEM = /^(wyślij wiadomość|rozmowa (głosowa|wideo)|połączenie (głosowe|wideo)|send message|message|voice call|video call)$/i;
  function callMenu() {
    let hits = 0;
    for (const el of document.querySelectorAll('li, [role="menuitem"], [role="menu"] *, [data-animate-dropdown-item="true"], [role="application"] [role="button"], [role="application"] span, ul [tabindex]'))
      if (el.childElementCount < 6 && ITEM.test((el.textContent || "").replace(/\s+/g, " ").trim()) && !el.closest("#" + SHEET) && isVisible(el) && ++hits > 1) return true;
    return false;
  }
  let menuAtTouch = false, rowTurn = 0, menuRow = null;
  function callRowOf(target) {
    if (!rootEl.classList.contains("wak-tab-calls") || rootEl.classList.contains("wak-mode-chat") || target.closest('#main, #wak-bottom-nav, [id^="wak-"], [role="menu"], [role="dialog"], input, [contenteditable="true"]')) return null;
    for (let el = target; el && el.id !== "app" && el !== document.body; el = el.parentElement) {
      const r = el.getBoundingClientRect();
      if (r.height > 130) return null;
      if (r.height < 40 || r.width < innerWidth * 0.6) continue;
      const text = (el.innerText || el.textContent || "").replace(/\s+/g, " ");
      // Tylko wpis z historii: rodzaj połączenia pod nazwą. Ulubione mają własne przyciski.
      if (/wychodząc|przychodząc|nieodebran|odrzucon|anulowan|bez odpowiedzi|outgoing|incoming|missed|declined|cancell?ed|no answer/i.test(text)) return el;
    }
    return null;
  }
  /** Strzałka stoi po prawej, pod godziną. Ikonka rodzaju połączenia leży po lewej. */
  function arrowOf(row) {
    const box = row.getBoundingClientRect(), wide = row.closest('[role="listitem"], [role="row"]') || row;
    const pics = Array.from(wide.querySelectorAll('svg, [data-icon], [aria-haspopup]')).filter(el => {
      const r = el.getBoundingClientRect();
      return r.width >= 8 && r.width <= 48 && r.height <= 48 && r.left + r.width / 2 > box.left + box.width * 0.7;
    });
    const pic = pics[pics.length - 1], tap = pic?.closest('button, [role="button"], [aria-haspopup], [tabindex]');
    return pic ? (tap && !tap.contains(row) && tap !== row ? tap : pic.parentElement) : null;
  }
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  async function soon(ms, ok) { for (const end = Date.now() + ms; ;) { const got = ok(); if (got || Date.now() >= end) return got; await pause(50); } }
  /** Pełne dotknięcie, takie jakie wysyła palec: część elementów reaguje na naciśnięcie, a nie na „click”. */
  function press(el) {
    const r = el.getBoundingClientRect(), at = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 };
    const pointer = { ...at, pointerId: 1, pointerType: "touch", isPrimary: true };
    try {
      el.dispatchEvent(new PointerEvent("pointerdown", { ...pointer, buttons: 1 })); el.dispatchEvent(new MouseEvent("mousedown", { ...at, buttons: 1 }));
      el.dispatchEvent(new PointerEvent("pointerup", pointer)); el.dispatchEvent(new MouseEvent("mouseup", at));
    } catch (_) {}
    el.click?.();
  }
  let own = false; // nasze własne kliknięcia nie są dotknięciem wiersza
  function mine(fn) { own = true; try { fn(); } catch (_) {} finally { own = false; } }
  for (const name of ["touchstart", "mousedown"]) window.addEventListener(name, () => { if (!own) menuAtTouch = callMenu(); }, { capture: true, passive: true });
  window.addEventListener("click", e => {
    if (own || !e.target?.closest) return;
    const row = callRowOf(e.target);
    if (!row || arrowOf(row)?.contains(e.target)) return; // strzałka działa sama
    if (menuAtTouch && (!menuRow?.isConnected || menuRow === row)) { menuRow = null; return; } // drugie dotknięcie tego samego wpisu tylko zamyka menu
    menuRow = row;
    openRow(row, ++rowTurn);
  }, true);
  async function openRow(row, turn) {
    const steps = [], stale = () => turn !== rowTurn || !rootEl.classList.contains("wak-tab-calls"), name = nameOf(row);
    const ways = [
      ["klik", () => arrowOf(row)?.click?.()],
      ["dotknięcie", () => { const a = arrowOf(row); if (a) press(a); }],
      ["menu kontekstowe", () => { const r = row.getBoundingClientRect(); row.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, view: window, clientX: r.right - 60, clientY: r.top + r.height / 2, button: 2 })); }]
    ];
    await pause(40);
    if (menuAtTouch) await soon(400, () => !callMenu()); // menu poprzedniego wpisu właśnie się zamyka
    const arrow = await soon(300, () => row.isConnected && arrowOf(row)); // pojawia się dopiero po dotknięciu
    for (const [what, go] of ways) {
      if (stale() || callMenu()) return;
      if (!row.isConnected || !arrow && what !== "menu kontekstowe") { steps.push(what + ": brak strzałki"); continue; }
      mine(go);
      if (await soon(260, callMenu)) { console.log("[WAk Połączenia] menu: " + what); return; }
      steps.push(what + ": nic");
    }
    if (stale()) return;
    console.log("[WAk Połączenia] własne okno; " + steps.join(", "));
    showSheet(name);
  }

  // Gdy menu WhatsAppa nie chce się otworzyć: własne okienko. Dzwoni dopiero przycisk „Zadzwoń”.
  const tidy = v => String(v || "").replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim();
  function nameOf(row) {
    const titled = tidy(row.querySelector("span[title]")?.getAttribute("title"));
    return titled || tidy((row.innerText || row.textContent || "").split("\n").find(v => tidy(v).length > 1)).replace(/\s*\(\d+\)$/, "");
  }
  const say = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  function closeSheet() { const el = document.getElementById(SHEET); el?.remove(); return !!el; }
  function showSheet(name) {
    closeSheet();
    const host = document.createElement("div"), shadow = host.attachShadow({ mode: "open" }), css = document.createElement("style"), back = document.createElement("div"), box = document.createElement("div"), title = document.createElement("h2");
    host.id = SHEET;
    css.textContent = `:host{all:initial}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}.back{position:fixed;inset:0;z-index:2147483646;background:#0008;display:flex;align-items:flex-end;justify-content:center}
      .box{width:100%;max-width:560px;background:#10171c;color:#f1f5f7;border-radius:20px 20px 0 0;padding:14px 14px 18px}h2{margin:2px 4px 12px;font-size:18px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      button{display:flex;align-items:center;gap:14px;width:100%;min-height:54px;margin-top:8px;padding:0 16px;border:0;border-radius:14px;background:#182127;color:#f1f5f7;font-size:16px;text-align:left}button:active{background:#26333c}button:focus-visible{outline:2px solid #7dd3fc}`;
    back.className = "back"; box.className = "box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", name || "Połączenie"); title.textContent = name || "Połączenie";
    box.append(title);
    for (const [kind, text] of [["voice", "📞  Zadzwoń"], ["video", "📹  Rozmowa wideo"], ["chat", "💬  Napisz"]]) {
      const b = document.createElement("button");
      b.type = "button"; b.dataset.act = kind; b.textContent = text;
      b.addEventListener("click", () => { closeSheet(); reach(name, kind); });
      box.append(b);
    }
    back.append(box); shadow.append(css, back);
    back.addEventListener("click", e => { if (e.target === back) closeSheet(); });
    for (const n of ["click", "mousedown", "mouseup", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend"]) host.addEventListener(n, e => e.stopPropagation());
    rootEl.append(host);
  }
  const shownName = () => tidy(document.querySelector("#main header span[title]")?.getAttribute("title"));
  /** Otwiera rozmowę z listy czatów. Dwie osoby o tej samej nazwie albo brak pewności: niczego nie wybiera. */
  async function reach(name, kind) {
    const tab = Array.from(document.querySelectorAll("#wak-bottom-nav button, #wak-bottom-nav [role='button']")).find(b => getBottomNavTabKind(b) === "chats");
    if (!name || !tab) { say("Nie udało się rozpoznać tej osoby"); return; }
    let twins = 0, chat = null;
    try { const all = window.require("WAWebCollections").Chat.getModelsArray().filter(c => tidy(c?.formattedTitle || c?.name) === name); twins = all.length; chat = all[0]; } catch (_) {}
    if (twins > 1) { say("Masz dwie osoby o tej nazwie. Otwórz właściwą w Czatach"); return; }
    tab.click();
    const rows = () => Array.from(document.querySelectorAll('#pane-side span[title]')).filter(el => tidy(el.getAttribute("title")) === name && isVisible(el)).map(el => el.closest('[role="listitem"], [role="row"], [role="gridcell"]')).filter((el, i, a) => el && a.indexOf(el) === i);
    const found = await soon(1500, () => { const list = rows(); return list.length ? list : null; });
    if (found?.length === 1) (found[0].querySelector("span[title]") || found[0]).click();
    else if (chat) try { const cmd = window.require("WAWebCmd")?.Cmd; await (cmd.openChatBottom || cmd.openChatAt).call(cmd, { chat }); } catch (_) {}
    if (!await soon(3000, () => shownName() === name)) { say("Nie znalazłem tej rozmowy na liście. Wyszukaj ją w Czatach"); return; }
    if (kind === "chat") return;
    const wanted = kind === "video" ? /wideo|video/i : /głosow|voice|połącz|zadzwoń|\bcall\b|phone/i;
    const btn = await soon(1500, () => Array.from(document.querySelectorAll('#main header button, #main header [role="button"]')).find(b => {
      const text = [b.getAttribute("aria-label"), b.title, b.querySelector("svg title")?.textContent, ...Array.from(b.querySelectorAll("[data-icon]"), i => i.getAttribute("data-icon"))].join(" ");
      return b.offsetWidth && wanted.test(text) && !(kind === "voice" && /wideo|video/i.test(text));
    }));
    if (shownName() !== name) return;
    if (!btn) { say("W tej rozmowie nie ma przycisku połączenia"); return; }
    if (btn.disabled || btn.getAttribute("aria-disabled") === "true") { if (typeof window.WAk?.offerCalls === "function") window.WAk.offerCalls(); else say("Połączenia są teraz wyłączone"); return; }
    btn.click();
  }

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

  /** Długa nazwa kończyła się w pół litery. Ucina ją element bez wielokropka, więc go dostaje. */
  const fitted = new WeakMap();
  function fitNames() {
    if (!rootEl.classList.contains("wak-tab-calls") || rootEl.classList.contains("wak-mode-chat")) return;
    const host = activeHostEl?.isConnected ? activeHostEl : document.getElementById("app");
    for (const name of Array.from(host?.querySelectorAll('[role="listitem"] span[title], [role="row"] span[title], [role="listitem"] span[dir], [role="button"] span[dir]') || []).slice(0, 120)) {
      if (name.closest("#main, #wak-bottom-nav") || name.querySelector("span[title], span[dir]") || !name.offsetWidth || !name.textContent.trim()) continue;
      const at = name.getBoundingClientRect();
      let edge = Infinity;
      for (let el = name, i = 0; el && i < 6 && el.offsetHeight < 110; el = el.parentElement, i++) if (getComputedStyle(el).overflowX !== "visible") edge = Math.min(edge, el.getBoundingClientRect().right);
      const wide = Math.max(at.width, name.scrollWidth), room = Math.floor(edge - at.left), key = room + "/" + name.textContent;
      if (!(room > 40) || wide <= room + 1 || fitted.get(name) === key) continue;
      fitted.set(name, key);
      for (const [k, v] of Object.entries({ display: "inline-block", "max-width": room + "px", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap", "vertical-align": "bottom" })) name.style.setProperty(k, v, "important");
    }
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV7Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (closeSheet()) return true;
      if (callsTabWanted && activeHostEl && activeHostEl.isConnected) {
        deactivateCallsOverlay();
        const chatsBtn = Array.from(document.querySelectorAll("#wak-bottom-nav button, #wak-bottom-nav [role='button']"))
          .find(b => getBottomNavTabKind(b) === "chats");
        if (chatsBtn) {
          try { chatsBtn.click(); } catch (_) {}
        }
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__ctfV7Wrapped = true;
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
    setInterval(() => { if (document.hidden) return; keepCallsPanelAlive(); fitNames(); }, 350);
    console.log("[WAk Calls Tab Fix v7] Aktywny!");
  }

  start();
})();
