(() => {
  if (window.__wakNotifyBridgeV1) return;
  window.__wakNotifyBridgeV1 = true;

  const sentCache = new Map();

  function sendNative(title, body, tag = "") {
    const t = (title || "WhatsApp").trim();
    const b = (body || "Nowa wiadomość").trim();
    const key = `${t}|${b}`;
    const now = Date.now();
    if (now - (sentCache.get(key) || 0) < 4000) return;
    sentCache.set(key, now);

    if (window.WakAndroid && typeof window.WakAndroid.notify === "function") {
      try {
        window.WakAndroid.notify(t, b, tag || t);
      } catch (e) {
        console.warn("[WAk Notify] Błąd mostka WakAndroid:", e);
      }
    } else {
      console.log(`[WAk Notify - brak mostka APK] ${t}: ${b}`);
      if (navigator.vibrate) try { navigator.vibrate([100, 50, 100]); } catch {}
    }
  }

  class WakNotification extends EventTarget {
    static permission = "granted";
    static requestPermission(cb) {
      if (typeof cb === "function") cb("granted");
      return Promise.resolve("granted");
    }
    constructor(title, options = {}) {
      super();
      this.title = title;
      this.body = options.body || "";
      this.tag = options.tag || "";
      sendNative(this.title, this.body, this.tag);
    }
    close() {}
  }

  try {
    Object.defineProperty(window, "Notification", {
      value: WakNotification,
      writable: true,
      configurable: true
    });
  } catch {
    window.Notification = WakNotification;
  }

  let lastUnreadTitleCount = 0;

  function checkTitleUnread() {
    const m = (document.title || "").match(/^\((\d+)\)/);
    const count = m ? parseInt(m[1], 10) : 0;
    if (count > lastUnreadTitleCount) {
      const pane = document.getElementById("pane-side");
      if (pane) {
        const unreadBadge = pane.querySelector('[aria-label*="nieprzeczytan" i], [aria-label*="unread" i]');
        const row = unreadBadge ? unreadBadge.closest('[role="listitem"], [role="row"]') : null;
        if (row) {
          const nameEl = row.querySelector('span[dir="auto"][title]');
          const msgEls = row.querySelectorAll('span[dir="ltr"], span[dir="auto"]');
          const title = (nameEl && nameEl.getAttribute("title")) || "Nowa wiadomość";
          const lastText = Array.from(msgEls)
            .map(el => (el.textContent || "").trim())
            .filter(s => s && s !== title && !/^\d{1,2}:\d{2}$/.test(s))
            .pop();
          sendNative(title, lastText || "Nowa wiadomość", title);
        } else {
          sendNative("WAk", `Masz nowe wiadomości (${count})`, "wak-unread");
        }
      }
    }
    lastUnreadTitleCount = count;
  }

  const titleEl = document.querySelector("title");
  if (titleEl) {
    new MutationObserver(checkTitleUnread).observe(titleEl, { childList: true, characterData: true, subtree: true });
  }
  setInterval(checkTitleUnread, 2500);

  console.log("[WAk Notify Bridge v1] Aktywny. Mostek APK:", !!(window.WakAndroid && window.WakAndroid.notify));
})();
