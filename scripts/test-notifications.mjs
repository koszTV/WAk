import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../plugins/wak-notifications-v3.js', import.meta.url), 'utf8');
const secret = '__WAk_NOTIFICATION_SECRET__';
const alice = { id: { _serialized: '111@c.us' }, name: 'Kontakt A' };
const bob = { id: { _serialized: '222@lid' }, name: 'Kontakt B' };
let listener;
const messages = { on(event, fn) { assert.equal(event, 'add'); listener = fn; } };
const chats = new Map([[alice.id._serialized, alice], [bob.id._serialized, bob]]);
const sent = [], posted = [];
const modules = {
  WAWebCollections: { Chat: chats, Msg: messages },
  WAWebSendTextMsgChatAction: { async sendTextMsgToChat(chat, text) { sent.push({ chat, text }); } }
};
let badges = [];
const pane = { querySelectorAll: () => badges };
const document = {
  readyState: 'complete', addEventListener() {},
  getElementById: () => pane, querySelectorAll: () => []
};
class Observer { observe() {} disconnect() {} }
const win = { WakNativeNotifications: { postMessage: value => posted.push(JSON.parse(value)) },
  require(name) { if (!modules[name]) throw Error('missing'); return modules[name]; } };
win.top = win;
const context = { window: win, document, location: { origin: 'https://web.whatsapp.com' }, EventTarget,
  MutationObserver: Observer, setInterval() {}, setTimeout, clearTimeout, URL };
runInNewContext(src, { ...context, location: { origin: 'https://example.com' } });
assert.equal(win.__wakNotificationsV3, undefined);
runInNewContext(src, context);
const api = win.__wakNotificationsV3;
assert.ok(api);
assert.equal(typeof listener, 'function');
const msg = (id, fromMe, key, body) => ({ id: { remote: id, fromMe, _serialized: key },
  t: Math.floor(Date.now()/1000), isNewMsg: true, body });
listener(msg('111@c.us', false, 'm1', 'A'));
listener(msg('111@c.us', false, 'm1', 'A'));
listener(msg('222@lid', false, 'm2', 'B'));
listener(msg('111@c.us', true, 'm3', 'outgoing'));
listener(msg('status@broadcast', false, 'm4', 'status'));
listener({ ...msg('111@c.us', false, 'old', 'old'), t: 1 });
await Promise.resolve();
assert.deepEqual(posted.filter(x => x.type === 'message').map(x => [x.chat, x.body]), [['111@c.us','A'], ['222@lid','B']]);
function unread(title, body, count, id = '') {
  const row = { getAttribute: name => name === 'data-id' ? id : null,
    querySelector: selector => selector === 'img' ? null : { getAttribute: () => title },
    querySelectorAll: () => [{ textContent: body }] };
  return { textContent: String(count), closest: () => row, getAttribute: () => '' };
}
badges = [unread('Inny A', 'wiadomość A', 1), unread('Inny B', 'wiadomość B', 2)];
api.scan();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
await pause(1300); // the chat list only fills in when the store stayed silent
assert.deepEqual(posted.filter(x => x.source === 'dom').map(x => x.title), ['Inny A','Inny B']);
api.scan();
assert.equal(posted.filter(x => x.source === 'dom').length, 2);
assert.ok(posted.filter(x => x.source === 'dom').every(x => x.chat === ''));
await api.reply('wrong-secret', 'r0', '111@c.us', 'should never send');
await api.reply(secret, 'r1', 'Kontakt A', 'wrong recipient');
await api.reply(secret, 'r2', '111@c.us', 'moja odpowiedź');
await api.reply(secret, 'r2', '111@c.us', 'duplicate');
await api.reply(secret, 'r3', '999@c.us', 'unknown');
assert.deepEqual(sent, [{ chat: alice, text: 'moja odpowiedź' }]);
assert.deepEqual(posted.filter(x => x.type === 'reply').map(x => x.status), ['unavailable','submitted','unavailable']);
// Browser notification fallback must not treat a tag/display name as a chat ID.
new win.Notification('Kontakt A', { body: 'duplicate of the store message' });
new win.Notification('Kontakt A', { body: 'Połączenie przychodzące' });
new win.Notification('Kontakt C', { body: 'fallback', tag: '111@c.us' });
await pause(1300);
assert.deepEqual(posted.filter(x => x.source === 'web').map(x => x.body), ['Połączenie przychodzące', 'fallback']);
assert.equal(posted.filter(x => x.source === 'web').at(-1).chat, '');
console.log('Notification fixture: both chats, deduplication, historical/outgoing skipped, exact-ID reply, secret and duplicate guard OK.');

// Alternative per-collection exports and unread count fallback (including no DOM).
delete modules.WAWebCollections;
const chatListeners = {};
const chatModel = { ...alice, unreadCount: 0 };
const lastMessages = new Map();
const alternateChats = { get: id => id === alice.id._serialized ? chatModel : null,
  getModelsArray: () => [chatModel], on(event, fn) { chatListeners[event] = fn; } };
const alternateMsgs = { on(event, fn) { listener = fn; },
  get(key) { return lastMessages.get(key?._serialized || key); } };
modules.WAWebChatCollection = { ChatCollection: alternateChats };
modules.WAWebMsgCollection = { MsgCollection: alternateMsgs };
document.getElementById = () => null;
api.scan();
const live = msg('111@c.us', false, 'unread-new', 'Wiadomość bez DOM');
lastMessages.set('unread-new', live);
chatModel.lastReceivedKey = live.id;
chatModel.unreadCount = 1;
api.scan();
await Promise.resolve();
assert.equal(posted.filter(x => x.key === 'unread-new').length, 1);
assert.equal(posted.find(x => x.key === 'unread-new').chat, '111@c.us');
api.scan();
listener(live);
await Promise.resolve();
assert.equal(posted.filter(x => x.key === 'unread-new').length, 1);
const old = { ...msg('111@c.us', false, 'history', 'Stare'), t: 1 };
lastMessages.set('history', old);
chatModel.lastReceivedKey = old.id;
chatModel.unreadCount = 2;
api.scan();
await Promise.resolve();
assert.ok(!posted.some(x => x.key === 'history'));
assert.ok(api.status().chat && api.status().msg);
console.log('Notification reconciliation: individual WA modules, unread counter without DOM, exact ID, no old history or duplicate.');

// A fresh service-only document can recover a recent unread message that arrived
// during the Activity -> service handoff without replaying older history.
const now = Date.now();
const handoffPosts = [];
const recentMsg = { ...msg('111@c.us', false, 'during-handoff', 'Nowa podczas przełączenia'), t: Math.floor((now - 5000) / 1000) };
const oldMsg = { ...msg('222@lid', false, 'before-handoff', 'Stara'), t: Math.floor((now - 120000) / 1000) };
const a = { ...alice, unreadCount: 1, lastReceivedKey: recentMsg.id };
const b = { ...bob, unreadCount: 1, lastReceivedKey: oldMsg.id };
const handoffChats = { get: key => key === a.id._serialized ? a : key === b.id._serialized ? b : null,
  getModelsArray: () => [a,b] };
const handoffMsgs = { on() {}, get: key => {
  const serialized = key?._serialized || key;
  return serialized === recentMsg.id._serialized ? recentMsg : serialized === oldMsg.id._serialized ? oldMsg : null;
} };
const handoffWin = { WakNativeNotifications: { postMessage: value => handoffPosts.push(JSON.parse(value)) },
  require(name) { if (name === 'WAWebCollections') return { Chat: handoffChats, Msg: handoffMsgs }; throw Error('missing'); } };
handoffWin.top = handoffWin;
runInNewContext(src.replace('const handoffStart = 0;', 'const handoffStart = ' + (now - 10000) + ';'),
  { ...context, window: handoffWin, document: { ...document, getElementById: () => null } });
assert.ok(handoffPosts.some(x => x.key === 'during-handoff'));
assert.ok(!handoffPosts.some(x => x.key === 'before-handoff'));
handoffWin.__wakNotificationsV3.scan();
assert.equal(handoffPosts.filter(x => x.key === 'during-handoff').length, 1);
console.log('Background handoff: bounded unread catch-up, no historic replay or duplicate.');

// Readable texts: media keep a thumbnail in body, groups name the sender, service entries stay silent.
{
  const posts = []; let add;
  const group = { id: { _serialized: '333@g.us' }, name: 'Ekipa' }, muted = { id: { _serialized: '444@c.us' }, name: 'Cichy', mute: { isMuted: true } };
  const all = new Map([alice, group, muted].map(c => [c.id._serialized, c]));
  const byKey = new Map();
  const store = { Chat: { get: id => all.get(id), getModelsArray: () => [...all.values()] }, Msg: { on(_, fn) { add = fn; }, get: k => byKey.get(k?._serialized || k) } };
  const w = { WakNativeNotifications: { postMessage: v => posts.push(JSON.parse(v)) }, require(name) { if (name === 'WAWebCollections') return store; throw Error('missing'); } };
  w.top = w;
  runInNewContext(src, { ...context, window: w, document: { ...document, getElementById: () => null } });
  const thumb = '/9j/4AAQSkZJRgABAQ' + 'A'.repeat(400);
  add({ ...msg('111@c.us', false, 'p1', thumb), type: 'image' });
  add({ ...msg('111@c.us', false, 'p2', thumb), type: 'image', caption: 'Widok' });
  add({ ...msg('111@c.us', false, 'p3', ''), type: 'ptt' });
  add({ ...msg('333@g.us', false, 'p4', 'Hej'), type: 'chat', senderObj: { name: 'Ola' } });
  add({ ...msg('333@g.us', false, 'p5', 'x'), type: 'gp2' });
  add({ ...msg('444@c.us', false, 'p7', 'cicho'), type: 'chat' });
  assert.deepEqual(posts.map(x => x.body), ['📷 Zdjęcie', '📷 Zdjęcie: Widok', '🎤 Wiadomość głosowa', 'Ola: Hej']);
  // A message that is still encrypted is announced once, with its text.
  alice.unreadCount = 0;
  w.__wakNotificationsV3.scan();
  const late = { ...msg('111@c.us', false, 'late', ''), type: 'ciphertext' };
  add(late); byKey.set('late', late);
  alice.lastReceivedKey = late.id; alice.unreadCount = 1;
  w.__wakNotificationsV3.scan();
  assert.equal(posts.length, 4);
  late.type = 'chat'; late.body = 'Odszyfrowana';
  w.__wakNotificationsV3.scan(); w.__wakNotificationsV3.scan();
  assert.deepEqual(posts.slice(4).map(x => x.body), ['Odszyfrowana']);
  delete alice.lastReceivedKey; delete alice.unreadCount;
  assert.ok(Date.now() - w.__wakNotificationsV3.status().beat < 60000);
  console.log('Notification texts: media labels, group sender, no thumbnails, service entries or empty encrypted messages.');
}

// The page kept awake in the background must still believe that nobody is looking.
{
  const page = readFileSync(new URL('../app/src/main/assets/wak-page-visibility.js', import.meta.url), 'utf8');
  const run = source => {
    class Document extends EventTarget { get hidden() { return false; } get visibilityState() { return 'visible'; } hasFocus() { return true; } }
    const doc = new Document(), w = {}; w.top = w;
    let changes = 0; doc.addEventListener('visibilitychange', () => changes++);
    runInNewContext(source, { window: w, document: doc, Document, Event, location: { origin: 'https://web.whatsapp.com' } });
    return { w, view: () => [doc.hidden, doc.visibilityState, doc.hasFocus(), changes] };
  };
  const a = run(page);
  assert.deepEqual(a.view(), [false, 'visible', true, 0]);
  a.w.__wakPageHidden(true); a.w.__wakPageHidden(true);
  assert.deepEqual(a.view(), [true, 'hidden', false, 1]);
  a.w.__wakPageHidden(false);
  assert.deepEqual(a.view(), [false, 'visible', true, 2]);
  assert.ok(page.includes('const startAway = false;'));
  assert.deepEqual(run(page.replace('const startAway = false;', 'const startAway = true;')).view(), [true, 'hidden', false, 0]);
  console.log('Background page: awake, but reported as hidden and unfocused.');
}

// Buttons of a notification, profile pictures, and disappearing after reading elsewhere.
{
  const posts = [], calls = [], stored = {}; let add;
  const ola = { id: { _serialized: '555@c.us' }, name: 'Ola', unreadCount: 2, mute: { expiration: 0, isMuted: false,
    async mute(o) { calls.push(['mute', o]); this.expiration = o.expiration; }, async unmute(o) { calls.push(['unmute', o]); this.expiration = 0; } } };
  const crew = { id: { _serialized: '666@g.us' }, name: 'Ekipa', unreadCount: 0 };
  const all = new Map([ola, crew].map(c => [c.id._serialized, c]));
  let stuck = false;
  const mods = {
    WAWebCollections: { Chat: { get: id => all.get(id), getModelsArray: () => [...all.values()] }, Msg: { on(_, fn) { add = fn; }, get: () => null },
      ProfilePicThumb: { get: () => null, async find(id) { calls.push(['find', id]); return { img: { '555@c.us': 'https://media-waw1-1.cdn.whatsapp.net/a.jpg', '666@g.us': 'https://pps.whatsapp.net/g.jpg', '777@c.us': 'https://evil.example/x.jpg' }[id] }; } } },
    WAWebUpdateUnreadChatAction: { async sendSeen(o) { calls.push(['seen', o]); if (!stuck) o.chat.unreadCount = 0; } }
  };
  const w = { WakNativeNotifications: { postMessage: v => posts.push(JSON.parse(v)) }, require(name) { if (mods[name]) return mods[name]; throw Error('missing'); } };
  w.top = w;
  const jpeg = 'data:image/jpeg;base64,' + 'A'.repeat(40);
  const fetched = [];
  runInNewContext(src, { ...context, window: w, AbortController, Blob, localStorage: { getItem: k => stored[k] ?? null }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)),
    fetch: async url => { fetched.push(url); if (url.includes('pps.')) throw Error('refused'); return { ok: true, blob: async () => new Blob(['x']) }; },
    createImageBitmap: async () => ({ width: 200, height: 100 }),
    document: { ...document, getElementById: () => null, createElement: () => ({ getContext: () => ({ drawImage() {} }), toDataURL: () => jpeg }) } });
  const api = w.__wakNotificationsV3, answer = r => posts.find(p => p.type === 'act' && p.request === r)?.status;
  add({ ...msg('666@g.us', false, 'g1', 'Hej'), type: 'chat', senderObj: { name: 'Romek', id: { _serialized: '777@c.us' } } });
  add({ ...msg('555@c.us', false, 'o1', 'Cześć'), type: 'chat' });
  add({ ...msg('555@c.us', false, 'o2', 'Jesteś?'), type: 'chat' });
  await pause(50);
  assert.deepEqual(posts.filter(p => p.type === 'message').map(p => [p.body, p.sender, p.senderId]), [['Romek: Hej', 'Romek', '777@c.us'], ['Cześć', '', ''], ['Jesteś?', '', '']]);
  assert.deepEqual(posts.filter(p => p.type === 'picture').sort((a, b) => a.chat < b.chat ? -1 : 1).map(p => [p.chat, p.avatar, p.url]),
    [['555@c.us', jpeg, ''], ['666@g.us', '', 'https://pps.whatsapp.net/g.jpg']], 'picture read by the page, or its address for the app; strangers refused');
  assert.equal(calls.filter(c => c[0] === 'find' && c[1] === '555@c.us').length, 1, 'asked once per person');
  assert.ok(!fetched.some(u => u.includes('evil')));

  await api.act('wrong', 'a0', '555@c.us', 'read', 0, false);
  await api.act(secret, 'a1', 'Ola', 'read', 0, false);
  await api.act(secret, 'a2', '999@c.us', 'mute', 3600, false);
  await api.act(secret, 'a3', '555@c.us', 'mute', 5, false);
  assert.deepEqual([answer('a0'), answer('a1'), answer('a2'), answer('a3')], [undefined, 'unavailable', 'unavailable', 'unavailable']);
  assert.equal(calls.filter(c => c[0] !== 'find').length, 0, 'nothing done for an uncertain chat');
  // Ghost mode installed, but not running in this page: no receipt may leave
  await api.act(secret, 'a4', '555@c.us', 'read', 0, true);
  assert.deepEqual([answer('a4'), ola.unreadCount, calls.some(c => c[0] === 'seen')], ['ghost', 2, false]);
  stored.wak_ghost_mode_cfg_v1 = '{"enabled":true,"blockRead":true}'; w.__wakGhostModeV1 = true;
  await api.act(secret, 'a5', '555@c.us', 'read', 0, true);
  assert.deepEqual([answer('a5'), ola.unreadCount], ['ghost', 0]);
  delete w.__wakGhostModeV1; stored.wak_ghost_mode_cfg_v1 = '{"enabled":false,"blockRead":true}'; ola.unreadCount = 3; api.scan();
  await api.act(secret, 'a6', '555@c.us', 'read', 0, true); await api.act(secret, 'a6', '555@c.us', 'read', 0, true);
  assert.deepEqual([answer('a6'), calls.filter(c => c[0] === 'seen').length], ['done', 2], 'once per tap');
  assert.equal(calls.at(-1)[1].afterAvailable, false, 'must not show the user as online');
  api.scan();
  assert.deepEqual(posts.filter(p => p.type === 'clear').map(p => p.chat), ['555@c.us']);
  stuck = true; ola.unreadCount = 1; await api.act(secret, 'a7', '555@c.us', 'read', 0, false); assert.equal(answer('a7'), 'unknown', 'success must not be guessed');
  const now = Math.floor(Date.now() / 1000);
  await api.act(secret, 'm1', '555@c.us', 'mute', 28800, false);
  assert.equal(answer('m1'), 'done'); assert.ok(Math.abs(ola.mute.expiration - now - 28800) < 5 && calls.at(-1)[1].sendDevice === true);
  await api.act(secret, 'm2', '555@c.us', 'mute', -1, false); assert.deepEqual([answer('m2'), ola.mute.expiration], ['done', -1]);
  await api.act(secret, 'm3', '555@c.us', 'unmute', 0, false); assert.deepEqual([answer('m3'), ola.mute.expiration], ['done', 0]);
  console.log('Notification buttons: read, mute, unmute only for an exact chat, Ghost mode kept, result verified; pictures and clearing.');
}

// Companies: their confirmed name, text of buttons and lists, and an honest note when WhatsApp keeps the code on the main phone.
{
  const posts = [], listeners = {}; let add, now = Date.now();
  class Clock extends Date { static now() { return now; } }
  const timers = [];
  const firm = { id: { _serialized: '18668392077@c.us' }, formattedTitle: '+1 (866) 839‑2077', contact: { isBusiness: true, verifiedName: 'OpenAI', verifiedLevel: 2 }, unreadCount: 0 };
  const lid = { id: { _serialized: '900@lid' }, formattedTitle: '+48 600 700 800', contact: { id: 'lid' }, unreadCount: 0 };
  const stranger = { id: { _serialized: '48600700801@c.us' }, formattedTitle: '+48 600 700 801', contact: { pushname: 'Marek' }, unreadCount: 0 };
  const saved = { id: { _serialized: '48600700802@c.us' }, formattedTitle: 'Moja firma', contact: { isBusiness: true, verifiedName: 'Inna nazwa' }, unreadCount: 0 };
  const all = new Map([firm, lid, stranger, saved].map(c => [c.id._serialized, c])), byKey = new Map();
  const mods = {
    WAWebCollections: { Chat: { get: id => all.get(id), getModelsArray: () => [...all.values()], on(e, f) { listeners[e] = f; } }, Msg: { on(_, fn) { add = fn; }, get: k => byKey.get(k?._serialized || k) } },
    WAWebGetters: { getShouldAppearInList: () => false },
    WAWebContactGetters: { getVerifiedName: c => c.id === 'lid' ? 'Bank' : undefined }
  };
  const w = { WakNativeNotifications: { postMessage: v => posts.push(JSON.parse(v)) }, require(name) { if (mods[name]) return mods[name]; throw Error('missing'); } };
  w.top = w;
  runInNewContext(src, { ...context, Date: Clock, window: w, setTimeout: (f, ms) => { timers.push([now + ms, f]); return timers.length; }, clearTimeout() {}, document: { ...document, getElementById: () => null } });
  const api = w.__wakNotificationsV3;
  const pass = ms => { const end = now + ms; while (now < end) { now += 100; for (const t of timers.splice(0)) (t[0] <= now ? t[1]() : timers.push(t)); } };
  const come = (chat, key, extra) => { const m = { ...msg(chat.id._serialized, false, key, ''), type: 'chat', ...extra }; byKey.set(key, m); chat.lastReceivedKey = m.id; add(m); chat.unreadCount++; api.scan(); return m; };
  const messages = () => posts.filter(p => p.type === 'message').map(p => [p.title, p.body]);
  come(firm, 'c1', { type: 'interactive', interactiveMessage: { body: { text: 'Zamówienie gotowe' } } });
  come(firm, 'c2', { type: 'list', list: { title: 'Menu', description: 'Wybierz godzinę' } });
  come(lid, 'c3', { body: 'Przelew' });
  come(stranger, 'c4', { body: 'Dzień dobry' });
  come(saved, 'c5', { body: 'Hej' });
  assert.deepEqual(messages(), [['OpenAI', 'Zamówienie gotowe'], ['OpenAI', 'Wybierz godzinę'], ['Bank (+48 600 700 800)', 'Przelew'], ['~Marek (+48 600 700 801)', 'Dzień dobry'], ['Moja firma', 'Hej']]);
  assert.ok(!api.status().socket.includes('bez treści'));
  // Text that arrives a moment later is used; one that never arrives is explained, once.
  posts.length = 0;
  const slow = come(firm, 'c6', { type: 'unknown' });
  pass(1500); assert.equal(messages().length, 0);
  slow.type = 'chat'; slow.body = 'Już jest'; pass(9000);
  assert.deepEqual(messages(), [['OpenAI', 'Już jest']]);
  for (const [key, type] of [['c7', 'unknown'], ['c8', 'ciphertext']]) {
    posts.length = 0;
    come(firm, key, { type, subtype: 'fanout' });
    new w.Notification('OpenAI', { body: 'to samo z przeglądarki' });
    for (let i = 0; i < 8; i++) { pass(4000); api.scan(); }
    assert.equal(messages().length, 1, type + ' announced once');
    assert.equal(messages()[0][0], 'OpenAI');
    assert.match(messages()[0][1], /tylko w głównej aplikacji/);
    assert.match(api.status().socket, new RegExp('typ ' + type + '/fanout, firma tak, na liście czatów nie$'));
  }
  assert.ok(!/OpenAI|866/.test(api.status().socket), 'no name or number in the status');
  // A service entry never becomes a notification, also when it changes its type while waiting.
  posts.length = 0;
  const service = come(firm, 'c9', { type: 'unknown' }); service.type = 'protocol';
  pass(9000); api.scan();
  assert.equal(messages().length, 0);
  // The person's own chat without a business account is not called a company.
  come(stranger, 'c10', { type: 'unknown' }); pass(9000);
  assert.match(messages()[0][1], /zajrzyj do zwykłego WhatsAppa/);
  console.log('Company messages: confirmed name, button and list text, hidden codes explained once, late text used.');
}
