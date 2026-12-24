(() => {
  if (window.__wakAntiClutterV1) return;

  if (typeof window.__wakAntiClutterCleanup === "function") {
    try { window.__wakAntiClutterCleanup(); } catch (_) {}
  }

  window.__wakAntiClutterV1 = true;

  const STYLE_ID = "wak-anti-clutter-v1-style";
  const HIDDEN_ATTR = "data-wak-ac-hide";
  const REASON_ATTR = "data-wak-ac-reason";

  let instanceDestroyed = false;

  // =========================================================================
  // 1. REGEXY CELOWANE (ZERO PRZYPADKOWEGO UKRYWANIA CZATOW, STATUSU CZY POLACZEN)
  // =========================================================================
  const META_AI_LABEL_RE = /(meta\s*ai|zapytaj\s+meta\s*ai|ask\s+meta\s*ai|ai\s+studio|czat\s+z\s+ai)/i;
  const META_AI_ICON_RE = /(meta[-_]?ai|ai[-_]?studio|ai[-_]?ring|sparkles[-_]?ai|ic[-_]?meta[-_]?ai)/i;
  const META_AI_EXACT_RE = /^meta\s*ai$/i;

  const CHANNELS_TAB_RE = /^(kanały|channels|biuletyny|newsletter|newsletters)$/i;
  const CHANNELS_ICON_RE = /(newsletter|channel-tab|channels-tab|ic-channels|ic-newsletter)/i;

  const COMMUNITIES_TAB_RE = /^(społeczności|communities|community)$/i;
  const COMMUNITIES_ICON_RE = /(communit|ic-community|community-tab)/i;

  const DOWNLOAD_APP_RE = /(pobierz\s+(aplikację\s+)?whatsapp|pobierz\s+na\s+(windows|mac)|get\s+whatsapp\s+for|download\s+(whatsapp|desktop\s+app)|zainstaluj\s+whatsapp)/i;
  const DOWNLOAD_ICON_RE = /(download[-_]?app|desktop[-_]?download|wa[-_]?desktop|ic[-_]?download[-_]?app)/i;

  const NAG_BANNER_RE = /(otrzymuj\s+powiadomienia\s+o\s+nowych\s+wiadomościach|włącz\s+powiadomienia\s+na\s+pulpicie|turn\s+on\s+desktop\s+notifications|get\s+notified\s+of\s+new\s+messages|pobierz\s+whatsapp\s+dla\s+systemu|get\s+whatsapp\s+for\s+(windows|mac)|połączenie\s+z\s+komputerem\s+zostało\s+przerwane|bądź\s+na\s+bieżąco\s+z\s+kanałami|stay\s+updated\s+on\s+topics|przedstawiamy\s+społeczności|introducing\s+communities|twórz\s+społeczności|zorganizuj\s+powiązane\s+grupy)/i;

  const CHANNELS_PROMO_RE = /(znajdź\s+kanały|odkryj\s+kanały|poznaj\s+kanały|polecane\s+kanały|find\s+channels|explore\s+channels|discover\s+channels|kanały\s+do\s+obserwowania)/i;

  const MENU_AI_ITEM_RE = /^(zapytaj\s+meta\s*ai|ask\s+meta\s*ai)$/i;

  // =========================================================================
  // 2. STYLE GLOBALNE (NATYCHMIASTOWE UKRYWANIE PO SELEKTORACH + ATRYBUCIE)
  // =========================================================================
  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      /* Elementy oznaczone przez skaner Anti-Clutter */
      [${HIDDEN_ATTR}="1"] {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
        width: 0 !important;
        height: 0 !important;
        min-width: 0 !important;
        min-height: 0 !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
      }

      /* Bezposrednie selektory CSS na ikony/przyciski Meta AI, Kanalow, Spolecznosci i banerow powiadomien */
      [data-testid="meta-ai-fab"],
      [data-testid*="meta-ai" i],
      [data-testid="alert-notification"],
      [data-testid="notification-banner"],
      [data-testid="desktop-upsell"],
      [data-testid="download-app-banner"],
      [data-testid="newsletter-tab"],
      [data-testid="channels-tab"],
      [data-testid="community-tab"],
      [data-testid="communities-tab"],
      button[aria-label*="Meta AI" i],
      [role="button"][aria-label*="Meta AI" i],
      button[title*="Meta AI" i],
      [role="button"][title*="Meta AI" i],
      button[aria-label="Kanały" i],
      button[aria-label="Channels" i],
      [role="button"][aria-label="Kanały" i],
      [role="button"][aria-label="Channels" i],
      button[aria-label="Społeczności" i],
      button[aria-label="Communities" i],
      [role="button"][aria-label="Społeczności" i],
      [role="button"][aria-label="Communities" i],
      button[aria-label*="Pobierz WhatsApp" i],
      button[aria-label*="Get WhatsApp" i] {
        display: none !important;
      }

      /* Jesli w #wak-bottom-nav znikna zakladki, reszta ladnie sie wyrownuje */
      #wak-bottom-nav {
        justify-content: space-around !important;
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. BEZPIECZNE OZNACZANIE ELEMENTOW (NIGDY NIE RUSZA KRYTYCZNYCH KONTENEROW)
  // =========================================================================
  function isProtectedNode(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el === document.body || el === document.documentElement) return true;
    const id = el.id || "";
    if (
      id === "app" ||
      id === "main" ||
      id === "side" ||
      id === "pane-side" ||
      id === "wak-bottom-nav" ||
      id === "wak-fabs-wrap" ||
      id === "wak-con-panel" ||
      id === "wak-msg-sheet-host" ||
      id === "wak-ad-fab" ||
      id === "wak-ad-drawer-host" ||
      id === "wak-ad-viewer-host"
    ) {
      return true;
    }
    if (el.classList && el.classList.contains("wak-workspace")) return true;
    if (el.querySelector && el.querySelector("#main, #side, #pane-side, .wak-workspace, #wak-bottom-nav")) {
      return true;
    }
    if (el.closest && el.closest("#wak-con-panel, #wak-msg-sheet-host, #wak-ad-drawer-host, #wak-ad-viewer-host, [data-wak-mod-popup='1']")) {
      return true;
    }
    return false;
  }

  const stats = {
    metaAi: 0,
    channels: 0,
    communities: 0,
    banners: 0
  };
  let loggedFirstClean = false;

  function hideNode(el, reason, statKey) {
    if (!el || isProtectedNode(el)) return false;
    if (el.getAttribute(HIDDEN_ATTR) === "1") return false;
    el.setAttribute(HIDDEN_ATTR, "1");
    el.setAttribute(REASON_ATTR, reason);
    if (statKey && typeof stats[statKey] === "number") {
      stats[statKey]++;
    }
    return true;
  }

  function getButtonMeta(el) {
    if (!el || el.nodeType !== 1) return { label: "", icon: "", text: "" };
    const aria = (el.getAttribute("aria-label") || "").trim();
    const title = (el.getAttribute("title") || "").trim();
    const testid = (el.getAttribute("data-testid") || "").trim();
    const label = [aria, title, testid].filter(Boolean).join(" ").trim();

    const iconParts = [];
    const ownIcon = el.getAttribute("data-icon");
    if (ownIcon) iconParts.push(ownIcon);
    const childIcons = el.querySelectorAll ? el.querySelectorAll("[data-icon], svg title") : [];
    for (const ic of childIcons) {
      if (ic.tagName && ic.tagName.toLowerCase() === "title") {
        if (ic.textContent) iconParts.push(ic.textContent.trim());
      } else {
        const di = ic.getAttribute("data-icon");
        if (di) iconParts.push(di);
      }
    }

    const rawTxt = (el.textContent || "").replace(/\s+/g, " ").trim();
    return {
      label,
      aria: aria || title,
      icon: iconParts.join(" "),
      text: rawTxt.length <= 60 ? rawTxt : ""
    };
  }

  // Znajdz bezposredni wrapper przycisku w lewym railu / dolnym pasku, zeby nie zostawala pusta dziura
  function resolveButtonHideTarget(btn) {
    const parent = btn.parentElement;
    if (
      parent &&
      !isProtectedNode(parent) &&
      parent.children.length === 1 &&
      !parent.matches("nav, header, footer, #wak-bottom-nav, #wak-fabs-wrap")
    ) {
      const pr = parent.getBoundingClientRect();
      const br = btn.getBoundingClientRect();
      if (pr.width <= br.width + 24 && pr.height <= br.height + 24) {
        return parent;
      }
    }
    return btn;
  }

  // =========================================================================
  // 4. SKANERY CZYSCZACE (META AI, KANALY, SPOLECZNOSCI, BANERY)
  // =========================================================================
  function cleanButtonsAndTabs() {
    const btns = document.querySelectorAll('button, [role="button"], [role="tab"], a[role="button"]');
    for (const btn of btns) {
      if (btn.getAttribute(HIDDEN_ATTR) === "1") continue;
      if (btn.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
      if (btn.closest("#main .message-in, #main .message-out, #wak-con-panel, #wak-msg-sheet-host, #wak-ad-drawer-host")) {
        continue;
      }

      const meta = getButtonMeta(btn);

      // 1. Meta AI (wszedzie: FAB, lewy pasek, wyszukiwarka, naglowki)
      if (
        META_AI_LABEL_RE.test(meta.label) ||
        META_AI_LABEL_RE.test(meta.text) ||
        META_AI_ICON_RE.test(meta.icon)
      ) {
        hideNode(resolveButtonHideTarget(btn), "meta-ai-btn", "metaAi");
        continue;
      }

      // 2. Zakladka Kanaly (tylko dokladne dopasowanie — NIGDY nie ukrywa Statusu!)
      if (
        CHANNELS_TAB_RE.test(meta.aria) ||
        CHANNELS_TAB_RE.test(meta.text) ||
        CHANNELS_ICON_RE.test(meta.icon)
      ) {
        hideNode(resolveButtonHideTarget(btn), "channels-tab", "channels");
        continue;
      }

      // 3. Zakladka Spolecznosci (nie rusza "Nowa grupa"!)
      if (
        COMMUNITIES_TAB_RE.test(meta.aria) ||
        COMMUNITIES_TAB_RE.test(meta.text) ||
        (COMMUNITIES_ICON_RE.test(meta.icon) && !/group|grupa/i.test(meta.label))
      ) {
        hideNode(resolveButtonHideTarget(btn), "communities-tab", "communities");
        continue;
      }

      // 4. Przycisk pobierania aplikacji desktopowej WhatsApp
      if (
        DOWNLOAD_APP_RE.test(meta.label) ||
        DOWNLOAD_APP_RE.test(meta.text) ||
        DOWNLOAD_ICON_RE.test(meta.icon)
      ) {
        hideNode(resolveButtonHideTarget(btn), "download-app-btn", "banners");
        continue;
      }
    }
  }

  function cleanMetaAiChatAndSearch() {
    // 1. Wiersz czatu "Meta AI" na liscie czatow (#pane-side)
    const paneSide = document.getElementById("pane-side");
    if (paneSide) {
      const titles = paneSide.querySelectorAll('span[title="Meta AI"], span[title="Meta AI "]');
      for (const sp of titles) {
        const row = sp.closest('[role="listitem"], [role="row"]');
        if (row) hideNode(row, "meta-ai-chat-row", "metaAi");
      }

      const rows = paneSide.querySelectorAll('[role="listitem"], [role="row"]');
      for (const row of rows) {
        if (row.getAttribute(HIDDEN_ATTR) === "1") continue;
        const firstTitle = row.querySelector('span[title]');
        if (firstTitle && META_AI_EXACT_RE.test((firstTitle.getAttribute("title") || "").trim())) {
          hideNode(row, "meta-ai-chat-row", "metaAi");
        }
      }
    }

    // 2. Ikona/kolko Meta AI w polu wyszukiwania w #side (ukrywa TYLKO ikone AI, zostawia wyszukiwarke!)
    const side = document.getElementById("side");
    if (side) {
      const aiIcons = side.querySelectorAll('[data-icon*="meta-ai" i], [data-icon*="ai-ring" i], img[alt*="Meta AI" i], svg[aria-label*="Meta AI" i]');
      for (const ic of aiIcons) {
        const target = ic.closest('button, [role="button"]') || ic;
        if (!target.querySelector('input, [contenteditable="true"], [role="textbox"]')) {
          hideNode(target, "meta-ai-search-icon", "metaAi");
        }
      }

      // Oczysc placeholder "Zapytaj Meta AI lub wyszukaj" -> "Szukaj"
      const searchPlaceholders = side.querySelectorAll('div, span');
      for (const el of searchPlaceholders) {
        if (el.children.length > 0) continue;
        const txt = (el.textContent || "").trim();
        if (txt.length > 0 && txt.length < 48 && /meta\s*ai/i.test(txt) && /(wyszukaj|szukaj|search)/i.test(txt)) {
          el.textContent = "Szukaj czatu...";
        }
      }
    }

    // 3. Pozycja "Zapytaj Meta AI" w menu kontekstowym wiadomosci
    const menuItems = document.querySelectorAll('ul li, [role="menuitem"], [data-wak-mf-item="1"]');
    for (const item of menuItems) {
      if (item.getAttribute(HIDDEN_ATTR) === "1") continue;
      const txt = (item.textContent || "").replace(/\s+/g, " ").trim();
      if (MENU_AI_ITEM_RE.test(txt)) {
        hideNode(item, "meta-ai-menu-item", "metaAi");
      }
    }
  }

  function cleanNagBannersAndChannelCards() {
    const side = document.getElementById("side");
    const app = document.getElementById("app");
    const roots = [side, app].filter(Boolean);

    // 1. Banery powiadomien / pobierania apki / promo spolecznosci w #side (nad lista czatow)
    if (side) {
      const blocks = side.querySelectorAll("div, section, span");
      for (const el of blocks) {
        if (el.getAttribute(HIDDEN_ATTR) === "1" || el.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
        if (el.closest("#pane-side")) continue;
        if (isProtectedNode(el)) continue;

        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (txt.length < 14 || txt.length > 260) continue;

        if (NAG_BANNER_RE.test(txt)) {
          // Idz delikatnie w gore do calego kafelka banera (wysokosc max 180px, bez inputow wyszukiwarki)
          let box = el;
          let cur = el.parentElement;
          while (cur && cur !== side && side.contains(cur) && !isProtectedNode(cur)) {
            if (cur.querySelector('input, [contenteditable="true"], [role="textbox"], #pane-side')) break;
            const r = cur.getBoundingClientRect();
            if (r.height > 190 || r.height === 0) break;
            box = cur;
            cur = cur.parentElement;
          }
          hideNode(box, "nag-banner", "banners");
        }
      }
    }

    // 2. Karty "Znajdz kanaly / Polecane kanaly" (np. pod Statusami w zakladce Aktualizacje)
    for (const root of roots) {
      const candidates = root.querySelectorAll("section, div");
      for (const el of candidates) {
        if (el.getAttribute(HIDDEN_ATTR) === "1" || el.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
        if (el.closest("#main, #pane-side, #wak-con-panel")) continue;
        if (isProtectedNode(el)) continue;

        // Szukaj naglowka sekcji Kanalow
        if (el.children.length > 2) continue;
        const txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (txt.length < 6 || txt.length > 90) continue;

        if (CHANNELS_PROMO_RE.test(txt)) {
          let section = el;
          let cur = el.parentElement;
          while (cur && cur !== root && !isProtectedNode(cur)) {
            const cTxt = (cur.textContent || "").slice(0, 120);
            // Zatrzymaj sie, zanim dotkniesz sekcji "Status" / "Mój status"
            if (/(mój\s+status|my\s+status|ostatnie\s+aktualizacje|recent\s+updates)/i.test(cTxt)) break;
            const r = cur.getBoundingClientRect();
            if (r.height > 460) break;
            section = cur;
            cur = cur.parentElement;
          }
          hideNode(section, "channels-promo-section", "channels");
        }
      }
    }
  }

  function runCleanupPass() {
    if (instanceDestroyed) return;
    cleanButtonsAndTabs();
    cleanMetaAiChatAndSearch();
    cleanNagBannersAndChannelCards();

    const total = stats.metaAi + stats.channels + stats.communities + stats.banners;
    if (!loggedFirstClean && total > 0) {
      loggedFirstClean = true;
      console.log("[WAk Anti-Clutter v1] Posprzatano:", Object.assign({}, stats));
    }
  }

  let scanRaf = 0;
  function scheduleCleanup() {
    if (scanRaf || instanceDestroyed) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      try {
        runCleanupPass();
      } catch (err) {
        console.error("[WAk Anti-Clutter v1]", err);
      }
    });
  }

  // =========================================================================
  // 5. CYKL ZYCIA + DIAGNOSTYKA + CLEANUP
  // =========================================================================
  let bodyObs = null;
  let periodicTimer = 0;

  window.__wakAntiClutterDiag = () => {
    const hiddenNodes = document.querySelectorAll(`[${HIDDEN_ATTR}="1"]`);
    const byReason = {};
    hiddenNodes.forEach(n => {
      const r = n.getAttribute(REASON_ATTR) || "unknown";
      byReason[r] = (byReason[r] || 0) + 1;
    });
    const info = { ver: "AC-v1", hiddenNow: hiddenNodes.length, stats: Object.assign({}, stats), byReason };
    console.log("[WAk Anti-Clutter Diag]", info);
    return info;
  };

  window.__wakAntiClutterCleanup = () => {
    instanceDestroyed = true;
    if (bodyObs) {
      bodyObs.disconnect();
      bodyObs = null;
    }
    if (periodicTimer) {
      clearInterval(periodicTimer);
      periodicTimer = 0;
    }
    const st = document.getElementById(STYLE_ID);
    if (st) st.remove();
    document.querySelectorAll(`[${HIDDEN_ATTR}]`).forEach(el => {
      el.removeAttribute(HIDDEN_ATTR);
      el.removeAttribute(REASON_ATTR);
    });
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }

    injectStyles();
    runCleanupPass();

    bodyObs = new MutationObserver(() => {
      if (instanceDestroyed) return;
      scheduleCleanup();
    });
    bodyObs.observe(document.body, { childList: true, subtree: true });

    // Co 2s lekkie dosprzatniecie (np. po opoznionej inicjalizacji #wak-bottom-nav)
    periodicTimer = setInterval(() => {
      if (!instanceDestroyed) runCleanupPass();
    }, 2000);

    console.log("[WAk Anti-Clutter v1] Aktywny! (Ukrywa Meta AI, Kanaly, Spolecznosci i zbedne banery)");
  }

  start();
})();
