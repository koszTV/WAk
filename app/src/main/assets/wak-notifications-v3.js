/* Native WAk notifications, bundled with the APK. No external service.
 * Message IDs and the exact chat ID are used only locally. No name-based sending. */
(() => {
  "use strict";
  if (location.origin !== "https://web.whatsapp.com" || window.top !== window ||
      window.__wakNotificationsV3 || !window.WakNativeNotifications?.postMessage) return;
  const privateSecret = "__WAk_NOTIFICATION_SECRET__";
  const post = data => { try { window.WakNativeNotifications.postMessage(JSON.stringify(data)); } catch (_) {} };
  const chatId = value => {
    try {
      const raw = typeof value === "string" ? value : value?._serialized || value?.toString();
      return typeof raw === "string" && /^[0-9]{1,25}(?:-[0-9]{1,25})?@(c\.us|s\.whatsapp\.net|lid|g\.us)$/.test(raw) ? raw : "";
    } catch (_) { return ""; }
  };
  const str = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
  const dataAvatar = v => typeof v === "string" && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) && v.length <= 64000 ? v : "";
  const pic = image => {
    try {
      if (!image?.complete || !image.naturalWidth) return "";
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(image, 0, 0, 96, 96);
      return dataAvatar(canvas.toDataURL("image/jpeg", .8));
    } catch (_) { return ""; }
  };
  const seen = new Map(), pending = new Map(), started = Date.now();
  function remember(key) {
    if (!key || seen.has(key)) return false;
    seen.set(key, true);
    if (seen.size > 400) seen.delete(seen.keys().next().value);
    return true;
  }
  function notify(title, body, id = "", key = "", avatar = "", source = "web") {
    title = str(title, 120) || "WAk";
    body = str(body, 2000) || "Nowa wiadomość";
    let replyable = false;
    try { replyable = !!chatId(id) && typeof window.require("WAWebSendTextMsgChatAction")?.sendTextMsgToChat === "function"; } catch (_) {}
    post({ type: "message", title, body, chat: chatId(id), key: str(key, 180),
      avatar: dataAvatar(avatar), source, replyable });
  }
  let store = null, bound = null;
  function modules() {
    try { return typeof window.require === "function" ? window.require("WAWebCollections") : null; }
    catch (_) { return null; }
  }
  function exactChat(id) {
    if (!chatId(id)) return null;
    const chats = (store || modules())?.Chat;
    if (!chats?.get) return null;
    let chat;
    try {
      chat = chats.get(id);
      if (!chat) {
        const wid = window.require("WAWebWidFactory")?.createWid?.(id);
        if (wid) chat = chats.get(wid);
      }
    } catch (_) {}
    return chatId(chat?.id) === id ? chat : null;
  }
  function imageFrom(value) {
    const direct = dataAvatar(value);
    if (direct) return Promise.resolve(direct);
    // Only the already-authorized page-provided blob or known WhatsApp avatar CDN.
    if (typeof value !== "string" || value.length > 2000) return Promise.resolve("");
    let url;
    try { url = new URL(value, location.href); } catch (_) { return Promise.resolve(""); }
    if (!((url.protocol === "blob:" && url.origin === location.origin) ||
        (url.protocol === "https:" && url.hostname === "pps.whatsapp.net" && !url.port && !url.username && !url.password)))
      return Promise.resolve("");
    return new Promise(resolve => {
      try {
        const image = new Image();
        if (url.protocol === "https:") image.crossOrigin = "anonymous";
        const timer = setTimeout(() => resolve(""), 600);
        image.onload = () => { clearTimeout(timer); resolve(pic(image)); };
        image.onerror = () => { clearTimeout(timer); resolve(""); };
        image.src = url.href;
      } catch (_) { resolve(""); }
    });
  }
  function senderAvatar(chat, id) {
    const direct = dataAvatar(chat?.contact?.profilePicThumb?.img || chat?.profilePicThumb?.img);
    if (direct) return direct;
    try {
      for (const row of document.querySelectorAll("#pane-side [data-id]")) {
        if (chatId(row.getAttribute("data-id")) === id) return pic(row.querySelector("img"));
      }
    } catch (_) {}
    return "";
  }
  function onMessage(msg) {
    try {
      const id = chatId(msg?.id?.remote || msg?.from);
      if (!id || msg?.id?.fromMe !== false || msg?.isNewMsg !== true) return;
      const ts = Number(msg.t);
      if (!Number.isFinite(ts) || ts * 1000 < started - 30000) return;
      const key = str(msg.id?._serialized || msg.id?.toString(), 180);
      if (!remember(key)) return;
      const chat = exactChat(id);
      if (!chat) return; // safe fallback: browser notification or unread rows
      const title = str(chat.formattedTitle || chat.name || chat.contact?.formattedName || chat.contact?.name, 120);
      if (!title) return;
      const body = str(msg.body, 2000) || "Nowa wiadomość lub załącznik";
      const avatar = senderAvatar(chat, id);
      if (avatar) notify(title, body, id, key, avatar, "store");
      else imageFrom(chat?.contact?.profilePicThumb?.img || chat?.profilePicThumb?.img)
        .then(value => notify(title, body, id, key, value, "store"));
    } catch (_) {}
  }
  function attachStore() {
    try {
      store = modules();
      const collection = store?.Msg;
      if (!collection || typeof collection.on !== "function" || collection === bound) return;
      if (bound?.off) bound.off("add", onMessage);
      collection.on("add", onMessage);
      bound = collection;
    } catch (_) {}
  }
  // Existing browser notifications, including when chat-list DOM is not visible.
  class NativeNotification extends EventTarget {
    static permission = "granted";
    static requestPermission(callback) {
      if (typeof callback === "function") callback("granted");
      return Promise.resolve("granted");
    }
    constructor(title, options = {}) {
      super();
      this.title = String(title || "");
      this.body = String(options.body || "");
      this.tag = String(options.tag || "");
      // Tag is not presumed to be a JID. Unknown identities get no direct reply.
      const id = chatId(options.data?.chatId || options.data?.wid);
      const verified = exactChat(id) ? id : "";
      imageFrom(options.icon).then(avatar => notify(this.title, this.body, verified, "", avatar, "web"));
    }
    close() {}
  }
  try { Object.defineProperty(window, "Notification", { value: NativeNotification, writable: true, configurable: true }); } catch (_) {}
  let rows = new Map(), initial = false, observer = null, pane = null, timer = null;
  function scan() {
    attachStore();
    const currentPane = document.getElementById("pane-side");
    if (!currentPane) return;
    if (pane !== currentPane) {
      observer?.disconnect();
      pane = currentPane;
      observer = new MutationObserver(() => {
        if (timer !== null) return;
        timer = setTimeout(() => { timer = null; scan(); }, 180);
      });
      observer.observe(pane, { subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ["aria-label", "title"] });
    }
    const next = new Map();
    for (const badge of pane.querySelectorAll('[aria-label*="nieprzeczytan" i], [aria-label*="unread" i]')) {
      const row = badge.closest('[role="listitem"], [role="row"], [data-id]');
      if (!row) continue;
      const title = str(row.querySelector('span[title][dir="auto"], span[title]')?.getAttribute("title"), 120);
      if (!title) continue;
      const id = chatId(row.getAttribute("data-id"));
      const checked = exactChat(id);
      const body = Array.from(row.querySelectorAll('span[dir="ltr"], span[dir="auto"]'))
        .map(n => str(n.textContent, 2000)).filter(s => s && s !== title && !/^\d{1,2}:\d{2}$/.test(s) && !/^\d+$/.test(s)).pop() || "Nowa wiadomość";
      const count = Number((badge.textContent || badge.getAttribute("aria-label") || "").match(/\d+/)?.[0] || 1);
      const rowKey = id || title; // never used to send a message if the ID is unknown
      const previous = rows.get(rowKey);
      next.set(rowKey, { count, body });
      if (initial && (!previous || count > previous.count || (count >= previous.count && body !== previous.body))) {
        notify(title, body, checked ? id : "", "", pic(row.querySelector("img")), "dom");
      }
    }
    rows = next;
    initial = true;
  }
  // The only send path: a user-initiated Android RemoteInput request, exact ID,
  // verified again in the live collection. Never mark read or retry automatically.
  async function reply(secret, request, id, text) {
    if (secret !== privateSecret || typeof request !== "string" || pending.has(request)) return;
    pending.set(request, true);
    if (pending.size > 100) pending.delete(pending.keys().next().value);
    let status = "unavailable";
    try {
      const chat = exactChat(id);
      if (chat && typeof text === "string" && text.trim() && text.length <= 4096) {
        const api = window.require("WAWebSendTextMsgChatAction");
        if (typeof api?.sendTextMsgToChat === "function") {
          status = "unknown";
          await api.sendTextMsgToChat(chat, text, {});
          status = "submitted";
        }
      }
    } catch (_) { status = "unknown"; }
    post({ type: "reply", request, status });
  }
  function open(secret, id) {
    if (secret !== privateSecret || !exactChat(id)) return false;
    try {
      const row = Array.from(document.querySelectorAll("#pane-side [data-id]"))
        .find(node => chatId(node.getAttribute("data-id")) === id);
      if (!row) return false;
      const control = row.closest('[role="listitem"], [role="row"]') || row;
      control.click();
      return true;
    } catch (_) { return false; }
  }
  Object.defineProperty(window, "__wakNotificationsV3", { value: Object.freeze({ scan, reply, open }) });
  setInterval(scan, 4000);
  document.addEventListener("visibilitychange", scan);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan, { once: true });
  else scan();
})();
