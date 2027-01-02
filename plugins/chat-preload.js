/* Szybsze pierwsze wejście do czatu. WhatsApp Web wczytuje rozmowę z wyprzedzeniem, gdy najedziesz na nią myszką
 * (WAWebPreloadChatMessagesJob). Na telefonie myszki nie ma, więc wszystko wczytywało się dopiero po dotknięciu: kółko, a potem skok układu.
 * Tu ten sam mechanizm rusza sam: po kolei, w wolnych chwilach, tylko dla kilkunastu rozmów z góry listy i tych, które widać.
 * To odczyt z pamięci telefonu. Nie otwiera czatu, nie oznacza niczego jako przeczytane i niczego nie wysyła. */
(() => {
  "use strict";
  if (window.__wakChatPreload) return;
  const TOP = 14, MOST = 60, GAP = 250; // ile z góry listy, ile najwyżej do następnego wczytania strony, przerwa w ms
  const root = document.documentElement, load = name => { try { return window.require?.(name); } catch (_) { return null; } };
  const queue = [], asked = new WeakSet();
  let count = 0, timer = 0, topDone = false, touchedAt = -1e9;

  const ready = () => load("WAWebCmd")?.Cmd?.isOfflineDeliveryEnd === true;
  const chats = () => { try { return load("WAWebChatCollection")?.ChatCollection?.getModelsArray?.() || []; } catch (_) { return []; } };
  const title = chat => { try { return String(chat.formattedTitle || chat.name || "").trim(); } catch (_) { return ""; } };
  const usable = chat => { const server = chat?.id?.server; return !!server && server !== "newsletter" && server !== "broadcast" && !!chat.msgs; };

  function add(chat, first) {
    if (!usable(chat) || asked.has(chat)) return;
    const at = queue.indexOf(chat);
    if (at >= 0) { if (!first) return; queue.splice(at, 1); }
    if (first) queue.unshift(chat); else queue.push(chat);
  }
  function one(chat) {
    const job = load("WAWebPreloadChatMessagesJob")?.preloadChatMessages;
    if (typeof job !== "function" || asked.has(chat) || count >= MOST) return;
    asked.add(chat);
    count++;
    try { Promise.resolve(job(chat)).catch(() => {}); } catch (_) {}
  }
  function plan(ms = GAP) { if (!timer && queue.length && count < MOST) timer = setTimeout(step, ms); }
  function step() {
    timer = 0;
    if (document.hidden || !ready()) return; // wróci przy następnym sprawdzeniu
    const wait = 600 - (performance.now() - touchedAt); // palec i przewijanie mają pierwszeństwo
    if (wait > 0) { plan(wait); return; }
    const go = () => { const chat = queue.shift(); if (chat) one(chat); plan(); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else go();
  }

  /** Wiersze na ekranie. Nazwa służy tylko do wyboru, co wczytać, i tylko gdy jest jedna taka rozmowa. */
  function rowsOnScreen() {
    if (document.hidden || !ready() || count >= MOST) return;
    const byName = new Map();
    for (const chat of chats()) { const name = title(chat); if (name) byName.set(name, byName.has(name) ? null : chat); }
    for (const el of document.querySelectorAll("#pane-side span[title]")) { const chat = byName.get(el.getAttribute("title").trim()); if (chat) add(chat); }
    plan();
  }
  function begin() {
    if (topDone || document.hidden || !ready()) return;
    const all = chats().filter(chat => usable(chat) && !chat.archive);
    if (!all.length) return;
    topDone = true;
    const saver = root.classList.contains("wak-saver");
    all.sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, saver ? 5 : TOP).forEach(chat => add(chat));
    if (!saver) rowsOnScreen();
    plan();
  }

  // Palec na rozmowie: ta jedna od razu, jeszcze zanim dotknięcie się skończy.
  window.addEventListener("touchstart", e => {
    touchedAt = performance.now();
    const row = e.target?.closest?.('#pane-side [role="listitem"], #pane-side [role="row"]');
    const name = row?.querySelector("span[title]")?.getAttribute("title")?.trim();
    if (!name || !ready()) return;
    const same = chats().filter(chat => title(chat) === name);
    if (same.length === 1 && usable(same[0])) one(same[0]);
  }, { capture: true, passive: true });
  let still = 0;
  window.addEventListener("scroll", e => {
    touchedAt = performance.now();
    if (e.target?.id !== "pane-side" && !e.target?.closest?.("#pane-side") || root.classList.contains("wak-saver")) return;
    clearTimeout(still);
    still = setTimeout(rowsOnScreen, 700);
  }, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { begin(); plan(1500); } });

  // Strona po starcie najpierw odbiera zaległe wiadomości. Dopiero potem wczytujemy cokolwiek.
  let tries = 0;
  const start = setInterval(() => {
    if (document.hidden) return;
    begin();
    if (topDone || ++tries > 120) clearInterval(start);
  }, 2000);

  Object.defineProperty(window, "__wakChatPreload", { value: () => ({ count, waiting: queue.length, started: topDone }) });
})();
