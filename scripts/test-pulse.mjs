import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Phone recording 26300: after "Send" every timer of the page stopped while the picture and touch still worked, so no message left.
const plugin = readFileSync(new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"><div id="main"><header>x</header><div role="row"><div data-id="a" id="film" style="height:60px">Sekret Romek</div></div><footer><div contenteditable="true" role="textbox" id="box">tajne</div><button id="send">w</button></footer></div></div>
<script>const T = window.setTimeout.bind(window), wait = ms => new Promise(r => T(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }; let dead = false, frozen = false;
const I = window.setInterval.bind(window); window.setInterval = (f, ms) => I(() => { if (!dead) f(); }, ms); window.setTimeout = (f, ms, ...a) => T(function go() { if (dead) T(go, 100); else f(...a); }, ms); window.requestAnimationFrame = f => T(function go() { if (frozen) T(go, 50); else f(performance.now()); }, 16);</script>
<script>try{${plugin}}catch(e){window.failed=e.message}</script><script>(async () => { try {
  check(!window.failed, window.failed); const bar = () => document.getElementById('wak-pulse'), notes = () => JSON.parse(localStorage.getItem('wak_pulse_notes') || '[]'), send = document.getElementById('send'), film = document.getElementById('film');
  const touch = (el, type = 'touchstart') => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: [{ clientX: 1, clientY: 1 }] }));
  await wait(3500); touch(film); await wait(2000); check(!bar() && !notes().length, 'alarm on a healthy page');
  dead = frozen = true; await wait(8000); dead = false; touch(film); T(() => { frozen = false; }, 60); await wait(3000); check(!bar(), 'alarm after a return from the background');
  await wait(3500); touch(send); send.click(); dead = true; await wait(3500); check(!bar(), 'alarm without a touch'); touch(film); await wait(2500);
  check(bar() && notes().length === 1, 'dead timers not noticed'); const n = notes()[0]; check(/zegary stoją od [3-9]/.test(n) && n.includes('click pole/button') && n.includes('klatki'), 'note: ' + n); check(!/Sekret|Romek|tajne/.test(n), 'private words: ' + n);
  touch(film); await wait(2500); check(document.querySelectorAll('#wak-pulse').length === 1 && notes().length === 1, 'two bars'); bar().querySelectorAll('button')[1].click(); check(!bar(), 'not closed'); dead = false;
  // the second tap on "Send" lands on a message, because the keyboard has just gone
  let opened = 0; film.addEventListener('click', () => opened++); const click = el => el.dispatchEvent(Object.assign(new MouseEvent('click', { bubbles: true, cancelable: true }), { __wakTest: true }));
  touch(send); click(film); check(opened === 0, 'film opened by a tap that began on Send'); touch(film); click(film); check(opened === 1, 'an ordinary tap on a film blocked');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })()</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-pulse-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'p'), '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*data-res[^>]*>/.exec(res.stdout) || ['no result'])[0]);
  console.log('Pulse: stopped timers are noticed and noted without private words, no alarm on a healthy page, a tap begun on Send does not open a film.');
} finally { rmSync(dir, { recursive: true, force: true }); }
