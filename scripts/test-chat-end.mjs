import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Recording 26306: older messages were loaded above, or a film got its height, and the chat stayed far from the newest message.
const file = process.env.END_PLUGIN || new URL('../plugins/mobile-view-v68.js', import.meta.url);
const plugin = readFileSync(file, 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62"><head><meta charset="utf-8"><style>body{margin:0}#main{height:600px;display:flex;flex-direction:column}#list{flex:1;overflow-y:auto;overflow-anchor:none;min-height:0}</style></head><body><div id="app"><div id="side"><div role="listitem" id="chatrow">x</div></div><div id="main"><header>x</header><div id="list"></div><footer><div contenteditable="true" role="textbox">a</div><button aria-label="Wyślij" id="send"></button></footer></div></div>
<script>const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }; window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16);
  const cmd = { openChatAt: to => window.opened?.(to) }; window.require = n => { if (n === 'WAWebCmd') return { Cmd: cmd }; throw Error(n); };</script><script>try{${plugin}}catch(e){window.failed=e.message}</script>
<script>(async () => { try {
  check(!window.failed, window.failed); const list = () => document.getElementById('list'), left = () => Math.round(list().scrollHeight - list().scrollTop - list().clientHeight);
  const row = (h, t = 'm') => { const d = document.createElement('div'); d.setAttribute('role', 'row'); d.style.height = h + 'px'; d.innerHTML = '<span>' + t + '</span>'; return d; }, more = (n, h) => list().prepend(...Array.from({ length: n }, () => row(h)));
  const chat = async () => { const m = document.getElementById('main').cloneNode(true); m.querySelector('#list').replaceChildren(); document.getElementById('main').replaceWith(m); await wait(60); document.documentElement.classList.add('wak-mode-chat'); document.documentElement.classList.remove('wak-mode-list'); };
  const finger = (type, el = list()) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: type === 'touchstart' ? [{ clientX: 9, clientY: 9 }] : [] }));
  await wait(300); await chat(); list().append(row(200)); await wait(300); more(20, 90); await wait(300); check(left() <= 2, 'history loaded above: ' + left());
  list().children[15].style.height = '700px'; list().lastElementChild.append(document.createElement('i')); await wait(300); check(left() <= 2, 'a film got its height: ' + left());
  // measured on the phone on 29 December: the tap that opened the chat counted as the user's own scrolling, so the end was given up
  finger('touchstart', document.getElementById('chatrow')); finger('touchend', document.getElementById('chatrow')); await chat(); list().append(row(200)); await wait(150); more(20, 90); await wait(500); check(left() <= 2, 'after the tap that opened the chat: ' + left());
  // a small drift hides the time under the last message, but a place chosen by the user stays
  list().scrollTop -= 45; list().dispatchEvent(new Event('scroll')); await wait(300); check(left() <= 2, 'small drift: ' + left());
  finger('touchstart'); list().scrollTop -= 45; list().dispatchEvent(new Event('scroll')); await wait(100); finger('touchend'); await wait(1600); list().firstElementChild.append(document.createElement('i')); await wait(300); check(left() > 40, 'moved from the place the user chose: ' + left());
  // the user reads older messages: nobody moves the page
  finger('touchstart'); list().scrollTop = 300; await wait(100); const A = left(); finger('touchend'); await wait(1600); const B = left(); more(3, 90); list().append(row(90)); await wait(400); check(left() > 500, 'the user was pulled down: ' + [A, B, left()]);
  // a fling goes on after the finger is up
  finger('touchstart'); finger('touchend'); for (let i = 0; i < 25; i++) { list().scrollTop += 10; list().dispatchEvent(new Event('scroll')); await wait(100); } list().append(row(20)); await wait(300); check(left() > 100, 'a fling was cut');
  document.getElementById('send').click(); list().append(row(90)); await wait(400); check(left() <= 2, 'after Send: ' + left()); list().scrollTop = 200; list().dispatchEvent(new Event('scroll')); await wait(400); check(left() <= 2, 'the page jumped by itself after Send: ' + left());
  // measured on the phone on 30 December: going to an older message (search, chat gallery) from the end was taken for a drift and undone
  await chat(); list().append(row(200)); await wait(300); more(20, 90); await wait(400); check(left() <= 2, 'at the end before the jump');
  window.opened = to => setTimeout(() => { more(30, 90); list().scrollTop = 400; list().dispatchEvent(new Event('scroll')); }, 1500);
  cmd.openChatAt({ msgContext: {} }); await wait(2400); check(left() > 1000, 'pulled back from the chosen message: ' + left());
  await wait(4500); list().firstElementChild.append(document.createElement('i')); await wait(300); check(left() > 1000, 'pulled back later: ' + left());
  document.getElementById('send').click(); await wait(300); check(left() <= 2, 'Send after a jump: ' + left());
  // unread messages: WhatsApp opens the chat at the first of them
  await chat(); list().append(row(100)); await wait(300); list().append(row(40, '3 nieprzeczytane wiadomości'), row(500), row(500), row(500)); await wait(400); check(left() > 300, 'unread messages skipped');
  // the page insists on its own place: give up instead of fighting
  await chat(); list().append(row(100)); await wait(300); more(20, 90); await wait(300); let fights = 0; list().addEventListener('scroll', () => { if (list().scrollTop > 60) { fights++; list().scrollTop = 50; } }); list().scrollTop = 50; for (let i = 0; i < 30; i++) { list().dispatchEvent(new Event('scroll')); await wait(50); } check(fights <= 14, 'fought ' + fights + ' times');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })()</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-end-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  writeFileSync(join(dir, 'p.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'c'), '--dump-dom', 'file://' + join(dir, 'p.html')], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.match(res.stdout || '', /<body[^>]*data-result="pass"/, (/<body[^>]*data-res[^>]*>/.exec(res.stdout || '') || ['no result'])[0]);
  console.log('Chat end: stays at the newest message when the page grows, never moves a reader, keeps unread messages, never fights the page.');
} finally { rmSync(dir, { recursive: true, force: true }); }
