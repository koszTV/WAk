import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Phone recording of 1.1.18: the keyboard closed after every sent message and the bottom
// "Nowy czat" button did nothing, because the button it presses was not recognised. Mock page only.
const plugin = readFileSync(new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden}#app>div,.ws{display:flex;height:100vh;flex:1}.rail{width:64px}.col{height:100%;flex:0 0 40%}.r{flex:1}.bar{display:flex;height:60px;align-items:center}.bar b{flex:1}.bar button,footer button{width:40px;height:40px}</style></head><body><div id="app"><div>
<header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header>
<div class="ws"><div class="col"><div id="side"><div class="bar"><b>WhatsApp</b><button aria-label="Menu" id="menu"><svg width="24" height="24"></svg></button><button id="plus"><svg width="24" height="24"></svg></button></div><div id="pane-side"><div role="listitem">Ola</div></div></div></div></div></div></div>
<script>
let opened = 0, menu = 0; const toasts = [];
window.WAk = { toast: t => toasts.push(t), setOverlayOpen() {}, hubTools: () => true };
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
const make = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const drawer = () => { opened++; const c = make('<div class="col"><header><button aria-label="Wstecz"><span data-icon="back"><svg></svg></span></button>Nowy czat</header><input></div>'); document.querySelector('.ws').prepend(c); setTimeout(() => c.remove(), 900); };
document.getElementById('plus').onclick = drawer; document.getElementById('menu').onclick = () => menu++;
</script><script>try{${plugin}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(900);
  const fab = document.getElementById('wak-newchat-fab');
  fab.click(); await wait(1800); check(opened === 1 && menu === 0 && !toasts.length, 'unnamed top button not pressed once: ' + opened);
  document.getElementById('plus').onclick = null; document.getElementById('plus').addEventListener('pointerdown', drawer);
  fab.click(); await wait(2400); check(opened === 2 && !toasts.length, 'button that needs a full tap');
  document.getElementById('plus').remove(); const keys = e => { if (e.ctrlKey && e.altKey && e.key === 'n') drawer(); }; addEventListener('keydown', keys);
  fab.click(); await wait(2000); check(opened === 3 && menu === 0, 'shortcut');
  removeEventListener('keydown', keys); fab.click(); await wait(2200); check(toasts.length === 1 && opened === 3 && menu === 0, 'silent failure');

  document.querySelector('.ws').append(make('<div class="col r"><div id="main"><header><div role="button"><span title="Ola">Ola</span></div></header><div role="application"><div role="row"><div data-id="false_1@c.us_A">Hej</div></div></div><footer style="display:flex"><div contenteditable="true" role="textbox" style="flex:1"></div><button id="later" aria-label="Schedule send"><svg></svg></button><button id="send" aria-label="Wyślij"><span data-icon="send"></span></button></footer></div></div>'));
  await wait(1200); check(document.documentElement.classList.contains('wak-mode-chat'), 'chat not open');
  const box = document.querySelector('footer [contenteditable]'), press = id => { const e = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); document.getElementById(id).dispatchEvent(e); return e.defaultPrevented; };
  box.focus(); check(!press('send'), 'empty box'); box.textContent = 'hej'; check(press('send') && document.activeElement === box, 'send button takes the cursor');
  check(!press('later'), 'other buttons must stay as they were'); box.blur(); check(!press('send'), 'keyboard must not open by itself');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-typing-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=30000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log('Typing: the cursor stays after sending; the bottom new-chat button works without a known name and never fails silently.');
