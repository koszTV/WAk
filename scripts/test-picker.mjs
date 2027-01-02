import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Report of 29 December: for 25 seconds after the attachment menu every focus was taken for a return from the file picker.
// The field lost its cursor, and after "Send" two scripts threw the cursor at each other: 113 thousand timers, WAk stood still.
const DIR = process.env.PICKER_PLUGINS || new URL('../plugins/', import.meta.url).pathname, plugin = n => readFileSync(join(DIR, n), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62"><head><meta charset="utf-8"><style>body{margin:0}#main{display:flex;flex-direction:column;height:400px}#msgs{flex:1}footer{display:flex}button{width:44px;height:44px}[role=textbox]{flex:1}</style></head><body><div id="app"><div id="side"><div id="pane-side"></div></div><div id="main"><header>x</header><div id="msgs"></div><footer><button aria-label="Załącz"><svg width="24" height="24"></svg></button><div contenteditable="true" role="textbox" id="box"><p>ddd</p></div><button aria-label="Wyślij" id="send"><span data-icon="wds-ic-send-filled"><svg width="24" height="24"></svg></span></button></footer></div></div><div id="att" data-wak-attach-menu="1">Dokument</div>
<script>let high = 780, timers = 0; Object.defineProperty(window, 'innerHeight', { get: () => high }); Object.defineProperty(window, 'visualViewport', { value: Object.assign(new EventTarget(), { get height() { return high; }, get width() { return 384; }, offsetTop: 0, scale: 1 }) });
const S = window.setTimeout.bind(window); window.setTimeout = (...a) => { timers++; return S(...a); }; const native = HTMLElement.prototype.focus, wait = ms => new Promise(r => S(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, box = document.getElementById('box');</script>
${['mobile-view-v68.js', 'media-emoji-fix.js', 'video-send-fix.js'].map(n => `<script>try{${plugin(n)}}catch(e){window.failed=e.message}</script>`).join('\n')}
<script>(async () => { try {
  check(!window.failed, window.failed); await wait(300); document.documentElement.classList.add('wak-mode-chat'); document.documentElement.classList.remove('wak-mode-list');
  const att = document.getElementById('att'); att.setAttribute('data-wak-attach-menu', '1'); // the menu is marked by the add-on only when it is a real one
  document.getElementById('att').dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true, composed: true }), { touches: [{ clientX: 5, clientY: 5 }] })); document.getElementById('att').remove();
  native.call(box); await wait(100); check(document.activeElement === box, 'the field loses the cursor after a file is chosen');
  high = 440; window.dispatchEvent(new Event('resize')); await wait(400); native.call(box); box.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })); timers = 0;
  let beats = 0; setInterval(() => beats++, 50); document.getElementById('send').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); await wait(1500);
  check(timers < 400 && beats > 15, 'timers ' + timers + ', beats ' + beats); check(document.activeElement === box, 'the keyboard closes after Send');
  // even a script that always takes the cursor cannot start an endless exchange
  box.addEventListener('focus', () => box.blur()); native.call(document.getElementById('send')); native.call(box); let turns = 0; box.addEventListener('focus', () => turns++); document.getElementById('send').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); await wait(1000); check(turns < 12, 'exchanged ' + turns + ' times');
  // report of 19:39: after a film is sent WhatsApp keeps putting the cursor in the field, and nobody may fight it
  const fresh = box.cloneNode(true); box.replaceWith(fresh); high = 780; window.dispatchEvent(new Event('resize')); await wait(600);
  const ed = document.createElement('div'); ed.style.cssText = 'position:fixed;inset:0;background:#0b141a;display:flex;flex-direction:column;z-index:5'; ed.innerHTML = '<div style="height:56px"><button aria-label="Zamknij"><span data-icon="x"><svg width="24" height="24"></svg></span></button></div><div style="flex:1"><video width="200" height="200"></video></div><div contenteditable="true" role="textbox" aria-label="Dodaj opis"><p><br></p></div><button aria-label="Wyślij" id="fab" style="width:56px;height:56px"><span data-icon="wds-ic-send-filled"><svg width="24" height="24"></svg></span></button>';
  document.getElementById('app').append(ed); await wait(900); check(ed.querySelector('[data-wak-vsf-editor]') || ed.hasAttribute('data-wak-vsf-editor') || document.documentElement.classList.contains('wak-vsf-open'), 'the preview is not recognised, the test proves nothing');
  let swaps = 0; const until = performance.now() + 1900; fresh.addEventListener('focusin', () => swaps++); fresh.addEventListener('focusout', () => { if (performance.now() < until) queueMicrotask(() => native.call(fresh)); });
  document.getElementById('fab').dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true, composed: true }), { touches: [{ clientX: 9, clientY: 9 }] })); ed.remove(); beats = 0; timers = 0; native.call(fresh); await wait(1700);
  check(swaps < 20 && timers < 1200 && beats > 18, 'after a film: cursor ' + swaps + ' times, timers ' + timers + ', beats ' + beats); check(document.activeElement === fresh, 'no cursor after a film'); await wait(600); check(fresh.getAttribute('inputmode') !== 'none', 'the keyboard stays locked');
  // any other script that takes the cursor from the page is stopped after a few rounds
  const third = fresh.cloneNode(true); fresh.replaceWith(third); swaps = 0; third.addEventListener('focusin', () => { swaps++; third.blur(); }); third.addEventListener('focusout', () => queueMicrotask(() => native.call(third))); timers = 0; beats = 0; native.call(third); await wait(1500); check(swaps < 20 && beats > 15 && timers < 1200, 'fuse: ' + swaps + ' rounds, timers ' + timers + ', beats ' + beats); check(document.activeElement === third, 'fuse: no cursor');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })()</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-picker-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'p'), '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.match(res.stdout || '', /<body[^>]*data-result="pass"/, (/<body[^>]*data-res[^>]*>/.exec(res.stdout || '') || ['no result'])[0]);
  console.log('File picker: the field keeps its cursor afterwards, and Send never starts an endless exchange of the cursor.');
} finally { rmSync(dir, { recursive: true, force: true }); }
