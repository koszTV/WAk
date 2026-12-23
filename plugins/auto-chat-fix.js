(() => {
  if (window.__wakAutoChatFixV1) return;
  window.__wakAutoChatFixV1 = true;

  const STYLE_ID = "wak-auto-chat-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  document.documentElement.classList.remove("wak-acf-guard", "wak-acf-to-chats");

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Podczas przełączania zakładek dolnego paska (#wak-bottom-nav) ukryj wizualnie nieproszone #main,
       zachowując jego obecność w DOM, żeby mobile-view-v68 nie spóźniło reakcji po zdjęciu blokady */
    html.wak-v62.wak-acf-on.wak-acf-guard #main {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
      z-index: -1 !important;
    }

    /* Trzymaj dolny pasek widoczny, gdyby mobile-view-v68 na ułamek sekundy przeskoczyło w wak-mode-chat */
    html.wak-v62.wak-acf-on.wak-acf-guard.wak-mode-chat #wak-bottom-nav {
      display: flex !important;
      opacity: 1 !important;
      visibility: visible !important;
    }

    /* Przy powrocie na zakładkę Czaty nie pozwól na mignięcie pustego ekranu przez ukrycie #side */
    html.wak-v62.wak-acf-on.wak-acf-guard.wak-acf-to-chats.wak-mode-chat #side {
      display: flex !important;
      opacity: 1 !important;
      visibility: visible !important;
      pointer-events: auto !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-acf-on");

  let guardUntil = 0;
  let guardToChats = false;
  let guardReleaseTimer = 0;
  let pendingEscapeTimer = 0;
  let bounceTimer = 0;
  let bounceAttempts = 0;
  let inBounce = false;
  let lastMode = getMode();

  const stats = {
    ver: "ACF-v1",
    tabSwitches: 0,
    autoChatsBlocked: 0,
    escapesSent: 0,
    lastTab: "none",
    lastAction: "init"
  };

  function getMode() {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-mode-chat")) return "chat";
    if (cl.contains("wak-mode-info")) return "info";
    if (cl.contains("wak-mode-login")) return "login";
    if (cl.contains("wak-mode-list")) return "list";
    return "other";
  }

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return false;
    const r = el.getBoundingClientRect();
    return r.width > 6 && r.height > 6;
  }

  function hasBlockingOverlay() {
    const cl = document.documentElement.classList;
    if (cl.contains("wak-vsf-open") || cl.contains("wak-mef-editor-open") || cl.contains("wak-emoji-open")) {
      return true;
    }
    if (document.querySelector('[data-wak-mf-card="1"], [data-testid*="media-viewer"]')) return true;
    const modals = document.querySelectorAll('[data-animate-modal-popup="true"], [role="dialog"]');
    for (const m of modals) {
      if (isVisible(m)) return true;
    }
    return false;
  }

  function isSideSearchActive() {
    const ae = document.activeElement;
    if (ae && ae.closest && ae.closest("#side")) {
      if (ae.isContentEditable || ae.tagName === "INPUT" || ae.tagName === "TEXTAREA") return true;
    }
    const side = document.getElementById("side");
    if (side) {
      const box = side.querySelector('[contenteditable="true"], input[type="text"], [role="textbox"]');
      if (box && ((box.value || box.textContent || "").trim().length > 0)) return true;
    }
    return false;
  }

  function sendCloseChatEscape(reason) {
    if (hasBlockingOverlay()) return false;
    if (isSideSearchActive()) return false;

    const main = document.getElementById("main");
    if (!main) return false;

    const paneSide = document.getElementById("pane-side");
    if (!paneSide || !isVisible(paneSide)) return false;

    // Zdejmij focus z pola wiadomości wewnątrz #main, żeby Escape trafił w globalny skrót WA Web ("Zamknij czat")
    const ae = document.activeElement;
    if (ae && ae !== document.body && main.contains(ae)) {
      try { ae.blur(); } catch (_) {}
    }

    const ev = new KeyboardEvent("keydown", {
      key: "Escape",
      code: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true,
      composed: true
    });
    try {
      Object.defineProperty(ev, "keyCode", { get: () => 27 });
      Object.defineProperty(ev, "which", { get: () => 27 });
    } catch (_) {}

    document.dispatchEvent(ev);
    stats.escapesSent++;
    stats.lastAction = `escape(${reason})`;
    return true;
  }

  function cancelPendingEscape() {
    if (pendingEscapeTimer) {
      clearTimeout(pendingEscapeTimer);
      pendingEscapeTimer = 0;
    }
  }

  function clearGuard(reason) {
    guardUntil = 0;
    guardToChats = false;
    bounceAttempts = 0;
    if (guardReleaseTimer) {
      clearTimeout(guardReleaseTimer);
      guardReleaseTimer = 0;
    }
    if (bounceTimer) {
      clearTimeout(bounceTimer);
      bounceTimer = 0;
    }
    document.documentElement.classList.remove("wak-acf-guard", "wak-acf-to-chats");
    if (reason) stats.lastAction = reason;
  }

  function armGuard(toChats, tabName) {
    cancelPendingEscape();
    const duration = toChats ? 1800 : 1200;
    guardUntil = Date.now() + duration;
    guardToChats = !!toChats;
    bounceAttempts = 0;
    stats.tabSwitches++;
    stats.lastTab = tabName || (toChats ? "Czaty" : "other");
    stats.lastAction = `guard(${stats.lastTab})`;

    document.documentElement.classList.add("wak-acf-guard");
    if (toChats) document.documentElement.classList.add("wak-acf-to-chats");
    else document.documentElement.classList.remove("wak-acf-to-chats");

    if (guardReleaseTimer) clearTimeout(guardReleaseTimer);
    guardReleaseTimer = setTimeout(() => {
      guardReleaseTimer = 0;
      if (Date.now() >= guardUntil) {
        clearGuard("guard-expired");
      }
    }, duration + 40);

    // Jeśli wróciliśmy na Czaty i w tle nadal siedzi stare #main, spróbuj je grzecznie zamknąć w WA Web
    if (toChats) {
      setTimeout(() => {
        if (Date.now() < guardUntil && getMode() === "list" && document.getElementById("main")) {
          sendCloseChatEscape("tab-chats-stale-main");
        }
      }, 260);
    }
  }

  function triggerMobileBackFallback() {
    if (hasBlockingOverlay()) return;
    if (typeof window.__wakHandleBack === "function") {
      try {
        window.__wakHandleBack();
      } catch (_) {}
    }
    if (getMode() === "chat") {
      const backBtn = document.querySelector(
        '#main header button[aria-label*="Wstecz" i], #main header [role="button"][aria-label*="Wstecz" i], #main header button[aria-label*="Back" i], #main header [data-icon*="back"], #main header .wak-back-btn, #wak-back-btn'
      );
      if (backBtn) {
        const clickable = backBtn.closest('button, [role="button"]') || backBtn;
        try { clickable.click(); } catch (_) {}
      }
    }
    if (getMode() === "chat") {
      document.documentElement.classList.remove("wak-mode-chat", "wak-mode-info");
      document.documentElement.classList.add("wak-mode-list");
    }
  }

  function bounceBackFromAutoChat() {
    if (inBounce) return;
    if (Date.now() >= guardUntil) return;
    if (hasBlockingOverlay()) return;
    if (getMode() !== "chat") return;
    if (bounceAttempts >= 5) return;

    inBounce = true;
    bounceAttempts++;
    stats.autoChatsBlocked++;
    stats.lastAction = `blocked(#${bounceAttempts})`;

    try {
      triggerMobileBackFallback();
    } finally {
      inBounce = false;
    }

    // Sprawdź po 70ms czy wróciliśmy na listę, a jeśli tak — zamknij też stale #main w WA Web, żeby już nie wracało
    if (bounceTimer) clearTimeout(bounceTimer);
    bounceTimer = setTimeout(() => {
      bounceTimer = 0;
      if (Date.now() >= guardUntil) return;
      if (getMode() === "chat") {
        bounceBackFromAutoChat();
      } else if (getMode() === "list") {
        if (guardToChats && document.getElementById("main")) {
          sendCloseChatEscape("post-bounce");
        }
        // Skróć czas trwania osłony po udanym odbiciu, żeby od razu odblokować płynne klikanie
        if (guardReleaseTimer) clearTimeout(guardReleaseTimer);
        guardReleaseTimer = setTimeout(() => {
          guardReleaseTimer = 0;
          clearGuard("recovered");
        }, 260);
      }
    }, 70);
  }

  function isIntentionalChatOpenTarget(el) {
    if (!el || !el.closest) return false;
    if (
      el.closest("#wak-bottom-nav") ||
      el.closest("#wak-con-btn") ||
      el.closest("#wak-con-panel") ||
      el.closest("#wak-fabs-wrap") ||
      el.closest("#wak-calls-fab")
    ) {
      return false;
    }

    // Kliknięcie dowolnego czatu na liście #pane-side
    if (el.closest("#pane-side")) return true;

    // Kliknięcie elementu listy (np. kontakt w "Nowy czat", wynik wyszukiwania, grupa w Społecznościach, kanał)
    const row = el.closest('[role="listitem"], [role="row"], [role="gridcell"], [data-testid*="cell-frame"]');
    if (row && !row.closest("#wak-bottom-nav")) return true;

    return false;
  }

  function handleUserPointer(e) {
    const t = e.target;
    if (!t || !t.closest) return;

    // 1. Tapnięcie w zakładkę dolnego paska #wak-bottom-nav -> włącz osłonę przed auto-czatem
    const nav = t.closest("#wak-bottom-nav");
    if (nav) {
      const btn = t.closest('button, [role="button"], a') || t;
      const label = (
        (btn.textContent || "") + " " +
        (btn.getAttribute("aria-label") || "") + " " +
        (btn.dataset ? (btn.dataset.tab || btn.dataset.key || "") : "") + " " +
        (btn.id || "")
      ).trim();
      const low = label.toLowerCase();
      const isChats = low.includes("czat") || low.includes("chat");
      armGuard(isChats, label.slice(0, 24) || "nav");
      return;
    }

    // 2. Świadome tapnięcie w rozmowę / kontakt -> natychmiast zdejmij osłonę i anuluj ewentualny Escape
    if (isIntentionalChatOpenTarget(t)) {
      cancelPendingEscape();
      if (Date.now() < guardUntil || document.documentElement.classList.contains("wak-acf-guard")) {
        clearGuard("user-opened-chat");
      }
    }
  }

  window.addEventListener("touchstart", handleUserPointer, { capture: true, passive: true });
  window.addEventListener("click", handleUserPointer, { capture: true, passive: true });

  // Obserwuj przejścia trybu na <html> (wak-mode-chat <-> wak-mode-list)
  const htmlObserver = new MutationObserver(() => {
    const curMode = getMode();
    const prevMode = lastMode;
    lastMode = curMode;

    // Jeśli podczas osłony po przełączeniu zakładki skrypt v6.8 wrzucił nas w czat -> natychmiast odbij na listę!
    if (curMode === "chat" && Date.now() < guardUntil && !hasBlockingOverlay()) {
      setTimeout(bounceBackFromAutoChat, 0);
      return;
    }

    // Jeśli użytkownik właśnie wyszedł z czatu na listę (przycisk Wstecz) -> po chwili zamknij ukryty #main w WA Web,
    // dzięki czemu po wizycie w Ty / Status / Kanały i powrocie na Czaty WA Web w ogóle nie przywróci starej rozmowy!
    if (prevMode === "chat" && curMode === "list" && Date.now() >= guardUntil) {
      cancelPendingEscape();
      pendingEscapeTimer = setTimeout(() => {
        pendingEscapeTimer = 0;
        if (getMode() === "list" && document.getElementById("main")) {
          sendCloseChatEscape("left-chat-back");
        }
      }, 180);
    } else if (curMode === "chat") {
      cancelPendingEscape();
    }
  });

  window.__wakAutoChatDiag = () => {
    const info = {
      ...stats,
      mode: getMode(),
      guardActive: Date.now() < guardUntil,
      hasMainInDom: !!document.getElementById("main"),
      hasPaneSide: !!document.getElementById("pane-side")
    };
    console.log("[WAk AutoChat Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    lastMode = getMode();
    htmlObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"]
    });
    console.log("[WAk Auto Chat Fix v1] Aktywny!");
  }

  start();
})();
