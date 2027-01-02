(() => {
  if (window.__wakMobileViewV68) return;
  window.__wakMobileViewV68 = true;
  // Zablokuj starsze wersje i osobny composer-fix.js (wszystko jest już w jednym pliku v6.8)
  window.__wakMobileViewV67 = true;
  window.__wakMobileViewV66 = true;
  window.__wakMobileViewV65 = true;
  window.__wakMobileViewV64 = true;
  window.__wakMobileViewV63 = true;
  window.__wakMobileViewV62 = true;
  window.__wakComposerFixV1 = true;
  window.__wakComposerFixV2 = true;
  window.__wakComposerFixV3 = true;
  window.__wakComposerFixV4 = true;
  window.__wakComposerFixV5 = true;
  window.__wakComposerFixV6 = true;
  window.__wakComposerFixV7 = true;

  // Wyczyść stare arkusze i elementy z v1–v6.2 oraz osobnych composer-fix
  [
    "wak-mobile-view-style",
    "wak-mobile-view-v2-style",
    "wak-mobile-view-v3-style",
    "wak-mobile-view-v4-style",
    "wak-mobile-view-v5-style",
    "wak-mobile-view-v6-style",
    "wak-mobile-view-v61-style",
    "wak-mobile-view-v62-style",
    "wak-mobile-view-v63-style",
    "wak-composer-fix-v1-style",
    "wak-composer-fix-v2-style",
    "wak-composer-fix-v3-style",
    "wak-composer-fix-v4-style",
    "wak-composer-fix-v5-style",
    "wak-composer-fix-v6-style",
    "wak-composer-fix-v7-style"
  ].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  ["wak-bottom-nav", "wak-fabs-wrap", "wak-calls-fab"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.remove();
  });
  document.documentElement.classList.remove(
    "wak-v2", "wak-v3", "wak-v4", "wak-v5", "wak-v6", "wak-v61",
    "wak-view-login", "wak-view-list", "wak-view-chat",
    "wak-mode-login", "wak-mode-list", "wak-mode-chat", "wak-mode-info",
    "wak-has-ldrawer", "wak-drawer-open", "wak-kbd-open", "wak-tab-chats", "wak-tab-calls",
    "wak-emoji-open", "wak-emoji-inside", "wak-emoji-footer-fixed"
  );
  const _OLD_ATTRS = [
    "data-wak-emoji-panel", "data-wak-emoji-wrap", "data-wak-emoji-shell",
    "data-wak-emoji-body", "data-wak-emoji-bar", "data-wak-emoji-row",
    "data-wak-emoji-flex", "data-wak-attach-menu", "data-wak-attach-grid",
    "data-wak-attach-item", "data-wak-attach-icon", "data-wak-force-send",
    "data-wak-ctx-menu", "data-wak-react-bar", "data-wak-react-row",
    "data-wak-emoji-bottombar", "data-wak-emoji-stage", "data-wak-emoji-gridrow",
    "data-wak-emoji-widefix", "data-wak-emoji-closing",
    "data-wak-attach-pass", "data-wak-attach-inner", "data-wak-attach-portal", "data-wak-attach-closing",
    "data-wak-media-editor", "data-wak-media-portal"
  ];
  document.querySelectorAll(_OLD_ATTRS.map(a => `[${a}]`).join(", ") + ", .wak-minh-unlock, .wak-modal-fit, .wak-modal-backdrop, .wak-menu-fit").forEach(el => {
    _OLD_ATTRS.forEach(a => el.removeAttribute(a));
    el.classList.remove("wak-minh-unlock", "wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit");
  });

 let vp = document.querySelector('meta[name="viewport"]');
 if (!vp) {
 vp = document.createElement("meta");
 vp.name = "viewport";
 document.head.appendChild(vp);
 }
 vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content";

 const style = document.createElement("style");
 style.id = "wak-mobile-view-v62-style";
 style.textContent = `
 html.wak-v62,
 html.wak-v62 body {
 width: 100vw !important;
 max-width: 100vw !important;
 height: 100dvh !important;
 margin: 0 !important;
 padding: 0 !important;
 overflow: hidden !important;
 }

 /* Natywna ciemna paleta Android WhatsApp (tylko gdy WA Glassmorphism jest wyłączony) */
 html.wak-v62:not(.wa-glass-on),
 html.wak-v62:not(.wa-glass-on) body {
 background-color: var(--wak-app-bg, #0b141a) !important;
 --app-background: var(--wak-app-bg, #0b141a) !important;
 --app-background-deeper: var(--wak-app-bg, #0b141a) !important;
 --background-default: var(--wak-app-bg, #0b141a) !important;
 --panel-background: var(--wak-app-bg, #0b141a) !important;
 --panel-background-deeper: var(--wak-app-bg, #0b141a) !important;
 --panel-header-background: var(--wak-bar-bg, #0b141a) !important;
 --conversation-panel-background: var(--wak-chat-bg, #0b141a) !important;
 --compose-panel-background: var(--wak-app-bg, #0b141a) !important;
 --rich-text-panel-background: var(--wak-app-bg, #0b141a) !important;
 --search-container-background: var(--wak-app-bg, #0b141a) !important;
 --search-input-background: var(--wak-surface, #1f2c34) !important;
 --compose-input-background: var(--wak-surface, #1f2c34) !important;
 --WDS-surface-default: var(--wak-app-bg, #0b141a) !important;
 --WDS-surface-emphasized: var(--wak-surface, #16222a) !important;
 --border-list: rgba(255, 255, 255, 0.04) !important;
 --border-stronger: rgba(255, 255, 255, 0.06) !important;
 }

 html.wak-v62 #app,
 html.wak-v62 .wak-unlock {
 min-width: 0 !important;
 max-width: 100vw !important;
 box-sizing: border-box !important;
 }

 html.wak-v62 .wak-outer-row {
 display: flex !important;
 flex-direction: row !important;
 width: 100vw !important;
 max-width: 100vw !important;
 min-width: 0 !important;
 height: 100dvh !important;
 overflow: hidden !important;
 }

 /* Oryginalny desktopowy pasek boczny schowany poza ekranem */
 html.wak-v62 .wak-rail-col {
 position: fixed !important;
 left: -9999px !important;
 top: 0 !important;
 width: 52px !important;
 height: 100vh !important;
 opacity: 0 !important;
 pointer-events: none !important;
 overflow: hidden !important;
 }

 html.wak-v62 .wak-workspace {
 display: flex !important;
 flex-direction: row !important;
 flex: 1 1 100% !important;
 width: 100vw !important;
 min-width: 0 !important;
 max-width: 100vw !important;
 height: 100dvh !important;
 position: relative !important;
 overflow: hidden !important;
 }

 html.wak-v62.wak-mode-list:not(.wak-drawer-open):not(.wak-kbd-open) .wak-workspace {
 height: calc(100dvh - 64px) !important;
 }

 html.wak-v62 .wak-pane-full {
 flex: 1 1 100% !important;
 flex-basis: 100% !important;
 width: 100% !important;
 max-width: 100% !important;
 min-width: 0 !important;
 height: 100% !important;
 left: 0 !important;
 right: 0 !important;
 box-sizing: border-box !important;
 }

 /* Okno trwającej rozmowy WhatsAppa (call-buttons.js) nie znika razem z ukrytą kolumną */
 html.wak-v62 .wak-pane-hide:not(:where([data-wak-call-root], :has([data-wak-call-root]))),
 html.wak-v62 .wak-banner-hide {
 display: none !important;
 }

 /* Ekran kafelków połączeń */
 html.wak-v62 .wak-calls-actions-pane {
 overflow-y: auto !important;
 overflow-x: hidden !important;
 padding: 16px 12px 84px 12px !important;
 box-sizing: border-box !important;
 }
 html.wak-v62 .wak-calls-actions-pane .wak-calls-enc-fix {
 position: static !important;
 inset: auto !important;
 margin-top: 28px !important;
 padding: 0 12px 12px 12px !important;
 text-align: center !important;
 }

 /* === LISTA CZATÓW === */
 html.wak-v62 .wak-hide-top-newchat {
 position: absolute !important;
 opacity: 0 !important;
 pointer-events: none !important;
 width: 1px !important;
 height: 1px !important;
 overflow: hidden !important;
 }

 html.wak-v62.wak-mode-list:not(.wa-glass-on) #pane-side [aria-selected="true"],
 html.wak-v62.wak-mode-list:not(.wa-glass-on) #pane-side [aria-selected="true"] > div {
 background-color: transparent !important;
 }

 html.wak-v62 #side > header {
 padding-left: 16px !important;
 padding-right: 10px !important;
 border-bottom: none !important;
 }

 /* === EKRAN CZATU === */
 html.wak-v62.wak-mode-chat #main {
 width: 100vw !important;
 max-width: 100vw !important;
 min-width: 0 !important;
 flex: 1 1 100% !important;
 }

 html.wak-v62.wak-mode-chat #main header {
 max-width: 100vw !important;
 min-width: 0 !important;
 padding-left: 4px !important;
 padding-right: 4px !important;
 gap: 4px !important;
 box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat #main header .wak-hide-chat-search {
 display: none !important;
 }

 html.wak-v62.wak-mode-chat #main header button,
 html.wak-v62.wak-mode-chat #main header [role="button"] {
 min-width: 0 !important;
 }

 /* Zwarte ikony po prawej oddają miejsce nazwie rozmówcy */
 html.wak-v62.wak-mode-chat #main header .wak-hdr-tight {
 margin: 0 !important;
 padding: 0 !important;
 gap: 0 !important;
 min-width: 0 !important;
 width: auto !important;
 flex: 0 0 auto !important;
 }
 html.wak-v62.wak-mode-chat #main header .wak-hdr-btn,
 html.wak-v62.wak-mode-chat #main header #wak-notes-btn {
 width: 36px !important;
 min-width: 36px !important;
 height: 44px !important;
 margin: 0 !important;
 padding: 10px 6px !important;
 flex: 0 0 36px !important;
 }
 html.wak-v62.wak-mode-chat #main header .wak-hdr-text {
 padding-left: 0 !important;
 padding-right: 0 !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 }
 html.wak-v62.wak-mode-chat #main header .wak-hdr-pic {
 padding-right: 8px !important;
 margin-right: 0 !important;
 width: auto !important;
 flex: 0 0 auto !important;
 }
 html.wak-v62.wak-mode-chat #main header .wak-hdr-name {
 flex: 1 1 auto !important;
 min-width: 0 !important;
 max-width: none !important;
 }

 [data-wak-hub-shortcut="1"] {
 transition: opacity 0.14s ease;
 }
 ::view-transition-group(root),
 ::view-transition-old(root),
 ::view-transition-new(root) {
 animation-duration: 0.09s;
 }
 html.wak-overlay-open [data-wak-hub-shortcut="1"],
 html.wak-prof-detail [data-wak-hub-shortcut="1"] {
 opacity: 0 !important;
 pointer-events: none !important;
 }

 #wak-back-btn {
 display: inline-flex !important;
 align-items: center !important;
 justify-content: center !important;
 width: 34px !important;
 height: 36px !important;
 margin: 0 2px 0 0 !important;
 padding: 0 !important;
 border-radius: 50% !important;
 border: none !important;
 background: transparent !important;
 color: var(--wak-icon, #e9edef) !important;
 cursor: pointer !important;
 flex-shrink: 0 !important;
 z-index: 10 !important;
 touch-action: manipulation !important;
 }
 #wak-back-btn:active {
 background: rgba(255, 255, 255, 0.12) !important;
 }

 /* Zbicie desktopowych marginesów (~65px) w wierszach rozmowy — dymki przy samej krawędzi */
 html.wak-v62.wak-mode-chat #main [role="row"] {
 padding-left: 0 !important;
 padding-right: 0 !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat #main .wak-row-tight {
 padding-left: 8px !important;
 padding-right: 8px !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat #main .wak-row-zero {
 padding-left: 0 !important;
 padding-right: 0 !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 box-sizing: border-box !important;
 }

 /* Domyślnie zwęża standardowe klasy WhatsApp Web, zanim JS dopnie resztę */
 html.wak-v62.wak-mode-chat #main .message-in,
 html.wak-v62.wak-mode-chat #main .message-out {
 padding-left: 8px !important;
 padding-right: 8px !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 box-sizing: border-box !important;
 }

 /* Zmniejszone zdjęcia / PNG w rozmowie (bez psucia proporcji i pełnego podglądu) */
 html.wak-v62.wak-mode-chat #main [role="row"] .wak-media-el {
 max-width: min(225px, 60vw) !important;
 max-height: 300px !important;
 object-fit: contain !important;
 }

 html.wak-v62.wak-mode-chat #main footer {
 max-width: 100vw !important;
 min-width: 0 !important;
 padding: 6px 8px 8px 8px !important;
 box-sizing: border-box !important;
 border-top: none !important;
 }

 html.wak-v62.wak-mode-chat:not(.wa-glass-on) #main footer,
 html.wak-v62.wak-mode-chat:not(.wa-glass-on) #main footer > div {
 background-color: transparent !important;
 background-image: none !important;
 }

 html.wak-v62.wak-mode-chat .wak-compose-pill {
 border-radius: 26px !important;
 padding-left: 6px !important;
 padding-right: 6px !important;
 }

 html.wak-v62.wak-mode-chat:not(.wa-glass-on) .wak-compose-pill {
 background-color: var(--wak-surface, #1f2c34) !important;
 border: 1px solid rgba(255, 255, 255, 0.05) !important;
 }

 html.wak-v62.wak-mode-chat .wak-send-fab {
 width: 44px !important;
 height: 44px !important;
 min-width: 44px !important;
 min-height: 44px !important;
 border-radius: 50% !important;
 background-color: var(--wak-accent, #21c063) !important;
 color: var(--wak-on-accent, #0b141a) !important;
 display: inline-flex !important;
 align-items: center !important;
 justify-content: center !important;
 margin-left: 6px !important;
 box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
 flex-shrink: 0 !important;
 }
 html.wak-v62.wak-mode-chat .wak-send-fab svg,
 html.wak-v62.wak-mode-chat .wak-send-fab svg path {
 color: var(--wak-on-accent, #0b141a) !important;
 fill: var(--wak-on-accent, #0b141a) !important;
 }

 /* === PANEL EMOJI / GIF / NAKLEJEK DOPASOWANY DO TELEFONU === */
 html.wak-v62 .wak-emoji-panel {
 width: 100vw !important;
 max-width: 100vw !important;
 min-width: 0 !important;
 left: 0 !important;
 right: 0 !important;
 margin-left: 0 !important;
 margin-right: 0 !important;
 box-sizing: border-box !important;
 overflow-x: hidden !important;
 }

 html.wak-v62 .wak-emoji-panel * {
 max-width: 100vw !important;
 box-sizing: border-box !important;
 }

 html.wak-v62 .wak-emoji-panel [role="tablist"] {
 max-width: 100% !important;
 overflow-x: auto !important;
 justify-content: space-around !important;
 }

 html.wak-list-hold [data-wak-hold],
 html.wak-list-hold [data-wak-hold] > header,
 html.wak-list-hold [data-wak-hold] > header :is(button, [role="button"], span, svg) {
 opacity: 1 !important;
 visibility: visible !important;
 filter: none !important;
 }

 /* === DOLNY PASEK NAWIGACJI === */
 #wak-bottom-nav {
 position: fixed;
 left: 0;
 right: 0;
 bottom: 0;
 height: 64px;
 z-index: 9000;
 display: none;
 align-items: center;
 justify-content: space-around;
 padding: 4px 4px env(safe-area-inset-bottom, 0px) 4px;
 box-sizing: border-box;
 background: var(--wak-bar-bg, #0b141a);
 border-top: 1px solid rgba(255, 255, 255, 0.07);
 font-family: system-ui, -apple-system, Roboto, sans-serif;
 user-select: none;
 -webkit-user-select: none;
 }

 html.wa-glass-on #wak-bottom-nav {
 background: rgba(11, 16, 28, 0.82);
 backdrop-filter: blur(18px) saturate(140%);
 -webkit-backdrop-filter: blur(18px) saturate(140%);
 border-top: 1px solid rgba(255, 255, 255, 0.11);
 }

 html.wak-v62.wak-mode-list:not(.wak-drawer-open):not(.wak-kbd-open) #wak-bottom-nav {
 display: flex;
 }

 #wak-bottom-nav .wbn-tab {
 flex: 1 1 0;
 min-width: 0;
 height: 100%;
 display: flex;
 flex-direction: column;
 align-items: center;
 justify-content: center;
 gap: 3px;
 background: transparent;
 border: none;
 padding: 0;
 color: var(--wak-icon, #aebac1);
 cursor: pointer;
 touch-action: manipulation;
 -webkit-tap-highlight-color: transparent;
 appearance: none;
 position: relative;
 }

 #wak-bottom-nav .wbn-tab:focus-visible {
 outline: 2px solid var(--wak-accent, #25d366);
 outline-offset: -2px;
 }

 #wak-bottom-nav .wbn-pill {
 width: 48px;
 height: 28px;
 border-radius: 14px;
 display: flex;
 align-items: center;
 justify-content: center;
 position: relative;
 /* The selected pill changes atomically; the old one must not fade out over the new one. */
 transition: none;
 }

 #wak-bottom-nav .wbn-tab.is-active .wbn-pill {
 background: var(--wak-accent-soft, #103529);
 color: var(--wak-on-accent-soft, #d9fdd3);
 }

 html.wa-glass-on #wak-bottom-nav .wbn-tab.is-active .wbn-pill {
 background: rgba(56, 189, 248, 0.22);
 color: #7dd3fc;
 }

 #wak-bottom-nav .wbn-tab.is-active {
 color: #f1f5f9;
 }

 #wak-bottom-nav .wbn-label {
 font-size: 10.5px;
 font-weight: 500;
 line-height: 1.1;
 white-space: nowrap;
 overflow: hidden;
 text-overflow: ellipsis;
 max-width: 100%;
 }

 #wak-bottom-nav .wbn-tab.is-active .wbn-label {
 font-weight: 700;
 }

 #wak-bottom-nav .wbn-avatar {
 width: 22px;
 height: 22px;
 border-radius: 50%;
 object-fit: cover;
 display: block;
 border: 1.5px solid transparent;
 }

 #wak-bottom-nav .wbn-tab.is-active .wbn-avatar {
 border-color: var(--wak-accent, #25d366);
 }

 #wak-bottom-nav .wbn-badge {
 position: absolute;
 top: 0;
 right: 4px;
 min-width: 16px;
 height: 16px;
 padding: 0 4px;
 border-radius: 999px;
 background: var(--wak-accent, #21c063);
 color: var(--wak-on-accent, #0b141a);
 font-size: 10px;
 font-weight: 800;
 display: none;
 align-items: center;
 justify-content: center;
 box-sizing: border-box;
 }

 #wak-bottom-nav .wbn-badge.has-count {
 display: flex;
 }

 /* === PŁYWAJĄCE PRZYCISKI NA LIŚCIE CZATÓW === */
 #wak-fabs-wrap {
 position: fixed;
 right: 16px;
 bottom: 80px;
 z-index: 8900;
 display: none;
 flex-direction: column;
 align-items: center;
 gap: 14px;
 pointer-events: none;
 }

 html.wak-v62.wak-mode-list.wak-tab-chats:not(.wak-drawer-open):not(.wak-kbd-open) #wak-fabs-wrap {
 display: flex;
 }

 #wak-fabs-wrap button,
 #wak-calls-fab {
 pointer-events: auto;
 border: none;
 cursor: pointer;
 display: flex;
 align-items: center;
 justify-content: center;
 touch-action: manipulation;
 transition: transform 0.14s ease;
 }
 #wak-fabs-wrap button:active,
 #wak-calls-fab:active {
 transform: scale(0.92);
 }

 #wak-meta-fab {
 width: 42px;
 height: 42px;
 border-radius: 13px;
 background: var(--wak-surface, #1f2c34);
 box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
 display: none;
 }

 #wak-newchat-fab {
 width: 56px;
 height: 56px;
 border-radius: 16px;
 background: var(--wak-accent, #21c063);
 color: var(--wak-on-accent, #0b141a);
 box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
 }

 html.wa-glass-on #wak-newchat-fab,
 html.wa-glass-on #wak-calls-fab {
 background: linear-gradient(135deg, #3b82f6, #0ea5e9);
 color: #ffffff;
 }

 #wak-calls-fab {
 position: fixed;
 right: 16px;
 bottom: 80px;
 z-index: 8900;
 width: 56px;
 height: 56px;
 border-radius: 16px;
 background: var(--wak-accent, #21c063);
 color: var(--wak-on-accent, #0b141a);
 box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
 display: none;
 }

 html.wak-v62.wak-mode-list.wak-tab-calls.wak-calls-split:not(.wak-drawer-open):not(.wak-kbd-open) #wak-calls-fab {
 display: flex;
 }

 /* Ekran logowania */
 html.wak-v62.wak-mode-login,
 html.wak-v62.wak-mode-login body,
 html.wak-v62.wak-mode-login #app {
 overflow-y: auto !important;
 overflow-x: hidden !important;
 }

 /* === MODALE I MENU === */
 html.wak-v62 [data-animate-modal-backdrop="true"],
 html.wak-v62 .wak-modal-backdrop {
 position: fixed !important;
 inset: 0 !important;
 width: 100vw !important;
 max-width: 100vw !important;
 min-width: 0 !important;
 height: 100dvh !important;
 padding: 12px !important;
 box-sizing: border-box !important;
 display: flex !important;
 align-items: center !important;
 justify-content: center !important;
 overflow-x: hidden !important;
 overflow-y: auto !important;
 }

 html.wak-v62 [data-animate-modal-popup="true"],
 html.wak-v62 .wak-modal-fit {
 width: calc(100vw - 24px) !important;
 max-width: calc(100vw - 24px) !important;
 min-width: 0 !important;
 max-height: calc(100dvh - 32px) !important;
 margin: 0 auto !important;
 left: auto !important;
 right: auto !important;
 box-sizing: border-box !important;
 overflow-x: hidden !important;
 overflow-y: auto !important;
 }

 html.wak-v62 [data-animate-modal-popup="true"] *,
 html.wak-v62 .wak-modal-fit * {
 max-width: 100% !important;
 box-sizing: border-box !important;
 }

 /* Kółka i pola wyboru mają u WhatsAppa tylko najmniejszą szerokość; wyzerowana robiła z nich cienkie kreski. */
 html.wak-v62 [data-animate-modal-popup="true"] div:not(:where(:has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div, :has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div > div:empty, :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"]) div)),
 html.wak-v62 .wak-modal-fit div:not(:where(:has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div, :has(> :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"])) > div > div:empty, :is(input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"], [role="switch"]) div)) {
 min-width: 0 !important;
 }

 html.wak-v62 [data-animate-modal-body="true"] {
 width: 100% !important;
 max-width: 100% !important;
 min-width: 0 !important;
 padding-left: 14px !important;
 padding-right: 14px !important;
 box-sizing: border-box !important;
 }

 html.wak-v62 .wak-modal-btns {
 display: flex !important;
 flex-wrap: wrap !important;
 justify-content: flex-end !important;
 gap: 8px !important;
 width: 100% !important;
 }

 html.wak-v62 [role="menu"],
 html.wak-v62 .wak-menu-fit {
 max-width: calc(100vw - 16px) !important;
 max-height: calc(100dvh - 20px) !important;
 overflow-y: auto !important;
 overflow-x: hidden !important;
 box-sizing: border-box !important;
 border-radius: 14px !important;
 box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55) !important;
 }

 /* Blokada systemowego zaznaczania przy długim przytrzymaniu */
 html.wak-v62 #pane-side [role="listitem"],
 html.wak-v62 #pane-side [role="row"],
 html.wak-v62 #main [role="row"],
 html.wak-v62 #main [role="row"] .selectable-text,
 html.wak-v62 #main [role="row"] [data-testid="selectable-text"] {
 -webkit-user-select: none !important;
 user-select: none !important;
 -webkit-touch-callout: none !important;
 }


 /* === ZUNIFIKOWANE POPRAWKI v6.3: KLAWIATURA + WYŚLIJ + EMOTKI + SPINACZ + MENU WIADOMOŚCI === */
 html.wak-v62,
 html.wak-v62 body {
   height: var(--wak-vh, 100%) !important;
   max-height: var(--wak-vh, 100%) !important;
   min-height: 0 !important;
   overflow: hidden !important;
 }

 html.wak-v62 #app,
 html.wak-v62 #app > div,
 html.wak-v62 .wak-unlock,
 html.wak-v62 .wak-minh-unlock,
 html.wak-v62 .wak-outer-row,
 html.wak-v62 .wak-workspace,
 html.wak-v62 .wak-pane-full {
   min-height: 0 !important;
 }

 html.wak-v62 #app,
 html.wak-v62 .wak-outer-row,
 html.wak-v62 .wak-workspace {
   height: var(--wak-vh, 100%) !important;
   max-height: var(--wak-vh, 100%) !important;
 }

 html.wak-v62.wak-mode-list:not(.wak-drawer-open):not(.wak-kbd-open) .wak-workspace {
   height: calc(var(--wak-vh, 100%) - 64px) !important;
   max-height: calc(var(--wak-vh, 100%) - 64px) !important;
 }

 html.wak-v62.wak-mode-chat #main {
   height: var(--wak-vh, 100%) !important;
   max-height: var(--wak-vh, 100%) !important;
   min-height: 0 !important;
   display: flex !important;
   flex-direction: column !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat #main > div {
   min-height: 0 !important;
 }

 html.wak-v62.wak-mode-chat #main > header,
 html.wak-v62.wak-mode-chat #main > footer {
   flex-shrink: 0 !important;
 }

 html.wak-v62.wak-mode-chat #main footer button,
 html.wak-v62.wak-mode-chat #main footer [role="button"] {
   outline: none !important;
   -webkit-tap-highlight-color: transparent !important;
 }

 /* Zielony przycisk Wyślij (dla podkreślonych słów w klawiaturze Samsunga) */
 html.wak-v62.wak-mode-chat #main footer [data-wak-force-send="1"] {
   position: relative !important;
   overflow: visible !important;
 }

 html.wak-v62.wak-mode-chat #main footer [data-wak-force-send="1"] > * {
   opacity: 0 !important;
   pointer-events: none !important;
 }

 html.wak-v62.wak-mode-chat #main footer [data-wak-force-send="1"]::after {
   content: "" !important;
   position: absolute !important;
   left: 50% !important;
   top: 50% !important;
   width: 22px !important;
   height: 22px !important;
   margin: 0 !important;
   padding: 0 !important;
   transform: translate(-45%, -50%) !important;
   display: block !important;
   background-color: transparent !important;
   background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%230b141a'%3E%3Cpath d='M3.4 20.4l17.45-7.48a1 1 0 0 0 0-1.84L3.4 3.6a.993.993 0 0 0-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z'/%3E%3C/svg%3E") !important;
   background-repeat: no-repeat !important;
   background-position: center !important;
   background-size: 22px 22px !important;
   pointer-events: none !important;
   z-index: 5 !important;
 }

 /* Panel emotek / GIF / naklejek na samym dole — 9 równych kolumn, stały dolny pasek także w Naklejkach, zero błysku przy zamykaniu */
 html.wak-v62.wak-mode-chat [data-wak-emoji-panel="1"] {
   position: fixed !important;
   left: 0 !important;
   right: 0 !important;
   bottom: 0 !important;
   top: auto !important;
   width: 100vw !important;
   max-width: 100vw !important;
   min-width: 0 !important;
   height: var(--wak-emoji-h, 320px) !important;
   max-height: var(--wak-emoji-h, 320px) !important;
   min-height: 0 !important;
   margin: 0 !important;
   opacity: 1 !important;
   transform: none !important;
   transform-origin: bottom center !important;
   animation: none !important;
   transition: none !important;
   border-radius: 16px 16px 0 0 !important;
   z-index: 8800 !important;
   box-sizing: border-box !important;
   overflow: hidden !important;
   box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.45) !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-closing="1"] {
   position: fixed !important;
   left: 0 !important;
   right: 0 !important;
   bottom: 0 !important;
   top: auto !important;
   opacity: 0 !important;
   visibility: hidden !important;
   pointer-events: none !important;
   transition: none !important;
   animation: none !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-panel="1"] * {
   max-width: 100% !important;
   box-sizing: border-box !important;
   transition-duration: 0s !important;
   animation-duration: 0s !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-wrap="1"] {
   display: flex !important;
   flex-direction: column !important;
   width: 100% !important;
   max-width: 100% !important;
   height: 100% !important;
   max-height: 100% !important;
   min-height: 0 !important;
   position: relative !important;
   top: auto !important;
   left: auto !important;
   transform: none !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-shell="1"] {
   display: flex !important;
   flex-direction: column !important;
   width: 100% !important;
   max-width: 100% !important;
   height: 100% !important;
   max-height: 100% !important;
   min-height: 0 !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-stage="1"] {
   display: flex !important;
   flex-direction: column !important;
   flex: 1 1 0% !important;
   height: 0 !important;
   min-height: 0 !important;
   max-height: 100% !important;
   width: 100% !important;
   max-width: 100% !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-bottombar="1"] {
   flex: 0 0 auto !important;
   flex-shrink: 0 !important;
   order: 99 !important;
   width: 100% !important;
   position: relative !important;
   z-index: 4 !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-bar="1"] {
   flex: 0 0 auto !important;
   flex-shrink: 0 !important;
   width: 100% !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-body="1"] {
   flex: 1 1 0% !important;
   height: 0 !important;
   min-height: 0 !important;
   max-height: 100% !important;
   width: 100% !important;
   max-width: 100% !important;
   overflow-y: auto !important;
   overflow-x: hidden !important;
   -webkit-overflow-scrolling: touch !important;
 }

 /* Zbicie desktopowej szerokości (~420–450px) wewnętrznych kontenerów siatki emotek */
 html.wak-v62.wak-mode-chat [data-wak-emoji-widefix="1"] {
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   box-sizing: border-box !important;
   overflow-x: hidden !important;
 }

 /* Wiersze emotek: równa siatka (domyślnie 9 kolumn na 100% szerokości — zero 1px uciętej emotki po prawej!) */
 html.wak-v62.wak-mode-chat [data-wak-emoji-gridrow="1"] {
   display: grid !important;
   grid-template-columns: repeat(var(--wak-ecols, 9), minmax(0, 1fr)) !important;
   align-items: center !important;
   justify-items: center !important;
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   padding-left: 6px !important;
   padding-right: 6px !important;
   margin-left: 0 !important;
   margin-right: 0 !important;
   column-gap: 0 !important;
   box-sizing: border-box !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-emoji-gridrow="1"] > * {
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   margin: 0 !important;
   padding-left: 0 !important;
   padding-right: 0 !important;
   display: flex !important;
   align-items: center !important;
   justify-content: center !important;
   box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-inside [data-wak-emoji-panel="1"] {
   position: relative !important;
   left: auto !important;
   right: auto !important;
   bottom: auto !important;
   top: auto !important;
   width: 100% !important;
   max-width: 100% !important;
   height: var(--wak-emoji-h, 320px) !important;
   max-height: var(--wak-emoji-h, 320px) !important;
   z-index: 2 !important;
   box-shadow: none !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-inside [data-wak-emoji-flex="1"] {
   display: flex !important;
   flex-direction: column !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-inside #main footer {
   padding-bottom: 0 !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-inside [data-wak-emoji-row="compose"] {
   order: 1 !important;
   position: relative !important;
   z-index: 3 !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-inside [data-wak-emoji-row="panel"] {
   order: 2 !important;
   width: 100% !important;
   max-width: 100% !important;
   height: var(--wak-emoji-h, 320px) !important;
   max-height: var(--wak-emoji-h, 320px) !important;
   overflow: hidden !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) .wak-workspace,
 html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main {
   height: calc(var(--wak-vh, 100%) - var(--wak-emoji-h, 320px)) !important;
   max-height: calc(var(--wak-vh, 100%) - var(--wak-emoji-h, 320px)) !important;
   align-self: flex-start !important;
   box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat.wak-emoji-open:not(.wak-emoji-inside) #main footer {
   position: relative !important;
   z-index: 8850 !important;
   padding-bottom: 6px !important;
 }

 /* Menu spinacza: prawdziwa siatka 3 kolumny na całą szerokość karty (bez pustej prawej połowy) */
 html.wak-v62.wak-mode-chat [data-wak-attach-menu="1"] {
   position: fixed !important;
   left: 10px !important;
   right: 10px !important;
   bottom: var(--wak-attach-bottom, 70px) !important;
   top: auto !important;
   width: calc(100vw - 20px) !important;
   max-width: calc(100vw - 20px) !important;
   min-width: 0 !important;
   height: auto !important;
   max-height: 52dvh !important;
   margin: 0 !important;
   padding: 0 !important;
   transform: none !important;
   transform-origin: bottom center !important;
   animation: none !important;
   transition: none !important;
   border-radius: 22px !important;
   overflow-y: auto !important;
   overflow-x: hidden !important;
   z-index: 8860 !important;
   box-sizing: border-box !important;
   box-shadow: 0 -8px 28px rgba(0, 0, 0, 0.48) !important;
 }

 html.wak-v62.wak-mode-chat:not(.wa-glass-on) [data-wak-attach-menu="1"] {
   background-color: var(--wak-surface, #1f2c34) !important;
   border: 1px solid rgba(255, 255, 255, 0.08) !important;
 }

 html.wak-v62.wak-mode-chat.wa-glass-on [data-wak-attach-menu="1"] {
   background-color: rgba(15, 23, 42, 0.92) !important;
   backdrop-filter: blur(18px) saturate(140%) !important;
   -webkit-backdrop-filter: blur(18px) saturate(140%) !important;
   border: 1px solid rgba(255, 255, 255, 0.12) !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-portal="1"] {
   transform: none !important;
   left: 0 !important;
   top: 0 !important;
   right: auto !important;
   bottom: auto !important;
   margin: 0 !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-closing="1"] {
   opacity: 0 !important;
   visibility: hidden !important;
   pointer-events: none !important;
   transition: none !important;
   animation: none !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-pass="1"] {
   display: block !important;
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   height: auto !important;
   padding: 0 !important;
   margin: 0 !important;
   background: transparent !important;
   box-shadow: none !important;
   border: none !important;
   position: static !important;
   transform: none !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-menu="1"] hr,
 html.wak-v62.wak-mode-chat [data-wak-attach-menu="1"] [role="separator"] {
   display: none !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-grid="1"] {
   display: grid !important;
   grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
   gap: 8px 6px !important;
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   padding: 14px 10px !important;
   margin: 0 !important;
   list-style: none !important;
   background: transparent !important;
   box-shadow: none !important;
   border: none !important;
   box-sizing: border-box !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"] {
   display: flex !important;
   flex-direction: column !important;
   align-items: center !important;
   justify-content: flex-start !important;
   width: 100% !important;
   max-width: 100% !important;
   min-width: 0 !important;
   height: auto !important;
   min-height: 82px !important;
   padding: 8px 4px !important;
   margin: 0 !important;
   border-radius: 14px !important;
   text-align: center !important;
   box-sizing: border-box !important;
   background: transparent !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"]:active {
   background: rgba(255, 255, 255, 0.08) !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-inner="1"],
 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"] > div,
 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"] > button,
 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"] > [role="button"] {
   display: flex !important;
   flex-direction: column !important;
   align-items: center !important;
   justify-content: flex-start !important;
   gap: 6px !important;
   width: 100% !important;
   max-width: 100% !important;
   height: auto !important;
   padding: 0 !important;
   margin: 0 !important;
   background: transparent !important;
   text-align: center !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-icon="1"] {
   width: 48px !important;
   height: 48px !important;
   min-width: 48px !important;
   min-height: 48px !important;
   border-radius: 50% !important;
   display: flex !important;
   align-items: center !important;
   justify-content: center !important;
   background: rgba(255, 255, 255, 0.08) !important;
   margin: 0 auto !important;
   padding: 0 !important;
   flex-shrink: 0 !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-attach-item="1"] span {
   display: block !important;
   font-size: 11.5px !important;
   line-height: 1.25 !important;
   text-align: center !important;
   white-space: normal !important;
   word-break: break-word !important;
   margin: 0 !important;
 }

 /* === TWARDA GWARANCJA 1 KOLUMNY (NIGDY #side OBOK #main) === */
 html.wak-v62.wak-mode-chat #side:not(:where(:has([data-wak-call-root]))) {
   display: none !important;
 }
 html.wak-v62.wak-mode-list #main:not(:where(:has([data-wak-call-root]))) {
   display: none !important;
 }

 /* === EKRAN PODGLĄDU I WYSYŁANIA ZDJĘĆ / FILMÓW / PLIKÓW (PEŁNY EKRAN 100vw) === */
 html.wak-v62 [data-wak-media-portal="1"] {
   transform: none !important;
   left: 0 !important;
   top: 0 !important;
   right: auto !important;
   bottom: auto !important;
   width: 100vw !important;
   max-width: 100vw !important;
   min-width: 0 !important;
   margin: 0 !important;
 }

 html.wak-v62 [data-wak-media-editor="1"] {
   position: fixed !important;
   inset: 0 !important;
   left: 0 !important;
   top: 0 !important;
   right: 0 !important;
   bottom: 0 !important;
   width: 100vw !important;
   max-width: 100vw !important;
   min-width: 0 !important;
   height: var(--wak-vh, 100dvh) !important;
   max-height: var(--wak-vh, 100dvh) !important;
   min-height: 0 !important;
   margin: 0 !important;
   transform: none !important;
   z-index: 9500 !important;
   box-sizing: border-box !important;
   overflow: hidden !important;
 }

 html.wak-v62 [data-wak-media-editor="1"] * {
   max-width: 100% !important;
   min-width: 0 !important;
   box-sizing: border-box !important;
 }

 html.wak-v62 [data-wak-media-editor="1"] video,
 html.wak-v62 [data-wak-media-editor="1"] img,
 html.wak-v62 [data-wak-media-editor="1"] canvas {
   max-width: 100% !important;
   max-height: 100% !important;
   object-fit: contain !important;
 }

 html.wak-v62.wak-media-editor-open #wak-bottom-nav,
 html.wak-v62.wak-media-editor-open #wak-fabs-wrap,
 html.wak-v62.wak-media-editor-open #wak-calls-fab {
   display: none !important;
 }

  /* Menu kontekstowe wiadomości + pasek reakcji (jedna linia, brak rozciągania przez modal-fit!) */
 html.wak-v62.wak-mode-chat [data-wak-ctx-menu="1"] {
   transition: none !important;
   animation: none !important;
   border-radius: 14px !important;
   box-sizing: border-box !important;
   overflow-y: auto !important;
   overflow-x: hidden !important;
   -webkit-overflow-scrolling: touch !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-react-bar="1"] {
   transition: none !important;
   animation: none !important;
   width: max-content !important;
   max-width: calc(100vw - 16px) !important;
   height: auto !important;
   border-radius: 999px !important;
   box-sizing: border-box !important;
   overflow-x: auto !important;
   overflow-y: hidden !important;
   white-space: nowrap !important;
 }

 html.wak-v62.wak-mode-chat [data-wak-react-bar="1"] [data-wak-react-row="1"] {
   display: flex !important;
   flex-direction: row !important;
   flex-wrap: nowrap !important;
   align-items: center !important;
   justify-content: center !important;
   white-space: nowrap !important;
   width: max-content !important;
   max-width: none !important;
 }

 html.wak-v62 input,
 html.wak-v62 textarea,
 html.wak-v62 [contenteditable="true"] {
 -webkit-user-select: text !important;
 user-select: text !important;
 -webkit-touch-callout: default !important;
 }
 `;
 document.head.appendChild(style);
 document.documentElement.classList.add("wak-v62");

  const ICONS = {
    back: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>`,
    chats: `<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 10H7v-2h10v2zm0-4H7V6h10v2z"/></svg>`,
    status: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 3a9 9 0 0 1 7.8 4.5"/><path d="M20.8 11.5a9 9 0 0 1-5.8 8.9"/><path d="M11 20.9a9 9 0 0 1-7.8-6.4"/><path d="M3.5 10.5A9 9 0 0 1 9 3.5"/><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/></svg>`,
    channels: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>`,
    communities: `<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/></svg>`,
    calls: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
    newCall: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M20 15.5c-1.25 0-2.45-.2-3.57-.57-.35-.11-.74-.03-1.02.24l-2.2 2.2c-2.83-1.44-5.15-3.75-6.59-6.59l2.2-2.21c.28-.26.36-.65.25-1C8.7 6.45 8.5 5.25 8.5 4c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-1-1zM19 6h-2V4h-2v2h-2v2h2v2h2V8h2V6z"/></svg>`,
    history: `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>`,
    profile: `<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z"/></svg>`,
    newChat: `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14l4-4h12c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-3 8h-3v3h-2v-3H8V9h3V6h2v3h3v2z"/></svg>`,
    metaAi: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><defs><linearGradient id="wakMetaG62" x1="0" y1="0" x2="24" y2="24"><stop offset="0%" stop-color="#38bdf8"/><stop offset="50%" stop-color="#8b5cf6"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs><circle cx="12" cy="12" r="8" stroke="url(#wakMetaG62)" stroke-width="3.2"/></svg>`
  };

 let mode = "login";
 let activeTab = "chats";
 let tabIntentUntil = 0;
 let fastSyncUntil = 0;
 let callsSubView = "list";
 let hasCallsSplit = false;
 let hadMain = false;
 let lastChatName = "";
 let userClickChatUntil = 0;
 let exitCooldownUntil = 0;
 let suppressNextClickUntil = 0;
 let emojiOpenedUntil = 0;
 let emojiSearchUserTappedUntil = 0;
 let maxViewportH = window.innerHeight;
 let lastViewportH = 0;
 let activeEmojiEl = null;
 let emojiLockedAt = 0;
 let activeAttachEl = null;
 let activeMediaEditorEl = null;
 let activeCtxMenuEl = null;
 let activeReactBarEl = null;
 let ctxMenuWatcher = 0;
 let hasEmojiMarks = false;
 let hasAttachMarks = false;
 let lastEmojiScrollSig = "";
 let bypassEmojiClick = false;
 let pendingEmojiTimer = 0;
 let pendingEmojiPoll = 0;
 let emojiOpeningGuardUntil = 0;
 let lastForceSendAt = 0;
 let longPressSuppressPointer = false;
 let longPressReleaseTimer = 0;
 let longPressSafetyTimer = 0;
 const resetScrolledMenus = new WeakSet();

 let curRailEl = null;
 let curRailCol = null;
 let curWorkspace = null;
 let curRightCol = null;
 let curWinner = null;
 let lastHoveredBubble = null;
 let railMap = {};

 const managedFull = new Set();
 const managedHide = new Set();

 // === DOLNY PASEK NAWIGACJI ===
 const bottomNav = document.createElement("nav");
 bottomNav.id = "wak-bottom-nav";
 const TAB_DEFS = [
 { id: "chats", label: "Czaty", icon: ICONS.chats },
 { id: "status", label: "Status", icon: ICONS.status },
 { id: "channels", label: "Kanały", icon: ICONS.channels },
 { id: "communities", label: "Społ.", icon: ICONS.communities },
 { id: "calls", label: "Poł.", icon: ICONS.calls },
 { id: "profile", label: "Ty", icon: ICONS.profile }
 ];

 TAB_DEFS.forEach(t => {
 const btn = document.createElement("button");
 btn.type = "button";
 btn.className = "wbn-tab" + (t.id === "chats" ? " is-active" : "");
 btn.dataset.tab = t.id;
 if (t.id === "chats") btn.setAttribute("aria-current", "page");
 btn.innerHTML = `
      <span class="wbn-pill">${t.icon}<span class="wbn-badge"></span></span>
      <span class="wbn-label">${t.label}</span>
    `;
 btn.addEventListener("click", e => {
 e.preventDefault();
 e.stopPropagation();
 switchBottomTab(t.id);
 });
 bottomNav.appendChild(btn);
 });

 // === PŁYWAJĄCE PRZYCISKI NA CZATACH ===
 const fabsWrap = document.createElement("div");
 fabsWrap.id = "wak-fabs-wrap";

 const metaFab = document.createElement("button");
 metaFab.id = "wak-meta-fab";
 metaFab.type = "button";
 metaFab.setAttribute("aria-label", "Meta AI");
 metaFab.innerHTML = ICONS.metaAi;
 metaFab.addEventListener("click", e => {
 e.preventDefault();
 e.stopPropagation();
 if (railMap.meta_ai) {
 userClickChatUntil = Date.now() + 2500;
 railMap.meta_ai.click();
 setTimeout(syncLayout, 150);
 setTimeout(syncLayout, 420);
 }
 });

 const newChatFab = document.createElement("button");
 newChatFab.id = "wak-newchat-fab";
 newChatFab.type = "button";
 newChatFab.setAttribute("aria-label", "Nowy czat");
 newChatFab.innerHTML = ICONS.newChat;
 newChatFab.addEventListener("click", e => {
 e.preventDefault();
 e.stopPropagation();
 openNewChat();
 });

 fabsWrap.appendChild(metaFab);
 fabsWrap.appendChild(newChatFab);

 // === PRZYCISK PRZEŁĄCZANIA W POŁĄCZENIACH ===
 const callsFab = document.createElement("button");
 callsFab.id = "wak-calls-fab";
 callsFab.type = "button";
 callsFab.setAttribute("aria-label", "Nowe połączenie / historia");
 callsFab.innerHTML = ICONS.newCall;
 callsFab.addEventListener("click", e => {
 e.preventDefault();
 e.stopPropagation();
 callsSubView = callsSubView === "actions" ? "list" : "actions";
 updateCallsFabIcon();
 syncLayout();
 });

 function updateCallsFabIcon() {
 // Zapis przy każdym odświeżeniu sam wywoływał kolejne odświeżenie (pętla co 85 ms).
 const icon = callsSubView === "actions" ? "history" : "newCall";
 if (callsFab.dataset.wakIcon === icon) return;
 callsFab.dataset.wakIcon = icon;
 callsFab.innerHTML = ICONS[icon];
 callsFab.setAttribute("aria-label", callsSubView === "actions" ? "Wróć do historii połączeń" : "Nowe połączenie");
 }

 function ensureChromeMounted() {
 if (!document.body) return;
 if (!bottomNav.isConnected) document.body.appendChild(bottomNav);
 if (!fabsWrap.isConnected) document.body.appendChild(fabsWrap);
 if (!callsFab.isConnected) document.body.appendChild(callsFab);
 }

 function setMode(next) {
 mode = next;
 const cl = document.documentElement.classList;
 cl.toggle("wak-mode-login", next === "login");
 cl.toggle("wak-mode-list", next === "list");
 cl.toggle("wak-mode-chat", next === "chat");
 cl.toggle("wak-mode-info", next === "info");
 }

 function resetManaged() {
 managedFull.forEach(el => el.classList.remove("wak-pane-full"));
 managedHide.forEach(el => el.classList.remove("wak-pane-hide"));
 managedFull.clear();
 managedHide.clear();
 }

 function markFull(el) {
 if (!el || el === curRailCol) return;
 el.classList.remove("wak-pane-hide");
 el.classList.add("wak-pane-full");
 managedHide.delete(el);
 managedFull.add(el);
 }

 function markHide(el) {
 if (!el || el === curRailCol) return;
 if (el.hasAttribute("data-wak-media-editor") || (el.querySelector && el.querySelector('[data-wak-media-editor="1"]'))) return;
 el.classList.remove("wak-pane-full");
 el.classList.add("wak-pane-hide");
 managedFull.delete(el);
 managedHide.add(el);
 }

 function directChildOf(parent, descendant) {
 let cur = descendant;
 while (cur && cur.parentElement && cur.parentElement !== parent) {
 cur = cur.parentElement;
 }
 return cur && cur.parentElement === parent ? cur : null;
 }

 function isElementVisibleByWA(el) {
 if (!el || el.nodeType !== 1) return false;
 if (el.tagName === "SCRIPT" || el.tagName === "STYLE") return false;
 if (el.style && el.style.display === "none") return false;
 return true;
 }

 function hasAnyContent(el) {
 if (!el) return false;
 if ((el.textContent || "").trim().length > 0) return true;
 return !!el.querySelector("img, svg, canvas, input, button");
 }

 function hasVisibleBgColor(el) {
 const bg = getComputedStyle(el).backgroundColor;
 if (!bg || bg === "transparent") return false;
 const m = bg.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*([\d.]+))?\s*\)/);
 if (!m) return false;
 return m[1] === undefined ? true : parseFloat(m[1]) > 0.05;
 }

 function isEmojiImg(img) {
 const cls = typeof img.className === "string" ? img.className : "";
 if (/emoji/i.test(cls)) return true;
 if (img.hasAttribute("data-plain-text")) return true;
 const src = img.currentSrc || img.src || "";
 return src.includes("blank.gif") || src.includes("/emoji");
 }

 function getChatName(main) {
 if (!main) return "";
 const header = main.querySelector("header");
 if (!header) return "";
 const titleEl =
 header.querySelector("span[title]") ||
 Array.from(header.querySelectorAll('span[dir="auto"]')).find(s => !s.closest("#wak-back-btn"));
 return titleEl ? (titleEl.textContent || "").trim() : "";
 }

 // Nowa kolumna (np. "Pobierz WhatsApp dla Windows") znika jeszcze przed narysowaniem
 // ekranu, a nie dopiero przy następnym pełnym odświeżeniu układu.
 function hideNewPlaceholders() {
 if (mode !== "list" || !curWorkspace || !curWorkspace.isConnected || !curWinner || !curWinner.isConnected) return;
 for (const col of curWorkspace.children) {
 if (col === curWinner || col === curRailCol || col.classList.contains("wak-pane-hide")) continue;
 if (col.classList.contains("wak-pane-full") || !isLeafPlaceholder(col)) continue;
 markHide(col);
 }
 }

 // Prawdziwe menu WhatsAppa są poza kolumnami; lista wewnątrz kolumny ustawień to zwykła treść.
 function isSettingsPageContent(el) {
 return !!el.closest(".wak-prof-stage") ||
 (activeTab === "profile" && !!curWorkspace && Array.from(curWorkspace.children).some(col => col !== el && col.contains(el)));
 }

 // Okno lub menu na wierzchu: pływające skróty ustępują miejsca, pozycje się nie zmieniają.
 let overlayReported = null;
 function isOverlayOpen() {
 const cl = document.documentElement.classList;
 if (["wak-ms-sheet-open", "wak-emoji-open", "wak-mod-picker-open", "wak-console-open", "wak-theme-open"].some(c => cl.contains(c))) return true;
 const seen = document.querySelectorAll(
 '[role="dialog"], [data-animate-modal-popup="true"], [role="menu"], [data-animate-dropdown-item="true"], .wak-prof-info-stage'
 );
 for (const el of seen) {
 if (el.closest("#side, #main, #wak-con-panel")) continue;
 if (!el.classList.contains("wak-prof-info-stage") && !el.matches('[role="dialog"], [data-animate-modal-popup="true"]') &&
 isSettingsPageContent(el)) continue;
 if (isElActuallyVisible(el)) return true;
 }
 return false;
 }
 function syncOverlayState() {
 const open = isOverlayOpen();
 document.documentElement.classList.toggle("wak-overlay-open", open);
 // Pingwin należy do aplikacji (od 1.1.10). Powtarzany sygnał podtrzymuje ukrycie;
 // bez niego aplikacja sama przywraca pingwina.
 if (open || overlayReported !== open) {
 overlayReported = open;
 try { window.WAk?.setOverlayOpen?.(open || window.__wakHubInList?.() === true); } catch (_) {}
 }
 }

 function exitChat() {
 fastSyncUntil = Date.now() + 900;
 userClickChatUntil = 0;
 exitCooldownUntil = Date.now() + 1200;
 lastChatName = getChatName(document.getElementById("main"));
 if (slideTo("out", "list")) return;
 setMode("list");
 syncLayout();
 }

 /** Zmiana ekranu z ruchem jak w zwykłym WhatsAppie (dodatek „Płynne przejścia”). false: zmień od razu, bez ruchu. */
 let flipPending = 0, tapTurn = 0;
 function slideTo(kind, next) {
 if (Date.now() < flipPending) return true;
 const change = () => { flipPending = 0; if (next === "chat" && !document.getElementById("main")) return; setMode(next); syncLayout(); };
 flipPending = Date.now() + 700;
 try { if (window.__wakSmooth?.run(kind, change)) return true; } catch (_) {}
 flipPending = 0;
 return false;
 }
 /** Dotknięta rozmowa jest już na stronie: pokaż ją od razu, bez czekania na następne układanie ekranu. */
 function openTappedChat() {
 if (mode !== "list" || Date.now() < flipPending || Date.now() < exitCooldownUntil) return;
 const main = document.getElementById("main"), name = getChatName(main);
 if (!name || (name === lastChatName && hadMain)) return;
 // Układ ekranu policzy samo przejście. Liczony też przed nim opóźniał ruch o ok. 30 ms.
 if (!curRightCol && curWorkspace?.contains(main) && slideTo("in", "chat")) { userClickChatUntil = 0; lastChatName = name; return; }
 syncLayout();
 }

 function findRailEl(app, side, main) {
 const cached = app.querySelector('[data-wak-role="rail"]');
 if (cached && (!side || !cached.contains(side)) && (!main || !cached.contains(main))) {
 return cached;
 }
 const candidates = app.querySelectorAll("header, nav");
 for (const el of candidates) {
 if ((side && (el.contains(side) || side.contains(el))) || (main && (el.contains(main) || main.contains(el)))) {
 continue;
 }
 if (el.id === "wak-bottom-nav") continue;
 const btns = el.querySelectorAll('button, [role="button"]');
 if (btns.length < 3) continue;
 const hasNavIcon = !!el.querySelector(
 '[data-icon*="chat"], [data-icon*="status"], [data-icon*="newsletter"], [data-icon*="communit"], [data-icon*="call"], [aria-label*="Czaty" i], [aria-label*="Chats" i], [aria-label*="Status" i], [aria-label*="Kanały" i], [aria-label*="Połączenia" i], [aria-label*="Rozmowy" i]'
 );
 if (hasNavIcon) {
 el.dataset.wakRole = "rail";
 return el;
 }
 }
 return null;
 }

 function mapRailButtons(railEl) {
 const map = {};
 if (!railEl) return map;

 const btns = Array.from(railEl.querySelectorAll('button, [role="button"]')).filter(b => {
 return !b.closest("#wak-bottom-nav") && b.id !== "wa-tux-hub-btn";
 });

 btns.forEach((btn, idx) => {
 const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
 const iconEl = btn.querySelector("[data-icon]");
 const icon = (iconEl ? iconEl.getAttribute("data-icon") || "" : "").toLowerCase();
 const testid = (btn.getAttribute("data-testid") || "").toLowerCase();
 const hasAvatarImg = !!btn.querySelector("img");

 if (!map.chats && (idx === 0 || lbl.includes("czat") || lbl.includes("chat") || icon.includes("chat"))) {
 map.chats = btn;
 } else if (
 !map.calls &&
 (lbl.includes("połączen") ||
 lbl.includes("rozmow") ||
 lbl.includes("call") ||
 icon.includes("call") ||
 icon.includes("phone") ||
 icon.includes("telephone") ||
 testid.includes("call"))
 ) {
 map.calls = btn;
 } else if (!map.status && (lbl.includes("status") || icon.includes("status"))) {
 map.status = btn;
 } else if (!map.channels && (lbl.includes("kanał") || lbl.includes("channel") || icon.includes("newsletter") || icon.includes("channel"))) {
 map.channels = btn;
 } else if (!map.communities && (lbl.includes("społecznoś") || lbl.includes("communit") || icon.includes("communit"))) {
 map.communities = btn;
 } else if (!map.meta_ai && (lbl.includes("meta ai") || icon.includes("meta"))) {
 map.meta_ai = btn;
 } else if (hasAvatarImg || lbl.includes("profil") || lbl.includes("profile")) {
 map.profile = btn;
 } else if (!map.settings && (lbl.includes("ustawien") || lbl.includes("setting") || icon.includes("setting"))) {
 map.settings = btn;
 }
 });

 if (!map.calls && btns.length >= 4) {
 const used = new Set(Object.values(map));
 if (!used.has(btns[1])) map.calls = btns[1];
 }

 if (!map.profile && map.settings) map.profile = map.settings;
 return map;
 }

 // Trust only a unique explicit selection from the native rail, never icon names or
 // text. Some versions of WhatsApp expose no state; retain the requested tab then.
 function readNativeActiveTab(map) {
 const active = TAB_DEFS.filter(def => {
   const btn = map[def.id];
   if (!btn || !btn.isConnected) return false;
   const current = btn.getAttribute("aria-current");
   return btn.getAttribute("aria-selected") === "true" ||
     btn.getAttribute("aria-pressed") === "true" ||
     current === "page" || current === "true";
 });
 return active.length === 1 ? active[0].id : null;
 }

 function reconcileActiveTab(now = Date.now()) {
 const native = readNativeActiveTab(railMap);
 if (!native) return activeTab;
 if (native === activeTab) {
   tabIntentUntil = 0;
 } else if (now >= tabIntentUntil) {
   activeTab = native;
   callsSubView = "list";
   tabIntentUntil = 0;
 }
 return native;
 }

 function syncBottomNavUI() {
 railMap = mapRailButtons(curRailEl);
 // Dotknięta zakładka świeci od razu; WhatsApp potwierdza zmianę dopiero po chwili.
 const displayedTab = Date.now() < tabIntentUntil ? activeTab : readNativeActiveTab(railMap) || activeTab;

 TAB_DEFS.forEach(def => {
 const btn = bottomNav.querySelector(`.wbn-tab[data-tab="${def.id}"]`);
 if (!btn) return;
 const realBtn = railMap[def.id];
 btn.style.display = realBtn ? "flex" : "none";
 const selected = displayedTab === def.id && !!realBtn;
 btn.classList.toggle("is-active", selected);
 if (selected) {
   if (btn.getAttribute("aria-current") !== "page") btn.setAttribute("aria-current", "page");
 } else if (btn.hasAttribute("aria-current")) {
   btn.removeAttribute("aria-current");
 }

 const badge = btn.querySelector(".wbn-badge");
 if (badge && def.id === "chats" && realBtn) {
 const numMatch = (realBtn.textContent || "").match(/\d+/);
 if (numMatch && Number(numMatch[0]) > 0) {
 const count = Number(numMatch[0]) > 99 ? "99+" : numMatch[0];
 if (badge.textContent !== count) badge.textContent = count;
 badge.classList.add("has-count");
 } else {
 badge.classList.remove("has-count");
 }
 }

 if (def.id === "profile" && realBtn) {
 const img = realBtn.querySelector("img");
 const pill = btn.querySelector(".wbn-pill");
 if (img && img.src && pill) {
 let av = pill.querySelector(".wbn-avatar");
 if (!av) {
 pill.innerHTML = `<img class="wbn-avatar" alt="Ty" /><span class="wbn-badge"></span>`;
 av = pill.querySelector(".wbn-avatar");
 }
 if (av && av.src !== img.src) av.src = img.src;
 }
 }
 });

 metaFab.style.display = railMap.meta_ai ? "flex" : "none";
 document.documentElement.classList.toggle("wak-tab-chats", activeTab === "chats");
 document.documentElement.classList.toggle("wak-tab-calls", activeTab === "calls");
 document.documentElement.classList.toggle("wak-calls-split", hasCallsSplit);
 updateCallsFabIcon();
 }

 // WhatsApp przez chwilę nie ma na ekranie ani starego, ani nowego widoku. Przeglądarka trzyma
 // wtedy obraz poprzedniego ekranu, dopóki nowy nie jest gotowy (najwyżej 350 lub 600 ms).
 let tabTransition = null;
 const TAB_READY = {
 chats: () => {
 const side = document.getElementById("side");
 return !!side && side.getBoundingClientRect().width > 200 && !!document.querySelector("#pane-side > *");
 },
 profile: () => Array.from(document.querySelectorAll(".wak-prof-stage")).some(el => el.getBoundingClientRect().width > 200 && el.querySelectorAll('button, [role="button"], [role="listitem"]').length > 3 && (el.textContent || "").length > 60)
 };
 function switchBottomTab(tabId) {
 const ready = TAB_READY[tabId];
 if (tabId === "chats" && activeTab === "calls" && !tabTransition && document.querySelector("#side #pane-side > *")) {
 holdList();
 performTabSwitch(tabId);
 syncLayout();
 window.dispatchEvent(new Event("wak-screen"));
 return;
 }
 if (!ready || activeTab === tabId || tabTransition || (tabId === "chats" && ready()) ||
 typeof document.startViewTransition !== "function" || document.visibilityState !== "visible") {
 performTabSwitch(tabId);
 return;
 }
 let switched = false, guard = 0;
 const change = async () => {
 if (switched) return;
 switched = true;
 clearTimeout(guard);
 performTabSwitch(tabId);
 const until = Date.now() + (tabId === "chats" ? 350 : 600);
 while (!ready() && Date.now() < until) {
 await new Promise(resolve => setTimeout(resolve, tabId === "chats" ? 16 : 40));
 syncLayout();
 // Klatki stoją, więc dodatki czekające na klatkę muszą dostać sygnał wprost.
 window.dispatchEvent(new Event("wak-screen"));
 }
 window.dispatchEvent(new Event("wak-screen"));
 };
 try {
 const transition = document.startViewTransition(change);
 const done = () => { if (tabTransition === transition) tabTransition = null; };
 tabTransition = transition;
 // Przeglądarka nie oddała klatki na czas: przełącz zakładkę bez animacji, kliknięcie nie może czekać.
 guard = setTimeout(() => { if (switched) return; change(); done(); try { transition.skipTransition(); } catch (_) {} }, 200);
 transition.ready.catch(() => {});
 transition.updateCallbackDone.catch(() => {});
 transition.finished.then(done, done);
 } catch (_) {
 tabTransition = null;
 if (!switched) performTabSwitch(tabId);
 }
 }

 // Pod Połączeniami leży dotychczasowa lista czatów. WhatsApp ją wyszarza, wygasza i po chwili buduje nową.
 // Pokazujemy ją od razu i w pełnym kolorze, aż ta nowa zajmie jej miejsce.
 let holdTimer = 0;
 function holdList() {
 const root = document.documentElement, until = Date.now() + 1200;
 let held = [], first = document.getElementById("side");
 clearTimeout(holdTimer);
 const release = () => { root.classList.remove("wak-list-hold"); held.forEach(el => el.removeAttribute("data-wak-hold")); held = []; };
 const step = () => {
 if (!root.classList.contains("wak-list-hold")) return;
 const side = document.getElementById("side");
 // Nowa lista dostaje jeszcze chwilę, bo też potrafi się powoli pojawiać.
 const fresh = side && side !== first;
 if (fresh) { first = side; clearTimeout(holdTimer); holdTimer = setTimeout(release, 260); }
 if (activeTab !== "chats" || mode !== "list" || Date.now() > until) { release(); return; }
 for (let el = side; el && el.id !== "app" && el !== document.body; el = el.parentElement) if (!el.hasAttribute("data-wak-hold")) { el.setAttribute("data-wak-hold", ""); held.push(el); }
 if (fresh) { syncLayout(); window.dispatchEvent(new Event("wak-screen")); }
 requestAnimationFrame(step);
 };
 root.classList.add("wak-list-hold");
 queueMicrotask(step); // po performTabSwitch, przed narysowaniem klatki
 }

 function performTabSwitch(tabId) {
 railMap = mapRailButtons(curRailEl);
 const targetBtn = railMap[tabId];
 if (!targetBtn || !targetBtn.isConnected || targetBtn.disabled ||
     targetBtn.getAttribute("aria-disabled") === "true") return;
 activeTab = tabId;
 tabIntentUntil = Date.now() + 900;
 if (tabId === "calls") {
 callsSubView = "list";
 updateCallsFabIcon();
 }
 if (mode !== "list") setMode("list");
 fastSyncUntil = Date.now() + 900;
 targetBtn.click();
 syncBottomNavUI();
 setTimeout(syncLayout, 60);
 setTimeout(syncLayout, 220);
 setTimeout(syncLayout, 520);
 setTimeout(syncLayout, 950);
 }

 function findTopNewChatButton() {
 const scope = document.getElementById("side") || curWinner;
 if (!scope) return null;
 const header = scope.querySelector("header");
 if (!header) return null;
 const btns = Array.from(header.querySelectorAll('button, [role="button"]'));
 return (
 btns.find(b => {
 const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
 return (
 lbl.includes("nowy czat") ||
 lbl.includes("new chat") ||
 !!b.querySelector('[data-icon*="new-chat"], [data-icon*="plus"], [data-icon*="compose"]')
 );
 }) || null
 );
 }

 /** Przycisk nad listą, który ma nacisnąć nasz „Nowy czat”. WhatsApp zmienia jego nazwę i miejsce w stronie. */
 function findNewChatTarget() {
   const named = findTopNewChatButton();
   if (named) return named;
   const app = document.getElementById("app");
   if (!app) return null;
   const row = [];
   for (const b of app.querySelectorAll('button, [role="button"], a, [tabindex]')) {
     if (b.closest('#main, #pane-side, .wak-rail-col, [data-wak-lrf-rail], [role="listitem"], [role="row"], [role="dialog"]')) continue;
     if (!b.querySelector("svg, [data-icon]") || b.querySelector('button, [role="button"], a, [tabindex]')) continue;
     const r = b.getBoundingClientRect();
     if (r.top < 0 || r.top + r.height / 2 > 72 || r.width < 18 || r.width > 72 || r.left < innerWidth * 0.5) continue;
     const name = [b.getAttribute("aria-label"), b.title, b.getAttribute("data-icon"), ...Array.from(b.querySelectorAll("[data-icon]"), e => e.getAttribute("data-icon")), b.querySelector("svg title")?.textContent].join(" ").toLowerCase();
     if (/nowy|nowa|\bnew\b|new-|compose|chat-plus|chat-add/.test(name)) return b;
     if (!/menu|more|więcej|opcj|option|szukaj|search|filtr|filter/.test(name)) row.push({ b, x: r.left });
   }
   row.sort((p, q) => p.x - q.x);
   return row.length ? row[row.length - 1].b : null;
 }

 let newChatTry = 0;
 function openNewChat() {
   const id = ++newChatTry, target = findNewChatTarget();
   let opened = false;
   const watch = new MutationObserver(list => {
     opened ||= list.some(m => Array.from(m.addedNodes).some(n => n.nodeType === 1 && !/^wak-/.test(n.id || "") &&
       (n.querySelector('input, [role="textbox"], [data-icon*="back"]') || n.getElementsByTagName("*").length > 60)));
   });
   watch.observe(document.body, { childList: true, subtree: true });
   const steps = [];
   if (target) steps.push(() => target.click(), () => {
     const r = target.getBoundingClientRect(), at = { bubbles: true, cancelable: true, view: window, button: 0, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
     target.dispatchEvent(new PointerEvent("pointerdown", { ...at, pointerType: "touch", isPrimary: true }));
     target.dispatchEvent(new MouseEvent("mousedown", at));
     target.dispatchEvent(new PointerEvent("pointerup", { ...at, pointerType: "touch", isPrimary: true }));
     target.dispatchEvent(new MouseEvent("mouseup", at));
     target.dispatchEvent(new MouseEvent("click", at));
   });
   // Skrót „Nowy czat” samego WhatsApp Web.
   steps.push(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "n", code: "KeyN", keyCode: 78, which: 78, ctrlKey: true, altKey: true, bubbles: true, cancelable: true })));
   const next = () => {
     if (id !== newChatTry || opened || !steps.length) {
       watch.disconnect();
       if (id === newChatTry && !opened) try { window.WAk?.toast?.("WhatsApp nie otworzył nowego czatu. Dotknij plusa u góry."); } catch {}
       return;
     }
     steps.shift()();
     setTimeout(syncLayout, 100);
     setTimeout(syncLayout, 300);
     setTimeout(next, 550);
   };
   next();
 }

 function hasSideBySideSplit(el) {
 const kids = Array.from(el.children).filter(c =>
 isElementVisibleByWA(c) &&
 c.tagName !== "HEADER" &&
 c.tagName !== "FOOTER" &&
 c.getAttribute("role") !== "dialog" &&
 hasAnyContent(c)
 );
 if (kids.length < 2) return false;
 const cs = getComputedStyle(el);
 if ((cs.display.includes("flex") && cs.flexDirection !== "column") || cs.display.includes("grid")) {
 return true;
 }
 const bigKids = kids.filter(k => {
 const r = k.getBoundingClientRect();
 return r.height >= window.innerHeight * 0.45 && r.width >= 60;
 });
 return bigKids.length >= 2;
 }

 function isCallsActionPane(el) {
 if (!el || el.nodeType !== 1) return false;
 if (el.querySelector("#side, #main, #pane-side")) return false;
 if (hasSideBySideSplit(el)) return false;
 if (el.querySelector('input, [contenteditable="true"]')) return false;
 const txt = (el.textContent || "").toLowerCase();
 return (
 txt.includes("rozpocznij rozmowę") ||
 txt.includes("nowy link do rozmowy") ||
 txt.includes("zadzwoń pod numer") ||
 txt.includes("start a call") ||
 txt.includes("new call link") ||
 txt.includes("call a number")
 );
 }

 function polishCallsActionPane(pane) {
 if (!pane) return;
 pane.classList.add("wak-calls-actions-pane");
 pane.querySelectorAll("div, span, p, footer").forEach(el => {
 if (el === pane) return;
 const txt = (el.textContent || "").toLowerCase();
 if (
 (txt.includes("w pełni zaszyfrowane") || txt.includes("end-to-end encrypted")) &&
 txt.length < 120
 ) {
 let box = el;
 for (let i = 0; i < 3 && box && box !== pane; i++) {
 const cs = getComputedStyle(box);
 if (cs.position === "absolute" || cs.position === "fixed") {
 box.classList.add("wak-calls-enc-fix");
 break;
 }
 box = box.parentElement;
 }
 }
 });
 }

 function isLeafPlaceholder(el) {
 if (!el || el.nodeType !== 1) return false;
 if (el.tagName === "HEADER" || el.tagName === "FOOTER") return false;
 if (el.querySelector("#side, #main, #pane-side")) return false;
 if (el.querySelector('input, [contenteditable="true"], [data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')) {
 return false;
 }
 if (el.querySelector('[role="listitem"], [role="row"], [role="grid"]')) {
 return false;
 }
 if (hasSideBySideSplit(el)) return false;

 if (isCallsActionPane(el)) {
 return activeTab !== "calls";
 }

 const hdr = el.querySelector("header, h1, h2");
 if (hdr) {
 const htxt = (hdr.textContent || "").toLowerCase();
 if (
 htxt.includes("kanał") ||
 htxt.includes("channel") ||
 htxt.includes("status") ||
 htxt.includes("społecznoś") ||
 htxt.includes("communit") ||
 htxt.includes("połączen") ||
 htxt.includes("rozmow") ||
 htxt.includes("call") ||
 htxt.includes("ostatnie") ||
 htxt.includes("ulubione") ||
 htxt.includes("profil") ||
 htxt.includes("ustawien") ||
 htxt.includes("zarchiwizowan")
 ) {
 return false;
 }
 }

 const txt = (el.textContent || "").toLowerCase();
 const markers = [
 "pobierz whatsapp",
 "download whatsapp",
 "połączenia głosowe i rozmowy wideo",
 "wyślij dokument",
 "zapytaj meta ai",
 "udostępnij statusy",
 "share status",
 "twórz społeczności",
 "stay connected with a community",
 "odkrywaj kanały",
 "odkryj kanały",
 "discover channels",
 "eksploruj kanały",
 "twoje wiadomości osobiste w społecznościach są w pełni zaszyfrowane",
 "send and receive messages",
 "używaj whatsapp na komputerze"
 ];
 if (markers.some(m => txt.includes(m))) return true;

 const trimmed = txt.trim();
 if (trimmed.length > 0 && trimmed.length <= 28 && !el.querySelector('button, [role="button"]')) {
 return true;
 }
 return false;
 }

 function isRightDrawerCandidate(el, main) {
 if (!el || !main) return false;
 if (el.hasAttribute("data-wak-media-editor") || looksLikeMediaSendEditor(el)) return false;
 if (el.contains(main) || el.querySelector("#side")) return false;
 if (el.getAttribute("role") === "dialog") return false;
 if (isLeafPlaceholder(el) || isCallsActionPane(el)) return false;
 if (!hasAnyContent(el)) return false;

 const hasClose = !!el.querySelector(
 '[data-icon="x"], [data-icon="back"], [data-icon="arrow-back"], [aria-label*="Zamknij" i], [aria-label*="Close" i], [aria-label*="Wstecz" i]'
 );
 const txt = (el.textContent || "").toLowerCase();
 const looksLikeRight =
 txt.includes("info o kontakcie") ||
 txt.includes("dane grupy") ||
 txt.includes("contact info") ||
 txt.includes("group info") ||
 txt.includes("wyszukaj wiadomości") ||
 txt.includes("search messages") ||
 txt.includes("multimedia, linki") ||
 txt.includes("media, links");

 return hasClose || looksLikeRight;
 }

 function unlockAncestors(el, app) {
 let cur = el;
 while (cur && cur !== document.body) {
 cur.classList.add("wak-unlock");
 if (cur === app) break;
 cur = cur.parentElement;
 }
 }

 function unlockDesktopMinWidths(app) {
 const queue = [[app, 0]];
 while (queue.length > 0) {
 const [node, depth] = queue.shift();
 if (!node || node.nodeType !== 1) continue;
 if (depth > 0 && depth <= 5) {
 const mw = parseFloat(getComputedStyle(node).minWidth) || 0;
 if (mw > 180) node.classList.add("wak-unlock");
 }
 if (depth < 5) {
 for (const ch of node.children) {
 if (ch.id === "side" || ch.id === "main") continue;
 queue.push([ch, depth + 1]);
 }
 }
 }
 }

 // === UNIFIED v6.3: VIEWPORT + WYŚLIJ + EMOTKI + SPINACZ + MENU KONTEKSTOWE I REAKCJE ===
 const ATTACH_KEYWORDS = [
   "dokument", "document",
   "zdjęcia i filmy", "zdjecia i filmy", "photos & videos", "photos and videos",
   "kamera", "camera",
   "audio",
   "kontakt", "contact",
   "ankieta", "poll",
   "nowa naklejka", "new sticker",
   "wydarzenie", "event"
 ];

 const CTX_MENU_KEYWORDS = [
   "informacje o wiadomości", "message info",
   "odpowiedz", "reply",
   "kopiuj", "copy",
   "zareaguj", "react",
   "przekaż", "forward",
   "przypnij", "pin",
   "oznacz gwiazdką", "star",
   "edytuj", "edit",
   "usuń", "delete"
 ];

 const EMOJI_PROPS = ["position", "transform", "left", "right", "top", "bottom", "width", "max-width", "height", "max-height", "z-index", "opacity"];
 const ATTACH_PROPS = ["position", "transform", "left", "right", "top", "bottom", "width", "max-width", "z-index"];
 const CTX_PROPS = ["position", "transform", "left", "right", "top", "bottom", "width", "max-width", "max-height", "z-index", "overflow-y", "overflow-x"];

 function isChatModeNow() {
   return document.documentElement.classList.contains("wak-mode-chat") && !!document.getElementById("main");
 }

 function getComposeBox() {
   return document.querySelector('#main footer div[contenteditable="true"], #main footer [role="textbox"]');
 }

 function hasComposeText() {
   const box = getComposeBox();
   if (!box) return false;
   const raw = (box.innerText || box.textContent || "").replace(/[\u200B-\u200D\uFEFF\u00A0]/g, "").trim();
   if (!raw) return false;
   const low = raw.toLowerCase();
   return low !== "wpisz wiadomość" && low !== "type a message";
 }

 function getRealViewportHeight() {
   const ih = window.innerHeight || document.documentElement.clientHeight || 0;
   const vvh = window.visualViewport ? Math.round(window.visualViewport.height) : ih;
   const h = ih > 0 && vvh > 0 ? Math.min(ih, vvh) : (vvh || ih || 720);
   return Math.max(240, h);
 }

 function isKeyboardOpenNow() {
   const h = getRealViewportHeight();
   if (maxViewportH > 450 && h < maxViewportH - 90) return true;
   const compose = getComposeBox();
   if (compose && document.activeElement === compose && compose.getAttribute("inputmode") !== "none") {
     return maxViewportH > 450 && h < maxViewportH - 40;
   }
   return false;
 }

 function unlockMinHeights() {
   const main = document.getElementById("main");
   if (!main) return;
   let cur = main;
   while (cur && cur !== document.body) {
     if (!cur.classList.contains("wak-minh-unlock")) {
       cur.classList.add("wak-minh-unlock");
     }
     cur = cur.parentElement;
   }
 }

 function resetPageScroll() {
   if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
   if (document.documentElement.scrollTop !== 0) document.documentElement.scrollTop = 0;
   if (document.body && document.body.scrollTop !== 0) document.body.scrollTop = 0;
 }

 function findChatScroller() {
   const main = document.getElementById("main");
   if (!main) return null;
   const named = main.querySelector('[data-testid="conversation-panel-messages"]');
   if (named) return named;
   const divs = main.querySelectorAll("div");
   for (const d of divs) {
     if (d.closest("header") || d.closest("footer")) continue;
     if (d.scrollHeight > d.clientHeight + 40) {
       const oy = getComputedStyle(d).overflowY;
       if (oy === "auto" || oy === "scroll") return d;
     }
   }
   return null;
 }

 function scrollChatIfNearBottom() {
   requestAnimationFrame(() => {
     const scroller = findChatScroller();
     if (!scroller) return;
     const dist = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
     if (dist < 380) scroller.scrollTop = scroller.scrollHeight;
   });
 }

 function syncViewportHeight() {
   const h = getRealViewportHeight();
   if (h > maxViewportH) maxViewportH = h;
   if (h !== lastViewportH) {
     const shrank = lastViewportH > 0 && (lastViewportH - h > 80);
     lastViewportH = h;
     document.documentElement.style.setProperty("--wak-vh", `${h}px`);
     if (isChatModeNow()) {
       unlockMinHeights();
       if (shrank) scrollChatIfNearBottom();
     }
   }
   resetPageScroll();
 }

 function setPropIfChanged(el, prop, val) {
   if (el.style.getPropertyValue(prop) !== val || el.style.getPropertyPriority(prop) !== "important") {
     el.style.setProperty(prop, val, "important");
   }
 }

 function removeInlineProps(el, props) {
   if (!el) return;
   props.forEach(prop => {
     if (el.style.getPropertyValue(prop)) el.style.removeProperty(prop);
   });
 }

 function isElActuallyVisible(el) {
   if (!el || !el.isConnected) return false;
   const cs = getComputedStyle(el);
   if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) <= 0.01) return false;
   const r = el.getBoundingClientRect();
   return r.width > 10 && r.height > 10;
 }

 function climbFloatingRoot(startEl, stopAtFooter) {
   let cur = startEl;
   let steps = 0;
   const vw = window.innerWidth || 400;
   const vh = getRealViewportHeight();
   while (steps++ < 6 && cur && cur.parentElement && cur.parentElement !== document.body && cur.parentElement.id !== "app") {
     const p = cur.parentElement;
     if (p.id === "main" || p.id === "side" || p.querySelector("#main") || p.querySelector("#side")) break;
     if (stopAtFooter && p.tagName === "FOOTER") break;
     if (p.getAttribute("data-animate-modal-backdrop") === "true") break;
     const pr = p.getBoundingClientRect();
     if (pr.width >= vw * 0.94 && pr.height >= vh * 0.90) break;
     const cs = getComputedStyle(p);
     if (cs.position === "fixed" || cs.position === "absolute" || p.getAttribute("role") === "dialog") {
       cur = p;
     } else {
       break;
     }
   }
   return cur;
 }

 function looksLikeReactionBar(el) {
   if (!el || !el.isConnected) return false;
   if (el.id === "main" || el.id === "app" || el.id === "side") return false;
   if (el.closest("#side") || el.closest('#main [role="row"]') || el.closest("#main header") || el.closest("#main footer") || el.closest("#wak-bottom-nav")) {
     return false;
   }
   const r = el.getBoundingClientRect();
   const vw = window.innerWidth || 400;
   if (r.height < 30 || r.height > 135 || r.width < 120 || r.width > vw + 8) return false;
   const txt = (el.textContent || "").toLowerCase();
   if (CTX_MENU_KEYWORDS.filter(k => txt.includes(k)).length >= 2) return false;
   if (ATTACH_KEYWORDS.filter(k => txt.includes(k)).length >= 3) return false;

   const btns = el.querySelectorAll('button, [role="button"]');
   const emojis = el.querySelectorAll('img.emoji, img[data-plain-text], [data-emoji]');
   const hasTextEmojis = ["👍", "❤️", "😂", "😮", "😢", "🙏"].some(em => (el.textContent || "").includes(em));
   const hasAttr = !!el.querySelector('[aria-label*="reakcj" i], [aria-label*="react" i], img[alt="👍"], img[data-plain-text="👍"], [data-icon*="plus"]');
   return btns.length >= 4 && btns.length <= 12 && (hasTextEmojis || hasAttr || emojis.length >= 4);
 }

 function looksLikeContextMenu(el) {
   if (!el || !el.isConnected) return false;
   if (el.id === "main" || el.id === "app" || el.id === "side") return false;
   if (el.closest("#side") || el.closest('#main [role="row"]') || el.closest("#wak-bottom-nav")) return false;
   if (el.querySelector("#main, #side")) return false;
   const text = (el.textContent || "").toLowerCase();
   if (text.length === 0 || text.length > 520) return false;
   if (ATTACH_KEYWORDS.filter(k => text.includes(k)).length >= 3) return false;
   return CTX_MENU_KEYWORDS.filter(k => text.includes(k)).length >= 2;
 }

 function looksLikeAttachMenu(el) {
   if (!el || !el.isConnected) return false;
   if (el.id === "main" || el.id === "app" || el.id === "side") return false;
   if (el.closest("#side") || el.closest('#main [role="row"]') || el.closest("#wak-bottom-nav")) return false;
   if (el.querySelector("#main, #side")) return false;
   const text = (el.textContent || "").toLowerCase();
   if (text.length === 0 || text.length > 380) return false;
   return ATTACH_KEYWORDS.filter(k => text.includes(k)).length >= 3;
 }

 function isRealModalDialog(el) {
   if (!el || !el.isConnected) return false;
   if (el.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return false;
   if (el.closest('[data-testid*="media-viewer"]')) return false;
   if (el.hasAttribute("data-wak-emoji-panel") || el.classList.contains("wak-emoji-panel") || el.querySelector('[data-wak-emoji-panel="1"], .wak-emoji-panel')) return false;
   if (el.hasAttribute("data-wak-attach-menu") || el.hasAttribute("data-wak-ctx-menu") || el.hasAttribute("data-wak-react-bar") || el.hasAttribute("data-wak-media-editor") || el.closest('[data-wak-media-editor="1"]')) return false;
   if (looksLikeReactionBar(el) || looksLikeContextMenu(el) || looksLikeAttachMenu(el)) return false;

   // Zawsze uznajemy prawdziwy modal WA Web
   if (el.getAttribute("data-animate-modal-popup") === "true") return true;
   if (el.querySelector('[data-animate-modal-popup="true"], [data-animate-modal-body="true"]')) return true;

   // Dla zwykłego [role="dialog"]: musi mieć rozmiar i strukturę prawdziwego okna dialogowego (nie dymku / menu!)
   const r = el.getBoundingClientRect();
   if (r.height < 120 || r.width < 180) return false;
   const btns = Array.from(el.querySelectorAll('button, [role="button"]'));
   const hasModalBtn = btns.some(b => {
     const t = ((b.textContent || "") + " " + (b.getAttribute("aria-label") || "")).toLowerCase();
     return t.includes("anuluj") || t.includes("cancel") || t.includes("usuń") || t.includes("delete") || t.includes("potwierdź") || t.includes("confirm") || t.trim() === "ok";
   });
   return hasModalBtn && btns.length >= 2 && !!el.querySelector("h1, h2, [role='heading'], p");
 }

 // --- Przycisk Wyślij (Samsung IME) ---
 function findRightActionBtn() {
   const footer = document.querySelector("#main footer");
   if (!footer) return null;
   const tagged = footer.querySelector(".wak-send-fab");
   if (tagged && tagged.isConnected) return tagged;
   const btns = Array.from(footer.querySelectorAll('button, [role="button"]')).filter(b => {
     const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
     return (
       lbl.includes("wyślij") || lbl.includes("send") ||
       lbl.includes("głosow") || lbl.includes("voice") ||
       !!b.querySelector('[data-icon="send"], [data-icon="wds-ic-send-filled"], [data-icon="ptt"], [data-icon="mic"]')
     );
   });
   return btns.length > 0 ? btns[btns.length - 1] : null;
 }

 function isRealSendBtn(btn) {
   if (!btn) return false;
   const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
   return lbl.includes("wyślij") || lbl.includes("send") || !!btn.querySelector('[data-icon*="send"]');
 }

 function syncSendButtonState() {
   if (!isChatModeNow()) return;
   const btn = findRightActionBtn();
   const hasText = hasComposeText();
   document.querySelectorAll('[data-wak-force-send="1"]').forEach(el => {
     if (el !== btn || !hasText || isRealSendBtn(el)) el.removeAttribute("data-wak-force-send");
   });
   if (btn && hasText && !isRealSendBtn(btn)) {
     if (btn.getAttribute("data-wak-force-send") !== "1") btn.setAttribute("data-wak-force-send", "1");
   }
 }

 function forceSendMessage() {
   const now = Date.now();
   if (now - lastForceSendAt < 320) return;
   lastForceSendAt = now;
   const compose = getComposeBox();
   if (!compose || !hasComposeText()) return;

   const wasKbdOpen = isKeyboardOpenNow();
   const realNow = findRightActionBtn();
   if (realNow && isRealSendBtn(realNow)) {
     realNow.click();
     setTimeout(syncSendButtonState, 60);
     return;
   }

   // Najpierw zatwierdź podkreślone słowo z klawiatury Samsunga (bez przedwczesnego Entera, który potrafi dublować literę)
   try { compose.blur(); } catch {}

   let attempts = 0;
   const restoreKbdIfNeeded = () => {
     syncSendButtonState();
     if (wasKbdOpen && !activeEmojiEl) {
       const c = getComposeBox();
       if (c) {
         c.removeAttribute("inputmode");
         try { c.focus(); } catch {}
       }
     }
   };

   const tryClickRealSend = () => {
     attempts++;
     if (!hasComposeText()) {
       setTimeout(restoreKbdIfNeeded, 40);
       return;
     }
     const sendBtn = findRightActionBtn();
     if (sendBtn && isRealSendBtn(sendBtn)) {
       sendBtn.click();
       setTimeout(restoreKbdIfNeeded, 65);
       return;
     }
     if (attempts < 7) {
       setTimeout(tryClickRealSend, 35);
       return;
     }
     // Awaryjnie po 245ms wyślij klawiszem Enter
     try { compose.focus(); } catch {}
     compose.dispatchEvent(new KeyboardEvent("keydown", {
       key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true
     }));
     setTimeout(restoreKbdIfNeeded, 75);
   };

   setTimeout(tryClickRealSend, 30);
 }

 // --- Panel emotek / GIF / naklejek ---
 function calcEmojiHeight() {
   const h = getRealViewportHeight();
   // Gdy użytkownik szuka emotek/naklejek z otwartą klawiaturą — daj panelowi więcej miejsca na 2-3 rzędy wyników!
   if (h < 520) {
     return Math.max(195, Math.min(285, h - 108));
   }
   if (window.__wakEmojiTall) return Math.max(300, h - 210); // rozciągnięty uchwytem
   return Math.max(300, Math.min(365, Math.round(h * 0.44)));
 }

 function isEmojiTriggerBtn(btn) {
   if (!btn || !btn.closest || !btn.closest("#main footer")) return false;
   const svgTitle = btn.querySelector("svg title") ? btn.querySelector("svg title").textContent || "" : "";
   const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "") + " " + svgTitle).toLowerCase();
   const iconEl = btn.querySelector("[data-icon]");
   const icon = (iconEl ? iconEl.getAttribute("data-icon") || "" : "").toLowerCase();

   if (
     lbl.includes("załącz") || lbl.includes("attach") ||
     lbl.includes("wyślij") || lbl.includes("send") ||
     lbl.includes("głosow") || lbl.includes("voice") ||
     icon.includes("plus") || icon.includes("clip") || icon.includes("attach") ||
     icon.includes("send") || icon.includes("ptt") || icon.includes("mic")
   ) {
     return false;
   }
   return (
     lbl.includes("emoji") || lbl.includes("emotikon") ||
     lbl.includes("wyrażen") || lbl.includes("expression") ||
     lbl.includes("naklejk") || lbl.includes("sticker") ||
     lbl.includes("gif") ||
     icon.includes("smiley") || icon.includes("emoji") ||
     icon.includes("expression") || icon.includes("sticker")
   );
 }

 function isRealEmojiPanel(el) {
   if (!el || !el.isConnected) return false;
   // Najtańszy z warunków poniżej idzie pierwszy: tak odpada prawie każda zmiana na stronie.
   if (el !== activeEmojiEl && el.querySelectorAll('button, [role="button"], [role="tab"], img').length < 4) return false;
   if (el.getAttribute("data-wak-emoji-closing") === "1") return false;
   if (el.id === "main" || el.id === "app" || el.id === "side") return false;
   if (el.querySelector("#main, #side")) return false;
   if (el.querySelector('#main footer [contenteditable="true"]')) return false;
   if (el.getAttribute("data-wak-ctx-menu") === "1" || el.getAttribute("data-wak-react-bar") === "1" || el.getAttribute("data-wak-attach-menu") === "1") return false;
   if (looksLikeReactionBar(el) || looksLikeContextMenu(el) || looksLikeAttachMenu(el)) return false;

   const cs = getComputedStyle(el);
   if (cs.display === "none" || cs.visibility === "hidden") return false;
   const r = el.getBoundingClientRect();
   if (r.width < 150 || r.height < 110) return false;

   if (el === activeEmojiEl && Date.now() - emojiLockedAt < 650) return true;
   if (el.childElementCount === 0) return false;

   const hasEmojiMarkers = !!el.querySelector(
     'img.emoji, [data-emoji], [data-icon*="sticker"], [data-icon*="gif"], [role="tab"], input[placeholder], input[aria-label]'
   );
   if (!hasEmojiMarkers) return false;
   return el.querySelectorAll('button, [role="button"], [role="tab"], img').length >= 4;
 }

 function findEmojiPanelInScope(scope) {
   if (!scope || !scope.querySelectorAll) return null;
   if (scope !== document && isRealEmojiPanel(scope)) {
     const root = climbFloatingRoot(scope, true);
     return isRealEmojiPanel(root) ? root : scope;
   }
   const directList = scope.querySelectorAll(
     '[data-testid="expressions-panel"], [data-testid="emoji-panel"], [data-testid="panel-expressions"], .wak-emoji-panel'
   );
   for (const direct of directList) {
     if (isRealEmojiPanel(direct)) {
       const root = climbFloatingRoot(direct, true);
       return isRealEmojiPanel(root) ? root : direct;
     }
   }
   const gifBtns = scope.querySelectorAll('button, [role="button"], [role="tab"]');
   for (const b of gifBtns) {
     if (b.closest("#side") || b.closest('#main [role="row"]') || b.closest("#main header") || b.closest("#main footer") || b.closest("#wak-bottom-nav")) continue;
     const t = (b.textContent || "").trim().toUpperCase();
     const lbl = (b.getAttribute("aria-label") || b.title || "").toUpperCase();
     if (!(t === "GIF" || lbl.includes("GIF") || !!b.querySelector('[data-icon*="gif"]'))) continue;

     let cur = b.parentElement;
     for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app" && cur.id !== "main"; i++, cur = cur.parentElement) {
       if (cur.tagName === "FOOTER") break;
       const r = cur.getBoundingClientRect();
       if (r.height >= 120 && r.height <= window.innerHeight * 0.9 && r.width >= 160) {
         const cs = getComputedStyle(cur);
         if (cs.position === "fixed" || cs.position === "absolute") {
           const root = climbFloatingRoot(cur, true);
           if (isRealEmojiPanel(root)) return root;
         }
       }
     }
   }
   if (scope !== document && Date.now() < emojiOpeningGuardUntil && scope.nodeType === 1) {
     const id = (scope.id || "").toLowerCase();
     const cs = getComputedStyle(scope);
     const r = scope.getBoundingClientRect();
     if (
       id !== "main" && id !== "side" && id !== "app" &&
       !scope.closest("#side") && !scope.closest('#main [role="row"]') && !scope.closest("#main header") && !scope.closest("#wak-bottom-nav") &&
       !scope.querySelector("#main, #side") &&
       !looksLikeReactionBar(scope) && !looksLikeContextMenu(scope) && !looksLikeAttachMenu(scope) &&
       (cs.position === "fixed" || cs.position === "absolute") &&
       r.width >= 200 && r.height >= 160 && r.height <= window.innerHeight * 0.85
     ) {
       return climbFloatingRoot(scope, true);
     }
   }
   return null;
 }

 function findEmojiPanel() {
   if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) return activeEmojiEl;
   return findEmojiPanelInScope(document);
 }

 let emojiUnlockSearchTimer = 0;
 function unlockEmojiSearchInputs(panelRoot) {
   const scope = panelRoot || activeEmojiEl;
   if (!scope || !scope.isConnected) return;
   scope.querySelectorAll('input, textarea, [contenteditable="true"], [role="textbox"]').forEach(inp => {
     if (inp.getAttribute("inputmode") === "none") inp.removeAttribute("inputmode");
     if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && inp.readOnly) inp.readOnly = false;
   });
 }

 function lockEmojiSearchInputs(panelRoot) {
   if (!panelRoot || !panelRoot.isConnected) return;
   const now = Date.now();
   // Blokuj pole wyszukiwania WYŁĄCZNIE przez chwilę tuż po otwarciu panelu / zmianie zakładki,
   // żeby zablokować auto-fokus WA Web, a zaraz potem natychmiast je odblokuj (1 tap = klawiatura!)
   const shouldLock = now > emojiSearchUserTappedUntil && (now < emojiOpeningGuardUntil || now < emojiOpenedUntil);
   if (shouldLock) {
     panelRoot.querySelectorAll('input, textarea, [contenteditable="true"], [role="textbox"]').forEach(inp => {
       if (inp.getAttribute("inputmode") !== "none") inp.setAttribute("inputmode", "none");
       if ((inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") && !inp.readOnly) inp.readOnly = true;
     });
     const waitMs = Math.max(80, Math.min(700, Math.max(emojiOpeningGuardUntil, emojiOpenedUntil) - now + 40));
     if (emojiUnlockSearchTimer) clearTimeout(emojiUnlockSearchTimer);
     emojiUnlockSearchTimer = setTimeout(() => {
       emojiUnlockSearchTimer = 0;
       unlockEmojiSearchInputs(activeEmojiEl);
     }, waitMs);
   } else {
     unlockEmojiSearchInputs(panelRoot);
   }
 }

 // Naprawa uciętej o 1–3 px 9. emotki po prawej stronie (równa siatka 9 kolumn na 100% szerokości)
 function normalizeEmojiGrid(panelRoot) {
   if (!panelRoot || !panelRoot.isConnected || panelRoot.hasAttribute("data-wak-xp")) return;
   const vw = window.innerWidth || 384;

   // 1. Zbij stałe desktopowe szerokości (> vw) na wrapperach wewnątrz panelu
   const bodyEl = panelRoot.querySelector('[data-wak-emoji-body="1"]') || panelRoot;
   bodyEl.querySelectorAll("div").forEach(d => {
     if (d.getAttribute("data-wak-emoji-widefix") === "1") return;
     const inlineW = parseFloat(d.style.width) || 0;
     if (inlineW > vw - 8) {
       d.setAttribute("data-wak-emoji-widefix", "1");
     }
   });

   // 2. Znajdź wszystkie wiersze z emotkami (wykluczając górne zakładki kategorii i dolny pasek GIF)
   const emojiNodes = bodyEl.querySelectorAll('span[data-emoji], button[data-emoji], span.emojik, img.emoji');
   if (emojiNodes.length === 0) return;

   const rowCandidates = new Map();
   emojiNodes.forEach(node => {
     if (node.closest('[role="tablist"]') || node.closest('[data-wak-emoji-bottombar="1"]') || node.closest('[data-wak-emoji-bar="1"]')) {
       return;
     }
     let tile = node;
     const outerTile = node.closest('button, [role="option"], [role="gridcell"]');
     if (outerTile && bodyEl.contains(outerTile)) {
       tile = outerTile;
     } else {
       const spanTile = node.closest('span[data-emoji]');
       if (spanTile && bodyEl.contains(spanTile)) tile = spanTile;
     }
     // Jeśli kafelek siedzi w jednoelementowym wrapperze (np. div > button), wejdź na bezpośrednie dziecko wiersza
     while (tile.parentElement && bodyEl.contains(tile.parentElement) && tile.parentElement.children.length === 1) {
       tile = tile.parentElement;
     }

     const row = tile.parentElement;
     if (!row || !bodyEl.contains(row)) return;
     // Nie traktuj dużego kontenera naklejek / kategorii jako wiersza emotek
     if (row.querySelector("input, [role='tablist'], h1, h2, h3")) return;

     if (!rowCandidates.has(row)) rowCandidates.set(row, new Set());
     rowCandidates.get(row).add(tile);
   });

   let detectedCols = 0;
   rowCandidates.forEach((tileSet, row) => {
     const count = tileSet.size;
     if (count >= 7 && count <= 10 && count > detectedCols) {
       detectedCols = count;
     }
   });
   if (detectedCols < 8) detectedCols = 9;
   panelRoot.style.setProperty("--wak-ecols", String(detectedCols));

   rowCandidates.forEach((tileSet, row) => {
     const totalKids = row.children.length;
     // Wiersz emotek zawiera wyłącznie kafelki emotek (1..10 szt., np. 1 w "Ostatnie" albo 9 w "Buźki i osoby")
     if (totalKids >= 1 && totalKids <= 10 && tileSet.size >= Math.max(1, totalKids - 1)) {
       if (row.getAttribute("data-wak-emoji-gridrow") !== "1") {
         row.setAttribute("data-wak-emoji-gridrow", "1");
       }
     }
   });
 }

 // Układ wewnętrzny panelu emotek / GIF / naklejek: dolny pasek z przyciskiem GIF zawsze widoczny!
 function layoutEmojiInternals(panelRoot) {
   if (!panelRoot || !panelRoot.isConnected || panelRoot.hasAttribute("data-wak-xp")) return; // ułożony przez media-emoji-fix.js

   // 1. Znajdź dolny pasek przełączania (Emoji / GIF / Naklejki) po przycisku GIF
   const gifBtn = Array.from(panelRoot.querySelectorAll('button, [role="button"], [role="tab"]')).find(b => {
     const t = (b.textContent || "").trim().toUpperCase();
     const lbl = (b.getAttribute("aria-label") || b.title || "").toUpperCase();
     return t === "GIF" || /\bGIF/.test(lbl) || !!b.querySelector('[data-icon*="gif"]') || /\bgif/i.test(b.querySelector("svg title")?.textContent || "");
   });

   let stageRoot = panelRoot;

   if (gifBtn) {
     let bottomChild = gifBtn;
     let shell = gifBtn.parentElement;
     while (shell && shell !== panelRoot.parentElement && panelRoot.contains(shell)) {
       const visKids = Array.from(shell.children).filter(ch => {
         if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE" || String(ch.id).startsWith("wak-")) return false;
         return getComputedStyle(ch).display !== "none";
       });
       if (visKids.length >= 2) {
         const otherBig = visKids.some(k => k !== bottomChild && (k.querySelector('input, [role="tablist"], img') || k.getBoundingClientRect().height >= 60));
         const bottomSmall = bottomChild.getBoundingClientRect().height <= 76 && !bottomChild.querySelector("input");
         if (otherBig && bottomSmall) {
           // Oznacz wszystkie pojedyncze wrappery od panelRoot w dół do shell
           let p = shell.parentElement;
           while (p && p !== panelRoot && panelRoot.contains(p)) {
             if (p.getAttribute("data-wak-emoji-wrap") !== "1") p.setAttribute("data-wak-emoji-wrap", "1");
             p = p.parentElement;
           }
           if (shell.getAttribute("data-wak-emoji-shell") !== "1") shell.setAttribute("data-wak-emoji-shell", "1");
           if (bottomChild.getAttribute("data-wak-emoji-bottombar") !== "1") bottomChild.setAttribute("data-wak-emoji-bottombar", "1");

           const stages = visKids.filter(k => k !== bottomChild);
           stages.forEach(st => {
             if (st.getAttribute("data-wak-emoji-stage") !== "1") st.setAttribute("data-wak-emoji-stage", "1");
           });
           if (stages.length === 1) stageRoot = stages[0];
           break;
         }
       }
       if (shell === panelRoot) break;
       bottomChild = shell;
       shell = shell.parentElement;
     }
   }

   // 2. Wewnątrz wybranego widoku (Emotki / GIF / Naklejki) rozdziel górne paski od przewijalnej treści
   let cur = stageRoot;
   for (let depth = 0; depth < 6 && cur; depth++) {
     const visibleKids = Array.from(cur.children).filter(ch => {
       if (ch.tagName === "SCRIPT" || ch.tagName === "STYLE" || String(ch.id).startsWith("wak-")) return false;
       if (ch.getAttribute("data-wak-emoji-bottombar") === "1") return false;
       return getComputedStyle(ch).display !== "none";
     });
     if (visibleKids.length === 1) {
       const only = visibleKids[0];
       if (only.getAttribute("data-wak-emoji-wrap") !== "1") only.setAttribute("data-wak-emoji-wrap", "1");
       cur = only;
     } else if (visibleKids.length >= 2) {
       if (cur.getAttribute("data-wak-emoji-shell") !== "1") cur.setAttribute("data-wak-emoji-shell", "1");

       // Zidentyfikuj górne paski (zakładki kategorii, pasek wyszukiwania) — wszystko pozostałe to scrollowany body!
       let bodyAssigned = false;
       const barFlags = visibleKids.map(kid => {
         const hasSearch = !!kid.querySelector("input, textarea");
         const hasTablist = !!kid.querySelector('[role="tablist"]');
         const r = kid.getBoundingClientRect();
         const hasMediaGrid = kid.querySelectorAll('img.emoji, [data-emoji], img[src^="blob:"], img[src*="whatsapp"]').length >= 4;
         const isSmallBar = (hasSearch || hasTablist) && !hasMediaGrid && r.height <= 135;
         return isSmallBar;
       });

       visibleKids.forEach((kid, idx) => {
         if (barFlags[idx]) {
           if (kid.getAttribute("data-wak-emoji-bar") !== "1") {
             kid.setAttribute("data-wak-emoji-bar", "1");
             kid.removeAttribute("data-wak-emoji-body");
           }
         } else {
           bodyAssigned = true;
           if (kid.getAttribute("data-wak-emoji-body") !== "1") {
             kid.setAttribute("data-wak-emoji-body", "1");
             kid.removeAttribute("data-wak-emoji-bar");
           }
         }
       });

       // Gdyby wszystkie wyglądały na paski, ostatnie dziecko traktuj jako body
       if (!bodyAssigned && visibleKids.length > 0) {
         const last = visibleKids[visibleKids.length - 1];
         last.setAttribute("data-wak-emoji-body", "1");
         last.removeAttribute("data-wak-emoji-bar");
       }
       break;
     } else {
       break;
     }
   }

   // 3. Wyrównaj siatkę emotek (zero 1px po prawej)
   normalizeEmojiGrid(panelRoot);
 }

 function enforceEmojiStyles(el, emojiH, insideFooter) {
   if (!el) return;
   if (insideFooter) {
     removeInlineProps(el, EMOJI_PROPS);
     return;
   }
   setPropIfChanged(el, "position", "fixed");
   setPropIfChanged(el, "transform", "none");
   setPropIfChanged(el, "opacity", "1");
   setPropIfChanged(el, "left", "0px");
   setPropIfChanged(el, "right", "0px");
   setPropIfChanged(el, "top", "auto");
   setPropIfChanged(el, "bottom", "0px");
   setPropIfChanged(el, "width", "100vw");
   setPropIfChanged(el, "max-width", "100vw");
   setPropIfChanged(el, "height", `${emojiH}px`);
   setPropIfChanged(el, "max-height", `${emojiH}px`);
   setPropIfChanged(el, "z-index", "8800");
 }

 function markInsideFooterRows(footer, emojiPanel) {
   let splitParent = emojiPanel.parentElement;
   let panelBranch = emojiPanel;
   while (splitParent && splitParent !== document.body && footer.contains(splitParent)) {
     const otherHasInput = Array.from(splitParent.children).some(ch => {
       return ch !== panelBranch && !!ch.querySelector('div[contenteditable="true"], [data-testid="conversation-compose-box-input"]');
     });
     if (otherHasInput) {
       if (splitParent.getAttribute("data-wak-emoji-flex") !== "1") splitParent.setAttribute("data-wak-emoji-flex", "1");
       Array.from(splitParent.children).forEach(ch => {
         const val = ch === panelBranch ? "panel" : "compose";
         if (ch.getAttribute("data-wak-emoji-row") !== val) ch.setAttribute("data-wak-emoji-row", val);
       });
       return;
     }
     if (splitParent === footer) break;
     panelBranch = splitParent;
     splitParent = splitParent.parentElement;
   }
 }

 function cleanupEmojiElementNow(el) {
   if (!el) return;
   el.removeAttribute("data-wak-emoji-panel");
   el.removeAttribute("data-wak-emoji-closing");
   el.classList.remove("wak-emoji-panel");
   removeInlineProps(el, EMOJI_PROPS);
   el.style.removeProperty("visibility");
   el.style.removeProperty("pointer-events");
 }

 function clearEmojiMarks(hideDuringClose) {
   if (!hasEmojiMarks && !activeEmojiEl) return;
   hasEmojiMarks = false;
   emojiLockedAt = 0;

   const closingEl = activeEmojiEl;
   activeEmojiEl = null;

   if (closingEl) {
     if (hideDuringClose && closingEl.isConnected) {
       // Ukryj natychmiast w miejscu (bottom: 0) zamiast zdejmować style przed końcem animacji WA Web -> ZERO szarego błysku u góry!
       closingEl.setAttribute("data-wak-emoji-closing", "1");
       setPropIfChanged(closingEl, "opacity", "0");
       setPropIfChanged(closingEl, "visibility", "hidden");
       setPropIfChanged(closingEl, "pointer-events", "none");
       setTimeout(() => {
         if (closingEl !== activeEmojiEl) cleanupEmojiElementNow(closingEl);
       }, 320);
     } else {
       cleanupEmojiElementNow(closingEl);
     }
   }

   document.querySelectorAll(
     "[data-wak-emoji-wrap], [data-wak-emoji-shell], [data-wak-emoji-stage], [data-wak-emoji-bottombar], [data-wak-emoji-body], [data-wak-emoji-bar], [data-wak-emoji-row], [data-wak-emoji-flex], [data-wak-emoji-gridrow], [data-wak-emoji-widefix]"
   ).forEach(el => {
     [
       "data-wak-emoji-wrap", "data-wak-emoji-shell", "data-wak-emoji-stage",
       "data-wak-emoji-bottombar", "data-wak-emoji-body", "data-wak-emoji-bar",
       "data-wak-emoji-row", "data-wak-emoji-flex", "data-wak-emoji-gridrow",
       "data-wak-emoji-widefix"
     ].forEach(a => el.removeAttribute(a));
   });
   document.documentElement.classList.remove("wak-emoji-open", "wak-emoji-inside");
   lastEmojiScrollSig = "";

   const compose = getComposeBox();
   if (compose && Date.now() > emojiOpeningGuardUntil) {
     compose.removeAttribute("inputmode");
     delete compose.dataset.wakEmojiLock;
   }
 }

 function applyEmojiPanel(emojiPanel) {
   const footer = document.querySelector("#main footer");
   const emojiH = calcEmojiHeight();
   document.documentElement.style.setProperty("--wak-emoji-h", `${emojiH}px`);

   if (emojiPanel.getAttribute("data-wak-emoji-closing") === "1") {
     emojiPanel.removeAttribute("data-wak-emoji-closing");
     emojiPanel.style.removeProperty("visibility");
     emojiPanel.style.removeProperty("pointer-events");
   }

   if (activeEmojiEl !== emojiPanel) {
     if (activeEmojiEl) cleanupEmojiElementNow(activeEmojiEl);
     activeEmojiEl = emojiPanel;
     emojiLockedAt = Date.now();
   }
   hasEmojiMarks = true;

   if (emojiPanel.getAttribute("data-wak-emoji-panel") !== "1") emojiPanel.setAttribute("data-wak-emoji-panel", "1");
   if (!emojiPanel.classList.contains("wak-emoji-panel")) emojiPanel.classList.add("wak-emoji-panel");

   // Klawiatura NIE powinna wyskakiwać przy klikaniu emotek -> inputmode="none" na compose
   const compose = getComposeBox();
   if (compose && Date.now() > emojiSearchUserTappedUntil) {
     compose.setAttribute("inputmode", "none");
     compose.dataset.wakEmojiLock = "1";
   }

   lockEmojiSearchInputs(emojiPanel);

   const insideFooter = !!(footer && footer.contains(emojiPanel));
   document.documentElement.classList.add("wak-emoji-open");
   document.documentElement.classList.toggle("wak-emoji-inside", insideFooter);

   if (insideFooter && footer) markInsideFooterRows(footer, emojiPanel);
   enforceEmojiStyles(emojiPanel, emojiH, insideFooter);
   layoutEmojiInternals(emojiPanel);

   const sig = `${emojiH}:${insideFooter}`;
   if (sig !== lastEmojiScrollSig) {
     lastEmojiScrollSig = sig;
     scrollChatIfNearBottom();
   }
 }

 function cancelPendingEmojiOpen() {
   if (pendingEmojiTimer) { clearTimeout(pendingEmojiTimer); pendingEmojiTimer = 0; }
   if (pendingEmojiPoll) { clearInterval(pendingEmojiPoll); pendingEmojiPoll = 0; }
 }

 function openEmojiAfterKeyboardCloses(triggerBtn) {
   cancelPendingEmojiOpen();
   emojiOpeningGuardUntil = Date.now() + 1400;
   emojiOpenedUntil = Date.now() + 1400;

   const compose = getComposeBox();
   if (compose) {
     compose.setAttribute("inputmode", "none");
     compose.dataset.wakEmojiLock = "1";
     try { compose.blur(); } catch {}
   }

   const startTime = Date.now();
   let fired = false;

   const fireClick = () => {
     if (fired) return;
     fired = true;
     cancelPendingEmojiOpen();
     syncViewportHeight();

     emojiOpeningGuardUntil = Date.now() + 480;
     emojiOpenedUntil = Date.now() + 480;

     bypassEmojiClick = true;
     try {
       if (triggerBtn && triggerBtn.isConnected) triggerBtn.click();
     } finally {
       setTimeout(() => { bypassEmojiClick = false; }, 160);
     }
     [16, 60, 140, 260].forEach(ms => setTimeout(fixEmojiPanelAndKeyboard, ms));
   };

   const checkReady = () => {
     const h = getRealViewportHeight();
     const elapsed = Date.now() - startTime;
     const kbdClosed = maxViewportH <= 450 || h >= maxViewportH - 55;
     if ((kbdClosed && elapsed >= 80) || elapsed >= 460) {
       if (pendingEmojiPoll) { clearInterval(pendingEmojiPoll); pendingEmojiPoll = 0; }
       pendingEmojiTimer = setTimeout(fireClick, 70);
     }
   };

   pendingEmojiPoll = setInterval(checkReady, 25);
   checkReady();
 }

 function closeRealEmojiPanelSafely(refocusCompose) {
   if (!activeEmojiEl || !isRealEmojiPanel(activeEmojiEl)) {
     clearEmojiMarks(false);
     return false;
   }
   const closeBtn =
     document.querySelector('#main footer button[aria-expanded="true"]') ||
     document.querySelector('#main footer button[aria-label*="zamknij" i], #main footer button[aria-label*="close" i], #main footer button[aria-label*="klawiatur" i], #main footer button[aria-label*="keyboard" i]') ||
     Array.from(document.querySelectorAll('#main footer button, #main footer [role="button"]')).find(b => isEmojiTriggerBtn(b));

   if (closeBtn) {
     // Najpierw ukryj panel bez zdejmowania bottom:0 (zero szarego błysku!), potem kliknij przycisk zamknięcia
     clearEmojiMarks(true);
     bypassEmojiClick = true;
     try {
       closeBtn.click();
     } finally {
       setTimeout(() => { bypassEmojiClick = false; }, 120);
     }
     if (refocusCompose) {
       setTimeout(() => {
         const c = getComposeBox();
         if (c) {
           c.removeAttribute("inputmode");
           delete c.dataset.wakEmojiLock;
           try { c.focus(); } catch {}
         }
       }, 65);
     }
     [40, 140, 320].forEach(ms => setTimeout(fixEmojiPanelAndKeyboard, ms));
     return true;
   }
   return false;
 }

 function findEmojiSearchInputFromTarget(t, panelRoot) {
   if (!t || !panelRoot || !panelRoot.contains(t)) return null;
   const SEARCH_SEL = 'input, textarea, [contenteditable="true"], [role="textbox"]';
   if (t.matches && t.matches(SEARCH_SEL)) return t;
   let cur = t;
   for (let i = 0; i < 6 && cur && cur !== panelRoot; i++, cur = cur.parentElement) {
     const r = cur.getBoundingClientRect();
     if (r.height > 88) break;
     const inp = cur.querySelector(SEARCH_SEL);
     if (inp) return inp;
   }
   return null;
 }

 // --- Menu spinacza (prawdziwa siatka 3 kolumny — znajduje faktycznego rodzica 7 pozycji, nawet przez pośrednie divy!) ---
 function findAttachGridAndItems(container) {
   // 1. Zbierz konkretne elementy pozycji menu (li / menuitem / dropdown-item)
   let rawItems = Array.from(container.querySelectorAll('li, [role="menuitem"], [data-animate-dropdown-item="true"]')).filter(el => {
     if (el.tagName === "HR" || el.getAttribute("role") === "separator") return false;
     const txt = (el.textContent || "").trim();
     return txt.length > 0 && !!el.querySelector("svg, img, [data-icon]");
   });
   // Odfiltruj kontenery nadrzędne, jeśli jeden dopasowany element zawiera inny dopasowany
   rawItems = rawItems.filter(el => !rawItems.some(other => other !== el && el.contains(other)));

   // Fallback: znajdź po przyciskach z ikoną i nazwą z ATTACH_KEYWORDS
   if (rawItems.length < 3) {
     rawItems = Array.from(container.querySelectorAll('button, [role="button"], div')).filter(el => {
       const txt = (el.textContent || "").trim().toLowerCase();
       if (txt.length === 0 || txt.length > 36) return false;
       return !!el.querySelector("svg") && ATTACH_KEYWORDS.some(kw => txt.includes(kw));
     });
     rawItems = rawItems.filter(el => !rawItems.some(other => other !== el && el.contains(other)));
   }

   if (rawItems.length < 3) return null;

   // 2. Znajdź najniższego wspólnego rodzica, którego BEZPOŚREDNIE dzieci rozdzielają pozycje (min. 3 oddzielne dzieci)
   let gridEl = rawItems[0].parentElement;
   while (gridEl && gridEl !== document.body && container.contains(gridEl)) {
     const distinctDirectKids = new Set();
     rawItems.forEach(item => {
       let cur = item;
       while (cur && cur.parentElement && cur.parentElement !== gridEl) {
         cur = cur.parentElement;
       }
       if (cur && cur.parentElement === gridEl) distinctDirectKids.add(cur);
     });
     if (distinctDirectKids.size >= 3) {
       return { gridEl, items: Array.from(distinctDirectKids) };
     }
     if (gridEl === container) break;
     gridEl = gridEl.parentElement;
   }
   return null;
 }

 function findAttachMenu() {
   const candidates = new Set();
   document.querySelectorAll('[role="application"], [role="menu"], ul[role="menu"]').forEach(el => candidates.add(el));
   const firstDropItem = document.querySelector('[data-animate-dropdown-item="true"]');
   if (firstDropItem) {
     const box = firstDropItem.closest('ul, [role="application"], [role="menu"]') || firstDropItem.parentElement;
     if (box) candidates.add(box);
   }
   for (const el of candidates) {
     if (el.id === "main" || el.id === "app" || el.closest("#side") || el.closest('#main [role="row"]') || el.closest("#wak-bottom-nav") || el.closest('[data-wak-emoji-panel="1"]') || el.querySelector("#main")) continue;
     if (!looksLikeAttachMenu(el) || !isElActuallyVisible(el)) continue;
     const found = findAttachGridAndItems(el);
     if (found && found.items.length >= 3 && found.items.length <= 24) {
       return { root: climbFloatingRoot(el, true), gridEl: found.gridEl, items: found.items };
     }
   }
   return null;
 }

 function getAttachBottomOffset() {
   const footer = document.querySelector("#main footer");
   const vh = getRealViewportHeight();
   if (!footer) return 70;
   return Math.max(64, Math.round(vh - footer.getBoundingClientRect().top + 8));
 }

 function neutralizeAttachPortalAncestors(el) {
   let p = el ? el.parentElement : null;
   while (p && p !== document.body && p.id !== "app") {
     if (p.id === "main" || p.id === "side" || p.querySelector("#main") || p.querySelector("#side")) break;
     const cs = getComputedStyle(p);
     const hasTransform = cs.transform && cs.transform !== "none";
     const hasOffset = (cs.position === "fixed" || cs.position === "absolute") && (parseFloat(cs.left) || 0) !== 0;
     if (hasTransform || hasOffset) {
       if (p.getAttribute("data-wak-attach-portal") !== "1") {
         p.setAttribute("data-wak-attach-portal", "1");
       }
       setPropIfChanged(p, "transform", "none");
       setPropIfChanged(p, "left", "0px");
       setPropIfChanged(p, "top", "0px");
       setPropIfChanged(p, "right", "auto");
       setPropIfChanged(p, "bottom", "auto");
     }
     p = p.parentElement;
   }
 }

 function enforceAttachStyles(el, bottomGap) {
   if (!el) return;
   neutralizeAttachPortalAncestors(el);
   const vw = window.innerWidth || document.documentElement.clientWidth || 384;
   const targetW = Math.max(240, vw - 20);

   setPropIfChanged(el, "position", "fixed");
   setPropIfChanged(el, "transform", "none");
   setPropIfChanged(el, "margin", "0px");
   setPropIfChanged(el, "left", "10px");
   setPropIfChanged(el, "right", "auto");
   setPropIfChanged(el, "top", "auto");
   setPropIfChanged(el, "bottom", `${bottomGap}px`);
   setPropIfChanged(el, "width", `${targetW}px`);
   setPropIfChanged(el, "max-width", `${targetW}px`);
   setPropIfChanged(el, "z-index", "8860");

   // Dodatkowa korekta geometryczna na wypadek kontenera zawierającego (np. filter/perspective)
   const rect = el.getBoundingClientRect();
   if (Math.abs(rect.left - 10) > 2) {
     const compensatedLeft = Math.round(10 - (rect.left - 10));
     setPropIfChanged(el, "left", `${compensatedLeft}px`);
   }
 }

 function cleanupAttachElementNow(el) {
   if (!el) return;
   el.removeAttribute("data-wak-attach-menu");
   el.removeAttribute("data-wak-attach-closing");
   removeInlineProps(el, ATTACH_PROPS);
   el.style.removeProperty("margin");
   el.style.removeProperty("opacity");
   el.style.removeProperty("visibility");
   el.style.removeProperty("pointer-events");
 }

 function clearAttachMarks(hideDuringClose) {
   if (!hasAttachMarks && !activeAttachEl) return;
   hasAttachMarks = false;
   const closingEl = activeAttachEl;
   activeAttachEl = null;

   if (closingEl) {
     if (hideDuringClose && closingEl.isConnected) {
       closingEl.setAttribute("data-wak-attach-closing", "1");
       setPropIfChanged(closingEl, "opacity", "0");
       setPropIfChanged(closingEl, "visibility", "hidden");
       setPropIfChanged(closingEl, "pointer-events", "none");
       setTimeout(() => {
         if (closingEl !== activeAttachEl) cleanupAttachElementNow(closingEl);
       }, 280);
     } else {
       cleanupAttachElementNow(closingEl);
     }
   }

   document.querySelectorAll("[data-wak-attach-portal]").forEach(el => {
     el.removeAttribute("data-wak-attach-portal");
     ["transform", "left", "top", "right", "bottom"].forEach(prop => el.style.removeProperty(prop));
   });
   document.querySelectorAll("[data-wak-attach-pass], [data-wak-attach-grid], [data-wak-attach-item], [data-wak-attach-inner], [data-wak-attach-icon]").forEach(el => {
     ["data-wak-attach-pass", "data-wak-attach-grid", "data-wak-attach-item", "data-wak-attach-inner", "data-wak-attach-icon"].forEach(a => el.removeAttribute(a));
   });
 }

 function applyAttachLayout(attach, attachBottom) {
   if (activeAttachEl && activeAttachEl !== attach.root) clearAttachMarks(false);
   activeAttachEl = attach.root;
   hasAttachMarks = true;
   attach.root.removeAttribute("data-wak-attach-closing");
   attach.root.style.removeProperty("opacity");
   attach.root.style.removeProperty("visibility");
   attach.root.style.removeProperty("pointer-events");
   attach.root.setAttribute("data-wak-attach-menu", "1");
   attach.root.classList.remove("wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit");
   enforceAttachStyles(attach.root, attachBottom);

   // Przepuść przezroczysto i na 100% szerokości wszystkie pośrednie wrappery między root a faktyczną siatką
   let p = attach.gridEl.parentElement;
   while (p && p !== attach.root && attach.root.contains(p)) {
     if (p.getAttribute("data-wak-attach-pass") !== "1") p.setAttribute("data-wak-attach-pass", "1");
     p = p.parentElement;
   }

   const gridEl = attach.gridEl;
   if (gridEl.getAttribute("data-wak-attach-grid") !== "1") gridEl.setAttribute("data-wak-attach-grid", "1");

   attach.items.forEach(item => {
     if (item.getAttribute("data-wak-attach-item") !== "1") item.setAttribute("data-wak-attach-item", "1");

     const svg = item.querySelector("svg");
     if (svg) {
       // Zaznacz kontener ikony (bez tekstu) oraz wspólny kontener ikony+tekstu (żeby ustawić kolumnę)
       let iconWrap = svg.parentElement;
       let innerRow = null;
       while (iconWrap && iconWrap !== item) {
         const hasText = (iconWrap.textContent || "").trim().length > 0;
         if (hasText) {
           innerRow = iconWrap;
           break;
         }
         const next = iconWrap.parentElement;
         if (next && next !== item && (next.textContent || "").trim().length === 0) {
           iconWrap = next;
         } else {
           if (next && next !== item) innerRow = next;
           break;
         }
       }
       if (iconWrap && iconWrap !== item && (iconWrap.textContent || "").trim().length === 0) {
         if (iconWrap.getAttribute("data-wak-attach-icon") !== "1") iconWrap.setAttribute("data-wak-attach-icon", "1");
       }
       if (innerRow && innerRow !== item) {
         if (innerRow.getAttribute("data-wak-attach-inner") !== "1") innerRow.setAttribute("data-wak-attach-inner", "1");
       }
     }
   });
 }

 function syncAttachMenu() {
   const attachBottom = getAttachBottomOffset();
   document.documentElement.style.setProperty("--wak-attach-bottom", `${attachBottom}px`);

   if (activeAttachEl && isElActuallyVisible(activeAttachEl) && looksLikeAttachMenu(activeAttachEl)) {
     enforceAttachStyles(activeAttachEl, attachBottom);
     // Jeśli nowe elementy dopiero się wyrenderowały po klatce startowej -> przelicz siatkę
     if (!activeAttachEl.querySelector('[data-wak-attach-grid="1"]') || activeAttachEl.querySelectorAll('[data-wak-attach-item="1"]').length < 3) {
       const found = findAttachGridAndItems(activeAttachEl);
       if (found) applyAttachLayout({ root: activeAttachEl, gridEl: found.gridEl, items: found.items }, attachBottom);
     }
     return;
   }

   const attach = findAttachMenu();
   if (attach) {
     applyAttachLayout(attach, attachBottom);
   } else if (hasAttachMarks || activeAttachEl) {
     clearAttachMarks(true);
   }
 }

 // Spinacz przy otwartej klawiaturze: klawiatura się chowa, strona zmienia wysokość, a WhatsApp zamyka wtedy swoje okienka.
 // Menu znikało, zanim było je widać. Wyłączamy to zamykanie tylko temu jednemu menu (tak samo jak panelowi emotek w media-emoji-fix).
 // Zmierzone na telefonie: menu dostaje kursor 70 ms po dotknięciu, wysokość zmienia się po 154 ms, a WhatsApp zgłasza menu jako pusty element.
 // Druga przyczyna: schowana klawiatura przesuwa rozmowę, a WhatsApp zamyka menu przy każdym przewinięciu poza nim.
 let attachTouchedAt = -9999, headerTouched = false, attachOpenMenu = null, heightChangedAt = -9999;
 function keepAttachOnResize(menu) {
   try {
     const uim = Object.values(window.require("WAWebUim")).find(x => x?.Manager);
     const walk = item => {
       const node = item.getNode?.();
       if (node && item.dismissOnWindowResize && (node.contains(menu) || !node.textContent)) item.dismissOnWindowResize = false;
       for (const child of item.children || []) walk(child);
     };
     walk(uim.Manager.root);
   } catch (_) {} // strona zmieniła budowę: zostaje po staremu
 }
 window.addEventListener("click", e => {
   // Menu ⋮ w nagłówku czatu znikało przy klawiaturze tak samo jak menu spinacza.
   const button = e.target?.closest?.('#main footer button, #main footer [role="button"], #main header button, #main header [role="button"]');
   if (button) { attachTouchedAt = performance.now(); headerTouched = !!button.closest("header"); }
 }, true);
 window.addEventListener("focusin", e => {
   if (performance.now() - attachTouchedAt > 1500) return;
   const menu = e.target?.closest?.('[role="menu"], [role="application"], ul');
   if (!menu || menu.closest("#main, #side")) return;
   if (!looksLikeAttachMenu(menu) && !(headerTouched && menu.querySelectorAll('[role="menuitem"]').length >= 3)) return;
   attachOpenMenu = menu;
   keepAttachOnResize(menu);
   // Menu zgłasza się tuż po kursorze, w tym samym kroku. Zegar bywał spóźniony: klawiatura potrafi schować się wcześniej.
   queueMicrotask(() => keepAttachOnResize(menu));
 }, true);
 window.addEventListener("resize", () => { heightChangedAt = performance.now(); }, true);
 window.addEventListener("scroll", e => {
   if (!attachOpenMenu) return;
   const now = performance.now();
   if (!attachOpenMenu.isConnected || now - attachTouchedAt > 2500) { attachOpenMenu = null; return; }
   if (now - heightChangedAt < 600 && !attachOpenMenu.contains(e.target)) e.stopImmediatePropagation();
 }, true);

 // --- Menu kontekstowe wiadomości + pasek reakcji ---
 function findContextMenu() {
   const candidates = new Set();
   document.querySelectorAll('[role="menu"], ul, [role="application"]').forEach(el => candidates.add(el));
   const dropItem = document.querySelector('[data-animate-dropdown-item="true"]');
   if (dropItem) {
     const box = dropItem.closest('ul, [role="menu"], [role="application"]') || dropItem.parentElement;
     if (box) candidates.add(box);
   }
   for (const el of candidates) {
     if (el.closest('[data-wak-emoji-panel="1"], [data-wak-attach-menu="1"]')) continue;
     if (!isElActuallyVisible(el) || !looksLikeContextMenu(el)) continue;
     const root = climbFloatingRoot(el, true);
     if (root && !root.querySelector("#main, #side") && root.getAttribute("data-wak-attach-menu") !== "1") return root;
     return el;
   }
   return null;
 }

 function findReactionBar(ctxMenuRoot) {
   const candidates = document.querySelectorAll('div[role="dialog"], div[role="toolbar"], div[role="application"], div[tabindex="-1"], div[aria-label*="reakcj" i], div[aria-label*="react" i]');
   for (const el of candidates) {
     if (el.closest('[data-wak-emoji-panel="1"], [data-wak-attach-menu="1"]')) continue;
     if (ctxMenuRoot && (el === ctxMenuRoot || ctxMenuRoot.contains(el))) continue;
     if (!isElActuallyVisible(el) || !looksLikeReactionBar(el)) continue;
     const root = climbFloatingRoot(el, true);
     if (ctxMenuRoot && root === ctxMenuRoot) return null;
     if (!root.querySelector("#main, #side") && root.getBoundingClientRect().height <= 145) return root;
     return el;
   }
   const thumb = document.querySelector('img[alt="👍"], img[data-plain-text="👍"], button[aria-label*="reakcj" i], [role="button"][aria-label*="react" i]');
   if (thumb && !thumb.closest("#side") && !thumb.closest('#main [role="row"]') && !thumb.closest('[data-wak-emoji-panel="1"]') && !thumb.closest("#wak-bottom-nav")) {
     let cur = thumb.parentElement;
     for (let i = 0; i < 6 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
       if (cur.id === "main" || (ctxMenuRoot && (cur === ctxMenuRoot || ctxMenuRoot.contains(cur)))) break;
       if (isElActuallyVisible(cur) && looksLikeReactionBar(cur)) {
         const root = climbFloatingRoot(cur, true);
         if (ctxMenuRoot && root === ctxMenuRoot) return null;
         return root.getBoundingClientRect().height <= 145 ? root : cur;
       }
     }
   }
   return null;
 }

 function markReactionRowInside(reactBar) {
   const btns = Array.from(reactBar.querySelectorAll('button, [role="button"]'));
   if (btns.length >= 4 && btns[0].parentElement && reactBar.contains(btns[0].parentElement)) {
     btns[0].parentElement.setAttribute("data-wak-react-row", "1");
   }
 }

 function clearCtxMarks() {
   if (activeCtxMenuEl) {
     activeCtxMenuEl.removeAttribute("data-wak-ctx-menu");
     removeInlineProps(activeCtxMenuEl, CTX_PROPS);
     activeCtxMenuEl = null;
   }
   if (activeReactBarEl) {
     activeReactBarEl.removeAttribute("data-wak-react-bar");
     activeReactBarEl.querySelectorAll("[data-wak-react-row]").forEach(r => r.removeAttribute("data-wak-react-row"));
     removeInlineProps(activeReactBarEl, CTX_PROPS);
     activeReactBarEl = null;
   }
   if (ctxMenuWatcher) {
     clearInterval(ctxMenuWatcher);
     ctxMenuWatcher = 0;
   }
 }

 function positionCtxAndReactions() {
   const ctxMenu = findContextMenu();
   const reactBar = findReactionBar(ctxMenu);

   if (!ctxMenu && !reactBar) {
     if (activeCtxMenuEl || activeReactBarEl) clearCtxMarks();
     return;
   }

   const vw = window.innerWidth || 400;
   const vh = getRealViewportHeight();
   const header = document.querySelector("#main header");
   const footer = document.querySelector("#main footer");
   const headerBottom = header ? Math.max(48, Math.round(header.getBoundingClientRect().bottom)) : 56;
   const footerTop = footer ? Math.min(vh - 48, Math.round(footer.getBoundingClientRect().top)) : vh - 64;

   const reactH = reactBar ? Math.min(64, Math.max(42, Math.round(reactBar.getBoundingClientRect().height || 48))) : 0;
   const gap = reactBar && ctxMenu ? 8 : 0;

   let targetMenuTop = Math.round(headerBottom + 8 + reactH + gap);

   if (ctxMenu) {
     const safeTop = headerBottom + 8 + reactH + gap;
     const safeBottom = Math.max(safeTop + 140, footerTop - 8);
     const maxMenuH = Math.max(140, safeBottom - safeTop);

     if (activeCtxMenuEl !== ctxMenu) {
       if (activeCtxMenuEl) {
         activeCtxMenuEl.removeAttribute("data-wak-ctx-menu");
         removeInlineProps(activeCtxMenuEl, CTX_PROPS);
       }
       activeCtxMenuEl = ctxMenu;
       ctxMenu.setAttribute("data-wak-ctx-menu", "1");
       ctxMenu.classList.remove("wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit");
       if (!resetScrolledMenus.has(ctxMenu)) {
         resetScrolledMenus.add(ctxMenu);
         requestAnimationFrame(() => { ctxMenu.scrollTop = 0; });
       }
     }

     const mr = ctxMenu.getBoundingClientRect();
     const menuW = Math.min(Math.max(210, Math.round(mr.width || 240)), vw - 20);
     const naturalMenuH = Math.max(mr.height || 0, ctxMenu.scrollHeight || 0);
     const targetMenuH = Math.min(naturalMenuH > 80 ? naturalMenuH : maxMenuH, maxMenuH);

     targetMenuTop = Math.round(Math.max(safeTop, Math.min(mr.top, safeBottom - targetMenuH)));
     if (targetMenuTop + targetMenuH > safeBottom) {
       targetMenuTop = Math.max(safeTop, Math.round(safeBottom - targetMenuH));
     }
     const targetMenuLeft = Math.max(10, Math.min(Math.round(mr.left), vw - menuW - 10));

     setPropIfChanged(ctxMenu, "position", "fixed");
     setPropIfChanged(ctxMenu, "transform", "none");
     setPropIfChanged(ctxMenu, "left", `${targetMenuLeft}px`);
     setPropIfChanged(ctxMenu, "right", "auto");
     setPropIfChanged(ctxMenu, "top", `${targetMenuTop}px`);
     setPropIfChanged(ctxMenu, "bottom", "auto");
     setPropIfChanged(ctxMenu, "max-width", `${vw - 20}px`);
     setPropIfChanged(ctxMenu, "max-height", `${maxMenuH}px`);
     setPropIfChanged(ctxMenu, "overflow-y", "auto");
     setPropIfChanged(ctxMenu, "overflow-x", "hidden");
     setPropIfChanged(ctxMenu, "z-index", "10000");
   } else if (activeCtxMenuEl) {
     activeCtxMenuEl.removeAttribute("data-wak-ctx-menu");
     removeInlineProps(activeCtxMenuEl, CTX_PROPS);
     activeCtxMenuEl = null;
   }

   if (reactBar) {
     if (activeReactBarEl !== reactBar) {
       if (activeReactBarEl) {
         activeReactBarEl.removeAttribute("data-wak-react-bar");
         removeInlineProps(activeReactBarEl, CTX_PROPS);
       }
       activeReactBarEl = reactBar;
       reactBar.setAttribute("data-wak-react-bar", "1");
       reactBar.classList.remove("wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit");
       if (reactBar.parentElement && reactBar.parentElement.classList.contains("wak-modal-backdrop")) {
         reactBar.parentElement.classList.remove("wak-modal-backdrop");
       }
     }
     markReactionRowInside(reactBar);

     const rr = reactBar.getBoundingClientRect();
     const reactW = Math.min(Math.max(220, Math.round(rr.width || 300)), vw - 16);
     const reactTop = ctxMenu
       ? Math.max(headerBottom + 6, targetMenuTop - reactH - gap)
       : Math.max(headerBottom + 6, Math.min(Math.round(rr.top), footerTop - reactH - 8));
     const reactLeft = Math.max(8, Math.min(Math.round((vw - reactW) / 2), vw - reactW - 8));

     setPropIfChanged(reactBar, "position", "fixed");
     setPropIfChanged(reactBar, "transform", "none");
     setPropIfChanged(reactBar, "width", "max-content");
     setPropIfChanged(reactBar, "max-width", `${vw - 16}px`);
     setPropIfChanged(reactBar, "left", `${reactLeft}px`);
     setPropIfChanged(reactBar, "right", "auto");
     setPropIfChanged(reactBar, "top", `${reactTop}px`);
     setPropIfChanged(reactBar, "bottom", "auto");
     setPropIfChanged(reactBar, "z-index", "10005");
   } else if (activeReactBarEl) {
     activeReactBarEl.removeAttribute("data-wak-react-bar");
     removeInlineProps(activeReactBarEl, CTX_PROPS);
     activeReactBarEl = null;
   }

   if (!ctxMenuWatcher) {
     ctxMenuWatcher = setInterval(() => {
       if ((!activeCtxMenuEl || !isElActuallyVisible(activeCtxMenuEl)) && (!activeReactBarEl || !isElActuallyVisible(activeReactBarEl))) {
         clearCtxMarks();
         return;
       }
       positionCtxAndReactions();
     }, 140);
   }
 }

 // === GWARANCJA 1 KOLUMNY PRZEZ LCA (NIEZALEŻNIE OD LICZBY WRAPPERÓW W WHATSAPP WEB) ===
 function findLCA(a, b, stopEl) {
   if (!a || !b) return null;
   const ancestors = new Set();
   let cur = a;
   while (cur && cur !== document.body) {
     ancestors.add(cur);
     if (cur === stopEl) break;
     cur = cur.parentElement;
   }
   cur = b;
   while (cur && cur !== document.body) {
     if (ancestors.has(cur)) return cur;
     if (cur === stopEl) break;
     cur = cur.parentElement;
   }
   return null;
 }

 function enforceSingleColumnForChat(app, side, main) {
   if (!main) return;
   // 1. Rozdziel na najniższym wspólnym przodku #side i #main (zawsze ukrywa kolumnę #side!)
   if (side) {
     const lca = findLCA(side, main, app);
     if (lca && lca !== document.body && lca !== app) {
       const mainBranch = directChildOf(lca, main);
       if (mainBranch) {
         Array.from(lca.children).forEach(ch => {
           if (ch === curRailCol) return;
           if (!isElementVisibleByWA(ch)) return;
           if (ch.getAttribute("role") === "dialog" || ch.hasAttribute("data-animate-modal-backdrop")) return;
           if (ch === mainBranch) markFull(ch);
           else markHide(ch);
         });
       }
     }
   }
   // 2. Rozciągnij całą ścieżkę przodków od #main do #app i schowaj ewentualne sąsiednie placeholdery/#side
   let cur = main;
   let steps = 0;
   while (steps++ < 10 && cur && cur.parentElement && cur !== app && cur !== document.body) {
     const p = cur.parentElement;
     markFull(cur);
     if (p !== app && p !== document.body) {
       Array.from(p.children).forEach(sib => {
         if (sib === cur || sib === curRailCol) return;
         if (!isElementVisibleByWA(sib)) return;
         if (sib.getAttribute("role") === "dialog" || sib.hasAttribute("data-animate-modal-backdrop") || sib.hasAttribute("data-wak-media-editor")) return;
         if ((side && (sib === side || sib.contains(side))) || isLeafPlaceholder(sib)) {
           markHide(sib);
         }
       });
     }
     cur = p;
   }
 }

 function enforceSingleColumnForChatList(app, side, main) {
   if (!side) return;
   // Jeśli otwarty jest pod-ekran (np. Nowy czat / Zarchiwizowane z przyciskiem Wstecz), nie nadpisuj go
   if (document.documentElement.classList.contains("wak-drawer-open")) return;

   const vh = getRealViewportHeight();
   let cur = side;
   let steps = 0;
   while (steps++ < 10 && cur && cur.parentElement && cur !== app && cur !== document.body) {
     const p = cur.parentElement;
     markFull(cur);
     if (p !== app && p !== document.body) {
       const pcs = getComputedStyle(p);
       const isRowLike = (pcs.display.includes("flex") && pcs.flexDirection !== "column") || pcs.display.includes("grid");
       Array.from(p.children).forEach(sib => {
         if (sib === cur || sib === curRailCol) return;
         if (!isElementVisibleByWA(sib)) return;
         if (sib.tagName === "HEADER" || sib.tagName === "FOOTER" || sib.tagName === "NAV") return;
         if (sib.id === "wak-bottom-nav" || sib.id === "wak-fabs-wrap" || sib.id === "wak-calls-fab") return;
         if (sib.getAttribute("role") === "dialog" || sib.hasAttribute("data-animate-modal-backdrop") || sib.hasAttribute("data-wak-media-editor")) return;
         if (sib.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')) return;

         const containsMain = !!(main && (sib === main || sib.contains(main)));
         const isPh = isLeafPlaceholder(sib);
         const sr = sib.getBoundingClientRect();
         const isRightSplitCol = isRowLike && sr.height >= vh * 0.4 && sr.width >= 60 && !sib.querySelector("#side");

         if (containsMain || isPh || isRightSplitCol) {
           markHide(sib);
         }
       });
     }
     cur = p;
   }
 }

 // --- Ekran podglądu i wysyłania zdjęć / filmów / dokumentów (pełny ekran 100vw) ---
 const MEDIA_EDITOR_PROPS = ["position", "inset", "left", "top", "right", "bottom", "width", "max-width", "min-width", "height", "max-height", "margin", "transform", "z-index"];

 function isMediaEditorSendBtn(btn) {
   if (!btn || !btn.isConnected) return false;
   if (btn.closest("#main footer") || btn.closest("#side") || btn.closest("#wak-bottom-nav")) return false;
   const lbl = ((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")).toLowerCase();
   // Wyklucz przycisk "Wyślij dokument" z ekranu powitalnego!
   if (lbl.includes("dokument") || lbl.includes("document")) return false;
   return (
     lbl === "wyślij" ||
     lbl === "send" ||
     lbl.startsWith("wyślij ") && !lbl.includes("dokument") ||
     !!btn.querySelector('[data-icon="send"], [data-icon="wds-ic-send-filled"]')
   );
 }

 function hasMediaEditorCloseBtn(el) {
   return !!el.querySelector(
     '[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], button[aria-label*="Close" i], [role="button"][aria-label*="Zamknij" i], [role="button"][aria-label*="Close" i]'
   );
 }

 function looksLikeMediaSendEditor(el) {
   if (!el || !el.isConnected) return false;
   if (el.id === "app" || el.id === "side" || el.id === "main" || el === document.body) return false;
   if (el.querySelector("#side") || el.querySelector("#main")) return false;
   if (!isElActuallyVisible(el)) return false;
   if (isLeafPlaceholder(el)) return false;
   if (el.getAttribute("data-animate-modal-popup") === "true" && !el.querySelector("video, canvas, [data-icon*='crop'], [data-icon*='rotate'], [data-icon*='hd']")) {
     return false;
   }

   const hasClose = hasMediaEditorCloseBtn(el);
   const sendBtns = Array.from(el.querySelectorAll('button, [role="button"]')).filter(isMediaEditorSendBtn);
   if (!hasClose || sendBtns.length === 0) return false;

   return !!el.querySelector('video, canvas, img, [contenteditable="true"], [role="textbox"], [data-icon*="crop"], [data-icon*="rotate"], [data-icon*="hd"]');
 }

 function findMediaSendEditor() {
   const allSendCandidates = document.querySelectorAll(
     '[data-icon="send"], [data-icon="wds-ic-send-filled"], button[aria-label="Wyślij" i], [role="button"][aria-label="Wyślij" i], button[aria-label="Send" i], [role="button"][aria-label="Send" i]'
   );
   for (const node of allSendCandidates) {
     const btn = node.closest('button, [role="button"]') || node;
     if (!isMediaEditorSendBtn(btn) || !isElActuallyVisible(btn)) continue;

     let cur = btn.parentElement;
     let best = null;
     while (cur && cur !== document.body && cur.id !== "app") {
       if (cur.id === "side" || cur.id === "main" || cur.querySelector("#side") || cur.querySelector("#main")) break;
       if (cur === curWorkspace || cur === curRailCol) break;
       if (looksLikeMediaSendEditor(cur)) best = cur;
       cur = cur.parentElement;
     }
     if (best) return best;
   }
   const explicit = document.querySelector('[data-testid*="media-editor"], [data-testid*="media-preview"], [data-animate-media-editor]');
   if (explicit && isElActuallyVisible(explicit) && !explicit.querySelector("#side, #main")) return explicit;
   return null;
 }

 function neutralizeMediaEditorAncestors(el) {
   let p = el ? el.parentElement : null;
   while (p && p !== document.body && p.id !== "app") {
     if (p.id === "main" || p.id === "side" || p.querySelector("#side")) break;
     const cs = getComputedStyle(p);
     const hasTransform = cs.transform && cs.transform !== "none";
     const hasOffset = (cs.position === "fixed" || cs.position === "absolute") && ((parseFloat(cs.left) || 0) !== 0 || (parseFloat(cs.top) || 0) !== 0);
     if (hasTransform || hasOffset) {
       if (p.getAttribute("data-wak-media-portal") !== "1") p.setAttribute("data-wak-media-portal", "1");
       setPropIfChanged(p, "transform", "none");
       setPropIfChanged(p, "left", "0px");
       setPropIfChanged(p, "top", "0px");
       setPropIfChanged(p, "right", "auto");
       setPropIfChanged(p, "bottom", "auto");
     }
     p = p.parentElement;
   }
 }

 function clearMediaEditorMarks() {
   if (!activeMediaEditorEl && !document.documentElement.classList.contains("wak-media-editor-open")) return;
   if (activeMediaEditorEl) {
     activeMediaEditorEl.removeAttribute("data-wak-media-editor");
     removeInlineProps(activeMediaEditorEl, MEDIA_EDITOR_PROPS);
     activeMediaEditorEl = null;
   }
   document.querySelectorAll("[data-wak-media-portal]").forEach(el => {
     el.removeAttribute("data-wak-media-portal");
     ["transform", "left", "top", "right", "bottom", "width", "max-width", "min-width", "margin"].forEach(prop => el.style.removeProperty(prop));
   });
   document.documentElement.classList.remove("wak-media-editor-open");
 }

 function syncMediaSendEditor() {
   const editor = (activeMediaEditorEl && looksLikeMediaSendEditor(activeMediaEditorEl))
     ? activeMediaEditorEl
     : findMediaSendEditor();

   if (!editor) {
     if (activeMediaEditorEl || document.documentElement.classList.contains("wak-media-editor-open")) {
       clearMediaEditorMarks();
     }
     return false;
   }

   if (activeMediaEditorEl && activeMediaEditorEl !== editor) clearMediaEditorMarks();
   activeMediaEditorEl = editor;
   editor.setAttribute("data-wak-media-editor", "1");
   editor.classList.remove("wak-modal-fit", "wak-modal-backdrop", "wak-menu-fit", "wak-pane-hide");
   document.documentElement.classList.add("wak-media-editor-open");

   neutralizeMediaEditorAncestors(editor);

   const vw = window.innerWidth || document.documentElement.clientWidth || 384;
   const vh = getRealViewportHeight();

   setPropIfChanged(editor, "position", "fixed");
   setPropIfChanged(editor, "transform", "none");
   setPropIfChanged(editor, "margin", "0px");
   setPropIfChanged(editor, "left", "0px");
   setPropIfChanged(editor, "top", "0px");
   setPropIfChanged(editor, "right", "0px");
   setPropIfChanged(editor, "bottom", "0px");
   setPropIfChanged(editor, "width", `${vw}px`);
   setPropIfChanged(editor, "max-width", `${vw}px`);
   setPropIfChanged(editor, "min-width", "0px");
   setPropIfChanged(editor, "height", `${vh}px`);
   setPropIfChanged(editor, "max-height", `${vh}px`);
   setPropIfChanged(editor, "z-index", "9500");

   const r = editor.getBoundingClientRect();
   if (Math.abs(r.left) > 2) {
     setPropIfChanged(editor, "left", `${Math.round(-r.left)}px`);
     setPropIfChanged(editor, "right", "auto");
   }
   if (Math.abs(r.top) > 2) {
     setPropIfChanged(editor, "top", `${Math.round(-r.top)}px`);
     setPropIfChanged(editor, "bottom", "auto");
   }
   editor.querySelectorAll("div").forEach(d => {
     const dr = d.getBoundingClientRect();
     if (dr.width > vw + 4) {
       setPropIfChanged(d, "width", "100%");
       setPropIfChanged(d, "max-width", "100%");
       setPropIfChanged(d, "min-width", "0px");
     }
   });
   return true;
 }

 function fixEmojiPanelAndKeyboard() {
   syncViewportHeight();
   syncMediaSendEditor();
   if (!isChatModeNow()) {
     clearEmojiMarks();
     clearAttachMarks();
     clearCtxMarks();
     return;
   }
   unlockMinHeights();
   syncSendButtonState();

   const emojiPanel = findEmojiPanel();
   if (emojiPanel) {
     applyEmojiPanel(emojiPanel);
   } else if (hasEmojiMarks || activeEmojiEl) {
     clearEmojiMarks();
   }

   syncAttachMenu();
   positionCtxAndReactions();
 }

 // === DOPASOWANIE MARGINESÓW WIADOMOŚCI I ROZMIARU PNG/ZDJĘĆ W CZACIE ===
 function polishChatMessages(main) {
 if (!main || mode !== "chat") return;
 const vw = window.innerWidth;
 if (vw < 150) return;

 const maxMediaW = Math.min(225, Math.round(vw * 0.60));
 const rows = main.querySelectorAll('[role="row"]');
 if (rows.length === 0) return;

 const selecting = document.documentElement.classList.contains("wak-mod-sel-open");
 let anc = rows[0].parentElement;
 for (let i = 0; i < 4 && anc && anc !== main && !selecting; i++) {
 const cs = getComputedStyle(anc);
 if (parseFloat(cs.paddingLeft) > 14 || parseFloat(cs.paddingRight) > 14) {
 anc.classList.add("wak-row-zero");
 }
 anc = anc.parentElement;
 }

 rows.forEach(row => {
 let appliedOuterTight = false;
 const queue = [[row, 0]];

 while (queue.length > 0) {
 const [el, depth] = queue.shift();
 if (depth > 0) {
 if (
 el.classList.contains("wa-bfx-bubble") ||
 el.classList.contains("wa-logger-box") ||
 el.hasAttribute("data-pre-plain-text")
 ) {
 continue;
 }
 const r = el.getBoundingClientRect();
 if (r.width >= vw * 0.84 && !hasVisibleBgColor(el)) {
 const cs = getComputedStyle(el);
 const pl = parseFloat(cs.paddingLeft) || 0;
 const pr = parseFloat(cs.paddingRight) || 0;
 if (!selecting && (pl > 14 || pr > 14)) {
 if (!appliedOuterTight) {
 el.classList.add("wak-row-tight");
 el.classList.remove("wak-row-zero");
 appliedOuterTight = true;
 } else {
 el.classList.add("wak-row-zero");
 el.classList.remove("wak-row-tight");
 }
 }
 } else if (r.width > 0 && r.width < vw * 0.84) {
 continue;
 }
 }

 if (depth < 4) {
 for (const ch of el.children) {
 if (ch.tagName === "DIV") queue.push([ch, depth + 1]);
 }
 }
 }

 const mediaNodes = row.querySelectorAll("img, video");
 mediaNodes.forEach(media => {
 if (media.closest(".wa-logger-box") || media.closest(".wa-bfx-quote") || media.closest('[data-testid="quoted-message"]')) {
 return;
 }
 if (media.tagName === "IMG") {
 if (isEmojiImg(media)) return;
 if (media.closest('[data-testid="sticker"], [aria-label*="naklejk" i], [aria-label*="sticker" i]')) return;
 }

 const mr = media.getBoundingClientRect();
 const rawW = Number(media.dataset.wakOrigW) || mr.width || media.naturalWidth || 0;
 const rawH = Number(media.dataset.wakOrigH) || mr.height || media.naturalHeight || 0;

 if (rawW < 95 && rawH < 95) return;

 if (!media.dataset.wakOrigW && mr.width > 0) media.dataset.wakOrigW = String(Math.round(mr.width));
 if (!media.dataset.wakOrigH && mr.height > 0) media.dataset.wakOrigH = String(Math.round(mr.height));

 media.classList.add("wak-media-el");

 let cur = media.parentElement;
 for (let step = 0; step < 6 && cur && cur !== row; step++) {
 if (cur.classList.contains("message-in") || cur.classList.contains("message-out") || cur.hasAttribute("data-id")) {
 break;
 }

 const inlineW = parseFloat(cur.style.width) || 0;
 const inlineH = parseFloat(cur.style.height) || 0;
 const cr = cur.getBoundingClientRect();

 const origW = Number(cur.dataset.wakOrigW) || (inlineW > 0 ? inlineW : cr.width);
 const origH = Number(cur.dataset.wakOrigH) || (inlineH > 0 ? inlineH : cr.height);

 if (origW > maxMediaW + 2 && origW < vw * 0.96) {
 if (!cur.dataset.wakOrigW) cur.dataset.wakOrigW = String(Math.round(origW));
 if (!cur.dataset.wakOrigH && origH > 0) cur.dataset.wakOrigH = String(Math.round(origH));

 const ratio = maxMediaW / origW;
 cur.style.setProperty("max-width", maxMediaW + "px", "important");

 if (inlineW > 0 || cur.dataset.wakScaledW === "1") {
 cur.dataset.wakScaledW = "1";
 cur.style.setProperty("width", maxMediaW + "px", "important");
 }
 if ((inlineH > 0 || cur.dataset.wakScaledH === "1") && origH > 40) {
 cur.dataset.wakScaledH = "1";
 const newH = Math.max(64, Math.min(300, Math.round(origH * ratio)));
 cur.style.setProperty("height", newH + "px", "important");
 }
 }
 cur = cur.parentElement;
 }
 });
 });
 }

 function compactChatHeader(header) {
 const title = header.querySelector("span[title]") ||
 Array.from(header.querySelectorAll('span[dir="auto"]')).find(s => !s.closest("#wak-back-btn"));
 if (!title) return;
 const icons = Array.from(header.querySelectorAll('button, [role="button"]')).filter(b =>
 !b.id.startsWith("wak-") && !b.contains(title) && !b.querySelector("img, button, [role=button]") &&
 !!b.querySelector("svg, [data-icon]") && b.getBoundingClientRect().width <= 76
 );
 const shown = icons.filter(b => !b.classList.contains("wak-hide-chat-search"));
 if (shown.length < 2) return;
 // Wspólny pojemnik ikon. Jeśli zawiera też nazwę, układ jest nieznany: nic nie zmieniaj.
 let box = shown[0].parentElement;
 while (box && box !== header && !icons.every(b => box.contains(b))) box = box.parentElement;
 if (!box || box === header || box.contains(title)) return;
 shown.forEach(b => {
 if (!b.classList.contains("wak-hdr-btn")) b.classList.add("wak-hdr-btn");
 });
 icons.forEach(b => {
 for (let el = b.parentElement; el; el = el.parentElement) {
 if (!el.classList.contains("wak-hdr-tight")) el.classList.add("wak-hdr-tight");
 if (el === box) break;
 }
 });
 const name = directChildOf(box.parentElement, title);
 if (name && !name.classList.contains("wak-hdr-name")) name.classList.add("wak-hdr-name");
if (name && name !== title) { giveNameRoom(header, title, name); widenName(header, title, name); }
}

/** Ucięta nazwa: zabiera puste miejsce między zdjęciem, nazwą i ikonkami, zmierzone na ekranie. */
function widenName(header, title, name) {
if (!title.offsetWidth || title.scrollWidth <= title.clientWidth + 1 || name.dataset.wakWide === "0") return;
const pic = header.querySelector("img");
let left = title;
while (pic && left.parentElement && left.parentElement !== header.parentElement && !left.parentElement.contains(pic)) left = left.parentElement;
const seen = b => b.id !== "wak-back-btn" && !b.contains(title) && !b.querySelector("img") && b.offsetWidth > 0 && b.offsetWidth <= 76;
const edge = () => Math.min(...Array.from(header.querySelectorAll('button, [role="button"]')).filter(seen).map(b => b.getBoundingClientRect().left).filter(x => x >= title.getBoundingClientRect().left + 20));
const old = [[left, "margin-left"], [name, "margin-right"]].map(([el, p]) => [el, p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]);
const t = title.getBoundingClientRect(), p = pic && pic.offsetWidth ? pic.getBoundingClientRect() : null, e = edge(), was = title.clientWidth;
const gapLeft = p && left !== title ? t.left - p.right : 0, gapRight = Number.isFinite(e) ? e - t.right : 0;
if (gapLeft <= 11 && gapRight <= 7) return;
const now = (el, prop) => parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0;
if (gapLeft > 11 && gapLeft < 60) left.style.setProperty("margin-left", (now(left, "margin-left") - (gapLeft - 8)).toFixed(1) + "px", "important");
if (gapRight > 7 && gapRight < 90) name.style.setProperty("margin-right", (now(name, "margin-right") - (gapRight - 4)).toFixed(1) + "px", "important");
const n = title.getBoundingClientRect(), q = p && pic.getBoundingClientRect(), f = edge();
if (title.clientWidth > was && (!p || (n.left >= q.right + 4 && Math.abs(q.width - p.width) < 1 && Math.abs(q.left - p.left) < 1)) && (!Number.isFinite(f) || (n.right <= f + 1 && Math.abs(f - e) < 1))) return;
for (const [el, prop, value, priority] of old) if (value) el.style.setProperty(prop, value, priority); else el.style.removeProperty(prop);
name.dataset.wakWide = "0"; // nieznany układ: zostaw, jak było
}

/** Puste miejsca obok zdjęcia i nazwy też oddają miejsce nazwie, o ile zdjęcie zostaje takie samo. */
function giveNameRoom(header, title, name) {
if (name.dataset.wakHdr === "0" || title.classList.contains("wak-hdr-text")) return;
if (!title.offsetWidth || !header.offsetHeight) return; // jeszcze niewidoczny, zmierz później
const pic = header.querySelector("img");
let text = name, side = null;
for (let el = title; pic && el && el !== header; el = el.parentElement) {
if (el.contains(pic)) break;
if (el.parentElement.contains(pic)) { text = el; side = directChildOf(el.parentElement, pic); break; }
}
for (let el = title; el; el = el.parentElement) { el.classList.add("wak-hdr-text"); if (el === text) break; }
if (!side || side === pic || !pic.offsetWidth) return;
const a = pic.getBoundingClientRect();
side.classList.add("wak-hdr-pic");
const b = pic.getBoundingClientRect(), t = title.getBoundingClientRect();
if (Math.abs(a.width - b.width) <= 1 && Math.abs(a.height - b.height) <= 1 && t.left >= b.right + 4) return;
name.dataset.wakHdr = "0"; // nieznany układ: zostaw, jak było
side.classList.remove("wak-hdr-pic");
header.querySelectorAll(".wak-hdr-text").forEach(el => el.classList.remove("wak-hdr-text"));
}

 function polishChatHeaderAndFooter(main) {
 if (!main) return;

 const header = main.querySelector("header");
 if (header) {
 if (!header.querySelector("#wak-back-btn")) {
 const btn = document.createElement("button");
 btn.id = "wak-back-btn";
 btn.type = "button";
 btn.innerHTML = ICONS.back;
 btn.setAttribute("aria-label", "Wróć do listy czatów");
 ["touchstart", "pointerdown", "mousedown"].forEach(ev => {
 btn.addEventListener(ev, e => e.stopPropagation(), true);
 });
 btn.addEventListener("click", e => {
 e.preventDefault();
 e.stopPropagation();
 exitChat();
 }, true);
 header.prepend(btn);
 }

 header.querySelectorAll('button, [role="button"]').forEach(b => {
 if (b.id === "wak-back-btn") return;
 const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
 const isSearch =
 lbl.includes("szukaj") ||
 lbl.includes("search") ||
 !!b.querySelector('[data-icon*="search"]');
 if (isSearch) b.classList.add("wak-hide-chat-search");
 });
 compactChatHeader(header);
 }

 const footer = main.querySelector("footer");
 if (footer) {
 const textbox = footer.querySelector('[contenteditable="true"], [role="textbox"]');
 if (textbox) {
 let pill = textbox.parentElement;
 for (let i = 0; i < 4 && pill && pill !== footer; i++) {
 const r = pill.getBoundingClientRect();
 if (r.height >= 34 && r.height <= 64 && r.width >= window.innerWidth * 0.48) {
 pill.classList.add("wak-compose-pill");
 break;
 }
 pill = pill.parentElement;
 }
 }

 footer.querySelectorAll(".wak-send-fab").forEach(el => el.classList.remove("wak-send-fab"));
 const rightBtns = Array.from(footer.querySelectorAll('button, [role="button"]')).filter(b => {
 const lbl = ((b.getAttribute("aria-label") || "") + " " + (b.title || "")).toLowerCase();
 return (
 lbl.includes("wyślij") ||
 lbl.includes("send") ||
 lbl.includes("głosow") ||
 lbl.includes("voice") ||
 !!b.querySelector('[data-icon="send"], [data-icon="wds-ic-send-filled"], [data-icon="ptt"], [data-icon="mic"]')
 );
 });
 if (rightBtns.length > 0) {
 rightBtns[rightBtns.length - 1].classList.add("wak-send-fab");
 }
 }
 }

 function polishChatListUI() {
 const topNewChat = findTopNewChatButton();
 if (topNewChat) topNewChat.classList.add("wak-hide-top-newchat");

 const side = document.getElementById("side");
 if (side) {
 side.querySelectorAll("div, a, button").forEach(el => {
 if (el.id === "side" || el.id === "pane-side" || el.contains(document.getElementById("pane-side"))) return;
 const r = el.getBoundingClientRect();
 if (r.height <= 0 || r.height > 120) return;
 const txt = (el.textContent || "").toLowerCase();
 if (
 (txt.includes("pobierz whatsapp dla") || txt.includes("get whatsapp for")) &&
 txt.length < 90
 ) {
 let banner = el;
 while (banner.parentElement && banner.parentElement !== side) {
 const pr = banner.parentElement.getBoundingClientRect();
 if (pr.height <= 120 && !banner.parentElement.contains(document.getElementById("pane-side"))) {
 banner = banner.parentElement;
 } else {
 break;
 }
 }
 banner.classList.add("wak-banner-hide");
 }
 });
 }
 }

 function expandNestedSplitAndDrawers(rootPane) {
 if (!rootPane) return;
 markFull(rootPane);
 if (activeTab === "calls" && isCallsActionPane(rootPane)) {
 polishCallsActionPane(rootPane);
 }

 let cur = rootPane;
 for (let depth = 0; depth < 7 && cur; depth++) {
 const kids = Array.from(cur.children).filter(c =>
 isElementVisibleByWA(c) &&
 c.tagName !== "HEADER" &&
 c.tagName !== "FOOTER" &&
 c.tagName !== "NAV" &&
 c.getAttribute("role") !== "dialog" &&
 !c.hasAttribute("data-animate-modal-backdrop") &&
 hasAnyContent(c)
 );

 const cs = getComputedStyle(cur);
 const isVerticalStack = cs.display.includes("flex") && cs.flexDirection === "column";

 if (kids.length === 1) {
 const only = kids[0];
 if ((only.tagName === "DIV" || only.tagName === "SPAN") && only.id !== "pane-side" && !isVerticalStack) {
 markFull(only);
 if (activeTab === "calls" && isCallsActionPane(only)) polishCallsActionPane(only);
 cur = only;
 continue;
 }
 break;
 }

 if (kids.length >= 2) {
 if (activeTab === "calls" && mode === "list") {
 const actionChild = kids.find(k => isCallsActionPane(k));
 const listChild = kids.find(k => k !== actionChild && !isLeafPlaceholder(k) && !k.querySelector("#side"));
 if (actionChild && listChild) {
 hasCallsSplit = true;
 const chosen = callsSubView === "actions" ? actionChild : listChild;
 kids.forEach(k => {
 if (k === chosen) markFull(k);
 else markHide(k);
 });
 if (chosen === actionChild) polishCallsActionPane(actionChild);
 cur = chosen;
 continue;
 }
 }

 const placeholders = kids.filter(k => isLeafPlaceholder(k));
 const realPanes = kids.filter(k => !isLeafPlaceholder(k));

 if (placeholders.length > 0 && realPanes.length > 0) {
 placeholders.forEach(p => markHide(p));
 if (realPanes.length === 1) {
 markFull(realPanes[0]);
 cur = realPanes[0];
 continue;
 }
 }

 const activePool = realPanes.length > 0 ? realPanes : kids;

 const sideChild = activePool.find(k => k.id === "side" || k.querySelector("#side"));
 const otherFullPanels = activePool.filter(k => {
 if (k === sideChild) return false;
 if (k.tagName === "HEADER" || k.tagName === "FOOTER") return false;
 const r = k.getBoundingClientRect();
 const kcs = getComputedStyle(k);
 return r.height >= window.innerHeight * 0.4 || kcs.position === "absolute";
 });

 if (sideChild && otherFullPanels.length > 0) {
 const backDrawer = otherFullPanels.find(k =>
 !!k.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')
 );
 if (backDrawer) {
 markHide(sideChild);
 otherFullPanels.forEach(o => { if (o !== backDrawer) markHide(o); });
 markFull(backDrawer);
 cur = backDrawer;
 continue;
 }
 if (activeTab !== "chats") {
 const tabPanel = otherFullPanels[otherFullPanels.length - 1];
 markHide(sideChild);
 otherFullPanels.forEach(o => { if (o !== tabPanel) markHide(o); });
 markFull(tabPanel);
 if (activeTab === "calls" && isCallsActionPane(tabPanel)) polishCallsActionPane(tabPanel);
 cur = tabPanel;
 continue;
 }
 }

 const isRowSplit = (cs.display.includes("flex") && cs.flexDirection !== "column") || cs.display.includes("grid");
 if (mode === "list" && isRowSplit && activePool.length === 2) {
 const r0 = activePool[0].getBoundingClientRect();
 const r1 = activePool[1].getBoundingClientRect();
 if (r0.height > window.innerHeight * 0.5 && r1.height > window.innerHeight * 0.5) {
 markFull(activePool[0]);
 markHide(activePool[1]);
 cur = activePool[0];
 continue;
 }
 }
 }
 break;
 }

 const drawerAnchors = rootPane.querySelectorAll(
 '[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]'
 );
 drawerAnchors.forEach(anchor => {
 if (anchor.closest("#main") || anchor.closest('[role="dialog"]')) return;
 let node = anchor.parentElement;
 while (node && node !== rootPane) {
 if (
 (node.tagName === "DIV" || node.tagName === "SPAN") &&
 !node.matches('header, footer, nav, button, [role="button"], [role="listitem"], [role="row"], [role="dialog"], [role="menu"]')
 ) {
 const ncs = getComputedStyle(node);
 const r = node.getBoundingClientRect();
 const isFullHeight = r.height >= window.innerHeight * 0.45;
 const isNarrowCap =
 (ncs.maxWidth && ncs.maxWidth.endsWith("%") && parseFloat(ncs.maxWidth) < 85) ||
 (ncs.flexBasis && ncs.flexBasis.endsWith("%") && parseFloat(ncs.flexBasis) < 85) ||
 (isFullHeight && r.width > 40 && r.width < window.innerWidth - 40);

 if (isFullHeight && (isNarrowCap || ncs.position === "absolute")) {
 markFull(node);
 }
 }
 node = node.parentElement;
 }
 });
 }

 function findStructure(app, side, main, railEl) {
 if (!railEl) return null;

 let outerRow = railEl.parentElement;
 while (outerRow && outerRow !== app) {
 const kids = Array.from(outerRow.children).filter(c => isElementVisibleByWA(c) && hasAnyContent(c));
 if (kids.length >= 2) {
 const hasOther = kids.some(c => c !== railEl && !c.contains(railEl));
 if (hasOther) break;
 }
 outerRow = outerRow.parentElement;
 }
 if (!outerRow || outerRow === app) return null;

 const railCol = directChildOf(outerRow, railEl);
 if (!railCol) return null;

 const otherTopKids = Array.from(outerRow.children).filter(c =>
 c !== railCol &&
 isElementVisibleByWA(c) &&
 c.getAttribute("role") !== "dialog" &&
 !c.hasAttribute("data-animate-modal-backdrop") &&
 hasAnyContent(c)
 );

 let workspaceRow = outerRow;
 if (otherTopKids.length === 1) {
 let ws = otherTopKids[0];
 ws.classList.add("wak-workspace");
 let guard = 0;
 while (guard++ < 6) {
 const sub = Array.from(ws.children).filter(c =>
 isElementVisibleByWA(c) &&
 c.getAttribute("role") !== "dialog" &&
 !c.hasAttribute("data-animate-modal-backdrop") &&
 hasAnyContent(c)
 );
 if (sub.length === 1 && (sub[0].tagName === "DIV" || sub[0].tagName === "SPAN") && !sub[0].id) {
 sub[0].classList.add("wak-workspace");
 ws = sub[0];
 } else {
 break;
 }
 }
 workspaceRow = ws;
 }

 return { outerRow, railCol, workspaceRow };
 }

 function fitModalsAndMenus() {
   syncViewportHeight();
   const vw = window.innerWidth;
   const vh = getRealViewportHeight();

   // Najpierw usuń stare wak-modal-backdrop/wak-modal-fit z elementów, które NIE są prawdziwymi modalami!
   document.querySelectorAll(".wak-modal-fit").forEach(el => {
     if (!isElActuallyVisible(el) || !isRealModalDialog(el)) {
       el.classList.remove("wak-modal-fit");
     }
   });
   document.querySelectorAll(".wak-modal-backdrop").forEach(el => {
     if (!el.hasAttribute("data-animate-modal-backdrop") && !el.querySelector(".wak-modal-fit")) {
       el.classList.remove("wak-modal-backdrop");
     }
   });

   // 1. Tylko prawdziwe modale (Edytuj, Usuń, Przekaż) — nigdy pasek reakcji ani menu wiadomości!
   const modals = new Set(document.querySelectorAll('[data-animate-modal-popup="true"], [role="dialog"]'));
   modals.forEach(modal => {
     if (!isElActuallyVisible(modal) || !isRealModalDialog(modal)) return;

     const innerPopup = modal.querySelector('[data-animate-modal-popup="true"]');
     if (innerPopup && innerPopup !== modal) {
       modal.classList.add("wak-modal-backdrop");
       innerPopup.classList.add("wak-modal-fit");
     } else {
       modal.classList.add("wak-modal-fit");
       let cur = modal.parentElement;
       for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
         const cs = getComputedStyle(cur);
         if (cur.hasAttribute("data-animate-modal-backdrop") || (cs.position === "fixed" && cur.getBoundingClientRect().width >= vw * 0.9 && cur.getBoundingClientRect().height >= vh * 0.9)) {
           cur.classList.add("wak-modal-backdrop");
           break;
         }
         cur = cur.parentElement;
       }
     }

     const targetBox = innerPopup || modal;
     targetBox.querySelectorAll("div").forEach(d => {
       const directBtns = Array.from(d.children).filter(ch => ch.matches('button, [role="button"]'));
       if (directBtns.length >= 2) d.classList.add("wak-modal-btns");
     });
   });

   // 2. Zaktualizuj panel emotek, spinacza i menu wiadomości/reakcji (osobna logika bez kolizji)
   fixEmojiPanelAndKeyboard();

   // 3. Pozostałe menu dropdown (np. ⋮ w czacie, ⋮ na liście czatów)
   const menus = new Set();

   function findFloatingMenuContainer(seed) {
     if (!seed || seed.closest("#side") || seed.closest("#main") || seed.closest("#wak-bottom-nav") || seed.closest('[data-animate-modal-popup="true"]')) return null;
     if (seed.closest('[data-wak-emoji-panel="1"], [data-wak-attach-menu="1"], [data-wak-ctx-menu="1"], [data-wak-react-bar="1"]')) return null;
     let best = null;
     let cur = seed;
     for (let i = 0; i < 8 && cur && cur !== document.body && cur.id !== "app"; i++, cur = cur.parentElement) {
       const cs = getComputedStyle(cur);
       if (cs.position === "fixed" || cs.position === "absolute") {
         const cr = cur.getBoundingClientRect();
         if (cr.width >= vw * 0.96 && cr.height >= vh * 0.92) break;
         best = cur;
       }
     }
     return best;
   }

   document.querySelectorAll('[role="menu"], [role="listbox"]').forEach(el => {
     if (el.closest('[data-wak-emoji-panel="1"], [data-wak-attach-menu="1"], [data-wak-ctx-menu="1"], [data-wak-react-bar="1"]')) return;
     // Lista w ustawieniach (np. Konto) ma rolę menu, ale jest zwykłą treścią panelu.
     if (isSettingsPageContent(el)) return;
     const box = findFloatingMenuContainer(el) || el;
     if (box && !box.closest("#side") && !box.closest("#main")) menus.add(box);
   });

   document.querySelectorAll('[data-animate-dropdown-item="true"], [role="menuitem"]').forEach(item => {
     if (isSettingsPageContent(item)) return;
     const box = findFloatingMenuContainer(item);
     if (box) menus.add(box);
   });

   menus.forEach(menu => {
     if (menu.classList.contains("wak-emoji-panel") || menu.querySelector(".wak-emoji-panel")) return;
     if (menu.hasAttribute("data-wak-attach-menu") || menu.hasAttribute("data-wak-ctx-menu") || menu.hasAttribute("data-wak-react-bar")) return;
     if (looksLikeAttachMenu(menu) || looksLikeContextMenu(menu) || looksLikeReactionBar(menu)) return;

     menu.classList.add("wak-menu-fit");
     const r = menu.getBoundingClientRect();
     if (r.width <= 0 || r.height <= 0) return;

     const realW = Math.min(Math.max(r.width, menu.offsetWidth || 0), vw - 16);
     const realH = Math.max(r.height, menu.offsetHeight || 0);
     const overflowsRight = r.right > vw - 8 || (r.left + realW) > vw - 8;
     const overflowsLeft = r.left < 8;
     const overflowsBottom = r.bottom > vh - 12;

     if (overflowsRight || overflowsLeft || overflowsBottom) {
       const targetLeft = Math.max(8, Math.min(r.left, vw - realW - 8));
       const maxTop = Math.max(8, vh - Math.min(realH, vh - 24) - 10);
       const targetTop = Math.max(8, Math.min(r.top, maxTop));
       const maxH = Math.max(160, vh - targetTop - 12);

       setPropIfChanged(menu, "position", "fixed");
       setPropIfChanged(menu, "transform", "none");
       setPropIfChanged(menu, "left", Math.round(targetLeft) + "px");
       setPropIfChanged(menu, "top", Math.round(targetTop) + "px");
       setPropIfChanged(menu, "right", "auto");
       setPropIfChanged(menu, "bottom", "auto");
       setPropIfChanged(menu, "max-width", (vw - 16) + "px");
       setPropIfChanged(menu, "max-height", Math.round(maxH) + "px");
       setPropIfChanged(menu, "overflow-y", "auto");
       setPropIfChanged(menu, "overflow-x", "hidden");
       setPropIfChanged(menu, "z-index", "9999");
     }
   });
 }

 function updateKeyboardState() {
   const h = getRealViewportHeight();
   if (h > maxViewportH) maxViewportH = h;
   const active = document.activeElement;
   const isTyping = !!(active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable) && active.getAttribute("inputmode") !== "none");
   const shrunk = maxViewportH > 400 && h < maxViewportH * 0.78;
   document.documentElement.classList.toggle("wak-kbd-open", shrunk || isTyping);
 }

 let layoutStale = true, lastLayoutAt = 0;
 function syncLayout() {
 if (Date.now() < flipPending) return; // za chwilę zrobi to samo płynne przejście
 layoutStale = false;
 lastLayoutAt = performance.now();
 ensureChromeMounted();
 syncOverlayState();
 updateKeyboardState();
 hasCallsSplit = false;

 const app = document.querySelector("#app");
 if (!app) return;

 const side = document.getElementById("side");
 const main = document.getElementById("main");
 const railEl = findRailEl(app, side, main);

 if (!railEl && !side) {
 hadMain = false;
 resetManaged();
 unlockDesktopMinWidths(app);
 setMode("login");
 fitModalsAndMenus();
 return;
 }

 curRailEl = railEl;
 railMap = mapRailButtons(curRailEl);
 reconcileActiveTab();
 const struct = findStructure(app, side, main, railEl);
 if (!struct) {
 fitModalsAndMenus();
 return;
 }

 const { outerRow, railCol, workspaceRow } = struct;

 outerRow.classList.add("wak-outer-row");
 railCol.classList.add("wak-rail-col");
 curRailCol = railCol;
 curWorkspace = workspaceRow;

 unlockAncestors(outerRow, app);
 unlockDesktopMinWidths(app);

 const cols = Array.from(workspaceRow.children).filter(c =>
 c !== railCol &&
 !c.hasAttribute("data-wak-call-root") &&
 isElementVisibleByWA(c) &&
 c.getAttribute("role") !== "dialog" &&
 !c.hasAttribute("data-animate-modal-backdrop") &&
 hasAnyContent(c)
 );

 const mainCol = main ? directChildOf(workspaceRow, main) : null;
 const sideCol = side ? directChildOf(workspaceRow, side) : null;

 if (main) polishChatHeaderAndFooter(main);

 let rightCol = null;
 if (main && (mode === "chat" || mode === "info")) {
 for (const c of cols) {
 if (c === mainCol || c === sideCol) continue;
 if (isRightDrawerCandidate(c, main)) {
 rightCol = c;
 break;
 }
 }
 }
 curRightCol = rightCol;

 // === DECYZJA O TRYBIE ===
 const curName = getChatName(main);
 const now = Date.now();

 if (rightCol) {
 setMode("info");
 } else if (mode === "info" && !rightCol) {
 setMode(main && mainCol ? "chat" : "list");
 } else if (mode === "login") {
 lastChatName = curName;
 setMode("list");
 } else if (mode === "list") {
 if (main && mainCol && now > exitCooldownUntil) {
 const freshlyMounted = !hadMain;
 const userClickedAndReady =
 now < userClickChatUntil && (!lastChatName || curName !== lastChatName || freshlyMounted);
 if (freshlyMounted || userClickedAndReady) {
 userClickChatUntil = 0;
 lastChatName = curName;
 if (slideTo("in", "chat")) return;
 setMode("chat");
 }
 }
 } else if (mode === "chat") {
 if (!main && !(activeMediaEditorEl && isElActuallyVisible(activeMediaEditorEl))) {
 setMode("list");
 } else if (curName) {
 lastChatName = curName;
 }
 }

 hadMain = !!(main && mainCol);

 // === APLIKOWANIE WIDOCZNOŚCI KOLUMN ===
 resetManaged();

 if (mode === "info" && rightCol) {
 document.documentElement.classList.remove("wak-drawer-open");
 cols.forEach(c => {
 if (c === rightCol) markFull(c);
 else markHide(c);
 });
 expandNestedSplitAndDrawers(rightCol);
 curWinner = rightCol;
 syncBottomNavUI();
 fitModalsAndMenus();
 return;
 }

 if (mode === "chat" && main) {
 document.documentElement.classList.remove("wak-drawer-open");
 if (mainCol) {
 cols.forEach(c => {
 if (c === mainCol) markFull(c);
 else markHide(c);
 });
 curWinner = mainCol;
 }
 enforceSingleColumnForChat(app, side, main);
 polishChatHeaderAndFooter(main); // dopiero teraz nagłówek ma swoją szerokość
 polishChatMessages(main);
 syncBottomNavUI();
 fitModalsAndMenus();
 return;
 }

 // === TRYB LISTY I ZAKŁADEK ===
 const nonMainCols = cols.filter(c => c !== mainCol);
 const leafPlaceholders = nonMainCols.filter(c => c !== sideCol && isLeafPlaceholder(c));
 const realCols = nonMainCols.filter(c => !leafPlaceholders.includes(c));

 let winner = null;

 if (activeTab === "calls") {
 const nonSide = realCols.filter(c => c !== sideCol);
 const callsActionsCol = nonSide.find(c => isCallsActionPane(c)) || cols.find(c => c !== sideCol && isCallsActionPane(c));
 const callsListCol = nonSide.find(c => c !== callsActionsCol);

 if (callsListCol && callsActionsCol) {
 hasCallsSplit = true;
 winner = callsSubView === "actions" ? callsActionsCol : callsListCol;
 } else if (callsListCol) {
 winner = callsListCol;
 } else if (callsActionsCol) {
 winner = callsActionsCol;
 } else if (realCols.length > 0) {
 winner = realCols[realCols.length - 1];
 } else if (nonMainCols.length > 0) {
 winner = nonMainCols[nonMainCols.length - 1];
 }
 } else if (activeTab !== "chats") {
 const nonSideReal = realCols.filter(c => c !== sideCol);
 if (nonSideReal.length > 0) {
 winner = nonSideReal[nonSideReal.length - 1];
 } else if (realCols.length > 0) {
 winner = realCols[realCols.length - 1];
 } else if (nonMainCols.length > 0) {
 winner = nonMainCols[nonMainCols.length - 1];
 }
 } else {
 const drawerCol = realCols.find(c =>
 c !== sideCol &&
 !!c.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]')
 );
 if (drawerCol) {
 winner = drawerCol;
 } else if (sideCol) {
 winner = sideCol;
 } else if (realCols.length > 0) {
 winner = realCols[realCols.length - 1];
 } else if (nonMainCols.length > 0) {
 winner = nonMainCols[0];
 }
 }

 if (winner) {
 cols.forEach(c => {
 if (c === winner) markFull(c);
 else markHide(c);
 });
 expandNestedSplitAndDrawers(winner);
 curWinner = winner;

 const hasSubDrawer =
 activeTab === "chats" &&
 !!winner.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]');
 document.documentElement.classList.toggle("wak-drawer-open", hasSubDrawer);

 if (activeTab === "chats" && !hasSubDrawer) {
 enforceSingleColumnForChatList(app, side, main);
 }
 } else if (activeTab === "chats" && side) {
 enforceSingleColumnForChatList(app, side, main);
 }

 syncBottomNavUI();
 polishChatListUI();
 fitModalsAndMenus();
 }

 function simulateHover(el, x, y) {
 if (lastHoveredBubble && lastHoveredBubble !== el && lastHoveredBubble.isConnected) {
 lastHoveredBubble.dispatchEvent(new MouseEvent("mouseleave", { bubbles: false, view: window }));
 lastHoveredBubble.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, view: window }));
 }
 lastHoveredBubble = el;
 const base = {
 bubbles: true,
 cancelable: true,
 view: window,
 clientX: x,
 clientY: y,
 screenX: x,
 screenY: y,
 button: 0,
 buttons: 0
 };
 el.dispatchEvent(new MouseEvent("mouseover", base));
 el.dispatchEvent(new MouseEvent("mouseenter", { ...base, bubbles: false }));
 el.dispatchEvent(new MouseEvent("mousemove", base));
 }

 // === 1. ZIELONY PRZYCISK WYŚLIJ (podkreślone słowa Samsung IME) ===
 ["touchstart", "pointerdown", "mousedown", "click"].forEach(evName => {
   window.addEventListener(evName, e => {
     if (!isChatModeNow()) return;
     const t = e.target;
     if (!t || !t.closest) return;
     const forceBtn = t.closest('#main footer [data-wak-force-send="1"]');
     if (!forceBtn) return;
     e.preventDefault();
     e.stopImmediatePropagation();
     if (evName === "touchstart" || evName === "click") forceSendMessage();
   }, { capture: true, passive: false });
 });

 // === 1b. KLAWIATURA ZOSTAJE PO WYSŁANIU ===
 // Dotknięcie Wyślij przenosi fokus na przycisk, a wtedy Android chowa klawiaturę. Zatrzymujemy go w polu.
 let composingWord = false, keepKbdUntil = 0, keepTurns = 0;
 document.addEventListener("compositionstart", e => { if (e.target === getComposeBox()) composingWord = true; }, true);
 document.addEventListener("compositionend", () => { composingWord = false; }, true);
 function refocusCompose(compose) {
   const focus = window.__wakMefOrigFocus || window.__wakNativeFocus || HTMLElement.prototype.focus;
   try { focus.call(compose, { preventScroll: true }); } catch {}
 }
 window.addEventListener("mousedown", e => {
   if (!isChatModeNow() || activeEmojiEl) return;
   const btn = e.target?.closest?.('#main footer button, #main footer [role="button"]');
   const compose = btn && getComposeBox();
   if (!compose || btn !== findRightActionBtn() || !isRealSendBtn(btn) || !hasComposeText() || !compose.contains(document.activeElement)) return;
   e.preventDefault();
   if (!isKeyboardOpenNow()) return;
   keepKbdUntil = Date.now() + 700;
   keepTurns = 0;
   if (!composingWord) return;
   // Zatwierdź podkreślone słowo, inaczej klawiatura dopisałaby je do następnej wiadomości.
   const sel = getSelection(), range = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
   try { compose.blur(); } catch {}
   refocusCompose(compose);
   if (range && compose.contains(range.startContainer)) { sel.removeAllRanges(); sel.addRange(range); }
 }, { capture: true, passive: false });
 document.addEventListener("focusout", e => {
   if (Date.now() > keepKbdUntil || e.target !== getComposeBox() || e.relatedTarget || ++keepTurns > 6) return; // dwa skrypty nie mogą przerzucać się kursorem bez końca
   queueMicrotask(() => {
     const compose = getComposeBox();
     if (compose && !activeEmojiEl && Date.now() <= keepKbdUntil && (!document.activeElement || document.activeElement === document.body)) refocusCompose(compose);
   });
 }, true);

 // === 2. OCHRONA PO DŁUGIM PRZYTRZYMANIU: podniesienie palca NIE może zamykać nowo otwartego menu/reakcji ===
 ["pointerdown", "mousedown", "mouseup", "pointerup"].forEach(evName => {
   window.addEventListener(evName, e => {
     if (!longPressSuppressPointer) return;
     e.preventDefault();
     e.stopImmediatePropagation();
   }, { capture: true, passive: false });
 });

 // === 3. KLIKNIĘCIA (buźka, wyszukiwarka emoji, lista czatów, menu) ===
 window.addEventListener("click", e => {
   if (longPressSuppressPointer || Date.now() < suppressNextClickUntil) {
     e.preventDefault();
     e.stopPropagation();
     return;
   }

   const target = e.target;
   if (!target || !target.closest) return;
   if (target.closest("#wak-bottom-nav") || target.closest("#wak-fabs-wrap") || target.closest("#wak-calls-fab")) return;

   // Tapnięcie w wyszukiwarkę emoji ("Szukaj emotikonów") — również na pigułce obok tekstu!
   if (activeEmojiEl && activeEmojiEl.contains(target)) {
     if (target.closest(".xp-find")) { // lupa: kursor stawia panel, tu tylko nie blokujemy pola
       emojiSearchUserTappedUntil = Date.now() + 15000;
       emojiOpeningGuardUntil = 0;
       emojiOpenedUntil = 0;
       return;
     }
     const searchInp = findEmojiSearchInputFromTarget(target, activeEmojiEl);
     if (searchInp) {
       emojiSearchUserTappedUntil = Date.now() + 15000;
       emojiOpeningGuardUntil = 0;
       emojiOpenedUntil = 0;
       searchInp.removeAttribute("inputmode");
       if (searchInp.tagName === "INPUT" || searchInp.tagName === "TEXTAREA") searchInp.readOnly = false;
       if (document.activeElement !== searchInp) {
         try { searchInp.focus(); } catch {}
       }
       return;
     }
     // Kliknięcie emotki, zakładki (Emoji/GIF/Naklejki) lub kategorii — utrzymaj inputmode="none" i odśwież układ!
     emojiSearchUserTappedUntil = 0;
     const compose = getComposeBox();
     if (compose) {
       compose.setAttribute("inputmode", "none");
       compose.dataset.wakEmojiLock = "1";
     }
     [30, 120, 260].forEach(ms => setTimeout(() => {
       if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
         layoutEmojiInternals(activeEmojiEl);
       }
       syncSendButtonState();
     }, ms));
     return;
   }

   // Kliknięcie ikonki buźki w stopce
   if (mode === "chat" && !bypassEmojiClick) {
     const footerBtn = target.closest('#main footer button, #main footer [role="button"]');
     if (footerBtn && isEmojiTriggerBtn(footerBtn)) {
       if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
         clearEmojiMarks(true);
         return;
       }
       if (isKeyboardOpenNow()) {
         e.preventDefault();
         e.stopImmediatePropagation();
         openEmojiAfterKeyboardCloses(footerBtn);
         return;
       }
       emojiOpeningGuardUntil = Date.now() + 480;
       emojiOpenedUntil = Date.now() + 480;
       const compose = getComposeBox();
       if (compose) {
         compose.setAttribute("inputmode", "none");
         compose.dataset.wakEmojiLock = "1";
       }
       [20, 80, 180, 320].forEach(ms => setTimeout(fixEmojiPanelAndKeyboard, ms));
       return;
     }
   }

   if (mode === "chat") {
     const msgRow = target.closest('#main [role="row"]');
     if (
       msgRow &&
       !target.closest('a, button, [role="button"], img, video, audio, [contenteditable="true"], [role="menu"], [role="dialog"]')
     ) {
       simulateHover(target, e.clientX || window.innerWidth / 2, e.clientY || window.innerHeight / 2);
     }
     setTimeout(fitModalsAndMenus, 40);
     setTimeout(fitModalsAndMenus, 150);
     setTimeout(fitModalsAndMenus, 300);
     return;
   }

   if (mode !== "list") return;

   if (target.closest('header, [contenteditable="true"], input, [role="tab"], [role="menu"]')) {
     setTimeout(syncLayout, 100);
     setTimeout(fitModalsAndMenus, 80);
     return;
   }

   if (target.closest('[aria-label*="Zarchiwizowane" i], [aria-label*="Archived" i]')) {
     setTimeout(syncLayout, 90);
     setTimeout(syncLayout, 280);
     return;
   }

   // W Połączeniach WhatsApp używa tego samego miejsca na historię rozmów: dotknięcie wpisu nie otwiera czatu.
   const inPaneSide = activeTab !== "calls" && target.closest("#pane-side");
   if (inPaneSide) {
     if (target.closest("button")) return;
     const row = target.closest('[role="listitem"], [role="row"], [role="gridcell"]');
     if (row) {
       const rowTxt = (row.textContent || "").trim().toLowerCase();
       if (rowTxt === "zarchiwizowane" || rowTxt === "archived") {
         setTimeout(syncLayout, 90);
         return;
       }
       userClickChatUntil = Date.now() + 2000;
       exitCooldownUntil = 0; // świadome dotknięcie; blokada jest tylko na samoczynny powrót do czatu
       const wanted = (row.querySelector("span[title]")?.getAttribute("title") || "").trim(), tapAt = Date.now(), tap = ++tapTurn;
       const show = () => {
         if (tap !== tapTurn || mode !== "list") return;
         const m = document.getElementById("main"), name = getChatName(m);
         // W tle zostaje poprzednia rozmowa: nie pokazuj jej, zanim strona nie wczyta dotkniętej.
         if (m && name && wanted && name !== wanted && name === lastChatName && Date.now() - tapAt < 900) { setTimeout(show, 30); return; }
         syncLayout();
         if (m && mode === "list" && Date.now() >= flipPending && Date.now() > exitCooldownUntil && !curRightCol) {
           lastChatName = name;
           if (slideTo("in", "chat")) return;
           setMode("chat");
           syncLayout();
         }
       };
       setTimeout(show, 110);
     }
     return;
   }

   if (activeTab === "calls") {
     setTimeout(syncLayout, 120);
     setTimeout(fitModalsAndMenus, 180);
     return;
   }

   const inListItem = target.closest('[role="listitem"], [role="row"]');
   if (inListItem && curWorkspace && curWorkspace.contains(inListItem)) {
     if (target.closest('button[aria-label*="Obserwuj" i], button[aria-label*="Follow" i]')) return;
     userClickChatUntil = Date.now() + 2000;
     setTimeout(syncLayout, 140);
     setTimeout(syncLayout, 360);
   }
 }, true);

 // === 4. DŁUGIE PRZYTRZYMANIE PALCEM = PRAWY PRZYCISK MYSZY (BEZ NATYCHMIASTOWEGO ZAMYKANIA!) ===
 let lpTimer = 0;
 let lpStartX = 0;
 let lpStartY = 0;
 let lpTarget = null;
 let lpRow = null;

 function cancelLongPress() {
   if (lpTimer) { clearTimeout(lpTimer); lpTimer = 0; }
   lpTarget = null;
   lpRow = null;
 }

 function releasePointerSuppressionSoon(delayMs) {
   if (longPressReleaseTimer) clearTimeout(longPressReleaseTimer);
   longPressReleaseTimer = setTimeout(() => {
     longPressSuppressPointer = false;
     longPressReleaseTimer = 0;
   }, delayMs);
 }

 function triggerContextMenuAt(el, row, x, y) {
   longPressSuppressPointer = true;
   if (longPressSafetyTimer) clearTimeout(longPressSafetyTimer);
   longPressSafetyTimer = setTimeout(() => { longPressSuppressPointer = false; }, 1200);
   suppressNextClickUntil = Date.now() + 700;

   try { if (navigator.vibrate) navigator.vibrate(25); } catch {}
   try {
     const sel = window.getSelection && window.getSelection();
     if (sel && sel.rangeCount > 0) sel.removeAllRanges();
   } catch {}

   simulateHover(el, x, y);

   el.dispatchEvent(new MouseEvent("contextmenu", {
     bubbles: true,
     cancelable: true,
     view: window,
     clientX: x,
     clientY: y,
     screenX: x,
     screenY: y,
     button: 2,
     buttons: 2
   }));

   // Poczekaj aż WA Web sam otworzy menu / reakcje — kliknij strzałkę "v" TYLKO jeśli nie otworzyło się NIC!
   setTimeout(() => {
     const ctxOpen = !!findContextMenu();
     const reactOpen = !!findReactionBar(null);
     const anyMenu = !!Array.from(document.querySelectorAll('[role="menu"], [data-animate-dropdown-item="true"]')).some(isElActuallyVisible);

     if (!ctxOpen && !reactOpen && !anyMenu && row && row.isConnected) {
       const arrow = row.querySelector('[data-icon*="down"], [data-icon*="chevron"], [aria-label*="Menu kontekstowe" i], [aria-label*="Context menu" i]');
       if (arrow) {
         (arrow.closest('button, [role="button"]') || arrow).click();
       }
     }
     positionCtxAndReactions();
     setTimeout(positionCtxAndReactions, 90);
     setTimeout(fitModalsAndMenus, 180);
   }, 240);
 }

 function isInsideVisibleOverlay(el) {
   let cur = el;
   while (cur && cur !== document.body) {
     if (cur.matches && cur.matches('[role="menu"], [role="dialog"], [data-wak-ctx-menu="1"], [data-wak-react-bar="1"], [data-wak-attach-menu="1"], [data-wak-emoji-panel="1"], .wak-emoji-panel')) {
       if (isElActuallyVisible(cur)) return true;
     }
     cur = cur.parentElement;
   }
   return false;
 }

 document.addEventListener("touchstart", e => {
   cancelLongPress();
   if (!e.touches || e.touches.length !== 1) return;
   const t = e.touches[0];
   const el = e.target;
   if (!el || !el.closest) return;

   // Tapnięcie w pole "Wpisz wiadomość" -> zamknij emotki i odblokuj klawiaturę
   const composeTap = el.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
   if (composeTap) {
     cancelPendingEmojiOpen();
     emojiSearchUserTappedUntil = Date.now() + 2000;
     composeTap.removeAttribute("inputmode");
     delete composeTap.dataset.wakEmojiLock;
     if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
       closeRealEmojiPanelSafely(true);
     }
     [60, 180, 320].forEach(ms => setTimeout(syncViewportHeight, ms));
     return;
   }

   // Tapnięcie wewnątrz panelu emotek/naklejek
   if (activeEmojiEl && activeEmojiEl.contains(el)) {
     const searchInp = findEmojiSearchInputFromTarget(el, activeEmojiEl);
     if (searchInp) {
       emojiSearchUserTappedUntil = Date.now() + 15000;
       emojiOpeningGuardUntil = 0;
       emojiOpenedUntil = 0;
       searchInp.removeAttribute("inputmode");
       if (searchInp.tagName === "INPUT" || searchInp.tagName === "TEXTAREA") searchInp.readOnly = false;
     } else {
       // Zwykła emotka / naklejka / kategoria -> zablokuj wyskakiwanie klawiatury na polu pisania!
       emojiSearchUserTappedUntil = 0;
       const compose = getComposeBox();
       if (compose) {
         compose.setAttribute("inputmode", "none");
         compose.dataset.wakEmojiLock = "1";
       }
     }
     return;
   }

   if (el.closest('header, footer, #wak-bottom-nav, #wak-fabs-wrap, #wak-calls-fab, [contenteditable="true"], input, textarea')) return;
   if (isInsideVisibleOverlay(el)) return;

   const msgRow = el.closest('#main [role="row"]');
   const listRow = el.closest('#pane-side [role="listitem"], #pane-side [role="row"]');
   const row = msgRow || listRow;
   if (!row) return;

   lpStartX = t.clientX;
   lpStartY = t.clientY;
   lpTarget = el;
   lpRow = row;

   lpTimer = setTimeout(() => {
     const targetEl = lpTarget;
     const targetRow = lpRow;
     cancelLongPress();
     if (targetEl && targetEl.isConnected) {
       triggerContextMenuAt(targetEl, targetRow, lpStartX, lpStartY);
     }
   }, 380);
 }, { passive: true, capture: true });

 document.addEventListener("touchmove", e => {
   if (!lpTimer || !e.touches || e.touches.length !== 1) return;
   const t = e.touches[0];
   if (Math.hypot(t.clientX - lpStartX, t.clientY - lpStartY) > 10) cancelLongPress();
 }, { passive: true, capture: true });

 document.addEventListener("touchend", () => {
   cancelLongPress();
   if (longPressSuppressPointer) releasePointerSuppressionSoon(160);
 }, { passive: true, capture: true });

 document.addEventListener("touchcancel", () => {
   cancelLongPress();
   if (longPressSuppressPointer) releasePointerSuppressionSoon(120);
 }, { passive: true, capture: true });

 // Natychmiastowa aktualizacja ikony Wyślij przy wpisywaniu (również IME)
 ["input", "compositionstart", "compositionupdate", "compositionend", "keyup"].forEach(evName => {
   document.addEventListener(evName, () => {
     if (isChatModeNow()) syncSendButtonState();
   }, true);
 });

 let scrollMsgTimer = 0;
 let emojiScrollRaf = 0;
 document.addEventListener("scroll", e => {
   if (mode !== "chat") return;
   const t = e.target;
   if (activeEmojiEl && t && (t === activeEmojiEl || activeEmojiEl.contains(t))) {
     if (!emojiScrollRaf) {
       emojiScrollRaf = requestAnimationFrame(() => {
         emojiScrollRaf = 0;
         if (activeEmojiEl && activeEmojiEl.isConnected) normalizeEmojiGrid(activeEmojiEl);
       });
     }
     return;
   }
   if (scrollMsgTimer) return;
   if (t && t.closest && t.closest("#main")) {
     scrollMsgTimer = setTimeout(() => {
       scrollMsgTimer = 0;
       const m = document.getElementById("main");
       if (m) polishChatMessages(m);
     }, 90);
   }
 }, true);

 if (window.visualViewport) {
   window.visualViewport.addEventListener("resize", () => {
     syncViewportHeight();
     updateKeyboardState();
     fitModalsAndMenus();
   }, { passive: true });
   window.visualViewport.addEventListener("scroll", syncViewportHeight, { passive: true });
 }

 window.addEventListener("resize", e => {
   syncViewportHeight();
   updateKeyboardState();
   // Podczas aktywnego wyszukiwania w panelu emotek/naklejek nie pozwól WA Web zamknąć panelu na resize z klawiatury!
   const activeEl = document.activeElement;
   const searchingInEmoji = !!(
     activeEmojiEl &&
     isRealEmojiPanel(activeEmojiEl) &&
     (Date.now() < emojiSearchUserTappedUntil || (activeEl && activeEmojiEl.contains(activeEl)))
   );
   if (searchingInEmoji) {
     emojiSearchUserTappedUntil = Math.max(emojiSearchUserTappedUntil, Date.now() + 8000);
     applyEmojiPanel(activeEmojiEl);
     try { e.stopImmediatePropagation(); } catch {}
     return;
   }
   fitModalsAndMenus();
   const m = document.getElementById("main");
   if (m && mode === "chat") polishChatMessages(m);
 }, true);

 window.addEventListener("orientationchange", () => {
   maxViewportH = 0;
   lastViewportH = 0;
   setTimeout(syncViewportHeight, 250);
 }, { passive: true });

 window.addEventListener("scroll", () => {
   if (isChatModeNow()) resetPageScroll();
 }, { passive: true });

 // Focusin: NIE wywołuj blur() na wyszukiwarce emoji (zamyka popover!) i NIE blokuj po tapnięciu!
 document.addEventListener("focusin", e => {
   const t = e.target;
   if (t && Date.now() > emojiSearchUserTappedUntil) {
     const inGuard = Date.now() < emojiOpeningGuardUntil || Date.now() < emojiOpenedUntil;
     const ep = findEmojiPanel();
     const isEmojiAutoFocus = inGuard && ((ep && ep.contains(t)) || !t.closest("#side"));
     if (isEmojiAutoFocus && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
       t.setAttribute("inputmode", "none");
       t.readOnly = true;
       return;
     }
     if (ep && ep.contains(t) && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) {
       // Użytkownik sam sfokusował pole wyszukiwania w panelu emotek/naklejek -> chroń panel przed zamknięciem na resize!
       emojiSearchUserTappedUntil = Date.now() + 15000;
       t.removeAttribute("inputmode");
       if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") t.readOnly = false;
     }
   }
   [50, 160, 320].forEach(ms => onceIn("in", ms, () => { syncViewportHeight(); updateKeyboardState(); }));
 }, true);

 // Najwyżej jeden zegar każdego rodzaju naraz. Kursor potrafi skoczyć tysiące razy na sekundę i zegary zatykały stronę.
 const waitingFor = new Set();
 function onceIn(kind, ms, run) {
   const key = kind + ms;
   if (waitingFor.has(key)) return;
   waitingFor.add(key);
   setTimeout(() => { waitingFor.delete(key); run(); }, ms);
 }
 document.addEventListener("focusout", () => {
   [80, 220, 380].forEach(ms => onceIn("out", ms, () => {
     syncViewportHeight();
     updateKeyboardState();
     fixEmojiPanelAndKeyboard();
   }));
 }, true);

 // Escape wysłany na cały dokument zamyka w WhatsAppie i menu, i czat. Ma trafić w menu, tak jak na komputerze.
 // Pytania WhatsAppa (role="alertdialog") słuchają tylko kodu 27. Bez niego Escape je omija i zamyka czat.
 function pressEscape(menu) {
   const now = document.activeElement, item = menu?.isConnected && menu.querySelector('[role="menuitem"], button, [tabindex]');
   const inside = now && now !== document.body && !now.closest("#main, #side");
   (inside ? now : item || document).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true, ...(menu?.matches?.('[role="alertdialog"]') ? { keyCode: 27, which: 27 } : {}) }));
 }
 window.__wakEscape = pressEscape;

 // === GEST / PRZYCISK WSTECZ Z ANDROIDA ===
 window.__wakHandleBack = () => {
   const question = Array.from(document.querySelectorAll('[data-wds-dialog-overlay] [role="alertdialog"]')).filter(isElActuallyVisible).pop();
   if (question) { // Wstecz zamyka samo pytanie, nie czat pod nim
     pressEscape(question);
     return true;
   }

   if (activeMediaEditorEl && isElActuallyVisible(activeMediaEditorEl)) {
     const closeMediaBtn = activeMediaEditorEl.querySelector(
       '[data-icon="x"], [data-icon="x-alt"], [data-icon="x-viewer"], button[aria-label*="Zamknij" i], button[aria-label*="Close" i]'
     );
     clearMediaEditorMarks();
     if (closeMediaBtn) (closeMediaBtn.closest('button, [role="button"]') || closeMediaBtn).click();
     else pressEscape();
     return true;
   }

   const openModal = Array.from(document.querySelectorAll('[data-animate-modal-popup="true"], .wak-modal-fit')).find(el => isElActuallyVisible(el) && isRealModalDialog(el));
   if (openModal) {
     const cancelBtn = openModal.querySelector('[data-icon="x"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Anuluj"], [aria-label="Cancel"]');
     if (cancelBtn) (cancelBtn.closest('button, [role="button"]') || cancelBtn).click();
     else pressEscape();
     return true;
   }

   if ((activeCtxMenuEl && isElActuallyVisible(activeCtxMenuEl)) || (activeReactBarEl && isElActuallyVisible(activeReactBarEl))) {
     pressEscape(activeCtxMenuEl);
     clearCtxMarks();
     return true;
   }

   if (activeAttachEl && isElActuallyVisible(activeAttachEl)) {
     pressEscape(activeAttachEl);
     clearAttachMarks(true);
     return true;
   }

   const visibleMenu = Array.from(document.querySelectorAll('[role="menu"], [data-animate-dropdown-item="true"], .wak-menu-fit')).find(isElActuallyVisible);
   if (visibleMenu) {
     pressEscape(visibleMenu);
     return true;
   }

   if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
     if (!closeRealEmojiPanelSafely(false)) {
       clearEmojiMarks(true);
       pressEscape();
     }
     return true;
   }

   const closeViewer = document.querySelector('[data-icon="x-viewer"], [role="dialog"] [data-icon="x"], [role="dialog"] [aria-label="Zamknij"], [role="dialog"] [aria-label="Close"]');
   if (closeViewer) {
     (closeViewer.closest('button, [role="button"]') || closeViewer).click();
     return true;
   }

   if (mode === "info" && curRightCol) {
     const closeRight = curRightCol.querySelector('[data-icon="x"], [data-icon="back"], [data-icon="arrow-back"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Wstecz"], [aria-label="Back"]');
     if (closeRight) (closeRight.closest('button, [role="button"]') || closeRight).click();
     setMode(document.getElementById("main") ? "chat" : "list");
     syncLayout();
     return true;
   }

   if (mode === "chat") {
     exitChat();
     return true;
   }

   if (mode === "list" && activeTab === "calls" && callsSubView === "actions") {
     callsSubView = "list";
     updateCallsFabIcon();
     syncLayout();
     return true;
   }

   if (mode === "list" && curWinner) {
     const backBtn = curWinner.querySelector('[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]');
     if (backBtn) {
       (backBtn.closest('button, [role="button"]') || backBtn).click();
       setTimeout(syncLayout, 90);
       return true;
     }
   }

   if (mode === "list" && activeTab !== "chats") {
     switchBottomTab("chats");
     return true;
   }

   return false;
 };

 let syncTimer = 0;
 let syncFrame = 0;
 const scheduleSync = () => {
   // Tuż po zmianie zakładki lub wyjściu z czatu układaj ekran przed najbliższą klatką.
   if (!syncFrame && Date.now() < fastSyncUntil) {
     syncFrame = requestAnimationFrame(() => {
       syncFrame = 0;
       syncLayout();
     });
   }
   if (syncTimer) return;
   syncTimer = setTimeout(() => {
     syncTimer = 0;
     syncLayout();
   }, 120);
 };

 // Natychmiastowe złapanie panelu emotek, przełączenia na Naklejki oraz menu spinacza przed malowaniem (zero błysku!)
 let emojiMutRaf = 0;
 const observer = new MutationObserver(mutations => {
   if (isChatModeNow()) {
     let touchedEmojiInternals = false;
     let checkAttachNow = false;
     for (const m of mutations) {
       if (activeEmojiEl && m.target && (m.target === activeEmojiEl || activeEmojiEl.contains(m.target))) {
         touchedEmojiInternals = true;
       }
       if (m.addedNodes && m.addedNodes.length > 0) {
         for (const node of m.addedNodes) {
           if (node.nodeType !== 1) continue;
           if (node.id === "main" || node.id === "side" || (node.closest && node.closest('#main [role="row"]'))) continue;
           if (Date.now() > emojiSearchUserTappedUntil && Date.now() < emojiOpeningGuardUntil && node.querySelectorAll) {
             node.querySelectorAll("input, textarea").forEach(inp => {
               if (!inp.closest("#side")) {
                 inp.setAttribute("inputmode", "none");
                 inp.readOnly = true;
               }
             });
           }
           if (!activeEmojiEl) {
             const foundEmoji = findEmojiPanelInScope(node);
             if (foundEmoji) {
               applyEmojiPanel(foundEmoji);
               continue;
             }
           }
           if (!activeAttachEl && (node.getAttribute("role") === "application" || node.getAttribute("role") === "menu" || (node.querySelector && node.querySelector('[data-animate-dropdown-item="true"], ul')))) {
             checkAttachNow = true;
           }
         }
       }
     }
     if (activeAttachEl && (!activeAttachEl.isConnected || !looksLikeAttachMenu(activeAttachEl))) {
       clearAttachMarks(true);
     } else if (checkAttachNow) {
       syncAttachMenu();
     }
     if (activeEmojiEl) {
       if (!activeEmojiEl.isConnected || !isRealEmojiPanel(activeEmojiEl)) {
         clearEmojiMarks(false);
       } else if (touchedEmojiInternals && !emojiMutRaf) {
         emojiMutRaf = requestAnimationFrame(() => {
           emojiMutRaf = 0;
           if (activeEmojiEl && isRealEmojiPanel(activeEmojiEl)) {
             layoutEmojiInternals(activeEmojiEl);
           }
         });
       }
     }
   }
   layoutStale = true;
   hideNewPlaceholders();
   syncMediaSendEditor();
   scheduleSync();
   if (Date.now() < userClickChatUntil) openTappedChat();
 });

 window.__wakDiag = () => {
   const side = document.getElementById("side");
   const main = document.getElementById("main");
   const rectStr = el => {
     if (!el) return "null";
     const r = el.getBoundingClientRect();
     return `${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} disp=${getComputedStyle(el).display}`;
   };
   const info = {
     ver: "v6.8",
     mode,
     activeTab,
     vp: `${window.innerWidth}x${window.innerHeight} (real=${getRealViewportHeight()})`,
     htmlCls: document.documentElement.className,
     side: rectStr(side),
     main: rectStr(main),
     workspaceKids: curWorkspace ? curWorkspace.children.length : -1,
     mediaEditor: !!activeMediaEditorEl,
     emojiPanel: !!activeEmojiEl
   };
   console.log("[WAk Diag]", info);
   return info;
 };

 if (document.body) {
   observer.observe(document.body, { childList: true, subtree: true });
 }
 // Menu wiadomości i panel emotek zgłaszają się klasą na <html>.
 new MutationObserver(syncOverlayState).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
 for (const n of ["touchend", "click", "focusin", "resize"]) window.addEventListener(n, () => { layoutStale = true; }, { capture: true, passive: true });
 // Otwarte okno potrzebuje powtarzanego sygnału dla pływającego pingwina.
 setInterval(() => { if (document.hidden) return; if (layoutStale || performance.now() - lastLayoutAt > 2300 || document.documentElement.classList.contains("wak-overlay-open")) syncLayout(); }, 800);
 syncViewportHeight();
 syncLayout();

 console.log("[WAk Mobile View v6.8 Unified] Aktywny!");
})();

/* CZUJNIK ZACIĘCIA. Film 26300: po „Wyślij” stanęły wszystkie zegary strony (setInterval, setTimeout), choć obraz i dotyk działały.
 * Wiadomości wtedy nie wychodzą. Czujnik to rozpoznaje, zapisuje w telefonie, co działo się tuż przed, i proponuje odświeżenie.
 * Zapis ma same rodzaje zdarzeń i miejsca, nigdy treść. */
(() => {
  "use strict";
  if (window.__wakPulse || location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  const KEY = "wak_pulse_notes", now = () => performance.now(), trail = [], counts = {};
  let every = now(), once = now(), port = now(), probing = false, shown = false, quietUntil = 0;
  let alive = 0;
  setInterval(() => { every = now(); if (shown && ++alive > 8) { document.getElementById("wak-pulse")?.remove(); shown = false; } }, 500); // zegary ruszyły same: pasek znika
  (function again() { once = now(); setTimeout(again, 500); })();
  // BEZPIECZNIK KURSORA. Skrypt zabiera kursor, WhatsApp stawia go z powrotem, i tak w kółko, aż strona staje.
  // Po kilku takich rundach w ciągu sekundy żaden skrypt nie zabiera już kursora z tego pola przez chwilę.
  const takeAway = HTMLElement.prototype.blur, fights = new WeakMap();
  HTMLElement.prototype.blur = function () {
    if (this.isContentEditable || this.tagName === "INPUT" || this.tagName === "TEXTAREA") {
      const at = now(), f = fights.get(this) || { from: at, n: 0, rest: 0 };
      if (at < f.rest) return;
      if (at - f.from > 1000) { f.from = at; f.n = 0; }
      if (++f.n > 6) { f.rest = at + 2500; f.n = 0; add("bezpiecznik kursora", this); }
      fights.set(this, f);
      if (at < f.rest) return;
    }
    return takeAway.call(this);
  };
  const line = new MessageChannel();
  line.port1.onmessage = () => { port = now(); };
  const place = el => {
    if (!(el instanceof Element)) return "strona";
    const part = el.closest("#main footer") ? "pole" : el.closest("#main header") ? "nagłówek" : el.closest("#main") ? "rozmowa" : el.closest("#side") ? "lista" : el.closest('[id^="wak-"]') ? "wak" : "inne";
    return part + "/" + el.tagName.toLowerCase() + (el.isContentEditable ? "*" : "");
  };
  const count = name => { counts[name] = (counts[name] || 0) + 1; };
  const add = (name, el) => {
    count(name);
    const text = name + " " + (el ? place(el) : ""), last = trail.at(-1);
    if (last && last.text === text) { last.n++; last.to = now(); return; }
    trail.push({ at: now(), to: now(), text, n: 1 });
    if (trail.length > 36) trail.shift();
  };
  for (const name of ["touchstart", "touchend", "touchcancel", "click", "focusin", "focusout", "compositionstart", "compositionend", "input", "beforeinput"]) window.addEventListener(name, e => { add(name, e.target); check(); }, { capture: true, passive: true });
  window.addEventListener("keydown", e => { add("klawisz " + (e.keyCode === 229 ? "229" : e.isTrusted ? "" : "sztuczny"), e.target); }, { capture: true, passive: true });
  document.addEventListener("selectionchange", () => count("selectionchange"), true);
  window.addEventListener("scroll", () => count("scroll"), { capture: true, passive: true });
  window.addEventListener("resize", () => add("okno " + innerHeight));
  document.addEventListener("visibilitychange", () => add("widoczność " + document.visibilityState));
  window.addEventListener("wak-screen", check);

  function check() {
    if (probing || shown || document.visibilityState === "hidden" || now() < quietUntil || now() - Math.max(every, once) < 2500) return;
    // Zegary milczą. Po powrocie z tła ruszają od razu, więc patrzymy jeszcze 1,5 s, klatka po klatce.
    probing = true;
    const start = now(), before = { ...counts }, wereAt = Math.max(every, once), changes = {};
    let frames = 0, moved = 0;
    const eye = new MutationObserver(list => { moved += list.length; for (const m of list) { const k = (m.attributeName || "elementy") + " " + place(m.target.nodeType === 1 ? m.target : m.target.parentElement); changes[k] = (changes[k] || 0) + 1; } });
    eye.observe(document, { subtree: true, childList: true, attributes: true });
    line.port2.postMessage(0);
    const step = () => {
      frames++;
      line.port2.postMessage(0);
      if (Math.max(every, once) > start) { probing = false; eye.disconnect(); quietUntil = now() + 3000; return; }
      if (now() - start < 1500 || frames < 15) { requestAnimationFrame(step); return; }
      probing = false;
      eye.disconnect();
      const busy = Object.entries(counts).map(([k, n]) => [k, n - (before[k] || 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x.join("=")).join(", ");
      const what = Object.entries(changes).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x.join("=")).join(", ");
      const text = new Date().toLocaleString("pl-PL") + " · zegary stoją od " + Math.round((now() - wereAt) / 100) / 10 + " s · klatki " + frames + " · wiadomości między skryptami " + (port > start ? "działają" : "stoją") +
        "\n w 1,5 s: " + (busy || "cisza") + "\n zmiany na stronie: " + moved + (what ? " · " + what : "") + "\n klasy: " + Array.from(document.documentElement.classList).filter(c => c.startsWith("wak-")).join(" ") +
        "\n przedtem (sekundy względem zatrzymania): " + trail.map(t => ((t.at - wereAt) / 1000).toFixed(1) + " " + t.text + (t.n > 1 ? " ×" + t.n + " do " + ((t.to - wereAt) / 1000).toFixed(1) : "")).join("; ");
      try { const old = JSON.parse(localStorage.getItem(KEY) || "[]"); localStorage.setItem(KEY, JSON.stringify([text.slice(0, 4000), ...old].slice(0, 3))); } catch (_) {}
      offer();
    };
    requestAnimationFrame(step);
  }
  function offer() {
    if (shown) return;
    shown = true;
    alive = 0;
    const bar = document.createElement("div"), text = document.createElement("span"), go = document.createElement("button"), no = document.createElement("button");
    bar.id = "wak-pulse";
    bar.style.cssText = "position:fixed;left:58px;right:58px;top:66px;z-index:2147483647;display:flex;align-items:center;gap:6px;padding:8px 6px 8px 14px;border-radius:16px;background:#16202c;color:#eef4fa;border:1px solid #38bdf8;box-shadow:0 8px 28px rgba(0,0,0,.6);font:14px/1.35 system-ui,Roboto,sans-serif";
    text.textContent = "WAk się zaciął i nie wysyła wiadomości.";
    text.style.flex = "1";
    go.textContent = "Odśwież";
    no.textContent = "✕";
    no.setAttribute("aria-label", "Zamknij");
    for (const b of [go, no]) { b.type = "button"; b.style.cssText = "min-width:44px;min-height:44px;border:0;border-radius:12px;background:none;color:#7dd3fc;font:600 14px system-ui,Roboto,sans-serif;padding:0 10px"; }
    for (const n of ["touchstart", "touchend", "pointerdown", "mousedown", "click"]) bar.addEventListener(n, e => e.stopPropagation());
    go.addEventListener("click", () => location.reload());
    no.addEventListener("click", () => { bar.remove(); shown = false; quietUntil = now() + 60000; });
    bar.append(text, go, no);
    document.documentElement.append(bar);
  }
  Object.defineProperty(window, "__wakPulse", { value: () => ({ every, once, port }) });

  // Drugie stuknięcie w „Wyślij” trafiało w film, bo klawiatura schowała się pod palcem i rozmowa zjechała niżej.
  let fromField = 0;
  window.addEventListener("touchstart", e => { fromField = e.touches?.length === 1 && e.target instanceof Element && e.target.closest("#main footer") ? now() : 0; }, { capture: true, passive: true });
  window.addEventListener("click", e => {
    if (!fromField || !e.isTrusted && !e.__wakTest || now() - fromField > 1500 || !(e.target instanceof Element) || !e.target.closest('#main [role="row"], #main [data-id]')) return;
    fromField = 0;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
})();

/* KONIEC ROZMOWY. Byłeś na najnowszej wiadomości, WhatsApp dociągnął starsze albo dorysował film, a widok zostawał daleko w górze.
 * Pilnujemy końca tylko wtedy, gdy na nim byłeś i sam nie przewijasz. Twój ruch zawsze jest ważniejszy. */
(() => {
  "use strict";
  if (window.__wakStayAtEnd || location.protocol === "https:" && location.hostname !== "web.whatsapp.com") return;
  window.__wakStayAtEnd = true;
  const NEAR = 60, now = () => performance.now();
  let box = null, main = null, stick = null, rest = 0, hand = -1e9, down = false, scrolledAt = 0, fixes = [], frame = 0, sizes = null, away = 0;
  function findBox() {
    const here = document.getElementById("main");
    if (here !== main) { main = here; box = null; }
    if (box?.isConnected && main?.contains(box)) return box;
    const row = main && Array.from(main.querySelectorAll('[role="row"], [data-id]')).at(-1);
    let el = row?.parentElement;
    while (el && el !== main && !/auto|scroll/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
    const next = el && el !== main ? el : null;
    if (next !== box) {
      box = next;
      stick = null; // nowa rozmowa: o tym, gdzie się otwiera, decyduje WhatsApp
      hand = -1e9; // stuknięcie, które ją otworzyło, to nie przewijanie
      down = false;
      fixes = [];
      sizes?.disconnect();
      if (box) { sizes ||= new ResizeObserver(soon); sizes.observe(box); for (const child of box.children) sizes.observe(child); }
    }
    return box;
  }
  const left = () => box.scrollHeight - box.scrollTop - box.clientHeight;
  const unread = () => Array.from(box.querySelectorAll("span, div")).some(el => !el.childElementCount && el.textContent.length < 48 && /^\s*\d+\s+(nieprzeczytan|unread)/i.test(el.textContent));
  function judge() {
    frame = 0;
    if (!document.documentElement.classList.contains("wak-mode-chat") || !findBox() || box.clientHeight < 100 || !box.querySelector('[role="row"], [data-id]')) return;
    const far = left();
    if (now() < away) { stick = false; rest = far; return; }
    // „rest” to odstęp od końca, który zostawił użytkownik. Mały odjazd strony też poprawiamy, ale nie jego własny.
    if (down || now() - hand < 1200 || stick === null) { stick = far <= NEAR; rest = far; return; }
    if (far <= NEAR && (!stick || far <= rest + 2)) { stick = true; rest = far; return; }
    if (!stick || unread()) return;
    fixes = fixes.filter(t => now() - t < 4000);
    if (fixes.length >= 10) { stick = false; return; } // strona upiera się przy swoim: nie walczymy
    fixes.push(now());
    rest = 0;
    box.scrollTop = box.scrollHeight;
  }
  function soon() { frame ||= requestAnimationFrame(judge); }
  /** Przejście do wybranej wiadomości (wyszukiwarka, galeria czatu) to nie ucieczka widoku. Starsze wiadomości mogą się przy tym chwilę wczytywać. */
  let tries = 0;
  const watchJumps = () => {
    let cmd = null;
    try { cmd = window.require?.("WAWebCmd")?.Cmd; } catch (_) {}
    const real = cmd?.openChatAt;
    if (typeof real !== "function") { if (++tries < 40) setTimeout(watchJumps, 1500); return; }
    cmd.openChatAt = function (to) {
      if (to?.msgContext) { away = now() + 5000; stick = false; }
      return real.apply(this, arguments);
    };
  };
  watchJumps();
  const inChat = e => e.target instanceof Element && e.target.closest("#main") && !e.target.closest('#main footer, [data-wak-emoji-panel="1"], .wak-emoji-panel');
  window.addEventListener("touchstart", e => { if (inChat(e)) { down = true; hand = now(); } }, { capture: true, passive: true });
  for (const n of ["touchend", "touchcancel"]) window.addEventListener(n, () => { if (down) { down = false; hand = now(); soon(); } }, { capture: true, passive: true });
  for (const n of ["wheel", "click", "pointerdown"]) window.addEventListener(n, e => { if (e.isTrusted && inChat(e)) hand = now(); }, { capture: true, passive: true });
  window.addEventListener("keydown", e => { if (/^(Page|Home|End|Arrow(Up|Down))/.test(e.key)) hand = now(); }, { capture: true, passive: true });
  document.addEventListener("scroll", e => {
    if (e.target !== box) return;
    // Rozpędzona lista przewija się jeszcze długo po puszczeniu palca. To dalej Twój ruch.
    if (now() - hand < 1200 && now() - scrolledAt < 200) hand = now();
    scrolledAt = now();
    soon();
  }, { capture: true, passive: true });
  // „Wyślij” i klawisz Enter prowadzą na koniec, jak w WhatsAppie.
  window.addEventListener("click", e => {
    const btn = e.target instanceof Element && e.target.closest('#main footer button, #main footer [role="button"]');
    if (btn && (/wyślij|\bsend\b/i.test((btn.getAttribute("aria-label") || "") + " " + (btn.title || "")) || btn.querySelector('[data-icon*="send"]')) && findBox()) { stick = true; hand = -1e9; away = 0; fixes = []; soon(); }
  }, true);
  new MutationObserver(list => {
    if (!list.some(m => m.addedNodes.length || m.removedNodes.length)) return;
    if (box && sizes) for (const m of list) if (m.target === box) for (const n of m.addedNodes) if (n.nodeType === 1) sizes.observe(n);
    if (document.getElementById("main") !== main || !box?.isConnected || list.some(m => box.contains(m.target))) soon();
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("resize", soon, { passive: true });
  document.addEventListener("load", e => { if (box?.contains(e.target)) soon(); }, true);
})();
