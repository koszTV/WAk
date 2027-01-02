import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// The panel of emoji, GIFs and stickers laid out as in the ordinary WhatsApp: tabs and search at the top, categories at the bottom, five stickers in a row.
const plugin = f => readFileSync(process.env.PANEL_PLUGINS ? join(process.env.PANEL_PLUGINS, f) : new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
/** NEST: 'nest' = the categories and the search field in one box above the grid; 'wa' = names and boxes as on the phone, where the first version found nothing; 'inside' = the search field scrolls with the grid. MEASURE: how the page learns the width of its grid. */
export const page = (NEST, MEASURE, script) => `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#111;color:#e9edef;font:15px sans-serif}
#app>div{display:flex;height:100vh}.ws{display:flex;flex:1}.col{height:100%;flex:1}#main{display:flex;flex-direction:column;height:100%}#main header{height:60px;flex:none}#msgs{flex:1;overflow:auto}footer{height:62px;flex:none;display:flex;align-items:center;gap:8px;padding:0 8px}
footer [contenteditable]{flex:1;min-height:24px}button{border:0;background:none;color:inherit;padding:0}
#pop{position:absolute;left:20px;bottom:70px;width:420px;height:400px;background:#1d1f1f}.in{height:100%;display:flex;flex-direction:column}.stage{flex:1;min-height:0;display:flex;flex-direction:column}
.cats{display:flex;height:46px;flex:none}.cats button{flex:1;border-bottom:3px solid transparent}.cats button.on{border-color:#07f}.find{padding:8px 16px;flex:none}.find label{display:flex;height:40px;border-radius:20px;background:#2a2c2c;align-items:center;padding:0 14px;gap:10px}.find input{flex:1;min-width:0;border:0;background:none;color:inherit}
.grid{flex:1;min-height:0;overflow-y:auto;position:relative}.inner{position:relative}.r{position:absolute;left:0;right:0;display:flex}.bar{height:44px;flex:none;display:flex;justify-content:center}.bar button{width:68px;height:30px;border:1px solid #333}
.cats>div{flex:1;border-bottom:3px solid transparent;display:flex;align-items:center;justify-content:center}.stage{position:relative}.st{width:96px;height:105px;display:flex;align-items:center;justify-content:center}.st img{width:84px;height:84px;border-radius:8px}.em{width:44px;height:44px;flex:0 0 44px;display:flex;align-items:center;justify-content:center}.emojik{width:32px;height:32px;display:block;font-size:26px;line-height:32px;text-align:center}</style></head><body>
<div id="app"><div><div class="ws"><div class="col"><div id="side"></div></div><div class="col"><div id="main"><header><button>Romek</button></header><div id="msgs"><div role="row" style="height:900px">wiadomość</div></div><footer><button aria-label="Emotikony, GIF-y, naklejki" id="smile"><i data-icon="smiley"></i>☺</button><div contenteditable="true" role="textbox" id="box"></div></footer></div></div></div></div></div>
<script>
const NEST = ${JSON.stringify(NEST)}, MEASURE = '${MEASURE}', $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
const I = '<svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/></svg>', WA = NEST === 'wa', T = n => I.replace('><circle', '><title>ic-' + n + '</title><circle');
const EM = [...'😀😃😄😁😆🥹😅😂😇🙂🙃😉😌😍🥰😘😛😝😜🤪🤨🧐🤓😎🥸🤩🥳😏😒😞😔😟'], NAMES = { emoji: 'Szukaj emotikonów', gif: 'Szukaj GIF-ów w GIPHY', sticker: 'Wyszukaj naklejki w WhatsAppie i w GIPHY' };
const pic = n => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84"><rect width="84" height="84" rx="14" fill="hsl(' + n * 47 % 360 + ' 60% 45%)"/><text x="42" y="54" font-size="34" text-anchor="middle" fill="white">' + n + '</text></svg>');
// As on the phone: the panel always gets the width of a computer, and one function of the page turns it into 12 columns. It is loaded late.
const metrics = { getNumColumns: w => Math.max(1, Math.floor((w - 45) / 44)), getEmojiPanelWidthForColumns: n => 45 + n * 44 }, modulesMap = {};
// Measured on the phone on 29 December: the keyboard changes the height of the page and WhatsApp, which listens before the scripts of WAk, closes its popup.
const popup = { dismissOnWindowResize: true, getNode: () => document.getElementById('pop'), children: [] }, uim = { Manager: { root: { getNode: () => document.body, children: [popup] } } };
window.addEventListener('resize', () => { if (!window.KEYBOARD || !popup.getNode() || !popup.dismissOnWindowResize) return; popup.getNode().remove(); document.getElementById('box').focus(); });
document.addEventListener('focusin', e => { if (window.KEYBOARD && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !e.target.readOnly && e.target.getAttribute('inputmode') !== 'none') setTimeout(() => window.dispatchEvent(new Event('resize')), 150); });
if (MEASURE === 'metrics') { setTimeout(() => { modulesMap.WAWebEmojiPanelGridMetrics = {}; }, 300); window.require = n => { if (n === 'WAWebUim') return { INTERACTION: {}, UIM: uim }; if (n === '__debug') return { modulesMap }; if (n === 'WAWebEmojiPanelGridMetrics' && modulesMap[n]) return metrics; throw Error('unknown module ' + n); }; }
let wideOnce = 0, kept = null, mood = 0, tab = 'sticker', sent = [], columns = 0, redraws = 0;
/** A list that draws only the rows near the screen, as WhatsApp does. */
function list(grid) {
  const inner = document.createElement('div'); inner.className = 'inner'; grid.append(inner);
  if (mood) { // one plain box with all the stickers, wrapped into rows; the old layout squeezed them into one column
    inner.innerHTML = '<div style="display:flex;flex-wrap:wrap;padding-left:12px">' + Array.from({ length: 60 }, (_, n) => '<div class="st"><button data-n="' + n + '"><img src="' + pic(n) + '"></button></div>').join('') + '</div>';
    const count = () => { if (!inner.isConnected) return; columns = Math.floor((grid.clientWidth - 12) / 96); redraws++; }; new ResizeObserver(count).observe(grid); grid.addEventListener('scroll', count); count(); return;
  }
  const born = performance.now(); if (WA) setTimeout(() => draw(), 1600); // moving stickers load later
  const draw = () => {
    if (!inner.isConnected) return; // an old list, already gone
    redraws++; const w = MEASURE === 'rect' ? grid.getBoundingClientRect().width : WA ? (wideOnce ||= grid.clientWidth) + (tab === 'emoji' ? 45 : 0) : // the phone measures the panel once, when it opens, for every tab
      MEASURE === 'mount' ? (grid.first ||= grid.clientWidth) : grid.clientWidth, sticker = tab === 'sticker', size = sticker ? 96 : 44, high = sticker ? 105 : 44, per = MEASURE === 'metrics' && tab === 'emoji' ? metrics.getNumColumns(573) : MEASURE === 'twelve' && tab === 'emoji' ? 15 : Math.max(1, Math.floor((w - 24) / size)), all = 240, head = tab === 'emoji' ? 34 : 0;
    columns = per; const rows = Math.ceil(all / per); inner.style.height = head + rows * high + 'px';
    const a = Math.max(0, Math.floor((grid.scrollTop - 300) / high)), b = Math.min(rows, Math.ceil((grid.scrollTop + grid.clientHeight + 300) / high));
    inner.innerHTML = (head ? '<div class="r" style="top:8px;padding-left:16px"><span>Buźki i osoby</span></div>' : '') + Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i).map(y => '<div class="r" role="row" style="top:' + (head + y * high) + 'px;padding-left:12px">' + Array.from({ length: per }, (_, x) => y * per + x).filter(n => n < all).map(n => sticker ? (n ? '<div class="st"><button data-n="' + n + '">' + (WA && (n % 5 === 3 || performance.now() - born < 1500) ? '<div style="width:84px;height:84px"><div style="width:72px;height:72px;margin:6px;border-radius:14px;background:#333"></div></div>' : '<img src="' + pic(n) + '">') + '</button></div>' : '<div class="st"><button>Utwórz</button></div>') : '<button class="em"><span data-emoji="' + EM[n % 32] + '"><span class="emojik">' + EM[n % 32] + '</span></span></button>').join('') + '</div>').join('');
  };
  if (WA) grid.__reactFiber$x = { type: 'div', memoizedState: null, return: { type: () => {}, memoizedState: { memoizedState: 7, queue: { dispatch() { throw Error('wrong state'); } }, next: { get memoizedState() { return wideOnce; }, queue: { dispatch(v) { wideOnce = v; setTimeout(draw, 0); } }, next: null } }, return: null } };
  grid.addEventListener('scroll', draw); new ResizeObserver(draw).observe(grid); draw();
}
function fill(stage) {
  const cats = '<div class="cats" role="tablist">' + Array.from({ length: tab === 'emoji' ? 8 : 9 }, (_, i) => '<button role="tab" data-cat="' + i + '"' + (i ? '' : ' class="on"') + '>' + I + '</button>').join('') + '</div>', find = '<div class="find"><label>' + (WA ? '<button type="button" aria-label="Szukaj">' + I + '</button>' : I) + '<input placeholder="' + NAMES[tab] + '"></label></div>';
  if (WA) stage.innerHTML = '<div style="position:absolute;inset:0;transform:translateY(0);contain:layout;display:flex;flex-direction:column"><div class="hd" style="padding:4px 0;position:relative;will-change:transform">' + cats.replace('role="tablist"', '').replace(/<button role="tab"/g, '<button').replace(/button/g, 'div').replace(/class="on"/, 'class="on"') + find + '</div><div style="flex:1;min-height:0;position:relative;overflow:hidden"><div class="grid" style="position:absolute;inset:0"></div></div></div>', stage.style.overflowY = 'auto';
  else if (NEST === 'inside') stage.innerHTML = cats + '<div class="grid">' + find + '</div>';
  else stage.innerHTML = (NEST ? '<div class="hd" style="padding:4px 0;position:relative">' + cats + find + '</div>' : cats + find) + '<div class="grid"></div>';
  const fresh = stage.querySelector('.grid');
  if (WA && kept) { kept.replaceChildren(); kept.wide = 0; fresh.replaceWith(kept); list(kept); } // the page keeps the box of the list between the tabs, with everything written on it
  else if (WA) { const home = fresh.parentElement; kept = fresh; fresh.remove(); setTimeout(() => { home.append(fresh); list(fresh); window.listAt = performance.now(); }, 700); } // the first time the list comes later than the bars
  else list(fresh);
  stage.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { if (MEASURE === 'mount' && tab === 'sticker') { const g = stage.querySelector('.grid'); g.first = 0; g.replaceChildren(); list(g); } stage.querySelector('.grid').scrollTop = b.dataset.cat * 400; stage.querySelector('input').focus(); }); // WhatsApp puts the cursor in the search field by itself
}
function toggle() {
  if ($('#pop')) { $('#pop').remove(); return; }
  const pop = document.createElement('div'); pop.id = 'pop'; kept = null; wideOnce = 0; if (WA) pop.style.minHeight = '420px'; // the popup has its size before the list comes
  pop.innerHTML = '<div class="in"><div class="stage"></div><div class="bar">' + ['emoji', 'gif', 'sticker'].map(t => WA ? '<button data-t="' + t + '" aria-label="Selektor ' + { emoji: 'emotikonów', gif: 'GIF-ów', sticker: 'naklejek' }[t] + '">' + T(t) + '</button>' : '<button data-t="' + t + '" aria-label="' + { emoji: 'Emotikony', gif: 'GIF', sticker: 'Naklejki' }[t] + '">' + (t === 'gif' ? 'GIF' : I) + '</button>').join('') + '</div></div>';
  document.body.append(pop); pop.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; fill(pop.querySelector('.stage')); }); fill(pop.querySelector('.stage'));
  pop.querySelector('.stage').addEventListener('click', e => { const s = e.target.closest('[data-n]'), m = e.target.closest('[data-emoji]'); if (s) sent.push(+s.dataset.n); if (m) sent.push(m.dataset.emoji); });
}
$('#smile').onclick = toggle;
</script><script>try{${plugin('mobile-view-v68.js')}}catch(e){window.failed=e.message}</script><script>try{${plugin('media-emoji-fix.js')}}catch(e){window.failed=e.message}</script>
<script>${script}</script></body></html>`;

const script = `(async () => { try {
  check(!window.failed, window.failed); document.documentElement.classList.add('wak-mode-chat'); document.documentElement.classList.remove('wak-mode-list'); await wait(500);
  const open = async t => { if (!$('#pop')) { $('#smile').click(); await wait(300); } if (tab !== t) $('[data-t=' + t + ']').click(); for (let i = 0; i < 4; i++) { await wait(500); measured(); } await wait(300); };
  const tap = el => { const r = el.getBoundingClientRect(), t = new Touch({ identifier: 1, target: el, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); for (const [n, list] of [['touchstart', [t]], ['touchend', []]]) el.dispatchEvent(new TouchEvent(n, { bubbles: true, cancelable: true, composed: true, touches: list, targetTouches: list, changedTouches: [t] })); el.click(); };
  const measured = () => $('.grid')?.dispatchEvent(new Event('scroll')); // without frames the browser of the test does not tell the page about a new size
  const at = s => { const r = (s.nodeType ? s : $(s)).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, hit = s => { const r = at(s), e = document.elementFromPoint((r.l + r.r) / 2, (r.t + r.b) / 2); return !!e && (e === $(s) || $(s).contains(e)); };
  if (WA) { $('#smile').click(); for (let i = 0; i < 60 && !document.querySelectorAll('.st').length; i++) await wait(50); let i = 0; for (; i < 40; i++) { const g = at('.grid'); if (g.h > 100 && g.b <= innerHeight - 40) break; await wait(50); } check(i < 9, 'the list came, but the panel stays empty for ' + i * 50 + ' ms'); }
  await open('sticker'); const p = at('#pop');
  check(document.documentElement.classList.contains('wak-emoji-open') && p.w === innerWidth && Math.abs(p.b - innerHeight) < 2, 'panel ' + JSON.stringify(p));
  const layout = why => { const P = at('#pop'), bar = at('.bar'), cats = at('.cats'), grid = at('.grid'); check(bar.t >= P.t + 8 && bar.b <= P.t + 60, why + ': tabs not at the top ' + (bar.t - P.t)); check(Math.abs(cats.b - P.b) <= 3 && cats.w >= innerWidth - 2, why + ': categories not at the bottom ' + (P.b - cats.b));
    check(Math.abs(grid.t - P.t - 58) <= 2 && Math.abs(P.b - grid.b - 46) <= 3 && grid.w >= innerWidth - 2, why + ': grid ' + [grid.t - P.t, P.b - grid.b, grid.w]); check(getComputedStyle($('.find input')).visibility === 'hidden' && hit('.xp-find') && hit('[data-t=gif]') && hit('[data-cat="4"]'), why + ': cannot touch search, tabs or categories'); };
  layout('stickers');
  // the third way to lay the stickers out, in a category of a mood
  if (WA) { mood = 1; fill($('.stage')); await wait(1700); layout('mood'); const all = [...document.querySelectorAll('.st')].map(at); check(all.every(r => Math.abs(r.w - all[0].w) < 1 && r.h > 50), 'squeezed stickers ' + [all[0].w, all[0].h]); const top = all.filter(r => Math.abs(r.t - all[0].t) < 4).length; check(top === 5, 'mood: in a row ' + top); 
    // the old layout took this box for a panel with bars and pressed all the stickers into one column
    const box = $('.st').parentElement; box.setAttribute('data-wak-emoji-shell', '1'); [...box.children].forEach(el => el.setAttribute('data-wak-emoji-body', '1')); $('.grid').append(document.createElement('i')); await wait(900);
    const after = [...document.querySelectorAll('.st')].map(at); check(!document.querySelector('[data-wak-emoji-body]') && after.filter(r => Math.abs(r.t - after[0].t) < 4).length === 5 && after[0].h > 50, 'one column of squeezed stickers ' + [after[0].w, after[0].h]);
    mood = 0; fill($('.stage')); for (let i = 0; i < 5; i++) { await wait(500); measured(); } }
  const row = () => { const all = [...document.querySelectorAll('.st')].map(e => at(e)).filter(r => r.t >= at('.grid').t - 1), y = Math.min(...all.map(r => r.t)); return all.filter(r => Math.abs(r.t - y) < 4); };
  if (MEASURE === 'mount') { // the columns are counted once: a plain grid in the middle, and five in a row from the next category on
    for (let i = 0; i < 5; i++) { await wait(800); measured(); } const old = row(), left = old[0].l, right = innerWidth - old.at(-1).r; check(getComputedStyle($('.grid')).zoom === '1' && Math.abs(left - right) < 24, 'not in the middle ' + [left, right]);
    tap($('[data-cat="2"]')); $('.grid').scrollTop = 0; await wait(1000); measured(); check(columns >= 5 && row().at(-1).r <= innerWidth && getComputedStyle($('.grid')).zoom !== '1', 'next category: ' + columns); $('.grid').scrollTop = 0; await wait(300); }
  if (MEASURE === 'rect') { for (let i = 0; i < 4 && getComputedStyle($('.grid')).zoom !== '1'; i++) { await wait(800); measured(); } check(getComputedStyle($('.grid')).zoom === '1', 'a grid that does not react stays small: ' + window.__wakPanelNote); }
  if (MEASURE !== 'rect') { check(columns === 5 && row().length === 5 && row().at(-1).r <= innerWidth && innerWidth - row().at(-1).r < 45, 'stickers in a row: ' + columns + ' right ' + row().at(-1)?.r); }
  else check(columns >= 3 && row().every(r => r.r <= innerWidth + 1) && row().at(-1).r > innerWidth * 0.7, 'grid broken where the page measures otherwise ' + columns);
  document.querySelector('[data-n="3"]').click(); check(sent.join() === '3', 'sticker not sent'); await wait(100); check(!localStorage.getItem('wak_xp_recent'), 'a sticker remembered as an emoji');
  const drawn = redraws; await wait(1500); check(redraws - drawn <= 1, 'the grid is measured in a loop: ' + (redraws - drawn));
  $('.grid').scrollTop = 1500; await wait(400); measured(); await wait(100); check(row().length === columns, 'rows after scrolling');
  // the handle makes the panel taller and back, and leaves the chat visible
  $('.xp-grab').click(); await wait(500); const tall = at('#pop'); check(tall.h >= innerHeight - 215 && tall.h < innerHeight - 120 && at('footer').b <= tall.t + 8, 'tall panel ' + tall.h + ' footer ' + at('footer').b); layout('tall'); $('.xp-grab').click(); await wait(500); check(Math.abs(at('#pop').h - p.h) < 2, 'back to the usual height');
  await open('emoji'); layout('emoji'); if (MEASURE === 'metrics') { const e = at('.em'); check(columns === Math.min(12, Math.floor((innerWidth - 28) / 44)) && columns < 12 && e.w > 40 && [...document.querySelectorAll('.em')].every(x => at(x).r <= innerWidth + 1), 'columns of a computer: ' + [columns, e.w]);
    window.KEYBOARD = true; for (const t of ['emoji', 'sticker']) { popup.dismissOnWindowResize = true; await open(t); tap($('.xp-find')); await wait(2600); check($('#pop'), t + ': the keyboard closed the panel'); check(document.activeElement === $('.find input') && !$('.find input').readOnly, t + ': cursor in ' + document.activeElement.outerHTML.slice(0, 60));
      $('.find input').value = 'pies'; tap($('.xp-shut')); await wait(700); check($('#pop') && $('.find input').value === '' && !document.documentElement.classList.contains('wak-xp-search'), t + ': no way back from the search'); layout(t + ' after search'); }
    document.body.setAttribute('data-result', 'pass'); return; } if (MEASURE === 'twelve') { const e = at('.emojik'); check(columns === 15 && [...document.querySelectorAll('.em')].every(x => at(x).r <= innerWidth + 1) && e.w >= at('.em').w * 0.88, 'a fixed number in a row: ' + [at('.em').w, e.w]); document.body.setAttribute('data-result', 'pass'); return; } check(getComputedStyle($('.grid')).zoom === '1' && (WA ? columns === Math.floor(($('.grid').clientWidth + 21) / 44) : columns === Math.floor(($('.grid').clientWidth - 24) / 44)) && at('.em').h > 40, 'emoji made smaller ' + columns); check([...document.querySelectorAll('.em')].every(e => at(e).r <= innerWidth + 1), 'emoji cut at the right edge: ' + Math.max(...[...document.querySelectorAll('.em')].map(e => at(e).r))); check(!$('.wak-xp-recent'), 'recent without anything sent');
  const pick = n => document.querySelectorAll('.em')[n].click(); pick(0); pick(9); pick(0); await wait(500);
  let recent = [...document.querySelectorAll('.wak-xp-recent button')]; check(recent.map(b => b.dataset.e).join('') === EM[0] + EM[9], 'recent: ' + recent.map(b => b.dataset.e)); check(at('.em').t >= at('.wak-xp-recent').b + 20, 'recent covers the grid'); sent = [];
  recent[1].click(); check($('#box').textContent === EM[9] && !sent.length, 'recent not written: ' + $('#box').textContent); $('.xp-del').click(); await wait(50); check($('#box').textContent === '', 'not deleted: ' + $('#box').textContent);
  tap($('[data-cat="1"]')); await wait(300); check(document.activeElement !== $('.find input') && !document.documentElement.classList.contains('wak-mef-searching'), 'keyboard after a tap on a category'); check(!$('.wak-xp-recent') && $('.grid').scrollTop === 400 && !$('.inner').style.marginTop, 'jump to a category ' + [!!$('.wak-xp-recent'), $('.grid').scrollTop, $('.inner').style.marginTop]); $('.grid').scrollTop = 0; await wait(700); check($('.wak-xp-recent'), 'recent does not return');
  await open('gif'); layout('gif'); check(getComputedStyle($('.xp-del')).display === 'none' && !$('.wak-xp-recent'), 'delete or recent in GIFs');
  // search: the field takes the place of the tabs
  await open('sticker'); $('.xp-find').click(); await wait(250); const f = at('.find input'), P = at('#pop'); check(getComputedStyle($('.find input')).visibility === 'visible' && f.t >= P.t && f.b <= P.t + 60 && hit('.xp-shut') && getComputedStyle($('.bar')).visibility === 'hidden', 'search field ' + JSON.stringify(f)); await wait(900); check(document.activeElement === $('.find input'), 'cursor in ' + document.activeElement.outerHTML.slice(0, 60));
  $('.find input').value = 'kot'; $('.xp-shut').click(); await wait(400); check($('.find input').value === '' && getComputedStyle($('.bar')).visibility === 'visible', 'search not closed'); layout('after search');
  // closing and opening: at once in the right places
  $('#smile').click(); await wait(1800); check(!$('#pop') && !document.documentElement.classList.contains('wak-xp-search'), 'closed'); $('#smile').click(); await wait(1000); layout('opened again'); check(document.querySelectorAll('.wak-xp-top').length === 1, 'two top bars');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message + ' [' + (window.STEP || '') + ']'); } })()`;

if (!process.env.PANEL_PAGE) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-panel-'));
  try {
    const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
    assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
    for (const [nest, measure] of [['', 'client'], ['nest', 'client'], ['wa', 'client'], ['inside', 'client'], ['', 'rect'], ['', 'mount'], ['wa', 'twelve'], ['wa', 'metrics']]) {
      const file = join(dir, 'fixture.html');
      writeFileSync(file, page(nest, measure, script));
      const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=60000', '--user-data-dir=' + join(dir, 'p' + (nest || 'plain') + measure), '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
      assert.equal(res.status, 0, res.error?.message || res.stderr);
      assert.match(res.stdout, /<body[^>]*data-result="pass"/, `${nest}/${measure}: ` + (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
    }
    console.log('Panel: tabs, search and delete at the top, categories at the bottom, five stickers in a row, recent emoji, taller with the handle; a grid measured otherwise stays whole.');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
