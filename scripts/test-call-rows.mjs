import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording: a tap on a call in "Ostatnie" did nothing, only the small arrow opened the menu. A tap opens it now, and never calls by itself.
const code = readFileSync(new URL('../plugins/calls-tab-fix.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-tab-calls wak-mode-list"><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="panel"><h1 style="height:60px;margin:0">Połączenia</h1><div id="fav" role="listitem" style="height:64px">Samuel <button id="ring" style="width:40px;height:40px;float:right"><svg width="24" height="24"></svg></button></div><div id="rows"></div></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q);
let calls = 0, menus = 0; $('#ring').onclick = () => calls++;
const close = () => $('#menu')?.remove();
for (const [i, kind] of ['Wychodzące', 'Nieodebrane'].entries()) {
  $('#rows').insertAdjacentHTML('beforeend', '<div role="listitem" id="r' + i + '"><div tabindex="0" class="row" style="display:flex;align-items:center;height:64px"><img width="40" height="40"><div style="flex:1"><b>Romek</b><br><svg width="16" height="16"></svg><span>' + kind + '</span></div><span>10:25</span><span class="slot" style="width:30px;height:30px"></span></div></div>');
  const row = $('#r' + i);
  // the arrow is drawn only after the first touch, like on the page
  row.addEventListener('click', e => { const slot = row.querySelector('.slot'); if (!slot.firstChild) setTimeout(() => { slot.innerHTML = '<span class="arrow"><svg width="20" height="20"></svg></span>'; }, 120);
    if (e.target.closest('.arrow')) { if ($('#menu')) { close(); return; } menus++; document.body.insertAdjacentHTML('beforeend', '<div id="menu" role="menu" style="position:fixed;right:0;top:300px;width:160px;height:200px"><div role="menuitem">Rozmowa głosowa</div></div>'); $('#menu').onclick = () => calls++; } });
}
document.addEventListener('click', e => { if ($('#menu') && !e.target.closest('#menu, .arrow')) close(); }, true);
const tap = async q => { const el = $(q); el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); el.click(); await wait(900); };
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(200);
  await tap('#r0 b'); check($('#menu') && menus === 1, 'menu after a tap: ' + menus);
  await tap('#r0 b'); check(!$('#menu') && menus === 1, 'a tap with an open menu only closes it: ' + menus);
  await tap('#r1 span'); check($('#menu') && menus === 2, 'missed call'); close();
  await tap('#r1 .arrow'); check($('#menu') && menus === 3, 'the arrow itself opened it ' + menus + ' times'); close();
  await tap('#fav'); check(!$('#menu'), 'a favourite is not a call from the history'); await tap('#ring'); check(calls === 1, 'its own button'); 
  document.documentElement.classList.remove('wak-tab-calls'); await tap('#r0 b'); check(!$('#menu') && menus === 3, 'outside Calls');
  check(calls === 1, 'called by itself');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-rows-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Call rows: a tap opens the menu of WhatsApp once, closes it when open, and never calls by itself.');
} finally { rmSync(dir, { recursive: true, force: true }); }
