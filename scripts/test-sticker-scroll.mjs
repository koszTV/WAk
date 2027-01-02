import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Measured on the phone on 29 December: a sticker never gets a bubble, so Theme Studio looked at it again on every frame
// and put the chat back at the end each time. A chat with stickers at the end could not be scrolled up.
const file = process.env.THEME_PLUGIN || new URL('../plugins/theme-studio.js', import.meta.url);
const plugin = readFileSync(file, 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62 dark wak-mode-chat"><head><meta charset="utf-8"><style>body{margin:0}#main{height:600px;display:flex;flex-direction:column}#list{flex:1;overflow-y:auto;overflow-anchor:none;min-height:0}
.sticker{height:190px}.b{background:rgb(36,38,38);border-radius:7.5px;width:150px;height:40px}.late .b{display:none}.late{height:60px}[data-wak-th-b]{margin-bottom:30px}</style></head>
<body><div id="app"><div id="main"><header>x</header><div id="list"></div><footer><div contenteditable="true"></div></footer></div></div>
<script>const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }; window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16);
localStorage.setItem('wak_theme_studio_v1', '{"theme":{"in":"#112233"}}'); window.WAk = { toast() {}, hubTools: () => true };
const list = document.getElementById('list'), left = () => Math.round(list.scrollHeight - list.scrollTop - list.clientHeight), scrolled = () => list.dispatchEvent(new Event('scroll'));
const add = (kind, inside) => { const d = document.createElement('div'); d.className = 'message-in ' + kind; d.setAttribute('role', 'row'); d.setAttribute('data-id', 'x' + list.children.length); d.innerHTML = inside; list.append(d); return d; };
for (let i = 0; i < 12; i++) add('sticker', '<img alt="" width="120" height="120">');</script>
<script>try { ${plugin} } catch (e) { window.failed = e.message; }</script>
<script>(async () => { try {
  check(!window.failed, window.failed); await wait(1500);
  check(document.documentElement.classList.contains('wak-th-on'), 'the theme is off');
  list.scrollTop = list.scrollHeight; scrolled(); await wait(200); check(left() <= 1, 'start: ' + left());
  for (let i = 0; i < 10; i++) { list.scrollTop -= 20; scrolled(); await wait(40); }
  check(left() >= 195, 'the finger moved 200 px, the chat only ' + left());
  // A frame that really takes more room still keeps the end, and the place the user chose near it.
  for (const gap of [0, 20]) {
    const row = add('late', '<div class="b"><span class="selectable-text">x</span></div>'); await wait(400);
    list.scrollTop = list.scrollHeight - list.clientHeight - gap; await wait(100);
    check(!row.querySelector('[data-wak-th-b]'), 'marked too early'); const high = list.scrollHeight;
    row.style.height = 'auto'; row.style.minHeight = '60px'; row.style.display = 'flow-root'; row.firstChild.style.display = 'block'; list.scrollTop = list.scrollHeight - list.clientHeight - gap; scrolled(); await wait(300);
    check(row.querySelector('[data-wak-th-b]') && list.scrollHeight > high, 'the frame took no room'); check(Math.abs(left() - gap) <= 1, 'a frame grew at ' + gap + ': ' + left());
  }
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })()</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-sticker-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  writeFileSync(join(dir, 'p.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--allow-file-access-from-files', '--window-size=500,860', '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'c'), '--dump-dom', 'file://' + join(dir, 'p.html')], { encoding: 'utf8', timeout: 45000, maxBuffer: 32 * 1024 * 1024 });
  assert.match(res.stdout || '', /<body[^>]*data-result="pass"/, (/<body[^>]*data-res[^>]*>/.exec(res.stdout || '') || ['no result'])[0]);
  console.log('Stickers at the end: the chat scrolls up freely, and frames that take room still keep the place.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
