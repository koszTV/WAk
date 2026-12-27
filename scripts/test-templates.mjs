import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Own ready texts: put into the message box of the right chat, once, and never sent.
const source = readFileSync(new URL('../plugins/templates.js', import.meta.url), 'utf8');
const entry = JSON.parse(readFileSync(new URL('../plugins/List.json', import.meta.url), 'utf8')).find(p => p.file === 'templates.js');
assert.ok(entry?.optional && entry.tool);
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\/(?!www\.w3\.org)|console\.|sendText|SendTextMsg/.test(source), 'templates must not leave the phone and never send');
const code = JSON.stringify(source).replaceAll('</', '<\\/');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"></div><script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
let disk = {}, refuse = false, sends = 0, toasts = [], overlay = [], swallow = false;
window.WAk = { toast: t => toasts.push(t), setOverlayOpen: v => overlay.push(v), storeGet: n => disk[n] || '', storeSet: (n, v) => { if (refuse) return false; disk[n] = v; return true; } };
window.__wakHandleBack = () => 'page';
const app = document.getElementById('app'), box = () => document.querySelector('footer [contenteditable]');
function open(name) {
  app.innerHTML = '<div id="main"><header><span title="' + name + '">x</span></header><footer style="position:fixed;left:0;right:0;bottom:0;padding:8px"><div style="display:flex;align-items:center"><button style="width:40px;height:40px"><svg width="20"></svg></button>' +
    '<div contenteditable="true" role="textbox" style="flex:1;min-height:40px;white-space:pre-wrap"></div><button id="send" aria-label="Wiadomość głosowa" style="width:44px;height:44px"><svg width="20"></svg></button></div></footer></div>';
  document.getElementById('send').onclick = () => sends++;
  // Like the editor of WhatsApp: it takes a paste itself and may refuse typed text.
  box().addEventListener('input', e => { const el = e.target; if (swallow) setTimeout(() => { el.textContent = ''; }, 40); });
  box().addEventListener('paste', e => { e.preventDefault(); if (swallow === 'all') return; const was = swallow; swallow = false; document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); swallow = was; });
}
const run = () => { delete window.__wakTemplatesV1; document.getElementById('wak-templates')?.remove(); document.getElementById('wak-tpl-btn')?.remove(); (0, eval)(${code}); };
const ui = () => document.getElementById('wak-templates')?.shadowRoot, q = s => ui()?.querySelector(s), btn = () => document.getElementById('wak-tpl-btn');
const uses = () => [...ui().querySelectorAll('.use')], typed = () => box().innerText.replace(/\\n$/, ''), saved = () => JSON.parse(disk.templates).list;
(async () => { try {
  open('Ola'); run(); await wait(250);
  const b = btn().getBoundingClientRect(), mic = document.getElementById('send').getBoundingClientRect();
  check(!btn().hidden && b.right <= mic.left && mic.left - b.right < 8 && Math.abs(b.top + b.height / 2 - mic.top - mic.height / 2) < 2, 'button beside the microphone: ' + JSON.stringify([b, mic]));
  const width = box().offsetWidth; btn().hidden = true; check(box().offsetWidth === width, 'the field got narrower'); btn().hidden = false;
  box().focus(); document.execCommand('insertText', false, 'H'); check(btn().hidden, 'covers the text');
  document.execCommand('selectAll'); document.execCommand('delete'); await wait(250); check(!btn().hidden, 'does not come back');
  // a tap types it once, into this chat, without sending
  btn().click(); check(uses().length === 4 && overlay.at(-1) === true, 'list');
  const first = uses()[0]; first.click(); first.click(); await wait(500);
  check(typed() === 'Oddzwonię za 10 minut.', 'typed: ' + typed()); check(sends === 0 && !ui() && overlay.at(-1) === false && btn().hidden, 'sent or window left');
  // added to what is already there (from the Hub)
  __wakHubTools['templates.js'](); uses()[1].click(); await wait(500); check(typed() === 'Oddzwonię za 10 minut. Jestem w drodze.', 'appended: ' + typed());
  // own text with a new line, kept after a restart
  open('Ola'); await wait(250); btn().click(); q('[data-act=add]').click(); check(q('[data-act=delete]').hidden, 'nothing to delete yet');
  q('[data-act=save]').click(); check(saved.length === 0 && !disk.templates, 'empty one saved');
  q('textarea').value = ' Adres:\\nPolna 4 '; q('[data-act=save]').click(); check(saved().length === 5 && saved()[4] === 'Adres:\\nPolna 4', 'saved');
  check(window.__wakHandleBack() === true && !ui() && window.__wakHandleBack() === 'page', 'back closes only the window');
  run(); await wait(250); btn().click(); check(uses().length === 5, 'lost after a restart'); uses()[4].click(); await wait(500); check(typed().replace(/\\n+/g, '|') === 'Adres:|Polna 4', 'lines: ' + JSON.stringify(typed()));
  // the editor takes only a paste; or nothing at all
  open('Ola'); await wait(250); swallow = true; btn().click(); uses()[1].click(); await wait(900); check(typed() === 'Jestem w drodze.', 'paste way: ' + typed());
  open('Ola'); await wait(250); swallow = 'all'; btn().click(); uses()[1].click(); await wait(1200); check(typed() === '' && /Nie udało/.test(toasts.at(-1)), 'must say that it failed'); swallow = false;
  // another chat opened in the meantime
  open('Ola'); await wait(250); btn().click(); const old = uses()[0]; open('Szef'); old.click(); await wait(500); check(typed() === '' && /Otwórz rozmowę/.test(toasts.at(-1)), 'typed to somebody else');
  // change, delete, refused save, unreadable file
  await wait(200); btn().click(); ui().querySelectorAll('.pen')[0].click(); q('textarea').value = 'Oddzwonię.'; refuse = true; q('[data-act=save]').click(); check(!q('textarea').hidden && /Nie udało/.test(q('.hint').textContent) && !q('.hint').hidden, 'refused save hidden');
  refuse = false; q('[data-act=save]').click(); check(saved()[0] === 'Oddzwonię.', 'changed'); ui().querySelectorAll('.pen')[1].click(); q('[data-act=delete]').click(); check(saved().length === 4 && !saved().includes('Jestem w drodze.'), 'deleted');
  disk.templates = '{broken'; run(); await wait(250); btn().click(); check(/odczytać/.test(q('.hint').textContent) && q('[data-act=add]').parentElement.hidden && disk.templates === '{broken', 'broken file overwritten');
  q('[data-act=close]').click(); app.innerHTML = ''; await wait(250); check(!btn(), 'button without a chat');
  __wakHubTools['templates.js'](); check(ui() && sends === 0, 'opens from the Hub without a chat');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-tpl-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=30000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Templates: typed once into the right chat, never sent, kept in the phone, button only over an empty field.');
} finally { rmSync(dir, { recursive: true, force: true }); }
