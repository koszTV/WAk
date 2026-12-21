(() => {
  if (window.__wakNotifyBridgeV2) return;
  window.__wakNotifyBridgeV2 = true;

  const sentCache = new Map();

  function findBridge() {
    const names = ["WakBridge", "WAkBridge", "WakAndroid", "WakNative", "WAk", "Wak", "Android", "NativeBridge", "WhatsAppBridge"];
    for (const n of names) {
      try {
        const obj = window[n];
        if (obj && typeof obj === "object" && typeof obj.notify === "function") {
          return { name: n, obj };
        }
      } catch {}
    }
    try {
      for (const k in window) {
        if (k === "window" || k === "self" || k === "top" || k === "parent" || k === "frames") continue;
        try {
          const obj = window[k];
          if (obj && typeof obj === "object" && typeof obj.notify === "function") {
            return { name: k, obj };
          }
        } catch {}
      }
    } catch {}
    return null;
  }

  function sendNative(title, body, tag = "") {
    const t = (title || "WhatsApp").trim();
    const b = (body || "Nowa wiadomość").trim();
    const key = `${t}|${b}`;
    const now = Date.now();
    if (now - (sentCache.get(key) || 0) < 4000) return;
    sentCache.set(key, now);

    const found = findBridge();
    if (found) {
      try {
        found.obj.notify(t, b);
        return;
      } catch (e1) {
        try {
          found.obj.notify(t, b, tag || t);
          return;
        } catch (e2) {
          console.warn(`[WAk Notify v2] Błąd mostka ${found.name}:`, e1, e2);
        }
      }
    } else {
      console.warn(`[WAk Notify v2] Brak mostka APK w window. Próba: ${t}: ${b}`);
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

  let initialized = false;
  let lastUnreadSig = "";

  function scanUnread() {
    const pane = document.getElementById("pane-side");
    if (!pane) return;

    const badges = pane.querySelectorAll('[aria-label*="nieprzeczytan" i], [aria-label*="unread" i]');
    if (!badges.length) {
      lastUnreadSig = "";
      initialized = true;
      return;
    }

    const firstBadge = badges[0];
    const row = firstBadge.closest('[role="listitem"], [role="row"]') || firstBadge.parentElement?.parentElement?.parentElement;
    if (!row) return;

    const nameEl = row.querySelector('span[dir="auto"][title]');
    const title = (nameEl && nameEl.getAttribute("title")) || "Nowa wiadomość";
    const msgEls = row.querySelectorAll('span[dir="ltr"], span[dir="auto"]');
    const lastText = Array.from(msgEls)
      .map(el => (el.textContent || "").trim())
      .filter(s => s && s !== title && !/^\d{1,2}:\d{2}$/.test(s) && !/^\d+$/.test(s))
      .pop() || "Nowa wiadomość";

    const badgeText = (firstBadge.textContent || "").trim();
    const sig = `${title}|${lastText}|${badgeText}`;

    if (!initialized) {
      lastUnreadSig = sig;
      initialized = true;
      return;
    }

    if (sig !== lastUnreadSig) {
      lastUnreadSig = sig;
      sendNative(title, lastText, title);
    }
  }

  setInterval(scanUnread, 2500);

  const detected = findBridge();
  console.log("[WAk Notify v2] Aktywny. Wykryty mostek APK:", detected ? detected.name : "BRAK");
})();
