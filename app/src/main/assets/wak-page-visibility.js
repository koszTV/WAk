/* WAk keeps the page running while its window is not on screen; otherwise WebView freezes it
 * after a few minutes and no message arrives. The page must still know that nobody is looking,
 * so that WhatsApp does not show the user as active or mark an open chat as read. */
(() => {
  "use strict";
  if (location.origin !== "https://web.whatsapp.com" || window.top !== window || window.__wakPageHidden) return;
  let away = false;
  const real = name => Object.getOwnPropertyDescriptor(Document.prototype, name)?.get;
  const hidden = real("hidden"), state = real("visibilityState"), focus = Document.prototype.hasFocus;
  if (!hidden || !state || !focus) return;
  Object.defineProperty(document, "hidden", { configurable: true, get: () => away || hidden.call(document) });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => away ? "hidden" : state.call(document) });
  Object.defineProperty(document, "hasFocus", { configurable: true, writable: true, value: () => !away && focus.call(document) });
  const set = value => {
    value = value === true;
    if (value === away) return;
    away = value;
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  };
  Object.defineProperty(window, "__wakPageHidden", { value: set });
  const startAway = false;
  if (startAway) away = true;
})();
