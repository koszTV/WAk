(() => {
  if (window.__wakLeftRailFixV1) return;
  window.__wakLeftRailFixV1 = true;

  const STYLE_ID = "wak-left-rail-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  [
    "data-wak-lrf-rail",
    "data-wak-lrf-unpad",
    "data-wak-lrf-expand",
    "data-wak-lrf-stretch",
    "data-wak-lrf-gridfix"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Usuń z przepływu martwy lewy pasek ikon (~64px), NIE kasując go z DOM i NIE ustawiając display:none,
       żeby dolna nawigacja #wak-bottom-nav mogła nadal klikać jego przyciski zakładek! */
    html.wak-v62.wak-lrf-on:not(.wak-vsf-open) [data-wak-lrf-rail="1"] {
      position: fixed !important;
      left: 0 !important;
      top: 0 !important;
      z-index: -1 !important;
      opacity: 0 !important;
      pointer-events: none !important;
      border: 0 !important;
      box-shadow: none !important;
      margin: 0 !important;
    }

    /* Jeśli kontener używał CSS Grid z pierwszą kolumną 64px na pasek ikon */
    html.wak-v62.wak-lrf-on:not(.wak-vsf-open) [data-wak-lrf-gridfix="1"] {
      grid-template-columns: minmax(0, 1fr) !important;
    }

    /* Zdejmij lewy padding (~64px) zarezerwowany na ukryty pasek ikon */
    html.wak-v62.wak-lrf-on:not(.wak-vsf-open) [data-wak-lrf-unpad="1"] {
      padding-left: 0 !important;
      padding-inline-start: 0 !important;
    }

    /* Rozciągnij panele Status / Kanały / Społeczności / Nowy czat na pełne 0 -> 100vw (BEZ wymuszania display/opacity!) */
    html.wak-v62.wak-lrf-on:not(.wak-vsf-open) [data-wak-lrf-expand="1"] {
      left: 0 !important;
      inset-inline-start: 0 !important;
      right: 0 !important;
      margin-left: 0 !important;
      margin-inline-start: 0 !important;
      width: 100vw !important;
      min-width: 0 !important;
      max-width: 100vw !important;
      flex: 1 1 100% !important;
      grid-column: 1 / -1 !important;
      border-left: 0 !important;
      box-sizing: border-box !important;
    }

    /* Wewnętrzny kontener szuflady z desktopową szerokością calc(100% - 64px) */
    html.wak-v62.wak-lrf-on:not(.wak-vsf-open) [data-wak-lrf-stretch="1"] {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      margin-left: 0 !important;
      margin-inline-start: 0 !important;
      left: 0 !important;
      inset-inline-start: 0 !important;
      box-sizing: border-box !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-lrf-on");

  let scanRaf = 0;

  function getVh() {
    const ih = window.innerHeight || document.documentElement.clientHeight || 750;
    const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
    return Math.max(240, Math.min(ih, vvh));
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }

  function isIgnoredEl(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el === document.body || el === document.documentElement || el.id === "app") return true;
    if (el.id === "main" || el.id === "wak-bottom-nav" || el.id === "wak-con-panel" || el.id === "wak-con-btn") return true;
    if (
      el.closest("#main") ||
      el.closest("#wak-bottom-nav") ||
      el.closest("#wak-fabs-wrap") ||
      el.closest("#wak-calls-fab") ||
      el.closest("#wak-con-panel") ||
      el.closest("#wak-con-btn") ||
      el.closest('[data-wak-mf-card="1"]') ||
      el.closest('[data-wak-attach-menu="1"]') ||
      el.closest('[data-animate-modal-popup="true"]') ||
      el.closest('[role="dialog"]') ||
      el.closest('[data-testid*="media-viewer"]')
    ) {
      return true;
    }
    if (el.classList.contains("wak-pane-hide")) return true;
    return false;
  }

  function looksLikeLeftRailElement(el, vw, vh) {
    if (!el || isIgnoredEl(el)) return false;
    if (el.id === "side" || el.id === "pane-side") return false;
    if (el.querySelector("#side, #main, #pane-side, [role='grid']")) return false;

    const cs = getComputedStyle(el);
    if (cs.display === "none") return false;
    // Jeśli już wyjęliśmy go z przepływu, nie ruszaj ponownie
    if (el.getAttribute("data-wak-lrf-rail") === "1") return true;

    const r = el.getBoundingClientRect();
    if (r.left < -6 || r.left > 12) return false;
    if (r.width < 44 || r.width > 86) return false;
    if (r.height < vh * 0.50) return false;

    // 1. Bezpośrednio <header>/<nav> z przyciskami zakładek WA Web (Czaty/Status/Kanały/Społeczności/Ustawienia)
    const isNavTag = el.tagName === "HEADER" || el.tagName === "NAV";
    const hasTabIcon = !!el.querySelector(
      '[data-icon*="status"], [data-icon*="newsletter"], [data-icon*="channel"], [data-icon*="community"], [data-icon*="chat"], [data-icon*="settings"]'
    );
    if (isNavTag || hasTabIcon) return true;

    // 2. Pusty wrapper paska po lewej, obok którego w tym samym rodzicu stoi szeroki panel (>= 65% szerokości ekranu)
    const parent = el.parentElement;
    if (parent && parent !== document.body && parent.id !== "app") {
      for (const sib of parent.children) {
        if (sib === el || sib.nodeType !== 1) continue;
        const sr = sib.getBoundingClientRect();
        if (sr.height >= vh * 0.50 && sr.width >= vw * 0.65 && sr.left >= r.right - 10 && sr.left <= r.right + 16) {
          return true;
        }
      }
    }
    return false;
  }

  function clearStaleMarks() {
    document.querySelectorAll('[data-wak-lrf-expand="1"], [data-wak-lrf-stretch="1"]').forEach(el => {
      if (!el.isConnected || el.classList.contains("wak-pane-hide")) {
        el.removeAttribute("data-wak-lrf-expand");
        el.removeAttribute("data-wak-lrf-stretch");
        el.style.removeProperty("transform");
      }
    });
  }

  function detectAndCollapseLeftRails(vw, vh) {
    const app = document.getElementById("app");
    if (!app) return 0;
    let count = 0;

    // Szybki skan po płytkiej hierarchii pod #app i .wak-workspace + wszystkie <header>/<nav> poza #main/#side
    const candidates = new Set();
    app.querySelectorAll("header, nav").forEach(el => {
      if (!isIgnoredEl(el) && !el.closest("#side")) {
        candidates.add(el);
        if (el.parentElement && el.parentElement !== app && el.parentElement !== document.body) {
          candidates.add(el.parentElement);
        }
      }
    });

    const roots = [app];
    const ws = app.querySelector(".wak-workspace");
    if (ws) roots.push(ws);

    roots.forEach(root => {
      const q = [root];
      for (let depth = 0; depth < 4 && q.length > 0; depth++) {
        const len = q.length;
        for (let i = 0; i < len; i++) {
          const cur = q.shift();
          for (const ch of cur.children) {
            if (ch.nodeType !== 1) continue;
            if (ch.id === "main" || ch.id === "side") continue;
            candidates.add(ch);
            if (depth < 3) q.push(ch);
          }
        }
      }
    });

    candidates.forEach(el => {
      if (looksLikeLeftRailElement(el, vw, vh)) {
        // Jeśli rodzic jest ciasnym 64px wrapperem samego paska, oznacz rodzica; w przeciwnym razie sam `el`
        let target = el;
        const p = el.parentElement;
        if (p && !isIgnoredEl(p) && p.childElementCount === 1) {
          const pr = p.getBoundingClientRect();
          if (pr.left >= -6 && pr.left <= 12 && pr.width >= 44 && pr.width <= 86 && pr.height >= vh * 0.50) {
            target = p;
          }
        }

        if (target.getAttribute("data-wak-lrf-rail") !== "1") {
          target.setAttribute("data-wak-lrf-rail", "1");
        }

        const host = target.parentElement;
        if (host && !isIgnoredEl(host)) {
          const hcs = getComputedStyle(host);
          if (hcs.display === "grid" || hcs.display === "inline-grid") {
            host.setAttribute("data-wak-lrf-gridfix", "1");
          }
        }
        count++;
      }
    });

    return count;
  }

  function looksLikeShiftedDrawer(el, vw, vh) {
    if (!el || isIgnoredEl(el)) return false;
    if (el.getAttribute("data-wak-lrf-rail") === "1") return false;
    if (el.querySelector("#main")) return false;
    if (!isVisible(el)) return false;

    const r = el.getBoundingClientRect();
    if (r.left < 40 || r.left > 88) return false;
    if (r.right < vw - 16) return false;
    if (r.width < vw * 0.65) return false;
    if (r.top < -8 || r.top > 28) return false;
    if (r.height < vh * 0.52) return false;
    return true;
  }

  function fixShiftedDrawers(vw, vh) {
    const app = document.getElementById("app");
    if (!app) return 0;

    // Zbierz kandydatów z płytkiego drzewa #app (do głębokości 7) oraz przodków widocznych nagłówków/przycisków Wstecz
    const candidates = new Set();
    const walk = (root, maxDepth) => {
      const q = [[root, 0]];
      while (q.length > 0) {
        const [node, d] = q.shift();
        for (const ch of node.children) {
          if (ch.nodeType !== 1) continue;
          if (ch.id === "main" || ch.id === "wak-bottom-nav" || ch.id === "wak-con-panel") continue;
          candidates.add(ch);
          if (d + 1 < maxDepth) q.push([ch, d + 1]);
        }
      }
    };
    walk(app, 7);

    // Dodaj też przodków nagłówków (Status, Kanały, Społeczności, Nowy czat itd.) gdyby siedziały głębiej niż depth 7
    app.querySelectorAll('h1, h2, header, [data-icon="back"], [data-icon*="back"], [aria-label*="Wstecz" i], [aria-label*="Back" i]').forEach(anchor => {
      if (isIgnoredEl(anchor)) return;
      let cur = anchor;
      for (let i = 0; i < 10 && cur && cur !== app && cur !== document.body; i++, cur = cur.parentElement) {
        if (cur.id === "main") break;
        candidates.add(cur);
      }
    });

    const shifted = [];
    candidates.forEach(el => {
      if (looksLikeShiftedDrawer(el, vw, vh)) {
        shifted.push(el);
      }
    });

    // Wybierz tylko NAJWYŻSZYCH (zewnętrznych) przesuniętych kandydatów — nie oznaczaj zagnieżdżonych dzieci wewnątrz już wybranego kontenera!
    const topShifted = shifted.filter(el => !shifted.some(other => other !== el && other.contains(el)));

    let fixedCount = 0;
    for (const el of topShifted) {
      // Sprawdź, czy to rodzic ma padding-left ~64px
      const parent = el.parentElement;
      if (parent && !isIgnoredEl(parent) && parent !== app) {
        const pcs = getComputedStyle(parent);
        const padL = parseFloat(pcs.paddingLeft) || 0;
        const pr = parent.getBoundingClientRect();
        if (padL >= 40 && padL <= 90 && pr.left <= 10 && pr.width >= vw - 12) {
          parent.setAttribute("data-wak-lrf-unpad", "1");
        }
        if (pcs.display === "grid" || pcs.display === "inline-grid") {
          parent.setAttribute("data-wak-lrf-gridfix", "1");
        }
      }

      // Jeśli przesunięcie wynika z transform: translateX(60..70px), wyzeruj je
      const cs = getComputedStyle(el);
      if (cs.transform && cs.transform !== "none") {
        const m = cs.transform.match(new RegExp("matrix\\(([^)]+)\\)"));
        if (m) {
          const parts = m[1].split(",").map(Number);
          const tx = parts[4] || 0;
          if (tx >= 40 && tx <= 88) {
            el.style.setProperty("transform", "none", "important");
          }
        }
      }

      el.setAttribute("data-wak-lrf-expand", "1");
      fixedCount++;

      // Rozciągnij też ewentualny wewnętrzny kontener, który miał na sztywno szerokość ~320px (calc(100% - 64px))
      const innerWalk = [el];
      for (let d = 0; d < 4 && innerWalk.length > 0; d++) {
        const len = innerWalk.length;
        for (let i = 0; i < len; i++) {
          const cur = innerWalk.shift();
          for (const ch of cur.children) {
            if (ch.nodeType !== 1 || isIgnoredEl(ch)) continue;
            const cr = ch.getBoundingClientRect();
            if (cr.height >= vh * 0.52 && cr.width >= vw - 95 && cr.width <= vw - 35) {
              ch.setAttribute("data-wak-lrf-stretch", "1");
              innerWalk.push(ch);
            } else if (cr.height >= vh * 0.52 && cr.width >= vw - 16) {
              innerWalk.push(ch);
            }
          }
        }
      }
    }

    return fixedCount;
  }

  let lastSyncAt = 0, laterSync = 0, changed = true;
  /** Pierwsza zmiana od razu, następne zbiorczo. */
  function syncAfterChange() {
    changed = true;
    const rest = 120 - (performance.now() - lastSyncAt);
    if (rest <= 0) scheduleSync();
    else laterSync ||= setTimeout(() => { laterSync = 0; scheduleSync(); }, rest);
  }

  function syncLeftRailFix() {
    lastSyncAt = performance.now();
    changed = false;
    const cl = document.documentElement.classList;
    if (cl.contains("wak-vsf-open") || cl.contains("wak-mode-login")) return;

    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = getVh();

    clearStaleMarks();
    detectAndCollapseLeftRails(vw, vh);
    fixShiftedDrawers(vw, vh);
  }

  function scheduleSync() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        syncLeftRailFix();
      } catch (e) {
        console.error("[WAk Left Rail Fix v1]", e);
      }
    });
  }

  window.__wakRailDiag = () => {
    const rStr = el => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return `${el.tagName}${el.id ? "#" + el.id : ""}[L=${Math.round(r.left)},T=${Math.round(r.top)},${Math.round(r.width)}x${Math.round(r.height)},pos=${cs.position},padL=${cs.paddingLeft}]`;
    };
    const rails = Array.from(document.querySelectorAll('[data-wak-lrf-rail="1"]')).map(rStr);
    const expanded = Array.from(document.querySelectorAll('[data-wak-lrf-expand="1"]')).map(rStr);
    const unpadded = Array.from(document.querySelectorAll('[data-wak-lrf-unpad="1"]')).map(rStr);
    const info = {
      ver: "LRF-v1",
      vp: `${window.innerWidth}x${getVh()}`,
      mode: document.documentElement.className.match(/wak-mode-\w+/)?.[0] || "?",
      rails,
      expanded,
      unpadded
    };
    console.log("[WAk Rail Diag]", info);
    return info;
  };

  const observer = new MutationObserver(syncAfterChange);

  window.addEventListener("resize", scheduleSync, { passive: true });
  window.addEventListener("click", () => {
    [40, 140, 320].forEach(ms => setTimeout(scheduleSync, ms));
  }, true);

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"]
    });
    setInterval(() => { if (document.hidden) return; if (changed || performance.now() - lastSyncAt > 2500) syncLeftRailFix(); }, 500);
    syncLeftRailFix();
    console.log("[WAk Left Rail Fix v1] Aktywny!");
  }

  start();
})();
