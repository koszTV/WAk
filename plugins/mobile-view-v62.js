(() => {
 if (window.__wakMobileViewV62) return;
 window.__wakMobileViewV62 = true;

 // Wyczyść stare arkusze i elementy z v1–v6.1
 [
 "wak-mobile-view-style",
 "wak-mobile-view-v2-style",
 "wak-mobile-view-v3-style",
 "wak-mobile-view-v4-style",
 "wak-mobile-view-v5-style",
 "wak-mobile-view-v6-style",
 "wak-mobile-view-v61-style"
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
 "wak-has-ldrawer", "wak-drawer-open", "wak-kbd-open", "wak-tab-chats", "wak-tab-calls"
 );

 let vp = document.querySelector('meta[name="viewport"]');
 if (!vp) {
 vp = document.createElement("meta");
 vp.name = "viewport";
 document.head.appendChild(vp);
 }
 vp.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";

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
 background-color: #0b141a !important;
 --app-background: #0b141a !important;
 --app-background-deeper: #0b141a !important;
 --background-default: #0b141a !important;
 --panel-background: #0b141a !important;
 --panel-background-deeper: #0b141a !important;
 --panel-header-background: #0b141a !important;
 --conversation-panel-background: #0b141a !important;
 --compose-panel-background: #0b141a !important;
 --rich-text-panel-background: #0b141a !important;
 --search-container-background: #0b141a !important;
 --search-input-background: #1f2c34 !important;
 --compose-input-background: #1f2c34 !important;
 --WDS-surface-default: #0b141a !important;
 --WDS-surface-emphasized: #16222a !important;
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

 html.wak-v62 .wak-pane-hide,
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
 color: #e9edef !important;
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
 background-color: #1f2c34 !important;
 border: 1px solid rgba(255, 255, 255, 0.05) !important;
 }

 html.wak-v62.wak-mode-chat .wak-send-fab {
 width: 44px !important;
 height: 44px !important;
 min-width: 44px !important;
 min-height: 44px !important;
 border-radius: 50% !important;
 background-color: #21c063 !important;
 color: #0b141a !important;
 display: inline-flex !important;
 align-items: center !important;
 justify-content: center !important;
 margin-left: 6px !important;
 box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
 flex-shrink: 0 !important;
 }
 html.wak-v62.wak-mode-chat .wak-send-fab svg,
 html.wak-v62.wak-mode-chat .wak-send-fab svg path {
 color: #0b141a !important;
 fill: #0b141a !important;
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
 background: #0b141a;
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
 color: #aebac1;
 cursor: pointer;
 touch-action: manipulation;
 position: relative;
 }

 #wak-bottom-nav .wbn-pill {
 width: 48px;
 height: 28px;
 border-radius: 14px;
 display: flex;
 align-items: center;
 justify-content: center;
 position: relative;
 transition: background-color 0.16s ease, color 0.16s ease;
 }

 #wak-bottom-nav .wbn-tab.is-active .wbn-pill {
 background: #103529;
 color: #d9fdd3;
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
 border-color: #25d366;
 }

 #wak-bottom-nav .wbn-badge {
 position: absolute;
 top: 0;
 right: 4px;
 min-width: 16px;
 height: 16px;
 padding: 0 4px;
 border-radius: 999px;
 background: #21c063;
 color: #0b141a;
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
 background: #1f2c34;
 box-shadow: 0 4px 12px rgba(0, 0, 0, 0.45);
 display: none;
 }

 #wak-newchat-fab {
 width: 56px;
 height: 56px;
 border-radius: 16px;
 background: #21c063;
 color: #0b141a;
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
 background: #21c063;
 color: #0b141a;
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

 html.wak-v62 [data-animate-modal-popup="true"] div,
 html.wak-v62 .wak-modal-fit div {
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
 const realBtn = findTopNewChatButton();
 if (realBtn) {
 realBtn.click();
 setTimeout(syncLayout, 100);
 setTimeout(syncLayout, 300);
 }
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
 callsFab.innerHTML = callsSubView === "actions" ? ICONS.history : ICONS.newCall;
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

 function exitChat() {
 userClickChatUntil = 0;
 exitCooldownUntil = Date.now() + 1200;
 lastChatName = getChatName(document.getElementById("main"));
 setMode("list");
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

 function syncBottomNavUI() {
 railMap = mapRailButtons(curRailEl);

 TAB_DEFS.forEach(def => {
 const btn = bottomNav.querySelector(`.wbn-tab[data-tab="${def.id}"]`);
 if (!btn) return;
 const realBtn = railMap[def.id];
 btn.style.display = realBtn ? "flex" : "none";
 btn.classList.toggle("is-active", activeTab === def.id);

 const badge = btn.querySelector(".wbn-badge");
 if (badge && def.id === "chats" && realBtn) {
 const numMatch = (realBtn.textContent || "").match(/\d+/);
 if (numMatch && Number(numMatch[0]) > 0) {
 badge.textContent = Number(numMatch[0]) > 99 ? "99+" : numMatch[0];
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

 function switchBottomTab(tabId) {
 activeTab = tabId;
 if (tabId === "calls") {
 callsSubView = "list";
 updateCallsFabIcon();
 }
 if (mode !== "list") setMode("list");
 const targetBtn = railMap[tabId];
 if (targetBtn) {
 targetBtn.click();
 }
 syncBottomNavUI();
 setTimeout(syncLayout, 60);
 setTimeout(syncLayout, 220);
 setTimeout(syncLayout, 520);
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

 // === NAPRAWA PANELU EMOJI / GIF / NAKLEJEK (bez wywalania klawiatury i bez ucinania po lewej) ===
 function findEmojiPanel() {
 const direct = document.querySelector(
 '[data-testid="expressions-panel"], [data-testid="emoji-panel"], [data-testid="panel-expressions"]'
 );
 if (direct && direct.getBoundingClientRect().height > 80) return direct;

 const gifBtns = Array.from(document.querySelectorAll('button, [role="button"], [role="tab"]')).filter(b => {
 if (b.closest("#side") || b.closest('#main [role="row"]') || b.closest("#wak-bottom-nav")) return false;
 const t = (b.textContent || "").trim().toUpperCase();
 const lbl = (b.getAttribute("aria-label") || b.title || "").toUpperCase();
 return t === "GIF" || lbl.includes("GIF") || !!b.querySelector('[data-icon*="gif"]');
 });

 for (const gb of gifBtns) {
 let cur = gb.parentElement;
 for (let i = 0; i < 8 && cur && cur !== document.body; i++, cur = cur.parentElement) {
 if (cur.id === "main" || cur.id === "app") break;
 const r = cur.getBoundingClientRect();
 if (r.height >= 140 && r.height <= window.innerHeight * 0.82 && r.width >= 200) {
 const cs = getComputedStyle(cur);
 if (
 cs.position === "fixed" ||
 cs.position === "absolute" ||
 cur.querySelector('[data-icon*="sticker"], [aria-label*="Naklejk" i], [aria-label*="Sticker" i], img.emoji, [data-emoji]')
 ) {
 return cur;
 }
 }
 }
 }
 return null;
 }

 function fixEmojiPanelAndKeyboard() {
 const panel = findEmojiPanel();
 const compose = document.querySelector('#main footer [contenteditable="true"], #main footer [role="textbox"]');

 if (!panel) {
 if (compose && compose.dataset.wakEmojiLock === "1" && Date.now() > emojiOpenedUntil) {
 compose.removeAttribute("inputmode");
 delete compose.dataset.wakEmojiLock;
 }
 return;
 }

 const vw = window.innerWidth;
 const vh = window.innerHeight;

 // 1. Nie pozwól klawiaturze Androida wyskakiwać i zamykać panelu emoji przy klikaniu buźki / emotek
 if (compose && Date.now() > emojiSearchUserTappedUntil) {
 compose.setAttribute("inputmode", "none");
 compose.dataset.wakEmojiLock = "1";
 }

 panel.querySelectorAll('input, textarea, [contenteditable="true"]').forEach(inp => {
 if (Date.now() > emojiSearchUserTappedUntil) {
 inp.setAttribute("inputmode", "none");
 if (inp.tagName === "INPUT" || inp.tagName === "TEXTAREA") inp.readOnly = true;
 if (document.activeElement === inp) {
 try { inp.blur(); } catch {}
 }
 }
 });

 // 2. Dopasuj panel emoji równo na szerokość telefonu (100vw, zero ucinania kategorii po lewej)
 let box = panel;
 let p = panel.parentElement;
 for (let i = 0; i < 4 && p && p !== document.body && p.id !== "app" && p.id !== "main"; i++, p = p.parentElement) {
 const cs = getComputedStyle(p);
 const pr = p.getBoundingClientRect();
 if ((cs.position === "fixed" || cs.position === "absolute") && pr.height > 120 && pr.height < vh * 0.85) {
 box = p;
 }
 }

 box.classList.add("wak-emoji-panel");
 const r = box.getBoundingClientRect();
 const cs = getComputedStyle(box);
 if (cs.position === "fixed" || cs.position === "absolute") {
 if (r.left < -1 || r.right > vw + 1 || r.width > vw + 1) {
 const footer = document.querySelector("#main footer");
 const fr = footer ? footer.getBoundingClientRect() : null;
 const bottomPx = fr && fr.height > 0 ? Math.max(54, Math.round(vh - fr.top + 4)) : 64;
 box.style.setProperty("position", "fixed", "important");
 box.style.setProperty("transform", "none", "important");
 box.style.setProperty("left", "0px", "important");
 box.style.setProperty("right", "0px", "important");
 box.style.setProperty("top", "auto", "important");
 box.style.setProperty("bottom", bottomPx + "px", "important");
 box.style.setProperty("width", "100vw", "important");
 box.style.setProperty("max-width", "100vw", "important");
 box.style.setProperty("max-height", Math.max(220, Math.round(vh - bottomPx - 64)) + "px", "important");
 }
 }
 }

 // === DOPASOWANIE MARGINESÓW WIADOMOŚCI I ROZMIARU PNG/ZDJĘĆ W CZACIE ===
 function polishChatMessages(main) {
 if (!main || mode !== "chat") return;
 const vw = window.innerWidth;
 if (vw < 150) return;

 const maxMediaW = Math.min(225, Math.round(vw * 0.60));
 const rows = main.querySelectorAll('[role="row"]');
 if (rows.length === 0) return;

 let anc = rows[0].parentElement;
 for (let i = 0; i < 4 && anc && anc !== main; i++) {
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
 if (pl > 14 || pr > 14) {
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
 const vw = window.innerWidth;
 const vh = window.innerHeight;

 // 1. Modale (Edytuj, Usuń, Przekaż)
 const modals = new Set(document.querySelectorAll('[data-animate-modal-popup="true"], [role="dialog"]'));
 modals.forEach(modal => {
 if (modal.querySelector('[data-icon="x-viewer"], [data-testid*="media-viewer"]')) return;
 if (modal.closest('[data-testid*="media-viewer"]')) return;
 if (modal.classList.contains("wak-emoji-panel") || modal.querySelector(".wak-emoji-panel")) return;

 const r = modal.getBoundingClientRect();
 if (r.width === 0 || r.height === 0) return;

 const innerPopup = modal.querySelector('[data-animate-modal-popup="true"]');
 if (innerPopup && innerPopup !== modal) {
 modal.classList.add("wak-modal-backdrop");
 innerPopup.classList.add("wak-modal-fit");
 } else {
 modal.classList.add("wak-modal-fit");
 let cur = modal.parentElement;
 for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
 const cs = getComputedStyle(cur);
 if (cur.hasAttribute("data-animate-modal-backdrop") || cs.position === "fixed") {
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

 // 2. Pasek / menu po prawej (⋮ w czacie, ⋮ na liście, menu kontekstowe)
 const menus = new Set();

 function findFloatingMenuContainer(seed) {
 if (!seed || seed.closest("#side") || seed.closest("#main") || seed.closest("#wak-bottom-nav") || seed.closest('[data-animate-modal-popup="true"]')) {
 return null;
 }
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
 const box = findFloatingMenuContainer(el) || el;
 if (box && !box.closest("#side") && !box.closest("#main")) menus.add(box);
 });

 document.querySelectorAll('[data-animate-dropdown-item="true"], [role="menuitem"], [role="application"] ul').forEach(item => {
 const box = findFloatingMenuContainer(item);
 if (box) menus.add(box);
 });

 document.querySelectorAll('ul, [role="application"]').forEach(list => {
 if (list.closest("#side") || list.closest("#main") || list.closest('[data-animate-modal-popup="true"]')) return;
 if (list.querySelectorAll('li, button, [role="button"], [role="menuitem"]').length >= 3) {
 const box = findFloatingMenuContainer(list);
 if (box) menus.add(box);
 }
 });

 menus.forEach(menu => {
 if (menu.classList.contains("wak-emoji-panel") || menu.querySelector(".wak-emoji-panel")) return;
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

 menu.style.setProperty("position", "fixed", "important");
 menu.style.setProperty("transform", "none", "important");
 menu.style.setProperty("left", Math.round(targetLeft) + "px", "important");
 menu.style.setProperty("top", Math.round(targetTop) + "px", "important");
 menu.style.setProperty("right", "auto", "important");
 menu.style.setProperty("bottom", "auto", "important");
 menu.style.setProperty("max-width", (vw - 16) + "px", "important");
 menu.style.setProperty("max-height", Math.round(maxH) + "px", "important");
 menu.style.setProperty("overflow-y", "auto", "important");
 menu.style.setProperty("overflow-x", "hidden", "important");
 menu.style.setProperty("z-index", "9999", "important");
 }
 });

 // 3. Dopasuj otwarty panel emoji / GIF / naklejek
 fixEmojiPanelAndKeyboard();
 }

 function updateKeyboardState() {
 if (window.innerHeight > maxViewportH) maxViewportH = window.innerHeight;
 const active = document.activeElement;
 const isTyping = !!(active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable));
 const shrunk = maxViewportH > 400 && window.innerHeight < maxViewportH * 0.78;
 document.documentElement.classList.toggle("wak-kbd-open", shrunk || isTyping);
 }

 function syncLayout() {
 ensureChromeMounted();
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
 setMode("chat");
 }
 }
 } else if (mode === "chat") {
 if (!main || !mainCol) {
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

 if (mode === "chat" && mainCol) {
 document.documentElement.classList.remove("wak-drawer-open");
 cols.forEach(c => {
 if (c === mainCol) markFull(c);
 else markHide(c);
 });
 curWinner = mainCol;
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

 document.addEventListener("click", e => {
 if (Date.now() < suppressNextClickUntil) {
 e.preventDefault();
 e.stopPropagation();
 return;
 }

 const target = e.target;
 if (!target || !target.closest) return;
 if (target.closest("#wak-bottom-nav") || target.closest("#wak-fabs-wrap") || target.closest("#wak-calls-fab")) return;

 // Kliknięcie ikonki buźki -> zablokuj natychmiastowe wyskoczenie klawiatury i dopasuj panel
 const footerBtn = target.closest('#main footer button, #main footer [role="button"]');
 if (footerBtn) {
 const lbl = ((footerBtn.getAttribute("aria-label") || "") + " " + (footerBtn.title || "")).toLowerCase();
 const isEmojiTrigger =
 lbl.includes("emoji") ||
 lbl.includes("wyrażen") ||
 lbl.includes("naklejk") ||
 lbl.includes("gif") ||
 !!footerBtn.querySelector('[data-icon*="smiley"], [data-icon*="emoji"], [data-icon*="expressions"], [data-icon*="sticker"]');
 if (isEmojiTrigger) {
 emojiOpenedUntil = Date.now() + 900;
 const compose = document.querySelector('#main footer [contenteditable="true"], #main footer [role="textbox"]');
 if (compose) {
 compose.setAttribute("inputmode", "none");
 compose.dataset.wakEmojiLock = "1";
 if (document.activeElement === compose) {
 try { compose.blur(); } catch {}
 }
 }
 setTimeout(fixEmojiPanelAndKeyboard, 35);
 setTimeout(fixEmojiPanelAndKeyboard, 150);
 setTimeout(fixEmojiPanelAndKeyboard, 360);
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
 setTimeout(fitModalsAndMenus, 140);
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

 const inPaneSide = target.closest("#pane-side");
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
 setTimeout(() => {
 syncLayout();
 const m = document.getElementById("main");
 if (m && Date.now() > exitCooldownUntil && !curRightCol) {
 lastChatName = getChatName(m);
 setMode("chat");
 syncLayout();
 }
 }, 110);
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

 // === DŁUGIE PRZYTRZYMANIE PALCEM = PRAWY PRZYCISK MYSZY ===
 let lpTimer = 0;
 let lpStartX = 0;
 let lpStartY = 0;
 let lpTarget = null;
 let lpRow = null;

 function cancelLongPress() {
 if (lpTimer) {
 clearTimeout(lpTimer);
 lpTimer = 0;
 }
 lpTarget = null;
 lpRow = null;
 }

 function triggerContextMenuAt(el, row, x, y) {
 suppressNextClickUntil = Date.now() + 650;
 try {
 if (navigator.vibrate) navigator.vibrate(25);
 } catch {}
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

 setTimeout(() => {
 const menuOpen = !!document.querySelector('[role="menu"], [data-animate-dropdown-item="true"]');
 if (!menuOpen && row) {
 const arrow = row.querySelector(
 '[data-icon*="down"], [data-icon*="chevron"], [aria-label*="Menu kontekstowe" i], [aria-label*="Context menu" i]'
 );
 if (arrow) {
 (arrow.closest('button, [role="button"]') || arrow).click();
 }
 }
 setTimeout(fitModalsAndMenus, 40);
 setTimeout(fitModalsAndMenus, 160);
 }, 95);
 }

 document.addEventListener("touchstart", e => {
 cancelLongPress();
 if (!e.touches || e.touches.length !== 1) return;
 const t = e.touches[0];
 const el = e.target;
 if (!el || !el.closest) return;

 // Sam tapnąłeś w pole "Wpisz wiadomość" lub w pole wyszukiwania emoji -> odblokuj klawiaturę
 const composeTap = el.closest('#main footer [contenteditable="true"], #main footer [role="textbox"]');
 if (composeTap) {
 emojiSearchUserTappedUntil = Date.now() + 2000;
 composeTap.removeAttribute("inputmode");
 delete composeTap.dataset.wakEmojiLock;
 return;
 }
 const emojiSearchTap = el.closest('.wak-emoji-panel input, .wak-emoji-panel textarea, .wak-emoji-panel [contenteditable="true"]');
 if (emojiSearchTap) {
 emojiSearchUserTappedUntil = Date.now() + 5000;
 emojiSearchTap.removeAttribute("inputmode");
 if (emojiSearchTap.tagName === "INPUT" || emojiSearchTap.tagName === "TEXTAREA") emojiSearchTap.readOnly = false;
 return;
 }

 if (el.closest('header, footer, #wak-bottom-nav, #wak-fabs-wrap, #wak-calls-fab, .wak-emoji-panel, [contenteditable="true"], input, textarea, [role="menu"], [role="dialog"]')) return;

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
 if (Math.hypot(t.clientX - lpStartX, t.clientY - lpStartY) > 10) {
 cancelLongPress();
 }
 }, { passive: true, capture: true });

 document.addEventListener("touchend", cancelLongPress, { passive: true, capture: true });
 document.addEventListener("touchcancel", cancelLongPress, { passive: true, capture: true });

 let scrollMsgTimer = 0;
 document.addEventListener("scroll", e => {
 if (mode !== "chat" || scrollMsgTimer) return;
 if (e.target && e.target.closest && e.target.closest("#main")) {
 scrollMsgTimer = setTimeout(() => {
 scrollMsgTimer = 0;
 const m = document.getElementById("main");
 if (m) polishChatMessages(m);
 }, 90);
 }
 }, true);

 window.addEventListener("resize", () => {
 updateKeyboardState();
 fitModalsAndMenus();
 const m = document.getElementById("main");
 if (m && mode === "chat") polishChatMessages(m);
 });

 document.addEventListener("focusin", e => {
 const t = e.target;
 if (t && Date.now() > emojiSearchUserTappedUntil) {
 const ep = findEmojiPanel();
 const isEmojiAutoFocus = (ep && ep.contains(t)) || (Date.now() < emojiOpenedUntil && !t.closest("#side"));
 if (isEmojiAutoFocus && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) {
 t.setAttribute("inputmode", "none");
 if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") {
 t.readOnly = true;
 try { t.blur(); } catch {}
 }
 return;
 }
 }
 updateKeyboardState();
 }, true);

 document.addEventListener("focusout", () => setTimeout(updateKeyboardState, 120), true);

 // === GEST / PRZYCISK WSTECZ Z ANDROIDA ===
 window.__wakHandleBack = () => {
 const openModal = document.querySelector('[data-animate-modal-popup="true"]');
 if (openModal) {
 const cancelBtn = openModal.querySelector(
 '[data-icon="x"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Anuluj"], [aria-label="Cancel"]'
 );
 if (cancelBtn) {
 (cancelBtn.closest('button, [role="button"]') || cancelBtn).click();
 } else {
 document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
 }
 return true;
 }

 const visibleMenu = Array.from(document.querySelectorAll('[role="menu"], [data-animate-dropdown-item="true"], .wak-menu-fit')).find(el => {
 const r = el.getBoundingClientRect();
 return r.width > 0 && r.height > 0;
 });
 if (visibleMenu) {
 document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
 return true;
 }

 if (findEmojiPanel()) {
 document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
 return true;
 }

 const closeViewer = document.querySelector(
 '[data-icon="x-viewer"], [role="dialog"] [data-icon="x"], [role="dialog"] [aria-label="Zamknij"], [role="dialog"] [aria-label="Close"]'
 );
 if (closeViewer) {
 (closeViewer.closest('button, [role="button"]') || closeViewer).click();
 return true;
 }

 if (mode === "info" && curRightCol) {
 const closeRight = curRightCol.querySelector(
 '[data-icon="x"], [data-icon="back"], [data-icon="arrow-back"], [aria-label="Zamknij"], [aria-label="Close"], [aria-label="Wstecz"], [aria-label="Back"]'
 );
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
 const backBtn = curWinner.querySelector(
 '[data-icon="back"], [data-icon="arrow-back"], [aria-label="Wstecz"], [aria-label="Back"]'
 );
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
 const scheduleSync = () => {
 if (syncTimer) return;
 syncTimer = setTimeout(() => {
 syncTimer = 0;
 syncLayout();
 }, 85);
 };

 const observer = new MutationObserver(scheduleSync);
 if (document.body) {
 observer.observe(document.body, { childList: true, subtree: true });
 }
 setInterval(syncLayout, 800);
 syncLayout();

 console.log("[WAk Mobile View v6.2 + Emoji & Right Menu Fix] Aktywny!");
})();
