/* "Otwórz w WhatsApp" przy jednorazowych wiadomościach i jednorazowych kodach od firm.
 * WhatsApp nie udostępnia ich na połączonych urządzeniach. Dodatek tylko
 * rozpoznaje taki dymek i przenosi do czatu w zwykłej aplikacji. Nie odczytuje,
 * nie pobiera ani nie zapisuje treści i nie zmienia stanu wiadomości. */
(() => {
  "use strict";
  if (window.__wakViewOnceOpenV1) return;
  window.__wakViewOnceOpenV1 = true;

  const STYLE_ID = "wak-view-once-open-style";
  const BTN_CLASS = "wak-vo-open";
  const ONCE_RE = /view[_-]?once/i;

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .${BTN_CLASS} {
      display: flex; align-items: center; width: max-content; max-width: 100%;
      min-height: 40px; margin: 4px 0 4px 8px; padding: 0 16px;
      border: 0; border-radius: 20px; background: #008069; color: #fff;
      font-family: inherit; font-size: 14px; font-weight: 500; cursor: pointer;
      touch-action: manipulation; -webkit-tap-highlight-color: transparent;
    }
    .${BTN_CLASS}:active { background: #006654; }
  `;
  document.getElementById(STYLE_ID)?.remove();
  (document.head || document.documentElement).appendChild(style);

  function load(name) {
    try { return typeof window.require === "function" ? window.require(name) : null; }
    catch (_) { return null; }
  }
  function collection(all, key, module, name) {
    const own = load(module);
    return all?.[key] || own?.[name] || own?.default || null;
  }
  function stores() {
    const all = load("WAWebCollections");
    return {
      msgs: collection(all, "Msg", "WAWebMsgCollection", "MsgCollection"),
      chats: collection(all, "Chat", "WAWebChatCollection", "ChatCollection")
    };
  }
  const text = id => {
    try { return typeof id === "string" ? id : id?._serialized || id?.toString?.() || ""; }
    catch (_) { return ""; }
  };
  function activeChat(chats) {
    try { return chats?.getActive?.() || null; } catch (_) { return null; }
  }

  // data-id może być pełnym kluczem albo samym końcowym identyfikatorem.
  function finder() {
    const { msgs, chats } = stores();
    let byShortId = null;
    return dataId => {
      try {
        const direct = msgs?.get?.(dataId);
        if (direct?.id) return direct;
        if (!byShortId) {
          byShortId = new Map();
          const list = activeChat(chats)?.msgs?.getModelsArray?.() || [];
          for (const msg of list) if (msg?.id?.id) byShortId.set(msg.id.id, msg);
        }
        return byShortId.get(dataId) || null;
      } catch (_) { return null; }
    };
  }

  function outgoing(row, dataId, msg) {
    if (typeof msg?.id?.fromMe === "boolean") return msg.id.fromMe;
    return dataId.startsWith("true_") || !!row.querySelector(".message-out") || row.classList.contains("message-out");
  }

  // Wyłącznie oznaczenie typu wiadomości, nigdy jej treść.
  function isViewOnce(row, msg) {
    if (msg && (msg.isViewOnce === true || msg.__x_isViewOnce === true ||
        ONCE_RE.test(String(msg.type || "")) || ONCE_RE.test(String(msg.subtype || "")))) return true;
    // Zwykły tekst (także odpowiedź cytująca taką wiadomość) ma ten atrybut.
    if (row.querySelector("[data-pre-plain-text]")) return false;
    for (const icon of row.querySelectorAll("[data-icon], [data-testid]")) {
      const name = (icon.getAttribute("data-icon") || "") + " " + (icon.getAttribute("data-testid") || "");
      if (ONCE_RE.test(name)) return !/viewed|opened/i.test(name);
    }
    const label = (row.textContent || "").slice(0, 400);
    return /view once/i.test(label) && /phone/i.test(label) ||
      /jednoraz|wyświetl\S* (?:tylko )?raz/i.test(label) && /telefon/i.test(label);
  }

  /** Komunikat WhatsAppa zamiast kodu od firmy. W zwykłym tekście „Dowiedz się więcej” nie jest odnośnikiem. */
  function isHiddenCode(row) {
    const label = (row.textContent || "").slice(0, 500);
    if (!/jednorazow\S* (?:kod|hasł)|one-time (?:passcode|password|code)/i.test(label) || !/główn\S* urządzeni|główn\S* telefon|primary (?:device|phone)/i.test(label)) return false;
    return !row.querySelector("[data-pre-plain-text]") ||
      Array.from(row.querySelectorAll('a, [role="button"], [role="link"]')).some(el => /^(dowiedz się więcej|learn more)$/i.test(el.textContent.trim()));
  }

  const digits = id => /^([1-9]\d{5,19})@(?:c\.us|s\.whatsapp\.net)$/.exec(text(id))?.[1] || "";
  function phoneFor(dataId, msg) {
    const { chats } = stores();
    const chat = activeChat(chats);
    const remote = text(msg?.id?.remote) || /^(?:true|false)_([^_]+)_/.exec(dataId)?.[1] || text(chat?.id);
    if (digits(remote)) return digits(remote);
    // Nowsze czaty mają identyfikator @lid zamiast numeru. Grupa nie ma numeru.
    if (!/@lid$/.test(remote)) return "";
    try {
      const own = text(chat?.id) === remote ? chat : chats?.get?.(remote);
      return digits(own?.contact?.phoneNumber) ||
        digits(load("WAWebApiContact")?.getPhoneNumber?.(own?.id));
    } catch (_) { return ""; }
  }

  function openOfficial(dataId) {
    const phone = phoneFor(dataId, finder()(dataId));
    if (!phone) try { window.WAk?.toast?.("Wybierz ten sam czat w WhatsAppie"); } catch (_) {}
    // WAk przekazuje oba adresy Androidowi, strona się nie przeładowuje.
    location.assign(phone ? "https://wa.me/" + phone : "whatsapp://send");
  }

  function makeButton(dataId, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = BTN_CLASS;
    button.textContent = label;
    button.dataset.wakVoFor = dataId;
    // Dotknięcie przycisku nie może uruchomić gestów ani otwarcia dymka.
    for (const name of ["pointerdown", "mousedown", "touchstart"])
      button.addEventListener(name, e => e.stopPropagation(), { passive: true });
    button.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      openOfficial(dataId);
    });
    return button;
  }

  function put(row, wanted, label) {
    if (!row) return;
    const dataId = row.getAttribute("data-id") || "", current = row.querySelector("." + BTN_CLASS);
    if (current && wanted && current.dataset.wakVoFor === dataId && current.textContent === label) return;
    current?.remove();
    if (wanted) (row.querySelector(".message-in") || row).appendChild(makeButton(dataId, label));
  }

  function scan() {
    const main = document.getElementById("main");
    if (!main) return;
    const find = finder();
    let code = null; // kod szybko wygasa, więc przycisk jest tylko przy ostatnim
    for (const row of main.querySelectorAll("div[data-id]")) {
      if (row.parentElement?.closest("#main div[data-id]")) continue;
      const dataId = row.getAttribute("data-id") || "";
      const msg = find(dataId);
      const mine = !dataId || outgoing(row, dataId, msg);
      if (!mine && isHiddenCode(row)) { put(code, false); code = row; continue; }
      put(row, !mine && isViewOnce(row, msg), "Otwórz w WhatsApp");
    }
    put(code, true, "Pokaż kod w WhatsApp");
  }

  let timer = null;
  function schedule() {
    if (timer !== null) return;
    timer = setTimeout(() => {
      timer = null;
      try { scan(); } catch (e) { console.error("[WAk ViewOnce]", e?.name); }
    }, 300);
  }
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
