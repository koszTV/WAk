/* Native WAk notifications. No external service. Not an add-on: WAk itself starts it, before the page.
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
  const handoffStart = 0;
  const seen = new Map(), pending = new Map(), avatars = new Map(),
    started = handoffStart > 0 ? Math.floor(Math.max(Date.now() - 120000, handoffStart) / 1000) * 1000 : Date.now();
  function rememberAvatar(id, source) {
    if (!id || !source || avatars.has(id)) return;
    imageFrom(source).then(value => {
      if (!value) return;
      avatars.set(id, value);
      if (avatars.size > 48) avatars.delete(avatars.keys().next().value);
    });
  }
  function remember(key) {
    if (!key || seen.has(key)) return false;
    seen.set(key, true);
    if (seen.size > 400) seen.delete(seen.keys().next().value);
    return true;
  }
  function notify(title, body, id = "", key = "", avatar = "", source = "web", sender = null) {
    title = str(title, 120) || "WAk";
    body = str(body, 2000) || "Nowa wiadomość";
    let replyable = false;
    try { replyable = !!chatId(id) && typeof window.require("WAWebSendTextMsgChatAction")?.sendTextMsgToChat === "function"; } catch (_) {}
    candidates++;
    post({ type: "message", title, body, chat: chatId(id), key: str(key, 180),
      avatar: dataAvatar(avatar), source, replyable, sender: sender?.name || "", senderId: sender?.id || "" });
  }
  let store = null, bound = null, boundChats = null;
  let scans = 0, candidates = 0;
  let beat = Date.now(); // last time the page's own clock ran; stands still when the page is frozen
  const chatBaseline = new Map(), told = new Map(), undecided = new Map();
  // Media keep a thumbnail in body, so only these labels and the caption are shown.
  const KINDS = { image: "📷 Zdjęcie", video: "🎬 Film", gif: "🎬 GIF", ptv: "🎬 Wideo", ptt: "🎤 Wiadomość głosowa", audio: "🎵 Dźwięk",
    sticker: "Naklejka", document: "📄 Dokument", location: "📍 Lokalizacja", vcard: "👤 Kontakt", multi_vcard: "👤 Kontakty",
    poll_creation: "📊 Ankieta", album: "📷 Album", event_creation: "📅 Wydarzenie", call_log: "📞 Połączenie" };
  const QUIET = /^(e2e_notification|notification|notification_template|broadcast_notification|gp2|protocol|reaction|reaction_enc|revoked|keep_in_chat|pin_message|poll_update|debug)$/;
  const kind = msg => str(msg?.type ?? msg?.__x_type, 40);
  const labelOf = msg => msg?.isViewOnce === true ? "Wiadomość jednorazowa" : KINDS[kind(msg)];
  /** Text of a message. Companies also send buttons, lists and templates, which keep it in other fields. */
  function textOf(msg) {
    if (!msg || msg.isViewOnce === true) return "";
    const fields = labelOf(msg) ? [msg.caption, msg.pollName, msg.eventName] : [msg.body, msg.caption, msg.interactiveMessage?.body?.text,
      msg.list?.description, msg.list?.title, msg.title, msg.interactiveHeader?.title, msg.footer];
    return fields.map(value => str(value, 1900)).find(value => value && !/^[A-Za-z0-9+/=]{200,}$/.test(value)) || "";
  }
  function getter(name, contact) {
    try { return contact ? requireModule("WAWebContactGetters")?.[name]?.(contact) : null; } catch (_) { return null; }
  }
  const verified = contact => str(contact?.verifiedName, 80) || str(getter("getVerifiedName", contact), 80);
  function company(chat) {
    const contact = chat?.contact;
    return !!contact && (contact.isBusiness === true || contact.isEnterprise === true || !!verified(contact) || getter("getIsBusiness", contact) === true);
  }
  /** WhatsApp shows one-time codes of companies only on the main phone; a linked device like WAk gets an empty message. */
  const hiddenHere = chat => company(chat) ? "🔒 Kod lub wiadomość, którą WhatsApp pokazuje tylko w głównej aplikacji. Otwórz zwykłego WhatsAppa."
    : "Nowa wiadomość. Jeśli jej tu nie widać, zajrzyj do zwykłego WhatsAppa (np. kod z firmy).";
  function describe(msg, id, chat) {
    const label = labelOf(msg), text = textOf(msg);
    let out = label ? (text ? label + ": " + text : label) : text || hiddenHere(chat);
    const name = senderOf(msg, id)?.name;
    if (name) out = name + ": " + out;
    return out;
  }
  /** Who wrote it in a group; null in an ordinary chat. */
  function senderOf(msg, id) {
    if (!id.endsWith("@g.us")) return null;
    const who = msg?.senderObj;
    const name = [who?.name, who?.shortName, who?.pushname, msg?.notifyName].map(value => str(value, 60)).find(Boolean);
    return name ? { name, id: chatId(who?.id || msg?.author || msg?.id?.participant) } : null;
  }
  /** No text yet: wait a moment for it instead of announcing an empty message. A code from a company cannot wait long. */
  function decrypting(msg, key, chat) {
    const limit = kind(msg) === "ciphertext" ? (company(chat) ? 8000 : 20000) : !labelOf(msg) && !textOf(msg) ? 4000 : 0;
    if (!limit) { undecided.delete(key); return false; }
    if (!undecided.has(key)) { undecided.set(key, Date.now()); setTimeout(scheduleScan, 4100); }
    if (chat) { told.set(titleOf(chat), Date.now()); told.set(nameOf(chat, titleOf(chat), msg), Date.now()); } // the fallbacks wait too
    if (undecided.size > 200) undecided.delete(undecided.keys().next().value);
    return Date.now() - undecided.get(key) < limit;
  }
  const NUMBER = /^[\s\u200e\u200f\u202a-\u202e\u2066-\u2069]*\+?[\d\s().\u00a0\u2010-\u2015-]{6,}[\u200e\u200f\u202a-\u202e\u2066-\u2069]*$/;
  /** A bare number says nothing. Only an official company goes without it; any other name was chosen by its owner, so the number stays. */
  function nameOf(chat, plain, msg) {
    if (!NUMBER.test(plain)) return plain;
    const firm = verified(chat.contact);
    const level = chat.contact?.verifiedLevel ?? getter("getVerifiedLevel", chat.contact);
    if (firm) return level === 2 || /^high$/i.test(level) ? firm : firm + " (" + plain + ")";
    const own = [chat.contact?.pushname, getter("getPushname", chat.contact), msg?.notifyName].map(value => str(value, 60)).find(value => value && !NUMBER.test(value));
    return own ? "~" + own + " (" + plain + ")" : plain;
  }
  const titleOf = chat => [chat.formattedTitle, chat.name, chat.contact?.formattedName,
    chat.contact?.name, chat.contact?.pushname].map(value => str(value, 120)).find(Boolean) || "Nowa wiadomość";
  let blank = "";
  /** What kind of message came without text, for the "Powiadomienia" window. Never its content, name or number. */
  function noteBlank(msg, chat) {
    let listed;
    try { listed = (requireModule("WAWebGetters") || requireModule("WAWebChatGetters"))?.getShouldAppearInList?.(chat) ?? chat?.shouldAppearInList; } catch (_) {}
    const word = value => str(value, 40).replace(/[^a-z0-9_-]/gi, "") || "brak";
    blank = new Date().toTimeString().slice(0, 5) + ", typ " + word(kind(msg)) + "/" + word(msg?.subtype) + ", firma " + (company(chat) ? "tak" : "nie") +
      ", na liście czatów " + (listed === undefined ? "?" : listed ? "tak" : "nie");
  }
  // WAk writes "true" here from the version that shows a call with its own buttons; an older one keeps the plain notification.
  const nativeCalls = false;
  let calls = null, ringing = "", rangAt = 0, ringTimer = 0;
  const toldRecently = title => Date.now() - (told.get(title) || 0) < 8000;
  /** Browser and chat-list sources only fill in when the message store stayed silent. */
  function fallback(title, body, ...rest) {
    const call = /połączeni|dzwoni|\bcall|(?:przychodząca|nieodebrana)(?: grupowa)? rozmowa/i.test(body);
    if (call && nativeCalls && !/nieodebran|missed/i.test(body)) { // the notification with "Odbierz" says the same
      setTimeout(() => { if (Date.now() - rangAt > 10000) notify(title, body, ...rest); }, 1500);
      return;
    }
    if (call || !bound) { notify(title, body, ...rest); return; }
    if (toldRecently(title)) return;
    setTimeout(() => { if (!toldRecently(title) && !(rest[3] === "dom" && settledByStore(title))) notify(title, body, ...rest); }, 1200);
  }
  function requireModule(name) {
    try { return typeof window.require === "function" ? window.require(name) : null; }
    catch (_) { return null; }
  }
  function collection(module, name) {
    const value = requireModule(module);
    return value?.[name] || value?.default || value;
  }
  function modules() {
    const all = requireModule("WAWebCollections");
    // Some releases expose the individual collections instead of the aggregate.
    const Msg = all?.Msg || collection("WAWebMsgCollection", "MsgCollection");
    const Chat = all?.Chat || collection("WAWebChatCollection", "ChatCollection");
    return { Msg, Chat };
  }
  function getModel(col, key) {
    try {
      if (!key || !col?.get) return null;
      return col.get(key) || col.get(key?._serialized || key?.toString?.());
    } catch (_) { return null; }
  }
  function models(col) {
    try {
      const result = col?.getModelsArray?.() || col?._models || col?.models ||
        (col instanceof Map ? Array.from(col.values()) : []);
      return Array.isArray(result) ? result.slice(0, 2000) : [];
    } catch (_) { return []; }
  }
  function messageKey(key) {
    return str(key?._serialized || key?.toString?.(), 180);
  }
  function outgoing(msg) {
    return msg?.id?.fromMe ?? msg?.fromMe ?? msg?.__x_id?.fromMe;
  }
  function messageTime(msg) {
    const t = Number(msg?.t ?? msg?.__x_t);
    return Number.isFinite(t) ? (t > 1e12 ? t : t * 1000) : 0;
  }
  function chatMuted(chat) {
    try {
      const expiry = Number(chat?.muteExpiration || 0);
      return chat?.mute?.isMuted === true || expiry === -1 ||
        (expiry > 1e12 ? expiry : expiry * 1000) > Date.now();
    } catch (_) { return false; }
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
  // Profile pictures. The address comes from the page's own store; each one is fetched once in 12 hours.
  // A failed attempt is repeated twice and then waits only for the next message.
  const pictures = new Map(), AGAIN = [20000, 120000];
  function pictureUrl(value) {
    try {
      const url = new URL(value, location.href);
      return typeof value === "string" && value.length < 2000 && !url.port && !url.username && url.protocol === "https:" &&
        (url.hostname === "web.whatsapp.com" || /^([a-z0-9-]+\.)+whatsapp\.net$/.test(url.hostname)) ? url.href : "";
    } catch (_) { return ""; }
  }
  async function shrink(url) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 8000);
    try {
      const answer = await fetch(url, { signal: stop.signal });
      if (!answer.ok) return "";
      const image = await createImageBitmap(await answer.blob()), side = Math.min(image.width, image.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 128;
      canvas.getContext("2d").drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 128, 128);
      return dataAvatar(canvas.toDataURL("image/jpeg", .85));
    } catch (_) { return ""; } finally { clearTimeout(timer); }
  }
  async function picture(id, attempt = 0) {
    if (!chatId(id) || (!attempt && Date.now() < (pictures.get(id) || 0))) return;
    pictures.set(id, Date.now() + 12 * 3600e3);
    if (pictures.size > 300) pictures.delete(pictures.keys().next().value);
    const failed = () => {
      pictures.set(id, Date.now() + (AGAIN[attempt] || 0));
      if (attempt < AGAIN.length) setTimeout(() => picture(id, attempt + 1), AGAIN[attempt]);
    };
    try {
      const all = requireModule("WAWebCollections")?.ProfilePicThumb || collection("WAWebProfilePicThumbCollection", "ProfilePicThumbCollection");
      const wid = requireModule("WAWebWidFactory")?.createWid?.(id) || id;
      const address = thumb => {
        let url = "";
        try { url = requireModule("WAWebProfilePicThumbGetters")?.getImg?.(thumb); } catch (_) {}
        return pictureUrl(url || thumb?.img || thumb?.eurl);
      };
      // The entry may be there without an address: stale, or made while the page was offline.
      const url = address(all?.get?.(id)) || address(await all?.find?.(wid));
      if (!url) { failed(); return; } // no picture, hidden from us, or not ready yet
      const data = await shrink(url);
      // The page may be refused where the app is not.
      post({ type: "picture", chat: id, avatar: data, url: data ? "" : url });
      if (!data) pictures.set(id, Date.now() + 600000);
    } catch (_) { failed(); }
  }
  function publishChat(chat, id, key, body, sender = null, msg = null) {
    if (!chat || !key) return;
    const title = titleOf(chat), shown = nameOf(chat, title, msg);
    if (chatMuted(chat)) { told.set(title, Date.now()); return; } // the fallbacks stay quiet as well
    if (!remember(key)) return;
    const avatar = senderAvatar(chat, id) || avatars.get(id) || "";
    told.set(title, Date.now()); told.set(shown, Date.now()); // the chat list may use either
    if (!labelOf(msg) && !textOf(msg)) noteBlank(msg, chat);
    if (told.size > 100) told.delete(told.keys().next().value);
    // Do not wait for image/network/timeouts while the screen is off.
    notify(shown, body, id, key, avatar, "store", sender);
    picture(id);
    if (sender?.id) picture(sender.id);
    if (!avatar) rememberAvatar(id, chat?.contact?.profilePicThumb?.img ||
      chat?.profilePicThumb?.img || chat?.contact?.profilePicThumb?.eurl);
  }
  function onMessage(msg) {
    try {
      const id = chatId(msg?.id?.remote || msg?.from);
      if (!id || outgoing(msg) !== false ||
          (msg?.isNewMsg !== true && msg?.__x_isNewMsg !== true)) return;
      if (messageTime(msg) < started - 30000 || QUIET.test(kind(msg))) return;
      const key = messageKey(msg.id);
      const announce = () => { const chat = exactChat(id); if (!QUIET.test(kind(msg))) publishChat(chat, id, key, describe(msg, id, chat), senderOf(msg, id), msg); };
      if (decrypting(msg, key, exactChat(id))) { // the store scan announces it, or this when the chat has no unread counter
        if (kind(msg) !== "ciphertext") setTimeout(() => { try { announce(); } catch (_) {} }, 4500);
        return;
      }
      announce();
    } catch (_) {}
  }
  // The store is independent of the visible chat-list DOM. Reconcile changed
  // unread counters and the actual incoming last-message key (never a name).
  function scanChatStore() {
    const chats = models(store?.Chat);
    for (const chat of chats) {
      try {
        const id = chatId(chat.id);
        const unread = Number(chat.unreadCount ?? chat.__x_unreadCount);
        if (!id || !Number.isFinite(unread) || unread < 0) continue;
        const key = chat.lastReceivedKey || chat.__x_lastReceivedKey;
        const serialized = key?.fromMe === false && chatId(key.remote) === id ? messageKey(key) : "";
        const previous = chatBaseline.get(id);
        const changed = unread && serialized && !(previous && unread <= previous.unread && serialized === previous.key);
        const msg = changed ? getModel(chat.msgs, key) || getModel(store?.Msg, key) : null;
        if (msg ? messageTime(msg) >= started - 30000 && !QUIET.test(kind(msg)) && decrypting(msg, serialized, chat)
          : changed && previous && unread > previous.unread && decrypting(null, serialized, chat)) continue;
        // Read here or on another device: the notification has done its job.
        if (previous?.unread > 0 && unread === 0) post({ type: "clear", chat: id });
        chatBaseline.set(id, { unread, key: serialized });
        if (chatBaseline.size > 2000) chatBaseline.delete(chatBaseline.keys().next().value);
        if (!changed || (msg && QUIET.test(kind(msg)))) continue;
        // Initial synchronization must not generate alerts for old unread history.
        if (!previous && (!msg || messageTime(msg) < started)) continue;
        if (msg && (outgoing(msg) !== false || chatId(msg.id?.remote || msg.from) !== id ||
            messageTime(msg) < started - 30000)) continue;
        // A changed last key can be a history sync; require a fresh actual message
        // unless we observed an increase in the live unread count.
        if (!msg && (!previous || unread <= previous.unread)) continue;
        publishChat(exactChat(id), id, serialized, describe(msg, id, chat), senderOf(msg, id), msg);
      } catch (_) {}
    }
  }
  function attachStore() {
    try {
      const next = modules();
      if (next.Msg || next.Chat) store = next;
      const msgs = store?.Msg, chats = store?.Chat;
      if (msgs && typeof msgs.on === "function" && msgs !== bound) {
        bound?.off?.("add", onMessage);
        msgs.on("add", onMessage);
        bound = msgs;
      }
      if (chats && typeof chats.on === "function" && chats !== boundChats) {
        boundChats?.off?.("change:unreadCount", scheduleScan);
        boundChats?.off?.("change:lastReceivedKey", scheduleScan);
        chats.on("change:unreadCount", scheduleScan);
        chats.on("change:lastReceivedKey", scheduleScan);
        boundChats = chats;
      }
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
      fallback(this.title, this.body, verified, "", dataAvatar(options.icon) ||
        (verified ? avatars.get(verified) || senderAvatar(exactChat(verified), verified) : ""), "web");
      if (verified) rememberAvatar(verified, options.icon);
    }
    close() {}
  }
  try { Object.defineProperty(window, "Notification", { value: NativeNotification, writable: true, configurable: true }); } catch (_) {}
  // Some builds use the page-side ServiceWorkerRegistration API rather than
  // the Notification constructor. This does not install a push service.
  try {
    const proto = window.ServiceWorkerRegistration?.prototype;
    if (proto && typeof proto.showNotification === "function") {
      Object.defineProperty(proto, "showNotification", { configurable: true, writable: true,
        value(title, options) { new NativeNotification(title, options); return Promise.resolve(); }
      });
    }
  } catch (_) {}
  let rows = new Map(), initial = false, observer = null, pane = null, timer = null;
  function scheduleScan() {
    if (timer !== null) return;
    timer = setTimeout(() => { timer = null; scan(); }, 180);
  }
  function scan() {
    scans++;
    attachStore();
    putQuestionAside();
    scanChatStore();
    watchCalls();
    const currentPane = document.getElementById("pane-side");
    if (!currentPane) return;
    if (pane !== currentPane) {
      observer?.disconnect();
      pane = currentPane;
      observer = new MutationObserver(scheduleScan);
      observer.observe(pane, { subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ["aria-label", "title"] });
    }
    const next = new Map();
    for (const badge of pane.querySelectorAll('[aria-label*="nieprzeczytan" i], [aria-label*="unread" i]')) {
      const row = badge.closest('[role="listitem"], [role="row"], [data-testid="cell-frame-container"]') ||
        badge.closest('[data-id]');
      if (!row) continue;
      const title = str(row.querySelector('span[title][dir="auto"], span[title]')?.getAttribute("title"), 120);
      if (!title) continue;
      const id = chatId(row.getAttribute("data-id") || row.querySelector("[data-id]")?.getAttribute("data-id"));
      const checked = exactChat(id);
      const body = Array.from(row.querySelectorAll('span[dir="ltr"], span[dir="auto"]'))
        .map(n => str(n.textContent, 2000)).filter(s => s && s !== title && !/^\d{1,2}:\d{2}$/.test(s) && !/^\d+$/.test(s)).pop() || "Nowa wiadomość";
      const count = Number((badge.textContent || badge.getAttribute("aria-label") || "").match(/\d+/)?.[0] || 1);
      const rowKey = id || title; // never used to send a message if the ID is unknown
      const previous = rows.get(rowKey);
      next.set(rowKey, { count, body });
      if (initial && !chatMuted(checked) && (!previous || count > previous.count || (count >= previous.count && body !== previous.body))) {
        fallback(title, body, checked ? id : "", "", pic(row.querySelector("img")), "dom");
      }
    }
    for (const [key, state] of next) rows.set(key, state);
    while (rows.size > 1000) rows.delete(rows.keys().next().value);
    initial = true;
  }
  /** The chat behind a row of the list, when exactly one has this name. It decides whether the message is known, and the text comes from the
   *  store, never from the row. The name alone never becomes an address for an answer. Returns true when the row needs nothing more. */
  function settledByStore(title) {
    if (!bound) return false;
    const same = models(store?.Chat).filter(chat => titleOf(chat) === title);
    if (same.length !== 1) return false;
    const chat = same[0], id = chatId(chat.id), unread = Number(chat.unreadCount ?? chat.__x_unreadCount);
    if (!id || !Number.isFinite(unread)) return false;
    if (unread === 0 || chatMuted(chat)) return true; // read meanwhile, or not to be announced
    const key = chat.lastReceivedKey || chat.__x_lastReceivedKey, serialized = key?.fromMe === false && chatId(key.remote) === id ? messageKey(key) : "";
    if (!serialized) return false;
    if (seen.has(serialized)) return true; // announced already, only the text in the list has changed
    const msg = getModel(chat.msgs, key) || getModel(store?.Msg, key);
    if (!msg) return false;
    if (messageTime(msg) < started - 30000 || QUIET.test(kind(msg))) return true; // an older one that has just come into view
    if (!decrypting(msg, serialized, chat)) publishChat(exactChat(id), id, serialized, describe(msg, id, chat), senderOf(msg, id), msg);
    return true;
  }
  /** WhatsApp asks "Not receiving notifications?" after a week without a touch on one. WAk shows them itself, so it never sees any. */
  let askedAside = false;
  function putQuestionAside() {
    if (askedAside) return;
    const prefs = requireModule("WAWebUserPrefsNotifications");
    if (!prefs) return;
    askedAside = true;
    try {
      if (prefs.getNotReceivingNotificationsBannerDismissed?.() !== false) return;
      prefs.setNotReceivingNotificationsBannerDismissed?.(); // the same as its own cross
      requireModule("WAWebCmd")?.Cmd?.onNotificationInteraction?.();
    } catch (_) {}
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
  const later = ms => new Promise(ok => setTimeout(ok, ms));
  async function settled(ok) {
    for (let i = 0; i < 12; i++) { if (ok()) return true; await later(250); }
    return ok();
  }
  /** Ghost mode promises that nobody sees a blue tick, also from this button. */
  function ghost(installed) {
    if (!installed) return false;
    try { const cfg = JSON.parse(localStorage.getItem("wak_ghost_mode_cfg_v1") || "{}"); return cfg.enabled !== false && cfg.blockRead !== false; }
    catch (_) { return true; }
  }
  /** Buttons of a notification: "read", "mute" (seconds, -1 = always) and "unmute". Only for an exact, verified chat. */
  async function act(secret, request, id, what, value, ghostInstalled) {
    if (secret !== privateSecret || typeof request !== "string" || pending.has(request)) return;
    pending.set(request, true);
    if (pending.size > 100) pending.delete(pending.keys().next().value);
    let status = "unavailable";
    try {
      const chat = exactChat(id);
      if (chat && what === "read") {
        const hidden = ghost(ghostInstalled === true);
        // With the add-on running in this page it holds back the receipts itself; without it nothing may be sent.
        if (hidden && !window.__wakGhostModeV1) status = "ghost";
        else {
          const seen = window.require("WAWebUpdateUnreadChatAction")?.sendSeen;
          if (typeof seen === "function") {
            status = "unknown";
            await seen({ chat, threadId: undefined, afterAvailable: false });
            if (await settled(() => !(Number(chat.unreadCount ?? chat.__x_unreadCount) > 0))) status = hidden ? "ghost" : "done";
          }
        }
      } else if (chat && what === "mute" && (value === -1 || (Number.isInteger(value) && value >= 60 && value <= 366 * 86400)) && typeof chat.mute?.mute === "function") {
        status = "unknown";
        await chat.mute.mute({ expiration: value === -1 ? -1 : Math.floor(Date.now() / 1000) + value, isAutoMuted: false, sendDevice: true });
        if (await settled(() => chatMuted(chat) || Number(chat.mute.expiration) === -1 || Number(chat.mute.expiration) * 1000 > Date.now())) status = "done";
      } else if (chat && what === "unmute" && typeof chat.mute?.unmute === "function") {
        status = "unknown";
        await chat.mute.unmute({ sendDevice: true });
        if (await settled(() => !Number(chat.mute.expiration))) status = "done";
      }
    } catch (_) { if (status !== "unavailable") status = "unknown"; }
    post({ type: "act", request, status });
  }
  // Incoming calls. The identifier of the call decides; a name on the screen never does.
  const callOf = () => { const call = calls?.activeCall; return call ? { call, id: str(String(call.id || ""), 100) } : null; };
  function rings() {
    try {
      const now = callOf(), code = requireModule("WAWebVoipWaCallEnums")?.CallState?.ReceivedCall;
      return now && now.id && code !== undefined && now.call.outgoing === false && now.call.isSilenced !== true && now.call.getState() === code ? now : null;
    } catch (_) { return null; }
  }
  function watchCalls() {
    if (!nativeCalls) return;
    try {
      const found = requireModule("WAWebCallCollection"), next = found?.default || found;
      if (next && next !== calls && typeof next.on === "function") {
        calls?.off?.("change:activeCall", soonCalls);
        next.on("change:activeCall", soonCalls);
        calls = next;
      }
      const now = rings();
      if (ringing && ringing !== now?.id) post({ type: "call", state: "ended", call: ringing });
      ringing = now?.id || "";
      clearTimeout(ringTimer);
      if (!now) return;
      rangAt = Date.now();
      const group = now.call.isGroup === true, who = group ? now.call.groupJid : now.call.peerJid;
      // A caller may carry the number of a device: 123:4@lid
      const id = chatId(str(String(who?._serialized || who || ""), 100).replace(/(\.\d+)?(:\d+)?@/, "@"));
      const chat = exactChat(id), avatar = chat ? senderAvatar(chat, id) || avatars.get(id) || "" : "";
      post({ type: "call", state: "ringing", call: now.id, chat: chat ? id : "", title: chat ? nameOf(chat, titleOf(chat), null) : "",
        video: now.call.isVideo === true, group, avatar });
      ringTimer = setTimeout(watchCalls, 1000); // the caller may give up at any moment
    } catch (_) {}
  }
  function soonCalls() { for (const ms of [0, 300, 1200]) setTimeout(watchCalls, ms); }
  const DECLINE = /odrzuć|decline|reject/i, ACCEPT = /odbierz|akceptuj|przyjmij|accept|answer/i, ABOUT = /połącz|rozmow|dzwoni|wideo|video|\bcall/i;
  /** WhatsApp's own two buttons, found only together, in a window about a call. */
  function callButtons() {
    const label = el => [el.getAttribute("aria-label"), el.title, (el.textContent || "").slice(0, 60)].join(" ");
    const outside = el => !el.closest('#pane-side, #main, [role="row"], [role="listitem"], [id^="wak-"]');
    for (const no of document.querySelectorAll('button, [role="button"]')) {
      if (!DECLINE.test(label(no)) || /wiadomo|message/i.test(label(no)) || !outside(no)) continue;
      for (let box = no.parentElement; box && box !== document.body && !box.querySelector("#side, #main, #pane-side"); box = box.parentElement) {
        const yes = Array.from(box.querySelectorAll('button, [role="button"]')).find(el => el !== no && ACCEPT.test(label(el)) && !DECLINE.test(label(el)));
        if (!yes) continue;
        const about = (box.textContent || "").slice(0, 600) + " " + Array.from(box.querySelectorAll("[aria-label]"), el => el.getAttribute("aria-label")).join(" ");
        if (ABOUT.test(about) || ABOUT.test(box.parentElement?.textContent?.slice(0, 600) || "")) return { no, yes };
        break;
      }
    }
    return null;
  }
  /** "accept" or "decline", only after a touch on the notification and only for the very call it showed. */
  async function call(secret, request, id, what) {
    if (secret !== privateSecret || typeof request !== "string" || pending.has(request) || !/^(accept|decline)$/.test(what)) return;
    pending.set(request, true);
    if (pending.size > 100) pending.delete(pending.keys().next().value);
    let status = "unavailable";
    try {
      // After "Odbierz" the page may only be starting, so the call gets time to appear in it.
      for (let i = 0; i < (what === "accept" ? 80 : 12); i++) {
        watchCalls();
        const now = callOf(), mine = !!id && now?.id === id;
        if (now && !mine) break;
        if (mine && !rings()) { if (what === "accept" && now.call.wasEverActive === true) status = "done"; break; }
        const buttons = mine ? callButtons() : null;
        if (buttons) {
          status = "unknown";
          (what === "accept" ? buttons.yes : buttons.no).click();
          if (await settled(() => rings()?.id !== id)) status = "done";
          break;
        }
        await later(250);
      }
    } catch (_) {}
    watchCalls();
    post({ type: "act", request, status });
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
  function socket() {
    const value = requireModule("WAWebSocketModel"), model = value?.Socket || value?.default || value;
    try { return str(model?.state ?? model?.__x_state, 24).replace(/[^A-Z_]/g, ""); } catch (_) { return ""; }
  }
  Object.defineProperty(window, "__wakNotificationsV3", { value: Object.freeze({ scan, reply, act, call, open,
    status: () => ({ scans, candidates, msg: !!bound, chat: !!store?.Chat, dom: !!pane, beat,
      socket: socket() + (blank ? "\nOstatnia wiadomość bez treści: " + blank : "") }) }) });
  setInterval(() => { beat = Date.now(); scan(); }, 4000);
  document.addEventListener("visibilitychange", scan);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", scan, { once: true });
  else scan();
})();
