/* Ulubione naklejki pod ręką: przycisk przy polu pisania otwiera pasek z ulubionymi naklejkami WhatsAppa.
 * To te same ulubione, które masz w zwykłym WhatsAppie. Naklejka wychodzi tylko po dotknięciu i tylko do otwartej rozmowy. */
(() => {
  "use strict";
  if (location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  if (window.__wakStickerBar) return;
  window.__wakStickerBar = true;

  const FILE = "sticker-bar.js", BTN = "wak-stk-btn", MAX = 200, SHORT = "data-wak-stk-short", root = document.documentElement;
  const toast = text => { try { window.WAk?.toast?.(text); } catch (_) {} };
  const load = name => { try { return window.require?.(name) || null; } catch (_) { return null; } };
  const pause = ms => new Promise(ok => setTimeout(ok, ms));
  const plainOf = m => typeof m === "function" ? m : m?.default;

  // ------------------------------------------------------------- WhatsApp
  const favorites = () => load("WAWebFavoriteStickerCollection")?.FavoriteStickerCollection || null;
  const activeChat = () => { const c = load("WAWebCollections")?.Chat?.getActive?.(); return c?.id ? c : null; };
  const idOf = chat => String(chat?.id?._serialized || chat?.id || "");
  /** Naklejki wektorowe (was) nie są zwykłym obrazkiem, więc zostają w panelu WhatsAppa. */
  const stickers = () => { try { return favorites().toArray().map(f => f.sticker).filter(s => s?.filehash && !/was|lottie|json/i.test(s.mimetype || "")).slice(0, MAX); } catch (_) { return []; } };
  async function picture(sticker) {
    const cache = load("WAWebMediaInMemoryBlobCache")?.InMemoryMediaBlobCache;
    if (!cache) return null;
    // WhatsApp mówi „pobrane”, zanim odszyfruje obrazek, więc trzeba na niego poczekać.
    for (let i = 0; i < 60 && !cache.has(sticker.filehash); i++) {
      if (i % 25 === 0) await Promise.race([sticker.downloadMedia?.(), pause(4000)]);
      if (!cache.has(sticker.filehash)) await pause(120);
    }
    return cache.get(sticker.filehash) || sticker.mediaData?.mediaBlob?.forceToBlob?.() || null;
  }
  function message(el) {
    const id = el?.closest?.("[data-id]")?.getAttribute("data-id") || el?.querySelector?.("[data-id]")?.getAttribute("data-id");
    // Na telefonie data-id to sam koniec klucza, więc druga droga szuka w otwartej rozmowie.
    const msg = id && (load("WAWebCollections")?.Msg?.get?.(id) || activeChat()?.msgs?.getModelsArray?.().find(m => m?.id?.id === id));
    return msg?.type === "sticker" && msg.filehash ? msg : null;
  }
  // Pozycja w menu wiadomości (msg-actions).
  (window.__wakMsgTools ||= {}).sticker = el => {
    const msg = message(el), act = msg && load("WAWebFavoriteStickerAction"), all = msg && favorites();
    if (!act || !all) return null;
    const own = all.get(msg.filehash);
    if (own) return typeof act.removeStickerFromFavorites !== "function" ? null : { ico: "sticker", label: "Usuń z ulubionych naklejek", run: () => { act.removeStickerFromFavorites(own.sticker); toast("Usunięta z ulubionych naklejek"); soon(); } };
    if (typeof act.addStickerMsgsToFavorites !== "function") return null;
    return { ico: "sticker", label: "Dodaj do ulubionych naklejek", run: () => {
      act.addStickerMsgsToFavorites([msg]);
      setTimeout(() => { toast(all.get(msg.filehash) ? "Dodana. Pasek otwiera przycisk z naklejką przy polu pisania" : "WhatsApp nie pozwolił dodać tej naklejki"); soon(); }, 1500);
    } };
  };

  // ------------------------------------------------------------- przycisk
  const NS = "http://www.w3.org/2000/svg";
  function icon(d) {
    const svg = document.createElementNS(NS, "svg"), path = document.createElementNS(NS, "path");
    svg.setAttribute("viewBox", "0 0 24 24"); path.setAttribute("d", d); svg.append(path);
    return svg;
  }
  const style = document.createElement("style");
  style.textContent = `#${BTN}{position:absolute;z-index:3;width:40px;height:40px;margin:0;padding:8px;border:0;border-radius:50%;background:transparent;color:#aebac1;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    #${BTN}[hidden]{display:none !important}#${BTN} svg{width:24px;height:24px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
    [${SHORT}]{color:transparent !important;-webkit-text-fill-color:transparent !important}[${SHORT}]::before{content:"Wiadomość";position:absolute;color:var(--wak-stk-color);-webkit-text-fill-color:var(--wak-stk-color)}
    #${BTN}:active{opacity:.6}#${BTN}[aria-expanded="true"]{background:rgba(125,211,252,.18)}`;
  (document.head || root).append(style);
  const field = () => document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
  const textOf = box => String(box?.innerText || box?.textContent || "").replace(/[\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
  /** Na wąskim ekranie napis „Wpisz wiadomość” wchodziłby pod przycisk, więc skraca się do „Wiadomość”. */
  function shorten(footer, end) {
    if (footer.querySelector(`[${SHORT}]`)) return;
    const hint = Array.from(footer.querySelectorAll("div, span")).find(el => !el.children.length && /^(wpisz wiadomość|type a message)$/i.test(el.textContent.trim()));
    if (!hint) return;
    const range = document.createRange();
    range.selectNodeContents(hint);
    if (range.getBoundingClientRect().right <= end) return;
    hint.style.setProperty("--wak-stk-color", getComputedStyle(hint).color);
    hint.setAttribute(SHORT, "");
  }
  /** Stoi nad pustym końcem pola, na lewo od „Szablonów”. Gdy piszesz albo brakuje miejsca, znika. */
  function button() {
    const box = field(), footer = box?.closest("footer");
    let btn = document.getElementById(BTN);
    if (!footer) { btn?.remove(); closeBar(); return; }
    if (btn && btn.parentElement !== footer) { btn.remove(); btn = null; }
    if (!btn) {
      btn = document.createElement("button");
      btn.id = BTN; btn.type = "button"; btn.hidden = true; btn.setAttribute("aria-label", "Ulubione naklejki"); btn.setAttribute("aria-expanded", String(!!bar));
      btn.append(icon("M5 4h14v9l-6 7H5zM19 13h-6v7M12 6.500l.9 1.900 2.100.3-1.500 1.400.4 2.100-1.900-1-1.900 1 .4-2.100L9 8.700l2.100-.3z"));
      for (const n of ["touchstart", "pointerdown"]) btn.addEventListener(n, e => e.stopPropagation(), { passive: true });
      btn.addEventListener("mousedown", e => { e.preventDefault(); e.stopPropagation(); }); // klawiatura zostaje, jaka była
      btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); if (bar) closeBar(); else openBar(); });
      footer.append(btn);
    }
    const b = box.getBoundingClientRect(), text = textOf(box), empty = !text || /^(wpisz wiadomość|type a message)$/i.test(text);
    let near = null, edge = Infinity;
    if (empty && b.width > 165) {
      const quick = document.getElementById("wak-tpl-btn"), q = quick && !quick.hidden && quick.getBoundingClientRect();
      for (const el of footer.querySelectorAll('button, [role="button"]')) {
        const r = el === btn || el === quick ? null : el.getBoundingClientRect();
        if (r?.width > 20 && r.height > 20 && r.left >= b.right - 24 && r.left < edge && r.bottom > b.top && r.top < b.bottom) { near = r; edge = r.left; }
      }
      if (near && q?.width) edge = Math.min(edge, q.left);
    }
    if (!near) { if (!btn.hidden) btn.hidden = true; if (!empty) closeBar(); return; }
    if (btn.hidden) btn.hidden = false;
    shorten(footer, edge - 44);
    const base = (btn.offsetParent || root).getBoundingClientRect();
    const place = { left: Math.round(edge - 42 - base.left) + "px", bottom: Math.round(base.bottom - near.bottom + (near.height - 40) / 2) + "px" };
    for (const k in place) if (btn.style[k] !== place[k]) btn.style[k] = place[k];
    const like = Array.from(footer.querySelectorAll('button, [role="button"]')).find(el => el !== btn && el.offsetWidth && el.querySelector("svg") && el.getBoundingClientRect().right <= b.left + 24);
    const color = like && getComputedStyle(like).color;
    if (color && btn.dataset.color !== color) { btn.dataset.color = color; btn.style.color = color; }
    if (bar) seat();
  }

  // ------------------------------------------------------------- pasek
  let bar = null, urls = [], sentAt = -9999;
  const make = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };
  const CSS = `:host{all:initial}[hidden]{display:none !important}*{box-sizing:border-box;font-family:Roboto,system-ui,sans-serif;-webkit-tap-highlight-color:transparent}
    .bar{position:fixed;left:8px;right:8px;z-index:9930;display:flex;align-items:center;background:#182127;border:1px solid #2a3942;border-radius:18px;box-shadow:0 4px 18px #0007}
    .row{flex:1;min-width:0;display:flex;gap:4px;overflow-x:auto;overscroll-behavior:contain;padding:6px;scrollbar-width:none}.row::-webkit-scrollbar{display:none}
    button{flex:0 0 auto;border:0;background:none;color:#e9edef;border-radius:12px;padding:0}button:active{background:#2a3942}button:focus-visible{outline:2px solid #7dd3fc}
    .one{width:68px;height:68px;padding:4px}.one img{width:60px;height:60px;object-fit:contain;display:block;pointer-events:none}
    .x{width:44px;height:44px;margin-right:4px;font-size:16px}.note{margin:0;padding:12px 10px;font-size:14px;line-height:1.4;color:#c3ced5}`;
  function seat() {
    const footer = field()?.closest("footer");
    if (!footer) { closeBar(); return; }
    const bottom = Math.max(0, Math.round(innerHeight - footer.getBoundingClientRect().top + 6)) + "px";
    if (bar.box.style.bottom !== bottom) bar.box.style.bottom = bottom;
  }
  function openBar() {
    const chat = activeChat();
    if (!chat || !field()) { toast("Najpierw otwórz rozmowę"); return; }
    const host = make("div", { id: "wak-sticker-bar" }), shadow = host.attachShadow({ mode: "open" }), sheet = make("style");
    sheet.textContent = CSS;
    const row = make("div", { class: "row" }), box = make("div", { class: "bar", role: "toolbar", "aria-label": "Ulubione naklejki" }, row, make("button", { type: "button", class: "x", "aria-label": "Zamknij pasek naklejek", onclick: closeBar }, "✕"));
    for (const n of ["click", "pointerdown", "pointerup", "touchstart", "touchmove", "touchend", "contextmenu"]) host.addEventListener(n, e => e.stopPropagation());
    host.addEventListener("mousedown", e => { e.preventDefault(); e.stopPropagation(); });
    shadow.append(sheet, box);
    bar = { host, box, row, chat: idOf(chat) };
    document.body.append(host);
    document.getElementById(BTN)?.setAttribute("aria-expanded", "true");
    seat(); fill();
  }
  function closeBar() {
    if (!bar) return;
    bar.host.remove(); bar = null;
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    document.getElementById(BTN)?.setAttribute("aria-expanded", "false");
  }
  function fill() {
    const mine = bar, list = stickers();
    urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
    if (!list.length) { mine.row.replaceChildren(make("p", { class: "note" }, favorites() ? "Nie masz jeszcze ulubionych naklejek. Przytrzymaj naklejkę w rozmowie i wybierz „Dodaj do ulubionych naklejek”." : "WhatsApp zmienił budowę i pasek na razie nie działa.")); return; }
    const tiles = list.map(s => make("button", { type: "button", class: "one", hidden: "", "aria-label": "Wyślij naklejkę", onclick: () => send(s) }));
    const wait = make("p", { class: "note", role: "status" }, "Wczytuję naklejki…");
    mine.row.replaceChildren(wait, ...tiles);
    // Naklejka pojawia się dopiero z obrazkiem. Niektóre WhatsApp odszyfrowuje bardzo długo: po chwili oddają kolejkę następnym i dochodzą później.
    let next = 0, going = 0, shown = 0, open = 0;
    const due = () => next < list.length && shown * 72 < mine.row.scrollLeft + mine.row.clientWidth * 2;
    const one = async i => {
      let busy = true;
      const free = () => { if (busy) { busy = false; going--; fetchMore(); } };
      going++; open++;
      const slow = setTimeout(free, 1200);
      let blob = null;
      try { blob = await picture(list[i]); } catch (_) {}
      clearTimeout(slow); open--;
      if (bar !== mine || !tiles[i].isConnected) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        urls.push(url);
        tiles[i].append(make("img", { src: url, alt: "" }));
        mine.row.append(tiles[i]); // zawsze na koniec: to, co już widać, nie może przesunąć się pod palcem
        tiles[i].hidden = false; shown++;
        wait.remove();
      } else tiles[i].remove();
      free();
      if (!shown && !open && next >= list.length) wait.textContent = "WhatsApp nie oddał obrazków. Spróbuj za chwilę.";
    };
    function fetchMore() { while (bar === mine && going < 6 && due()) one(next++); }
    mine.row.onscroll = fetchMore;
    fetchMore();
  }
  function send(sticker) {
    if (!bar || performance.now() - sentAt < 700) return; // podwójne dotknięcie wysyła raz
    const chat = activeChat();
    if (!chat || idOf(chat) !== bar.chat) { closeBar(); toast("Rozmowa się zmieniła, nic nie wysłano"); return; }
    const go = plainOf(load("WAWebSendStickerToActiveChatStickersAction"));
    if (typeof go !== "function") { toast("WhatsApp zmienił budowę, naklejka nie została wysłana"); return; }
    sentAt = performance.now();
    try { go(sticker, load("WAWebWamEnumStickerSendOriginType")?.STICKER_SEND_ORIGIN_TYPE?.STICKER_PICKER_TAB_FAVORITES ?? 4); } catch (_) { toast("Nie udało się wysłać naklejki"); }
  }
  const soon = () => { if (bar) fill(); };

  // ------------------------------------------------------------- pilnowanie
  function hookBack() {
    const prev = window.__wakHandleBack;
    if (prev?.__stickerBar) return;
    const wrapped = () => { if (bar) { closeBar(); return true; } return typeof prev === "function" ? prev() : false; };
    for (const key of Object.keys(prev || {})) wrapped[key] = prev[key];
    wrapped.__stickerBar = true;
    window.__wakHandleBack = wrapped;
  }
  /** Pasek należy do jednej rozmowy: po jej zmianie albo po otwarciu panelu emotek znika. */
  function check() {
    if (bar && (root.classList.contains("wak-emoji-open") || root.classList.contains("wak-v62") && !root.classList.contains("wak-mode-chat") || idOf(activeChat()) !== bar.chat)) closeBar();
    button();
  }
  let queued = 0;
  const later = () => { queued ||= setTimeout(() => { queued = 0; check(); }, 150); };
  new MutationObserver(records => {
    if (records.some(r => { const el = r.target.nodeType === 1 ? r.target : r.target.parentElement; return el && !el.closest(`#${BTN}`) && (el.closest("footer") || el.querySelector?.("#main")); })) later();
  }).observe(root, { childList: true, subtree: true });
  new MutationObserver(later).observe(root, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("input", e => { if (e.target.closest?.("#main footer")) button(); }, true);
  window.addEventListener("wak-screen", check);
  window.addEventListener("resize", () => { if (bar) seat(); later(); });
  setInterval(() => { if (document.hidden) return; check(); hookBack(); }, 2000);
  hookBack(); button();
})();
