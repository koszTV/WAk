(() => {
  if (window.__wakAlbumGridFixV1) return;
  window.__wakAlbumGridFixV1 = true;

  const STYLE_ID = "wak-album-grid-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  [
    "data-wak-agf-rowwrap", "data-wak-agf-bubble", "data-wak-agf-grid",
    "data-wak-agf-stack", "data-wak-agf-row", "data-wak-agf-tile",
    "data-wak-agf-tinner"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Zapobiegaj poziomemu wylewaniu wiersza albumu poza 100vw */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-rowwrap="1"] {
      max-width: 100vw !important;
      overflow-x: hidden !important;
      box-sizing: border-box !important;
    }

    /* Rozluźnij desktopowy limit max-width (np. 65%) na bąbelku albumu, żeby siatka 2x2 wyrównała się równo do prawej */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-bubble="1"] {
      max-width: var(--wak-agf-bubble-max, calc(100vw - 54px)) !important;
      min-width: 0 !important;
      width: auto !important;
      box-sizing: border-box !important;
    }

    /* Wariant A: Płaska siatka 2x2 (4 kafelki jako bezpośrednie dzieci kontenera albumu) */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-grid="1"] {
      display: grid !important;
      grid-template-columns: repeat(2, var(--wak-agf-tile, 140px)) !important;
      grid-auto-rows: var(--wak-agf-tile, 140px) !important;
      gap: 4px !important;
      width: var(--wak-agf-w, 284px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-w, 284px) !important;
      height: auto !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    /* Wariant B: Stos 2 wierszy po 2 kafelki */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-stack="1"] {
      display: flex !important;
      flex-direction: column !important;
      gap: 4px !important;
      width: var(--wak-agf-w, 284px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-w, 284px) !important;
      height: auto !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-row="1"] {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      gap: 4px !important;
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      height: var(--wak-agf-tile, 140px) !important;
      box-sizing: border-box !important;
    }

    /* Pojedynczy kafelek w albumie 2x2 */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-tile="1"] {
      position: relative !important;
      left: auto !important;
      top: auto !important;
      right: auto !important;
      bottom: auto !important;
      transform: none !important;
      width: var(--wak-agf-tile, 140px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-tile, 140px) !important;
      height: var(--wak-agf-tile, 140px) !important;
      min-height: 0 !important;
      max-height: var(--wak-agf-tile, 140px) !important;
      flex: 0 0 var(--wak-agf-tile, 140px) !important;
      margin: 0 !important;
      overflow: hidden !important;
      box-sizing: border-box !important;
    }

    /* Zbij wewnętrzne kontenery kafelka, które miały desktopowe inline 164px x 164px */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-tile="1"] [data-wak-agf-tinner="1"] {
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      height: 100% !important;
      min-height: 0 !important;
      max-height: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-tile="1"] img,
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-tile="1"] video,
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-tile="1"] canvas {
      max-width: 100% !important;
      max-height: 100% !important;
      object-fit: cover !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-agf-on");

  let scanRaf = 0;
  let lastVw = 0;

  function calcTileMetrics() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    // Zostaw miejsce na strzałkę "Przekaż dalej" po lewej i marginesy boczne czatu (~86-96px)
    const targetAlbumW = Math.max(220, Math.min(292, vw - 88));
    const tilePx = Math.floor((targetAlbumW - 4) / 2);
    const exactAlbumW = tilePx * 2 + 4;
    const bubbleMax = Math.max(exactAlbumW + 14, vw - 52);

    if (vw !== lastVw) {
      lastVw = vw;
      document.documentElement.style.setProperty("--wak-agf-tile", `${tilePx}px`);
      document.documentElement.style.setProperty("--wak-agf-w", `${exactAlbumW}px`);
      document.documentElement.style.setProperty("--wak-agf-bubble-max", `${bubbleMax}px`);
    }
    return { vw, tilePx, exactAlbumW, bubbleMax };
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8;
  }

  function findLCA(els, stopEl) {
    if (!els || els.length === 0) return null;
    let cur = els[0];
    while (cur && cur !== document.body) {
      if (els.every(e => cur.contains(e))) return cur;
      if (cur === stopEl) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function directChildOf(parent, descendant) {
    if (!parent || !descendant || !parent.contains(descendant) || parent === descendant) return null;
    let cur = descendant;
    while (cur && cur.parentElement && cur.parentElement !== parent) {
      cur = cur.parentElement;
    }
    return cur && cur.parentElement === parent ? cur : null;
  }

  // Zbierz unikalne kafelki multimedialne w jednym wierszu wiadomości (z deduplikacją nałożonych warstw img/blur)
  function collectAlbumTileAnchors(row) {
    const raw = [];
    const mediaNodes = row.querySelectorAll("img:not(.emoji), video, canvas");
    for (const el of mediaNodes) {
      if (el.closest("header, footer")) continue;
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 64 && r.height >= 64 && r.width <= 260 && r.height <= 260) {
        raw.push({ el, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r });
      }
    }

    // Zapasowo: kafelki z ikoną odtwarzania zanim załaduje się miniaturka <img>
    if (raw.length < 3) {
      const btnTiles = row.querySelectorAll('button, [role="button"]');
      for (const b of btnTiles) {
        if (!isVisible(b)) continue;
        const r = b.getBoundingClientRect();
        if (r.width < 90 || r.height < 90 || r.width > 240 || r.height > 240) continue;
        if (!b.querySelector('svg, img, video, canvas, [data-icon*="play"], [data-icon*="video"]')) continue;
        raw.push({ el: b, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r });
      }
    }

    // Deduplikacja po środku (np. gdy w jednym kafelku jest rozmyty <img> + ostry <img>)
    const unique = [];
    for (const item of raw) {
      const dup = unique.some(u => Math.hypot(u.cx - item.cx, u.cy - item.cy) < 42);
      if (!dup) unique.push(item);
    }

    if (unique.length < 3) return null;

    // Wymagaj faktycznego układu 2D: co najmniej 2 kolumny i 2 wiersze
    const minLeft = Math.min(...unique.map(u => u.r.left));
    const maxLeft = Math.max(...unique.map(u => u.r.left));
    const minTop = Math.min(...unique.map(u => u.r.top));
    const maxTop = Math.max(...unique.map(u => u.r.top));

    if (maxLeft - minLeft < 55 || maxTop - minTop < 55) return null;

    return unique.map(u => u.el);
  }

  function shrinkOversizedTileInners(tile, tilePx) {
    if (!tile || !tile.isConnected) return;
    const nodes = tile.querySelectorAll("div, span, img, video, canvas");
    for (const el of nodes) {
      const r = el.getBoundingClientRect();
      if (r.width > tilePx + 3 || r.height > tilePx + 3) {
        if (el.getAttribute("data-wak-agf-tinner") !== "1") {
          el.setAttribute("data-wak-agf-tinner", "1");
        }
      }
    }
  }

  function fixAlbumInRow(row, metrics) {
    const anchors = collectAlbumTileAnchors(row);
    if (!anchors) return false;

    const lca = findLCA(anchors, row);
    if (!lca || lca === row || lca.id === "main") return false;

    // Wyznacz gałęzie dzieci w LCA
    const branches = Array.from(new Set(anchors.map(a => directChildOf(lca, a)).filter(Boolean)));
    const visKids = Array.from(lca.children).filter(ch => ch.nodeType === 1 && isVisible(ch));

    let albumContainer = null;
    let tiles = [];

    if (branches.length >= 3 && branches.length <= 4) {
      // Wariant A: Płaska siatka 2x2 (4 bezpośrednie kafelki)
      albumContainer = lca;
      tiles = branches;
      albumContainer.setAttribute("data-wak-agf-grid", "1");
      albumContainer.removeAttribute("data-wak-agf-stack");
      tiles.forEach(t => t.setAttribute("data-wak-agf-tile", "1"));
    } else if (branches.length === 2 && visKids.length === 2) {
      // Wariant B: 2 wiersze po 2 kafelki
      const rowTiles = [];
      let valid2x2 = true;
      for (const rEl of branches) {
        const subAnchors = anchors.filter(a => rEl.contains(a));
        const subBranches = Array.from(new Set(subAnchors.map(a => directChildOf(rEl, a)).filter(Boolean)));
        if (subBranches.length === 2) {
          rowTiles.push({ rowEl: rEl, items: subBranches });
        } else {
          valid2x2 = false;
          break;
        }
      }
      if (valid2x2) {
        albumContainer = lca;
        albumContainer.setAttribute("data-wak-agf-stack", "1");
        albumContainer.removeAttribute("data-wak-agf-grid");
        rowTiles.forEach(({ rowEl, items }) => {
          rowEl.setAttribute("data-wak-agf-row", "1");
          items.forEach(t => {
            t.setAttribute("data-wak-agf-tile", "1");
            tiles.push(t);
          });
        });
      }
    }

    if (!albumContainer || tiles.length < 3) return false;

    // Zabezpiecz kontener wiersza i rozluźnij limit max-width (65%) na bąbelku albumu (nie dotykając pełnoszerokościowego .message-out!)
    row.setAttribute("data-wak-agf-rowwrap", "1");
    const msgRoot = albumContainer.closest(".message-out, .message-in");

    let p = albumContainer.parentElement;
    for (let depth = 0; depth < 8 && p && p !== row && p !== document.body; depth++, p = p.parentElement) {
      if (p === msgRoot) break;
      // Nie zmieniaj width na kontenerze obejmującym strzałkę "Przekaż dalej" obok bąbelka
      const hasForwardBtn = !!p.querySelector('[data-icon*="forward"], button[aria-label*="Przekaż" i], button[aria-label*="Forward" i]');
      if (hasForwardBtn) break;
      p.setAttribute("data-wak-agf-bubble", "1");
    }

    // Zbij za duże wewnętrzne wrappery w kafelkach (np. inline width: 164px)
    tiles.forEach(t => shrinkOversizedTileInners(t, metrics.tilePx));

    // Ostateczna kontrola prawej krawędzi po przeliczeniu layoutu:
    // jeśli mimo rozluźnienia bąbelka album nadal zahacza o prawą krawędź ekranu, dociśnij lokalny --wak-agf-tile!
    const ar = albumContainer.getBoundingClientRect();
    if (ar.right > metrics.vw - 6) {
      const overflow = Math.ceil(ar.right - (metrics.vw - 10));
      const newW = Math.max(200, Math.round(ar.width - overflow));
      const newTile = Math.max(96, Math.floor((newW - 4) / 2));
      const exactNewW = newTile * 2 + 4;
      albumContainer.style.setProperty("--wak-agf-tile", `${newTile}px`);
      albumContainer.style.setProperty("--wak-agf-w", `${exactNewW}px`);
      tiles.forEach(t => shrinkOversizedTileInners(t, newTile));
    }

    return true;
  }

  function scanAlbums() {
    if (document.documentElement.classList.contains("wak-vsf-open")) return;
    const main = document.getElementById("main");
    if (!main) return;

    const metrics = calcTileMetrics();
    const rows = main.querySelectorAll('[role="row"]');
    for (const row of rows) {
      if (row.closest("header, footer")) continue;
      fixAlbumInRow(row, metrics);
    }
  }

  function scheduleScan() {
    if (scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        scanAlbums();
      } catch (e) {
        console.error("[WAk Album Grid Fix]", e);
      }
    });
  }

  window.__wakAlbumDiag = () => {
    const main = document.getElementById("main");
    const rStr = el => {
      if (!el) return "null";
      const r = el.getBoundingClientRect();
      return `${el.tagName} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} R=${Math.round(r.right)})`;
    };
    const grids = main ? Array.from(main.querySelectorAll('[data-wak-agf-grid="1"], [data-wak-agf-stack="1"]')) : [];
    const tiles = main ? Array.from(main.querySelectorAll('[data-wak-agf-tile="1"]')) : [];
    const info = {
      ver: "AGF-v1",
      vw: window.innerWidth,
      tileVar: getComputedStyle(document.documentElement).getPropertyValue("--wak-agf-tile").trim(),
      albumsFound: grids.length,
      albums: grids.map(rStr),
      sampleTiles: tiles.slice(0, 4).map(rStr)
    };
    console.log("[WAk Album Diag]", info);
    return info;
  };

  const observer = new MutationObserver(() => {
    scheduleScan();
  });

  window.addEventListener("resize", () => {
    lastVw = 0;
    scheduleScan();
  }, { passive: true });

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    calcTileMetrics();
    observer.observe(document.body, { childList: true, subtree: true });
    setInterval(scanAlbums, 700);
    scanAlbums();
    console.log("[WAk Album Grid Fix v1] Aktywny!");
  }

  start();
})();
