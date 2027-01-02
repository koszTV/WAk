import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Android WebView answers "prompt" about the camera for ever (aw_permission_manager.cc), so WhatsApp's
// camera button did nothing on a phone recording of 1.2.1. The page here behaves like that button.
const source = readFileSync(process.env.CAMERA_PLUGIN || new URL('../plugins/call-camera.js', import.meta.url), 'utf8');
const TRUST = 'if (!e.isTrusted) return;';
assert.ok(source.includes(TRUST), 'only a real touch may open the camera');
const code = source.replace(TRUST, '').replaceAll('</script', '<\\/script');
const page = mode => `<!doctype html><html><head><meta charset="utf-8"></head><body>
<div data-wak-call-root><button id="cam" aria-label="Włącz kamerę"><span data-icon="videocam-off"><svg width="20" height="20"></svg></span></button><button id="pick" aria-label="Opcje kamery"><span data-icon="chevron-down"></span></button>
<button id="mic" aria-label="Wycisz mikrofon"><span data-icon="mic"></span></button></div><button id="outside" aria-label="Rozmowa wideo">x</button>
<script>
const mode = ${JSON.stringify(mode)}, wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
let talk = true, live = 0, opened = [], toasts = [], infos = [], changes = 0, devices = 0, micFails = null;
window.WAk = { toast: t => toasts.push(t) };
window.__wakCallAudioTraceV1 = () => ({ inCall: talk });
console.info = t => infos.push(String(t));
// WebView: always "prompt", whatever was allowed before.
class Status extends EventTarget { constructor(name) { super(); this._n = name; } get name() { return this._n; } get state() { return mode === 'blocked' ? 'denied' : 'prompt'; } }
window.PermissionStatus = Status;
Object.defineProperty(navigator, 'permissions', { configurable: true, value: { query: async d => new Status(d.name === 'camera' ? 'video_capture' : 'audio_capture') } });
const md = new EventTarget();
md.getUserMedia = async ask => {
  await wait(120);
  opened.push(ask);
  if (micFails && !ask.video) throw micFails;
  if (mode === 'refused' && ask.video) throw new DOMException('no', 'NotAllowedError');
  if (mode === 'picky' && ask.video?.deviceId) throw new DOMException('no', 'OverconstrainedError');
  const track = new EventTarget();
  Object.assign(track, { kind: 'video', readyState: 'live', getSettings: () => ({ width: 640, height: 480 }), stop() { if (this.readyState === 'live') live--; this.readyState = 'ended'; } });
  if (ask.video) live++;
  return { getVideoTracks: () => ask.video ? [track] : [], getTracks: () => [track] };
};
Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: md });
md.addEventListener('devicechange', () => devices++);
const early = new Status('camera'); // asked before the add-on started
early.addEventListener('change', () => changes++);
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed);
  let on = false, taps = 0;
  const state = async name => (await navigator.permissions.query({ name })).state;
  void early.state;
  document.getElementById('cam').onclick = async () => {
    taps++;
    if (mode === 'asks' && await state('camera') !== 'granted') (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach(t => t.stop());
    if (await state('camera') !== 'granted') return; // WhatsApp gives up here
    try { await navigator.mediaDevices.getUserMedia({ video: { deviceId: 'x', width: 1280 } }); on = !on; } catch (_) {}
  };
  const touch = async id => { document.getElementById(id).click(); await wait(6500); };
  check(await state('camera') === (mode === 'blocked' ? 'denied' : 'prompt'), 'a grant without a real camera');
  await touch('outside'); await touch('pick'); await touch('mic');
  check(opened.length === 0, 'the camera was opened by another button');
  talk = false; await touch('cam'); check(mode === 'asks' || opened.length === 0, 'the camera was opened without a call');
  if (mode === 'asks') { check(on && live === 1, 'the page itself could not turn the camera on'); check(taps === 1, 'an extra tap'); on = false; live = 0; taps = 0; opened = []; }
  talk = true; if (mode !== 'asks') taps = 0;
  await touch('cam');
  if (mode === 'refused' || mode === 'blocked' && !on) {
    if (mode === 'refused') { check(!on && await state('camera') === 'prompt', 'a refusal was hidden'); check(/Uprawnienia/.test(toasts.join()) && infos.some(t => /NotAllowedError/.test(t)), 'nothing said about the refusal'); check(opened.length === 1 && taps === 1, 'asked again after a refusal'); }
    else check(await state('camera') === 'denied', 'a denied camera shown as granted');
  } else {
    check(on, 'camera still off: ' + JSON.stringify(window.__wakCallCameraV1()));
    check(live === 1, 'open cameras: ' + live);
    check(taps === (mode === 'asks' ? 1 : 2), 'taps ' + taps);
    check(await state('camera') === 'granted' && await state('microphone') === 'prompt', 'wrong permission changed');
    check(changes === 1 && devices === 1, 'page not told about the camera ' + changes + '/' + devices);
    check(toasts.length === 0, toasts.join());
    // Turning off and on again is left to the page alone.
    const n = taps; await touch('cam'); check(taps === n + 1, 'tapped again by itself');
  }
  await navigator.mediaDevices.getUserMedia({ audio: true });
  check(opened.at(-1).audio === true && !('video' in opened.at(-1)), 'the microphone request was changed');
  // The report gets the reason, never the text of the page; the page gets the very same error.
  const notes = () => JSON.parse(localStorage.getItem('wak_capture_notes') || '[]');
  const old = notes().length; check((mode === 'refused') === notes().some(n => n.includes(' · kamera · błąd na stronie: NotAllowedError')), 'camera refusal ' + notes());
  micFails = new DOMException('Could not start audio source', 'NotReadableError'); let got = null;
  try { await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { got = e; }
  await wait(50); check(got === micFails, 'the page got another error');
  check(notes().length === old + 1 && /^\\d\\d\\.\\d\\d \\d\\d:\\d\\d:\\d\\d · mikrofon · błąd na stronie: NotReadableError \\(Could not start audio source\\) · odpowiedź po [\\d.]+ s · na ekranie od [\\d.]+ s, strona od [\\d.]+ s/.test(notes().at(-1)), 'microphone refusal ' + notes().at(-1));
  micFails = new DOMException('Jan 600700800', 'AbortError');
  for (let i = 0; i < 15; i++) try { await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (_) {}
  await wait(50); check(notes().length === 12 && !JSON.stringify(notes()).includes('600700800'), 'private text or too many notes ' + notes());
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean)
  .find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
for (const mode of ['silent', 'asks', 'picky', 'refused', 'blocked']) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-camera-'));
  try {
    writeFileSync(join(dir, 'page.html'), page(mode));
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run',
      '--virtual-time-budget=90000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 90000, maxBuffer: 16 * 1024 * 1024 });
    const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
    assert.match(body, /data-result="pass"/, mode + ': ' + body);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log('Call camera: a real capture counts as consent, the button works in both variants, refusals stay refusals, the microphone is untouched.');
