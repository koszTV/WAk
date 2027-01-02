#!/usr/bin/env node
// Puts chosen add-ons of WAk into one script for Altus (Scripts Manager). The add-ons themselves stay as they are for the phone;
// every change needed on a computer is listed here and must match exactly, so a later edit of an add-on cannot be lost silently.
import { readFileSync, writeFileSync } from 'node:fs';
export const VERSION = '1.2';
const here = f => readFileSync(new URL(f, import.meta.url), 'utf8'), plugin = f => here('../../plugins/' + f);
function change(file, text, list) {
  for (const [from, to, count = 1] of list) {
    const n = text.split(from).length - 1;
    if (n !== count) throw Error(`${file}: expected ${count}x, found ${n}x: ${from.slice(0, 90)}`);
    text = text.replaceAll(from, () => to);
  }
  return text;
}
const middle = [['display:flex;align-items:flex-end;justify-content:center', 'display:flex;align-items:center;justify-content:center'], ['border-radius:20px 20px 0 0', 'border-radius:20px']];
const PARTS = [
  ['ghost', 'ghost-mode.js', [['    showToast: true\n', '    showToast: false\n']]],
  ['undo', 'undo-send.js', [...middle, ['  // ------------------------------------------------------------- strzałka przy „Wyślij”\n', here('undo-enter.js') + '  // ------------------------------------------------------------- strzałka przy „Wyślij”\n'],
    // Pisząc na klawiaturze patrzysz na tekst, więc obok strzałki jest krótki napis.
    ['    ring.setAttribute("stroke-dashoffset"', '    btn.dataset.left = "Esc cofa · " + Math.ceil(left / 1000) + " s";\n    ring.setAttribute("stroke-dashoffset"'],
    ['.undo::before{', '.undo::after{content:attr(data-left);position:absolute;right:46px;top:8px;white-space:nowrap;font-size:13px;font-weight:600;line-height:24px;padding:0 10px;border-radius:12px;background:#10171c;color:#7dd3fc}.undo::before{'],
    ['Nie wysłano. Dotknij „Wyślij” jeszcze raz', 'Nie wysłano. Kliknij „Wyślij” jeszcze raz'],
    ['Cofasz ją strzałką ↩ obok „Wyślij”. Drugie dotknięcie „Wyślij” wysyła od razu, a zmiana tekstu zatrzymuje wysyłanie.', 'Cofasz ją klawiszem Esc albo strzałką ↩ obok „Wyślij”. Drugi Enter wysyła od razu. Gdy zaczniesz pisać dalej, wiadomość wyjdzie bez czekania.'],
    ['Gdy wyjdziesz z rozmowy albo z WAka, wiadomość wyśle się bez czekania.', 'Gdy przejdziesz do innej rozmowy albo zminimalizujesz okno, wiadomość wyśle się bez czekania.']]],
  ['templates', 'templates.js', [...middle, ['Dotknij, żeby wpisać', 'Kliknij, żeby wpisać']]],
  ['notes', 'chat-notes.js', [...middle, ['tylko w tym telefonie', 'tylko na tym komputerze', 2], ['dotknij ikonki kartki', 'kliknij ikonkę kartki']]],
  ['voice', 'voice-plus.js', [['.say{background:#1f2b33;', '.say{display:none;background:#1f2b33;'],
    ['ui.speech = make("div", {}, ', 'ui.speech = make("div", { hidden: "" }, '],
    ['  function place() {\n', '  function place() {\n    const chat = document.getElementById("main")?.getBoundingClientRect(); // na komputerze obok jest lista rozmów\n    if (chat?.width > 100) { ui.box.style.left = chat.left + 8 + "px"; ui.box.style.right = innerWidth - chat.right + 8 + "px"; }\n']]],
  ['live', 'live-wallpaper.js', [['preview ? 0.25 : 0.4, 1.6)', 'preview ? 0.25 : 0.4, 4)'],
    ['(preview ? "left:0;width:100%;height:100%;object-fit:cover;object-position:center top"', '(true ? "left:0;width:100%;height:100%;object-fit:cover;object-position:center"'], // okno na komputerze zmienia rozmiar
    // Cudze style w Altusie potrafią przestawić każdy element rozmowy.
    ['`position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict`', '`display:block !important;position:absolute !important;inset:0 !important;width:auto !important;height:auto !important;z-index:-1 !important;opacity:1 !important;filter:none !important;transform:none !important;overflow:hidden;pointer-events:none;contain:strict`']]]
];
export function build() {
  const parts = PARTS.map(([id, file, list]) => `  // ===== ${file}\n  run(${JSON.stringify(id)}, () => {\n${change(file, plugin(file), list).trimEnd()}\n  });\n`);
  return `// WAk ${VERSION} dla Altusa: dodatki z https://github.com/koszTV/WAk
// Altus → Scripts → Scripts Manager → Add Script. Wklej całość, When to run: Document start.
// Wszystko działa na tym komputerze. Skrypt niczego nie wysyła i sam się nie aktualizuje.
(async () => {
  "use strict";
  if (location.hostname !== "web.whatsapp.com" || window.__wakAltus) return;
  window.__wakAltus = true;
  const VERSION = ${JSON.stringify(VERSION)};
${here('start.js')}${parts.join('')}
${here('menu.js')}})();
`;
}
if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) { const text = build(); writeFileSync(new URL('WAk-Altus.js', import.meta.url), text); console.log('WAk-Altus.js', (text.length / 1024).toFixed(0) + ' kB'); }
