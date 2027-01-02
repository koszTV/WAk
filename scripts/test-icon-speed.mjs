import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording: after a change of the tab the icons of WhatsApp stayed for half a second and an empty screen flashed.
// No frame may show the new screen without its icons, and the picture of the old screen is kept until the list is rebuilt.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#0b141a;color:#fff}*{box-sizing:border-box}#app>div,.ws{display:flex;height:100vh;flex:1}.rail{width:64px}.col{height:100%;flex:0 0 40%;background:#111b21}.col.r{flex:1}.over{position:absolute;inset:0 0 0 64px;z-index:5}.in{position:absolute;inset:0;background:#111b21}
header.h{display:flex;align-items:center;height:60px;padding:0 16px}header.h span{flex:1}button{border:0;background:none;color:#fff}.t{width:40px;height:40px;padding:8px}</style></head><body><div id="app"><div>
<header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header><div class="ws"></div></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q);
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const B = l => '<button class="t" aria-label="' + l + '"><svg width="24" height="24" viewBox="0 0 24 24"><path fill="currentColor" d="M4 4h16v16H4z"/></svg></button>';
const list = () => el('<div class="col" data-list><header class="h"><span>WhatsApp</span>' + B('Menu') + B('Nowy czat') + '</header><div id="side"><div>Wyszukaj</div><div id="pane-side"><div role="listitem">Romek</div></div></div></div>');
const calls = other => el('<div class="in" id="calls"><header class="h"><span>' + (other ? 'Ulubione' : 'Połączenia') + '</span>' + B('Menu') + B('Nowe połączenie') + '</header>' + ['Ola', 'Jan'].map(n => '<div style="display:flex;height:64px;align-items:center;padding:0 16px"><b style="flex:1">' + n + '</b>' + B('') + B('') + '</div>').join('') + '</div>');
const ws = $('.ws'), rail = [...document.querySelectorAll('.rail button')]; ws.append(list(), el('<div class="col r" data-intro><h1>Pobierz WhatsApp</h1></div>'));
const pick = b => rail.forEach(x => x.setAttribute('aria-selected', String(x === b)));
// As on the phone: a new screen takes no touches for 0.3 s, the list below is greyed, later fades and is built again.
const still = e => { e.inert = true; setTimeout(() => { e.inert = false; }, 300); return e; };
rail[1].onclick = () => { pick(rail[1]); setTimeout(() => { const l = $('[data-list]'), w = el('<div class="col over"></div>'); l.querySelectorAll('.t').forEach(b => { b.style.opacity = .3; }); w.append(still(calls())); l.after(w); }, 60); };
rail[0].onclick = () => { setTimeout(() => { pick(rail[0]); $('#calls')?.parentElement.remove(); const l = $('[data-list]'); l.style.opacity = 0; setTimeout(() => { l.remove(); ws.prepend(list()); }, 90); }, 260); };
const slide = other => { const o = $('#calls'), n = still(calls(other)); o.removeAttribute('id'); n.style.transform = 'translateX(100%)'; o.after(n); setTimeout(() => { n.style.transform = 'none'; }, 60); setTimeout(() => o.remove(), 240); };
// Own frames: headless Chromium skips them. First the scripts, then "paint".
let queue = new Map(), nr = 0, paint = null;
window.requestAnimationFrame = f => { queue.set(++nr, f); return nr; }; window.cancelAnimationFrame = i => { queue.delete(i); };
setInterval(() => { const now = [...queue.values()]; queue = new Map(); for (const f of now) f(performance.now()); paint?.(); }, 16);
window.WAk = { toast() {}, hubTools: () => true };
localStorage.setItem('wak_theme_studio_v1', JSON.stringify({ theme: { app: '#000000', bar: '#000000', i_listnew: 'e:✨', i_callnew: 'e:➕' } }));
let frozen = 0;
document.startViewTransition = change => { frozen++; const done = (async () => { await 0; await change(); })(); return { ready: done, updateCallbackDone: done, finished: done, skipTransition() {} }; };
</script>
<script>try { ${plugin('mobile-view-v68.js')} } catch (e) { window.failed = e.message; }</script>
<script>try { ${plugin('theme-studio.js')} } catch (e) { window.failed = e.message; }</script>
<script>
(async () => { try {
  check(!window.failed, window.failed); await wait(2500);
  check(document.documentElement.classList.contains('wak-th-on'), 'theme is off');
  let bad = [], frames = 0, shown = 0;
  const seen = e => e && e.getClientRects().length;
  paint = () => {
    const s = $('[data-list]'), c = document.documentElement.classList.contains('wak-tab-chats') ? null : $('#calls'), now = seen(c) ? c : seen(s) ? s : null;
    if (!now) bad.push('nothing on the screen');
    if (now === s && s) { shown ||= performance.now(); if (Number(getComputedStyle(s).opacity) < .9 || [...s.querySelectorAll('.t')].some(b => Number(getComputedStyle(b).opacity) < .9)) bad.push('grey list'); }
    if (now) { frames++; for (const b of now.querySelectorAll('.t')) if (seen(b)) { const slot = b.getAttribute('data-wak-th-i'); if (!slot || (now === c) === /^list/.test(slot)) bad.push((now === c ? 'calls ' : 'chats ') + b.getAttribute('aria-label') + ':' + slot); } }
  };
  await wait(200); check(!bad.length, 'before: ' + bad[0]);
  for (let i = 0; i < 3; i++) for (const tab of ['calls', 'chats']) {
    frames = 0; shown = 0; const from = performance.now(); $('#wak-bottom-nav [data-tab=' + tab + ']').click(); await wait(2300);
    if (tab === 'chats') check(shown && shown - from < 60, 'the list comes late: ' + (shown - from));
    if (tab === 'calls') { for (const other of [true, false]) { $('#calls').click(); slide(other); await wait(1900); } }
    check(frames > 5, 'nothing drawn'); check(!bad.length, tab + ', frames without the right icon: ' + bad.length + ', first ' + bad[0]);
    check(!!$('#calls') === (tab === 'calls'), 'wrong screen');
  }
  check(!frozen, 'the screen was frozen');
  check(!document.documentElement.classList.contains('wak-list-hold') && !$('[data-wak-hold]'), 'marks left behind');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-icons-'));
try {
  writeFileSync(join(dir, 'page.html'), html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
    '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Icon speed: the right icons in every frame of Chats, Calls and a screen sliding in; the list comes at once, never grey or empty.');
} finally { rmSync(dir, { recursive: true, force: true }); }
