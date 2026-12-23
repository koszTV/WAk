(() => {
  if (window.__wakMsgActionsV1) return;
  window.__wakMsgActionsV1 = true;

  const STYLE_ID = "wak-msg-actions-v1-style";
  const LONG_PRESS_MS = 420;
  const MOVE_CANCEL_PX = 12;
  const SWIPE_START_PX = 18;
  const SWIPE_TRIGGER_PX = 52;
  const SWIPE_MAX_PX = 68;

  function injectStyles() {
    const old = document.getElementById(STYLE_ID);
    if (old) old.remove();
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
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

  function findMessageContainer(target) {
    if (!target || !target.closest) return null;
    if (!target.closest("#main")) return null;
    if (target.closest("footer, header, [role='menu'], [role='dialog']")) return null;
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
    const scope = msgEl.closest("[role='row']") || msgEl.parentElement || msgEl;
    const iconSelectors = [
      'span[data-icon="down-context"]',
      'span[data-icon="ic-chevron-down-menu"]',
      'span[data-icon="chevron-down"]',
      'span[data-icon="down"]'
    ];
    for (const sel of iconSelectors) {
      const icon = scope.querySelector(sel);
      if (icon) {
        return icon.closest("button, [role='button'], div[tabindex]") || icon;
      }
    }
    const btns = Array.from(scope.querySelectorAll("button, [role='button']"));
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
        if (tries < 5) {
          setTimeout(pickReply, 50);
        }
      };
      pickReply();
    });
  }

  function setupTouchHandlers() {
    let activeMsg = null;
    let startX = 0;
    let startY = 0;
    let swiping = false;
    let swipeDist = 0;
    let longPressTimer = 0;
    let longPressFired = false;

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

    document.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) {
        clearLongPress();
        return;
      }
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
        if (navigator.vibrate) {
          try { navigator.vibrate(18); } catch (_) {}
        }
        openMessageMenu(activeMsg);
      }, LONG_PRESS_MS);
    }, { passive: true, capture: true });

    document.addEventListener("touchmove", e => {
      if (!activeMsg || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;

      if (Math.abs(dx) > MOVE_CANCEL_PX || Math.abs(dy) > MOVE_CANCEL_PX) {
        clearLongPress();
      }

      if (!swiping) {
        if (dx > SWIPE_START_PX && dx > Math.abs(dy) * 1.6) {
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

    document.addEventListener("touchend", () => {
      clearLongPress();
      if (!activeMsg) return;

      const msg = activeMsg;
      const didTriggerReply = swiping && swipeDist >= SWIPE_TRIGGER_PX;

      resetSwipeVisual();
      activeMsg = null;
      swiping = false;
      swipeDist = 0;

      if (didTriggerReply) {
        if (navigator.vibrate) {
          try { navigator.vibrate(14); } catch (_) {}
        }
        triggerReplyOnMessage(msg);
      }
    }, { passive: true, capture: true });

    document.addEventListener("touchcancel", () => {
      clearLongPress();
      resetSwipeVisual();
      activeMsg = null;
      swiping = false;
      swipeDist = 0;
    }, { passive: true, capture: true });

    // Zablokuj przypadkowe zaznaczanie tekstu po udanym przytrzymaniu
    document.addEventListener("contextmenu", e => {
      if (longPressFired && findMessageContainer(e.target)) {
        e.preventDefault();
      }
    }, true);
  }

  function start() {
    if (!document.body) {
      setTimeout(start, 100);
      return;
    }
    injectStyles();
    setupTouchHandlers();
    console.log("[WAk Msg Actions v1] Aktywny! (Swipe = Odpowiedz, Przytrzymanie = Menu)");
  }

  start();
})();
