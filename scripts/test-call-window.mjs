import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording of 1.1.16 showed a running call without any way to hang up: the mobile
// layout hid the part of the page that holds WhatsApp's call window. Synthetic page only.
const plugin = f => readFileSync(process.env.CALL_PLUGIN && f === 'call-buttons.js' ? process.env.CALL_PLUGIN : new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const page = where => `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;overflow:hidden}#app>div{display:flex;height:100vh}.rail{width:64px;flex:0 0 64px}.ws{display:flex;flex:1}.col{height:100%;flex:0 0 40%}.col.r{flex:1 1 60%}
#main header{display:flex;height:60px}#main footer{display:flex;height:62px}</style></head><body><div id="app"><div>
<header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header>
<div class="ws"><div class="col" id="sidecol"><div id="side"><header>WhatsApp</header><div id="pane-side"><div role="listitem">Ola</div></div></div></div></div></div></div>
<script>
let talk = false, ended = 0;
window.WAk = { toast() {}, setOverlayOpen() {}, hubTools: () => true };
let loud = 'off', asked = 0; const sets = []; if (${JSON.stringify(where)} !== '#side') Object.assign(window.WAk, { callSpeaker: () => { asked++; return talk ? loud : ''; }, setCallSpeaker: on => { sets.push(on); loud = on ? 'on' : 'off'; return true; } }); // '#side': an older WAk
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
  const where = ${JSON.stringify(where)};
  if (where.startsWith('ring')) { // recording of 28 December: somebody calls while a chat is open; the window has no red picture button, nobody talks yet and its column is hidden
    const [, place, look] = where.split(' '), did = [], text = look === 'text';
    const button = (id, name, colour) => '<button id="' + id + '" ' + (text ? '' : 'aria-label="' + name + '"') + ' style="width:' + (text ? 110 : 56) + 'px;height:44px;background:' + colour + '">' + (text ? '<span>' + name + '</span>' : '<svg width="18" height="18"></svg>') + '</button>';
    const win = make('<div id="win" style="height:240px;color:#fff;background:#222;border-radius:20px"><div id="say"><b>Romek</b><span>Przychodząca rozmowa wideo</span></div><div id="bts">' + button('no', 'Odrzuć', text ? '#333' : 'rgb(234, 0, 56)') + button('yes', text ? 'Odbierz' : 'Zaakceptuj', '#0a0') + '</div></div>');
    if (place === 'column') { const col = make('<div class="col"></div>'); col.append(win); document.querySelector('.ws').append(col); } else document.querySelector(place).append(win);
    for (const id of ['no', 'yes']) win.querySelector('#' + id).onclick = () => did.push(id);
    await wait(2600);
    for (const id of ['no', 'yes']) { const r = document.getElementById(id).getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); check(r.width > 0 && hit?.closest('#' + id), 'ringing: cannot reach ' + id); }
    check(document.querySelector('#main footer').offsetWidth > 300 && document.documentElement.classList.contains('wak-call-open') && !own(), 'ringing: chat lost or two windows'); check(!did.length, 'answered or declined by itself');
    // Measured on the phone on 30 December: WhatsApp's window can be dragged, the release lands on another element and no click follows.
    const finger = (el, name, C, at = {}) => { const r = el.getBoundingClientRect(), ev = new C(name, { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, pointerType: 'touch', clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, ...at }); ev.__wakTest = true; el.dispatchEvent(ev); };
    const touch = async (id, how = '') => { const el = document.getElementById(id); finger(el, 'pointerdown', PointerEvent); finger(el, 'pointerup', PointerEvent, how === 'drag' ? { clientX: 5, clientY: 5 } : {}); finger(el, 'mousedown', MouseEvent); finger(how === 'whole' ? el : win, 'mouseup', MouseEvent); if (how === 'whole') finger(el, 'click', MouseEvent); await wait(400); if (how === 'late') { finger(el, 'click', MouseEvent); await wait(50); } };
    for (const id of ['no', 'yes']) { await touch(id); check(did.join() === id, 'the touch on ' + id + ' got lost: ' + did); did.length = 0; }
    await touch('no', 'whole'); check(did.join() === 'no', 'an ordinary click counted twice: ' + did); did.length = 0;
    await touch('no', 'late'); check(did.join() === 'no', 'a late click counted twice: ' + did); did.length = 0;
    await touch('no'); await touch('no'); check(did.join() === 'no,no', 'the second touch: ' + did); did.length = 0;
    await touch('no', 'drag'); check(!did.length, 'dragging the window pressed a button'); document.getElementById('no').disabled = true; await touch('no'); check(!did.length, 'disabled button pressed'); document.getElementById('no').disabled = false;
    document.getElementById('no').click(); check(did.join() === 'no', 'decline');
    win.querySelector('#bts').remove(); win.querySelector('#say').innerHTML = '<span>Rozmowa zakończona</span>'; await wait(1500);
    const box = win.getBoundingClientRect(), main = document.querySelector('#main').getBoundingClientRect(); check(box.height <= 90 && box.width > 200, 'after the call the window is too big: ' + box.height); check(main.width > 300 && main.height > 400 && document.documentElement.classList.contains('wak-mode-chat'), 'after the call the chat is gone');
    check(!document.documentElement.classList.contains('wak-call-open'), 'still a call'); win.querySelector('#say').innerHTML = ''; await wait(1500); check(!win.offsetHeight, 'empty window stays');
    win.innerHTML = '<b>Ola</b>dzwoni' + '<div id="bts">' + button('no', 'Odrzuć', 'rgb(234, 0, 56)') + button('yes', 'Odbierz', '#0a0') + '</div>'; await wait(2600); check(document.getElementById('yes').offsetHeight > 0, 'next call in the same window'); win.remove(); await wait(1200);
    check(!document.querySelector('[data-wak-call-root],[data-wak-call-window]') && !own(), 'not cleaned up');
    // a question with "Odrzuć" that is not about a call stays where it is
    const ask = make('<div id="ask" style="position:fixed;left:20px;top:200px;width:300px;height:90px">Plik od nieznanej osoby<button>Odrzuć</button><button>Zaakceptuj</button></div>'); document.body.append(ask); await wait(1500); check(!ask.closest('[data-wak-call-root]') && !document.querySelector('[data-wak-call-root]'), 'foreign question taken for a call');
    document.body.setAttribute('data-result', 'pass'); return;
  }
  talk = true;
  if (where !== 'none') {
    const win = make('<div id="win" style="' + (where === 'column' ? '' : 'position:fixed;left:8px;bottom:6px;width:340px;') + 'height:110px;color:#fff;background:#222"><b>Ola</b><button style="width:60px;height:32px;background:rgb(234, 0, 56)"><svg width="18" height="18"></svg></button></div>');
    if (where === 'controls' || where === 'crowded') { // rząd przycisków jak w WhatsAppie; w 'crowded' nie ma już miejsca
      const wide = where === 'crowded' ? 104 : 48, b = (id, c) => '<div><button id="' + id + '" aria-label="' + id + '" style="width:' + wide + 'px;height:48px;background:' + c + '"><svg width="18" height="18"></svg></button></div>';
      win.innerHTML = '<b>Ola</b><div style="display:flex;gap:8px;justify-content:center;overflow:hidden">' + b('cam', '#333') + b('mic', '#333') + b('hang', 'rgb(234, 0, 56)') + '</div>';
    }
    (win.querySelector('#hang') || win.querySelector('button')).onclick = () => { ended++; talk = false; win.remove(); };
    if (where === 'column') { const col = make('<div class="col"></div>'); col.append(win); document.querySelector('.ws').append(col); }
    else document.querySelector(/^c(ontrols|rowded)$/.test(where) ? 'body' : where).append(win);
  }
  for (const mode of ['chat', 'list']) {
    await wait(3800);
    if (where === 'none') check(own() && own().getBoundingClientRect().bottom <= innerHeight, mode + ': no hang-up bar');
    else {
      const r = (document.querySelector('#hang') || document.querySelector('#win button:not(#wak-call-speaker)')).getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      check(r.width > 0 && hit?.closest('button') === (document.querySelector('#hang') || document.querySelector('#win button:not(#wak-call-speaker)')), mode + ': hang-up button not reachable');
      check(!own(), mode + ': two hang-up buttons');
      const box = document.querySelector('#win').getBoundingClientRect(), foot = document.querySelector('#main footer').getBoundingClientRect();
      check(box.left >= 0 && box.right <= innerWidth && (!foot.width || box.bottom <= foot.top + 1), mode + ': window covers the message bar');
    }
    const sp = document.getElementById('wak-call-speaker');
    if (where === '#side') check(!sp, 'speaker button without the function'); else {
      const s = sp.getBoundingClientRect(), w = (own() || document.querySelector('#win')).getBoundingClientRect(), hit = document.elementFromPoint(s.x + s.width / 2, s.y + s.height / 2);
      const near = (own() || document.querySelector('#win')).querySelectorAll('button:not(#wak-call-speaker)');
      check(hit?.closest('button') === sp && s.right <= innerWidth && s.top >= 8, mode + ': speaker button hidden');
      for (const b of near) { const r = b.getBoundingClientRect(); check(s.right <= r.left + 1 || s.left >= r.right - 1 || s.bottom <= r.top + 1 || s.top >= r.bottom - 1, mode + ': the speaker button covers another button'); }
      if (where === 'controls') { const m = document.getElementById('mic').getBoundingClientRect(), e = document.getElementById('hang').getBoundingClientRect(); check(s.left >= m.right && s.right <= e.left && Math.abs(s.top + s.bottom - e.top - e.bottom) < 6, mode + ': speaker not between the microphone and hang up: ' + [m.right, s.left, s.right, e.left]); }
      if (where === 'none') check(sp.closest('#wak-call-bar'), mode + ': speaker not in the bar');
      const n = sets.length; asked = 0; sp.click(); check(sp.getAttribute('aria-pressed') === 'true', 'speaker on'); await wait(1100); check(sets.length === n + 1 && sets.at(-1) === true, 'speaker not switched on');
      check(asked === 0, 'asking Android right after the switch stops the page: ' + asked);
      for (let k = 0; k < 5; k++) document.getElementById('wak-call-speaker').click(); check(sp.getAttribute('aria-pressed') === 'false', 'speaker off'); await wait(1300); check(sets.length <= n + 3 && sets.at(-1) === false, 'five quick touches: ' + sets);
      await wait(3600); check(asked > 0 && document.getElementById('wak-call-speaker').getAttribute('aria-pressed') === 'false', 'the real state is never read again');
      check(ended === 0, 'the speaker button ended the call');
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
  if (where !== 'none') { (document.querySelector('#hang') || document.querySelector('#win button:not(#wak-call-speaker)')).click(); await wait(2500); check(ended === 1 && !own() && !document.documentElement.classList.contains('wak-call-open'), 'not cleaned up after the call'); }
  check(!document.getElementById('wak-call-speaker'), 'speaker button stays after the call');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;

const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean)
  .find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
for (const where of ['controls', 'crowded', 'body', '#sidecol', '#side', '.rail', 'column', 'none', 'ring column text', 'ring column icons', 'ring #sidecol text', 'ring #side icons', 'ring body text', 'ring .rail icons']) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-call-window-'));
  try {
    writeFileSync(join(dir, 'page.html'), page(where));
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run',
      '--window-size=500,860', '--virtual-time-budget=30000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
    assert.match(res.stdout, /<body[^>]*data-result="pass"/, where + ': ' + (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
console.log('Call window: hang-up reachable wherever WhatsApp mounts it, own bar when it is missing, never hangs up by itself; an incoming call can be answered and declined over an open chat, and leaves no empty screen.');
