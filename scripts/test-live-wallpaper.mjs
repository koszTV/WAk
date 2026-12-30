import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Animations behind the messages: chosen in Theme Studio, drawn only while the chat is visible, never in the way of other add-ons.
const read = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8');
const engine = process.env.LIVE_PLUGIN ? readFileSync(process.env.LIVE_PLUGIN, 'utf8') : read('live-wallpaper.js'), studio = read('theme-studio.js');
const entry = JSON.parse(read('List.json')).find(p => p.file === 'live-wallpaper.js');
assert.ok(entry?.optional && entry.tool);
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|console\.|AudioContext|captureStream|https?:\/\/|\.body\b(?!\s*[.)])/.test(engine), 'must only draw');
const safe = s => s.replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62 wak-mode-chat"><head><meta charset="utf-8"><style>#main{height:600px;background:#0b141a;display:flex;flex-direction:column}#shell{flex:1;background:#161717}</style></head><body style="margin:0"><div id="app"><div id="main"><header><span title="Ola">Ola</span></header><div id="shell"><div role="row"><div data-id="false_1@c.us_A"><div class="message-in">Hej</div></div></div></div><footer><div contenteditable="true"></div></footer></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), root = document.documentElement;
let later = 0; const clock = performance.now.bind(performance); performance.now = () => clock() + later;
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
  const peek = q('wak-live'); check(peek && ink(peek) > 20, 'nothing in the preview'); check(live(), 'not shown behind the editor');
  tap('[data-act=cancel]'); await wait(100); check(!live() && !state().running && getComputedStyle($('#main')).isolation === 'auto', 'cancel leaves it');
  // opened from the list of chats, where no chat exists yet
  const open = $('#main'), place = open.parentElement; open.remove(); await wait(50);
  __wakHubTools['live-wallpaper.js'](); tap('[data-live=snow]'); await wait(200); const alone = q('wak-live'); check(alone && ink(alone) > 20, 'nothing in the preview without an open chat');
  const still = print(alone); await wait(200); check(print(alone) !== still, 'the preview stands still without an open chat'); tap('[data-act=cancel]'); await wait(100); check(!state().running, 'the preview goes on after closing'); place.append(open); await wait(50);
  __wakHubTools['live-wallpaper.js'](); tap('[data-live=snow]'); tap('[data-act=save]'); await wait(300);
  check(live() && live().parentElement === $('#main') && ink(live()) > 40, 'no snow in the chat'); check(!ui(), 'editor open');
  check(getComputedStyle(live()).zIndex === '-1' && getComputedStyle(live()).pointerEvents === 'none' && getComputedStyle($('#main')).isolation === 'isolate', 'layer');
  check(getComputedStyle($('#shell')).backgroundColor === 'rgba(0, 0, 0, 0)', 'the page covers it: ' + getComputedStyle($('#shell')).backgroundColor);
  check(!document.querySelector('#main canvas, #main video'), 'other add-ons would take it for the photo editor');
  const one = print(live()); await wait(200); check(print(live()) !== one, 'does not move');
  // Nobody touches the screen: it slows down, stops and keeps the last picture. A touch moves it again.
  later += 25000; await wait(300); check(state().running, 'stops too early');
  later += 7000; await wait(2500); check(!state().running && queue.size === 0, 'draws although nobody touches the screen');
  const rest = print(live()); check(ink(live()) > 40, 'empty after stopping'); await wait(1700); check(print(live()) === rest && !state().running, 'moves again by itself');
  window.dispatchEvent(new Event('pointerdown')); await wait(400); check(state().running && print(live()) !== rest, 'a touch does not wake it');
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
  __wakHubTools['live-wallpaper.js'](); check(!q('[data-act=live-tilt]'), 'offers a tilt that the phone cannot tell'); tap('[data-act=cancel]');
  __wakLive.set({ kind: 'snow', tilt: true }); await wait(50); for (let i = 0; i < 30; i++) window.dispatchEvent(Object.assign(new Event('deviceorientation'), { gamma: i ? 20 : 0, beta: 40 })); check(__wakLive.sensor(), 'sensor ignored');
  __wakHubTools['live-wallpaper.js'](); check(q('[data-act=live-tilt]'), 'no choice of the tilt'); tap('[data-act=cancel]');
  // an own film: silent, plays only while the chat is visible, stands on a call, and does not need frames of ours
  let plays = 0, going = false; Object.defineProperty(HTMLVideoElement.prototype, 'paused', { get: () => !going }); HTMLVideoElement.prototype.play = async function () { plays++; going = true; this.dispatchEvent(new Event('playing')); }; HTMLVideoElement.prototype.pause = () => { going = false; }; HTMLVideoElement.prototype.load = () => {}; let given = ''; Object.defineProperty(HTMLVideoElement.prototype, 'src', { configurable: true, get: () => given, set: v => { given = v; } });
  __wakLive.set({ kind: null, tilt: false, photo: { url: 'data:,', film: 'data:video/mp4,x', w: 500, big: 596, shade: 'rgba(0,0,0,.2)' } }); await wait(50); const movie = live().shadowRoot.querySelector('video');
  check(going && movie.muted && movie.volume === 0 && movie.loop && state().film && !state().running, 'film: ' + JSON.stringify(state())); check(!document.querySelector('#main video'), 'other add-ons would take the film for the editor');
  root.classList.replace('wak-mode-chat', 'wak-mode-list'); await wait(50); check(!going, 'film plays in the list'); root.classList.replace('wak-mode-list', 'wak-mode-chat'); await wait(50); check(going, 'film does not come back');
  window.__wakCallAudioTraceV1 = () => ({ inCall: true }); __wakLive.check(); check(!going, 'film plays during a call'); delete window.__wakCallAudioTraceV1; battery.charging = false; battery.dispatchEvent(new Event('chargingchange')); await wait(50); check(!going && live().style.visibility === 'hidden', 'weak battery shows the photo'); battery.charging = true; battery.dispatchEvent(new Event('chargingchange')); await wait(50); check(going, 'charging');
  movie.dispatchEvent(new Event('error')); check(getComputedStyle(movie).opacity !== '1' || !state().film, 'a broken film covers the photo');
  __wakLive.set({ kind: 'rain', photo: { url: 'data:,', film: 'data:video/mp4,y', w: 500, shade: 'none' } }); await wait(100); check(going && state().running && ink(live()) > 20, 'rain on a film'); __wakLive.set(null); await wait(50); check(!live() && !going, 'film stays');
  // the photo moves by itself, never shows its edge, and the app may tell how the phone is tilted
  let asked = 0; const svg = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800"><rect width="400" height="800" fill="red"/></svg>');
  __wakLive.set({ kind: null, tilt: true, photo: { url: svg, w: 500, big: 596, shade: 'rgba(0,0,0,.2)' } }); await wait(100);
  const reach = async move => { __wakLive.set({ kind: null, tilt: true, move, photo: { url: svg, w: 500, big: 596, shade: 'rgba(0,0,0,.2)' } }); let top = 0; for (let i = 0; i < 26; i++) { await wait(250); const m = /translate3d[(](-?[0-9.]+)px, ?(-?[0-9.]+)px/.exec(live().shadowRoot.querySelector('div').style.transform); top = Math.max(top, Math.abs(m[1]), Math.abs(m[2])); } return top; };
  const none = await reach(0), little = await reach(undefined), much = await reach(100); check(none === 0 && little > 2 && little < 6 && much > 18 && much <= 26, 'strength of the movement: ' + [none, little, much]);
  const photo = live().shadowRoot.querySelector('div'), edge = () => { const a = photo.getBoundingClientRect(), b = live().getBoundingClientRect(); return Math.max(a.left - b.left, a.top - b.top, b.right - a.right, b.bottom - a.bottom); };
  let far = -99, spots = new Set(); for (let i = 0; i < 60; i++) { await wait(100); far = Math.max(far, edge()); spots.add(photo.style.transform); }
  check(spots.size > 40, 'the photo stands still: ' + spots.size); check(far <= 0, 'edge of the photo visible: ' + far);
  window.WAk.tilt = () => { asked++; return asked % 400 < 200 ? '55.0,70.0' : '-55.0,-70.0'; }; far = -99;
  for (let i = 0; i < 150; i++) { await wait(100); far = Math.max(far, edge()); } check(asked > 100 && far <= 0, 'tilt from the app: ' + asked + ' ' + far);
  // held almost upright, and upside down above the head: every small tilt still counts, without a jump at the end of the scale
  const shift = async (a, b, axis) => { __wakLive.set(null); await wait(50); let now = a; window.WAk.tilt = () => { asked++; return now; }; __wakLive.set({ kind: null, tilt: true, move: 0, photo: { url: svg, w: 500, big: 596, shade: 'rgba(0,0,0,.2)' } }); await wait(300); now = b; await wait(500); return Number(/translate3d[(](-?[0-9.]+)px, ?(-?[0-9.]+)px/.exec(live().shadowRoot.querySelector('div').style.transform)[axis]); };
  const up = await shift('0.0,82.0', '0.0,92.0', 2), over = await shift('0.0,176.0', '0.0,-174.0', 2), side = await shift('0.0,60.0', '10.0,60.0', 1);
  check([up, over, side].every(v => v < -6 && v > -14), 'tilt of 10 degrees: ' + [up, over, side]);
  root.classList.replace('wak-mode-chat', 'wak-mode-list'); await wait(100); const then = asked; await wait(500); check(asked === then, 'asks about the tilt although nobody looks'); root.classList.replace('wak-mode-list', 'wak-mode-chat');
  delete window.WAk.tilt; __wakLive.set(null); await wait(50); check(!live(), 'photo stays');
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
    '--virtual-time-budget=130000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 150000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Live wallpaper: four effects behind the messages, rests out of sight and on a weak battery, follows voice messages, own look for one chat, clean cancel.');
} finally { rmSync(dir, { recursive: true, force: true }); }
