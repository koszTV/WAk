import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A message waits in its box after "Send". It goes out at most once, only from the same chat with the same text, and never after "Undo".
const source = readFileSync(new URL('../plugins/undo-send.js', import.meta.url), 'utf8');
const entry = JSON.parse(readFileSync(new URL('../plugins/List.json', import.meta.url), 'utf8')).find(p => p.file === 'undo-send.js');
assert.ok(entry?.optional && entry.tool);
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|console\.|SendTextMsg|execCommand/.test(source), 'must only delay the tap of the user');
const code = JSON.stringify(source).replaceAll('</', '<\\/');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><button id="wak-back-btn">b</button><div id="app"></div><script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
let disk = {}, sent = [], voice = 0, planned = 0, toasts = [], hidden = false;
window.WAk = { toast: t => toasts.push(t), setOverlayOpen() {}, storeGet: n => disk[n] || '', storeSet: (n, v) => { disk[n] = v; return true; } };
Object.defineProperty(document, 'hidden', { get: () => hidden });
window.__wakHandleBack = () => { open('lista'); return 'page'; };
const app = document.getElementById('app'), box = () => document.querySelector('footer [contenteditable]'), send = () => document.getElementById('send');
function open(name) {
  app.innerHTML = '<div id="main"><header><span title="' + name + '">x</span></header><footer style="position:fixed;left:0;right:0;bottom:0"><div style="display:flex"><button id="clock" aria-label="Zaplanuj: wyślij później">z</button><div contenteditable="true" role="textbox" style="flex:1;min-height:40px"></div><button id="send" aria-label="Wiadomość głosowa" style="width:44px;height:44px"><svg width="20"></svg></button></div></footer></div>';
  document.getElementById('clock').onclick = () => planned++;
  send().onclick = () => { if (send().getAttribute('aria-label') !== 'Wyślij') { voice++; return; } sent.push(name + ':' + box().innerHTML); write(''); };
}
function write(t) { box().innerHTML = t; send().setAttribute('aria-label', t ? 'Wyślij' : 'Wiadomość głosowa'); box().dispatchEvent(new Event('input', { bubbles: true })); }
const bar = () => document.getElementById('wak-undo-send')?.shadowRoot, act = n => bar().querySelector('[data-act=' + n + ']').click();
const expect = (list, why) => check(JSON.stringify(sent) === JSON.stringify(list), why + ': ' + JSON.stringify(sent));
(async () => { try {
  open('Ola'); (0, eval)(${code});
  // ordinary message: after five seconds, once
  write('Hej'); send().click(); await wait(300); expect([], 'sent at once'); check(bar(), 'no arrow');
  const at = () => bar().querySelector('.undo').getBoundingClientRect(), s0 = send().getBoundingClientRect(), foot = document.querySelector('footer').getBoundingClientRect();
  check(at().right <= s0.left && s0.left - at().right < 6 && at().top >= foot.top - 2 && at().bottom <= foot.bottom + 2, 'arrow outside the message bar: ' + JSON.stringify([at(), s0, foot]));
  const turn = () => Number(bar().querySelector('.ring').getAttribute('stroke-dashoffset')), was = turn(); await wait(500); check(turn() > was + 5, 'the ring does not move');
  // over the clock of WhatsApp, which stands between the text and Send
  const timer = document.createElement('button'); timer.style.cssText = 'width:40px;height:40px;margin:0 8px'; send().before(timer); await wait(200); const c = timer.getBoundingClientRect(); check(Math.abs(at().left + 20 - c.left - 20) <= 1, 'not over the clock'); timer.remove();
  await wait(3500); expect([], 'too early'); await wait(900); expect(['Ola:Hej'], 'not sent'); check(!bar(), 'bar left'); await wait(6000); expect(['Ola:Hej'], 'sent again');
  // undo keeps the text and nothing goes out later
  sent = []; write('Źle'); send().click(); await wait(1000); act('undo'); await wait(7000); expect([], 'undone, yet sent'); check(box().innerText === 'Źle' && !bar(), 'text lost');
  // second tap = now; a trembling finger is not a second tap
  send().click(); await wait(100); send().click(); await wait(100); expect([], 'double tap'); await wait(500); send().click(); expect(['Ola:Źle'], 'second tap'); await wait(6000); expect(['Ola:Źle'], 'twice');
  sent = []; write('Teraz'); send().click(); await wait(600); send().click(); expect(['Ola:Teraz'], 'second tap at once');
  // a correction stops it; the same text does not
  sent = []; write('Litrówka'); send().click(); await wait(500); box().dispatchEvent(new Event('input', { bubbles: true })); check(bar(), 'stopped without a change'); write('Literówka'); await wait(6000); expect([], 'sent while editing'); check(/zmieniasz tekst/.test(toasts.at(-1)), 'told');
  write('<img alt="😀">'); send().click(); await wait(500); write('<img alt="😡">'); await wait(6000); expect([], 'another emoji sent');
  // leaving the chat or the app sends it first, into the same chat
  write('Pa'); send().click(); await wait(300); check(window.__wakHandleBack() === 'page', 'back'); expect(['Ola:Pa'], 'left behind'); await wait(6000); expect(['Ola:Pa'], 'twice after leaving');
  sent = []; open('Ola'); write('Tło'); send().click(); await wait(300); hidden = true; document.dispatchEvent(new Event('visibilitychange')); expect(['Ola:Tło'], 'background'); hidden = false;
  sent = []; write('Strzałka'); send().click(); await wait(300); document.getElementById('wak-back-btn').click(); expect(['Ola:Strzałka'], 'arrow');
  // the page changed the chat by itself: never to somebody else
  sent = []; write('Tajne'); send().click(); await wait(300); open('Szef'); write('Tajne'); await wait(6000); expect([], 'sent to another chat'); check(/Tekst czeka/.test(toasts.at(-1)), 'told where');
  // voice, planning and an empty box stay as they were
  open('Ola'); send().click(); check(voice === 1, 'voice button'); write('x'); document.getElementById('clock').click(); check(planned === 1 && !bar(), 'planning'); expect([], 'planned message sent');
  // time from the Hub, remembered
  __wakHubTools['undo-send.js'](); const panel = () => document.getElementById('wak-undo-send-panel')?.shadowRoot; panel().querySelector('[data-s="3"]').click(); check(JSON.parse(disk['undo-send']).seconds === 3 && panel().querySelector('[data-s="3"]').getAttribute('aria-checked') === 'true', 'time');
  check(window.__wakHandleBack() === true && !panel() && box(), 'back closes the panel only'); send().click(); await wait(2700); expect([], 'too early 3'); await wait(600); expect(['Ola:x'], 'three seconds');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-undo-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=90000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Undo send: waits, goes out once from the same chat, never after Undo or a change; leaving sends it; voice and planning untouched.');
} finally { rmSync(dir, { recursive: true, force: true }); }
