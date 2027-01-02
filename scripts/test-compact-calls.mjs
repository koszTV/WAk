import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Synthetic chat with call entries as large as on a phone screenshot of 1.2.1.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#111;font:14px sans-serif;color:#eee}
#app>div{display:flex;height:100vh}.r{flex:1;min-width:0}#main{width:384px;background:#0b0b0b}#main>header{display:flex;height:60px;padding:0 4px;align-items:center}
.list{padding:8px 0}.row{display:flex;padding:0 8px;margin-bottom:12px;flex-direction:column}.in{align-items:flex-start}.out{align-items:flex-end}
.bub{width:336px;border-radius:8px;padding:5px 5px 22px;position:relative;background:#242626}.out .bub{background:#0a2f5c}
.card{display:flex;align-items:center;padding:17px 12px;border-radius:6px;background:rgba(0,0,0,.25)}.disc{width:40px;height:40px;border-radius:50%;background:#222;display:flex;align-items:center;justify-content:center;margin-right:12px}
.col{flex:1;min-width:0}.t{font-size:16px;line-height:24px}.s{font-size:15px;line-height:22px;color:#aaa}.meta{position:absolute;right:7px;bottom:3px;font-size:12px;color:#aaa}
.txt{padding:6px 9px;border-radius:8px;background:#333;max-width:300px}.nm{flex:1;min-width:0;padding-right:14px;overflow:hidden}.nm span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;font-size:16px}
.pic{flex:0 0 55px;padding-right:15px}.pic img{width:40px;height:40px;border-radius:50%;background:#a80;display:block}.acts{display:flex;gap:10px;margin-left:12px}.acts button{width:44px;padding:8px;border:0;background:none;color:#fff}</style></head><body>
<div id="app"><div class="ws"><div class="r"><div id="main"><header></header><div class="list"></div><footer></footer></div></div></div></div>
<script>
const I = '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="currentColor"/></svg>';
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
let nr = 0;
const call = (side, title, sub, time, cls) => '<div role="row"><div data-id="' + (side === 'out') + '_x_' + (++nr) + '" id="r' + nr + '"><div class="row ' + side + (cls === false ? '' : ' message-' + side) + '"><div class="bub"><div class="card"><div class="disc"><span data-icon="call">' + I +
  '</span></div><div class="col"><div class="t"><span>' + title + '</span></div>' + (sub ? '<div class="s"><span>' + sub + '</span></div>' : '') + '</div></div><div class="meta"><span>' + time + '</span></div></div></div></div></div>';
const text = (side, t, time) => '<div role="row"><div data-id="false_x_' + (++nr) + '" id="r' + nr + '"><div class="row ' + side + ' message-' + side + '"><div class="txt" data-pre-plain-text="[x]"><span class="selectable-text">' + t + '</span> <span>' + time + '</span></div></div></div></div>';
document.querySelector('.list').innerHTML = call('out', 'Rozmowa głosowa', '51 sekund', '20:57') + text('in', 'Hej', '11:10') + call('in', 'Nieodebrana rozmowa głosowa', 'Kliknij, aby oddzwonić', '12:30') +
  call('out', 'Rozmowa głosowa', '8 sekund', '12:31', false) + call('in', 'Rozmowa wideo', '1 godzina 12 minut', '9:05') + call('in', 'Missed voice call', 'Tap to call back', '12:30 PM') + call('out', 'Połączenie głosowe', '', '7:01') +
  text('in', 'Rozmowa głosowa', '13:00') + text('in', 'rozmowa była fajna, call me', '13:01') + '<div role="row"><div data-id="false_x_99" id="odd"><div class="row in message-in"><div class="bub" style="height:auto"><div class="card"><div class="disc">' + I +
  '</div><div style="width:290px;white-space:nowrap"><b style="display:inline-block;width:280px">Rozmowa głosowa</b><i style="position:absolute;left:60px;top:300px">2 minuty</i></div></div><div class="meta"><span>14:00</span></div></div></div></div></div>';
// Painted bubble deeper inside, a tail beside it, the time in the same box as the text.
document.querySelector('.list').insertAdjacentHTML('beforeend', '<div role="row"><div data-id="true_x_100" id="deep"><div class="row out message-out"><div style="position:relative;width:336px"><span data-icon="tail-out" style="position:absolute;right:-8px;top:0"><svg width="8" height="13"></svg></span><div id="skin" style="background:rgb(1,60,90);border-radius:8px;padding:4px"><div role="button" style="background:rgb(1,40,60);padding:12px;display:flex"><div class="disc">' + I +
  '</div><div style="flex:1;display:flex;flex-direction:column"><span class="t">Rozmowa głosowa</span><div style="display:flex;justify-content:space-between;padding-top:14px"><span class="s">51 sekund</span><div class="when"><span>20:57</span></div></div></div></div></div></div></div></div></div>');
document.querySelector('header').innerHTML = '<div class="pic"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><div class="nm" role="button"><span title="Romek Przykładowy" dir="auto">Romek Przykładowy</span></div><div class="acts">' +
  ['Rozmowa wideo', 'Rozmowa głosowa', 'Menu'].map(l => '<div><button aria-label="' + l + '">' + I + '</button></div>').join('') + '</div>';
window.oddBefore = document.querySelector('#odd .bub').getBoundingClientRect().height;
window.before = [...document.querySelectorAll('.bub')].map(b => b.getBoundingClientRect().height);
</script>
<script>try { ${plugin('mobile-view-v68.js')} } catch (e) { window.failed = e.message; }</script>
<script>try { ${plugin('compact-calls.js')} } catch (e) { window.failed = e.message; }</script>
<script>
(async () => {
  try {
    check(!window.failed, window.failed);
    document.documentElement.classList.add('wak-v62', 'wak-mode-chat');
    await wait(1500);
    const box = id => document.querySelector('#' + id + ' .bub').getBoundingClientRect(), report = [];
    for (const id of ['r1', 'r3', 'r4', 'r5', 'r6', 'r7']) {
      const b = box(id), p = s => { const e = document.querySelector('#' + id + ' ' + s); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
      report.push(Math.round(b.width) + 'x' + Math.round(b.height));
      check(b.height <= 56, id + ' still tall: ' + b.height);
      check(b.width <= 300, id + ' still wide: ' + b.width);
      for (const s of ['.t span', '.s span', '.meta span']) { const r = p(s); if (r) check(r.width > 0 && r.left >= b.left && r.right <= b.right && r.top >= b.top - 1 && r.bottom <= b.bottom + 1, id + ' ' + s + ' cut'); }
      const s = p('.s span'), m = p('.meta span'); if (s) check(s.right < m.left && Math.abs(s.bottom - m.bottom) < 5, id + ' time not beside the length of the call');
    }
    const main = document.getElementById('main').getBoundingClientRect();
    check(Math.abs(main.right - box('r1').right) <= 10 && Math.abs(box('r3').left - main.left) <= 10, 'entry changed its side');
    check(!document.querySelector('#r2 [data-wak-call], #r8 [data-wak-call], #r9 [data-wak-call]'), 'an ordinary message was changed');
    check(!document.querySelector('#odd [data-wak-call]') && box('odd').height === window.oddBefore, 'an unknown layout was not left alone');
    const deep = document.querySelector('#deep [data-wak-call~="box"]')?.getBoundingClientRect();
    check(deep && deep.height <= 56 && deep.width < 250, 'nested entry still large ' + deep?.height);
    check(getComputedStyle(document.getElementById('skin')).backgroundColor === 'rgb(1, 60, 90)', 'the bubble lost its colour');
    // The page redraws an entry: it must become small again. At rest nothing is written.
    document.querySelector('#r1 .bub').outerHTML = document.querySelector('#r1 .bub').outerHTML.replace(/ data-wak-call="[^"]*"/g, '').replace(/ style="[^"]*"/g, '');
    await wait(300); check(box('r1').height <= 56, 'a redrawn entry stays large');
    let writes = 0; const idle = new MutationObserver(l => { writes += l.length; }); idle.observe(document.querySelector('.list'), { subtree: true, childList: true, attributes: true });
    await wait(4000); check(writes === 0, 'writes at rest: ' + writes);
    document.body.setAttribute('data-report', report.join(' '));
    document.body.setAttribute('data-result', 'pass');
  } catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); }
})();
</script></body></html>`;
if (process.env.WAK_PAGE) writeFileSync(process.env.WAK_PAGE, html);
const dir = mkdtempSync(join(tmpdir(), 'wak-calls-'));
try {
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking',
    '--no-first-run', '--window-size=500,860', '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + file],
    { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  const body = (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0];
  assert.match(body, /data-result="pass"/, body);
  console.log('Compact call entries: small, nothing cut, other messages and unknown layouts untouched. ' + (/data-report="([^"]*)"/.exec(body)?.[1] || ''));
} finally { rmSync(dir, { recursive: true, force: true }); }
