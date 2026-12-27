import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// The loading screen built like the real one (read on an emulator): the drawing is 250x52, the mark only its left 52x52.
const code = readFileSync(new URL('../plugins/wak-brand.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#000;color:#fff;font:20px serif}#boot{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}.t{margin-top:20px}#boot>div:first-child::after{content:"";position:absolute;left:0;top:0;width:250px;height:52px;background:linear-gradient(90deg,rgba(0,0,0,.5),rgba(80,80,80,.5))}</style></head><body>
<div id="app"></div><div id="boot"><div style="transform:translate(calc(50% - 52px / 2))"><span><svg id="logo" width="250" height="52"><path d="M26 0A26 26 0 1 0 26 52A26 26 0 1 0 26 0" fill="currentColor"/></svg></span></div><div class="t" id="name">WhatsApp</div><progress value="0" max="100"></progress><div><span><svg id="lock" width="17" height="17"><path d="M0 0h17v17H0z"/></svg></span>Pełne szyfrowanie</div></div>
<script>const old = document.querySelector('#logo path').getBoundingClientRect(), oldName = document.getElementById('name').getBoundingClientRect();</script>
<script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }; try {
  check(!window.failed, window.failed);
  await wait(400);
  const kind = id => document.getElementById(id).dataset.wakBrand, logo = document.getElementById('logo').getBoundingClientRect(), name = document.getElementById('name');
  check(kind('logo') === 'logo' && kind('name') === 'text' && !kind('lock'), 'loading screen not recognised');
  check(Math.abs(logo.left + logo.width / 2 - old.left - old.width / 2) < 3 && Math.abs(logo.top + logo.height / 2 - old.top - old.height / 2) < 6, 'penguin not in the place of the logo');
  check(Math.abs(name.getBoundingClientRect().top - oldName.top) < 6, 'the name moved');
  check(getComputedStyle(name, '::after').content === '"WAk"' && getComputedStyle(name, '::after').fontSize === '20px' && name.textContent === 'WhatsApp', 'name');
  check(getComputedStyle(document.getElementById('logo')).backgroundImage.includes('data:image/svg'), 'no penguin');
  const at = () => getComputedStyle(document.getElementById('logo')).maskPosition + getComputedStyle(document.getElementById('logo')).filter, first = at(); let moved = false;
  for (let i = 0; i < 12 && !moved; i++) { await wait(110); moved = at() !== first && at().split('%')[0] !== first.split('%')[0]; }
  // A browser without a screen may hold its clock, so then the running animation is moved by hand.
  const runs = document.getElementById('logo').getAnimations().filter(a => a.playState === 'running');
  for (let i = 1; i < 8 && !moved && runs.length; i++) { for (const a of runs) a.currentTime = i * 370; moved = at().split('%')[0] !== first.split('%')[0]; }
  check(moved, 'the light does not move: ' + first);
  check(getComputedStyle(document.querySelector('#boot > div'), '::after').content === 'none' && !document.getElementById('boot').dataset.wakBrand, 'the shine of the old logo lies on the penguin');
  // whatever moves the drawing aside, the penguin goes back to the middle of the screen (it stood 80 px to the left on a phone)
  document.querySelector('#boot > div').style.cssText = 'transform:translateX(-80px)'; await wait(600);
  const c = document.getElementById('logo').getBoundingClientRect(); check(Math.abs(c.left + c.width / 2 - innerWidth / 2) <= 1.5, 'penguin not in the middle: ' + (c.left + c.width / 2) + '/' + innerWidth / 2);
  document.getElementById('boot').remove();
  const word = '<svg id="w" width="104" height="28" viewBox="0 0 104 28"><title>wa-wordmark-refreshed</title><path fill="rgb(1, 2, 3)" d="M2 5h100v20H2z"/></svg>';
  const list = head => '<div id="side"><header><h1><span>' + head + '</span></h1><button><svg id="other" width="100" height="24"><title>whatsapp</title><path d="M0 0h90v9z"/></svg></button></header><div id="pane-side"><div role="listitem"><span id="friend">WhatsApp</span></div></div></div><div id="main"><header><span id="chat">WhatsApp</span></header><div role="row"><span id="msg">WhatsApp</span></div></div>';
  for (const head of [word, '<b id="w">WhatsApp</b>']) {
    document.getElementById('app').innerHTML = list(head);
    await wait(900);
    check(kind('w') === (head === word ? 'word' : 'text'), 'name above the list');
    if (head === word) check(getComputedStyle(document.getElementById('w')).backgroundColor === 'rgb(1, 2, 3)', 'colour of the name');
    for (const id of ['friend', 'chat', 'msg', 'other']) check(!kind(id), 'changed a place of the user: ' + id);
  }
  let writes = 0; new MutationObserver(l => writes += l.length).observe(document, { subtree: true, childList: true, attributes: true });
  await wait(6000); check(writes === 0, 'writes at rest ' + writes);
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-brand-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('WAk brand: loading screen and list heading changed by style only; chats, contacts and messages untouched.');
} finally { rmSync(dir, { recursive: true, force: true }); }
