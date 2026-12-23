(() => {
  if (window.__wakMenuFixV1) return;
  window.__wakMenuFixV1 = true;

  const STYLE_ID = "wak-menu-fix-v1-style";
  const oldStyle = document.getElementById(STYLE_ID);
  if (oldStyle) oldStyle.remove();

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    /* Zabezpiecz rozwijane menu (np. 3 kropki w czacie) przed ucięciem i nachodzeniem na krawędzie ekranu */
    html.wak-v62.wak-mf-on [data-wak-mf-menu="1"] {
      max-width: calc(100vw - 16px) !important;
      max-height: calc(100dvh - 76px) !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
      -webkit-overflow-scrolling: touch !important;
      box-sizing: border-box !important;
      z-index: 9600 !important;
    }

    html.wak-v62.wak-mf-on [data-wak-mf-menu="1"] ul {
      max-width: 100% !important;
      box-sizing: border-box !important;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add("wak-mf-on");

  // Słowa i ikony, przez które media-emoji-fix.js i video-send-fix.js mylą pozycje w menu 3 kropek
  // (szczególnie "Wyślij link do rozmowy" / "Send call link") z zielonym przyciskiem Wyślij w edytorze mediów!
  const TRIGGER_LABEL_RE = /(wyślij|send|przytnij|crop|cofnij|undo)/gi;
  const TRIGGER_ICON_RE = /(send|crop|undo|redo|rotate|pencil|draw|magic|hd)/i;

  const FOREIGN_EDITOR_PROPS = [
    "position", "inset", "left", "top", "right", "bottom",
    "width", "max-width", "min-width", "height", "max-height",
    "margin", "padding", "transform", "z-index", "background-color",
    "opacity", "visibility", "pointer-events"
  ];

  let sanitizedCount = 0;
  let rescuedCount = 0;
  let clampRaf = 0;

  function breakTriggerWord(str) {
    if (!str) return str;
    return str.replace(TRIGGER_LABEL_RE, m => m.charAt(0) + "\u200B" + m.slice(1));
  }

  function isRealMediaEditor(el) {
    if (!el || !el.isConnected) return false;
    if (el.querySelector("video, canvas, [contenteditable='true'], [role='textbox']")) return true;
    const imgs = el.querySelectorAll("img");
    for (const im of imgs) {
      if (im.closest('button, [role="button"]')) continue;
      const r = im.getBoundingClientRect();
      if (r.width >= 96 && r.height >= 96) return true;
    }
    const txt = (el.textContent || "").toLowerCase();
    return (
      txt.includes("dodaj opis") ||
      txt.includes("dodaj podpis") ||
      txt.includes("add a caption") ||
      txt.includes("brak dostępnego podglądu") ||
      txt.includes("no preview available")
    );
  }

  function isEmojiPanel(el) {
    if (!el || !el.isConnected) return false;
    if (el.hasAttribute("data-wak-emoji-panel") || el.classList.contains("wak-emoji-panel")) return true;
    const inputs = el.querySelectorAll("input, textarea");
    for (const inp of inputs) {
      const ph = ((inp.getAttribute("placeholder") || "") + " " + (inp.getAttribute("aria-label") || "")).toLowerCase();
      if (ph.includes("emotik") || ph.includes("emoji") || ph.includes("naklejk") || ph.includes("sticker") || ph.includes("giphy")) {
        return true;
      }
    }
    return false;
  }

  function isInsideChatOrSidebar(el) {
    if (!el || !el.closest) return true;
    return !!(
      el.closest("#side") ||
      el.closest("#pane-side") ||
      el.closest("#main") ||
      el.closest("#wak-con-panel") ||
      el.closest("#wak-bottom-nav")
    );
  }

  // Znajdź kontener rozwijanego menu (3 kropki w czacie, menu wiadomości, menu listy czatów itd.)
  function findDropdownContainerFromNode(node) {
    if (!node || node.nodeType !== 1 || !node.isConnected) return null;
    if (isInsideChatOrSidebar(node)) return null;

    // 1. Szybka ścieżka po standardowych znacznikach dropdownów WA Web
    const ul = node.tagName === "UL" ? node : (node.closest ? node.closest("ul") : null);
    let candidate = null;

    if (ul && !isInsideChatOrSidebar(ul)) {
      const liCount = ul.querySelectorAll("li").length;
      if (liCount >= 2) {
        candidate =
          ul.closest('[role="application"], [role="menu"], .wak-menu-fit') ||
          ul.parentElement ||
          ul;
      }
    }

    if (!candidate && node.closest) {
      const app = node.closest('[role="application"], [role="menu"], .wak-menu-fit');
      if (app && !isInsideChatOrSidebar(app)) {
        const items = app.querySelectorAll('li, [role="menuitem"], [data-animate-dropdown-item="true"]');
        if (items.length >= 2) candidate = app;
      }
    }

    if (!candidate) return null;
    if (candidate === document.body || candidate === document.documentElement || candidate.id === "app") return null;
    if (candidate.querySelector("#side, #main, #pane-side")) return null;
    if (isRealMediaEditor(candidate) || isEmojiPanel(candidate)) return null;
    return candidate;
  }

  function sanitizeNodeAttributes(el) {
    if (!el || el.nodeType !== 1) return false;
    let changed = false;

    const aria = el.getAttribute("aria-label");
    if (aria && TRIGGER_LABEL_RE.test(aria)) {
      TRIGGER_LABEL_RE.lastIndex = 0;
      const safe = breakTriggerWord(aria);
      if (safe !== aria) {
        el.setAttribute("aria-label", safe);
        changed = true;
      }
    }
    TRIGGER_LABEL_RE.lastIndex = 0;

    const title = el.getAttribute("title");
    if (title && TRIGGER_LABEL_RE.test(title)) {
      TRIGGER_LABEL_RE.lastIndex = 0;
      const safe = breakTriggerWord(title);
      if (safe !== title) {
        el.setAttribute("title", safe);
        changed = true;
      }
    }
    TRIGGER_LABEL_RE.lastIndex = 0;

    if (el.tagName && el.tagName.toLowerCase() === "title" && el.closest && el.closest("svg")) {
      const txt = el.textContent || "";
      if (TRIGGER_LABEL_RE.test(txt)) {
        TRIGGER_LABEL_RE.lastIndex = 0;
        const safe = breakTriggerWord(txt);
        if (safe !== txt) {
          el.textContent = safe;
          changed = true;
        }
      }
      TRIGGER_LABEL_RE.lastIndex = 0;
    }

    const icon = el.getAttribute("data-icon");
    if (icon && TRIGGER_ICON_RE.test(icon)) {
      el.setAttribute("data-wak-mf-icon", icon);
      el.setAttribute("data-icon", "wak-menu-safe");
      changed = true;
    }

    if (changed) sanitizedCount++;
    return changed;
  }

  // Jeśli video-send-fix lub media-emoji-fix zdążył już porwać menu jako pełnoekranowy edytor -> natychmiast odkręć!
  function rescueHijackedMenu(menuEl) {
    if (!menuEl || !menuEl.isConnected) return;
    let cur = menuEl;
    let didRescue = false;

    for (let depth = 0; depth < 8 && cur && cur !== document.body && cur.id !== "app"; depth++, cur = cur.parentElement) {
      const hijacked =
        cur.hasAttribute("data-wak-vsf-editor") ||
        cur.hasAttribute("data-wak-mef-editor") ||
        cur.hasAttribute("data-wak-media-editor");

      if (hijacked && !isRealMediaEditor(cur)) {
        cur.removeAttribute("data-wak-vsf-editor");
        cur.removeAttribute("data-wak-mef-editor");
        cur.removeAttribute("data-wak-media-editor");
        cur.removeAttribute("data-wak-mef-notemoji");
        cur.removeAttribute("data-wak-emoji-closing");
        ["--wak-vsf-left", "--wak-vsf-top", "--wak-vsf-stage-h", "--wak-vsf-media-h", "--wak-mef-media-maxh"].forEach(v =>
          cur.style.removeProperty(v)
        );
        if (cur.style.zIndex === "9800" || cur.style.zIndex === "9900") {
          FOREIGN_EDITOR_PROPS.forEach(p => cur.style.removeProperty(p));
        }
        didRescue = true;
      }

      if (cur.hasAttribute("data-wak-vsf-anc")) cur.removeAttribute("data-wak-vsf-anc");
      if (cur.hasAttribute("data-wak-mef-anc")) cur.removeAttribute("data-wak-mef-anc");
    }

    if (didRescue) {
      rescuedCount++;
      const hasRealEditor = Array.from(
        document.querySelectorAll('[data-wak-vsf-editor="1"], [data-wak-mef-editor="1"]')
      ).some(isRealMediaEditor);
      if (!hasRealEditor) {
        document.documentElement.classList.remove("wak-vsf-open", "wak-mef-editor-open");
      }
    }
  }

  function sanitizeMenuSubtree(menuEl) {
    if (!menuEl || !menuEl.isConnected) return;
    if (isRealMediaEditor(menuEl) || isEmojiPanel(menuEl)) return;

    const isAttachMenu =
      menuEl.getAttribute("data-wak-attach-menu") === "1" ||
      !!menuEl.closest('[data-wak-attach-menu="1"]');

    if (!isAttachMenu && menuEl.getAttribute("data-wak-mf-menu") !== "1") {
      menuEl.setAttribute("data-wak-mf-menu", "1");
    }

    sanitizeNodeAttributes(menuEl);
    const targets = menuEl.querySelectorAll("[aria-label], [title], [data-icon], svg title");
    for (const el of targets) {
      sanitizeNodeAttributes(el);
    }

    rescueHijackedMenu(menuEl);
  }

  function clampOpenMenusToViewport() {
    const vw = window.innerWidth || document.documentElement.clientWidth || 384;
    const vh = window.visualViewport
      ? Math.min(window.innerHeight || 750, Math.round(window.visualViewport.height))
      : (window.innerHeight || 750);

    const menus = document.querySelectorAll('[data-wak-mf-menu="1"]');
    menus.forEach(menu => {
      if (!menu.isConnected) return;
      if (menu.getAttribute("data-wak-attach-menu") === "1" || menu.closest('[data-wak-attach-menu="1"]')) return;
      const cs = getComputedStyle(menu);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.02) return;

      const r = menu.getBoundingClientRect();
      if (r.width < 40 || r.height < 40) return;

      // Jeśli menu wystaje poza prawą lub lewą krawędź ekranu, dosuń je bezpiecznie do środka
      const margin = 8;
      let dx = 0;
      let dy = 0;
      if (r.right > vw - margin) dx = (vw - margin) - r.right;
      if (r.left + dx < margin) dx += margin - (r.left + dx);
      if (r.bottom > vh - 10) dy = (vh - 10) - r.bottom;
      if (r.top + dy < 54) dy += 54 - (r.top + dy);

      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        // Zastosuj lekką korektę tylko na pozycjonowanym wrapperze bez psucia transform-origin animacji
        const pos = cs.position;
        if (pos === "fixed" || pos === "absolute") {
          const curLeft = parseFloat(cs.left);
          const curTop = parseFloat(cs.top);
          if (Math.abs(dx) > 2 && Number.isFinite(curLeft)) {
            menu.style.setProperty("left", `${Math.round(curLeft + dx)}px`, "important");
            menu.style.setProperty("right", "auto", "important");
          }
          if (Math.abs(dy) > 2 && Number.isFinite(curTop)) {
            menu.style.setProperty("top", `${Math.round(curTop + dy)}px`, "important");
            menu.style.setProperty("bottom", "auto", "important");
          }
        }
      }
    });
  }

  function scheduleClamp() {
    if (clampRaf) return;
    clampRaf = requestAnimationFrame(() => {
      clampRaf = 0;
      clampOpenMenusToViewport();
    });
  }

  function scanAllOpenMenusSync() {
    const uls = document.querySelectorAll("ul");
    let foundAny = false;
    for (const ul of uls) {
      if (isInsideChatOrSidebar(ul)) continue;
      const menuEl = findDropdownContainerFromNode(ul);
      if (menuEl) {
        sanitizeMenuSubtree(menuEl);
        foundAny = true;
      }
    }
    const roles = document.querySelectorAll('[role="menu"], [role="application"], .wak-menu-fit');
    for (const el of roles) {
      if (isInsideChatOrSidebar(el)) continue;
      const menuEl = findDropdownContainerFromNode(el);
      if (menuEl) {
        sanitizeMenuSubtree(menuEl);
        foundAny = true;
      }
    }
    if (foundAny) scheduleClamp();
  }

  // SYNCHRONICZNY MutationObserver — wykonuje się w tej samej mikrokolejce co montaż menu przez Reacta,
  // ZANIM requestAnimationFrame / setInterval w media-emoji-fix.js lub video-send-fix.js w ogóle zobaczy menu!
  const observer = new MutationObserver(mutations => {
    let touchedMenu = false;

    for (const m of mutations) {
      if (m.type === "attributes") {
        const t = m.target;
        if (!t || t.nodeType !== 1 || isInsideChatOrSidebar(t)) continue;
        const menuEl = findDropdownContainerFromNode(t);
        if (menuEl) {
          sanitizeNodeAttributes(t);
          rescueHijackedMenu(menuEl);
          touchedMenu = true;
        }
      } else if (m.type === "childList" && m.addedNodes && m.addedNodes.length > 0) {
        for (const n of m.addedNodes) {
          if (!n || n.nodeType !== 1) continue;
          if (isInsideChatOrSidebar(n)) continue;

          // Sprawdź samego dodanego węzła oraz zagnieżdżone listy <ul> / [role="menu"]
          const directMenu = findDropdownContainerFromNode(n);
          if (directMenu) {
            sanitizeMenuSubtree(directMenu);
            touchedMenu = true;
            continue;
          }

          if (n.querySelectorAll) {
            const subMenus = n.querySelectorAll('ul, [role="menu"], [role="application"], .wak-menu-fit');
            for (const sm of subMenus) {
              const menuEl = findDropdownContainerFromNode(sm);
              if (menuEl) {
                sanitizeMenuSubtree(menuEl);
                touchedMenu = true;
              }
            }
          }
        }
      }
    }

    if (touchedMenu) scheduleClamp();
  });

  window.__wakMenuDiag = () => {
    const menus = Array.from(document.querySelectorAll('[data-wak-mf-menu="1"]'));
    const info = {
      ver: "MF-v1",
      sanitizedCount,
      rescuedCount,
      openMenus: menus.map(m => {
        const r = m.getBoundingClientRect();
        return `${m.tagName} (${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} items=${m.querySelectorAll("li").length})`;
      }),
      vsfOpen: document.documentElement.classList.contains("wak-vsf-open"),
      mefOpen: document.documentElement.classList.contains("wak-mef-editor-open")
    };
    console.log("[WAk Menu Diag]", info);
    return info;
  };

  function start() {
    if (!document.body) {
      setTimeout(start, 80);
      return;
    }
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-label", "title", "data-icon", "data-wak-vsf-editor", "data-wak-mef-editor"]
    });
    scanAllOpenMenusSync();
    console.log("[WAk Menu Fix v1] Aktywny!");
  }

  start();
})();
