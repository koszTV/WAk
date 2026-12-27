import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

// A chat of a company with a hidden code kept its old place. Its time follows its last incoming message: once, never back, companies only.
const source = readFileSync(new URL('../plugins/chat-order.js', import.meta.url), 'utf8');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|console\.|\.body\b|caption/.test(source), 'must not read or send messages');
const now = Math.floor(Date.now() / 1000), H = 3600, D = 86400;
const msg = (t, extra = {}) => ({ id: { fromMe: false }, t, type: 'unknown', ...extra });
const chat = (id, t, msgs, contact = {}) => ({ id: { _serialized: id }, t, contact, msgs: { getModelsArray: () => msgs } });
const firm = { isBusiness: true };
const openai = chat('1@c.us', now - 3 * D, [msg(now - 5 * D), msg(now - H)], firm);
const facebook = chat('2@lid', now - 20 * D, [msg(now - 60)], { verifiedName: 'Facebook' });
const friend = chat('3@c.us', now - D, [msg(now - 10)]);
const quiet = chat('4@c.us', now - 2 * D, [msg(now - 10, { type: 'e2e_notification' }), msg(now - 10, { type: 'reaction' }), msg(now - 10, { id: { fromMe: true } })], firm);
const future = chat('5@c.us', now - 2 * D, [msg(now + 9 * D)], firm);
const newer = chat('6@c.us', now, [msg(now - D)], firm);
const group = chat('7@g.us', now - 2 * D, [msg(now - 5)], firm);
const broken = { get id() { throw Error('x'); } };
const all = [friend, broken, openai, quiet, future, newer, group, facebook];
let sorts = 0, add = null; const timers = [];
const col = { getModelsArray: () => all, sort() { sorts++; all.sort((a, b) => (b === broken) - (a === broken) || b.t - a.t); }, trigger() {} };
const window = { require(n) { if (n === 'WAWebCollections') return { Chat: col, Msg: { on(e, f) { assert.equal(e, 'add'); add = f; } } }; throw Error('missing'); }, addEventListener() {} };
runInNewContext(source, { window, document: { visibilityState: 'visible', addEventListener() {} }, location: { protocol: 'https:', hostname: 'web.whatsapp.com' }, setTimeout: (f, ms) => { timers.push([ms, f]); return timers.length; }, setInterval() {}, Object, Array, Map, Math, Number, String, Date });
const before = [friend, quiet, future, newer, group].map(c => c.t);
timers.find(t => t[0] === 1500)[1]();
assert.deepEqual([openai.t, facebook.t], [now - H, now - 60], 'time of the last message');
assert.deepEqual([friend, quiet, future, newer, group].map(c => c.t), before, 'others stay');
assert.equal(sorts, 1);
assert.ok(all.indexOf(facebook) < all.indexOf(openai) && all.indexOf(openai) < all.indexOf(friend), 'order');
// WhatsApp may put its own time back; one message moves a chat only once, so there is no fight
openai.t = now - 3 * D; assert.equal(window.__wakChatOrder.fix(), 0); assert.equal(sorts, 1);
// a new code
openai.msgs = { getModelsArray: () => [msg(now - 5)] }; add(); add(); timers.filter(t => t[0] === 250).forEach(t => t[1]());
assert.equal(openai.t, now - 5); assert.equal(sorts, 2); assert.equal(timers.filter(t => t[0] === 250).length, 1, 'one check for many messages');
console.log('Chat order: company chats follow their last message once, never back; people, groups and service entries untouched.');
