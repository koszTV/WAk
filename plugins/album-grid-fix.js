(() => {
  if (window.__wakAlbumGridFixV2) return;
  window.__wakAlbumGridFixV2 = true;
  window.__wakAlbumGridFixV1 = true;

  const STYLE_ID = "wak-album-grid-fix-v2-style";
  ["wak-album-grid-fix-v1-style", STYLE_ID].forEach(id => {
    const old = document.getElementById(id);
    if (old) old.remove();
  });

  [
    "data-wak-agf-rowwrap", "data-wak-agf-bubble", "data-wak-agf-unlock",
    "data-wak-agf-grid", "data-wak-agf-stack", "data-wak-agf-row",
    "data-wak-agf-tile", "data-wak-agf-tinner"
  ].forEach(attr => {
    document.querySelectorAll(`[${attr}]`).forEach(el => el.removeAttribute(attr));
  });

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Wiersz z albumem nigdy nie wylewa się poziomo poza ekran */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-rowwrap="1"] {
      max-width: 100vw !important;
      overflow-x: hidden !important;
      box-sizing: border-box !important;
    }

    /* Zdejmij wąski limit (np. max-width: 65% = 229px!) z samego niebieskiego bąbelka albumu */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-bubble="1"] {
      max-width: var(--wak-agf-bubble-max, calc(100vw - 56px)) !important;
      width: fit-content !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }

    /* Odblokuj ewentualny limit max-width na szerszych wrapperach bez psucia ich width */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-unlock="1"] {
      max-width: 100% !important;
      min-width: 0 !important;
    }

    /* Wariant A: Płaska siatka 2x2 (4 kafelki jako bezpośrednie dzieci kontenera albumu) */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-grid="1"] {
      display: grid !important;
      grid-template-columns: repeat(2, var(--wak-agf-tile, 134px)) !important;
      grid-auto-rows: var(--wak-agf-tile, 134px) !important;
      gap: 4px !important;
      width: var(--wak-agf-w, 272px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-w, 272px) !important;
      height: auto !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
    }

    /* Wariant B: Stos 2 wierszy po 2 kafelki */
    html.wak-v62.wak-agf-on.wak-mode-chat #main [data-wak-agf-stack="1"] {
      display: flex !important;
      flex-direction: column !important;
      gap: 4px !important;
      width: var(--wak-agf-w, 272px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-w, 272px) !important;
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
      height: var(--wak-agf-tile, 134px) !important;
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
      width: var(--wak-agf-tile, 134px) !important;
      min-width: 0 !important;
      max-width: var(--wak-agf-tile, 134px) !important;
      height: var(--wak-agf-tile, 134px) !important;
      min-height: 0 !important;
      max-height: var(--wak-agf-tile, 134px) !important;
      flex: 0 0 var(--wak-agf-tile, 134px) !important;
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
    // Zostaw miejsce na strzałkę "Przekaż dalej" po lewej i margines prawy (~108px łącznie -> ~276px na album 2x2)
    const targetAlbumW = Math.max(216, Math.min(280, vw - 108));
    const tilePx = Math.floor((targetAlbumW - 4) / 2);
    const exactAlbumW = tilePx * 2 + 4;
    const bubbleMax = Math.max(exactAlbumW + 20, vw - 56);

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

  function collectAlbumTileAnchors(row) {
    const raw = [];
    const mediaNodes = row.querySelectorAll("img:not(.emoji), video, canvas");
    for (const el of mediaNodes) {
      if (el.closest("header, footer")) continue;
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width >= 56 && r.height >= 56 && r.width <= 260 && r.height <= 260) {
        raw.push({ el, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r });
      }
    }

    if (raw.length < 3) {
      const btnTiles = row.querySelectorAll('button, [role="button"]');
      for (const b of btnTiles) {
        if (!isVisible(b)) continue;
        const r = b.getBoundingClientRect();
        if (r.width < 80 || r.height < 80 || r.width > 240 || r.height > 240) continue;
        if (!b.querySelector('svg, img, video, canvas, [data-icon*="play"], [data-icon*="video"]')) continue;
        raw.push({ el: b, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r });
      }
    }

    const unique = [];
    for (const item of raw) {
      const dup = unique.some(u => Math.hypot(u.cx - item.cx, u.cy - item.cy) < 38);
      if (!dup) unique.push(item);
    }

    if (unique.length < 3) return null;

    const minLeft = Math.min(...unique.map(u => u.r.left));
    const maxLeft = Math.max(...unique.map(u => u.r.left));
    const minTop = Math.min(...unique.map(u => u.r.top));
    const maxTop = Math.max(...unique.map(u => u.r.top));

    if (maxLeft - minLeft < 48 || maxTop - minTop < 48) return null;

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

  function unlockBubbleAncestors(albumContainer, row, metrics) {
    const msgRoot = albumContainer.closest(".message-out, .message-in");
    let p = albumContainer.parentElement;

    for (let depth = 0; depth < 12 && p && p !== row && p !== document.body; depth++, p = p.parentElement) {
      if (p === msgRoot) break;

      const pr = p.getBoundingClientRect();
      const cs = getComputedStyle(p);
      const isFullWidthRow = pr.width >= metrics.vw - 26;

      // NIE przerywaj na hasForwardBtn (bo strzałka "Przekaż dalej" często siedzi wewnątrz kontenera bąbelka jako position:absolute!)
      if (!isFullWidthRow) {
        if (p.getAttribute("data-wak-agf-bubble") !== "1") p.setAttribute("data-wak-agf-bubble", "1");
        p.removeAttribute("data-wak-agf-unlock");
        // Nadpisz też ewentualny inline max-width / width z WA Web lub innego skryptu
        const mw = parseFloat(cs.maxWidth);
        if (Number.isFinite(mw) && mw > 0 && mw < metrics.exactAlbumW + 8) {
          p.style.setProperty("max-width", `${metrics.bubbleMax}px`, "important");
        }
        const w = parseFloat(cs.width);
        if (Number.isFinite(w) && w > 0 && w < metrics.exactAlbumW + 4 && p.style.width) {
          p.style.setProperty("width", "fit-content", "important");
        }
      } else {
        // Pełnoszerokościowy wrapper: odblokuj tylko ewentualne max-width, nie ruszaj jego width
        const mw = parseFloat(cs.maxWidth);
        if (Number.isFinite(mw) && mw > 0 && mw < metrics.vw - 20) {
          if (p.getAttribute("data-wak-agf-unlock") !== "1") p.setAttribute("data-wak-agf-unlock", "1");
        }
      }
    }
  }

  function findTightestClippingBoxWidth(albumContainer, row, vw) {
    let minAvail = vw - 16;
    let p = albumContainer.parentElement;

    for (let depth = 0; depth < 12 && p && p !== row && p !== document.body; depth++, p = p.parentElement) {
      const cs = getComputedStyle(p);
      const clips =
        cs.overflowX === "hidden" ||
        cs.overflowX === "clip" ||
        cs.overflow === "hidden" ||
        cs.overflow === "clip";
      if (!clips) continue;

      const pr = p.getBoundingClientRect();
      if (pr.width >= vw - 10) continue;

      const padL = parseFloat(cs.paddingLeft) || 0;
      const padR = parseFloat(cs.paddingRight) || 0;
      const borL = parseFloat(cs.borderLeftWidth) || 0;
      const borR = parseFloat(cs.borderRightWidth) || 0;
      const innerW = Math.floor(pr.width - padL - padR - borL - borR);
      if (innerW >= 160 && innerW < minAvail) {
        minAvail = innerW;
      }
    }
    return minAvail;
  }

  function fixAlbumInRow(row, metrics) {
    const anchors = collectAlbumTileAnchors(row);
    if (!anchors) return false;

    const lca = findLCA(anchors, row);
    if (!lca || lca === row || lca.id === "main") return false;

    const branches = Array.from(new Set(anchors.map(a => directChildOf(lca, a)).filter(Boolean)));
    const visKids = Array.from(lca.children).filter(ch => ch.nodeType === 1 && isVisible(ch));

    let albumContainer = null;
    let tiles = [];

    if (branches.length >= 3 && branches.length <= 4) {
      albumContainer = lca;
      tiles = branches;
      albumContainer.setAttribute("data-wak-agf-grid", "1");
      albumContainer.removeAttribute("data-wak-agf-stack");
      tiles.forEach(t => t.setAttribute("data-wak-agf-tile", "1"));
    } else if (branches.length === 2 && visKids.length === 2) {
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

    row.setAttribute("data-wak-agf-rowwrap", "1");

    // 1. Zresetuj lokalny override, żeby pomiar był świeży (zero spirali kurczenia przy kolejnych skanach)
    albumContainer.style.removeProperty("--wak-agf-tile");
    albumContainer.style.removeProperty("--wak-agf-w");

    // 2. Zdejmij wąski max-width z niebieskiego bąbelka albumu (nie przerywając na strzałce Przekaż dalej!)
    unlockBubbleAncestors(albumContainer, row, metrics);

    // 3. Zbij wewnętrzne kontenery kafelków
    let finalTile = metrics.tilePx;
    tiles.forEach(t => shrinkOversizedTileInners(t, finalTile));

    // 4. Bezpiecznik 100% — sprawdź rzeczywistą dostępną szerokość w bąbelku ORAZ prawą krawędź ekranu!
    const ar = albumContainer.getBoundingClientRect();
    const clipInnerW = findTightestClippingBoxWidth(albumContainer, row, metrics.vw);
    const maxByViewport = Math.floor(metrics.vw - Math.max(0, ar.left) - 12);
    const maxAllowedW = Math.min(metrics.exactAlbumW, clipInnerW, maxByViewport);

    if (maxAllowedW < metrics.exactAlbumW - 2) {
      finalTile = Math.max(88, Math.floor((maxAllowedW - 4) / 2));
      const exactNewW = finalTile * 2 + 4;
      albumContainer.style.setProperty("--wak-agf-tile", `${finalTile}px`);
      albumContainer.style.setProperty("--wak-agf-w", `${exactNewW}px`);
      tiles.forEach(t => shrinkOversizedTileInners(t, finalTile));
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
        console.error("[WAk Album Grid Fix v2]", e);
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
    const chain = [];
    if (grids[0]) {
      let c = grids[0];
      for (let i = 0; i < 8 && c && c !== main; i++, c = c.parentElement) {
        const r = c.getBoundingClientRect();
        const cs = getComputedStyle(c);
        chain.push(`${c.tagName}[L=${Math.round(r.left)},W=${Math.round(r.width)},R=${Math.round(r.right)},mw=${cs.maxWidth},ov=${cs.overflowX}]`);
      }
    }
    const info = {
      ver: "AGF-v2",
      vw: window.innerWidth,
      albumsFound: grids.length,
      albums: grids.map(rStr),
      chain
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
    setInterval(() => { if (!document.hidden) scanAlbums(); }, 700); // nikt nie patrzy: szkoda baterii
    scanAlbums();
    console.log("[WAk Album Grid Fix v2] Aktywny!");
  }

  start();
})();
