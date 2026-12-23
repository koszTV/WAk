(() => {
  if (window.__wakMsgActionsV2) return;
  window.__wakMsgActionsV2 = true;
  window.__wakMsgActionsV1 = true;

  const STYLE_ID = "wak-msg-actions-v2-style";
  const LONG_PRESS_MS = 400;
  const MOVE_CANCEL_PX = 12;
  const SWIPE_START_PX = 18;
  const SWIPE_TRIGGER_PX = 48;
  const SWIPE_MAX_PX = 68;
  const GHOST_BLOCK_MS = 650;

  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #main .message-in,
      #main .message-out,
      #main div[data-id],
      #main .copyable-text {
        -webkit-user-select: none !important;
        user-select: none !important;
        -webkit-touch-callout: none !important;
      }
      .wak-swipe-anim {
        transition: transform 0.18s cubic-bezier(0.2, 0.8, 0.2, 1) !important;
      }
      #wak-swipe-reply-badge {
        position: fixed;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: rgba(0, 168, 132, 0.92);
        color: #111b21;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        font-weight: 700;
        z-index: 99980;
        pointer-events: none;
        opacity: 0;
        transform: scale(0.6);
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
        transition: opacity 0.12s ease, transform 0.12s ease;
      }
      #wak-swipe-reply-badge.wak-srb-show {
        opacity: 1;
        transform: scale(1);
      }
      #wak-swipe-reply-badge.wak-srb-ready {
        background: #00e676;
        transform: scale(1.12);
      }
    `;
    document.head.appendChild(style);
  }

  function getBadge() {
    let b = document.getElementById("wak-swipe-reply-badge");
    if (!b) {
      b = document.createElement("div");
      b.id = "wak-swipe-reply-badge";
      b.textContent = "↩";
      document.body.appendChild(b);
    }
    return b;
  }

  function isMenuOpen() {
    const menus = document.querySelectorAll('[role="menu"], [role="listbox"], [data-animate-dropdown-item="true"]');
    for (const m of menus) {
      const r = m.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) return true;
    }
    return false;
  }

  function findMessageContainer(target) {
    if (!target || !target.closest) return null;
    if (!target.closest("#main")) return null;
    if (
      target.closest(
        'footer, header, [role="menu"], [role="menuitem"], [role="dialog"], [role="listbox"], [data-animate-dropdown-item="true"]'
      )
    ) {
      return null;
    }
    return (
      target.closest(".message-in, .message-out") ||
      target.closest("div[data-id]") ||
      null
    );
  }

  function dispatchHover(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = Math.round(rect.left + rect.width / 2);
    const cy = Math.round(rect.top + rect.height / 2);
    const opts = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window };
    try {
      el.dispatchEvent(new PointerEvent("pointerover", opts));
      el.dispatchEvent(new PointerEvent("pointerenter", { ...opts, bubbles: false }));
      el.dispatchEvent(new MouseEvent("mouseover", opts));
      el.dispatchEvent(new MouseEvent("mouseenter", { ...opts, bubbles: false }));
      el.dispatchEvent(new MouseEvent("mousemove", opts));
    } catch (_) {}
  }

  function findContextMenuButton(msgEl) {
    if (!msgEl) return null;
    const scope = msgEl.closest('[role="row"]') || msgEl.parentElement || msgEl;
    const iconSelectors = [
      'span[data-icon="down-context"]',
      'span[data-icon="ic-chevron-down-menu"]',
      'span[data-icon="chevron-down"]',
      'span[data-icon="down"]'
    ];
    for (const sel of iconSelectors) {
      const icon = scope.querySelector(sel);
      if (icon) {
        return icon.closest('button, [role="button"], div[tabindex]') || icon;
      }
    }
    const btns = Array.from(scope.querySelectorAll('button, [role="button"]'));
    return btns.find(b => {
      const label = ((b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || "")).toLowerCase();
      return /menu kontekstowe|context menu|opcje wiadomości|message menu|więcej opcji|more options/.test(label);
    }) || null;
  }

  function clickElement(el) {
    if (!el) return false;
    try {
      const r = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        clientX: Math.round(r.left + r.width / 2),
        clientY: Math.round(r.top + r.height / 2),
        view: window
      };
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  function openMessageMenu(msgEl, onMenuOpened) {
    if (!msgEl) return;
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.rangeCount > 0) sel.removeAllRanges();
    } catch (_) {}

    const inner = msgEl.querySelector(".copyable-text") || msgEl;
    dispatchHover(msgEl);
    if (inner !== msgEl) dispatchHover(inner);

    let tries = 0;
    const poll = () => {
      tries++;
      const btn = findContextMenuButton(msgEl);
      if (btn) {
        clickElement(btn);
        if (typeof onMenuOpened === "function") {
          setTimeout(onMenuOpened, 70);
        }
        return;
      }
      if (tries < 6) {
        dispatchHover(msgEl);
        setTimeout(poll, 45);
      } else {
        // Awaryjnie: syntetyczny contextmenu bezposrednio na dymku (isTrusted=false, wiec przejdzie)
        try {
          const r = msgEl.getBoundingClientRect();
          msgEl.dispatchEvent(
            new MouseEvent("contextmenu", {
              bubbles: true,
              cancelable: true,
              button: 2,
              clientX: Math.round(r.left + r.width / 2),
              clientY: Math.round(r.top + r.height / 2),
              view: window
            })
          );
          if (typeof onMenuOpened === "function") {
            setTimeout(onMenuOpened, 90);
          }
        } catch (_) {}
      }
    };
    setTimeout(poll, 45);
  }

  function triggerReplyOnMessage(msgEl) {
    if (!msgEl) return;
    openMessageMenu(msgEl, () => {
      let tries = 0;
      const pickReply = () => {
        tries++;
        const items = Array.from(document.querySelectorAll('[role="menuitem"], [role="application"] li, div[role="button"]'));
        const replyItem = items.find(it => {
          const txt = (it.textContent || "").trim().toLowerCase();
          const aria = (it.getAttribute("aria-label") || "").trim().toLowerCase();
          return txt === "odpowiedz" || txt === "reply" || aria === "odpowiedz" || aria === "reply";
        });
        if (replyItem) {
          clickElement(replyItem);
          const input = document.querySelector('#main footer div[contenteditable="true"]');
          if (input) setTimeout(() => input.focus(), 60);
          return;
        }
        if (tries < 6) {
          setTimeout(pickReply, 50);
        }
      };
      pickReply();
    });
  }

  // Pilnuj, zeby pasek reakcji emoji nie uciekal pod gorny pasek telefonu
  function keepReactionBarOnScreen() {
    const obs = new MutationObserver(() => {
      const popups = document.querySelectorAll('[role="dialog"], [data-animate-reaction-picker="true"], div[style*="transform"]');
      for (const el of popups) {
        if (!el || !el.textContent) continue;
        if (!el.textContent.includes("👍") || !el.textContent.includes("❤️")) continue;
        if (el.textContent.length > 40) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 120 && r.width < 420 && r.height > 24 && r.height < 90 && r.top < 56) {
          const shift = Math.round(68 - r.top);
          el.style.marginTop = shift + "px";
        }
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function setupTouchHandlers() {
    let activeMsg = null;
    let startX = 0;
    let startY = 0;
    let swiping = false;
    let swipeDist = 0;
    let longPressTimer = 0;
    let longPressFired = false;
    let blockGhostUntil = 0;

    function clearLongPress() {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = 0;
      }
    }

    function resetSwipeVisual() {
      if (activeMsg) {
        activeMsg.classList.add("wak-swipe-anim");
        activeMsg.style.transform = "";
        const m = activeMsg;
        setTimeout(() => m.classList.remove("wak-swipe-anim"), 220);
      }
      const badge = getBadge();
      badge.classList.remove("wak-srb-show", "wak-srb-ready");
    }

    // Nowy dotyk (np. klikniecie w Kopiuj/Usun) od razu konczy blokade po poprzednim przytrzymaniu
    window.addEventListener("pointerdown", e => {
      if (e.isTrusted && !longPressFired) {
        blockGhostUntil = 0;
      }
    }, true);

    // Blokuj natywne zdarzenia konczace przytrzymanie, zeby oderwanie palca nie zamykalo menu!
    const swallowIfNeeded = e => {
      if (!e.isTrusted) return;
      if (longPressFired || Date.now() < blockGhostUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener("contextmenu", swallowIfNeeded, true);
    window.addEventListener("pointerup", e => {
      if (!e.isTrusted) return;
      if (longPressFired) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    }, true);
    window.addEventListener("mousedown", swallowIfNeeded, true);
    window.addEventListener("mouseup", swallowIfNeeded, true);
    window.addEventListener("click", swallowIfNeeded, true);

    window.addEventListener("touchstart", e => {
      if (e.isTrusted) {
        blockGhostUntil = 0;
      }
      if (e.touches.length !== 1) {
        clearLongPress();
        return;
      }
      if (isMenuOpen()) return;

      const msg = findMessageContainer(e.target);
      if (!msg) return;

      activeMsg = msg;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      swiping = false;
      swipeDist = 0;
      longPressFired = false;

      clearLongPress();
      longPressTimer = setTimeout(() => {
        if (!activeMsg || swiping) return;
        longPressFired = true;
        blockGhostUntil = Date.now() + 2000;
        if (navigator.vibrate) {
          try { navigator.vibrate(20); } catch (_) {}
        }
        openMessageMenu(activeMsg);
      }, LONG_PRESS_MS);
    }, { passive: true, capture: true });

    window.addEventListener("touchmove", e => {
      if (!activeMsg || e.touches.length !== 1) return;
      if (longPressFired) return;

      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
        clearLongPress();
      }

      if (!swiping) {
        if (dx > SWIPE_START_PX && dx > Math.abs(dy) * 1.5) {
          swiping = true;
          activeMsg.classList.remove("wak-swipe-anim");
        } else if (Math.abs(dy) > MOVE_CANCEL_PX) {
          activeMsg = null;
          return;
        }
      }

      if (swiping) {
        swipeDist = Math.min(Math.max(0, dx - SWIPE_START_PX), SWIPE_MAX_PX);
        activeMsg.style.transform = `translate3d(${swipeDist}px, 0, 0)`;

        const rect = activeMsg.getBoundingClientRect();
        const badge = getBadge();
        badge.style.left = "14px";
        badge.style.top = Math.round(rect.top + rect.height / 2 - 17) + "px";
        badge.classList.add("wak-srb-show");
        badge.classList.toggle("wak-srb-ready", swipeDist >= SWIPE_TRIGGER_PX);
      }
    }, { passive: true, capture: true });

    window.addEventListener("touchend", e => {
      clearLongPress();

      if (longPressFired) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
        longPressFired = false;
        activeMsg = null;
        swiping = false;
        swipeDist = 0;
        return;
      }

      if (!activeMsg) return;

      const msg = activeMsg;
      const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

      resetSwipeVisual();
      activeMsg = null;
      swiping = false;
      swipeDist = 0;

      if (didTriggerReply) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        blockGhostUntil = Date.now() + 450;
        if (navigator.vibrate) {
          try { navigator.vibrate(14); } catch (_) {}
        }
        triggerReplyOnMessage(msg);
      }
    }, { passive: false, capture: true });

    window.addEventListener("touchcancel", () => {
      clearLongPress();
      resetSwipeVisual();
      if (longPressFired) {
        blockGhostUntil = Date.now() + GHOST_BLOCK_MS;
      }
      longPressFired = false;
      activeMsg = null;
      swiping = false;
      swipeDist = 0;
    }, { passive: true, capture: true });
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    keepReactionBarOnScreen();
    console.log("[WAk Msg Actions v2] Aktywny! (Swipe = Odpowiedz, Przytrzymanie = Menu bez zamykania)");
  }

  start();
})();
