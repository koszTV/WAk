import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// The penguin as a button above the chat list; the icons of the calls screen in Theme Studio.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62 wak-mode-list"><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#000;color:#fff}#app{position:relative;width:384px;height:785px}#side{position:absolute;inset:0}
.top{display:flex;align-items:center;height:64px;padding:0 16px}.top h1{flex:1;margin:0;font-size:22px}.acts{display:flex;gap:10px;align-items:center}button{border:0;background:none;color:#fff;width:40px;height:40px;padding:8px}.row{display:flex;align-items:center;height:76px;padding:0 16px}.row b{flex:1}
#calls{position:absolute;inset:0;background:#000}.green{background:#21c063;border-radius:50%;color:#000}</style></head><body><div id="app"></div>
<script>
const I = d => '<svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="' + d + '"/></svg>', wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
const app = document.getElementById('app'), root = document.documentElement;
let hub = 0, hidden = [], waiting = 0;
window.WAk = { packNews: () => waiting, openManager: () => hub++, setOverlayOpen: v => hidden.push(v), setHubIcon() {}, hubTools: () => true, toast() {} };
const list = '<div id="side"><header class="top"><h1>WAk</h1><div class="acts"><div id="m1"><button aria-label="Menu" id="menu">' + I('M10 3h4v4h-4z') + '</button></div><div><button aria-label="Nowy czat" id="newchat">' + I('M4 4h16v12H4z') + '</button></div></div></header><div id="pane-side"><div role="listitem">Ola</div></div></div>';
const person = (n, named) => '<div class="row"><b>' + n + '</b><button class="v"' + (named ? ' aria-label="Rozmowa wideo"' : '') + '>' + I('M3 7h11v10H3z') + '</button><button class="c"' + (named ? ' aria-label="Rozmowa głosowa"' : '') + '>' + I('M5 4h4l2 5z') + '</button></div>';
const calls = '<div id="calls"><header class="top"><h1>Połączenia</h1><div class="acts"><button aria-label="Menu" id="cmenu">' + I('M10 3h4v4h-4z') + '</button><button class="green" aria-label="Nowe połączenie" id="cnew">' + I('M5 4h4l2 5z') + '</button></div></header><button id="all" style="width:120px">' + I('M0 0h9v9z') + 'Zobacz wszystkie</button>' + person('Ola', true) + person('Jan', false) + '</div>';
localStorage.setItem('wak_theme_studio_v1', JSON.stringify({ v: 1, theme: { icon: '#112233', i_more: 'e:⚙️', i_video: 'e:🎥', i_call: 'e:☎️', i_callnew: 'e:➕', i_hub: 'e:🚀', i_note: 'e:📌' }, saved: [], seen: {}, chats: {} }));
</script>
<script>const HUB = ${JSON.stringify(plugin('hub-button.js'))};</script><script>try{${plugin('hub-button.js')}}catch(e){window.failed=e.message}</script><script>try{${plugin('theme-studio.js')}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed);
  await wait(300); check(hidden.at(-1) === true && !document.getElementById('wak-hub-top'), 'floating penguin over the loading screen');
  app.innerHTML = list; await wait(700);
  const b = () => document.getElementById('wak-hub-top'), r = el => el.getBoundingClientRect(), $ = id => document.getElementById(id);
  check(b()?.dataset.place === 'in' && b().parentElement.className === 'acts' && b().nextElementSibling.id === 'm1', 'button place');
  check(r(b()).right <= r($('menu')).left + 1 && Math.abs(r(b()).top - r($('menu')).top) < 3 && r($('newchat')).right <= 384, 'button beside the menu');
  b().click(); check(hub === 1, 'Hub not opened');
  const dot = () => getComputedStyle(b(), '::after').content !== 'none'; await wait(3300); check(!dot(), 'dot without an update'); waiting = 2; await wait(3300); check(dot() && b().getAttribute('aria-label').includes('aktualizacje') && getComputedStyle(b(), '::after').backgroundColor === 'rgb(56, 189, 248)', 'no dot for an update');
  waiting = 0; await wait(3300); check(!dot(), 'dot stays after the update'); window.WAk.packNews = undefined; await wait(3300); check(!dot(), 'older app');
  const own = el => getComputedStyle(el).backgroundImage.includes('url('); check(own(b()), 'own penguin picture not on the button');
  // the page draws its header again
  document.querySelector('.acts').innerHTML = document.querySelector('.acts').innerHTML.replace(/<button id="wak-hub-top".*?<\\/button>/, ''); await wait(700); check(document.querySelectorAll('#wak-hub-top').length === 1 && b().dataset.place === 'in', 'after a redraw');
  hidden = []; await wait(2600); check(hidden.length >= 2 && hidden.every(Boolean), 'floating penguin returns');
  // a chat: still hidden, nothing added there
  root.className = root.className.replace('wak-mode-list', 'wak-mode-chat'); hidden = []; await wait(1500); check(hidden.length && hidden.every(Boolean), 'floating penguin in a chat');
  root.className = root.className.replace('wak-mode-chat', 'wak-mode-list');
  // calls screen on top of the list, which keeps its size
  root.classList.add('wak-tab-calls'); app.insertAdjacentHTML('beforeend', calls); await wait(900);
  const slot = el => el.getAttribute('data-wak-th-i');
  check(slot($('cmenu')) === 'more' && slot($('cnew')) === 'callnew', 'top of the calls screen ' + slot($('cmenu')) + '/' + slot($('cnew')));
  check([...document.querySelectorAll('.v')].every(e => slot(e) === 'video' && own(e)) && [...document.querySelectorAll('.c')].every(e => slot(e) === 'call' && own(e)), 'camera and phone beside people');
  check(!slot($('all')) && own($('cmenu')) && own($('cnew')), 'pictures at the top');
  $('calls').remove(); root.classList.remove('wak-tab-calls'); await wait(900);
  check(!document.querySelector('[data-wak-th-calls]') && slot($('menu')) === 'listmore' && b().dataset.place === 'in', 'back to the chats');
  // phone, 28 December: WhatsApp keeps the history of calls in the same #pane-side as the chats, and the icons stayed white there
  const pane = $('pane-side'), chatsHere = pane.innerHTML, show = async h => { root.classList.remove('wak-tab-calls'); pane.innerHTML = h; await wait(400); root.classList.add('wak-tab-calls'); window.dispatchEvent(new Event('wak-screen')); await wait(1000); };
  await show('<div><span>Ulubione</span></div>' + person('Samuel', true) + person('Barbara', false) + '<div><span>Ostatnie</span></div><div role="listitem">Romek Wychodzące</div>');
  check([...pane.querySelectorAll('.v')].every(e => slot(e) === 'video' && own(e)) && [...pane.querySelectorAll('.c')].every(e => slot(e) === 'call' && own(e)), 'icons of calls inside #pane-side ' + [...pane.querySelectorAll('.v, .c')].map(e => slot(e) + '/' + own(e) + '/' + Math.round(r(e).left) + ',' + Math.round(r(e).top)));
  await show('<div role="listitem"><img width="20" height="20"><span title="Ostatnie">Ostatnie</span></div>' + person('czat', false)); check(!pane.querySelector('[data-wak-th-i]'), 'a list of chats taken for calls');
  pane.innerHTML = chatsHere; root.classList.remove('wak-tab-calls'); await wait(900); check(localStorage.getItem('wak_hub_in_list') === '1', 'button not remembered');
  // without the buttons beside it the floating one comes back
  document.querySelector('.top').remove(); await wait(8000); hidden = []; await wait(2500); check(!hidden.length, 'no way to the Hub'); check(localStorage.getItem('wak_hub_in_list') === '0', 'still remembered');
  // opened from a notification, straight in a chat: the list was not seen yet, so the last known answer counts
  const start = async known => { localStorage.setItem('wak_hub_in_list', known); delete window.__wakHubInList; const f = document.createElement('iframe'); f.srcdoc = '<html class="wak-mode-chat"><body><div id="app"><div id="side"></div><div id="main"></div></div></body></html>'; document.body.append(f); await wait(300);
    const signals = []; f.contentWindow.WAk = { openManager() {}, setOverlayOpen: v => signals.push(v) }; f.contentWindow.eval(HUB); await wait(1500); f.remove(); return signals.length; };
  check(await start('1') >= 1, 'floating penguin over a chat opened from a notification'); check(await start('0') === 0, 'no penguin at all when the button never fitted');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-hub-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Hub button: beside the menu, blue dot only while an update waits, survives a redraw, floating penguin hidden and back when needed; icons of the calls screen shared with the chat.');
} finally { rmSync(dir, { recursive: true, force: true }); }
