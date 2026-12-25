import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Synthetic page only: WhatsApp-like variables, bubbles and wallpaper.
const plugin = f => readFileSync(new URL('../plugins/' + f, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const source = plugin('theme-studio.js');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|innerHTML|\.innerText/.test(source), 'no network, HTML injection or message reading');
const entry = JSON.parse(readFileSync(new URL('../plugins/List.json', import.meta.url), 'utf8')).find(p => p.file === 'theme-studio.js');
assert.ok(entry.optional && entry.tool);

const html = `<!doctype html><html class="wak-v62 dark"><head><meta charset="utf-8"><style>
:root{--WDS-accent:#21c063;--any-surface-x:#1d1f1f;--page-background:rgb(17,27,33);--rgb-panel-bg:17,27,33;--success-icon:#21c063;--text:#e9edef}
.b{background:rgb(36,38,38);border-radius:7.5px;padding:6px;width:150px}.message-out .b{background:rgb(20,77,55)}
#main{height:500px;background:#0b141a}#wall{position:absolute;width:100%;height:500px;background-image:url(data:image/png;base64,iVBORw0KGgo=)}
</style></head><body style="margin:0"><div id="app"><div id="main"><div id="shell" style="background:rgb(22,23,23)"><div id="wall"></div></div><header><button id="hb">i</button></header><div id="list"></div><footer><div contenteditable="true"></div></footer></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, why) => { if (!ok) throw Error(why); };
const css = (q, p) => getComputedStyle(typeof q === 'string' ? document.querySelector(q) : q)[p];
const varOf = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const add = (id, side) => { const d = document.createElement('div'); d.innerHTML = '<div class="message-' + side + '" id="' + id + '"><div><span data-icon="tail-' + side + '"><svg><path fill="red"></path></svg></span><div class="b"><div data-pre-plain-text="x"><span class="selectable-text">Treść</span></div></div></div></div>'; document.getElementById('list').append(d); };
add('m1', 'in'); add('m2', 'out');
const KEY = 'wak_theme_studio_v1';
window.WAk = { toast() {}, hubTools: () => true };
const snapshot = () => [...document.querySelectorAll('#app, #app *')].map(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.color, s.borderRadius, s.fontFamily, s.fontSize, s.backgroundImage].join('|'); }).join('\\n') + varOf('--WDS-accent') + varOf('--page-background');
const before = snapshot();
localStorage.setItem(KEY, '{"theme":{"out":"red;}body{display:none","app":"#ffffff","font":"constructor","radius":"9","scale":999},"saved":[{"name":"","theme":{}},{"name":"Dobry","theme":{"in":"#112233"}}]}');
</script>
<script>try { ${source} } catch (e) { window.failed = e.message; }</script>
<script>
(async () => {
  try {
    check(!window.failed, window.failed);
    check(css('body', 'display') !== 'none' && css('#m2 .b', 'backgroundColor') === 'rgb(20, 77, 55)', 'invalid stored colour reached CSS');
    const app = varOf('--wak-app-bg'); check(/^#[0-9a-f]{6}$/.test(app) && app !== '#ffffff', 'light background not limited: ' + app);
    check(css('#m1 .selectable-text', 'fontSize') === '21.3px', 'text size limit');
    check(!document.getElementById('wak-theme-studio-btn'), 'floating icon shown although the Hub has a button');

    const open = window.__wakHubTools['theme-studio.js'];
    check(open() === true && document.documentElement.classList.contains('wak-theme-open'), 'Hub entry');
    const ui = () => document.getElementById('wak-theme-studio-host').shadowRoot;
    const tap = q => { const b = ui().querySelector(q); check(b, 'no control ' + q); b.click(); };
    const text = t => { const b = [...ui().querySelectorAll('button')].find(x => x.textContent.includes(t)); check(b, 'no button ' + t); b.click(); };
    check(ui().textContent.includes('Dobry'), 'saved theme lost');
    tap('[data-act=reset]'); check(snapshot() === before, 'reset does not restore the original look');
    tap('[data-act=save]'); check(!document.querySelector('html.wak-th-on') && !document.getElementById('wak-theme-studio-host'), 'default theme must inject nothing');

    open(); text('AMOLED');
    check(varOf('--page-background') === '#000000' && varOf('--rgb-panel-bg') === '0,0,0' && varOf('--any-surface-x') === '#141414', 'page variables not recognised');
    check(varOf('--success-icon') === '#21c063' && varOf('--WDS-accent') === '#21c063' && varOf('--text') === '#e9edef', 'unrelated variables changed');
    check(css('#main', 'backgroundColor') === 'rgb(0, 0, 0)' && css('#shell', 'backgroundColor') === 'rgb(0, 0, 0)' && css('#wall', 'backgroundImage') === 'none', 'conversation is not black');
    check(css('#m1 .b', 'backgroundColor') === 'rgb(28, 28, 30)' && css('#m2 .b', 'backgroundColor') === 'rgb(20, 77, 55)', 'bubbles');
    tap('[data-act=cancel]'); check(snapshot() === before, 'cancel must restore the saved look');

    open(); tap('[data-tab=bubbles]'); tap('[data-color=out]'); tap('[aria-label="Kolor #facc15"]');
    check(css('#m2 .b', 'backgroundColor') === 'rgb(250, 204, 21)' && css('#m2 .selectable-text', 'color') === 'rgb(11, 20, 26)', 'light bubble needs dark text');
    check(css('#m2 path', 'fill') === 'rgb(250, 204, 21)' && css('#m1 .b', 'backgroundColor') === 'rgb(36, 38, 38)', 'tail or other side');
    const corner = ui().querySelector('[aria-label=Rogi]'); corner.value = 20; corner.dispatchEvent(new Event('input'));
    check(css('#m2 .b', 'borderTopLeftRadius') === '20px' && css('#m2 .b', 'borderTopRightRadius') === '0px', 'corners');
    add('m3', 'out'); await wait(120);
    check(css('#m3 .b', 'backgroundColor') === 'rgb(250, 204, 21)', 'new message not themed');
    tap('[data-tab=colors]'); tap('[data-color=accent]'); tap('[aria-label="Kolor #38bdf8"]');
    check(varOf('--WDS-accent') === '#38bdf8' && varOf('--wak-accent') === '#38bdf8' && varOf('--success-icon') === '#21c063', 'accent');
    tap('[data-tab=text]'); text('Maszynowa'); check(css('#m1 .selectable-text', 'fontFamily') === 'monospace', 'font');
    tap('[data-tab=themes]'); const name = ui().querySelector('[aria-label="Nazwa motywu"]'); name.value = '<b>Mój</b>'; text('Dodaj');
    check(ui().textContent.includes('<b>Mój</b>') && !ui().querySelector('.t b b'), 'theme name must stay plain text');
    tap('[data-act=save]');
    const saved = JSON.parse(localStorage.getItem(KEY));
    check(saved.theme.out === '#facc15' && saved.theme.radius === 20 && saved.saved.length === 2, 'not saved');

    open(); check(window.__wakHandleBack() === true && !document.getElementById('wak-theme-studio-host') && window.__wakHandleBack() === false, 'back button');
    open(); tap('[data-act=reset]'); tap('[data-act=save]'); document.getElementById('m3').parentElement.remove();
    check(snapshot() === before, 'final reset');
    // Phone recording of 1.1.12: nested chat header, icon colour set on the drawing, wallpaper still visible.
    const main = document.getElementById('main');
    const nest = document.createElement('div'); nest.id = 'nest';
    nest.innerHTML = '<header id="nh" style="background:#111"><div id="inner" style="background:#1d1f1f"><div role="button" id="who"><span title="Ola">Ola</span></div><button><span style="color:#fff"><svg id="dots" width="24" height="24"><path fill="currentColor" d="M0 0h9v9z"/></svg></span></button></div></header>';
    main.append(nest);
    open(); check(ui().querySelector('.sample').dataset.screen === 'chat', 'sample chat must open first');
    const sample = ui().querySelector('.sample'), part = k => [...sample.querySelectorAll('[data-k~=' + k + ']')].find(e => e.getClientRects().length);
    tap('[data-tab=colors]'); tap('[data-color=app]'); check(sample.dataset.screen === 'list' && part('app').classList.contains('hit'), 'app colour must show the list');
    tap('[aria-label="Kolor #5b2a92"]'); tap('[data-color=bar]'); tap('[aria-label="Kolor #17457a"]');
    check(css('#nh', 'backgroundColor') === 'rgb(23, 69, 122)' && css('#inner', 'backgroundColor') === 'rgba(0, 0, 0, 0)', 'bar colour does not reach the chat header');
    check(ui().textContent.includes('Zmieniasz: Górny i dolny pasek'), 'no hint about the changed part');
    tap('[data-color=icon]'); tap('[aria-label="Kolor #facc15"]');
    check(css('#dots', 'color') === 'rgb(250, 204, 21)' && css('#dots path', 'fill') === 'rgb(250, 204, 21)' && css('#who span', 'color') !== 'rgb(250, 204, 21)', 'icon colour');
    tap('[data-show=chat]'); part('out').click(); check(ui().querySelector('[data-tab=bubbles][role=tab]').getAttribute('aria-selected') === 'true' && ui().querySelector('[data-color=out][aria-expanded=true]'), 'tap on a sample bubble must open its setting');
    tap('[aria-label="Kolor #facc15"]'); check(getComputedStyle(part('out')).backgroundColor === 'rgb(250, 204, 21)' && getComputedStyle(part('out')).color === 'rgb(11, 20, 26)', 'sample does not follow the change');
    tap('[data-show=page]'); check(getComputedStyle(sample).display === 'none', 'own screen hidden'); tap('[data-act=cancel]'); nest.remove();
    const wall = document.getElementById('wall'), px = 'url(data:image/png;base64,iVBORw0KGgo=)';
    const walls = { sibling: () => { const w = document.createElement('div'); w.style.cssText = 'position:absolute;top:0;width:100%;height:500px;background-image:' + px; main.before(w); return [w, () => getComputedStyle(w).backgroundImage === 'none']; },
      mask: () => { const w = document.createElement('div'); w.style.cssText = 'position:absolute;top:0;width:100%;height:500px;background:#333;-webkit-mask-image:' + px; main.append(w); return [w, () => getComputedStyle(w).visibility === 'hidden']; },
      pseudo: () => { const st = document.createElement('style'); st.textContent = '#shell::before{content:"";position:absolute;inset:0;background-image:' + px + '}#shell{height:500px}'; document.head.append(st); return [st, () => getComputedStyle(document.getElementById('shell'), '::before').backgroundImage === 'none']; } };
    wall.style.backgroundImage = 'none';
    for (const [name, build] of Object.entries(walls)) {
      document.querySelectorAll('[data-wak-th-wall]').forEach(e => e.removeAttribute('data-wak-th-wall'));
      const [node, hidden] = build(); open(); tap('[data-tab=colors]'); tap('[data-act=pattern]'); check(hidden(), 'wallpaper still visible: ' + name); tap('[data-act=cancel]'); check(!hidden(), 'wallpaper not restored: ' + name); node.remove();
    }
    document.querySelectorAll('[data-wak-th-wall]').forEach(e => e.removeAttribute('data-wak-th-wall')); wall.style.backgroundImage = '';

    // Real bubbles are built in several ways; a phone recording showed 1.1.11 missing them.
    const list = document.getElementById('list'); list.replaceChildren();
    const T = '<div data-pre-plain-text="x"><span class="selectable-text">Treść wiadomości</span></div>';
    const cases = { mix: '<div class="p" style="background:color-mix(in srgb,#062e59 90%,#000)">' + T + '</div>', oklch: '<div class="p" style="background:oklch(.3 .09 255)">' + T + '</div>',
      gradient: '<div class="p" style="background:linear-gradient(#062e59,#0a3a70)">' + T + '</div>', pseudo: '<div class="p ps">' + T + '</div>',
      layer: '<div class="p" style="position:relative"><div style="position:absolute;inset:0;background:#062e59"></div>' + T + '</div>', unpainted: '<div class="p">' + T + '</div>' };
    const extra = document.createElement('style'); extra.textContent = '.w{display:table}.p{padding:10px}.ps{position:relative}.ps::before{content:"";position:absolute;inset:0;background:#062e59}'; document.head.append(extra);
    for (const [name, inner] of Object.entries(cases)) { const row = document.createElement('div'); row.className = 'message-out'; row.id = 'c-' + name; row.innerHTML = '<div class="w" style="margin-left:auto">' + inner + '</div>'; list.append(row); }
    const compose = document.querySelector('[contenteditable]'); let grabbed = 0;
    compose.addEventListener('focus', () => grabbed++);
    const grab = () => [0, 60, 250].forEach(ms => setTimeout(() => compose.focus(), ms)); // WhatsApp returns to its text box after every tap
    document.addEventListener('click', grab, true); document.addEventListener('focusout', grab, true);
    await wait(800); compose.focus(); check(document.activeElement === compose, 'text box unusable after closing'); grabbed = 0;
    open(); check(document.activeElement !== compose, 'keyboard stays open behind the editor'); await wait(320);
    tap('[data-tab=bubbles]'); tap('[data-color=out]'); tap('[aria-label="Kolor #facc15"]'); await wait(320);
    for (const name of Object.keys(cases)) { const el = document.querySelector('#c-' + name + ' [data-wak-th-b=out]'); check(el, 'bubble not found: ' + name);
      const cs = getComputedStyle(el, name === 'pseudo' ? '::before' : null); check(cs.backgroundColor === 'rgb(250, 204, 21)' && cs.backgroundImage === 'none', 'bubble not painted: ' + name); }
    tap('[data-tab=themes]'); await wait(320); tap('[data-act=reset]'); await wait(320); tap('[data-act=save]'); await wait(320);
    check(grabbed === 0, 'keyboard opened ' + grabbed + ' times'); await wait(700);
    check(!document.querySelector('[data-wak-th-inert]'), 'text box left locked'); compose.focus(); check(document.activeElement === compose, 'text box still locked');
    document.removeEventListener('click', grab, true); document.removeEventListener('focusout', grab, true); await wait(400);
    let writes = 0; const o = new MutationObserver(m => { writes += m.length; }); o.observe(document, { childList: true, subtree: true, attributes: true }); await wait(2500);
    check(writes === 0, 'idle writes ' + writes);
    document.body.setAttribute('data-result', 'pass');
  } catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); }
})();
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-theme-'));
try {
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking',
    '--no-first-run', '--window-size=500,860', '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + file],
    { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
  console.log('Theme Studio: validated values, live colours, readable text, save, cancel and exact reset, no idle work.');
} finally { rmSync(dir, { recursive: true, force: true }); }
