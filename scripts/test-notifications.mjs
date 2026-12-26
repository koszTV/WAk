import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const src = readFileSync(new URL('../app/src/main/assets/wak-notifications-v3.js', import.meta.url), 'utf8');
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
  add({ ...msg('111@c.us', false, 'p6', thumb), type: 'nowy_typ' });
  add({ ...msg('444@c.us', false, 'p7', 'cicho'), type: 'chat' });
  assert.deepEqual(posts.map(x => x.body), ['📷 Zdjęcie', '📷 Zdjęcie: Widok', '🎤 Wiadomość głosowa', 'Ola: Hej', 'Nowa wiadomość lub załącznik']);
  // A message that is still encrypted is announced once, with its text.
  alice.unreadCount = 0;
  w.__wakNotificationsV3.scan();
  const late = { ...msg('111@c.us', false, 'late', ''), type: 'ciphertext' };
  add(late); byKey.set('late', late);
  alice.lastReceivedKey = late.id; alice.unreadCount = 1;
  w.__wakNotificationsV3.scan();
  assert.equal(posts.length, 5);
  late.type = 'chat'; late.body = 'Odszyfrowana';
  w.__wakNotificationsV3.scan(); w.__wakNotificationsV3.scan();
  assert.deepEqual(posts.slice(5).map(x => x.body), ['Odszyfrowana']);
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
