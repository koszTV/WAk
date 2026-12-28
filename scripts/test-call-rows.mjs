import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A tap on a recent or missed call always shows something: the menu of WhatsApp, or our own sheet when that menu does not listen. It never calls by itself.
const code = readFileSync(process.env.CALLS_FILE || new URL('../plugins/calls-tab-fix.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const page = (mode, inSide) => `<!doctype html><html class="wak-tab-calls wak-mode-list"><head><meta charset="utf-8"></head><body style="margin:0"><div id="wak-bottom-nav" style="position:fixed;bottom:0;height:50px;width:100%"><button>Czaty</button><button>Poł.</button><button id="you">Ty</button></div>
${mode === 'stuck' ? '<div role="menu" style="position:fixed;left:0;bottom:60px;width:40px;height:40px"><div role="menuitem">x</div></div>' : ''}<div id="app"><div id="${inSide ? 'side' : 'panel'}"><h1 style="height:60px;margin:0">Połączenia</h1><div id="fav" role="listitem" style="height:64px">Samuel <button id="ring" style="width:40px;height:40px;float:right"><svg width="24" height="24"></svg></button></div><div id="rows"></div></div><div id="lists"></div></div>
<script>
const MODE = ${JSON.stringify(mode)}, wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q);
let calls = 0, menus = 0; const said = []; window.WAk = { toast: t => said.push(t) }; $('#ring').onclick = () => calls++;
const close = () => $('#menu')?.remove(), sheet = () => $('#wak-call-sheet')?.shadowRoot;
const toggle = () => { if ($('#menu')) { close(); return; } menus++; document.body.insertAdjacentHTML('beforeend', '<div id="menu" style="position:fixed;right:0;top:300px;width:180px;height:200px"><ul>' + ['Wyślij wiadomość', 'Rozmowa wideo', 'Rozmowa głosowa', 'Usuń'].map(t => '<li tabindex="0"><span>' + t + '</span></li>').join('') + '</ul></div>'); $('#menu').onclick = () => calls++; };
for (const [i, [name, kind]] of [['Romek Gadomski', 'Wychodzące'], ['Romek Gadomski', 'Nieodebrane'], ['Ola', 'Nieodebrane']].entries()) {
  $('#rows').insertAdjacentHTML('beforeend', '<div role="listitem" id="r' + i + '"><div tabindex="0" class="row" style="display:flex;align-items:center;height:64px"><img width="40" height="40"><div style="flex:1"><span title="' + name + '">' + name + '</span><br><svg width="16" height="16"></svg><span class="kind">' + kind + '</span></div><span>10:25</span><span class="slot" style="width:30px;height:30px"></span></div></div>');
  const row = $('#r' + i), inside = e => e.target.closest('.arrow');
  row.addEventListener('click', e => { const slot = row.querySelector('.slot'); if (!slot.firstChild) setTimeout(() => { slot.innerHTML = '<button class="arrow" style="padding:0"><svg width="20" height="20"></svg></button>'; }, 120);
    if (inside(e) && ['click', 'stuck', 'both'].includes(MODE)) toggle(); });
  row.addEventListener('mousedown', e => { if (inside(e) && MODE === 'both') toggle(); });
  row.addEventListener('pointerdown', e => { if (inside(e) && MODE === 'pointer' && e.pointerType) toggle(); });
  row.addEventListener('contextmenu', () => { if (MODE === 'context') toggle(); });
}
document.addEventListener('click', e => { if ($('#menu') && !e.target.closest('#menu, .arrow')) close(); }, true);
const chats = ['Romek Gadomski', 'Ola', 'Ola'].map((n, i) => ({ formattedTitle: n, i })); window.require = n => { if (n === 'WAWebCollections') return { Chat: { getModelsArray: () => chats } }; throw Error('x'); };
const log = []; $('#wak-bottom-nav button').onclick = () => { document.documentElement.classList.remove('wak-tab-calls'); $('#lists').innerHTML = '<div id="pane-side"><div role="listitem" style="height:60px"><span title="Romek Gadomski">Romek Gadomski</span></div></div>';
  $('#pane-side div').onclick = () => setTimeout(() => { log.push('chat'); $('#lists').insertAdjacentHTML('beforeend', '<div id="main"><header><span title="Romek Gadomski">Romek Gadomski</span><button aria-label="Rozmowa wideo">w</button><button aria-label="Rozmowa głosowa">g</button></header></div>'); $('#main [aria-label*=wideo]').onclick = () => log.push('video'); $('#main [aria-label*=głosowa]').onclick = () => log.push('voice'); }, 200); };
const back = () => { document.documentElement.classList.add('wak-tab-calls'); $('#lists').innerHTML = ''; };
const tap = async q => { const el = $(q); el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); el.click(); await wait(2200); };
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(200);
  if (MODE !== 'dead') {
    await tap('#r0 span'); check($('#menu') && menus === 1 && !sheet(), 'menu after a tap: ' + menus + ' ' + !!$('#menu') + ' ' + !!sheet());
    await tap('#r0 span'); check(!$('#menu') && menus === 1 && !sheet(), 'a tap with an open menu only closes it: ' + menus);
    await tap('#r1 .kind'); check($('#menu') && menus === 2, 'missed call'); await tap('#r0 .kind'); check($('#menu') && menus === 3 && !sheet(), 'another call with an open menu: ' + menus); close(); menus = 2;
    if (MODE === 'click') { await tap('#r1 .arrow'); check($('#menu') && menus === 3, 'the arrow itself opened it ' + menus + ' times'); close(); }
  } else {
    await tap('#r1 .kind'); check(sheet() && sheet().querySelector('h2').textContent === 'Romek Gadomski', 'own sheet'); check(window.__wakHandleBack() === true && !sheet(), 'back closes it');
    for (const kind of ['chat', 'voice', 'video']) { log.length = 0; back(); await tap('#r0 span'); sheet().querySelector('[data-act=' + kind + ']').click(); await wait(2500); check(log.join() === (kind === 'chat' ? 'chat' : 'chat,' + kind), kind + ': ' + log + ' ' + said); }
    back(); log.length = 0; await tap('#r2 span'); sheet().querySelector('[data-act=voice]').click(); await wait(2500); check(!log.length && /dwie osoby/.test(said.at(-1)), 'two people of the same name: ' + log + said); back();
  }
  await tap('#fav'); check(!$('#menu') && !sheet(), 'a favourite is not a call from the history'); await tap('#ring'); check(calls === 1, 'its own button');
  if (MODE === 'click') { // a long name ends with dots, not in the middle of a letter; leaving for "Ty" keeps this screen until the browser holds its picture
    const root = document.documentElement; $('#rows').insertAdjacentHTML('beforeend', '<div role="listitem" id="long" style="height:64px"><div id="clip" style="width:90px;overflow:hidden;white-space:nowrap"><span title="Barbara Twórzewska">Barbara Twórzewska</span></div></div>'); await wait(1000);
    const long = $('#long span'), cs = getComputedStyle(long); check(cs.textOverflow === 'ellipsis' && long.getBoundingClientRect().right <= $('#clip').getBoundingClientRect().right + 1 && !$('#r2 span').style.maxWidth, 'long name: ' + cs.textOverflow); $('#long').remove();
    document.querySelectorAll('#wak-bottom-nav button')[1].click(); await wait(1200);
    if (root.classList.contains('wak-ctf-active')) { document.startViewTransition ||= () => {}; $('#you').click(); check(root.classList.contains('wak-ctf-active'), 'calls hidden too early'); window.dispatchEvent(new Event('wak-screen')); check(!root.classList.contains('wak-ctf-active'), 'calls stay'); window.seenLeave = true; }
    check(window.seenLeave || $('#side'), 'calls screen not taken over');
  }
  document.documentElement.classList.remove('wak-tab-calls'); await tap('#r0 span'); check(!$('#menu') && !sheet(), 'outside Calls');
  check(calls === 1, 'called by itself');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-rows-')), bad = [];
try {
  for (const [mode, inSide] of [['click'], ['click', true], ['both'], ['pointer'], ['context'], ['stuck'], ['dead']]) {
    writeFileSync(join(dir, 'page.html'), page(mode, inSide));
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
      '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
    if (!/data-result="pass"/.test(body)) bad.push(mode + (inSide ? ' in #side' : '') + ': ' + body);
  }
  assert.equal(bad.join('\n'), '');
  console.log('Call rows: a tap opens the menu of WhatsApp on seven kinds of pages or our own sheet, and never calls by itself.');
} finally { rmSync(dir, { recursive: true, force: true }); }
