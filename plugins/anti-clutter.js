(() => {
  if (window.__wakAntiClutterV3) return;

  if (typeof window.__wakAntiClutterCleanup === "function") {
    try { window.__wakAntiClutterCleanup(); } catch (_) {}
  } else if (window.__wakAntiClutterV1) {
    console.log("[WAk Anti-Clutter v3] Wykryto stara wersje w pamieci — zrestartuj WAk.");
    return;
  }

  window.__wakAntiClutterV3 = true;
  window.__wakAntiClutterV2 = true;
  window.__wakAntiClutterV1 = true;

  const STYLE_ID = "wak-anti-clutter-v3-style";
  const HIDDEN_ATTR = "data-wak-ac-hide";
  const REASON_ATTR = "data-wak-ac-reason";

  let instanceDestroyed = false;

  // =========================================================================
  // 1. REGEXY CELOWANE (NA DOLE ZOSTAWIAJA TYLKO: CZATY, POL. I TY)
  // =========================================================================
  const META_AI_LABEL_RE = /(meta\s*ai|zapytaj\s+meta\s*ai|ask\s+meta\s*ai|ai\s+studio|czat\s+z\s+ai)/i;
  const META_AI_ICON_RE = /(meta[-_]?ai|ai[-_]?studio|ai[-_]?ring|sparkles[-_]?ai|ic[-_]?meta[-_]?ai)/i;
  const META_AI_EXACT_RE = /^meta\s*ai$/i;

  const STATUS_TAB_RE = /^(status|statusy|aktualizacje|updates)$/i;
  const STATUS_ICON_RE = /(^|[\s_-])(status-outline|status-filled|status-refreshed|status-v3|status-tab|ic-status|wds-ic-status)($|[\s_-])/i;

  const CHANNELS_TAB_RE = /^(kanały|kanał\.?|channels?|biuletyny|newsletters?)$/i;
  const CHANNELS_ICON_RE = /(newsletter|channel-tab|channels-tab|ic-channels|ic-newsletter)/i;

  const COMMUNITIES_TAB_RE = /^(społ\.?|społeczności|communit(y|ies))$/i;
  const COMMUNITIES_ICON_RE = /(communit|ic-community|community-tab)/i;

  // Z kotwicami ^ i $, zeby "Społ." NIGDY nie dopasowalo sie do "Poł."!
  const KEEP_NAV_EXACT_RE = /^(czaty|czat|chats?|poł\.?|połączenia|calls?|telefon|ty|you|ja|profil|ustawienia|settings)$/i;
  const HIDE_NAV_EXACT_RE = /^(status|statusy|aktualizacje|updates|społ\.?|społeczności|communit(y|ies)|kanały|kanał\.?|channels?|biuletyny|newsletters?|meta\s*ai)$/i;
  const HIDE_NAV_META_RE = /(status|aktualiz|update|społ|communit|kanał|channel|newsletter|meta\s*ai)/i;

  const DOWNLOAD_APP_RE = /(pobierz\s+(aplikację\s+)?whatsapp|pobierz\s+na\s+(windows|mac)|get\s+whatsapp\s+for|download\s+(whatsapp|desktop\s+app)|zainstaluj\s+whatsapp)/i;
  const DOWNLOAD_ICON_RE = /(download[-_]?app|desktop[-_]?download|wa[-_]?desktop|ic[-_]?download[-_]?app)/i;

  const NAG_BANNER_RE = /(otrzymuj\s+powiadomienia\s+o\s+nowych\s+wiadomościach|włącz\s+powiadomienia\s+na\s+pulpicie|turn\s+on\s+desktop\s+notifications|get\s+notified\s+of\s+new\s+messages|pobierz\s+whatsapp\s+dla\s+systemu|get\s+whatsapp\s+for\s+(windows|mac)|połączenie\s+z\s+komputerem\s+zostało\s+przerwane|bądź\s+na\s+bieżąco\s+z\s+kanałami|stay\s+updated\s+on\s+topics|przedstawiamy\s+społeczności|introducing\s+communities|twórz\s+społeczności|zorganizuj\s+powiązane\s+grupy)/i;

  const CHANNELS_PROMO_RE = /(znajdź\s+kanały|odkryj\s+kanały|poznaj\s+kanały|polecane\s+kanały|find\s+channels|explore\s+channels|discover\s+channels|kanały\s+do\s+obserwowania)/i;

  const MENU_AI_ITEM_RE = /^(zapytaj\s+meta\s*ai|ask\s+meta\s*ai)$/i;

  // =========================================================================
  // 2. STYLE GLOBALNE O WYSOKIEJ SPECYFICZNOSCI (PRZEBIJAJA mobile-view-v68)
  // =========================================================================
  function injectStyles() {
    ["wak-anti-clutter-v1-style", "wak-anti-clutter-v2-style", STYLE_ID].forEach(id => {
      const old = document.getElementById(id);
      if (old) old.remove();
    });

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      html [${HIDDEN_ATTR}="1"],
      html.wak-v62 [${HIDDEN_ATTR}="1"],
      html.wak-v62 #wak-bottom-nav [${HIDDEN_ATTR}="1"],
      html.wak-v62 #wak-bottom-nav > [${HIDDEN_ATTR}="1"],
      html.wak-v62 #app [${HIDDEN_ATTR}="1"] {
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

      /* Natychmiastowe ukrywanie po znanych selektorach */
      html [data-testid="meta-ai-fab"],
      html [data-testid*="meta-ai" i],
      html [data-testid="alert-notification"],
      html [data-testid="notification-banner"],
      html [data-testid="desktop-upsell"],
      html [data-testid="download-app-banner"],
      html [data-testid="newsletter-tab"],
      html [data-testid="channels-tab"],
      html [data-testid="community-tab"],
      html [data-testid="communities-tab"],
      html [data-testid="status-tab"],
      html [data-testid="status-v3-tab"],
      html button[aria-label*="Meta AI" i],
      html [role="button"][aria-label*="Meta AI" i],
      html button[title*="Meta AI" i],
      html [role="button"][title*="Meta AI" i],
      html button[aria-label="Status" i],
      html button[aria-label="Aktualizacje" i],
      html button[aria-label="Updates" i],
      html [role="button"][aria-label="Status" i],
      html [role="button"][aria-label="Aktualizacje" i],
      html [role="button"][aria-label="Updates" i],
      html button[aria-label="Kanały" i],
      html button[aria-label="Channels" i],
      html [role="button"][aria-label="Kanały" i],
      html [role="button"][aria-label="Channels" i],
      html button[aria-label="Społeczności" i],
      html button[aria-label="Społ." i],
      html button[aria-label="Communities" i],
      html [role="button"][aria-label="Społeczności" i],
      html [role="button"][aria-label="Społ." i],
      html [role="button"][aria-label="Communities" i],
      html button[aria-label*="Pobierz WhatsApp" i],
      html button[aria-label*="Get WhatsApp" i] {
        display: none !important;
      }

      /* Dolny pasek WAk: 3 pozostale zakladki (Czaty, Pol., Ty) rowno po 1/3 szerokosci */
      html.wak-v62 #wak-bottom-nav,
      html #wak-bottom-nav,
      html [data-wak-ac-nav="1"] {
        display: flex !important;
        flex-direction: row !important;
        align-items: center !important;
        justify-content: space-evenly !important;
        grid-template-columns: none !important;
      }
      html.wak-v62 #wak-bottom-nav > *:not([${HIDDEN_ATTR}="1"]),
      html [data-wak-ac-nav="1"] > *:not([${HIDDEN_ATTR}="1"]) {
        flex: 1 1 0% !important;
        min-width: 0 !important;
        max-width: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // 3. OCHRONA KRYTYCZNYCH KONTENEROW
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
    bottomNav: 0,
    status: 0,
    metaAi: 0,
    channels: 0,
    communities: 0,
    banners: 0
  };
  let loggedNavOnce = false;
  let loggedFirstClean = false;

  function hideNode(el, reason, statKey) {
    if (!el || isProtectedNode(el)) return false;
    const already = el.getAttribute(HIDDEN_ATTR) === "1";
    el.setAttribute(HIDDEN_ATTR, "1");
    el.setAttribute(REASON_ATTR, reason);
    // Inline !important przebije nawet #wak-bottom-nav button { display: flex !important; } z v6.8!
    if (el.style.getPropertyValue("display") !== "none" || el.style.getPropertyPriority("display") !== "important") {
      el.style.setProperty("display", "none", "important");
    }
    if (!already && statKey && typeof stats[statKey] === "number") {
      stats[statKey]++;
    }
    return !already;
  }

  function cleanText(raw) {
    return (raw || "").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim();
  }

  function stripTrailingCount(txt) {
    // np. "Czaty 3" lub "Status 1" -> "Czaty" / "Status"
    return cleanText(txt).replace(/\s*\d+\+?$/, "").trim();
  }

  function getElementMeta(el) {
    if (!el || el.nodeType !== 1) return { label: "", aria: "", icon: "", text: "", cleanTxt: "" };
    const aria = cleanText(el.getAttribute("aria-label"));
    const title = cleanText(el.getAttribute("title"));
    const testid = cleanText(el.getAttribute("data-testid"));
    const dataTab = cleanText(
      el.getAttribute("data-tab") ||
      el.getAttribute("data-wak-tab") ||
      el.getAttribute("data-key") ||
      el.id ||
      ""
    );
    const label = [aria, title, testid, dataTab].filter(Boolean).join(" ").trim();

    const iconParts = [];
    const ownIcon = el.getAttribute("data-icon");
    if (ownIcon) iconParts.push(ownIcon);
    const childIcons = el.querySelectorAll ? el.querySelectorAll("[data-icon], svg title") : [];
    for (const ic of childIcons) {
      if (ic.tagName && ic.tagName.toLowerCase() === "title") {
        if (ic.textContent) iconParts.push(cleanText(ic.textContent));
      } else {
        const di = ic.getAttribute("data-icon");
        if (di) iconParts.push(di);
      }
    }

    const rawTxt = cleanText(el.textContent);
    const shortTxt = rawTxt.length <= 60 ? rawTxt : "";
    return {
      label,
      aria: aria || title,
      icon: iconParts.join(" "),
      text: shortTxt,
      cleanTxt: stripTrailingCount(shortTxt)
    };
  }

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
  // 4. DEDYKOWANE CZYSZCZENIE DOLNEGO PASKA (ZOSTAWIA TYLKO: CZATY, POL., TY)
  // =========================================================================
  function findBottomNavContainer() {
    const direct = document.getElementById("wak-bottom-nav");
    if (direct && direct.isConnected) return direct;

    // Fallback: znajdz pasek przy dolnej krawedzi zawierajacy "Czaty" i "Status" / "Społ." / "Poł."
    const vh = window.innerHeight || 720;
    const candidates = document.querySelectorAll("nav, footer, div");
    for (const el of candidates) {
      if (!el.isConnected || el.id === "app" || el.id === "main" || el.id === "side") continue;
      if (el.closest("#main, #side, #wak-con-panel")) continue;
      const r = el.getBoundingClientRect();
      if (r.height < 40 || r.height > 96 || r.bottom < vh - 24 || r.width < 260) continue;
      const t = cleanText(el.textContent);
      if (t.length > 80) continue;
      if (/czaty/i.test(t) && /(status|społ|poł)/i.test(t)) {
        return el;
      }
    }
    return null;
  }

  function cleanWakBottomNav() {
    const nav = findBottomNavContainer();
    if (!nav) return;

    // Jesli zakladki siedza w jednym wewnetrznym kontenerze, zejdz o poziom nizej
    let container = nav;
    while (container.children.length === 1 && container.firstElementChild && container.firstElementChild.children.length >= 3) {
      container = container.firstElementChild;
    }

    container.setAttribute("data-wak-ac-nav", "1");
    container.style.setProperty("display", "flex", "important");
    container.style.setProperty("justify-content", "space-evenly", "important");

    let tabItems = Array.from(container.children).filter(c => c.nodeType === 1);
    if (tabItems.length < 3) {
      tabItems = Array.from(nav.querySelectorAll('button, [role="button"], [role="tab"], a'));
    }

    const kept = [];
    const hidden = [];

    for (const item of tabItems) {
      const meta = getElementMeta(item);
      const t = meta.cleanTxt;
      const a = stripTrailingCount(meta.aria);
      const combined = `${t} ${meta.label} ${meta.icon}`.trim();

      const shouldHide =
        HIDE_NAV_EXACT_RE.test(t) ||
        HIDE_NAV_EXACT_RE.test(a) ||
        (!KEEP_NAV_EXACT_RE.test(t) && !KEEP_NAV_EXACT_RE.test(a) && HIDE_NAV_META_RE.test(combined));

      if (shouldHide) {
        hideNode(item, "bottom-nav-tab", "bottomNav");
        hidden.push(t || a || meta.label || "?");
      } else {
        // Upewnij sie, ze 3 pozostale zakladki rowno wypelniaja szerokosc paska
        item.style.setProperty("flex", "1 1 0%", "important");
        item.style.setProperty("min-width", "0px", "important");
        kept.push(t || a || "?");
      }
    }

    if (!loggedNavOnce && (kept.length > 0 || hidden.length > 0)) {
      loggedNavOnce = true;
      console.log("[WAk Anti-Clutter v3] Dolny pasek:", { id: nav.id || "auto", zostaly: kept, ukryte: hidden });
    }
  }

  // =========================================================================
  // 5. SKANERY NATYWNYCH PRZYCISKOW, META AI, STATUSU, KANALOW, SPOLECZNOSCI
  // =========================================================================
  function cleanButtonsAndTabs() {
    const btns = document.querySelectorAll('button, [role="button"], [role="tab"], a[role="button"]');
    for (const btn of btns) {
      if (btn.getAttribute(HIDDEN_ATTR) === "1") continue;
      if (btn.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
      if (btn.closest("#wak-bottom-nav, [data-wak-ac-nav='1']")) continue;
      if (btn.closest("#main .message-in, #main .message-out, #wak-con-panel, #wak-msg-sheet-host, #wak-ad-drawer-host")) {
        continue;
      }

      const meta = getElementMeta(btn);
      const t = meta.cleanTxt;
      const a = stripTrailingCount(meta.aria);

      // 1. Meta AI
      if (
        META_AI_LABEL_RE.test(meta.label) ||
        META_AI_LABEL_RE.test(meta.text) ||
        META_AI_ICON_RE.test(meta.icon)
      ) {
        hideNode(resolveButtonHideTarget(btn), "meta-ai-btn", "metaAi");
        continue;
      }

      // 2. Zakladka Status (tylko poza #main)
      if (
        !btn.closest("#main") &&
        (
          STATUS_TAB_RE.test(a) ||
          STATUS_TAB_RE.test(t) ||
          STATUS_ICON_RE.test(meta.icon)
        )
      ) {
        hideNode(resolveButtonHideTarget(btn), "status-tab", "status");
        continue;
      }

      // 3. Zakladka Kanaly
      if (
        CHANNELS_TAB_RE.test(a) ||
        CHANNELS_TAB_RE.test(t) ||
        CHANNELS_ICON_RE.test(meta.icon)
      ) {
        hideNode(resolveButtonHideTarget(btn), "channels-tab", "channels");
        continue;
      }

      // 4. Zakladka Spolecznosci / Spol. (nie rusza "Nowa grupa")
      if (
        COMMUNITIES_TAB_RE.test(a) ||
        COMMUNITIES_TAB_RE.test(t) ||
        (COMMUNITIES_ICON_RE.test(meta.icon) && !/group|grupa/i.test(meta.label))
      ) {
        hideNode(resolveButtonHideTarget(btn), "communities-tab", "communities");
        continue;
      }

      // 5. Pobierz WhatsApp na komputer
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
        if (firstTitle && META_AI_EXACT_RE.test(cleanText(firstTitle.getAttribute("title")))) {
          hideNode(row, "meta-ai-chat-row", "metaAi");
        }
      }
    }

    const side = document.getElementById("side");
    if (side) {
      const aiIcons = side.querySelectorAll('[data-icon*="meta-ai" i], [data-icon*="ai-ring" i], img[alt*="Meta AI" i], svg[aria-label*="Meta AI" i]');
      for (const ic of aiIcons) {
        const target = ic.closest('button, [role="button"]') || ic;
        if (!target.querySelector('input, [contenteditable="true"], [role="textbox"]')) {
          hideNode(target, "meta-ai-search-icon", "metaAi");
        }
      }

      const searchPlaceholders = side.querySelectorAll("div, span");
      for (const el of searchPlaceholders) {
        if (el.children.length > 0) continue;
        const txt = cleanText(el.textContent);
        if (txt.length > 0 && txt.length < 48 && /meta\s*ai/i.test(txt) && /(wyszukaj|szukaj|search)/i.test(txt)) {
          el.textContent = "Szukaj czatu...";
        }
      }
    }

    const menuItems = document.querySelectorAll('ul li, [role="menuitem"], [data-wak-mf-item="1"]');
    for (const item of menuItems) {
      if (item.getAttribute(HIDDEN_ATTR) === "1") continue;
      const txt = cleanText(item.textContent);
      if (MENU_AI_ITEM_RE.test(txt)) {
        hideNode(item, "meta-ai-menu-item", "metaAi");
      }
    }
  }

  function cleanNagBannersAndChannelCards() {
    const side = document.getElementById("side");
    const app = document.getElementById("app");
    const roots = [side, app].filter(Boolean);

    if (side) {
      const blocks = side.querySelectorAll("div, section, span");
      for (const el of blocks) {
        if (el.getAttribute(HIDDEN_ATTR) === "1" || el.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
        if (el.closest("#pane-side")) continue;
        if (isProtectedNode(el)) continue;

        const txt = cleanText(el.textContent);
        if (txt.length < 14 || txt.length > 260) continue;

        if (NAG_BANNER_RE.test(txt)) {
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

    for (const root of roots) {
      const candidates = root.querySelectorAll("section, div");
      for (const el of candidates) {
        if (el.getAttribute(HIDDEN_ATTR) === "1" || el.closest(`[${HIDDEN_ATTR}="1"]`)) continue;
        if (el.closest("#main, #pane-side, #wak-con-panel")) continue;
        if (isProtectedNode(el)) continue;

        if (el.children.length > 2) continue;
        const txt = cleanText(el.textContent);
        if (txt.length < 6 || txt.length > 90) continue;

        if (CHANNELS_PROMO_RE.test(txt)) {
          let section = el;
          let cur = el.parentElement;
          while (cur && cur !== root && !isProtectedNode(cur)) {
            const cTxt = cleanText(cur.textContent).slice(0, 120);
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
    cleanWakBottomNav();
    cleanButtonsAndTabs();
    cleanMetaAiChatAndSearch();
    cleanNagBannersAndChannelCards();

    const total = stats.bottomNav + stats.status + stats.metaAi + stats.channels + stats.communities + stats.banners;
    if (!loggedFirstClean && total > 0) {
      loggedFirstClean = true;
      console.log("[WAk Anti-Clutter v3] Posprzatano:", Object.assign({}, stats));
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
        console.error("[WAk Anti-Clutter v3]", err);
      }
    });
  }

  // =========================================================================
  // 6. CYKL ZYCIA + DIAGNOSTYKA + CLEANUP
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
    const nav = findBottomNavContainer();
    const visibleTabs = nav
      ? Array.from(nav.querySelectorAll("button, [role='button'], [role='tab'], a, div"))
          .filter(c => c.parentElement === nav && c.getAttribute(HIDDEN_ATTR) !== "1")
          .map(c => cleanText(c.textContent))
      : [];
    const info = { ver: "AC-v3", visibleTabs, hiddenNow: hiddenNodes.length, stats: Object.assign({}, stats), byReason };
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
      el.style.removeProperty("display");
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

    periodicTimer = setInterval(() => {
      if (!instanceDestroyed) runCleanupPass();
    }, 1200);

    console.log("[WAk Anti-Clutter v3] Aktywny! (Dolny pasek: tylko Czaty, Pol., Ty + twarde display:none inline)");
  }

  start();
})();
