import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';

// Phone screenshot of 28 December: the typing bubble (three dots) kept WhatsApp's colour, corners and desktop margin,
// and the "Ty" colour in quotes could not be changed. How WhatsApp builds them is not known, so several builds are tried. Mock page only.
const plugin = readFileSync(new URL('../plugins/theme-studio.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const tail = named => `<span ${named ? 'data-icon="tail-in"' : ''} style="position:absolute;left:-8px;top:0;width:8px;height:13px;display:block"><svg width="8" height="13" style="display:block"><path fill="#242625" d="M0 0h8v13z"/></svg></span>`;
const dots = '<span class="d"></span><span class="d"></span><span class="d"></span>';
const typing = {
  sibling: `<div id="T"><div style="padding:0 63px"><div class="bub" style="position:relative;background:#242625;border-radius:7.5px;width:40px;height:32px">${tail(true)}<svg width="24" height="8"><circle r="3" cx="4" cy="4"/></svg></div></div></div>`,
  row: `<div id="T" role="row"><div style="margin:0 63px"><div style="position:relative;width:40px">${tail(false)}<div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px">${dots}</div></div></div></div>`,
  pseudo: `<div id="T"><div style="padding-left:63px"><div class="bub ps" style="position:relative;width:44px;height:30px">${dots}</div></div></div>`,
  growing: `<div id="T"><div style="padding:0 63px"><div class="bub" style="background:#242625;width:40px;height:0;overflow:hidden">${dots}</div></div></div>`,
  // the same look, but with the gap, the text or the place that the first version did not expect
  spacer: `<div id="T"><div style="display:flex"><div style="width:64px;flex:none"></div><div style="position:relative">${tail(false)}<div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px">${dots}</div></div></div></div>`,
  hidden: `<div id="T" role="row" data-id="typing"><div class="message-in" style="margin-left:63px"><span style="position:absolute;width:1px;height:1px;overflow:hidden">pisze…</span><div style="position:relative;width:40px">${tail(true)}<div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px;overflow:hidden">${dots}</div></div></div></div>`,
  centred: `<div id="T"><div style="position:absolute;left:64px"><div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px">${dots}</div></div><div style="height:32px"></div></div>`,
  avatar: `<div id="T"><div style="padding:0 63px;display:flex"><img width="28" height="28" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA="><div class="bub" style="background:#242625;width:40px;height:32px">${dots}</div></div></div>`
};
const quotes = {
  edge: '<div role="button" class="box" style="border-left:4px solid #dba686;padding:4px 8px"><div style="color:#dba686"><span class="n">Ty</span></div><div><span class="quoted-mention">Zobacz</span></div></div>',
  bar: '<div role="button" class="box" style="display:flex;background:#2c2a2b"><span class="bar" style="width:4px;height:44px;background:#dba686"></span><div><div style="color:#dba686"><span class="n">Ty</span></div><span class="quoted-mention">Zobacz</span></div></div>',
  pseudo: '<div role="button" class="box qp" style="position:relative;padding:4px 10px;height:40px"><span class="n" style="color:#dba686">You</span><div class="quoted-mention">Zobacz</div></div>'
};
const msg = (id, side, inner) => `<div role="row"><div data-id="${id}" class="message-${side}" style="padding:2px 8px"><div style="background:#363533;border-radius:7.5px;width:230px;padding:6px" id="b_${id}">${inner}<div data-pre-plain-text="x"><span class="selectable-text">Treść</span></div></div></div></div>`;
const html = `<!doctype html><html class="wak-v62 wak-mode-chat dark"><head><meta charset="utf-8"><style>body{margin:0}*{box-sizing:border-box}.d{display:inline-block;width:5px;height:5px;margin:12px 2px;border-radius:50%;background:#8596a0}
.ps::before{content:"";position:absolute;inset:0;background:#242625}.qp::before{content:"";position:absolute;left:0;top:0;width:4px;height:100%;background:#dba686}#main{width:384px;height:760px}#mid{height:320px;overflow-y:auto}</style></head><body>
<div id="app"><div id="main"><header>x</header><div id="mid"><div role="application" id="list">${msg('m1', 'in', '')}
${Object.entries(quotes).map(([k, v]) => msg('q_' + k, 'in', v)).join('')}
${msg('other', 'in', quotes.edge.replace('Ty', 'Ola').replaceAll('#dba686', '#53bdeb'))}
<div role="row"><div data-id="word" class="message-in" style="padding:2px 8px"><div style="background:#363533;width:230px;padding:6px;border-left:4px solid red" id="b_word"><div data-pre-plain-text="x"><span class="selectable-text"><span class="n">Ty</span></span></div></div></div></div>
${msg('last', 'out', '')}</div>
<div id="slot"></div><div id="down"><button style="margin-left:330px;width:42px;height:42px;background:#333"><svg width="20" height="20"></svg></button></div>
<div id="spin"><div style="width:40px;height:40px;margin:0 auto;background:#333"><svg width="20" height="20"></svg></div></div></div>
<footer><div contenteditable="true">pole</div></footer></div></div>
<script>const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), css = (el, p, ps) => getComputedStyle(el, ps)[p];
window.WAk = { toast() {}, hubTools: () => true, captureNotes: () => JSON.stringify(['29.12 10:00:00 · mikrofon · odmówił: Android · brak-zgody']) }; const MODELS = [['Ola', '481@c.us', 5], ['Tata', '482@c.us', 9], ['Klasa', '483@g.us', 3], ['Kanał', '484@newsletter', 10]].map(([n, i, t]) => ({ id: { _serialized: i, server: i.split('@')[1] }, formattedTitle: n, t })); let active = MODELS[0]; window.require = n => n === 'WAWebCollections' ? { Chat: { getActive: () => active, getModelsArray: () => MODELS } } : null;
const T = ${JSON.stringify(typing)}, KEY = 'wak_theme_studio_v1', BASE = { in: '#363533', out: '#000000', radius: 24 };
localStorage.setItem(KEY, JSON.stringify({ v: 1, theme: START, saved: [], chats: {} }));</script>
<script>try { ${plugin} } catch (e) { window.failed = e.message; }</script>
<script>(async () => { try {
  check(!window.failed, window.failed); await wait(300);
  const put = async h => { $('#slot').innerHTML = h; await wait(60); return $('#slot .bub'); }, until = async f => { for (let i = 0; i < 60 && !f(); i++) await wait(50); };
  for (const [name, h] of Object.entries(T)) {
    const bub = await put(h);
    if (name === 'growing') { check(!bub.dataset.wakThB, 'marked before it has a size'); bub.style.height = '32px'; await wait(500); }
    await until(() => 'wakThB' in bub.dataset); const left = Math.round(bub.getBoundingClientRect().left);
    check(left === (name === 'avatar' ? 36 : 8), name + ': typing bubble is not at the edge: ' + left);
    if (!THEMED) continue;
    check((name === 'pseudo' ? css(bub, 'backgroundColor', '::before') : css(bub, 'backgroundColor')) === 'rgb(54, 53, 51)', name + ': colour ' + css(bub, 'backgroundColor'));
    check(css(bub, 'borderBottomLeftRadius') === '24px', name + ': corners'); const p = $('#slot path'); if (p) check(css(p, 'fill') === 'rgb(54, 53, 51)' && css(bub, 'borderTopLeftRadius') === '0px', name + ': tail');
    // The same bubble goes and comes back.
    await put(''); const next = await put(T.sibling); await until(() => next.dataset.wakThB); check(css(next, 'backgroundColor') === 'rgb(54, 53, 51)', name + ': second time');
  }
  await put(''); await wait(1100);
  check(!document.querySelector('#down [data-wak-th-b], #spin [data-wak-th-b], #down[data-wak-th-typing-row], #spin[data-wak-th-typing-row]'), 'scroll button or spinner taken for a bubble');
  await put('<div style="padding:0 63px"><div class="bub" style="background:#242625;width:90px;height:30px">Dzisiaj</div></div>'); await wait(1100); check(!$('#slot .bub').dataset.wakThTyping, 'a label with text taken for typing');
  const colour = 'rgb(219, 166, 134)', mine = QUOTE || colour; if (QUOTE) await until(() => $('#b_q_edge [data-wak-th-q]'));
  check(css($('#b_q_edge .n'), 'color') === mine && css($('#b_q_edge .box'), 'borderLeftColor') === mine, 'quote with an edge ' + css($('#b_q_edge .n'), 'color'));
  check(css($('#b_q_bar .n'), 'color') === mine && css($('#b_q_bar .bar'), 'backgroundColor') === mine, 'quote with a bar');
  check(css($('#b_q_pseudo .n'), 'color') === mine && css($('#b_q_pseudo .box'), 'backgroundColor', '::before') === mine, 'quote with a pseudo bar');
  check(css($('#b_other .box'), 'borderLeftColor') === 'rgb(83, 189, 235)' && css($('#b_word'), 'borderLeftColor') === 'rgb(255, 0, 0)' && css($('#b_word .n'), 'color') !== mine, 'foreign quote or a plain message changed');
  if (QUOTE) { // editor: own row in Bubbles, light brown among the colours, cancel restores
    window.__wakHubTools['theme-studio.js'](); const ui = document.getElementById('wak-theme-studio-host').shadowRoot, tap = q => { check(ui.querySelector(q), 'no control ' + q); ui.querySelector(q).click(); };
    tap('[data-tab=bubbles]'); check(css(ui.querySelector('.reply'), 'display') === 'block' && css(ui.querySelector('.cite'), 'borderLeftColor') === mine, 'quote missing in the preview');
    tap('[data-color=quote]'); tap('[aria-label="Kolor #dba686"]'); check(css($('#b_q_edge .n'), 'color') === colour && css(ui.querySelector('.cite b'), 'color') === colour, 'light brown');
    // one report of everything, on every tab, without names or messages
    let copied = ''; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { copied = t; } } }); localStorage.setItem('wak_xp_notes', JSON.stringify({ sticker: 'dziś · ułożony · sticker' }));
    for (const b of [...ui.querySelectorAll('[data-tab][role=tab]')].map(x => x.dataset.tab)) { tap('[data-tab=' + b + '][role=tab]'); check(ui.querySelectorAll('[data-act=report]').length === 1, 'report on the tab ' + b); }
    tap('[data-act=report]'); await wait(50); for (const word of ['TELEFON', 'DODATKI', 'theme-studio.js', 'PANEL EMOTEK', '[sticker] dziś · ułożony', 'POŁĄCZENIA', 'MIKROFON I KAMERA', 'odmowy w aplikacji: 1', 'odmówił: Android · brak-zgody', 'odmowy na stronie: brak', 'ZACIĘCIA', 'PISANIE', 'BŁĘDY SKRYPTÓW', 'WYGLĄD', 'message-in:']) check(copied.includes(word), 'report without ' + word + ': ' + copied.slice(0, 500));
    check(!/Treść|Ola|Romek|nie udało się/.test(copied), 'private words or a failed part in the report: ' + copied.slice(0, 900)); localStorage.removeItem('wak_xp_notes');
    tap('[data-act=cancel]'); check(css($('#b_q_edge .n'), 'color') === mine, 'cancel');
  }
  if (FRAMES_ON) { // frames: drawn around the bubble, room between messages, the chat stays at its end, fire moves, cancel removes all
    const mid = $('#mid'), bub = $('#b_m1'), row = bub.closest('.message-in'), ui = () => document.getElementById('wak-theme-studio-host').shadowRoot, tap = q => { check(ui().querySelector(q), 'no control ' + q); ui().querySelector(q).click(); }, end = () => mid.scrollHeight - mid.scrollTop - mid.clientHeight;
    await put(''); const plain = bub.getBoundingClientRect(), pad = css(row, 'paddingTop'); check(css(bub, 'borderImageSource') === 'none', 'frame without choosing one');
    mid.scrollTop = 1e6; window.__wakHubTools['theme-studio.js'](); tap('[data-tab=bubbles]');
    for (const id of ['cloud', 'fire', 'neon', 'ice', 'slime', 'hearts']) { tap('[data-frame=in-' + id + ']'); await wait(20); const now = bub.getBoundingClientRect();
      check(css(bub, 'borderImageSource').startsWith('url(') && css(ui().querySelector('.reply'), 'borderImageSource').startsWith('url('), id + ' not drawn'); check(now.width === plain.width && now.height === plain.height && now.left === plain.left, id + ' resized the bubble');
      check(parseFloat(css(row, 'paddingTop')) >= 5 && end() < 2, id + ': no room or not at the end ' + end()); check(css($('#b_last'), 'borderImageSource') === 'none', id + ' on the other side'); const pic = new Image(); pic.src = css(bub, 'borderImageSource').slice(5, -2); await pic.decode(); }
    mid.scrollTop = 0; tap('[data-frame=in-fire]'); await until(() => bub.hasAttribute('data-wak-th-flame')); const seen = new Set(); for (let i = 0; i < 20; i++) { seen.add(css(bub, 'borderImageSource')); await wait(60); } check(seen.size >= 5 && [...seen].some(x => x.startsWith('url("blob:')), 'fire has ' + seen.size + ' pictures');
    tap('[data-act=save]'); await wait(50); check(JSON.parse(localStorage.getItem(KEY)).theme.inFrame === 'fire', 'not saved'); mid.scrollTop = 1e6; const list = $('#list');
    for (let i = 0; i < 3; i++) { const add = list.firstElementChild.cloneNode(true); add.querySelectorAll('*').forEach(e => [...e.attributes].filter(a => a.name.startsWith('data-wak')).forEach(a => e.removeAttribute(a.name))); add.querySelector('[data-id]').dataset.id = 'n' + i; list.append(add); mid.scrollTop = 1e6; await until(() => add.querySelector('[data-wak-th-b]')); await wait(50); check(end() < 2 && css(add.querySelector('[data-wak-th-b]'), 'borderImageSource').startsWith('url('), 'new message ' + i + ' away from the end ' + end()); }
    const dots = await put(T.sibling); await until(() => dots.dataset.wakThB); await wait(300); check(css(dots, 'borderImageSource') === 'none' && !dots.style.getPropertyValue('--wak-fr') && css($('#slot svg'), 'visibility') === 'hidden' && css(dots, 'borderTopLeftRadius') === '16px' && css(dots, 'borderBottomRightRadius') === '16px' && css(dots, 'backgroundColor') === 'rgb(54, 53, 51)', 'typing bubble is not a plain round one: ' + css(dots, 'borderRadius')); await put('');
    const inRow = await put('<div id="T" role="row" style="height:32px;overflow:hidden"><div data-id="typing" class="message-in" style="margin-left:63px"><div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px">' + '<span class="d"></span>'.repeat(3) + '</div></div></div>'); await until(() => 'wakThTyping' in inRow.dataset); await wait(200); check(css(inRow, 'borderImageSource') === 'none' && css(inRow, 'borderTopLeftRadius') === '16px' && inRow.getBoundingClientRect().top <= $('#T').getBoundingClientRect().top + 1, 'typing bubble inside a message row'); await put('');
    mid.scrollTop = 20; window.__wakHubTools['theme-studio.js'](); tap('[data-tab=bubbles]'); tap('[data-frame=in-none]'); await wait(50); check(css(bub, 'borderImageSource') === 'none' && css(row, 'paddingTop') === pad && !document.querySelector('#main [data-wak-th-flame]'), 'frame did not go away'); check(end() > 50, 'scrolled chat jumped to the end'); tap('[data-act=cancel]'); await wait(50); check(css(bub, 'borderImageSource').startsWith('url('), 'cancel lost the frame');
    // long chat: only bubbles near the screen carry a drawing, and it is ready before they come into view
    const many = document.createElement('div'); for (let i = 0; i < 60; i++) { const add = list.firstElementChild.cloneNode(true); add.querySelectorAll('*').forEach(e => { e.removeAttribute('id'); e.removeAttribute('style'); [...e.attributes].filter(a => a.name.startsWith('data-wak')).forEach(a => e.removeAttribute(a.name)); }); add.querySelector('[data-id]').dataset.id = 'far' + i; add.querySelector('[data-id] > div').style.cssText = 'background:#363533;width:' + (120 + i) + 'px;padding:6px'; many.append(add); } list.append(many); mid.scrollTop = 0;
    const far = [...many.querySelectorAll('.message-in > div')], has = el => css(el, 'borderImageSource').startsWith('url('); await until(() => far.at(-1).dataset.wakThB && !has(far.at(-1))); await wait(300); check(!has(far.at(-1)), 'far bubble drawn');
    mid.scrollTop = 1e6; await until(() => has(far.at(-1))); check(has(far.at(-1)) && !has(far[0]), 'near and far after scrolling'); const early = far.find(el => el.getBoundingClientRect().top < mid.getBoundingClientRect().top - 150 && el.getBoundingClientRect().top > mid.getBoundingClientRect().top - 400); check(early && has(early), 'bubble above the screen is not ready');
    const last = far.at(-1), one = css(last, 'borderImageSource'); last.style.width = '200px'; await until(() => has(last) && css(last, 'borderImageSource') !== one); check(css(last, 'borderImageSource') !== one, 'not redrawn after a change of size'); many.remove(); mid.scrollTop = 0; await wait(100);
    // people: each may have own frame, chosen from the list of chats; it beats the common one and stays with that person
    const saved = () => JSON.parse(localStorage.getItem(KEY)), src = () => css(bub, 'borderImageSource'), go = async i => { active = MODELS[i]; await put(''); await put('<i></i>'); await wait(120); }, common = src();
    window.__wakHubTools['theme-studio.js'](); tap('[data-tab=bubbles]'); check(!ui().querySelector('.hit') && css(ui().querySelector('.early'), 'display') === 'none', 'preview'); tap('[data-act=add-person]');
    const names = () => [...ui().querySelectorAll('[data-pick]')].map(e => e.textContent); check(names().join() === 'Tata,Ola,Klasa', 'people ' + names()); const find = ui().querySelector('.people input'); find.value = 'tat'; find.dispatchEvent(new Event('input')); check(names().join() === 'Tata', 'search');
    tap('[data-pick]'); tap('.people [data-frame=in-hearts]'); check(css(ui().querySelector('.reply'), 'borderImageSource').includes('ff3d80') && !ui().querySelector('.hit'), 'frame of a person not in the preview'); check(Object.values(saved().chats).map(c => c.inFrame).join() === 'hearts' && !JSON.stringify(saved()).includes('Tata') && !JSON.stringify(saved()).includes('48'), 'what is stored for a person'); tap('[data-act=cancel]');
    await go(1); await until(() => src().includes('ff3d80')); check(src().includes('ff3d80'), 'frame of a person not in the chat'); await wait(250); check(!document.querySelector('#main [data-wak-th-flame]'), 'fire timer runs without fire'); await go(0); await until(() => src() !== 'none' && !src().includes('ff3d80')); check(!src().includes('ff3d80'), 'frame of a person in another chat');
    window.__wakHubTools['theme-studio.js'](); tap('[data-tab=bubbles]'); tap('.people [data-person]'); tap('.people [data-frame=in-same]'); check(Object.keys(saved().chats).length === 0, 'person not removed'); tap('[data-frame=in-mix]'); tap('[data-act=save]'); check(saved().theme.inFrame === 'mix', 'mix not saved');
    const looks = []; for (const i of [0, 1, 2, 0]) { await go(i); await wait(300); looks.push(src()); } check(looks.every(l => l.startsWith('url(')) && (looks[0] === looks[3] || looks[0].startsWith('url("blob:') || looks[3].startsWith('url("blob:')), 'mix'); await wait(50);
  }
  if (THEMED) { // recording of 28 December: messages without message-in/out; a file, a film and a wide voice note, known only by the time and the ticks
    const plain = async (id, style, inner, ticks) => { const d = document.createElement('div'); d.setAttribute('role', 'row'); d.innerHTML = '<div data-id="3EB0' + id + '" style="padding:2px 8px;display:flex;' + (style[0] ? 'justify-content:flex-end' : '') + '"><div class="body" style="position:relative;background:#0b3a68;border-radius:7.5px;width:' + style[1] + 'px;height:' + style[2] + 'px">' + inner + '<span>16:48</span>' + (ticks || '') + '</div></div>'; $('#list').append(d); $('#mid').scrollTop = 1e6; await wait(120); return d.querySelector('.body'); };
    const seen = '<span aria-label=" Przeczytane " style="display:inline-block;width:16px;height:11px"></span>', side = el => el.dataset.wakThB;
    const file = await plain('f', [1, 260, 70], '<div>MEK-sciaga.md</div>', seen), movie = await plain('v', [1, 240, 300], '<div style="background-image:none;height:200px"></div>', seen), theirs = await plain('t', [0, 260, 70], '<div>KP-beta5-R9.apk</div>');
    await until(() => side(file) && side(movie) && side(theirs)); check(side(file) === 'out' && side(movie) === 'out' && side(theirs) === 'in', 'without names: ' + [side(file), side(movie), side(theirs)]); check(css(file, 'backgroundColor') === 'rgb(0, 0, 0)' && css(theirs, 'backgroundColor') === 'rgb(54, 53, 51)', 'file keeps the colour of WhatsApp');
    const voice = await plain('g', [0, 352, 64], '<div style="height:30px"></div>', seen); await until(() => side(voice)); check(side(voice) === 'out', 'own wide voice note taken for the other person'); const late = await plain('h', [0, 352, 64], '<div style="height:30px"></div>'); await until(() => side(late)); check(side(late) === 'in', 'no ticks yet');
    late.insertAdjacentHTML('beforeend', seen); await until(() => side(late) === 'out'); check(side(late) === 'out' && late.parentElement.dataset.wakThRow === 'out', 'side not corrected when the ticks come');
    const note = document.createElement('div'); note.innerHTML = '<div data-id="sys" style="padding:2px 60px"><div style="background:#222;width:240px;height:40px">Wiadomości są szyfrowane</div></div>'; $('#list').append(note); await wait(1400); check(!note.querySelector('[data-wak-th-b]'), 'system note taken for a message');
    if (FRAMES_ON) { // the editor opened straight on the bubbles shows every frame at once
      const shot = () => document.getElementById('wak-theme-studio-host').shadowRoot; window.__wakHubTools['theme-studio.js'](); shot().querySelector('[data-tab=bubbles]').click(); shot().querySelector('[data-frame=out-cloud]').click(); shot().querySelector('[data-frame=in-neon]').click(); shot().querySelector('[data-act=save]').click(); await wait(300);
      window.__wakHubTools['theme-studio.js'](); await wait(30); check(shot().querySelector('.body').dataset.tab === 'bubbles' && [...shot().querySelectorAll('.msg.in, .msg.out')].filter(el => el.offsetWidth).every(el => css(el, 'borderImageSource').startsWith('url(')), 'preview without frames when opened'); check([...shot().querySelectorAll('.frames i')].filter(i => !/none|mix|same/.test(i.className)).every(i => css(i, 'borderImageSource').startsWith('url(')), 'thumbnails without frames when opened'); shot().querySelector('[data-act=cancel]').click(); await wait(100);
      const pic = el => css(el, 'borderImageSource'); await until(() => pic(file).startsWith('url(') && pic(voice).startsWith('url(') && pic(theirs).startsWith('url(')); check(pic(file).startsWith('url(') && pic(movie).startsWith('url(') && pic(voice).startsWith('url(') && pic(theirs).startsWith('url('), 'file, film or voice note without a frame'); }
    [file, movie, theirs, voice, late].forEach(el => el.closest('[role=row]').remove()); note.remove();
  }
  if (THEMED) { // second recording of 28 December: while scrolling up, WhatsApp builds the messages again outside the screen and without a size; none may stay blue
    const mid = $('#mid'), old = document.createElement('div'), inner = i => '<div class="body" style="background:#0b3a68;border-radius:7.5px;padding:' + (i % 5 ? 6 : 3) + 'px;width:' + (i % 5 ? 90 + i % 7 * 20 : 240) + 'px">' + (i % 5 ? 'wiadomosc ' + i : '<div style="height:150px"></div>') + '<span>12:' + (10 + i % 40) + '</span><span aria-label=" Przeczytane " style="display:inline-block;width:16px;height:11px"></span></div>';
    old.innerHTML = Array.from({ length: 60 }, (_, i) => '<div role="row"><div data-id="3EC' + i + '" style="padding:2px 8px;display:flex;justify-content:flex-end;min-height:34px"></div></div>').join(''); mid.style.overflowAnchor = 'none'; $('#list').prepend(old); mid.scrollTop = 1e6;
    const cells = [...old.querySelectorAll('[data-id]')];
    for (let n = 0; n < 7; n++) { cells.forEach((c, i) => { c.innerHTML = inner(i); c.firstChild.style.display = 'none'; }); await wait(40); } // built again and again, still without a size
    await wait(200); const at = el => el.getBoundingClientRect(), view = at(mid); let blue = 0, jump = 0, steps = 0;
    for (let y = mid.scrollTop; y > 0; y -= 60) { mid.scrollTop = y; cells.forEach(c => { if (c.firstChild.style.display && at(c).bottom > view.top - 200) c.firstChild.style.display = ''; });
      await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); steps++; y = mid.scrollTop; for (const c of cells) { const b = at(c.firstChild); if (b.height && b.bottom > view.top && b.top < view.bottom && !c.firstChild.dataset.wakThB) blue++; } }
    check(steps > 25 && blue === 0, 'blue while scrolling: ' + blue + ' in ' + steps + ' steps'); check(cells.every(c => c.firstChild.dataset.wakThB === 'out'), 'left without a look: ' + cells.filter(c => !c.firstChild.dataset.wakThB).length);
    mid.scrollTop = 400; await wait(200); cells.slice(20).forEach((c, i) => { c.innerHTML = inner(i + 20); }); await wait(1500); check(cells.every(c => c.firstChild.dataset.wakThB === 'out'), 'only the inside replaced'); if (FRAMES_ON) check(cells.some(c => css(c.firstChild, 'borderImageSource').startsWith('url(')), 'no frames after scrolling');
    // messages marked above the screen do not move what is being read
    mid.scrollTop = 900; await wait(200); const read = cells.find(c => at(c).top > view.top + 60); cells.slice(0, 6).forEach((c, i) => { c.removeAttribute('data-wak-th-row'); c.innerHTML = inner(i); }); const was = at(read).top; await wait(300); check(Math.abs(at(read).top - was) <= 2, 'the text jumps: ' + (at(read).top - was));
    old.remove(); mid.style.overflowAnchor = ''; mid.scrollTop = 1e6; await wait(100);
  }
  if (THEMED) { // reply bar, sticker time, a film that gets its bubble late, WhatsApp's own send button
    const foot = $('footer'), svg = '<svg width="24" height="24"><path fill="#fff" d="M4 4h16v16H4z"/></svg>', btn = (id, label, icon) => '<button id="' + id + '" aria-label="' + label + '" style="width:40px;height:40px"><span data-icon="' + icon + '">' + svg + '</span></button>';
    foot.innerHTML = '<div style="height:60px;display:flex;justify-content:flex-end">' + btn('cross', '', 'unknown') + '</div><div style="display:flex;height:48px"><div contenteditable="true" style="flex:1;height:40px">k</div>' + btn('late', '', 'whatever') + btn('go', 'Wyślij', 'send') + '</div>'; foot.append(foot.firstElementChild); foot.style.cssText = 'display:flex;flex-direction:column-reverse';
    await until(() => $('#go').dataset.wakThI); check(!$('#cross').dataset.wakThI && $('#late').dataset.wakThI === 'clock' && $('#go').dataset.wakThI === 'send', 'reply bar: ' + [$('#cross'), $('#late'), $('#go')].map(b => b.dataset.wakThI));
    const add = (id, inner) => { const d = document.createElement('div'); d.setAttribute('role', 'row'); d.innerHTML = '<div data-id="' + id + '" class="message-out" style="padding:2px 8px">' + inner + '</div>'; $('#list').append(d); $('#mid').scrollTop = 1e6; return d; };
    const sticker = add('stick', '<div style="width:160px;height:190px;position:relative"><img width="160" height="160"><div style="position:absolute;right:0;bottom:0;width:74px;height:20px;background:#0b3a68"><span>18:26</span></div></div>'); await until(() => sticker.querySelector('[data-wak-th-pill]')); check(css(sticker.querySelector('[data-wak-th-pill]') || sticker, 'backgroundColor') === 'rgb(0, 0, 0)', 'time under a sticker');
    const film = add('film', '<div class="body" style="width:240px;height:300px"><video data-wak-frame="1" style="width:240px;height:300px"></video></div>'); for (let i = 0; i < 6; i++) { film.append(document.createElement('i')); await wait(40); } film.querySelectorAll('[data-wak-th-b]').forEach(e => { e.removeAttribute('data-wak-th-b'); e.removeAttribute('data-wak-th-k'); });
    film.querySelector('.body').style.cssText += ';padding:3px;box-sizing:border-box;background:#0b3a68'; await until(() => css(film.querySelector('.body'), 'backgroundColor') === 'rgb(0, 0, 0)'); check(css(film.querySelector('.body'), 'backgroundColor') === 'rgb(0, 0, 0)', 'sent film without a bubble'); sticker.remove(); film.remove();
  }
  document.body.dataset.result = 'pass';
} catch (e) { document.body.dataset.result = 'fail'; document.body.dataset.reason = e.message; } fetch('/done'); })();</script><img src="/hold" style="position:absolute" alt=""></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-details-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  for (const [name, start, themed, quote, frames = 'false'] of [['frames', 'BASE', 'true', '""', 'true'], ['theme', '{ ...BASE, quote: "#38bdf8" }', 'true', '"rgb(56, 189, 248)"'], ['theme without the quote colour', 'BASE', 'true', '""'], ['no theme', '{}', 'false', '""']]) {
    // Real time, because frames get lost in virtual time: the page stays "loading" until its test reports the end.
    const page = html.replaceAll('START', () => start).replaceAll('THEMED', () => themed).replaceAll('QUOTE', () => quote).replaceAll('FRAMES_ON', () => frames);
    let hold = null, done = false, out = '';
    const server = createServer((req, res) => {
      if (req.url === '/hold') { if (done) res.end(); else hold = res; return; }
      if (req.url === '/done') { done = true; res.end(); hold?.end(); return; }
      res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(req.url === '/' ? page : '');
    });
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    const child = spawn(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--user-data-dir=' + join(dir, name.replaceAll(' ', '')), '--dump-dom', `http://127.0.0.1:${server.address().port}/`], { stdio: ['ignore', 'pipe', 'ignore'] });
    child.stdout.setEncoding('utf8').on('data', part => { out += part; });
    const limit = setTimeout(() => child.kill('SIGKILL'), 60000);
    await new Promise(ok => child.on('close', ok));
    clearTimeout(limit); server.close(); server.closeAllConnections();
    assert.match(out, /<body[^>]*data-result="pass"/, name + ': ' + (/<body[^>]*>/.exec(out) || ['no page'])[0]);
  }
  console.log('Chat details: typing bubble in eight builds has the theme, tail and margin of other bubbles; "Ty" in quotes has its own colour, foreign quotes, buttons and plain text untouched; six frames, moving fire, the chat stays at its end; own frames of people.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
