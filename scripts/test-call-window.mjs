import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording of 1.1.16 showed a running call without any way to hang up: the mobile
// layout hid the part of the page that holds WhatsApp's call window. Synthetic page only.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const page = where => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden}#app>div{display:flex;height:100vh}.rail{width:64px;flex:0 0 64px}.ws{display:flex;flex:1}.col{height:100%;flex:0 0 40%}.col.r{flex:1 1 60%}
#main header{display:flex;height:60px}#main footer{display:flex;height:62px}</style></head><body><div id="app"><div>
<header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header>
<div class="ws"><div class="col" id="sidecol"><div id="side"><header>WhatsApp</header><div id="pane-side"><div role="listitem">Ola</div></div></div></div></div></div></div>
<script>
let talk = false, ended = 0;
window.WAk = { toast() {}, setOverlayOpen() {}, hubTools: () => true };
window.__wakCallAudioTraceV1 = () => ({ inCall: talk });
const wait = ms => new Promise(r => setTimeout(r, ms));
const make = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const check = (ok, why) => { if (!ok) throw Error(why); };
</script><script>try{${plugin('mobile-view-v68.js')}}catch(e){window.failed=e.message}</script><script>try{${plugin('call-buttons.js')}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed);
  await wait(600);
  document.querySelector('.ws').append(make('<div class="col r"><div id="main"><header><div role="button"><span title="Ola">Ola</span></div></header><div role="application" style="flex:1"><div role="row"><div data-id="false_1@c.us_A"><div class="message-in">Hej</div></div></div></div><footer><div contenteditable="true" role="textbox"></div></footer></div></div>'));
  await wait(1200);
  check(document.documentElement.classList.contains('wak-mode-chat'), 'chat not open');
  const own = () => document.getElementById('wak-call-bar');
  check(!own() && !document.documentElement.classList.contains('wak-call-open'), 'call elements without a call');
  talk = true;
  const where = ${JSON.stringify(where)};
  if (where !== 'none') {
    const win = make('<div id="win" style="' + (where === 'column' ? '' : 'position:fixed;left:8px;bottom:6px;width:340px;') + 'height:110px;color:#fff;background:#222"><b>Ola</b><button style="width:60px;height:32px;background:rgb(234, 0, 56)"><svg width="18" height="18"></svg></button></div>');
    win.querySelector('button').onclick = () => { ended++; talk = false; win.remove(); };
    if (where === 'column') { const col = make('<div class="col"></div>'); col.append(win); document.querySelector('.ws').append(col); }
    else document.querySelector(where).append(win);
  }
  for (const mode of ['chat', 'list']) {
    await wait(3800);
    if (where === 'none') check(own() && own().getBoundingClientRect().bottom <= innerHeight, mode + ': no hang-up bar');
    else {
      const r = document.querySelector('#win button').getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      check(r.width > 0 && hit?.closest('#win button'), mode + ': hang-up button not reachable');
      check(!own(), mode + ': two hang-up buttons');
      const box = document.querySelector('#win').getBoundingClientRect(), foot = document.querySelector('#main footer').getBoundingClientRect();
      check(box.left >= 0 && box.right <= innerWidth && (!foot.width || box.bottom <= foot.top + 1), mode + ': window covers the message bar');
    }
    if (mode === 'chat') { window.__wakHandleBack(); await wait(300); check(document.documentElement.classList.contains('wak-mode-list'), 'list not open'); }
  }
  check(ended === 0, 'the add-on must never hang up by itself');
  if (where === 'none') { // własny pasek nie może wcisnąć cudzego czerwonego przycisku
    let wrong = 0;
    const del = make('<div style="position:fixed;left:20px;top:200px;width:300px;height:90px"><button style="width:90px;height:40px;background:rgb(234, 0, 56)"><svg width="18" height="18"></svg>Usuń</button></div>');
    del.querySelector('button').onclick = () => wrong++;
    document.body.append(del);
    await wait(1500);
    check(own(), 'bar gone because of a delete button');
    talk = false; own().querySelector('button').click(); // rozmowa już się skończyła, więc bez przeładowania
    check(wrong === 0, 'pressed a delete button');
    await wait(2500);
    check(!own(), 'bar stays after the call');
  }
  if (where !== 'none') { document.querySelector('#win button').click(); await wait(2500); check(ended === 1 && !own() && !document.documentElement.classList.contains('wak-call-open'), 'not cleaned up after the call'); }
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;

const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean)
  .find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
for (const where of ['body', '#sidecol', '#side', '.rail', 'column', 'none']) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-call-window-'));
  try {
    writeFileSync(join(dir, 'page.html'), page(where));
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run',
      '--window-size=500,860', '--virtual-time-budget=30000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
    assert.match(res.stdout, /<body[^>]*data-result="pass"/, where + ': ' + (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
console.log('Call window: hang-up reachable wherever WhatsApp mounts it, own bar when it is missing, never hangs up by itself.');
