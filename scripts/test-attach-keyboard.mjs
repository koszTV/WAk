import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// Seen on the phone on 30 December: with the keyboard open, a touch on the paper clip opened nothing. The keyboard goes away, the height of
// the page changes and WhatsApp closes its popup before anybody sees it. Synthetic page only.
const plugin = readFileSync(process.env.MOBILE_PLUGIN || new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const menu = readFileSync(process.env.MENU_PLUGIN || new URL('../plugins/menu-fix.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const page = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0}#app>div{display:flex;height:100vh}.ws{display:flex;flex:1}.col{flex:1}#main{display:flex;flex-direction:column;height:100%}#msgs{flex:1}footer{display:flex;height:62px}footer [contenteditable]{flex:1}</style></head><body>
<div id="app"><div><div class="ws"><div class="col"><div id="side"></div></div><div class="col"><div id="main"><header><button>Ola</button><button id="more" aria-label="Więcej opcji">⋮</button></header><div id="msgs"><div role="row">wiadomość</div></div><footer><button id="clip" aria-label="Załącz"><span data-icon="plus-rounded">+</span></button><button id="other">☺</button><div contenteditable="true" role="textbox" id="box"></div></footer></div></div></div></div></div>
<script>
const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
window.onerror = m => { window.broken = m; }; const popups = [], uim = { Manager: { root: { getNode: () => document.body, get children() { return popups; } } } };
window.require = n => { if (n === 'WAWebUim') return { INTERACTION: {}, UIM: uim }; throw Error('unknown module ' + n); };
const shut = () => { for (const p of [...popups]) if (p.dismissOnWindowResize) { p.node.remove(); popups.splice(popups.indexOf(p), 1); $('#box').focus(); } }; // called directly: menu-fix swallows a made-up resize, a real keyboard is not stopped by it
// Measured there: the popup is registered with an empty element, its first entry gets the cursor at once and the height changes 80 ms later.
const popup = (id, items) => { const node = document.createElement('div'); node.id = id; node.style.cssText = 'position:fixed;left:10px;bottom:80px;width:300px'; node.innerHTML = '<ul role="menu">' + items.map(t => '<li><button role="menuitem" style="height:40px"><svg width="20" height="20"></svg><span>' + t + '</span></button></li>').join('') + '</ul>'; document.body.append(node); const empty = document.createElement('div'); document.body.append(empty); setTimeout(shut, 0); node.querySelector('button').focus(); popups.push({ dismissOnWindowResize: true, popable: true, node, getNode: () => empty, children: [] }); setTimeout(() => { EventTarget.prototype.dispatchEvent.call(window, new Event('resize')); $('#msgs').dispatchEvent(new Event('scroll')); }, 30); };
// The second cause: the keyboard moves the conversation, and the page closes its menu at any scroll outside it.
document.addEventListener('scroll', e => { for (const p of [...popups]) if (!p.node.contains(e.target)) { p.node.remove(); popups.splice(popups.indexOf(p), 1); $('#box').focus(); } }, true);
$('#clip').onclick = () => setTimeout(() => popup('attach', ['Dokument', 'Zdjęcia i filmy', 'Kamera', 'Audio', 'Kontakt', 'Ankieta']), 60);
$('#more').onclick = () => setTimeout(() => popup('chat', ['Szukaj', 'Motyw czatu', 'Zamknij czat']), 60);
$('#other').onclick = () => setTimeout(() => popup('else', ['Jeden', 'Dwa', 'Trzy']), 60);
</script><script>try{${plugin}}catch(e){window.failed=e.message}</script><script>try{${menu}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(900);
  $('#box').focus(); $('#clip').click(); await wait(600);
  check($('#attach'), 'the keyboard closed the menu of the paper clip');
  popups.splice(0).forEach(p => p.node.remove()); await wait(300);
  $('#box').focus(); $('#more').click(); await wait(600); check($('#chat'), 'the keyboard closed the menu of the chat');
  popups.splice(0).forEach(p => p.node.remove()); await wait(300);
  $('#other').click(); await wait(400);
  check(!$('#else'), 'other popups must close as before');
  window.require = () => { throw Error('gone'); }; $('#clip').click(); await wait(300); check(!window.broken, 'an error when the page is built differently');
  // Measured on 30 December: Escape sent to the document closes the menu and the chat too; sent to an entry of the menu, only the menu.
  let left = 0; document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; document.querySelector('#dots')?.remove(); if (e.target === document) left++; });
  for (const focus of [true, false]) {
    const dots = document.createElement('div'); dots.id = 'dots'; dots.style.cssText = 'position:fixed;right:10px;top:60px;width:260px;background:#222'; dots.innerHTML = '<ul role="menu">' + ['Informacje o kontakcie', 'Szukaj', 'Motyw czatu', 'Zamknij czat'].map(t => '<li><button role="menuitem" style="height:40px;width:240px">' + t + '</button></li>').join('') + '</ul>'; document.body.append(dots);
    if (focus) dots.querySelector('button').focus(); else $('#box').focus(); await wait(700);
    window.__wakHandleBack(); await wait(200); check(!$('#dots'), 'Back does not close the menu of the chat'); check(!left, 'Back closed the menu and the chat with it');
  }
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-attach-'));
try {
  writeFileSync(join(dir, 'page.html'), page);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=9000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log('Paper clip: its menu survives the keyboard going away; other popups close as before; Back closes the menu of a chat, not the chat.');
