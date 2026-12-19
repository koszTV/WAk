(() => {
  if (window.__wakMobileView) return;
  window.__wakMobileView = true;

  let vp = document.querySelector('meta[name="viewport"]');
  if (!vp) {
    vp = document.createElement("meta");
    vp.name = "viewport";
    document.head.appendChild(vp);
  }
  vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";

  const style = document.createElement("style");
  style.id = "wak-mobile-view-style";
  style.textContent = `
    html, body, #app, #app > div {
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 0 !important;
      overflow-x: hidden !important;
    }

    #app .two,
    #app ._aigw,
    #app ._aigv,
    #app [data-testid="chat-list-wrapper"] {
      min-width: 0 !important;
      max-width: 100vw !important;
    }

    html.wak-view-list #main {
      display: none !important;
    }
    html.wak-view-list #side {
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 100vw !important;
      flex: 1 1 100% !important;
    }
    html.wak-view-list #side > * {
      max-width: 100vw !important;
    }

    html.wak-view-chat #side {
      display: none !important;
    }
    html.wak-view-chat #main {
      width: 100vw !important;
      max-width: 100vw !important;
      min-width: 100vw !important;
      flex: 1 1 100% !important;
    }

    html.wak-view-login #app {
      overflow-y: auto !important;
    }

    #wak-back-btn {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 36px !important;
      height: 36px !important;
      margin-right: 6px !important;
      border-radius: 50% !important;
      border: none !important;
      background: rgba(255, 255, 255, 0.08) !important;
      color: #f1f5f9 !important;
      font-size: 20px !important;
      line-height: 1 !important;
      cursor: pointer !important;
      flex-shrink: 0 !important;
    }
    #wak-back-btn:active {
      transform: scale(0.92);
      background: rgba(56, 189, 248, 0.25) !important;
    }

    html.wak-view-chat header[data-tab],
    html.wak-view-chat .wak-left-rail {
      display: none !important;
    }
  `;
  document.head.appendChild(style);

  let currentMode = "login";
  let lastChatHeader = "";

  function setMode(mode) {
    currentMode = mode;
    const root = document.documentElement;
    root.classList.toggle("wak-view-login", mode === "login");
    root.classList.toggle("wak-view-list", mode === "list");
    root.classList.toggle("wak-view-chat", mode === "chat");
  }

  function tagLeftRail() {
    document.querySelectorAll("header, nav").forEach(el => {
      if (el.closest("#side") || el.closest("#main")) return;
      const r = el.getBoundingClientRect();
      if (r.width >= 35 && r.width <= 110 && r.height >= 160 && r.left < 40) {
        el.classList.add("wak-left-rail");
      }
    });
  }

  function ensureBackButton() {
    const main = document.querySelector("#main");
    if (!main) return;
    const header = main.querySelector(":scope > header");
    if (!header || header.querySelector("#wak-back-btn")) return;

    const btn = document.createElement("button");
    btn.id = "wak-back-btn";
    btn.type = "button";
    btn.textContent = "←";
    btn.setAttribute("aria-label", "Wróć do listy czatów");
    btn.addEventListener("click", e => {
      e.stopPropagation();
      setMode("list");
    });
    header.prepend(btn);
  }

  function expandParentChain(el) {
    let cur = el ? el.parentElement : null;
    while (cur && cur.id !== "app" && cur !== document.body) {
      cur.style.minWidth = "0";
      cur.style.maxWidth = "100vw";
      cur = cur.parentElement;
    }
  }

  function syncLayout() {
    const side = document.querySelector("#side");
    const main = document.querySelector("#main");

    if (!side) {
      setMode("login");
      return;
    }

    tagLeftRail();
    expandParentChain(side);

    if (main) {
      expandParentChain(main);
      ensureBackButton();
      const header = main.querySelector(":scope > header");
      const title = header ? (header.innerText || "").trim().slice(0, 60) : "";
      if (currentMode === "login") {
        setMode("list");
      } else if (title && title !== lastChatHeader) {
        lastChatHeader = title;
        setMode("chat");
      }
    } else {
      lastChatHeader = "";
      if (currentMode !== "list") setMode("list");
    }
  }

  document.addEventListener("click", e => {
    const target = e.target;
    if (!target || !target.closest) return;
    const inList = target.closest('#pane-side [role="listitem"], #pane-side [role="row"]');
    if (inList) {
      setTimeout(() => {
        if (document.querySelector("#main")) {
          ensureBackButton();
          setMode("chat");
        }
      }, 90);
    }
  }, true);

  window.__wakHandleBack = () => {
    const closeViewer = document.querySelector('[data-icon="x-viewer"], [aria-label="Zamknij"], [aria-label="Close"]');
    if (closeViewer) {
      const btn = closeViewer.closest('button, [role="button"]') || closeViewer;
      btn.click();
      return true;
    }
    if (currentMode === "chat") {
      setMode("list");
      return true;
    }
    return false;
  };

  const observer = new MutationObserver(() => syncLayout());
  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }
  setInterval(syncLayout, 700);
  syncLayout();

  console.log("[WAk Mobile View] Aktywny!");
})();
