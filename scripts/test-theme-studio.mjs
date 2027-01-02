import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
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
window.toasts = [];
window.WAk = { toast: t => toasts.push(t), hubTools: () => true };
const snapshot = () => [...document.querySelectorAll('#app, #app *')].map(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.color, s.borderRadius, s.fontFamily, s.fontSize, s.backgroundImage].join('|'); }).join('\\n') + varOf('--WDS-accent') + varOf('--page-background');
const before = snapshot();
localStorage.setItem(KEY, '{"theme":{"out":"red;}body{display:none","app":"#ffffff","font":"constructor","radius":"9","scale":999,"wall":"x);}body{display:none","i_back":"p:../x","dim":900},"saved":[{"name":"","theme":{}},{"name":"Dobry","theme":{"in":"#112233"}}]}');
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
    check(css('#m2 path', 'fill') === 'rgb(250, 204, 21)' && css('#m1 .b', 'backgroundColor') === 'rgb(31, 44, 52)', 'tail or other side');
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
      const [node, hidden] = build(); open(); tap('[data-tab=wall]'); tap('[data-act=pattern]'); check(hidden(), 'wallpaper still visible: ' + name); tap('[data-act=cancel]'); check(!hidden(), 'wallpaper not restored: ' + name); node.remove();
    }
    document.querySelectorAll('[data-wak-th-wall]').forEach(e => e.removeAttribute('data-wak-th-wall')); wall.style.backgroundImage = '';

    // WhatsApp's own chat theme (bubble colour + wallpaper) must not mix with a WAk theme.
    document.querySelectorAll('[data-wak-th-photo]').forEach(e => e.removeAttribute('data-wak-th-photo'));
    const wa = document.createElement('style'); wa.textContent = '.message-out .b{background:rgb(122,16,80)}#wall{background:linear-gradient(#a02060,#402080)}#shell{background:rgb(64,16,48) !important}'; document.head.append(wa);
    const themedPage = snapshot();
    open(); check(snapshot() === themedPage, 'lock alone must not change anything');
    tap('[data-tab=bubbles]'); tap('[data-color=in]'); tap('[aria-label="Kolor #17457a"]');
    check(css('#m2 .b', 'backgroundColor') === 'rgb(20, 77, 55)' && css('#wall', 'backgroundImage') === 'none' && css('#shell', 'backgroundColor') === 'rgb(11, 20, 26)', 'WhatsApp theme leaks into the WAk theme');
    tap('[data-tab=themes]'); tap('[data-act=lock]'); check(css('#m2 .b', 'backgroundColor') === 'rgb(122, 16, 80)' && css('#wall', 'backgroundImage').includes('gradient'), 'lock cannot be turned off');
    tap('[data-act=cancel]'); check(snapshot() === themedPage, 'cancel after lock'); wa.remove();

    // Hue does something on black, and vivid pink gets light text.
    open(); tap('[data-tab=colors]'); tap('[data-color=app]'); tap('[aria-label="Kolor #000000"]');
    const hue = ui().querySelector('[aria-label=Odcień]'); hue.value = 212; hue.dispatchEvent(new Event('input'));
    check(varOf('--wak-app-bg') !== '#000000' && ui().querySelector('[aria-label=Nasycenie]').value === '60', 'hue does nothing on black');
    tap('[data-tab=bubbles]'); tap('[data-color=out]'); const code = ui().querySelector('[aria-label="Kod koloru"]'); code.value = '#fa1474'; code.dispatchEvent(new Event('change'));
    check(getComputedStyle([...ui().querySelectorAll('.msg.out')][0]).color === 'rgb(241, 245, 247)', 'dark text on vivid pink'); tap('[data-act=cancel]');

    // Own icons: recognised by name, follow the microphone / send switch.
    const svg = t => '<svg width="24" height="24"><title>' + t + '</title></svg>';
    const bar = document.createElement('header'); bar.innerHTML = '<button id="v" aria-label="Rozmowa wideo">' + svg('x') + '</button><button id="s" aria-label="Szukaj">' + svg('ic-search') + '</button><button id="mm" aria-label="Menu">' + svg('ic-more-vert') + '</button>'; main.append(bar);
    const foot = document.querySelector('#main footer'), act = document.createElement('button'); act.id = 'act'; act.setAttribute('aria-label', 'Wiadomość głosowa'); act.innerHTML = svg('wds-ic-mic'); foot.append(act);
    open(); tap('[data-tab=icons]'); tap('[data-slot=mic]'); tap('[aria-label="Ikonka 🎤"]'); tap('[data-slot=send]'); tap('[aria-label="Ikonka 🚀"]'); tap('[data-slot=more]');
    const own = ui().querySelector('[aria-label="Inna emoji"]'); own.value = '👨‍👩‍👧 x'; own.dispatchEvent(new Event('change'));
    const pic = q => css(q, 'backgroundImage'); const micPic = pic('#act');
    check(micPic.startsWith('url("data:image/png') && css('#act svg', 'opacity') === '0' && pic('#mm').startsWith('url(') && pic('#v') === 'none' && pic('#s') === 'none', 'own icons');
    tap('[data-act=save]'); check(JSON.parse(localStorage.getItem(KEY)).theme.i_more === 'e:👨‍👩‍👧', 'emoji not stored whole');
    const glow = async v => { open(); tap('[data-tab=icons]'); if (!ui().querySelector('[data-slot=mic][aria-expanded=true]')) tap('[data-slot=mic]'); const f = ui().querySelector('[aria-label="Inna emoji"]'); f.value = v; f.dispatchEvent(new Event('change')); const im = new Image(); im.src = pic('#act').slice(5, -2); await im.decode(); const c = document.createElement('canvas').getContext('2d'); c.drawImage(im, 0, 0); tap('[data-act=cancel]'); let l = 0; const d = c.getImageData(0, 0, 96, 96).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 60 && d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) l++; return l; };
    check(await glow('🎩') > 100, 'dark emoji has no light edge'); check(await glow('🍎') < await glow('🎩'), 'light edge on a bright emoji');
    act.setAttribute('aria-label', 'Wyślij'); act.innerHTML = svg('wds-ic-send-filled'); await wait(120); check(pic('#act') !== micPic && pic('#act') !== 'none', 'send icon does not follow');
    act.setAttribute('aria-label', 'Wiadomość głosowa'); act.innerHTML = svg('wds-ic-mic'); await wait(120); act.dataset.wakForceSend = '1'; check(pic('#act') !== micPic, 'forced send state'); delete act.dataset.wakForceSend;

    // Own wallpaper: local database, survives a colour preset, removed when unused.
    const stored = () => new Promise(ok => { const r = indexedDB.open('wak_theme_images', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => { const q = r.result.transaction('img').objectStore('img').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.filter(x => x.blob)); }; }; });
    const until = async (f, why) => { for (let i = 0; i < 200; i++) { if (f()) return; await wait(50); } check(false, why); };
    const canvas = document.createElement('canvas'); canvas.width = 3000; canvas.height = 6000; canvas.getContext('2d').fillRect(0, 0, 3000, 6000);
    const photo = await new Promise(ok => canvas.toBlob(ok, 'image/jpeg'));
    const give = (q, file) => { const real = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { const d = new DataTransfer(); d.items.add(file); this.files = d.files; this.dispatchEvent(new Event('change')); }; tap(q); HTMLInputElement.prototype.click = real; };
    open(); tap('[data-tab=wall]'); give('[data-act=wall-file]', new File(['to nie obraz'], 'x.jpg', { type: 'image/jpeg' })); await until(() => toasts.at(-1).includes('Nie udało się wczytać'), 'no message about a broken file'); await wait(50); check(!pic('#main').includes('url('), 'broken file accepted');
    give('[data-act=wall-file]', new File([photo], 'a.jpg', { type: 'image/jpeg' })); await until(() => pic('#main').includes('blob:') || pic('#main').includes('data:'), 'wallpaper not shown');
    check(css('#wall', 'backgroundImage') === 'none' && css('#shell', 'backgroundColor') === 'rgba(0, 0, 0, 0)', 'WhatsApp wallpaper covers the photo');
    const dark = ui().querySelector('[aria-label=Ciemniej]'); dark.value = 60; dark.dispatchEvent(new Event('input')); check(pic('#main').includes('0.6'), 'dimming');
    tap('[data-tab=themes]'); text('Granat'); check(pic('#main').includes('url(') && pic('#act') !== 'none', 'preset removed the photo or icons');
    tap('[data-act=save]'); let kept = await stored(); check(kept.length === 1 && kept[0].w === 1200 && kept[0].h === 2400, 'photo not stored or not reduced ' + kept.length);
    open(); tap('[data-tab=wall]'); tap('[data-act=wall-off]'); check(!pic('#main').includes('url('), 'photo not removed'); tap('[data-act=cancel]'); check(pic('#main').includes('url('), 'cancel lost the photo'); await wait(100); check((await stored()).length === 1, 'cancel deleted the photo');
    open(); tap('[data-tab=themes]'); text('Jak w WhatsAppie'); tap('[data-act=save]'); await wait(200); check((await stored()).length === 1 && !document.querySelector('html.wak-th-on') && pic('#act') === 'none', 'full reset');

    // A replaced wallpaper waits among the previous ones and can be written to a file: the original may be gone from the gallery.
    const olds = () => [...ui().querySelectorAll('.oldwall')], oldIds = () => JSON.parse(localStorage.getItem(KEY)).old, clearOld = async () => { open(); tap('[data-tab=wall]'); await wait(150); while (ui().querySelector('.olds .del')) { tap('.olds .del'); await wait(30); } tap('[data-tab=themes]'); tap('[data-act=cancel]'); await wait(100); };
    const first = oldIds()[0]; check(oldIds().length === 1, 'removed wallpaper not remembered');
    open(); tap('[data-tab=wall]'); check(olds().length === 1 && !ui().querySelector('[data-act=wall-save]'), 'previous wallpaper not offered'); olds()[0].click(); check(pic('#main').includes('url(') && olds().length === 0, 'previous wallpaper not shown'); tap('[data-act=cancel]'); await wait(100); check(!pic('#main').includes('url(') && oldIds()[0] === first && (await stored()).length === 1, 'cancel changed the previous wallpapers');
    open(); tap('[data-tab=wall]'); olds()[0].click(); tap('[data-act=save]'); await wait(100); check(JSON.parse(localStorage.getItem(KEY)).theme.wall === first && oldIds().length === 0 && pic('#main').includes('url('), 'previous wallpaper did not come back');
    let wallFile = null; window.WAk.saveBase64File = (data, name, mime) => { wallFile = { data, name, mime }; }; open(); tap('[data-tab=wall]'); tap('[data-act=wall-save]'); await until(() => wallFile, 'wallpaper file not written');
    const shot = new Image(); shot.src = wallFile.data; await shot.decode(); check(/^WAk-tapeta-[\\d_-]+\\.jpg$/.test(wallFile.name) && wallFile.mime === 'image/jpeg' && wallFile.data.startsWith('data:image/jpeg') && shot.naturalWidth === 1200 && shot.naturalHeight === 2400, 'wallpaper file ' + wallFile.name); tap('[data-act=cancel]');
    delete window.WAk.saveBase64File; open(); tap('[data-tab=wall]'); tap('[data-act=wall-save]'); check(toasts.at(-1).includes('nie umie'), 'no message without file saving'); tap('[data-act=cancel]');
    const tiny = document.createElement('canvas'); tiny.width = 30; tiny.height = 60; tiny.getContext('2d').fillRect(0, 0, 30, 60); const tinyPng = await new Promise(ok => tiny.toBlob(ok, 'image/png'));
    for (let i = 0; i < 8; i++) { const was = JSON.parse(localStorage.getItem(KEY)).theme.wall, look = pic('#main'); open(); tap('[data-tab=wall]'); give('[data-act=wall-file]', new File([tinyPng], 'n.png', { type: 'image/png' })); await until(() => pic('#main') !== look, 'next photo ' + i); tap('[data-act=save]'); await wait(60); check(oldIds()[0] === was, 'order of previous wallpapers'); }
    check(oldIds().length === 6 && !oldIds().includes(first) && (await stored()).length === 7, 'limit of previous wallpapers ' + oldIds().length + '/' + (await stored()).length);
    open(); tap('[data-tab=wall]'); tap('[data-act=wall-off]'); tap('[data-act=save]'); await clearOld(); check(oldIds().length === 0 && (await stored()).length === 0, 'deleted wallpapers left ' + (await stored()).length);

    // Backup file: everything comes back after a reinstall, nothing unknown gets in.
    let file = null; window.WAk.saveBase64File = (data, name, mime) => { file = { data, name, mime }; };
    open(); tap('[data-act=backup]'); await until(() => file, 'no backup file'); check(/^WAk-wyglad-\\d{4}-\\d\\d-\\d\\d_\\d{4}\\.json$/.test(file.name) && ui().textContent.includes('jest aktualna'), 'backup name or status ' + file.name);
    text('Fiolet'); file = null; tap('[data-act=backup]'); await wait(60); check(!file && toasts.at(-1).includes('Najpierw'), 'backup of unsaved changes'); tap('[data-act=save]');
    open(); tap('[data-tab=wall]'); give('[data-act=wall-file]', new File([photo], 'a.jpg', { type: 'image/jpeg' })); await until(() => pic('#main').includes('url('), 'photo');
    tap('[data-tab=icons]'); tap('[data-slot=more]'); tap('[aria-label="Ikonka ⚙️"]'); tap('[data-act=save]');
    open(); tap('[data-tab=themes]'); check(ui().textContent.includes('coś się zmieniło'), 'outdated backup not reported'); tap('[data-act=backup]'); await until(() => file, 'second backup');
    const bytes = Uint8Array.from(atob(file.data.split(',')[1]), c => c.charCodeAt(0)), raw = JSON.parse(new TextDecoder().decode(bytes)); check(raw.saved.some(x => x.name === '<b>Mój</b>') && Object.keys(raw.images).length === 1 && raw.theme.i_more === 'e:⚙️', 'backup content');
    tap('[data-tab=themes]'); text('Jak w WhatsAppie'); tap('[data-act=save]'); await clearOld(); localStorage.removeItem(KEY); await wait(150); check((await stored()).length === 0, 'photo left');
    open(); give('[data-act=restore-file]', new File(['{"app":"x"}'], 'x.json')); await until(() => toasts.at(-1).includes('To nie jest plik'), 'foreign file accepted');
    const evil = structuredClone(raw), pid = Object.keys(raw.images)[0]; evil.theme.out = 'red;}'; evil.extra = 1; evil.chats = { '../x': { out: '#ffffff' }, abcdef12: { out: '#facc15', accent: '#ffffff' } }; evil.places = { wak_ghost_mode_cfg_v1: { x: 1, y: 1 }, wak_ghost_mode_pos_v1: { x: 44, y: 55, z: 1 } }; evil.images.zlyobraz1 = { w: 9, h: 9, data: 'data:text/html;base64,PGI+' };
    give('[data-act=restore-file]', new File([JSON.stringify(evil)], 'b.json')); await until(() => ui().querySelector('[data-act=restore]'), 'no restore question'); check(!pic('#main').includes('url('), 'restored without asking');
    tap('[data-act=restore]'); await until(() => toasts.at(-1) === 'Wczytano kopię wyglądu', 'restore'); tap('[data-act=cancel]');
    const back = JSON.parse(localStorage.getItem(KEY)); check(pic('#main').includes('url(') && pic('#mm').startsWith('url(') && back.theme.wall === pid && back.theme.out === null && back.saved.length === 2, 'look not restored');
    check(JSON.stringify(back.chats) === '{"abcdef12":{"out":"#facc15"}}' && !localStorage.getItem('wak_ghost_mode_cfg_v1') && localStorage.getItem('wak_ghost_mode_pos_v1') === '{"x":44,"y":55}' && (await stored()).length === 1, 'unknown data restored');
    const twin = await new Promise(ok => { const r = indexedDB.open('wak_theme_images', 1); r.onsuccess = () => { const q = r.result.transaction('img').objectStore('img').get('_state'); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }); check(JSON.stringify(twin.theme) === JSON.stringify(back.theme), 'second copy of the settings');

    // Separate colours of the green buttons: message bar, bottom and WhatsApp's own top button.
    open(); tap('[data-tab=themes]'); text('Jak w WhatsAppie'); tap('[data-act=save]');
    const greens = document.createElement('div'); greens.style.cssText = 'position:fixed;top:20px;right:10px;display:flex;gap:8px';
    greens.innerHTML = '<button id="dots3" style="width:40px;height:40px;border-radius:50%;background:none">' + svg('more') + '</button><div id="ring" style="width:44px;height:44px;border-radius:50%;background:#21c063"><button id="topnew" style="width:44px;height:44px;background:none;border:0">' + svg('chat-plus') + '</button></div>';
    document.getElementById('app').prepend(greens); document.documentElement.classList.add('wak-mode-list');
    const fabEl = document.createElement('button'); fabEl.id = 'wak-newchat-fab'; fabEl.style.background = '#21c063'; fabEl.innerHTML = '<svg><path fill="currentColor"></path></svg>'; document.body.append(fabEl);
    act.className = 'wak-send-fab'; act.innerHTML = '<svg><path fill="red"></path></svg>'; const greenBefore = [css('#ring', 'backgroundColor'), css('#act', 'backgroundColor')].join();
    const paintIt = (key, hex) => { tap('[data-color=' + key + ']'); tap('[aria-label="Kolor ' + hex + '"]'); tap('[data-color=' + key + ']'); };
    open(); tap('[data-tab=colors]'); paintIt('accent', '#38bdf8');
    check(css('#act', 'backgroundColor') === 'rgb(56, 189, 248)' && css('#ring', 'backgroundColor') === 'rgb(56, 189, 248)' && css('#wak-newchat-fab', 'backgroundColor') === 'rgb(56, 189, 248)', 'buttons must follow the main colour');
    paintIt('send', '#5b2a92'); paintIt('top', '#f97316'); paintIt('fab', '#000000');
    check(css('#act', 'backgroundColor') === 'rgb(91, 42, 146)' && css('#act path', 'fill') === 'rgb(241, 245, 247)', 'send and microphone button');
    check(css('#ring', 'backgroundColor') === 'rgb(249, 115, 22)' && css('#dots3', 'backgroundColor') === 'rgba(0, 0, 0, 0)' && css('#wak-newchat-fab', 'backgroundColor') === 'rgb(0, 0, 0)', 'top or bottom button');
    act.dataset.wakForceSend = '1'; check(getComputedStyle(act, '::after').filter.includes('invert'), 'dark arrow on a dark button'); delete act.dataset.wakForceSend;
    check(varOf('--wak-accent') === '#38bdf8' && getComputedStyle(ui().querySelector('.topnew')).backgroundColor === 'rgb(249, 115, 22)', 'main colour or sample');
    ui().querySelector('[data-screen=chat] .round').click(); check(ui().querySelector('[data-color=send][aria-expanded=true]'), 'tap on the sample button in Colours must open its colour');
    tap('[data-act=cancel]'); check([css('#ring', 'backgroundColor'), css('#act', 'backgroundColor')].join() === greenBefore, 'buttons not restored');
    // A small drawing with wide empty margins fills the icon.
    const small = document.createElement('canvas'); small.width = small.height = 500; small.getContext('2d').fillRect(200, 220, 100, 60);
    const smallFile = new File([await new Promise(ok => small.toBlob(ok))], 'i.png', { type: 'image/png' });
    open(); tap('[data-tab=icons]'); tap('[data-slot=newchat]'); give('[data-act=icon-file]', smallFile); await until(() => pic('#wak-newchat-fab').includes('blob:'), 'own icon on the bottom button');
    const seenIcon = new Image(); seenIcon.src = pic('#wak-newchat-fab').slice(5, -2); await seenIcon.decode(); const look = document.createElement('canvas').getContext('2d'); look.drawImage(seenIcon, 0, 0);
    check(look.getImageData(12, 72, 1, 1).data[3] > 200 && look.getImageData(72, 10, 1, 1).data[3] === 0, 'empty margins not cropped'); tap('[data-act=cancel]'); greens.remove(); fabEl.remove(); act.className = '';

    // Newer WhatsApp: both top buttons are plain white drawings without a circle (phone screenshot of 1.1.17).
    const tops = document.createElement('div'); tops.id = 'tops'; tops.style.cssText = 'position:fixed;top:14px;right:10px;display:flex;gap:8px;color:#fff';
    const plainBtn = (id, label, inner) => '<button id="' + id + '" aria-label="' + label + '" style="width:40px;height:40px;background:none;border:0;color:#fff"><span><svg width="24" height="24" viewBox="0 0 24 24">' + inner + '</svg></span></button>';
    tops.innerHTML = plainBtn('tm', 'Menu', '<path id="tmi" fill="currentColor" d="M10 2h4v4h-4z"/>') + plainBtn('tn', 'Nowy czat', '<path id="tni" fill="currentColor" d="M1 1h20v20H1z"/><path id="tnp" fill="#0b141a" d="M8 8h6v6H8z"/>');
    document.getElementById('app').prepend(tops);
    const floats = ['wak-ghost-btn', 'wak-ad-fab', 'wak-con-btn'].map(id => { const b = document.createElement(id === 'wak-con-btn' ? 'div' : 'button'); b.id = id; b.style.cssText = 'position:fixed;left:5px;top:300px;width:42px;height:42px;font-size:20px'; b.innerHTML = '<span>x</span><i style="font-size:10px">9</i>'; document.body.append(b); return b; });
    const hub = []; window.WAk.setHubIcon = v => hub.push(v);
    await wait(700); open(); tap('[data-tab=colors]'); paintIt('icon', '#facc15'); await until(() => document.querySelector('#tn[data-wak-th-plain]'), 'plain top buttons not found');
    check(css('#tmi', 'fill') === 'rgb(250, 204, 21)' && css('#tni', 'fill') === 'rgb(250, 204, 21)', 'icon colour on the top buttons');
    paintIt('top', '#38bdf8'); check(css('#tni', 'fill') === 'rgb(56, 189, 248)' && css('#tmi', 'fill') === 'rgb(250, 204, 21)', 'own colour of the new chat button');
    check(css('#tnp', 'fill') === 'rgb(11, 20, 26)' && css('#tn', 'backgroundColor') === 'rgba(0, 0, 0, 0)', 'the plus must stay visible');
    tap('[data-tab=icons]'); const emo = (slot, sign) => { tap('[data-slot=' + slot + ']'); tap('[aria-label="Ikonka ' + sign + '"]'); };
    emo('listmore', '⚙️'); emo('listnew', '✏️'); check(pic('#tm').startsWith('url(') && pic('#tn').startsWith('url(') && css('#tn > span', 'opacity') === '0', 'own icons on the top buttons');
    emo('ghost', '🥷'); emo('trash', '📦'); emo('console', '⚡'); check(floats.every(b => pic('#' + b.id).startsWith('url(') && getComputedStyle(b).fontSize === '0px') && css('#wak-ad-fab i', 'fontSize') === '10px', 'own icons on the floating buttons');
    emo('hub', '🚀'); await until(() => hub.at(-1)?.startsWith('data:image/png;base64,'), 'picture for the app button'); const sent = hub.length;
    tap('[data-act=save]'); await wait(200); check(hub.length === sent, 'the same picture sent again');
    open(); tap('[data-tab=themes]'); text('Jak w WhatsAppie'); tap('[data-act=save]'); await until(() => hub.at(-1) === '', 'penguin not restored');
    check(pic('#tm') === 'none' && pic('#wak-ghost-btn') === 'none' && css('#tni', 'fill') === 'rgb(255, 255, 255)', 'top or floating buttons not restored');
    // "Nowy czat" screen (phone recording of 1.1.19): arrow, number pad and the green circles.
    const pane = document.createElement('div'); pane.className = 'wak-pane-full'; pane.style.cssText = 'position:fixed;inset:0;color:#fff;background:#000';
    const act2 = (id, label, icon) => '<div role="button" tabindex="0" id="' + id + '" aria-label="' + label + '" style="width:40px;height:40px"><span data-icon="' + icon + '"><svg width="24" height="24"><path fill="currentColor" d="M1 1h20v20z"/></svg></span></div>';
    const line2 = (id, text) => '<div role="listitem"><div role="button" tabindex="0" style="display:flex;height:60px"><div id="' + id + '" style="width:48px;height:48px;border-radius:50%;background:rgb(33, 192, 99);color:#000"><span><svg width="24" height="24"><title>person</title><path fill="currentColor" d="M1 1h20v20z"/></svg></span></div><span>' + text + '</span></div></div>';
    pane.innerHTML = '<header style="display:flex;height:56px">' + act2('dk', 'Wstecz', 'back') + '<h1 style="flex:1">Nowy czat</h1>' + act2('dn', '', 'x') + '</header>' + line2('dg', 'Nowa grupa') + line2('dc', 'Nowy kontakt') + line2('da', 'Adam');
    document.getElementById('app').append(pane);
    open(); tap('[data-tab=icons]'); emo('back', '🚪'); await until(() => pic('#dk').startsWith('url('), 'the arrow should follow the exit icon');
    emo('dial', '🔢'); emo('ngroup', '👥'); check(pic('#dn').startsWith('url(') && pic('#dg').startsWith('url(') && pic('#dc') === 'none' && pic('#da') === 'none', 'own icons on the new chat screen');
    tap('[data-tab=colors]'); paintIt('circle', '#f97316'); check(css('#dg', 'backgroundColor') === 'rgb(249, 115, 22)' && css('#dc', 'backgroundColor') === 'rgb(249, 115, 22)' && css('#da', 'backgroundColor') === 'rgb(33, 192, 99)', 'only the action circles change colour');
    tap('[data-act=cancel]'); await wait(300); check(pic('#dk') === 'none' && css('#dg', 'backgroundColor') === 'rgb(33, 192, 99)', 'new chat screen not restored'); pane.remove();
    // The same buttons without any name: the place decides.
    tops.querySelectorAll('button').forEach(b => { b.removeAttribute('aria-label'); b.removeAttribute('data-wak-th-i'); b.removeAttribute('data-wak-th-plain'); }); await wait(600);
    open(); tap('[data-tab=icons]'); emo('listmore', '⚙️'); await until(() => pic('#tm').startsWith('url('), 'unnamed menu button'); check(document.querySelector('#tn').dataset.wakThI === 'listnew', 'unnamed new chat button'); tap('[data-act=cancel]');
    delete window.WAk.setHubIcon; open(); tap('[data-tab=icons]'); check(!ui().querySelector('[data-slot=hub]') && ui().textContent.includes('1.1.18'), 'app button offered in an older APK'); tap('[data-act=cancel]');
    tops.remove(); floats.forEach(b => b.remove()); document.documentElement.classList.remove('wak-mode-list');

    // One conversation with its own look.
    let active = { id: { _serialized: '48123456789@c.us' }, formattedTitle: 'Ola' }; const all = [active, { id: { _serialized: '1-2@g.us' }, formattedTitle: 'Praca' }];
    window.require = n => { if (n === 'WAWebCollections') return { Chat: { getActive: () => active, getModelsArray: () => all } }; throw Error(n); };
    await wait(1600); open(); check(!ui().querySelector('[data-scope]'), 'chat choice without an open chat'); tap('[data-tab=themes]'); text('Jak w WhatsAppie'); tap('[data-act=save]');
    document.documentElement.classList.add('wak-mode-chat'); const move = async to => { active = to; add('mx' + Math.random(), 'in'); await wait(30); };
    open(); text('Granat'); tap('[data-scope=chat]'); check(ui().querySelector('[data-scope=all]').getAttribute('aria-pressed') === 'true' && toasts.at(-1).includes('Najpierw'), 'unsaved changes lost'); tap('[data-act=save]');
    open(); tap('[data-scope=chat]'); check(ui().querySelectorAll('[role=tab]').length === 3 && ui().textContent.includes('Tylko: Ola'), 'chat scope'); tap('[data-tab=bubbles]'); tap('[data-color=out]'); tap('[aria-label="Kolor #facc15"]'); tap('[data-act=save]');
    const own2 = JSON.parse(localStorage.getItem(KEY)); check(own2.theme.out === '#17457a' && !JSON.stringify(own2).includes('48123456789') && Object.values(own2.chats).some(c => JSON.stringify(c) === '{"out":"#facc15"}'), 'only the difference, no number');
    check(css('#m2 .b', 'backgroundColor') === 'rgb(250, 204, 21)', 'own look'); await move(all[1]); check(css('#m2 .b', 'backgroundColor') === 'rgb(23, 69, 122)', 'look leaks to another chat'); await move(all[0]); check(css('#m2 .b', 'backgroundColor') === 'rgb(250, 204, 21)', 'own look not back');
    open(); tap('[data-tab=themes]'); check(ui().textContent.includes('Rozmowy z własnym wyglądem'), 'list of chats'); tap('[data-scope=chat]'); tap('[data-act=same]'); tap('[data-act=save]'); check(css('#m2 .b', 'backgroundColor') === 'rgb(23, 69, 122)' && Object.keys(JSON.parse(localStorage.getItem(KEY)).chats).length === 1, 'own look not removed');
    open(); tap('[data-tab=themes]'); text('Jak w WhatsAppie'); while (ui().querySelector('[aria-label="Usuń wygląd rozmowy"]')) tap('[aria-label="Usuń wygląd rozmowy"]'); tap('[data-act=save]'); document.documentElement.classList.remove('wak-mode-chat'); delete window.require; delete window.WAk.saveBase64File;
    document.querySelectorAll('[id^=mx]').forEach(e => e.parentElement.remove()); await clearOld(); await wait(200); check(!document.querySelector('html.wak-th-on') && (await stored()).length === 0, 'clean end');
    bar.remove(); act.remove(); document.querySelectorAll('[data-wak-th-photo]').forEach(e => e.removeAttribute('data-wak-th-photo'));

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
  await fetch('/done');
})();
</script><img src="/hold" alt="" hidden></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-theme-'));
try {
  // Saving a photo needs real time, so the page stays "loading" until its test reports the end.
  let hold = null, done = false;
  const server = createServer((req, res) => {
    if (req.url === '/hold') { if (done) res.end(); else hold = res; return; }
    if (req.url === '/done') { done = true; res.end(); hold?.end(); return; }
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(req.url === '/' ? html : '');
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const child = spawn(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run',
    '--window-size=500,860', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', `http://127.0.0.1:${server.address().port}/`], { stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.setEncoding('utf8').on('data', part => { out += part; });
  const limit = setTimeout(() => child.kill('SIGKILL'), 60000);
  await new Promise(ok => child.on('close', ok));
  clearTimeout(limit);
  server.close();
  server.closeAllConnections();
  assert.match(out, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(out) || ['no page'])[0]);
  console.log('Theme Studio: validated values, live colours, WhatsApp theme lock, own wallpaper and icons, button colours, backup and restore, own look for one chat, readable text, save, cancel and exact reset, no idle work.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
