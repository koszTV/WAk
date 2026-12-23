(() => {
  if (window.__wakCallsTabFixV4) return;
  window.__wakCallsTabFixV4 = true;
  window.__wakCallsTabFixV3 = true;
  window.__wakCallsTabFixV2 = true;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v4-style";
  [
    "wak-calls-tab-fix-v1-style",
    "wak-calls-tab-fix-v2-style",
    "wak-calls-tab-fix-v3-style",
    STYLE_ID
  ].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-ctf-panel",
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

    html.wak-ctf-active [data-wak-ctf-anc="1"] {
      display: flex !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      left: 0 !important;
      right: 0 !important;
      margin-left: 0 !important;
      width: 100vw !important;
      min-width: 0 !important;
      max-width: 100vw !important;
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
    }

    html.wak-ctf-active [data-wak-ctf-panel="1"] {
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
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      box-sizing: border-box !important;
      z-index: 600 !important;
    }

    html.wak-ctf-active [data-wak-ctf-panel="1"] > * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-ctf-active [data-wak-ctf-hideside="1"] {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-ctf-on");

  let callsTabWanted = false;
  let activeCallsPanel = null;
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

  function isCallsHeadingEl(h) {
    if (!h || h.nodeType !== 1) return false;
    if (h.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) return false;
    const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    return ht === "połączenia" || ht === "calls";
  }

  // KLUCZOWA POPRAWKA v4:
  // Skoro zaczynamy od prawdziwego nagłówka "Połączenia" / "Calls", NIE odrzucamy kontenera za tekst
  // "Pobierz WhatsApp" / "Pobierz aplikację" / "Status" w jego treści (to właśnie obcinało cały dół panelu w v3!).
  // Zatrzymujemy wspinanie WYŁĄCZNIE na twardych granicach strukturalnych (#side, #main, #pane-side, .wak-workspace, lewy pasek, nagłówek innej zakładki).
  function climbToFullCallsContainer(startEl, app) {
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
    return { panel: best, stopWhy };
  }

  function findCallsPanelInDom() {
    const app = document.getElementById("app");
    if (!app) return null;

    const results = [];
    const seen = new Set();

    // 1. Szukaj dokładnych nagłówków "Połączenia" / "Calls" (h1, h2, h3, span/div w header)
    const headings = app.querySelectorAll("h1, h2, h3, header");
    for (const h of headings) {
      if (h.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) continue;
      const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls")) {
        const res = climbToFullCallsContainer(h, app);
        if (res.panel && res.panel !== h && !seen.has(res.panel)) {
          seen.add(res.panel);
          results.push(res);
        }
      }
    }

    // 2. Zapasowo: gdyby nagłówek "Połączenia" siedział w zwykłym <div>/<span> obok przycisku "Nowa rozmowa"
    if (results.length === 0) {
      const newCallBtns = app.querySelectorAll('[aria-label*="Nowa rozmowa" i], [title*="Nowa rozmowa" i], [aria-label*="New call" i], [title*="New call" i]');
      for (const b of newCallBtns) {
        if (b.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) continue;
        const res = climbToFullCallsContainer(b, app);
        if (res.panel && res.panel !== b && !seen.has(res.panel)) {
          seen.add(res.panel);
          results.push(res);
        }
      }
    }

    if (results.length === 0) return null;

    // Wybierz najbardziej kompletny panel (najwięcej treści, przycisków i dzieci)
    let bestRes = results[0];
    let bestScore = -1;
    for (const r of results) {
      const el = r.panel;
      const txtLen = (el.textContent || "").trim().length;
      const btnCnt = el.querySelectorAll('button, [role="button"], input, [contenteditable="true"]').length;
      const score = txtLen + btnCnt * 35 + el.childElementCount * 10;
      if (score > bestScore) {
        bestScore = score;
        bestRes = r;
      }
    }

    lastStopWhy = bestRes.stopWhy;
    return bestRes.panel;
  }

  function deactivateCallsOverlay() {
    callsTabWanted = false;
    clearPendingTimers();
    activeCallsPanel = null;
    document.documentElement.classList.remove("wak-ctf-active");

    restoreAllInlineStyles();

    [
      "data-wak-ctf-panel",
      "data-wak-ctf-anc",
      "data-wak-ctf-shared",
      "data-wak-ctf-hideside"
    ].forEach(attr => {
      document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
    });
  }

  function showCallsPanel(panel) {
    if (!panel || !panel.isConnected) return 0;

    if (activeCallsPanel && activeCallsPanel !== panel) {
      restoreAllInlineStyles();
      ["data-wak-ctf-panel", "data-wak-ctf-anc", "data-wak-ctf-shared", "data-wak-ctf-hideside"].forEach(attr => {
        document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
      });
    }

    activeCallsPanel = panel;
    document.documentElement.classList.add("wak-ctf-active");

    panel.classList.remove("wak-pane-hide");
    panel.setAttribute("data-wak-ctf-panel", "1");

    applyInlineStyles(panel, {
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
      "overflow-y": "auto",
      "overflow-x": "hidden",
      "box-sizing": "border-box",
      "z-index": "600"
    });

    // Odblokuj ewentualne dzieci wewnątrz panelu, którym mobile-view-v68 nadało .wak-pane-hide
    panel.querySelectorAll(".wak-pane-hide").forEach(el => {
      el.classList.remove("wak-pane-hide");
      applyInlineStyles(el, { "display": "flex", "visibility": "visible", "opacity": "1" });
    });

    let ancFixed = 0;
    let p = panel.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const containsSide = !!p.querySelector("#side, #pane-side");
      const containsMain = !!p.querySelector("#main");
      const isShared = p.id === "app" || p.classList.contains("wak-workspace") || containsSide;

      const cs = getComputedStyle(p);
      const isHidden = cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02 || p.classList.contains("wak-pane-hide");

      if (isShared) {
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
      } else {
        p.classList.remove("wak-pane-hide");
        p.setAttribute("data-wak-ctf-anc", "1");
        applyInlineStyles(p, {
          "display": "flex",
          "opacity": "1",
          "visibility": "visible",
          "pointer-events": "auto",
          "left": "0px",
          "right": "0px",
          "margin-left": "0px",
          "width": "100vw",
          "max-width": "100vw",
          "transform": "none",
          "translate": "none",
          "scale": "none",
          "contain": "none",
          "clip-path": "none",
          "overflow": "visible"
        });
        if (containsMain) {
          const mainEl = document.getElementById("main");
          if (mainEl && !mainEl.contains(panel)) {
            applyInlineStyles(mainEl, { "display": "none", "visibility": "hidden", "pointer-events": "none" });
          }
        }
        ancFixed++;
      }
      if (p.id === "app") break;
      p = p.parentElement;
    }

    const side = document.getElementById("side");
    if (side && !side.contains(panel)) {
      side.setAttribute("data-wak-ctf-hideside", "1");
      applyInlineStyles(side, { "opacity": "0", "visibility": "hidden", "pointer-events": "none" });
    }
    const paneSide = document.getElementById("pane-side");
    if (paneSide && !paneSide.contains(panel)) {
      paneSide.setAttribute("data-wak-ctf-hideside", "1");
      applyInlineStyles(paneSide, { "opacity": "0", "visibility": "hidden", "pointer-events": "none" });
    }

    return ancFixed;
  }

  function buildPanelDebugSummary(panel, nativeCall, ancFixed) {
    const r = panel.getBoundingClientRect();
    const txt = (panel.innerText || panel.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160);
    const btns = Array.from(panel.querySelectorAll('button, [role="button"]'))
      .map(b => getBtnDescriptor(b).label || getBtnDescriptor(b).icon || "?")
      .filter(Boolean)
      .slice(0, 10);

    // Zobacz bezpośrednich sąsiadów panelu w jego rodzicu (gdyby treść siedziała obok, np. obok #side)
    const parentSibs = [];
    if (panel.parentElement) {
      for (const ch of panel.parentElement.children) {
        if (ch === panel || ch.nodeType !== 1) continue;
        if (ch.id === "side" || ch.id === "main" || ch.getAttribute("data-wak-lrf-rail") === "1") continue;
        const cr = ch.getBoundingClientRect();
        const ct = (ch.innerText || ch.textContent || "").replace(/\s+/g, " ").trim().slice(0, 45);
        parentSibs.push(`${ch.tagName}${ch.id ? "#" + ch.id : ""}[${Math.round(cr.width)}x${Math.round(cr.height)} "${ct}"]`);
      }
    }

    // Sprawdź też pozostałe panele w .wak-workspace (np. prawy panel Połączeń z przyciskami)
    const wsSibs = [];
    const ws = document.querySelector(".wak-workspace");
    if (ws) {
      for (const ch of ws.children) {
        if (ch === panel || ch.contains(panel) || panel.contains(ch)) continue;
        if (ch.id === "side" || ch.id === "main" || ch.getAttribute("data-wak-lrf-rail") === "1") continue;
        const cr = ch.getBoundingClientRect();
        const ct = (ch.innerText || ch.textContent || "").replace(/\s+/g, " ").trim().slice(0, 50);
        if (ct) wsSibs.push(`${ch.tagName}[${Math.round(cr.width)}x${Math.round(cr.height)} "${ct}"]`);
      }
    }

    return {
      rect: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      ancFixed,
      stopWhy: lastStopWhy,
      kids: panel.childElementCount,
      nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
      text: txt || "(pusto)",
      btns,
      parentSibs: parentSibs.slice(0, 4),
      wsSibs: wsSibs.slice(0, 4)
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

      const panel = findCallsPanelInDom();
      if (panel) {
        const ancFixed = showCallsPanel(panel);
        const pr = panel.getBoundingClientRect();

        if ((pr.width >= 200 && pr.height >= 200) || logFinal) {
          if (!loggedDone) {
            loggedDone = true;
            // Poczekaj 500ms aż React dorysuje listę połączeń / treść panelu po lazy-loadzie
            pendingTimers.push(setTimeout(() => {
              if (!callsTabWanted) return;
              const fresh = findCallsPanelInDom() || panel;
              const af = showCallsPanel(fresh);
              console.log("[WAk Calls Tab Fix v4] OK:", buildPanelDebugSummary(fresh, nativeCall, af));
            }, 500));
          }
          return;
        }
      }

      if (allowClick && nativeCall && nativeCall.btn && fullClick) {
        clickElementHard(nativeCall.btn, true);
      }

      if (logFinal && !loggedDone) {
        loggedDone = true;
        console.log("[WAk Calls Tab Fix v4] BRAK PANELU:", {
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
      return;
    }

    if (t.closest("#pane-side")) {
      deactivateCallsOverlay();
    }
  }, true);

  const htmlObserver = new MutationObserver(() => {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat") || cl.contains("wak-vsf-open")) {
      if (callsTabWanted || activeCallsPanel) {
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

    const fresh = findCallsPanelInDom();
    const target = fresh || activeCallsPanel;
    if (target && target.isConnected) {
      const r = target.getBoundingClientRect();
      if (
        target !== activeCallsPanel ||
        target.classList.contains("wak-pane-hide") ||
        !isVisible(target) ||
        r.left > 4 ||
        r.width < (window.innerWidth || 384) - 16
      ) {
        showCallsPanel(target);
      }
    }
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV4Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (callsTabWanted && activeCallsPanel && activeCallsPanel.isConnected) {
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
    wrapped.__ctfV4Wrapped = true;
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
    setInterval(keepCallsPanelAlive, 400);
    console.log("[WAk Calls Tab Fix v4] Aktywny!");
  }

  start();
})();
