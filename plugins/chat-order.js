/* Kolejność czatów: rozmowa z firmą idzie do góry także wtedy, gdy przyszedł kod.
 * WhatsApp pokazuje przy takim czacie nową godzinę, ale zostawia go na starym miejscu listy. Tu tylko
 * wyrównujemy godzinę czatu z godziną jego ostatniej wiadomości, w pamięci tej strony. Nic nie jest wysyłane ani czytane. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakChatOrderV1) return;
  window.__wakChatOrderV1 = true;

  const load = name => { try { return typeof window.require === "function" ? window.require(name) : null; } catch (_) { return null; } };
  const chatsOf = () => load("WAWebCollections")?.Chat || load("WAWebChatCollection")?.ChatCollection || null;
  const list = col => { try { const all = col?.getModelsArray?.() || col?._models || col?.models; return Array.isArray(all) ? all : []; } catch (_) { return []; } };
  const seconds = v => { const t = Number(v); return Number.isFinite(t) && t > 0 ? (t > 1e12 ? Math.floor(t / 1000) : t) : 0; };
  // Te wpisy celowo nie przesuwają rozmowy.
  const QUIET = /^(e2e_notification|notification|notification_template|broadcast_notification|gp2|protocol|reaction|reaction_enc|revoked|keep_in_chat|pin_message|poll_update|debug|call_log)$/;

  function isCompany(chat) {
    const contact = chat?.contact;
    if (!contact) return false;
    if (contact.isBusiness === true || contact.isEnterprise === true || contact.verifiedName) return true;
    try { return load("WAWebContactGetters")?.getIsBusiness?.(contact) === true; } catch (_) { return false; }
  }
  /** Godzina najnowszej przychodzącej wiadomości, którą strona już ma. */
  function newest(chat) {
    let best = 0;
    for (const msg of list(chat.msgs).slice(-12)) {
      if (!msg?.id || msg.id.fromMe !== false || QUIET.test(String(msg.type || ""))) continue;
      best = Math.max(best, seconds(msg.t));
    }
    return best;
  }
  const done = new Map(); // czat → godzina, którą już ustawiliśmy
  function fix() {
    const col = chatsOf(), limit = Math.floor(Date.now() / 1000) + 120;
    let moved = 0;
    for (const chat of list(col)) {
      try {
        const id = String(chat?.id?._serialized || chat?.id || "");
        if (!/@(c\.us|s\.whatsapp\.net|lid)$/.test(id) || !isCompany(chat)) continue;
        const now = seconds(chat.t), last = newest(chat);
        if (!last || last <= now || last > limit || done.get(id) === last) continue; // raz na wiadomość, nigdy wstecz
        done.set(id, last);
        chat.t = last;
        moved++;
      } catch (_) {}
    }
    if (done.size > 500) done.delete(done.keys().next().value);
    if (!moved) return 0;
    // Zwykle zmiana godziny sama układa listę. Dla pewności prosimy o ułożenie jeszcze raz.
    try { col.sort?.(); } catch (_) {}
    try { col.trigger?.("sort"); } catch (_) {}
    return moved;
  }

  let timer = 0, bound = null;
  const later = () => { timer ||= setTimeout(() => { timer = 0; fix(); }, 250); };
  function attach() {
    const msgs = load("WAWebCollections")?.Msg || load("WAWebMsgCollection")?.MsgCollection;
    if (msgs && msgs !== bound && typeof msgs.on === "function") { msgs.on("add", later); bound = msgs; }
  }
  const tick = () => { if (document.visibilityState !== "hidden") { attach(); fix(); } };
  document.addEventListener("visibilitychange", tick);
  setInterval(tick, 10000);
  for (const ms of [1500, 5000]) setTimeout(tick, ms);
  Object.defineProperty(window, "__wakChatOrder", { value: { fix } });
})();
