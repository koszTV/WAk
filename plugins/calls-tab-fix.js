(() => {
  if (window.__wakCallsTabFixV2) return;
  window.__wakCallsTabFixV2 = true;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v2-style";
  ["wak-calls-tab-fix-v1-style", STYLE_ID].forEach(id => {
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
    /* Wspólny przodek (np. .wak-workspace): złam tylko containing block, żeby position:fixed uciekł na pełne 0..100vw */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-shared="1"] {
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

    /* Własne wrappery panelu Połączeń (poza #main/#side): zdejmij ucinanie, przesunięcie 64px i wąskie 204px! */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-anc="1"] {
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

    /* Główny panel zakładki Połączenia: pełne 0 -> 100vw, od góry do dolnego paska (56px) */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-panel="1"] {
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
      height: auto !important;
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

    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-panel="1"] > * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    /* Mocny selektor z ID #side / #pane-side (przebija mobile-view-v68.js), żeby lista czatów nie prześwitywała */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) #side[data-wak-ctf-hideside="1"],
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) #pane-side[data-wak-ctf-hideside="1"] {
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

  const CALL_MATCH_RE = /(połączeni|połącz|rozmow|call|phone|voip|telephone|słuchawk)/i;
  const CALL_EXCLUDE_RE = /(status|kanał|channel|newsletter|społeczno|communit|ustawien|setting|profil|profile|czat|chat|archiw|archiv|gwiazd|star|meta\s*ai|nowy|new\s+chat)/i;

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

  function isOtherTabPanelText(txt) {
    const low = txt.toLowerCase();
    return (
      low.includes("pobierz whatsapp") ||
      low.includes("download whatsapp") ||
      low.includes("pełne szyfrowanie") ||
      low.includes("end-to-end encrypted") ||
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

  function looksLikeCallsPanel(el) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (el.id === "side" || el.id === "main" || el.id === "pane-side") return false;
    if (el.closest("#main, #side, #wak-bottom-nav, #wak-con-panel, #wak-fabs-wrap, #wak-calls-fab")) return false;
    if (el.getAttribute("data-wak-lrf-rail") === "1") return false;
    if (el.querySelector("#main, #side, #pane-side, .wak-workspace")) return false;

    const txt = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.length < 4) return false;
    if (isOtherTabPanelText(txt)) return false;

    const low = txt.toLowerCase();
    const hasHeading = Array.from(el.querySelectorAll("h1, h2, header")).some(h => {
      const ht = (h.textContent || "").trim().toLowerCase();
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
      low.includes("rozpocznij nowe połączenie") ||
      low.includes("start a new call")
    );
  }

  function climbToFullCallsContainer(startEl, app) {
    let best = startEl;
    let cur = startEl.parentElement;
    for (let i = 0; i < 10 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
      if (cur.classList.contains("wak-workspace")) break;
      if (cur.querySelector("#side, #main, #pane-side, .wak-workspace")) break;
      if (cur.getAttribute("data-wak-lrf-rail") === "1") break;
      if (cur.querySelector('[data-wak-lrf-rail="1"]')) break;
      if (looksLikeCallsPanel(cur)) {
        best = cur;
      }
    }
    return best;
  }

  function findCallsPanelInDom() {
    const app = document.getElementById("app");
    if (!app) return null;

    const candidates = new Set();

    // 1. Szukaj po nagłówkach "Połączenia" / "Calls" i wspinaj się do pełnego kontenera
    const headings = app.querySelectorAll("h1, h2, header");
    for (const h of headings) {
      if (h.closest("#main, #side, #wak-bottom-nav, #wak-con-panel")) continue;
      if (h.closest('[data-wak-lrf-rail="1"]')) continue;
      const ht = (h.textContent || "").trim().toLowerCase();
      if (ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls")) {
        const full = climbToFullCallsContainer(h.parentElement || h, app);
        if (full && looksLikeCallsPanel(full)) candidates.add(full);
      }
    }

    // 2. Sprawdź też dzieci .wak-workspace (do głębokości 3)
    const ws = app.querySelector(".wak-workspace");
    if (ws) {
      const q = [[ws, 0]];
      while (q.length > 0) {
        const [node, d] = q.shift();
        for (const ch of node.children) {
          if (ch.nodeType !== 1) continue;
          if (ch.id === "side" || ch.id === "main" || ch.getAttribute("data-wak-lrf-rail") === "1") continue;
          if (looksLikeCallsPanel(ch)) {
            candidates.add(climbToFullCallsContainer(ch, app));
          } else if (d < 2) {
            q.push([ch, d + 1]);
          }
        }
      }
    }

    if (candidates.size === 0) return null;

    // Wybierz najbardziej kompletny kontener (najwięcej treści/przycisków, ale zawsze poza #side/#main)
    let best = null;
    let bestScore = -1;
    candidates.forEach(el => {
      const txtLen = (el.innerText || el.textContent || "").trim().length;
      const btnCnt = el.querySelectorAll('button, [role="button"], input, [contenteditable="true"]').length;
      const score = txtLen + btnCnt * 25;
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
    activeCallsPanel = panel;

    panel.classList.remove("wak-pane-hide");
    panel.setAttribute("data-wak-ctf-panel", "1");

    // Zdejmij .wak-pane-hide z ewentualnych dzieci wewnątrz panelu Połączeń
    panel.querySelectorAll(".wak-pane-hide").forEach(el => el.classList.remove("wak-pane-hide"));

    // Przejdź przez WSZYSTKICH przodków aż do document.body i rozbij każdy containing block / overflow:hidden!
    let ancFixed = 0;
    let p = panel.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      const isShared =
        p.id === "app" ||
        p.classList.contains("wak-workspace") ||
        !!p.querySelector("#side, #main, #pane-side");

      if (isShared) {
        if (p.getAttribute("data-wak-ctf-shared") !== "1") {
          p.setAttribute("data-wak-ctf-shared", "1");
        }
        ancFixed++;
      } else {
        p.classList.remove("wak-pane-hide");
        if (p.getAttribute("data-wak-ctf-anc") !== "1") {
          p.setAttribute("data-wak-ctf-anc", "1");
        }
        ancFixed++;
      }
      if (p.id === "app") break;
      p = p.parentElement;
    }

    const side = document.getElementById("side");
    if (side) side.setAttribute("data-wak-ctf-hideside", "1");
    const paneSide = document.getElementById("pane-side");
    if (paneSide) paneSide.setAttribute("data-wak-ctf-hideside", "1");

    document.documentElement.classList.add("wak-ctf-active");
    return ancFixed;
  }

  function buildPanelDebugSummary(panel, nativeCall, ancFixed) {
    const r = panel.getBoundingClientRect();
    const txt = (panel.innerText || panel.textContent || "").replace(/\s+/g, " ").trim().slice(0, 140);
    const btns = Array.from(panel.querySelectorAll('button, [role="button"]'))
      .map(b => getBtnDescriptor(b).label || getBtnDescriptor(b).icon || "?")
      .filter(Boolean)
      .slice(0, 8);

    // Sprawdź czy w .wak-workspace istnieje osobny panel (np. prawa połowa desktopowego ekranu Połączeń)
    const otherPanes = [];
    const ws = document.querySelector(".wak-workspace");
    if (ws) {
      for (const ch of ws.children) {
        if (ch === panel || ch.contains(panel) || panel.contains(ch)) continue;
        if (ch.id === "side" || ch.id === "main" || ch.getAttribute("data-wak-lrf-rail") === "1") continue;
        const ct = (ch.innerText || ch.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
        if (ct) {
          const cr = ch.getBoundingClientRect();
          otherPanes.push(`${ch.tagName}[${Math.round(cr.left)},${Math.round(cr.width)}x${Math.round(cr.height)} "${ct}"]`);
        }
      }
    }

    return {
      rect: `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`,
      ancFixed,
      nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
      text: txt || "(pusto)",
      btns,
      otherPanes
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

    const tryOpen = (allowClick, fullClick, logFinal) => {
      if (!callsTabWanted) return;
      const panel = findCallsPanelInDom();
      if (panel) {
        const ancFixed = showCallsPanel(panel);
        if (!loggedDone) {
          loggedDone = true;
          clearPendingTimers();
          // Zaloguj po krótkim opóźnieniu (350ms), żeby React zdążył dorysować listę połączeń w środku panelu
          pendingTimers.push(setTimeout(() => {
            if (!callsTabWanted) return;
            const fresh = findCallsPanelInDom() || panel;
            const af = showCallsPanel(fresh);
            console.log("[WAk Calls Tab Fix v2] OK:", buildPanelDebugSummary(fresh, nativeCall, af));
          }, 350));
        }
        return;
      }

      if (allowClick && nativeCall && nativeCall.btn) {
        if (fullClick || !isButtonMarkedActive(nativeCall.btn)) {
          clickElementHard(nativeCall.btn, fullClick);
        }
      }

      if (logFinal && !loggedDone) {
        const ws = document.querySelector(".wak-workspace");
        const kids = ws
          ? Array.from(ws.children).map(c => {
              const r = c.getBoundingClientRect();
              const t = (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 35);
              return `${c.tagName}${c.id ? "#" + c.id : ""}[${Math.round(r.left)},${Math.round(r.width)}x${Math.round(r.height)} "${t}"]`;
            })
          : ["NO_WS"];
        console.log("[WAk Calls Tab Fix v2] BRAK PANELU:", {
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK",
          kids
        });
      }
    };

    pendingTimers.push(setTimeout(() => tryOpen(true, false, false), 90));
    pendingTimers.push(setTimeout(() => tryOpen(true, true, false), 340));
    pendingTimers.push(setTimeout(() => tryOpen(false, false, true), 780));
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
    if (activeCallsPanel && activeCallsPanel.isConnected) {
      const r = activeCallsPanel.getBoundingClientRect();
      if (
        activeCallsPanel.classList.contains("wak-pane-hide") ||
        !isVisible(activeCallsPanel) ||
        r.left > 4 ||
        r.width < (window.innerWidth || 384) - 16
      ) {
        showCallsPanel(activeCallsPanel);
      }
    } else if (Date.now() - lastTriggerAt < 3000) {
      const panel = findCallsPanelInDom();
      if (panel) showCallsPanel(panel);
    }
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV2Wrapped) return;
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
    wrapped.__ctfV2Wrapped = true;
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
    console.log("[WAk Calls Tab Fix v2] Aktywny!");
  }

  start();
})();
