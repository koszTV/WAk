import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Recording of 28 December: a film before sending was a big grey icon, and the first button above an enlarged photo was cut. Mock page only.
const plugin = readFileSync(new URL('../plugins/video-send-fix.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62"><head><meta charset="utf-8"><style>body{margin:0;width:384px}</style></head><body><div id="app"><div id="main"></div></div>
<script>Object.defineProperty(window, 'innerWidth', { value: 384 }); try { ${plugin} } catch (e) { window.failed = e.message; }</script>
<script>const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
(async () => { try {
  check(!window.failed, window.failed);
  const film = poster => { const v = document.createElement('video'); if (poster) v.poster = poster; let at = 0; Object.defineProperties(v, { duration: { value: 24 }, currentTime: { get: () => at, set: x => at = x } }); const d = document.createElement('div'); d.append(v); document.body.append(d); return v; };
  const v = film(), kept = film('data:image/png;base64,iVBORw0KGgo='); await wait(50); check(v.poster.startsWith('data:image/gif'), 'grey icon stays'); check(kept.poster.startsWith('data:image/png'), 'own picture of a film replaced');
  v.dispatchEvent(new Event('loadedmetadata')); check(v.currentTime > 0 && v.currentTime <= 0.1, 'first frame not asked for');
  const bar = n => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;top:0;left:0;width:368px;height:56px;display:flex;justify-content:flex-end;gap:4px;padding:0 8px'; d.innerHTML = Array.from({ length: n }, (_, i) => '<div style="padding:0 2px"><button style="width:48px;height:48px;padding:8px"><span data-icon="' + (i === 6 % n ? 'ic-download' : 'b' + i) + '" style="display:block;width:24px;height:24px"></span></button></div>').join(''); document.body.append(d); return d; };
  const wide = bar(8); await wait(700); const r = [...wide.querySelectorAll('button')].map(b => b.getBoundingClientRect()); check(Math.min(...r.map(b => b.left)) >= 0 && Math.max(...r.map(b => b.right)) <= 384.5 && r.every(b => b.width >= 40), 'buttons above the photo ' + Math.min(...r.map(b => b.left)) + ' ' + r[0].width);
  wide.remove(); const small = bar(5); await wait(700); check(!small.hasAttribute('data-wak-fitbar'), 'a bar that fits was changed');
  document.body.dataset.result = 'pass';
} catch (e) { document.body.dataset.result = 'fail'; document.body.dataset.reason = e.message; } })();</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-media-')), file = join(dir, 'p.html');
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  writeFileSync(file, html);
  const out = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--user-data-dir=' + join(dir, 'c'), '--virtual-time-budget=15000', '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 90000 });
  assert.match(out.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(out.stdout) || ['no page'])[0]);
  console.log('Media preview: first frame of a film instead of the grey icon, buttons above an enlarged photo fit a narrow screen.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
