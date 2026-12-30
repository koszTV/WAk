import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Private notes in a mock WhatsApp with two people of the same name. No session, no real conversations.
const source = readFileSync(new URL('../plugins/chat-notes.js', import.meta.url), 'utf8');
const entry = JSON.parse(readFileSync(new URL('../plugins/List.json', import.meta.url), 'utf8')).find(p => p.file === 'chat-notes.js');
assert.ok(entry?.optional && entry.tool);
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|https?:\/\/(?!www\.w3\.org)|console\./.test(source), 'notes must not leave the phone or reach the log');
const code = JSON.stringify(source).replaceAll('</', '<\\/');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
const until = async (fn, why, ms = 5000) => { const end = performance.now() + ms; while (performance.now() < end) { if (fn()) return; await wait(30); } throw Error(why); };
const id = s => ({ _serialized: s });
const people = { a: { id: id('48111111111@c.us'), formattedTitle: 'Ola', contact: { lid: id('9990001112223@lid') } }, b: { id: id('48222222222@c.us'), formattedTitle: 'Ola' }, g: { id: id('120363000000000001@g.us'), formattedTitle: 'Ekipa' }, lid: { id: id('9990001112223@lid'), formattedTitle: 'Ola', contact: { phoneNumber: id('48111111111@c.us') } } };
let active = null, disk = {}, overlay = [], refuse = false, saved = null;
window.require = n => n === 'WAWebCollections' ? { Chat: { getActive: () => active, getModelsArray: () => Object.values(people) } } : null;
window.toasts = [];
window.WAk = { toast: t => toasts.push(t), setOverlayOpen: v => overlay.push(v), storeGet: n => disk[n] || '', storeSet: (n, v) => { if (refuse) return false; disk[n] = v; return true; }, saveBase64File: (d, n) => { saved = { d, n }; } };
function open(who, title) { active = people[who]; document.getElementById('main')?.remove(); const m = document.createElement('div'); m.id = 'main';
  m.innerHTML = '<header style="display:flex;height:60px"><button id="wak-back-btn">b</button><img width="40"><div role="button" style="flex:1"><span title="' + (title || active.formattedTitle) + '">x</span></div><div class="acts"><div><button aria-label="Menu"><svg></svg></button></div></div></header><div role="row">hej</div><footer><div contenteditable="true" id="box"></div></footer>'; app.append(m); }
const app = document.getElementById('app'), run = src => { delete window.__wakChatNotesV1; document.getElementById('wak-chat-notes')?.remove(); document.getElementById('wak-notes-btn')?.remove(); (0, eval)(src); };
const src = ${code}, ui = () => document.getElementById('wak-chat-notes')?.shadowRoot, q = s => ui()?.querySelector(s), btn = () => document.getElementById('wak-notes-btn');
const type = t => { const el = q('textarea'); el.value = t; el.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }, stored = () => JSON.parse(disk['chat-notes'] || '{"notes":[]}').notes;
window.__wakHandleBack = () => 'page';
(async () => { try {
  localStorage.setItem('wak_chat_notes_v1', JSON.stringify({ app: 'WAk', type: 'notatki', v: 1, notes: [{ ids: ['48333333333@c.us'], title: 'Stary', text: 'z poprzedniej wersji', at: 5 }] }));
  open('a'); run(src); check(stored().length === 1 && !localStorage.getItem('wak_chat_notes_v1'), 'notes of an older app not moved');
  await until(btn, 'no button'); check(btn().parentElement.tagName === 'HEADER' && btn().nextElementSibling.className === 'acts' && btn().dataset.has === '0', 'button place');
  btn().click(); check(ui() && overlay.at(-1) === true && document.activeElement?.id === 'wak-chat-notes', 'panel'); type('Urodziny 5 maja'); await until(() => stored().length === 2, 'not saved by itself');
  check(q('.low span').textContent.includes('Zapisano'), 'no confirmation'); check(window.__wakHandleBack() === true && !ui()?.host?.isConnected, 'back does not close'); check(window.__wakHandleBack() === 'page' && overlay.at(-1) === false && btn().dataset.has === '1', 'after closing');
  // same name, another person
  open('b'); await until(() => btn()?.dataset.has === '0', 'note shown for another person of the same name'); btn().click(); check(q('textarea').value === '', 'note of another person'); type('inna Ola'); q('[data-act=close]').click(); check(stored().length === 3, 'saved when closed at once');
  // the same person under the other identifier
  open('lid'); await until(() => btn()?.dataset.has === '1', 'not found under @lid'); btn().click(); check(q('textarea').value === 'Urodziny 5 maja', 'other text under @lid'); q('[data-act=close]').click();
  // while switching chats the header and the store may disagree: nothing is opened
  open('g', 'Zupełnie ktoś inny'); await wait(300); toasts.length = 0; btn().click(); await wait(400); check(!document.getElementById('wak-chat-notes') && toasts.length === 0, 'opened although the chat is not certain');
  // it opens by itself as soon as the page knows the chat, but not after another chat was opened meanwhile
  document.querySelector('#main header span[title]').title = 'Ekipa'; await wait(200); check(!document.getElementById('wak-chat-notes'), 'opened for a changed header');
  open('g', 'Dopiero się wczytuje'); await until(btn, 'button while loading'); btn().click(); await wait(200); check(!document.getElementById('wak-chat-notes'), 'too early'); active = { id: id('48555555555@c.us'), formattedTitle: 'Dopiero się wczytuje' }; await until(() => ui()?.host?.isConnected, 'did not open by itself', 1000); check(q('h2').textContent === 'Dopiero się wczytuje' && toasts.length === 0, 'title after waiting'); q('[data-act=close]').click();
  // the chat the page drew the header from wins over a late "active chat"; two people of one name are never guessed
  open('a', 'Ekipa'); document.querySelector('#main header')['__reactFiber$t'] = { memoizedProps: {}, return: { memoizedProps: { chat: people.g } } }; await wait(50); btn()?.remove(); await until(btn, 'button again'); btn().click(); await until(() => ui()?.host?.isConnected, 'header chat', 500); check(q('h2').textContent === 'Ekipa', 'wrong chat from the header'); q('[data-act=close]').click();
  // in the chat with oneself only the line below the name has a title
  open('b', 'Wyślij wiadomość do siebie'); document.querySelector('#main header')['__reactFiber$t'] = { memoizedProps: { chat: people.b } }; await until(btn, 'button in the own chat'); btn().click(); await until(() => ui()?.host?.isConnected, 'own chat', 500); check(q('h2').textContent === 'Ola', 'the title is not the name: ' + q('h2').textContent); q('[data-act=close]').click();
  open('g', 'Ola'); await until(btn, 'button for two'); btn().click(); await wait(400); check(!ui()?.host?.isConnected, 'guessed one of two people of the same name');
  open('g'); await until(btn, 'g'); btn().click(); type('<b>grupa</b>'); await until(() => stored().length === 4, 'group'); q('[data-act=all]').click(); check(q('.list').children.length === 4 && !q('.list b b') && q('.list').textContent.includes('<b>grupa</b>'), 'list');
  q('input[type=search]').value = 'urodz'; q('input[type=search]').dispatchEvent(new Event('input')); check(q('.list').children.length === 1, 'search'); q('.item').click(); check(q('textarea').value === 'Urodziny 5 maja', 'open from the list');
  q('[data-act=delete]').click(); check(stored().length === 3 && q('[data-act=delete]').textContent === 'Cofnij', 'delete'); q('[data-act=delete]').click(); check(stored().length === 4 && q('textarea').value === 'Urodziny 5 maja', 'undo');
  q('[data-act=close]').click(); check(!q('.list').closest('[hidden]') && q('input[type=search]').value === 'urodz', 'back to the list'); check(window.__wakHandleBack() === true, 'back in the list');
  // copy out and in: nothing is lost, nothing doubled
  check(window.__wakHubTools['chat-notes.js']() === true, 'Hub'); q('[data-act=export]').click(); await until(() => saved, 'copy'); check(/^WAk-notatki-.*\\.json$/.test(saved.n), 'name');
  const copy = new TextDecoder().decode(Uint8Array.from(atob(saved.d.split(',')[1]), c => c.charCodeAt(0))), pick = async text => { const t = new DataTransfer(); t.items.add(new File([text], 'k.json')); q('input[type=file]').files = t.files; q('input[type=file]').dispatchEvent(new Event('change')); await wait(150); };
  await pick(copy); check(stored().length === 4 && toasts.at(-1).includes('już masz'), 'doubled'); await pick('{"app":"WAk","type":"wyglad"}'); check(stored().length === 4 && toasts.at(-1).includes('nie jest'), 'foreign file');
  const other = JSON.parse(copy); other.notes = [{ ...other.notes.find(n => n.text.startsWith('Urodz')), text: 'druga wersja' }, { ids: ['48444444444@c.us'], title: 'Nowy', text: 'nowa' }, { ids: ['javascript:x'], title: 'zły', text: 'x' }]; await pick(JSON.stringify(other));
  check(stored().length === 5 && stored().find(n => n.text.includes('Urodziny 5 maja')).text.includes('druga wersja'), 'copy overwrote a note'); q('[data-act=close]').click();
  // refused saving is said aloud; a damaged file is never overwritten with nothing
  open('b'); await until(() => btn()?.dataset.has === '1', 'b'); btn().click(); refuse = true; type('nie wejdzie'); await until(() => q('.low span').textContent.includes('Nie udało'), 'silent loss'); refuse = false; q('[data-act=close]').click(); check(stored().some(n => n.text === 'nie wejdzie'), 'second attempt');
  const good = disk['chat-notes']; disk['chat-notes'] = '{"broken'; run(src); window.__wakHubTools['chat-notes.js'](); check(q('.list').textContent.includes('Nie udało'), 'damaged file not reported'); q('[data-act=close]').click(); check(disk['chat-notes'] === '{"broken', 'damaged file overwritten');
  await wait(50); document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } fetch('/done'); })();
</script><img src="/hold"></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'wak-notes-'));
try {
  let hold = null, done = false;
  const server = createServer((req, res) => {
    if (req.url === '/hold') { if (done) res.end(); else hold = res; return; }
    if (req.url === '/done') { done = true; res.end(); hold?.end(); return; }
    res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(req.url === '/' ? html : '');
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const child = spawn(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', `http://127.0.0.1:${server.address().port}/`], { stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.setEncoding('utf8').on('data', part => { out += part; });
  const limit = setTimeout(() => child.kill('SIGKILL'), 60000);
  await new Promise(ok => child.on('close', ok));
  clearTimeout(limit); server.close(); server.closeAllConnections();
  assert.match(out, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(out) || ['no page'])[0]);
  console.log('Chat notes: kept per identifier (same names, @lid), saved by themselves, undo, search, copy out and in without loss; damaged file left alone.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
