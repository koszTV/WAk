import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pageTest } from './page-test.mjs';

// Favourite stickers at hand. One leaves only after a tap, once, and only into the chat the bar was opened in.
const read = f => readFileSync(f === 'sticker-bar.js' && process.env.STICKER_PLUGIN || new URL('../plugins/' + f, import.meta.url), 'utf8');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage/.test(read('sticker-bar.js')));
pageTest({
  name: 'Sticker bar: favourites of WhatsApp, one tap sends once to the right chat, pin and unpin, hides while typing.',
  setup: `
  window.sent = []; window.toasts = []; window.WAk = { toast: t => toasts.push(t), storeGet: () => '', storeSet: () => true }; window.__wakHandleBack = () => 'page';
  const png = new Blob([Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), c => c.charCodeAt(0))], { type: 'image/png' });
  const blobs = new Map(), sticker = (h, mimetype = 'image/webp') => ({ filehash: h, mimetype, downloadMedia: async () => { if (!/^gone/.test(h)) setTimeout(() => blobs.set(h, png), 300); } });
  let favs = [sticker('s1'), sticker('s2'), sticker('v', 'application/was'), sticker('gone')].map(s => ({ id: s.filehash, sticker: s }));
  // as on the phone: data-id is only the end of the key, so the store does not know it
  const msgs = [{ id: { id: 'M' }, type: 'sticker', filehash: 'new' }, { id: { id: 'T' }, type: 'chat' }]; let chat = { id: { _serialized: '1@c.us' }, msgs: { getModelsArray: () => msgs } };
  const mods = { WAWebCollections: { Chat: { getActive: () => chat }, Msg: { get: () => undefined } }, WAWebFavoriteStickerCollection: { FavoriteStickerCollection: { toArray: () => favs, get: h => favs.find(f => f.id === h) } },
    WAWebMediaInMemoryBlobCache: { InMemoryMediaBlobCache: { has: h => blobs.has(h), get: h => blobs.get(h) } }, WAWebSendStickerToActiveChatStickersAction: { default: (s, from) => sent.push([chat.id._serialized, s.filehash, from]) },
    WAWebFavoriteStickerAction: { addStickerMsgsToFavorites: list => list.forEach(m => favs.unshift({ id: m.filehash, sticker: sticker(m.filehash) })), removeStickerFromFavorites: s => { favs = favs.filter(f => f.sticker !== s); } } };
  window.require = n => { if (!mods[n]) throw Error(n); return mods[n]; };
  document.body.insertAdjacentHTML('beforeend', '<div id="main"><header><span title="Ola">Ola</span></header><div data-id="M"><i></i></div><div data-id="T"><i></i></div><footer style="position:fixed;left:0;right:0;bottom:0;padding:8px"><div style="display:flex;align-items:center"><button style="width:44px;height:44px"><svg width="20"></svg></button><div style="flex:1;position:relative"><div contenteditable="true" role="textbox" style="min-height:40px"></div><div id="hint" style="position:absolute;left:0;top:10px;font:16px sans-serif;pointer-events:none">Wpisz wiadomość</div></div><button id="mic" style="width:44px;height:44px"><svg width="20"></svg></button></div></footer></div>');`,
  plugins: [read('sticker-bar.js'), read('templates.js')],
  body: `
  const btn = () => $('#wak-stk-btn'), bar = () => $('#wak-sticker-bar')?.shadowRoot, tiles = () => [...bar().querySelectorAll('.one')].filter(x => x.offsetWidth), field = $('[contenteditable]');
  run(0); await wait(300); const alone = btn().getBoundingClientRect(), mic = $('#mic').getBoundingClientRect(); check(!btn().hidden && mic.left - alone.right >= 0 && mic.left - alone.right < 8, 'place beside the microphone');
  run(1); await wait(2600); const a = btn().getBoundingClientRect(), t = $('#wak-tpl-btn').getBoundingClientRect(); check(t.width && a.right <= t.left && mic.left - t.right < 8, 'covers the templates: ' + a.right + ' ' + t.left);
  // a phone: the message box is 191 px wide and its hint would run under the button
  $('footer').style.width = '263px'; window.dispatchEvent(new Event('resize')); await wait(2600); const n = btn().getBoundingClientRect(), hint = $('#hint');
  check(!btn().hidden && field.getBoundingClientRect().width < 192, 'no button on a phone: ' + field.getBoundingClientRect().width); check(hint.hasAttribute('data-wak-stk-short') && getComputedStyle(hint).color === 'rgba(0, 0, 0, 0)' && getComputedStyle(hint, '::before').color === 'rgb(0, 0, 0)' && hint.getBoundingClientRect().left + parseFloat(getComputedStyle(hint, '::before').width) <= n.left, 'the hint runs under the button: ' + getComputedStyle(hint, '::before').width);
  check(hint.getBoundingClientRect().height > 10, 'the hint lost its line'); // so the short one stands where the long one stood
  $('footer').style.width = ''; window.dispatchEvent(new Event('resize')); await wait(400);
  const spot = a.left; await wait(4500); check(btn().getBoundingClientRect().left === spot && $('#wak-tpl-btn').getBoundingClientRect().left === t.left, 'the two buttons push each other');
  btn().click(); await until(() => tiles().filter(x => x.querySelector('img')).length === 2, 'the picture comes only after WhatsApp says it is ready: ' + tiles().length); await wait(9000); check(tiles().length === 2, 'one without a picture stays'); check(!sent.length, 'sent by itself');
  check(bar().querySelector('.bar').getBoundingClientRect().bottom <= $('footer').getBoundingClientRect().top, 'covers the message box');
  tiles()[1].click(); tiles()[1].click(); check(JSON.stringify(sent) === '[["1@c.us","s2",4]]', 'sent: ' + JSON.stringify(sent)); await wait(800);
  chat = { ...chat, id: { _serialized: '2@c.us' } }; tiles()[0].click(); check(sent.length === 1 && !bar() && /nic nie wysłano/.test(toasts.at(-1)), 'sent to another chat');
  btn().click(); check(bar(), 'opens'); check(window.__wakHandleBack() === true && !bar() && window.__wakHandleBack() === 'page', 'back');
  btn().click(); field.textContent = 'Hej'; field.dispatchEvent(new Event('input', { bubbles: true })); check(btn().hidden && !bar(), 'stays while typing'); field.textContent = ''; await wait(300);
  const tool = q => __wakMsgTools.sticker($(q)); check(tool('[data-id=T]') === null, 'offered for a text');
  const pin = tool('[data-id=M] i'); check(pin?.label === 'Dodaj do ulubionych naklejek', 'pin'); pin.run(); await wait(1700); check(favs[0].id === 'new' && /Dodana/.test(toasts.at(-1)), 'not pinned');
  const off = tool('[data-id=M]'); check(off.label === 'Usuń z ulubionych naklejek', 'unpin'); off.run(); check(!favs.some(f => f.id === 'new'), 'not unpinned');
  // many favourites: only those on the screen are read, the rest while scrolling
  let read = 0; favs = Array.from({ length: 150 }, (_, i) => { const s = sticker('x' + i), real = s.downloadMedia; s.downloadMedia = () => { read++; return real(); }; return { id: s.filehash, sticker: s }; });
  btn().click(); await wait(3500); const first = read; check(first > 4 && first < 25, 'reads all at once: ' + first);
  check(tiles().slice(0, 5).every(x => x.querySelector('img')), 'empty places on the screen'); const row = bar().querySelector('.row'); for (let i = 0; i < 4; i++) { row.scrollLeft = 1e5; row.dispatchEvent(new Event('scroll')); await wait(900); } await until(() => read > first + 20, 'nothing more while scrolling'); check(read < 90, 'too many: ' + read); btn().click();
  // measured on the phone on 30 December: some favourites are decrypted for ever; the others do not wait for them and leave no empty places
  favs = Array.from({ length: 30 }, (_, i) => { const s = sticker('q' + i); if (i < 8) s.downloadMedia = () => new Promise(() => {}); return { id: s.filehash, sticker: s }; });
  btn().click(); const said = bar().textContent; await wait(3600); check(tiles().length > 5 && tiles().every(x => x.querySelector('img')) && !/Wczytuję/.test(bar().textContent), 'slow ones hold the rest: ' + tiles().length); check(/Wczytuję/.test(said), 'nothing says that it is loading'); btn().click();
  // sent the wrong one on the phone: a late sticker came in on the left and moved the row under the finger
  let late = null; favs = Array.from({ length: 6 }, (_, i) => { const s = sticker('z' + i), real = s.downloadMedia; if (!i) s.downloadMedia = () => { late ||= setTimeout(real, 2500); }; return { id: s.filehash, sticker: s }; });
  btn().click(); await wait(1500); const firstOne = tiles()[0], at = firstOne.getBoundingClientRect().left; check(tiles().length === 5, 'five are ready: ' + tiles().length); await wait(3000);
  check(tiles().length === 6 && tiles()[0] === firstOne && firstOne.getBoundingClientRect().left === at, 'the row moves under the finger'); btn().click();
  delete mods.WAWebFavoriteStickerCollection; btn().click(); check(/zmienił budowę/.test(bar().textContent), 'no explanation'); check(sent.length === 1, 'sent');`
});
