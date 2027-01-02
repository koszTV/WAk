import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording of 1.2.1: after a swipe the keyboard opened, closed and opened again, because the quote
// slides in slowly, WAk took it for a failure after 95 ms and answered a second time through the menu.
const source = readFileSync(process.env.MSG_PLUGIN || new URL('../plugins/msg-actions.js', import.meta.url), 'utf8');
const HOOK = '  function runReplyAction(msgEl, origTarget) {';
assert.ok(source.includes(HOOK));
const code = source.replace(HOOK, '  window.__reply = (m, t) => runReplyAction(m, t);\n' + HOOK).replaceAll('</script', '<\\/script');
const page = (delay, steal) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header></header><div role="row"><div data-id="false_1@c.us_A" id="m"><div class="message-in"><div class="copyable-text" data-pre-plain-text="[x]">Cześć</div></div></div></div>
<footer style="min-height:60px"><div id="quote"></div><div contenteditable="true" role="textbox" id="box" style="height:40px">.</div></footer></div></div><button id="other">x</button>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = id => document.getElementById(id);
let calls = 0, menus = 0, gone = 0, log = [];
const chat = { id: '1@c.us' }, msg = { id: { _serialized: 'false_1@c.us_A' }, type: 'chat', t: 1, chat };
const quote = () => { $('quote').innerHTML = '<div style="height:60px">Cześć <button aria-label="Anuluj" style="width:30px;height:30px"></button></div>'; };
const mods = { WAWebReplyMsgAction: { setQuotedMsg() { calls++; setTimeout(quote, ${delay}); setTimeout(() => $('box').focus(), 60); ${steal ? "setTimeout(() => $('other').focus(), 260);" : ''} } }, WAWebMsgCollection: { MsgCollection: { get: () => msg } } };
window.require = n => n === '__debug' ? { modulesMap: Object.fromEntries(Object.keys(mods).map(k => [k, { exports: mods[k] }])) } : mods[n];
for (const n of ['contextmenu', 'mouseover', 'click']) $('m').addEventListener(n, () => menus++, true);
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(400);
  menus = 0; // the browser itself may report a mouse over the page while it starts
  // Android hides the keyboard only when the field stays without focus for a moment.
  let away = 0, was = false;
  setInterval(() => { const on = document.activeElement === $('box'); if (on) { was = true; away = 0; } else if (was && ++away === 4) gone++; }, 10);
  window.__reply($('m'), $('m')); await wait(3000);
  check(calls === 1, 'answered ' + calls + ' times'); check(menus === 0, 'the menu was opened as well: ' + menus);
  check(document.activeElement === $('box') && gone === 0, 'keyboard closed ' + gone + ' times');
  $('other').focus(); await wait(300); check(document.activeElement === $('other'), 'the field keeps the focus for ever');
  // a touch ends the guard at once
  $('quote').innerHTML = ''; window.__reply($('m'), $('m')); await wait(${delay} + 150); window.dispatchEvent(new Event('pointerdown')); $('other').focus(); await wait(400); check(document.activeElement === $('other'), 'taken back after a touch');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
// Recording 26302: the page has no reply function, so WAk went through the menu. The menu and the page moved the cursor
// several times, the keyboard jumped up and down, the menu flashed, and an older quote stayed in the field.
const swipe = (way, open) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header></header><div role="row"><div data-id="A" id="m"><div class="copyable-text" data-pre-plain-text="[x]" style="width:200px;height:40px">Nowa</div></div></div>
<footer style="min-height:60px"><div id="quote"></div><div contenteditable="true" role="textbox" id="box" style="height:40px">.</div></footer></div></div><button id="other">x</button>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = id => document.getElementById(id);
let menus = 0, seen = 0, blinks = 0; const show = t => { $('quote').innerHTML = '<div style="height:60px"><span>' + t + '</span><button aria-label="Anuluj" id="x" style="width:30px;height:30px"></button></div>'; };
let quoted; const chat = { id: 'c' }, msg = { id: { _serialized: 'A' }, type: 'chat', t: 1, chat };
if (${JSON.stringify(way)} !== 'menu') Object.defineProperty(chat, 'composeQuotedMsg', { get: () => quoted, set(v) { quoted = v; if (v && ${JSON.stringify(way)} === 'field') { setTimeout(() => $('other').focus(), 60); setTimeout(() => show('Nowa'), 300); setTimeout(() => $('box').focus(), 200); } } });
const mods = { WAWebMsgCollection: { MsgCollection: { get: () => msg } } };
window.require = n => n === '__debug' ? { modulesMap: Object.fromEntries(Object.keys(mods).map(k => [k, { exports: mods[k] }])) } : mods[n];
const menu = () => { if ($('menu')) return; menus++; const d = document.createElement('div'); d.id = 'menu'; d.style.cssText = 'position:fixed;left:100px;top:200px;background:#222'; d.innerHTML = '<ul role="menu" tabindex="-1">' + ['Odpowiedz', 'Kopiuj', 'Przekaż'].map(t => '<li role="menuitem" tabindex="0" style="width:160px;height:40px">' + t + '</li>').join('') + '</ul>'; document.body.append(d);
  d.querySelector('li').focus(); setTimeout(() => { if (d.isConnected && getComputedStyle(d).opacity > 0.1) seen++; }, 0);
  d.querySelector('li').addEventListener('click', () => { d.remove(); $('box').focus(); setTimeout(() => $('other').focus(), 60); setTimeout(() => $('box').focus(), 160); setTimeout(() => show('Nowa'), 260); }); };
$('m').addEventListener('contextmenu', e => { e.preventDefault(); menu(); }); document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('menu')) { $('menu').remove(); $('box').focus(); } });
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(400); show('Stara'); const box = $('box');
  if (${open}) box.focus(); else document.activeElement.blur();
  let last = document.activeElement === box; const look = () => { const on = document.activeElement === box; if (on !== last) { blinks++; last = on; } };
  for (const n of ['focusin', 'focusout']) document.addEventListener(n, () => setTimeout(look, 0)); setInterval(look, 10);
  window.__reply($('m'), $('m')); await wait(4500);
  check($('quote').textContent.includes('Nowa'), 'an older quote stays: ' + $('quote').textContent); check(document.activeElement === box, 'no cursor'); check(blinks === (${open} ? 0 : 1), 'the keyboard moved ' + blinks + ' times'); check(!seen, 'the menu was visible'); check(${JSON.stringify(way)} !== 'field' || !menus, 'menu not needed');
  // the cross of the quote leaves the keyboard alone
  const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true }); $('x').dispatchEvent(down); check(down.defaultPrevented, 'the cross takes the cursor');
  $('other').focus(); await wait(300); check(document.activeElement === $('other'), 'the field keeps the focus for ever');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
// Two swipes one after the other, the page answers in the other order: the message chosen last must stay quoted.
// field: does the page keep the quoted message in the chat; lag: how late it answers for A and for B.
const race = (way, lagA, lagB, last) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header></header>${['A', 'B'].map(n => `<div role="row"><div data-id="${n}" id="${n}"><div class="copyable-text" data-pre-plain-text="[x]" style="width:200px;height:40px">Tekst ${n}</div></div></div>`).join('')}
<footer style="min-height:60px"><div id="quote"></div><div contenteditable="true" role="textbox" id="box" style="height:40px">.</div></footer></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = id => document.getElementById(id);
const way = ${JSON.stringify(way)}, lag = { A: ${lagA}, B: ${lagB} }, sent = []; let busy = 0, menus = 0;
const chat = { id: 'c' }, msgs = Object.fromEntries(['A', 'B'].map(n => [n, { id: { _serialized: n }, type: 'chat', t: 1, chat, body: 'Tekst ' + n }]));
const show = n => { $('quote').innerHTML = '<div style="height:60px"><span>Tekst ' + n + '</span><button aria-label="Anuluj" style="width:30px;height:30px"></button></div>'; };
if (way === 'field') chat.composeQuotedMsg = undefined;
const mods = { WAWebReplyMsgAction: { setQuotedMsg(c, m) { const n = m.id._serialized; sent.push(n); setTimeout(() => { if (way === 'field') chat.composeQuotedMsg = m; show(n); }, lag[n]); } }, WAWebMsgCollection: { MsgCollection: { get: id => msgs[id] } } };
if (way === 'menu') delete mods.WAWebReplyMsgAction;
window.require = n => n === '__debug' ? { modulesMap: Object.fromEntries(Object.keys(mods).map(k => [k, { exports: mods[k] }])) } : mods[n];
const menu = n => { if ($('menu')) return; menus++; const d = document.createElement('div'); d.id = 'menu'; d.style.cssText = 'position:fixed;left:100px;top:200px;background:#222'; d.innerHTML = '<ul role="menu" tabindex="-1">' + ['Odpowiedz', 'Kopiuj', 'Przekaż'].map(t => '<li role="menuitem" tabindex="0" style="width:160px;height:40px">' + t + '</li>').join('') + '</ul>'; document.body.append(d);
  d.querySelector('li').addEventListener('click', () => { d.remove(); sent.push(n); setTimeout(() => show(n), lag[n]); }); };
if (way === 'menu') for (const n of ['A', 'B']) $(n).addEventListener('contextmenu', e => { e.preventDefault(); menu(n); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('menu')?.remove(); });
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(400);
  const order = ${JSON.stringify(last)}; window.__reply($(order[0]), $(order[0]));
  for (const n of order.slice(1)) { await wait(100); window.__reply($(n), $(n)); }
  await wait(5000); const want = order.at(-1);
  check($('quote').textContent.includes('Tekst ' + want), 'quoted ' + $('quote').textContent + ', asked ' + sent.join()); check(document.activeElement === $('box'), 'no cursor');
  check(sent.length <= order.length + 3, 'the page was asked too often: ' + sent.join());
  const before = sent.length; $('quote').innerHTML = ''; chat.composeQuotedMsg &&= undefined; await wait(1500); check(!$('quote').textContent && sent.length === before, 'a removed quote came back');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const pages = [[20, false], [450, false], [450, true]].map(([d, st]) => [d + '/' + st, page(d, st)]).concat(['field', 'dead', 'menu'].flatMap(w => [true, false].map(o => [w + '/' + (o ? 'keyboard' : 'no keyboard'), swipe(w, o)])),
  ['fn', 'field'].flatMap(w => [[500, 20], [20, 500], [150, 400]].map(([a, b]) => ['race ' + w + ' ' + a + '/' + b, race(w, a, b, ['A', 'B'])])), [['race back to A', race('field', 300, 20, ['A', 'B', 'A'])], ['race menu', race('menu', 60, 60, ['A', 'B'])], ['race menu late', race('menu', 350, 60, ['A', 'B'])]]);
for (const [name, text] of pages.filter(([n]) => !process.env.ONLY || n.startsWith(process.env.ONLY))) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-reply-'));
  try {
    writeFileSync(join(dir, 'page.html'), text);
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
      '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
    if (process.env.ALL) console.log(name, /data-result="pass"/.test(body) ? 'ok' : body); else assert.match(body, /data-result="pass"/, name + ' ' + body);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log('Reply: answered once, the keyboard moves at most once, the menu is never seen, a new quote replaces the old one, the message chosen last wins, a touch ends the guard.');
