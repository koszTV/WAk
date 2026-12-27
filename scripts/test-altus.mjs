import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { build } from '../desktop/altus/build.mjs';

// One script with chosen add-ons for the Altus desktop client: up to date, starts in the wrapper of Altus, Enter waits, Esc takes it back.
const code = build();
assert.equal(readFileSync(new URL('../desktop/altus/WAk-Altus.js', import.meta.url), 'utf8'), code, 'Run: node desktop/altus/build.mjs');
assert.ok(!/XMLHttpRequest|sendBeacon|new WebSocket|eval\(|importScripts/.test(code), 'must stay on this computer');
const local = code.replace('location.hostname !== "web.whatsapp.com" || ', '').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="side"></div><div id="main" style="height:600px;width:700px"><header><span title="Ola">Ola</span><button aria-label="Menu"><svg></svg></button></header><div style="height:450px;background:#161717"><div role="row"><div data-id="a">Hej</div></div></div><footer><div contenteditable="true" role="textbox" style="width:400px;height:22px"></div><button aria-label="Wyślij"><span data-icon="send">s</span></button></footer></div></div>
<script>Object.defineProperty(window, 'indexedDB', { value: { open() { throw Error('no database'); } } }); // it runs on real time, the rest of this page does not
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), sent = [], box = $('[contenteditable]');
$('footer button').onclick = () => { sent.push(box.textContent); setTimeout(() => { box.textContent = ''; }, 25); };
const key = (k, more) => { const e = new KeyboardEvent('keydown', { key: k, code: k === 'w' ? 'KeyW' : k, bubbles: true, composed: true, cancelable: true, ...more }); box.dispatchEvent(e); return e.defaultPrevented; };</script>
<script>(async () => {\n  try {\n${local}\n  } catch (error) { window.failed = error.message; }\n})();</script>
<script>(async () => { try {
  for (let i = 0; i < 100 && !$('#wak-altus') && !window.failed; i++) await wait(100); check(!window.failed, window.failed); await wait(300); const menu = $('#wak-altus').shadowRoot; check(menu, 'menu');
  box.focus(); box.textContent = 'raz'; check(key('Enter') && !sent.length, 'Enter does not wait'); await wait(500); check(key('Escape'), 'Esc'); await wait(6000); check(!sent.length && box.textContent === 'raz', 'Esc does not take it back');
  key('Enter'); await wait(5600); check(sent.join() === 'raz', 'not sent once: ' + sent); box.textContent = 'dwa'; key('Enter'); check(key('n'), 'typing'); await wait(400); check(sent.join() === 'raz,dwa' && box.textContent === 'n', 'next message: ' + sent + '|' + box.textContent);
  box.textContent = 'hej @o'; check(!key('Enter'), 'Enter must choose a mention'); check(!key('Enter', { shiftKey: true }), 'new line');
  key('w', { altKey: true }); check(menu.querySelectorAll('.tool').length === 6 && !/Nie uruchomił/.test(menu.textContent), 'add-ons: ' + menu.textContent); menu.querySelector('[data-live=stars]').click(); await wait(200);
  check($('#main wak-live') && getComputedStyle($('#main > div')).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle($('#wak-altus-under div')).backgroundColor === 'rgb(22, 23, 23)', 'background'); menu.querySelector('[data-live=none]').click(); await wait(100); check(!$('#main wak-live') && !$('#wak-altus-under') && getComputedStyle($('#main > div')).backgroundColor === 'rgb(22, 23, 23)', 'background after');
  check(key('Escape') && !menu.querySelector('.card'), 'Esc closes'); check($('#wak-notes-btn'), 'notes');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-altus-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=1200,800', '--virtual-time-budget=40000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Altus script: up to date, six add-ons start, Enter waits and Esc takes back, the next message sends the previous one, animated background and back.');
} finally { rmSync(dir, { recursive: true, force: true }); }
