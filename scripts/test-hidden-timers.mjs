import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Nobody looks at WAk: add-ons that only take care of the appearance must not search the page again and again.
// PLUGINS_DIR points to an older set of plugins, which has to fail.
const dir = process.env.PLUGINS_DIR ? new URL('file://' + process.env.PLUGINS_DIR + '/') : new URL('../plugins/', import.meta.url);
const files = ['album-grid-fix.js', 'anti-clutter.js', 'calls-tab-fix.js', 'chat-notes.js', 'compact-calls.js', 'hub-button.js', 'left-rail-fix.js', 'media-emoji-fix.js', 'mobile-view-v68.js',
  'modal-fix.js', 'profile-fix.js', 'templates.js', 'video-send-fix.js', 'wak-brand.js'];
// These three leave at once unless their own screen is open, so here only the code can tell.
const early = ['calls-tab-fix.js', 'profile-fix.js', 'hub-button.js'], busy = files.filter(f => !early.includes(f));
for (const f of early) assert.match(readFileSync(new URL(f, dir), 'utf8'), /setInterval\(\(\) => \{ if \(!?document\.hidden\)/, f + ' works although nobody looks');
const safe = s => s.replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"><div><header><h1>WhatsApp</h1><button aria-label="Menu"><svg width="24" height="24"></svg></button></header>
<div id="side"><div id="pane-side"><div role="row">A</div></div></div><div id="main"><header>A</header><div role="row" data-id="1">a</div><footer><div contenteditable="true"></div></footer></div></div></div>
<script>
let away = false; Object.defineProperty(document, 'hidden', { get: () => away }); Object.defineProperty(document, 'visibilityState', { get: () => away ? 'hidden' : 'visible' });
window.WAk = { setOverlayOpen() {}, toast() {}, packNews: () => 0 };
// Every timer remembers who set it, every search is counted for the timer that asked for it.
const work = {}, set = window.setInterval; let file = '', now = '';
window.setInterval = (f, ms, ...rest) => { const mine = file; return set(() => { const before = now; now = mine; try { f(); } finally { now = before; } }, ms, ...rest); };
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16); window.cancelAnimationFrame = clearTimeout; // frames do not come reliably without a window
for (const n of ['setTimeout', 'requestAnimationFrame']) { const real = window[n]; window[n] = (f, ...rest) => { const mine = now; return mine ? real((...a) => { const before = now; now = mine; try { f(...a); } finally { now = before; } }, ...rest) : real(f, ...rest); }; }
for (const [p, n] of [[Element.prototype, 'querySelectorAll'], [Document.prototype, 'querySelectorAll'], [Element.prototype, 'querySelector'], [Document.prototype, 'querySelector'], [Document.prototype, 'getElementById'], [Element.prototype, 'getBoundingClientRect']]) {
  const real = p[n]; p[n] = function (...a) { if (now) work[now] = (work[now] || 0) + 1; return real.apply(this, a); };
}
</script>
${files.map(f => `<script>file=${JSON.stringify(f)};try{${safe(readFileSync(new URL(f, dir), 'utf8'))}\n}catch(e){(window.broken||=[]).push(file+': '+e.message)}</script>`).join('\n')}
<script>(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), clear = () => { for (const k in work) delete work[k]; }, out = { broken: window.broken || [] };
  file = ''; await wait(1000); clear(); await wait(4000); out.seen = { ...work };
  away = true; document.dispatchEvent(new Event('visibilitychange')); await wait(300); clear(); await wait(4000); out.hidden = { ...work };
  away = false; document.dispatchEvent(new Event('visibilitychange')); clear(); await wait(4000); out.back = { ...work };
  document.body.innerHTML = '<pre id="result"></pre>'; document.getElementById('result').textContent = 'RESULT' + JSON.stringify(out) + 'END';
})();</script></body></html>`;
const tmp = mkdtempSync(join(tmpdir(), 'wak-hidden-'));
try {
  writeFileSync(join(tmp, 'index.html'), html);
  const run = spawnSync(process.env.CHROMIUM_BIN || 'chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--window-size=384,750', '--virtual-time-budget=20000', '--user-data-dir=' + join(tmp, 'p'), '--dump-dom', 'file://' + join(tmp, 'index.html')], { encoding: 'utf8', timeout: 60000 });
  const found = /RESULT(.*?)END<\/pre>/s.exec(run.stdout);
  assert.ok(found, 'no result: ' + String(run.stderr).slice(-600));
  const r = JSON.parse(found[1].replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&'));
  assert.deepEqual(r.broken, [], 'a plugin failed to start');
  for (const f of busy) assert.ok(r.seen[f] > 0, 'the test does not see the timer of ' + f + ': ' + JSON.stringify(r.seen));
  assert.deepEqual(r.hidden, {}, 'works although nobody looks');
  for (const f of busy) assert.ok(r.back[f] > 0, 'does not return: ' + f + ' ' + JSON.stringify(r.back));
  console.log('ok: appearance timers rest while WAk is hidden and return with it');
} finally { rmSync(tmp, { recursive: true, force: true }); }
