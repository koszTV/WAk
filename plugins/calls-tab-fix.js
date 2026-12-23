(() => {
  if (window.__wakCallsTabFixV1) return;
  window.__wakCallsTabFixV1 = true;

  const STYLE_ID = "wak-calls-tab-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  [
    "data-wak-ctf-panel",
    "data-wak-ctf-hideside",
    "data-wak-ctf-anc"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Przodkowie panelu Połączeń (poza #main) — nie mogą go ukrywać ani ucinać */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-anc="1"] {
      display: flex !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      left: 0 !important;
      width: 100vw !important;
      max-width: 100vw !important;
      overflow: visible !important;
    }

    /* Sam panel zakładki Połączenia na pełną szerokość ekranu, nad #side, ale POD dolnym paskiem nawigacji */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-panel="1"] {
      display: flex !important;
      flex-direction: column !important;
      position: fixed !important;
      left: 0 !important;
      top: 0 !important;
      right: 0 !important;
      bottom: 56px !important;
      width: 100vw !important;
      max-width: 100vw !important;
      height: auto !important;
      margin: 0 !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
      background-color: #111b21 !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      box-sizing: border-box !important;
      z-index: 260 !important;
    }

    /* Ukryj listę czatów #side TYLKO wtedy, gdy znaleźliśmy i pokazaliśmy prawdziwy panel Połączeń */
    html.wak-v62.wak-ctf-on.wak-ctf-active:not(.wak-mode-chat):not(.wak-vsf-open) [data-wak-ctf-hideside="1"] {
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
    // 1. Pasek wykryty już przez left-rail-fix.js
    const lrfRail = document.querySelector('[data-wak-lrf-rail="1"]');
    if (lrfRail && lrfRail.querySelector('button, [role="button"]')) return lrfRail;

    const app = document.getElementById("app");
    if (!app) return null;

    // 2. <header> lub <nav> poza #main i #side, które ma ikony zakładek
    const headers = app.querySelectorAll("header, nav");
    for (const h of headers) {
      if (h.closest("#main, #side, #wak-bottom-nav, #wak-con-panel")) continue;
      const btns = h.querySelectorAll('button, [role="button"]');
      if (btns.length >= 3) return h;
    }

    // 3. Zapasowo: znajdź natywny przycisk Status / Kanały / Społeczności i cofnij się do jego kontenera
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
    const nodes = rail.querySelectorAll('button, [role="button"]');
    for (const btn of nodes) {
      if (seen.has(btn)) continue;
      seen.add(btn);
      const d = getBtnDescriptor(btn);
      out.push({ btn, ...d });
    }
    return out;
  }

  function findNativeCallButton(railBtns) {
    // Najpierw szukaj po etykiecie / ikonie pasującej do Połączeń i wykluczającej inne zakładki
    for (const item of railBtns) {
      if (CALL_MATCH_RE.test(item.full) && !CALL_EXCLUDE_RE.test(item.full)) {
        return item;
      }
    }
    // Drugi przebieg: szukaj w całym #app poza #main, #side i #wak-bottom-nav (np. gdy przycisk siedzi poza <header>)
    const app = document.getElementById("app");
    if (!app) return null;
    const extra = app.querySelectorAll('button, [role="button"]');
    for (const btn of extra) {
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
    if (icon.includes("filled") || icon.includes("active")) return true;
    return false;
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

    const hasCallsKeywords =
      low.includes("utwórz link do rozmowy") ||
      low.includes("create call link") ||
      low.includes("historia połączeń") ||
      low.includes("call history") ||
      low.includes("ostatnie połączenia") ||
      low.includes("recent calls") ||
      low.includes("brak połączeń") ||
      low.includes("no recent calls") ||
      low.includes("rozpocznij nowe połączenie") ||
      low.includes("start a new call");

    return hasCallsKeywords;
  }

  function findCallsPanelInDom() {
    const app = document.getElementById("app");
    if (!app) return null;

    // 1. Najpierw sprawdź bezpośrednie panele w .wak-workspace (nawet ukryte przez .wak-pane-hide!)
    const ws = app.querySelector(".wak-workspace");
    if (ws) {
      for (const ch of ws.children) {
        if (looksLikeCallsPanel(ch)) return ch;
        for (const sub of ch.children) {
          if (looksLikeCallsPanel(sub)) return sub;
        }
      }
    }

    // 2. Szukaj po nagłówkach h1 / h2 "Połączenia" / "Calls" w całym #app
    const headings = app.querySelectorAll("h1, h2, header");
    for (const h of headings) {
      if (h.closest("#main, #side, #wak-bottom-nav, #wak-con-panel")) continue;
      const ht = (h.textContent || "").trim().toLowerCase();
      if (ht === "połączenia" || ht === "calls" || ht.startsWith("połączenia") || ht.startsWith("calls")) {
        // Wspnij się do głównego panelu (bezpośrednio pod .wak-workspace lub przed #app)
        let cur = h.parentElement;
        let best = h.parentElement;
        for (let i = 0; i < 8 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
          if (cur.classList.contains("wak-workspace") || cur.querySelector("#side, #main")) break;
          best = cur;
        }
        if (best && looksLikeCallsPanel(best)) return best;
      }
    }

    return null;
  }

  function deactivateCallsOverlay() {
    callsTabWanted = false;
    clearPendingTimers();
    activeCallsPanel = null;
    document.documentElement.classList.remove("wak-ctf-active");

    document.querySelectorAll('[data-wak-ctf-panel="1"]').forEach(el => {
      el.removeAttribute("data-wak-ctf-panel");
    });
    document.querySelectorAll('[data-wak-ctf-anc="1"]').forEach(el => {
      el.removeAttribute("data-wak-ctf-anc");
    });
    document.querySelectorAll('[data-wak-ctf-hideside="1"]').forEach(el => {
      el.removeAttribute("data-wak-ctf-hideside");
    });
  }

  function showCallsPanel(panel) {
    if (!panel || !panel.isConnected) return false;
    activeCallsPanel = panel;

    panel.classList.remove("wak-pane-hide");
    panel.setAttribute("data-wak-ctf-panel", "1");

    // Odblokuj ewentualne .wak-pane-hide na przodkach panelu do .wak-workspace
    let p = panel.parentElement;
    while (p && p !== document.body && p.id !== "app") {
      if (p.classList.contains("wak-workspace")) break;
      if (p.classList.contains("wak-pane-hide")) {
        p.classList.remove("wak-pane-hide");
        p.setAttribute("data-wak-ctf-anc", "1");
      }
      p = p.parentElement;
    }

    const side = document.getElementById("side");
    if (side) side.setAttribute("data-wak-ctf-hideside", "1");

    document.documentElement.classList.add("wak-ctf-active");
    return true;
  }

  function snapshotWorkspaceForLog() {
    const ws = document.querySelector(".wak-workspace");
    const kids = ws
      ? Array.from(ws.children).map(c => {
          const cs = getComputedStyle(c);
          const r = c.getBoundingClientRect();
          const txt = (c.innerText || c.textContent || "").replace(/\s+/g, " ").trim().slice(0, 26);
          return `${c.tagName}${c.id ? "#" + c.id : ""}[d=${cs.display},hide=${c.classList.contains("wak-pane-hide") ? 1 : 0},${Math.round(r.width)}x${Math.round(r.height)} "${txt}"]`;
        })
      : ["NO_WS"];
    const headings = Array.from(document.querySelectorAll("#app h1, #app h2"))
      .filter(h => !h.closest("#wak-con-panel"))
      .map(h => (h.textContent || "").trim())
      .filter(Boolean)
      .slice(0, 8);
    return { kids, headings };
  }

  function runCallsTabActivation() {
    clearPendingTimers();
    callsTabWanted = true;
    lastTriggerAt = Date.now();

    const rail = findNativeLeftRail();
    const railBtns = listRailButtons(rail);
    const nativeCall = findNativeCallButton(railBtns);

    // Krok 1 (po 90ms — gdy mobile-view-v68 skończy własny klik)
    pendingTimers.push(setTimeout(() => {
      if (!callsTabWanted) return;
      let panel = findCallsPanelInDom();
      if (panel) {
        showCallsPanel(panel);
        console.log("[WAk Calls Tab Fix v1] Panel Połączeń OTWARTY (bez dodatkowego kliku).", {
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK"
        });
        return;
      }

      if (nativeCall && nativeCall.btn) {
        if (!isButtonMarkedActive(nativeCall.btn)) {
          clickElementHard(nativeCall.btn, false);
        }
      }
    }, 90));

    // Krok 2 (po 340ms — sprawdź czy panel się pojawił, jeśli nie -> mocniejszy klik pointer+mouse)
    pendingTimers.push(setTimeout(() => {
      if (!callsTabWanted) return;
      let panel = findCallsPanelInDom();
      if (panel) {
        showCallsPanel(panel);
        console.log("[WAk Calls Tab Fix v1] Panel Połączeń OTWARTY po kliku w lewy pasek.", {
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK"
        });
        return;
      }
      if (nativeCall && nativeCall.btn) {
        clickElementHard(nativeCall.btn, true);
      }
    }, 340));

    // Krok 3 (po 750ms — ostateczne sprawdzenie + czytelny raport do Mini Konsoli)
    pendingTimers.push(setTimeout(() => {
      if (!callsTabWanted) return;
      const panel = findCallsPanelInDom();
      if (panel) {
        showCallsPanel(panel);
        const r = panel.getBoundingClientRect();
        console.log("[WAk Calls Tab Fix v1] OK — panel Połączeń widoczny:", {
          size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          nativeBtn: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK"
        });
      } else {
        const snap = snapshotWorkspaceForLog();
        const navBtns = Array.from(document.querySelectorAll("#wak-bottom-nav button, #wak-bottom-nav [role='button']"))
          .map(b => (b.textContent || b.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim());
        console.log("[WAk Calls Tab Fix v1] RAPORT (brak panelu Połączeń):", {
          przyciski_lewego_paska: railBtns.map(b => `${b.label || "?"}|${b.icon || "-"}`),
          znaleziony_przycisk_polaczen: nativeCall ? `${nativeCall.label}|${nativeCall.icon}` : "BRAK_W_WA_WEB",
          dolny_pasek: navBtns,
          naglowki_na_ekranie: snap.headings,
          panele_workspace: snap.kids
        });
      }
    }, 750));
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

    // Jeśli użytkownik kliknął konkretny czat / kontakt -> zamknij nakładkę Połączeń
    if (t.closest("#pane-side")) {
      deactivateCallsOverlay();
    }
  }, true);

  // Obserwuj przejście w tryb czatu lub edytora mediów -> wtedy zawsze zdejmuj nakładkę
  const htmlObserver = new MutationObserver(() => {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat") || cl.contains("wak-vsf-open")) {
      if (callsTabWanted || activeCallsPanel) {
        deactivateCallsOverlay();
      }
    }
  });

  // Pilnuj, żeby mobile-view-v68 w swoim interwale nie nałożyło z powrotem .wak-pane-hide na nasz panel Połączeń
  function keepCallsPanelAlive() {
    if (!callsTabWanted) return;
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat") || cl.contains("wak-vsf-open")) {
      deactivateCallsOverlay();
      return;
    }
    if (activeCallsPanel && activeCallsPanel.isConnected) {
      if (activeCallsPanel.classList.contains("wak-pane-hide") || !isVisible(activeCallsPanel)) {
        showCallsPanel(activeCallsPanel);
      }
    } else if (Date.now() - lastTriggerAt < 3000) {
      const panel = findCallsPanelInDom();
      if (panel) showCallsPanel(panel);
    }
  }

  function hookBack() {
    if (window.__wakHandleBack && window.__wakHandleBack.__ctfV1Wrapped) return;
    const prev = window.__wakHandleBack;
    const wrapped = function () {
      if (callsTabWanted && activeCallsPanel && activeCallsPanel.isConnected) {
        deactivateCallsOverlay();
        // Przełącz z powrotem na zakładkę Czaty w dolnym pasku
        const chatsBtn = Array.from(document.querySelectorAll("#wak-bottom-nav button, #wak-bottom-nav [role='button']"))
          .find(b => /czat|chat/i.test((b.textContent || "") + " " + (b.getAttribute("aria-label") || "")));
        if (chatsBtn) {
          try { chatsBtn.click(); } catch (_) {}
        }
        return true;
      }
      return typeof prev === "function" ? prev() : false;
    };
    wrapped.__ctfV1Wrapped = true;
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
    console.log("[WAk Calls Tab Fix v1] Aktywny!");
  }

  start();
})();
