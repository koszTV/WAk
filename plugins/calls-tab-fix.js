(() => {
  if (window.__wakCallsTabFixV3) return;
  window.__wakCallsTabFixV3 = true;
  window.__wakCallsTabFixV2 = true;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v3-style";
  ["wak-calls-tab-fix-v1-style", "wak-calls-tab-fix-v2-style", STYLE_ID].forEach(id => {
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
    /* Nie zależymy od klasy .wak-v62 — wystarczy nasza własna klasa html.wak-ctf-active (zdejmowana od razu w czacie i edytorze) */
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
  let pendingTimers = [];
  let lastTriggerAt = 0;

  // Zapamiętane oryginalne style inline — przywracane 1:1 po wyjściu z zakładki Połączenia
  const savedInlineStyles = new Map();

  const CALL_MATCH_RE = /(połączeni|połącz|rozmow|call|phone|voip|telephone|słuchawk)/i;
  const CALL_EXCLUDE_RE = /(status|kanał|channel|newsletter|społeczno|communit|ustawien|setting|profil|profile|czat|chat|archiw|archiv|gwiazd|star|meta\s*ai|nowy|new\s+chat)/i;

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

  // Odrzucaj TYLKO ekran powitalny "Pobierz WhatsApp" i nagłówki innych zakładek —
  // NIE odrzucaj "pełne szyfrowanie", bo zakładka Połączenia ma na dole napis o pełnym szyfrowaniu rozmów!
  function isOtherTabPanelText(txt) {
    const low = txt.toLowerCase();
    return (
      low.includes("pobierz whatsapp") ||
      low.includes("download whatsapp") ||
      low.includes("pobierz aplikację") ||
      low.startsWith("status") ||
      low.startsWith("kanały") ||
      low.startsWith("channels") ||
      low.startsWith("społeczności") ||
      low.startsWith("communities") ||
      low.startsWith("ustawienia") ||
      low.startsWith("settings") ||
      low.startsWith("profil") ||
      low.startsWith("profile")
    );
  }

  function looksLikeCallsHeading(h) {
    if (!h || h.nodeType !== 1) return false;
    if (h.closest("#main, #side, #pane-side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) return false;
    const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    return ht === "połączenia" || ht === "calls";
  }

  function looksLikeCallsPanel(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.id === "side" || el.id === "main" || el.id === "pane-side") return false;
    if (el.closest("#main, #side, #wak-bottom-nav, #wak-con-panel, #wak-fabs-wrap, #wak-calls-fab")) return false;
    if (el.getAttribute("data-wak-lrf-rail") === "1") return false;
    if (el.querySelector("#main, #side, #pane-side, .wak-workspace, [data-wak-lrf-rail='1']")) return false;

    const txt = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.length < 4) return false;
    if (isOtherTabPanelText(txt)) return false;

    const low = txt.toLowerCase();
    const hasHeading = Array.from(el.querySelectorAll("h1, h2, h3, header")).some(h => {
      const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      return ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls");
    });
    if (hasHeading) return true;

    return (
      low.includes("utwórz link do rozmowy") ||
      low.includes("create call link") ||
      low.includes("historia połączeń") ||
      low.includes("call history") ||
      low.includes("ostatnie połączenia") ||
      low.includes("recent calls") ||
      low.includes("brak połączeń") ||
      low.includes("no recent calls") ||
      low.includes("nowa rozmowa") ||
      low.includes("start a new call")
    );
  }

  // Wspnij się OD nagłówka "Połączenia" do CAŁEGO kontenera panelu Połączeń (zatrzymaj się dopiero tuż pod .wak-workspace lub przed wspólnym rodzicem #side/#main!)
  function climbToFullCallsContainer(startEl, app) {
    let best = startEl;
    let cur = startEl.parentElement;
    for (let i = 0; i < 16 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
      if (cur.classList.contains("wak-workspace")) break;
      if (cur.querySelector("#side, #main, #pane-side, .wak-workspace, [data-wak-lrf-rail='1']")) break;
      if (cur.getAttribute("data-wak-lrf-rail") === "1") break;
      const txt = (cur.innerText || cur.textContent || "").replace(/\s+/g, " ").trim();
      if (isOtherTabPanelText(txt)) break;
      best = cur;
    }
    return best;
  }

  function findCallsPanelInDom() {
    const app = document.getElementById("app");
    if (!app) return null;

    const candidates = new Set();

    // 1. Najpewniejsze: zacznij od nagłówka h1/h2/h3 "Połączenia" / "Calls" i wespnij się do całego panelu
    const headings = app.querySelectorAll("h1, h2, h3, header");
    for (const h of headings) {
      if (h.closest("#main, #side, #wak-bottom-nav, #wak-con-panel, [data-wak-lrf-rail='1']")) continue;
      const ht = (h.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
      if (ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls")) {
        const full = climbToFullCallsContainer(h, app);
        if (full && full !== h && looksLikeCallsPanel(full)) {
          candidates.add(full);
        }
      }
    }

    // 2. Zapasowo: przeszukaj bezpośrednich potomków .wak-workspace
    const ws = app.querySelector(".wak-workspace");
    if (ws) {
      for (const ch of ws.children) {
        if (ch.nodeType !== 1) continue;
        if (ch.id === "side" || ch.id === "main" || ch.getAttribute("data-wak-lrf-rail") === "1") continue;
        if (looksLikeCallsPanel(ch)) {
          candidates.add(climbToFullCallsContainer(ch, app));
        }
      }
    }

    if (candidates.size === 0) return null;

    // Preferuj najwyższy (najbardziej kompletny) kontener z największą liczbą przycisków i tekstu
    let best = null;
    let bestScore = -1;
    candidates.forEach(el => {
      const txtLen = (el.textContent || "").trim().length;
      const btnCnt = el.querySelectorAll('button, [role="button"], input, [contenteditable="true"]').length;
      const score = txtLen + btnCnt * 30;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    });
    return best;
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

    // Jeśli przełączamy się na nowy (pełniejszy) kontener, najpierw posprzątaj stare znaczniki i style inline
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

    // Inline !important na samym panelu — przebija WSZYSTKIE arkusze CSS (w tym mobile-view-v68 i WA Web!)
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

    // Zdejmij .wak-pane-hide z dzieci wewnątrz panelu Połączeń
    panel.querySelectorAll(".wak-pane-hide").forEach(el => {
      el.classList.remove("wak-pane-hide");
      applyInlineStyles(el, { "display": "flex", "visibility": "visible", "opacity": "1" });
    });

    // Przejdź przez wszystkich przodków do #app: jeśli którykolwiek ma display:none lub containing block -> odblokuj inline !important!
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
        // Jeśli ten wrapper przy okazji zawierał też ukryte #main (a nie jesteśmy w czacie), trzymaj samo #main ukryte!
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

    // Schowaj #side i #pane-side przez inline !important (o ile nasz panel nie siedzi w środku!)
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
    const cs = getComputedStyle(panel);
    const txt = (panel.innerText || panel.textContent || "").replace(/\s+/g, " ").trim().slice(0, 120);
    const btns = Array.from(panel.querySelectorAll('button, [role="button"]'))
      .map(b => getBtnDescriptor(b).label || getBtnDescriptor(b).icon || "?")
      .filter(Boolean)
      .slice(0, 8);

    const side = document.getElementById("side");
    const sideInfo = side
      ? `op=${getComputedStyle(side).opacity},v=${getComputedStyle(side).visibility},d=${getComputedStyle(side).display}`
      : "NO_SIDE";

    const out = {
      rect: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      d: cs.display,
      ancFixed,
      side: sideInfo,
      htmlCls: document.documentElement.className,
      nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
      text: txt || "(pusto)",
      btns
    };

    // Jeśli mimo inline !important wymiar jest nadal podejrzanie mały, pokaż który przodek dalej go blokuje
    if (r.width < 50 || r.height < 50) {
      const chain = [];
      let c = panel;
      for (let i = 0; i < 16 && c && c !== document.body; i++, c = c.parentElement) {
        const cr = c.getBoundingClientRect();
        const ccs = getComputedStyle(c);
        if (ccs.display === "none" || cr.width < 50 || cr.height < 50 || i < 3) {
          chain.push(`${i}:${c.tagName}${c.id ? "#" + c.id : ""}[d=${ccs.display},pos=${ccs.position},${Math.round(cr.width)}x${Math.round(cr.height)}]`);
        }
      }
      out.chain = chain.slice(0, 8);
    }

    return out;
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

      // Jeśli natywny przycisk Połączeń nie jest jeszcze zaznaczony jako aktywny -> najpierw go kliknij!
      if (allowClick && nativeCall && nativeCall.btn && !isButtonMarkedActive(nativeCall.btn)) {
        clickElementHard(nativeCall.btn, fullClick);
      }

      const panel = findCallsPanelInDom();
      if (panel) {
        const ancFixed = showCallsPanel(panel);
        const pr = panel.getBoundingClientRect();

        // Jeśli panel już się dobrze otworzył (ma szerokość) albo to już ostatni krok -> zaloguj stan
        if ((pr.width >= 200 && pr.height >= 200) || logFinal) {
          if (!loggedDone) {
            loggedDone = true;
            pendingTimers.push(setTimeout(() => {
              if (!callsTabWanted) return;
              const fresh = findCallsPanelInDom() || panel;
              const af = showCallsPanel(fresh);
              console.log("[WAk Calls Tab Fix v3] OK:", buildPanelDebugSummary(fresh, nativeCall, af));
            }, 300));
          }
          return;
        }
      }

      if (allowClick && nativeCall && nativeCall.btn && fullClick) {
        clickElementHard(nativeCall.btn, true);
      }

      if (logFinal && !loggedDone) {
        loggedDone = true;
        const ws = document.querySelector(".wak-workspace");
        const kids = ws
          ? Array.from(ws.children).map(c => {
              const r = c.getBoundingClientRect();
              const t = (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 35);
              return `${c.tagName}${c.id ? "#" + c.id : ""}[${Math.round(r.left)},${Math.round(r.width)}x${Math.round(r.height)} "${t}"]`;
            })
          : ["NO_WS"];
        console.log("[WAk Calls Tab Fix v3] BRAK PANELU:", {
          htmlCls: document.documentElement.className,
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
          kids
        });
      }
    };

    pendingTimers.push(setTimeout(() => tryStep(true, false, false), 90));
    pendingTimers.push(setTimeout(() => tryStep(true, true, false), 340));
    pendingTimers.push(setTimeout(() => tryStep(false, false, true), 780));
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
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV3Wrapped) return;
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
    wrapped.__ctfV3Wrapped = true;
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
    console.log("[WAk Calls Tab Fix v3] Aktywny!");
  }

  start();
})();
