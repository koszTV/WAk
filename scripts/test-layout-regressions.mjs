import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Synthetic WhatsApp-like page; regressions seen on a phone recording of 1.1.9.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const menu = plugin('msg-actions.js');
assert.ok(!/preview-ver/.test(menu), 'debug version label in the message menu');
const used = [...menu.matchAll(/\bico: "([^"]+)"/g)].map(m => m[1]);
const icons = /const MENU_ICONS = \{([\s\S]*?)\};/.exec(menu)[1];
assert.ok(used.length >= 9);
for (const name of used) assert.match(icons, new RegExp('\\b' + name + ': "[Mm]'), 'menu icon without a drawing: ' + name);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}
#app>div{display:flex;height:100vh}.rail{width:64px}.ws{display:flex;flex:1}.col{height:100%;flex:0 0 40%;background:#111}.r{flex:1 1 60%;min-width:0}
#main header{display:flex;height:60px}.nm{flex:1;min-width:0;overflow:hidden;padding-right:14px}.av{flex:0 0 auto;padding-right:15px}.av img{display:block}.nm span{display:block;white-space:nowrap;overflow:hidden}
.acts{display:flex;gap:10px;margin-left:12px}.acts button{width:44px;padding:8px;border:0}</style></head><body>
<div id="app"><div><header class="rail"><button aria-label="Czaty" aria-selected="true"><i data-icon="chats"></i></button><button aria-label="Połączenia"><i data-icon="calls"></i></button><button aria-label="Ustawienia"><i data-icon="settings"></i></button><button aria-label="Profil"><i data-icon="user"></i></button></header><div class="ws"></div></div></div>
<button id="shortcut" data-wak-hub-shortcut="1" style="position:fixed;left:200px;top:300px">x</button>
<script>
const I = '<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>';
const ws = document.querySelector('.ws');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, why) => { if (!ok) throw Error(why); };
const shown = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 5;
const rail = [...document.querySelectorAll('.rail button')];
rail.forEach(b => b.addEventListener('click', () => rail.forEach(x => x.setAttribute('aria-selected', String(x === b)))));
const signals = [];
window.WAk = { setOverlayOpen: v => signals.push(v) };
const side = () => el('<div class="col"><div id="side"><header>WhatsApp</header><div>Wyszukaj lub rozpocznij nowy czat</div><div id="pane-side"><div role="listitem">Romek</div></div></div></div>');
const main = () => el('<div class="col r"><div id="main"><header><div class="av"><img width="40" height="40" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></div><div class="nm" role="button"><span title="Romek Przykładowy" dir="auto">Romek Przykładowy</span></div><div class="acts">' +
  ['Rozmowa wideo', 'Rozmowa głosowa', 'Szukaj', 'Menu'].map(l => '<div><button aria-label="' + l + '">' + I + '</button></div>').join('') + '</div></header><footer></footer></div></div>');
const intro = () => el('<div class="col r" data-intro><h1>Pobierz WhatsApp dla systemu Windows</h1><button>Pobierz</button></div>');
const settings = () => el('<div class="col r"><section><h1>Profil</h1>' + ['Profil Imię, zdjęcie profilowe, nazwa użytkownika', 'Konto Powiadomienia zabezpieczeń, informacje o koncie',
  'Prywatność Zablokowane kontakty, znikające wiadomości', 'Czaty Motyw, tapeta, ustawienia czatu', 'Pomoc', 'Wyloguj'].map(t => '<div role="listitem"><button>' + t + '</button></div>').join('') + '</section></div>');
const sub = (title, body) => el('<div class="col r"><header><button aria-label="Wstecz">' + I + '</button><h1>' + title + '</h1></header>' + body + '</div>');
ws.append(side(), main());
</script>
<script>try { ${plugin('mobile-view-v68.js')} } catch (e) { window.failed = e.message; }</script>
<script>try { ${plugin('profile-fix.js')} } catch (e) { window.failed = e.message; }</script>
<script>
(async () => {
  try {
    check(!window.failed, window.failed);
    await wait(1200);
    let writes = 0;
    const idle = new MutationObserver(m => { writes += m.length; });
    idle.observe(document.body, { childList: true, subtree: true });
    await wait(2500); idle.disconnect();
    check(writes <= 2, 'idle refresh loop: ' + writes);

    document.querySelector('#pane-side [role=listitem]').click(); await wait(900);
    check(__wakDiag().mode === 'chat', 'chat not opened');
    const icons = [...document.querySelectorAll('.acts button')].filter(shown).map(b => b.getBoundingClientRect());
    check(icons.length === 3 && icons.every(r => Math.round(r.width) === 36 && r.height >= 40) && icons[2].right <= innerWidth, 'chat header icons');
    check(icons[1].left - icons[0].right < 1, 'gaps left beside the contact name');
    const photo = document.querySelector('.av img').getBoundingClientRect(), nm = document.querySelector('.nm span').getBoundingClientRect();
    check(photo.width === 40 && nm.left - photo.right >= 4 && nm.left - photo.right <= 13 && icons[0].left - nm.right <= 5, 'empty room beside the name: ' + [photo.width, nm.left - photo.right, icons[0].left - nm.right]);

    let seen = 0, run = true;
    const watch = () => { if (shown(document.querySelector('[data-intro]'))) seen++; if (run) requestAnimationFrame(watch); };
    __wakHandleBack(); requestAnimationFrame(watch); await wait(200);
    document.querySelector('#main').parentElement.replaceWith(intro()); await wait(700); run = false;
    check(seen === 0, 'download screen flashed for ' + seen + ' frames');
    check(shown(document.querySelector('#side')), 'chat list lost');

    const icon = () => getComputedStyle(document.getElementById('shortcut'));
    check(icon().pointerEvents !== 'none', 'shortcut hidden without a reason');
    document.documentElement.classList.add('wak-ms-sheet-open'); await wait(1200);
    check(icon().pointerEvents === 'none' && signals.at(-1) === true && signals.filter(Boolean).length >= 2, 'menu must hide shortcuts and keep signalling');
    document.documentElement.classList.remove('wak-ms-sheet-open'); await wait(300);
    check(icon().pointerEvents !== 'none' && signals.at(-1) === false, 'shortcut not restored');
    check(document.getElementById('shortcut').style.left === '200px', 'shortcut moved');

    const swap = async (...cols) => { [...ws.children].forEach(c => c.remove()); ws.append(...cols); await wait(700); };
    // A browser that never gives the frame for the animation must not hold back the tap.
    let railTaps = 0; document.addEventListener('click', e => { if (!e.target.closest('#wak-bottom-nav')) railTaps++; }, true);
    const realTransition = document.startViewTransition, never = new Promise(() => {});
    document.startViewTransition = () => ({ ready: never, updateCallbackDone: never, finished: never, skipTransition() {} });
    document.querySelector('#wak-bottom-nav [data-tab=profile]').click(); await wait(350);
    check(railTaps === 1, 'tab tap waits for the animation: ' + railTaps);
    document.startViewTransition = realTransition;
    await swap(settings(), intro());
    await swap(settings(), sub('Konto', '<div style="display:inline-block"><div role="menu" id="km">' + ['Powiadomienia zabezpieczeń', 'Poproś o informacje o koncie', 'Jak usunąć moje konto']
      .map(t => '<div role="menuitem"><button>' + t + '</button></div>').join('') + '</div></div>'));
    const list = document.getElementById('km');
    const stage = list.closest('.wak-prof-sub-stage');
    check(stage, 'account page not shown');
    check(list.getBoundingClientRect().width >= stage.clientWidth - 2 && getComputedStyle(list).boxShadow === 'none',
      'account list is still a floating card: ' + Math.round(list.getBoundingClientRect().width) + '/' + stage.clientWidth + ' ' + getComputedStyle(list).boxShadow);
    check(icon().pointerEvents === 'none', 'shortcuts cover a settings page');

    await swap(settings(), sub('Edycja profilu', '<div style="padding:0 28px">' + ['About', 'Imię', 'Numer telefonu'].map((t, i) => '<div style="display:flex"><span style="flex:1">' + t +
      ' wartość</span><button class="pen" aria-label="Edytuj" style="border:0;padding:0' + (i ? '' : ';position:relative;left:26px') + '">' + I + '</button></div>').join('') + '</div>'));
    const pens = [...document.querySelectorAll('.pen svg')].map(p => Math.round(p.getBoundingClientRect().left));
    check(Math.max(...pens) - Math.min(...pens) <= 3, 'misaligned edit icons ' + pens);
    await wait(800);
    check([...document.querySelectorAll('.pen svg')].every((p, i) => Math.round(p.getBoundingClientRect().left) === pens[i]), 'icons keep drifting');

    document.body.append(el('<div data-animate-modal-backdrop="true"><div role="dialog" data-animate-modal-popup="true" style="background:#1d1f1f"><div id="inner" style="background:#0b1014;height:200px"><h1>Informacje</h1><div>Widoczność w czatach dla: Moje kontakty</div><div>Czas trwania</div></div><div style="height:80px"><button>OK</button></div></div></div>'));
    await wait(800);
    check(getComputedStyle(document.getElementById('inner')).backgroundColor === 'rgba(0, 0, 0, 0)', 'two backgrounds in the About window');
    document.querySelector('[data-animate-modal-backdrop]').remove();

    // Phone, 28 December: the history of calls stands in #pane-side, and a chat with the same person was open before. A tap on a call must not open that chat.
    await swap(side(), main()); document.querySelector('#wak-bottom-nav [data-tab=chats]').click(); await wait(700); __wakHandleBack(); await wait(700);
    document.querySelector('#wak-bottom-nav [data-tab=calls]').click(); await wait(900); document.querySelector('#pane-side').innerHTML = '<div role="listitem" id="callrow"><span title="Romek Przykładowy">Romek Przykładowy</span><div>Wychodzące</div></div>'; await wait(500);
    check(__wakDiag().mode === 'list', 'calls not shown: ' + __wakDiag().mode); document.getElementById('callrow').click(); let chatSeen = 0; for (let i = 0; i < 30; i++) { if (__wakDiag().mode !== 'list') chatSeen++; await wait(50); } check(chatSeen === 0, 'a tap on a call opened the chat');
    document.body.setAttribute('data-result', 'pass');
  } catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); }
})();
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-layout-'));
try {
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking',
    '--no-first-run', '--window-size=500,860', '--virtual-time-budget=40000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + file],
    { encoding: 'utf8', timeout: 90000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
  console.log('Layout regressions: no idle loop or flash, compact header, shortcuts yield to menus and return, settings pages aligned.');
} finally { rmSync(dir, { recursive: true, force: true }); }
