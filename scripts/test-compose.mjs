import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Phone recording 26290: the keyboard could not delete emoji (they are pictures and the editor puts a removed one back),
// closed while deleting, and did not open while the field was being tapped quickly. The editor here is a mock, not WhatsApp.
const plugin = name => readFileSync(process.env['OLD_' + name] || new URL(`../plugins/${name}.js`, import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html class="wak-v62 wak-mode-chat"><head><meta charset="utf-8"></head><body><div id="app"><div id="main"><footer><div contenteditable="true" role="textbox" id="box" style="width:200px;height:30px"></div><button id="other">x</button></footer></div></div>
<script>
const box = document.getElementById('box'), wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
// The editor: its own state, a drawing of it, and pictures that come back when anybody else removes them.
let state = [], deep = false, keys = 0, writing = false;
const E = s => ({ e: s }), text = () => state.map(x => x.e || x).join('');
function draw() {
  writing = true; box.replaceChildren(); const p = document.createElement('p');
  for (const x of state) { const s = document.createElement('span'); if (x.e && deep) s.innerHTML = '<img class="emoji" alt="' + x.e + '" width="20" height="20">'; else if (x.e) { s.className = 'emojik'; s.innerHTML = '<span>' + x.e + '</span>'; } else s.textContent = x; p.append(s); }
  if (!state.length) p.innerHTML = '<br>'; box.append(p); caret(); seen.takeRecords(); writing = false;
}
function caret() { const s = getSelection(), p = box.firstChild, last = p?.lastChild; if (!last) return; if (last.firstChild?.nodeType === 3) s.collapse(last.firstChild, last.firstChild.length); else s.collapse(p, last.tagName === 'BR' ? 0 : p.childNodes.length); }
const seen = new MutationObserver(list => { for (const r of list) for (const n of r.removedNodes) if (n.nodeType === 1) { r.target.insertBefore(n, r.nextSibling); seen.takeRecords(); } });
seen.observe(box, { childList: true, subtree: true });
const cut = () => { const last = state.at(-1); if (!last) return; if (last.e || last.length === 1) state.pop(); else state[state.length - 1] = last.slice(0, -1); draw(); };
let only = 'key'; box.addEventListener('keydown', e => { if (e.key === 'Backspace' && (only === 'key' || only === 'range' && !getSelection().isCollapsed)) { keys++; e.preventDefault(); cut(); } });
box.addEventListener('beforeinput', e => { if (e.inputType === 'deleteContentBackward' && only === 'wish') { e.preventDefault(); cut(); } if (e.inputType === 'insertCompositionText') { const last = state.at(-1); if (typeof last === 'string') state[state.length - 1] += e.data; else state.push(e.data); draw(); } });
const key = (type, o) => { const e = new KeyboardEvent(type, { bubbles: true, cancelable: true, composed: true, key: 'Unidentified', ...o }); Object.defineProperty(e, 'keyCode', { get: () => o?.code || 229 }); box.dispatchEvent(e); };
/** What a keyboard does that sees no text before the cursor: a key without a name, then the picture is cut out of the page. */
const press = lose => { key('keydown'); const pic = Array.from(box.querySelectorAll('p > span')).at(-1); if (pic && pic.matches('.emojik, :has(img)')) { pic.remove(); if (lose) { box.blur(); getSelection().removeAllRanges(); } } key('keyup'); };
const letter = c => { key('keydown'); box.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertCompositionText', data: c, bubbles: true, cancelable: true })); key('keyup'); };
const set = list => { state = list; draw(); box.focus(); caret(); };
const touch = type => box.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true, composed: true }), { touches: type === 'touchstart' ? [{ clientX: 20, clientY: 10 }] : [], changedTouches: [{ clientX: 20, clientY: 10 }] }));
</script><script>try{${plugin('enter-newline-fix')}}catch(e){window.failed=e.message}</script><script>try{${plugin('video-send-fix')}}catch(e){window.failed=e.message}</script>
<script>(async () => { try {
  check(!window.failed, window.failed); await wait(50);
  for (deep of [false, true]) {
    set([E('😌'), E('😜')]); press(); await wait(150); check(text() === '😌' && box.contains(document.activeElement), 'one press: ' + text()); press(true); await wait(150); check(text() === '' && box.contains(document.activeElement), 'the last one, cursor lost: ' + text());
    set(['ab', E('😌'), E('😜'), E('😀')]); press(); await wait(50); press(); await wait(50); press(); await wait(500); check(text() === 'ab', 'held key: ' + text() + ' ' + window.__wakTypingLog());
    set([E('😌')]); keys = 0; letter('m'); letter('h'); await wait(200); check(text() === '😌mh' && keys === 0, 'a letter taken for deleting: ' + text());
    set([E('😌'), 'mh']); keys = 0; key('keydown'); key('keyup'); await wait(200); check(text() === '😌mh' && keys === 0, 'text deleted twice: ' + text());
    set([E('😌'), E('😜')]); keys = 0; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true })); await wait(200); check(text() === '😌' && keys === 1, 'a real Backspace doubled: ' + text());
    set([E('😌')]); key('keydown'); key('keyup'); touch('touchstart'); await wait(200); check(text() === '😌', 'deleted after a touch');
    set([E('😌'), E('😜')]); check(window.__wakBackspace(box), 'delete in the panel refused'); await wait(150); check(text() === '😌', 'delete in the panel: ' + text()); set([]); press(); await wait(150); check(text() === '', 'empty field');
  }
  // editors that listen to one thing only: the way that works is found and used first the next time
  for (const [kind, way] of [['wish', 'prosba'], ['range', 'zaznaczenie'], ['state', 'stan']]) {
    only = kind; if (kind === 'state') box.__lexicalEditor = { getEditorState: () => ({ toJSON: () => ({ root: { children: [{ children: state.map(x => ({ text: x.e || x })) }] } }) }), parseEditorState: j => j, setEditorState(j) { state = j.root.children[0].children.map(k => !/[a-z]/.test(k.text) ? E(k.text) : k.text); draw(); }, focus() {} };
    set([E('😌'), E('😜'), E('😀')]); press(); await wait(900); check(text() === '😌😜', kind + ': ' + text() + ' ' + window.__wakTypingLog()); check(localStorage.getItem('wak_del_way') === way, kind + ' remembered as ' + localStorage.getItem('wak_del_way')); press(); await wait(250); check(text() === '😌', kind + ' the second time: ' + text()); }
  only = 'key'; delete box.__lexicalEditor; check(!/😌|😜|mh/.test(localStorage.getItem('wak_typing_log') + window.__wakFieldShape()), 'private words in the log');
  // quick taps on the field: the cursor is set again once and then left alone, so the keyboard has time to come
  touch('touchend'); box.focus(); let lost = 0; box.addEventListener('blur', () => lost++); await wait(1600);
  for (let i = 0; i < 8; i++) { touch('touchstart'); await wait(60); touch('touchend'); await wait(140); } check(lost === 1 && document.activeElement === box && box.getAttribute('inputmode') !== 'none', 'quick taps: cursor taken ' + lost + ' times');
  // after a file is sent the field was dead: whoever takes the cursor away, a tap wins, and the report says who it was
  const main = document.getElementById('main'), foot = document.querySelector('footer'), at = () => { const r = box.getBoundingClientRect(); return { clientX: r.left + 40, clientY: r.top + 12 }; };
  const finger = async (target = box) => { for (const type of ['touchstart', 'touchend']) { target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true, composed: true }), { touches: type === 'touchstart' ? [at()] : [], changedTouches: [at()] })); await wait(40); } };
  const away = async () => { document.body.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [{ clientX: 5, clientY: 700 }] })); HTMLElement.prototype.blur.call(box); box.removeAttribute('inputmode'); document.getElementById('other').focus(); await wait(30); };
  const alive = async why => { await wait(1300); check(document.activeElement === box && box.getAttribute('inputmode') !== 'none' && !box.closest('[inert]'), why + ', the cursor is in ' + document.activeElement.tagName + ' ' + box.getAttribute('inputmode')); };
  const last = () => JSON.parse(localStorage.getItem('wak_field_notes') || '[]')[0] || '';
  let angry = () => { box.setAttribute('inputmode', 'none'); box.blur(); }; box.addEventListener('focus', () => angry?.()); const again = setInterval(() => angry?.(), 200);
  await away(); await finger(); await alive('a script that keeps taking the cursor'); check(last().includes('naprawione') && last().includes('angry'), 'report: ' + last());
  await away(); check(document.activeElement !== box, 'the guard works without a tap'); angry = null; clearInterval(again);
  await away(); main.inert = true; await finger(document.body); await alive('a disabled chat');
  await away(); const veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0'; document.body.append(veil); await finger(veil); await alive('an invisible leftover on top'); check(last().includes('nad polem leży'), 'report: ' + last());
  await away(); veil.style.background = '#123'; await finger(veil); await wait(1300); check(document.activeElement !== box, 'cursor taken from a real window'); veil.remove();
  let steal = 3; box.addEventListener('focus', () => { if (steal-- > 0) setTimeout(() => document.getElementById('other').focus(), 5); }); await away(); await finger(); await alive('the page moves the cursor away');
  await away(); await finger(document.getElementById('other')); await wait(1300); check(document.activeElement !== box, 'a button gave the cursor');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })()</script></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'wak-compose-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=30000', '--user-data-dir=' + join(dir, 'p'), '--dump-dom', 'file://' + file], { encoding: 'utf8', timeout: 120000, maxBuffer: 16 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
  console.log('Message field: the keyboard deletes emoji one by one, letters are left alone, the cursor stays, quick taps do not hide the keyboard, a tap always gives the cursor.');
} finally { rmSync(dir, { recursive: true, force: true }); }
