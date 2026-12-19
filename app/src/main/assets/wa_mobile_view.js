(() => {
  if (window.__wakMobileViewV5) return;
  window.__wakMobileViewV5 = true;

  // Wyczyść stare arkusze i klasy z v1–v4
  [
    "wak-mobile-view-style",
    "wak-mobile-view-v2-style",
    "wak-mobile-view-v3-style",
    "wak-mobile-view-v4-style"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  document.documentElement.classList.remove(
    "wak-v2", "wak-v3", "wak-v4",
    "wak-view-login", "wak-view-list", "wak-view-chat",
    "wak-mode-login", "wak-mode-list", "wak-mode-chat", "wak-mode-info", "wak-has-ldrawer"
  );

  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement("meta");
    vp.name = "viewport";
    document.head.appendChild(vp);
  }
  vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";

  const style = document.createElement("style");
  style.id = "wak-mobile-view-v5-style";
  style.textContent = `
    html.wak-v5,
    html.wak-v5 body {
      width: 100vw !important;
      max-width: 100vw !important;
      height: 100dvh !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: hidden !important;
    }

    html.wak-v5 #app,
    html.wak-v5 .wak-unlock {
      min-width: 0 !important;
      max-width: 100vw !important;
      box-sizing: border-box !important;
    }

    /* Główny rząd: poziomy flex */
    html.wak-v5 .wak-outer-row {
      display: flex !important;
      flex-direction: row !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: 100dvh !important;
      overflow: hidden !important;
    }

    /* Wąski lewy pasek ikon */
    html.wak-v5 .wak-rail-col {
      flex: 0 0 52px !important;
      width: 52px !important;
      min-width: 52px !important;
      max-width: 52px !important;
      height: 100% !important;
      overflow: hidden !important;
      z-index: 5 !important;
    }

    html.wak-v5.wak-mode-chat .wak-rail-col,
    html.wak-v5.wak-mode-info .wak-rail-col {
      display: none !important;
    }

    /* Kontener roboczy obok paska ikon */
    html.wak-v5 .wak-workspace {
      display: flex !important;
      flex-direction: row !important;
      flex: 1 1 0% !important;
      width: auto !important;
      min-width: 0 !important;
      max-width: 100% !important;
      height: 100% !important;
      position: relative !important;
      overflow: hidden !important;
    }

    /* Aktywna kolumna / zakładka / szuflada / czat na 100% dostępnej szerokości */
    html.wak-v5 .wak-pane-full {
      flex: 1 1 100% !important;
      flex-basis: 100% !important;
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      height: 100% !important;
      left: 0 !important;
      right: 0 !important;
      box-sizing: border-box !important;
    }

    html.wak-v5 .wak-pane-hide {
      display: none !important;
    }

    /* Otwarty czat */
    html.wak-v5.wak-mode-chat #main {
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      flex: 1 1 100% !important;
    }

    html.wak-v5.wak-mode-chat #main header,
    html.wak-v5.wak-mode-chat #main footer {
      max-width: 100vw !important;
      min-width: 0 !important;
      box-sizing: border-box !important;
    }

    html.wak-v5.wak-mode-chat #main footer {
      padding-left: 6px !important;
      padding-right: 6px !important;
    }

    /* Logowanie */
    html.wak-v5.wak-mode-login,
    html.wak-v5.wak-mode-login body,
    html.wak-v5.wak-mode-login #app {
      overflow-y: auto !important;
      overflow-x: hidden !important;
    }

    /* === DOPASOWANIE WSZYSTKICH OKIENEK / MODALI (Edytuj, Usuń, Przekaż, itp.) === */
    html.wak-v5 [data-animate-modal-backdrop="true"],
    html.wak-v5 .wak-modal-backdrop {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      height: 100dvh !important;
      padding: 12px !important;
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
    }

    html.wak-v5 [data-animate-modal-popup="true"],
    html.wak-v5 .wak-modal-fit {
      width: calc(100vw - 24px) !important;
      max-width: calc(100vw - 24px) !important;
      min-width: 0 !important;
      max-height: calc(100dvh - 32px) !important;
      margin: 0 auto !important;
      left: auto !important;
      right: auto !important;
      box-sizing: border-box !important;
      overflow-x: hidden !important;
      overflow-y: auto !important;
    }

    html.wak-v5 [data-animate-modal-popup="true"] *,
    html.wak-v5 .wak-modal-fit * {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }

    html.wak-v5 [data-animate-modal-popup="true"] div,
    html.wak-v5 .wak-modal-fit div {
      min-width: 0 !important;
    }

    html.wak-v5 [data-animate-modal-body="true"] {
      width: 100% !important;
      max-width: 100% !important;
      min-width: 0 !important;
      padding-left: 14px !important;
      padding-right: 14px !important;
      box-sizing: border-box !important;
    }

    /* Zawijanie przycisków w dialogach typu "Usunąć wiadomość?" */
    html.wak-v5 .wak-modal-btns {
      display: flex !important;
      flex-wrap: wrap !important;
      justify-content: flex-end !important;
      gap: 8px !important;
      width: 100% !important;
    }

    /* Menu kontekstowe nie wychodzi poza ekran */
    html.wak-v5 [role="menu"],
    html.wak-v5 .wak-menu-fit {
      max-width: calc(100vw - 16px) !important;
      max-height: calc(100dvh - 24px) !important;
      overflow-y: auto !important;
      box-sizing: border-box !important;
    }

    /* Przycisk Wstecz w nagłówku rozmowy */
    #wak-back-btn {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 36px !important;
      height: 36px !important;
      margin-right: 6px !important;
      border-radius: 50% !important;
      border: none !important;
      background: rgba(255, 255, 255, 0.10) !important;
      color: #f1f5f9 !important;
      font-size: 20px !important;
      line-height: 1 !important;
      cursor: pointer !important;
      flex-shrink: 0 !important;
      z-index: 10 !important;
      touch-action: manipulation !important;
    }
    #wak-back-btn:active {
      transform: scale(0.92);
      background: rgba(56, 189, 248, 0.28) !important;
    }

    /* Blokada systemowego "Kopiuj / Zaznacz wszystko" z Androida przy przytrzymaniu wiadomości i czatów */
    html.wak-v5 #pane-side [role="listitem"],
    html.wak-v5 #pane-side [role="row"],
    html.wak-v5 #main [role="row"],
    html.wak-v5 #main [role="row"] .selectable-text,
    html.wak-v5 #main [role="row"] [data-testid="selectable-text"] {
      -webkit-user-select: none !important;
      user-select: none !important;
      -webkit-touch-callout: none !important;
    }

    /* Pola wpisywania i edycji muszą pozostać w pełni edytowalne */
    html.wak-v5 input,
    html.wak-v5 textarea,
    html.wak-v5 [contenteditable="true"] {
      -webkit-user-select: text !important;
      user-select: text !important;
      -webkit-touch-callout: default !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-v5");

  let mode = "login"; // "login" | "list" | "chat" | "info"
  let activeRailTab = "chats"; // "chats" | "other" | "meta_ai"
  let hadMain = false;
  let lastChatName = "";
  let userClickChatUntil = 0;
  let exitCooldownUntil = 0;
  let suppressNextClickUntil = 0;

  let curRailCol = null;
  let curWorkspace = null;
  let curRightCol = null;
  let curWinner = null;
  let lastHoveredBubble = null;

  const managedFull = new Set();
  const managedHide = new Set();

  function setMode(next) {
    mode = next;
    const cl = document.documentElement.classList;
    cl.toggle("wak-mode-login", next === "login");
    cl.toggle("wak-mode-list", next === "list");
    cl.toggle("wak-mode-chat", next === "chat");
    cl.toggle("wak-mode-info", next === "info");
  }

  function resetManaged() {
    managedFull.forEach(el => el.classList.remove("wak-pane-full"));
    managedHide.forEach(el => el.classList.remove("wak-pane-hide"));
    managedFull.clear();
    managedHide.clear();
  }

  function markFull(el) {
    if (!el || el === curRailCol) return;
    el.classList.remove("wak-pane-hide");
    el.classList.add("wak-pane-full");
    managedHide.delete(el);
    managedFull.add(el);
  }

  function markHide(el) {
    if (!el || el === curRailCol) return;
    el.classList.remove("wak-pane-full");
    el.classList.add("wak-pane-hide");
    managedFull.delete(el);
    managedHide.add(el);
  }

  function directChildOf(parent, descendant) {
    let cur = descendant;
    while (cur && cur.parentElement && cur.parentElement !== parent) {
      cur = cur.parentElement;
    }
    return cur && cur.parentElement === parent ? cur : null;
  }

  function isElementVisibleByWA(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return false;
    if (el.style && el.style.display === "none") return false;
    return true;
  }

  function hasAnyContent(el) {
    if (!el) return false;
    if ((el.textContent || "").trim().length > 0) return true;
    return !!el.querySelector("img, svg, canvas, input, button");
  }

  function getChatName(main) {
    if (!main) return "";
    const header = main.querySelector("header");
    if (!header) return "";
    const titleEl =
      header.querySelector("span[title]") ||
      Array.from(header.querySelectorAll('span[dir="auto"]')).find(s => !s.closest("#wak-back-btn"));
    return titleEl ? (titleEl.textContent || "").trim() : "";
  }

  function exitChat() {
    userClickChatUntil = 0;
    exitCooldownUntil = Date.now() + 1200;
    lastChatName = getChatName(document.getElementById("main"));
    setMode("list");
    syncLayout();
  }

  function ensureBackButton(main) {
    if (!main) return;
    const header = main.querySelector("header");
    if (!header || header.querySelector("#wak-back-btn")) return;

    const btn = document.createElement("button");
    btn.id = "wak-back-btn";
    btn.type = "button";
    btn.textContent = "←";
    btn.setAttribute("aria-label", "Wróć do listy czatów");

    ["touchstart", "pointerdown", "mousedown"].forEach(ev => {
      btn.addEventListener(ev, e => {
        e.stopPropagation();
      }, true);
    });

    btn.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      exitChat();
    }, true);

    header.prepend(btn);
  }

  function findRailEl(app, side, main) {
    const cached = app.querySelector('[data-wak-role="rail"]');
    if (cached && (!side || !cached.contains(side)) && (!main || !cached.contains(main))) {
      return cached;
    }
    const candidates = app.querySelectorAll("header, nav");
    for (const el of candidates) {
      if ((side && (el.contains(side) || side.contains(el))) || (main && (el.contains(main) || main.contains(el)))) {
        continue;
      }
      const btns = el.querySelectorAll('button, [role="button"]');
      if (btns.length < 3) continue;
      const hasNavIcon = !!el.querySelector(
        '[data-icon*="chat"], [data-icon*="status"], [data-icon*="newsletter"], [data-icon*="communit"], [data-icon*="call"], [aria-label*="Czaty" i], [aria-label*="Chats" i], [aria-label*="Status" i], [aria-label*="Kanały" i], [aria-label*="Połączenia" i]'
      );
      if (hasNavIcon) {
        el.dataset.wakRole = "rail";
        return el;
      }
    }
    return null;
  }

  function isPlaceholderPane(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.querySelector("#side, #main, #pane-side")) return false;
    // Prawdziwe panele z polem wyszukiwania lub strzałką wstecz nie są zaślepkami
    if (el.querySelector('input, [contenteditable="true"], [data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')) {
      return false;
    }

    const txt = (el.textContent || "").toLowerCase();
    const markers = [
      "pobierz whatsapp",
      "download whatsapp",
      "połączenia głosowe i rozmowy wideo",
      "wyślij dokument",
      "zapytaj meta ai",
      "udostępnij statusy",
      "share status",
      "twórz społeczności",
      "stay connected with a community",
      "odkrywaj kanały",
      "odkryj kanały",
      "discover channels",
      "eksploruj kanały",
      "rozpocznij rozmowę",
      "nowy link do rozmowy",
      "zadzwoń pod numer",
      "twoje osobiste połączenia są w pełni zaszyfrowane",
      "twoje wiadomości osobiste w społecznościach są w pełni zaszyfrowane",
      "send and receive messages",
      "używaj whatsapp na komputerze"
    ];
    if (markers.some(m => txt.includes(m))) return true;

    const trimmed = txt.trim();
    if (trimmed.length > 0 && trimmed.length <= 28 && !el.querySelector('button, [role="button"]')) {
      return true;
    }
    return false;
  }

  function isRightDrawerCandidate(el, main) {
    if (!el || !main) return false;
    if (el.contains(main) || el.querySelector("#side")) return false;
    if (el.getAttribute("role") === "dialog") return false;
    if (isPlaceholderPane(el)) return false;
    if (!hasAnyContent(el)) return false;

    const hasClose = !!el.querySelector(
      '[data-icon="x"], [data-icon="back"], [data-icon="arrow-back"], [aria-label*="Zamknij" i], [aria-label*="Close" i], [aria-label*="Wstecz" i]'
    );
    const txt = (el.textContent || "").toLowerCase();
    const looksLikeRight =
      txt.includes("info o kontakcie") ||
      txt.includes("dane grupy") ||
      txt.includes("contact info") ||
      txt.includes("group info") ||
      txt.includes("wyszukaj wiadomości") ||
      txt.includes("search messages") ||
      txt.includes("multimedia, linki") ||
      txt.includes("media, links");

    return hasClose || looksLikeRight;
  }

  function unlockAncestors(el, app) {
    let cur = el;
    while (cur && cur !== document.body) {
      cur.classList.add("wak-unlock");
      if (cur === app) break;
      cur = cur.parentElement;
    }
  }

  function unlockDesktopMinWidths(app) {
    const queue = [[app, 0]];
    while (queue.length > 0) {
      const [node, depth] = queue.shift();
      if (!node || node.nodeType !== 1) continue;
      if (depth > 0 && depth <= 5) {
        const mw = parseFloat(getComputedStyle(node).minWidth) || 0;
        if (mw > 180) node.classList.add("wak-unlock");
      }
      if (depth < 5) {
        for (const ch of node.children) {
          if (ch.id === "side" || ch.id === "main") continue;
          queue.push([ch, depth + 1]);
        }
      }
    }
  }

  function expandNestedSplitAndDrawers(rootPane) {
    if (!rootPane) return;
    markFull(rootPane);

    let cur = rootPane;
    for (let depth = 0; depth < 7 && cur; depth++) {
      const kids = Array.from(cur.children).filter(c =>
        isElementVisibleByWA(c) &&
        c.getAttribute("role") !== "dialog" &&
        !c.hasAttribute("data-animate-modal-backdrop") &&
        hasAnyContent(c)
      );

      if (kids.length === 1) {
        if ((kids[0].tagName === "DIV" || kids[0].tagName === "SPAN") && kids[0].id !== "pane-side") {
          markFull(kids[0]);
          cur = kids[0];
          continue;
        }
        break;
      }

      if (kids.length >= 2) {
        // 1. Zawsze ukryj desktopowe zaślepki (Pobierz WhatsApp, Odkrywaj kanały, Twórz społeczności, Udostępnij statusy)
        const placeholders = kids.filter(k => isPlaceholderPane(k));
        const realPanes = kids.filter(k => !isPlaceholderPane(k));

        if (placeholders.length > 0 && realPanes.length > 0) {
          placeholders.forEach(p => markHide(p));
          if (realPanes.length === 1) {
            markFull(realPanes[0]);
            cur = realPanes[0];
            continue;
          }
        }

        const activePool = realPanes.length > 0 ? realPanes : kids;

        // 2. Jeśli wśród dzieci jest #side ORAZ otwarta szuflada lub inna zakładka -> ukryj #side, rozciągnij aktywny panel
        const sideChild = activePool.find(k => k.id === "side" || k.querySelector("#side"));
        const otherPanels = activePool.filter(k => k !== sideChild);

        if (sideChild && otherPanels.length > 0) {
          const backDrawer = otherPanels.find(k =>
            !!k.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')
          );
          if (backDrawer) {
            markHide(sideChild);
            otherPanels.forEach(o => { if (o !== backDrawer) markHide(o); });
            markFull(backDrawer);
            cur = backDrawer;
            continue;
          }
          if (activeRailTab === "other") {
            const tabPanel = otherPanels[otherPanels.length - 1];
            markHide(sideChild);
            otherPanels.forEach(o => { if (o !== tabPanel) markHide(o); });
            markFull(tabPanel);
            cur = tabPanel;
            continue;
          }
        }

        // 3. Jeśli nadal 2 poziome panele obok siebie (np. lewa zakładka + nierozpoznana prawa kolumna w trybie listy)
        const cs = getComputedStyle(cur);
        const isRowFlex = (cs.display.includes("flex") && cs.flexDirection !== "column") || cs.display.includes("grid");
        if (mode === "list" && isRowFlex && activePool.length === 2) {
          const r0 = activePool[0].getBoundingClientRect();
          const r1 = activePool[1].getBoundingClientRect();
          // Tylko gdy to dwie wysokie kolumny (nie zwykły nagłówek z dwoma przyciskami)
          if (r0.height > window.innerHeight * 0.55 && r1.height > window.innerHeight * 0.55) {
            const keep = activePool[0];
            const hide = activePool[1];
            markFull(keep);
            markHide(hide);
            cur = keep;
            continue;
          }
        }
      }
      break;
    }

    // Zdejmij desktopowe ograniczenia szerokości (30–45%) ze szuflad (Zarchiwizowane, Nowy czat, Profil)
    const drawerAnchors = rootPane.querySelectorAll(
      '[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]'
    );
    drawerAnchors.forEach(anchor => {
      if (anchor.closest("#main") || anchor.closest('[role="dialog"]')) return;
      let node = anchor.parentElement;
      while (node && node !== rootPane) {
        if (
          (node.tagName === "DIV" || node.tagName === "SPAN") &&
          !node.matches('header, footer, nav, button, [role="button"], [role="listitem"], [role="row"], [role="dialog"], [role="menu"]')
        ) {
          const cs = getComputedStyle(node);
          const r = node.getBoundingClientRect();
          const isFullHeightPane = r.height >= window.innerHeight * 0.45;
          const isNarrowDesktopCap =
            (cs.maxWidth && cs.maxWidth.endsWith("%") && parseFloat(cs.maxWidth) < 85) ||
            (cs.flexBasis && cs.flexBasis.endsWith("%") && parseFloat(cs.flexBasis) < 85) ||
            (isFullHeightPane && r.width > 40 && r.width < window.innerWidth - 70);

          if (isFullHeightPane && (isNarrowDesktopCap || cs.position === "absolute")) {
            markFull(node);
          }
        }
        node = node.parentElement;
      }
    });
  }

  function findStructure(app, side, main, railEl) {
    if (!railEl) return null;

    let outerRow = railEl.parentElement;
    while (outerRow && outerRow !== app) {
      const kids = Array.from(outerRow.children).filter(c => isElementVisibleByWA(c) && hasAnyContent(c));
      if (kids.length >= 2) {
        const hasOther = kids.some(c => c !== railEl && !c.contains(railEl));
        if (hasOther) break;
      }
      outerRow = outerRow.parentElement;
    }
    if (!outerRow || outerRow === app) return null;

    const railCol = directChildOf(outerRow, railEl);
    if (!railCol) return null;

    // Filtruj po hasAnyContent, żeby puste portale <div></div> nie blokowały zejścia do właściwego podziału 2 kolumn
    const otherTopKids = Array.from(outerRow.children).filter(c =>
      c !== railCol &&
      isElementVisibleByWA(c) &&
      c.getAttribute("role") !== "dialog" &&
      !c.hasAttribute("data-animate-modal-backdrop") &&
      hasAnyContent(c)
    );

    let workspaceRow = outerRow;
    if (otherTopKids.length === 1) {
      let ws = otherTopKids[0];
      ws.classList.add("wak-workspace");
      let guard = 0;
      while (guard++ < 6) {
        const sub = Array.from(ws.children).filter(c =>
          isElementVisibleByWA(c) &&
          c.getAttribute("role") !== "dialog" &&
          !c.hasAttribute("data-animate-modal-backdrop") &&
          hasAnyContent(c)
        );
        if (sub.length === 1 && (sub[0].tagName === "DIV" || sub[0].tagName === "SPAN") && !sub[0].id) {
          sub[0].classList.add("wak-workspace");
          ws = sub[0];
        } else {
          break;
        }
      }
      workspaceRow = ws;
    }

    return { outerRow, railCol, workspaceRow };
  }

  // === DOPASOWANIE MODALI I MENU KONTEKSTOWYCH DO EKRANU TELEFONU ===
  function fitModalsAndMenus() {
    const vw = window.innerWidth;

    // 1. Modale (Edytuj wiadomość, Usunąć wiadomość?, Przekaż, Zablokuj, itd.)
    const modals = new Set(document.querySelectorAll('[data-animate-modal-popup="true"], [role="dialog"]'));
    modals.forEach(modal => {
      if (modal.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return;
      if (modal.closest('[data-testid*="media-viewer"]')) return;

      // Jeśli to pełnoekranowy wrapper (backdrop), oznacz go jako backdrop a wnętrze jako popup
      const r = modal.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;

      const innerPopup = modal.querySelector('[data-animate-modal-popup="true"]');
      if (innerPopup && innerPopup !== modal) {
        modal.classList.add("wak-modal-backdrop");
        innerPopup.classList.add("wak-modal-fit");
      } else {
        modal.classList.add("wak-modal-fit");
        // Znajdź i wyśrodkuj pełnoekranowe tło (backdrop)
        let cur = modal.parentElement;
        for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
          const cs = getComputedStyle(cur);
          if (cur.hasAttribute("data-animate-modal-backdrop") || cs.position === "fixed") {
            cur.classList.add("wak-modal-backdrop");
            break;
          }
          cur = cur.parentElement;
        }
      }

      // Zawijaj rzędy przycisków akcji w modalu (np. Anuluj / Usuń u mnie / Usuń u wszystkich)
      const targetBox = innerPopup || modal;
      targetBox.querySelectorAll("div").forEach(d => {
        const directBtns = Array.from(d.children).filter(ch => ch.matches('button, [role="button"]'));
        if (directBtns.length >= 2) {
          d.classList.add("wak-modal-btns");
        }
      });
    });

    // 2. Menu kontekstowe / dropdowny — nie pozwól im wyjść poza krawędzie ekranu
    const menus = new Set(document.querySelectorAll('[role="menu"]'));
    document.querySelectorAll('[data-animate-dropdown-item="true"]').forEach(item => {
      let cur = item.parentElement;
      for (let i = 0; i < 5 && cur && cur !== document.body; i++) {
        const cs = getComputedStyle(cur);
        if (cs.position === "fixed" || cs.position === "absolute") {
          menus.add(cur);
          break;
        }
        cur = cur.parentElement;
      }
    });

    menus.forEach(menu => {
      menu.classList.add("wak-menu-fit");
      const r = menu.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      if (r.right > vw - 8) {
        const newLeft = Math.max(8, vw - r.width - 8);
        menu.style.left = newLeft + "px";
        menu.style.right = "auto";
      } else if (r.left < 8) {
        menu.style.left = "8px";
        menu.style.right = "auto";
      }
    });
  }

  function syncLayout() {
    const app = document.querySelector("#app");
    if (!app) return;

    const side = document.getElementById("side");
    const main = document.getElementById("main");
    const railEl = findRailEl(app, side, main);

    if (!railEl && !side) {
      hadMain = false;
      resetManaged();
      unlockDesktopMinWidths(app);
      setMode("login");
      fitModalsAndMenus();
      return;
    }

    const struct = findStructure(app, side, main, railEl);
    if (!struct) {
      fitModalsAndMenus();
      return;
    }

    const { outerRow, railCol, workspaceRow } = struct;

    outerRow.classList.add("wak-outer-row");
    railCol.classList.add("wak-rail-col");
    curRailCol = railCol;
    curWorkspace = workspaceRow;

    unlockAncestors(outerRow, app);
    unlockDesktopMinWidths(app);

    const cols = Array.from(workspaceRow.children).filter(c =>
      c !== railCol &&
      isElementVisibleByWA(c) &&
      c.getAttribute("role") !== "dialog" &&
      !c.hasAttribute("data-animate-modal-backdrop") &&
      hasAnyContent(c)
    );

    const mainCol = main ? directChildOf(workspaceRow, main) : null;
    const sideCol = side ? directChildOf(workspaceRow, side) : null;

    if (main) ensureBackButton(main);

    let rightCol = null;
    if (main && (mode === "chat" || mode === "info")) {
      for (const c of cols) {
        if (c === mainCol || c === sideCol) continue;
        if (isRightDrawerCandidate(c, main)) {
          rightCol = c;
          break;
        }
      }
    }
    curRightCol = rightCol;

    // === DECYZJA O TRYBIE ===
    const curName = getChatName(main);
    const now = Date.now();

    if (rightCol) {
      setMode("info");
    } else if (mode === "info" && !rightCol) {
      setMode(main && mainCol ? "chat" : "list");
    } else if (mode === "login") {
      lastChatName = curName;
      setMode("list");
    } else if (mode === "list") {
      if (main && mainCol && now > exitCooldownUntil) {
        const freshlyMounted = !hadMain;
        const userClickedAndReady =
          now < userClickChatUntil && (!lastChatName || curName !== lastChatName || freshlyMounted);
        if (freshlyMounted || userClickedAndReady) {
          userClickChatUntil = 0;
          lastChatName = curName;
          setMode("chat");
        }
      }
    } else if (mode === "chat") {
      if (!main || !mainCol) {
        setMode("list");
      } else if (curName) {
        lastChatName = curName;
      }
    }

    hadMain = !!(main && mainCol);

    // === APLIKOWANIE WIDOCZNOŚCI KOLUMN ===
    resetManaged();

    if (mode === "info" && rightCol) {
      cols.forEach(c => {
        if (c === rightCol) markFull(c);
        else markHide(c);
      });
      expandNestedSplitAndDrawers(rightCol);
      curWinner = rightCol;
      fitModalsAndMenus();
      return;
    }

    if (mode === "chat" && mainCol) {
      cols.forEach(c => {
        if (c === mainCol) markFull(c);
        else markHide(c);
      });
      curWinner = mainCol;
      fitModalsAndMenus();
      return;
    }

    // === TRYB LISTY I ZAKŁADEK ===
    const nonMainCols = cols.filter(c => c !== mainCol);
    const placeholderCols = nonMainCols.filter(c => c !== sideCol && isPlaceholderPane(c));
    const leftCols = nonMainCols.filter(c => !placeholderCols.includes(c));

    let winner = null;

    if (activeRailTab === "other") {
      const nonSide = leftCols.filter(c => c !== sideCol);
      if (nonSide.length > 0) {
        winner = nonSide[nonSide.length - 1];
      } else if (leftCols.length > 0) {
        winner = leftCols[leftCols.length - 1];
      } else if (placeholderCols.length > 0) {
        winner = placeholderCols[0];
      }
    } else {
      const drawerCol = leftCols.find(c =>
        c !== sideCol &&
        !!c.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')
      );
      if (drawerCol) {
        winner = drawerCol;
      } else if (sideCol) {
        winner = sideCol;
      } else if (leftCols.length > 0) {
        winner = leftCols[leftCols.length - 1];
      } else if (placeholderCols.length > 0) {
        winner = placeholderCols[0];
      }
    }

    if (winner) {
      cols.forEach(c => {
        if (c === winner) markFull(c);
        else markHide(c);
      });
      expandNestedSplitAndDrawers(winner);
      curWinner = winner;
    }

    fitModalsAndMenus();
  }

  // === SYMULACJA HOVERA (najechania myszką) PO TAPNIĘCIU DYMKA ===
  function simulateHover(el, x, y) {
    if (lastHoveredBubble && lastHoveredBubble !== el && lastHoveredBubble.isConnected) {
      lastHoveredBubble.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, view: window }));
      lastHoveredBubble.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, view: window }));
    }
    lastHoveredBubble = el;
    const base = {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: x,
      clientY: y,
      screenX: x,
      screenY: y,
      button: 0,
      buttons: 0
    };
    el.dispatchEvent(new MouseEvent("mouseover", base));
    el.dispatchEvent(new MouseEvent("mouseenter", { ...base, bubbles: false }));
    el.dispatchEvent(new MouseEvent("mousemove", base));
  }

  // === OBSŁUGA KLIKNIĘĆ ===
  document.addEventListener("click", e => {
    if (Date.now() < suppressNextClickUntil) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    const target = e.target;
    if (!target || !target.closest) return;

    // 1. Kliknięcie ikony na lewym pasku nawigacji
    if (curRailCol && curRailCol.contains(target)) {
      const btn = target.closest('button, [role="button"]');
      if (btn) {
        const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
        const allBtns = Array.from(curRailCol.querySelectorAll('button, [role="button"]'));
        const isFirst = allBtns[0] === btn;

        if (lbl.includes("meta ai")) {
          activeRailTab = "meta_ai";
          userClickChatUntil = Date.now() + 2400;
        } else if (isFirst || lbl.includes("czat") || lbl.includes("chat")) {
          activeRailTab = "chats";
          if (mode !== "list") setMode("list");
        } else {
          activeRailTab = "other";
          if (mode !== "list") setMode("list");
        }
      }
      setTimeout(syncLayout, 70);
      setTimeout(syncLayout, 260);
      setTimeout(syncLayout, 550);
      return;
    }

    // 2. Pojedyncze tapnięcie wiadomości w czacie = hover (pokazuje buźkę reakcji i strzałkę menu)
    if (mode === "chat") {
      const msgRow = target.closest('#main [role="row"]');
      if (
        msgRow &&
        !target.closest('a, button, [role="button"], img, video, audio, [contenteditable="true"], [role="menu"], [role="dialog"]')
      ) {
        simulateHover(target, e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2);
      }
      setTimeout(fitModalsAndMenus, 80);
      setTimeout(fitModalsAndMenus, 240);
      return;
    }

    if (mode !== "list") return;

    if (target.closest('header, [contenteditable="true"], input, [role="tab"], [role="menu"]')) {
      setTimeout(syncLayout, 100);
      return;
    }

    if (target.closest('[aria-label*="Zarchiwizowane" i], [aria-label*="Archived" i]')) {
      setTimeout(syncLayout, 90);
      setTimeout(syncLayout, 280);
      return;
    }

    // Kliknięcie rozmowy na liście czatów
    const inPaneSide = target.closest("#pane-side");
    if (inPaneSide) {
      if (target.closest("button")) return;
      const row = target.closest('[role="listitem"], [role="row"], [role="gridcell"]');
      if (row) {
        const rowTxt = (row.textContent || "").trim().toLowerCase();
        if (rowTxt === "zarchiwizowane" || rowTxt === "archived") {
          setTimeout(syncLayout, 90);
          return;
        }
        userClickChatUntil = Date.now() + 2000;
        setTimeout(() => {
          syncLayout();
          const m = document.getElementById("main");
          if (m && Date.now() > exitCooldownUntil && !curRightCol) {
            lastChatName = getChatName(m);
            setMode("chat");
            syncLayout();
          }
        }, 110);
      }
      return;
    }

    // Kliknięcie czatu w Zarchiwizowanych / Nowym czacie / Społecznościach / Kanałach
    const inListItem = target.closest('[role="listitem"], [role="row"]');
    if (inListItem && curWorkspace && curWorkspace.contains(inListItem)) {
      if (target.closest('button[aria-label*="Obserwuj" i], button[aria-label*="Follow" i]')) return;
      userClickChatUntil = Date.now() + 2000;
      setTimeout(syncLayout, 140);
      setTimeout(syncLayout, 360);
    }
  }, true);

  // === DŁUGIE PRZYTRZYMANIE PALCEM = PRAWY PRZYCISK MYSZY ===
  let lpTimer = 0;
  let lpStartX = 0;
  let lpStartY = 0;
  let lpTarget = null;
  let lpRow = null;

  function cancelLongPress() {
    if (lpTimer) {
      clearTimeout(lpTimer);
      lpTimer = 0;
    }
    lpTarget = null;
    lpRow = null;
  }

  function triggerContextMenuAt(el, row, x, y) {
    suppressNextClickUntil = Date.now() + 650;
    try {
      if (navigator.vibrate) navigator.vibrate(25);
    } catch {}
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch {}

    simulateHover(el, x, y);

    el.dispatchEvent(new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: x,
      clientY: y,
      screenX: x,
      screenY: y,
      button: 2,
      buttons: 2
    }));

    setTimeout(() => {
      const menuOpen = !!document.querySelector('[role="menu"], [data-animate-dropdown-item="true"]');
      if (!menuOpen && row) {
        const arrow = row.querySelector(
          '[data-icon*="down"], [data-icon*="chevron"], [aria-label*="Menu kontekstowe" i], [aria-label*="Context menu" i]'
        );
        if (arrow) {
          (arrow.closest('button, [role="button"]') || arrow).click();
        }
      }
      setTimeout(fitModalsAndMenus, 40);
      setTimeout(fitModalsAndMenus, 160);
    }, 95);
  }

  document.addEventListener("touchstart", e => {
    cancelLongPress();
    if (!e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    const el = e.target;
    if (!el || !el.closest) return;
    if (el.closest('header, footer, [contenteditable="true"], input, textarea, [role="menu"], [role="dialog"]')) return;

    const msgRow = el.closest('#main [role="row"]');
    const listRow = el.closest('#pane-side [role="listitem"], #pane-side [role="row"]');
    const row = msgRow || listRow;
    if (!row) return;

    lpStartX = t.clientX;
    lpStartY = t.clientY;
    lpTarget = el;
    lpRow = row;

    lpTimer = setTimeout(() => {
      const targetEl = lpTarget;
      const targetRow = lpRow;
      cancelLongPress();
      if (targetEl && targetEl.isConnected) {
        triggerContextMenuAt(targetEl, targetRow, lpStartX, lpStartY);
      }
    }, 380);
  }, { passive: true, capture: true });

  document.addEventListener("touchmove", e => {
    if (!lpTimer || !e.touches || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (Math.hypot(t.clientX - lpStartX, t.clientY - lpStartY) > 10) {
      cancelLongPress();
    }
  }, { passive: true, capture: true });

  document.addEventListener("touchend", cancelLongPress, { passive: true, capture: true });
  document.addEventListener("touchcancel", cancelLongPress, { passive: true, capture: true });

  // === OBSŁUGA GESTU / PRZYCISKU WSTECZ Z ANDROIDA ===
  window.__wakHandleBack = () => {
    // 1. Otwarte okienko modalne (Edytuj, Usuń, Przekaż)
    const openModal = document.querySelector('[data-animate-modal-popup="true"]');
    if (openModal) {
      const cancelBtn = openModal.querySelector(
        '[data-icon="x"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Anuluj"], [aria-label="Cancel"]'
      );
      if (cancelBtn) {
        (cancelBtn.closest('button, [role="button"]') || cancelBtn).click();
      } else {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
      }
      return true;
    }

    // 2. Otwarte menu kontekstowe
    if (document.querySelector('[role="menu"], [data-animate-dropdown-item="true"]')) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
      return true;
    }

    // 3. Podgląd zdjęcia / statusu
    const closeViewer = document.querySelector(
      '[data-icon="x-viewer"], [role="dialog"] [data-icon="x"], [role="dialog"] [aria-label="Zamknij"], [role="dialog"] [aria-label="Close"]'
    );
    if (closeViewer) {
      (closeViewer.closest('button, [role="button"]') || closeViewer).click();
      return true;
    }

    // 4. Prawa szuflada (Info o kontakcie / Szukaj) -> wróć do czatu
    if (mode === "info" && curRightCol) {
      const closeRight = curRightCol.querySelector(
        '[data-icon="x"], [data-icon="back"], [data-icon="arrow-back"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Wstecz"], [aria-label="Back"]'
      );
      if (closeRight) (closeRight.closest('button, [role="button"]') || closeRight).click();
      setMode(document.getElementById("main") ? "chat" : "list");
      syncLayout();
      return true;
    }

    // 5. Otwarty czat -> wróć na listę czatów
    if (mode === "chat") {
      exitChat();
      return true;
    }

    // 6. Otwarta szuflada (Zarchiwizowane, Nowy czat, podmenu Profilu) -> kliknij jej strzałkę wstecz
    if (mode === "list" && curWinner) {
      const backBtn = curWinner.querySelector(
        '[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]'
      );
      if (backBtn) {
        (backBtn.closest('button, [role="button"]') || backBtn).click();
        setTimeout(syncLayout, 90);
        return true;
      }
    }

    // 7. Inna zakładka niż Czaty -> wróć na Czaty
    if (mode === "list" && curRailCol && activeRailTab !== "chats") {
      activeRailTab = "chats";
      const chatsBtn = curRailCol.querySelector('[aria-label*="Czaty" i], [aria-label*="Chats" i], button, [role="button"]');
      if (chatsBtn) {
        chatsBtn.click();
        setTimeout(syncLayout, 90);
        return true;
      }
    }

    return false;
  };

  let syncTimer = 0;
  const scheduleSync = () => {
    if (syncTimer) return;
    syncTimer = setTimeout(() => {
      syncTimer = 0;
      syncLayout();
    }, 85);
  };

  const observer = new MutationObserver(scheduleSync);
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
  setInterval(syncLayout, 800);
  syncLayout();

  console.log("[WAk Mobile View v5] Aktywny!");
})();
