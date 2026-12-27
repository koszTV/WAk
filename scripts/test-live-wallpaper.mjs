import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Animations behind the messages: chosen in Theme Studio, drawn only while the chat is visible, never in the way of other add-ons.
const read = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8');
const engine = read('live-wallpaper.js'), studio = read('theme-studio.js');
const entry = JSON.parse(read('List.json')).find(p => p.file === 'live-wallpaper.js');
assert.ok(entry?.optional && entry.tool);
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|console\.|AudioContext|captureStream|https?:\/\/|\.body\b(?!\s*[.)])/.test(engine), 'must only draw');
const safe = s => s.replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62 wak-mode-chat"><head><meta charset="utf-8"><style>#main{height:600px;background:#0b141a;display:flex;flex-direction:column}#shell{flex:1;background:#161717}</style></head><body style="margin:0"><div id="app"><div id="main"><header><span title="Ola">Ola</span></header><div id="shell"><div role="row"><div data-id="false_1@c.us_A"><div class="message-in">Hej</div></div></div></div><footer><div contenteditable="true"></div></footer></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), root = document.documentElement;
let queue = new Map(), nr = 0; window.requestAnimationFrame = f => { queue.set(++nr, f); return nr; }; window.cancelAnimationFrame = i => { queue.delete(i); };
let frames = 0; setInterval(() => { const now = [...queue.values()]; queue = new Map(); for (const f of now) f(performance.now()); }, 16);
const battery = Object.assign(new EventTarget(), { level: 0.9, charging: false }); navigator.getBattery = async () => battery;
let hidden = 'visible'; Object.defineProperty(document, 'visibilityState', { get: () => hidden });
window.toasts = []; window.WAk = { toast: t => toasts.push(t), hubTools: () => true };
const media = Object.assign(new EventTarget(), { matches: false }), realMedia = window.matchMedia.bind(window); window.matchMedia = q => q.includes('reduced-motion') ? media : realMedia(q);
const chat = { id: { _serialized: '1@c.us' }, formattedTitle: 'Ola', msgs: { getModelsArray: () => [] } };
window.require = n => { if (n === 'WAWebCollections') return { Chat: { getActive: () => chat, getModelsArray: () => [chat] }, Msg: { get: id => id === 'V' ? { waveform: new Uint8Array([0, 0, 0, 0, 100, 100, 100, 100]) } : null } }; throw Error('missing'); };
const ink = host => { const c = host.shadowRoot.querySelector('canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n; };
const print = host => host.shadowRoot.querySelector('canvas').toDataURL();
</script>
<script>try{${safe(studio)}}catch(e){window.failed=e.message}</script>
<script>(async () => { try {
  check(!window.failed, window.failed);
  const ui = () => $('#wak-theme-studio-host')?.shadowRoot, q = s => ui().querySelector(s), tap = s => q(s).click();
  // without the engine: explained, nothing broken
  __wakHubTools['theme-studio.js'](); tap('[data-tab=wall]'); check(!q('[data-live]') && /Żywe tapety/.test(q('.body').textContent), 'note about the missing add-on'); tap('[data-act=cancel]');
  (0, eval)(document.getElementById('engine').textContent); await wait(50);
  const live = () => $('#wak-live'), state = () => __wakLive.state();
  check(!live() && !state().running && queue.size === 0, 'works without being asked');
  __wakHubTools['live-wallpaper.js'](); check(q('[data-live=snow]') && q('.sample').dataset.screen === 'chat', 'the Hub button leads to the choice');
  tap('[data-live=snow]'); await wait(300);
  const peek = q('.talk wak-live'); check(peek && ink(peek) > 20, 'nothing in the preview'); check(live(), 'not shown behind the editor');
  tap('[data-act=cancel]'); await wait(100); check(!live() && !state().running && getComputedStyle($('#main')).isolation === 'auto', 'cancel leaves it');
  __wakHubTools['live-wallpaper.js'](); tap('[data-live=snow]'); tap('[data-act=save]'); await wait(300);
  check(live() && live().parentElement === $('#main') && ink(live()) > 40, 'no snow in the chat'); check(!ui(), 'editor open');
  check(getComputedStyle(live()).zIndex === '-1' && getComputedStyle(live()).pointerEvents === 'none' && getComputedStyle($('#main')).isolation === 'isolate', 'layer');
  check(getComputedStyle($('#shell')).backgroundColor === 'rgba(0, 0, 0, 0)', 'the page covers it: ' + getComputedStyle($('#shell')).backgroundColor);
  check(!document.querySelector('#main canvas, #main video'), 'other add-ons would take it for the photo editor');
  const one = print(live()); await wait(200); check(print(live()) !== one, 'does not move');
  // rests whenever nobody sees it
  for (const [name, off, on] of [['chat list', () => root.classList.replace('wak-mode-chat', 'wak-mode-list'), () => root.classList.replace('wak-mode-list', 'wak-mode-chat')],
    ['background', () => { hidden = 'hidden'; document.dispatchEvent(new Event('visibilitychange')); }, () => { hidden = 'visible'; document.dispatchEvent(new Event('visibilitychange')); }],
    ['weak battery', () => { battery.level = 0.15; battery.dispatchEvent(new Event('levelchange')); }, () => { battery.charging = true; battery.dispatchEvent(new Event('chargingchange')); }]]) {
    off(); await wait(100); check(!state().running, 'still drawing: ' + name); on(); await wait(100); check(state().running, 'does not come back: ' + name);
  }
  // Android without animations: a still picture and an explanation
  media.matches = true; media.dispatchEvent(new Event('change')); await wait(100); check(!state().running && ink(live()) > 40, 'moves although animations are off');
  __wakHubTools['live-wallpaper.js'](); check(q('[data-calm]'), 'no explanation'); tap('[data-act=cancel]'); media.matches = false; media.dispatchEvent(new Event('change')); await wait(100); check(state().running, 'stays still');
  // the page builds the chat again
  const old = $('#main'), copy = old.cloneNode(true); copy.querySelector('#wak-live')?.remove(); old.replaceWith(copy); await wait(1700); check(live()?.parentElement === copy && document.querySelectorAll('#wak-live').length === 1, 'lost after a new chat');
  // follows the loudness of a voice message, taken from its graph
  let at = 1; window.__wakVoiceNow = () => ({ id: 'V', at, length: 8, playing: true }); await wait(400); check(state().loud < 0.1, 'loud in a silent part: ' + state().loud); at = 6; await wait(400); check(state().loud > 0.8, 'quiet in a loud part: ' + state().loud);
  window.__wakVoiceNow = () => null; await wait(1200); check(state().loud < 0.05, 'stays loud');
  // depth
  __wakHubTools['live-wallpaper.js'](); tap('[data-act=live-tilt]'); tap('[data-act=save]'); await wait(100);
  for (let i = 0; i < 30; i++) window.dispatchEvent(Object.assign(new Event('deviceorientation'), { gamma: i ? 20 : 0, beta: 40 })); check(__wakLive.sensor(), 'sensor ignored');
  // every effect draws; own look for one chat; a preset keeps it; stored values are checked
  for (const kind of ['rain', 'stars', 'aurora']) { __wakHubTools['live-wallpaper.js'](); tap('[data-live=' + kind + ']'); tap('[data-act=save]'); await wait(300); check(state().kind === kind && ink(live()) > 20, kind + ' is empty'); }
  __wakHubTools['theme-studio.js'](); tap('[data-tab=themes]'); [...ui().querySelectorAll('.card')].find(c => c.textContent === 'Granat').click(); tap('[data-act=save]'); check(state().kind === 'aurora', 'a colour preset removes the animation');
  __wakHubTools['theme-studio.js'](); tap('[data-scope=chat]'); tap('[data-tab=wall]'); tap('[data-live=none]'); tap('[data-act=save]'); await wait(100); const saved = JSON.parse(localStorage.getItem('wak_theme_studio_v1')); check(!live() && saved.theme.live === 'aurora' && Object.values(saved.chats)[0].live === null, 'one chat without it');
  __wakHubTools['theme-studio.js'](); tap('[data-tab=themes]'); tap('[data-act=reset]'); tap('[data-act=save]'); await wait(100); check(JSON.parse(localStorage.getItem('wak_theme_studio_v1')).theme.live === null, 'reset');
  __wakLive.set({ kind: 'constructor' }); check(!state().running && state().kind === null, 'unknown effect');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();</script>
</body></html>`.replace('<script>(async', `<script type="text/plain" id="engine">${safe(engine)}</script><script>(async`);
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-live-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Live wallpaper: four effects behind the messages, rests out of sight and on a weak battery, follows voice messages, own look for one chat, clean cancel.');
} finally { rmSync(dir, { recursive: true, force: true }); }
