import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pageTest } from './page-test.mjs';

// Everything from one chat, by month. Reads only, never shows view-once messages, leads back to the message.
const source = readFileSync(process.env.GALLERY_PLUGIN || new URL('../plugins/chat-gallery.js', import.meta.url), 'utf8');
assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|innerHTML/.test(source));
pageTest({
  name: 'Chat gallery: pictures, voice, links and files by month, older ones on demand, preview, way back to the message.',
  setup: `
  window.toasts = []; window.jumps = []; window.esc = 0; window.WAk = { toast: t => toasts.push(t), setOverlayOpen() {} }; window.__wakHandleBack = () => 'page'; window.__wakEscape = m => { esc++; m.remove(); };
  const png64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', png = new Blob([Uint8Array.from(atob(png64), c => c.charCodeAt(0))], { type: 'image/png' });
  const at = (y, m, d) => new Date(y, m - 1, d, 12).getTime() / 1000; let nr = 0, downloads = 0;
  const msg = (type, t, more = {}) => ({ id: { _serialized: 'id' + ++nr, fromMe: nr % 2 === 0 }, type, t, body: '', downloadMedia: async function () { downloads++; this.mediaData = { mediaBlob: { forceToBlob: () => png } }; }, ...more });
  const set = (first, pages, flag, load) => { const all = { items: [], toArray() { return this.items; }, [flag]: true }; let n = 0; all[load] = async () => { all.items = [...(n ? pages[n - 1] || [] : first), ...all.items]; if (++n > pages.length) all[flag] = false; }; return all; };
  const pics = Array.from({ length: 30 }, (_, i) => msg(i % 5 ? 'image' : 'video', at(2026, 12, 28) - i * 3600, { body: png64, duration: 65 }));
  const media = set([...pics, msg('image', at(2026, 12, 20), { isViewOnce: true, body: png64 })], [[msg('image', at(2026, 11, 3), { body: png64 })], [msg('image', at(2025, 1, 9), { body: png64 })]], 'hasMediaBefore', 'queryMedia');
  const links = set([msg('chat', at(2026, 12, 1), { body: 'Zobacz https://example.com/a?b=1, fajne', title: 'Tytuł' }), msg('chat', at(2026, 12, 2), { body: 'javascript:alert(1) ftp://x' })], [], 'hasLinkBefore', 'queryLinks');
  const docs = set([msg('document', at(2026, 10, 1), { filename: 'umowa.pdf', size: 2411724 })], [], 'hasDocBefore', 'queryDocs');
  const old = [msg('ptt', at(2026, 9, 5), { duration: 12 }), msg('chat', at(2026, 9, 4))];
  const chat = { id: { _serialized: '1@c.us' }, formattedTitle: 'Ola K.', getMediaMsgs: () => media, getLinkMsgs: () => links, getDocMsgs: () => docs, msgs: { getModelsArray: () => [msg('chat', at(2026, 12, 5)), msg('ptt', at(2026, 12, 6), { duration: 7 })] } };
  let active = chat; const mods = { WAWebCollections: { Chat: { getActive: () => active } }, WAWebDBMessageFindLocal: { msgFindByDirection: async o => ({ messages: old }) }, WAWebMsgCollection: { MsgCollection: { processMultipleMessages: async (c, list, how) => { if (c !== undefined || how.add !== 'search') throw Error('would change the open chat'); return list; } } },
    WAWebCmd: { Cmd: { openChatAt: async o => jumps.push(o) } }, WAWebChatMessageSearch: { getSearchContext: o => ({ key: o.msgKey._serialized }) } };
  window.require = n => { if (!mods[n]) throw Error(n); return mods[n]; };
  document.body.insertAdjacentHTML('beforeend', '<div id="main"><header><span title="Ola">Ola</span><button id="dots">⋮</button></header></div>');
  $('#dots').onclick = () => { const m = document.createElement('div'); m.setAttribute('role', 'menu'); m.innerHTML = ['Informacje', 'Szukaj', 'Wybierz wiadomości', 'Motyw czatu', 'Zamknij czat'].map(t => '<div role="menuitem"><svg viewBox="0 0 1 1"><title>ic-x</title><path d=""/></svg><span>' + t + '</span></div>').join(''); setTimeout(() => document.body.append(m), 40); };`,
  plugins: [source],
  body: `
  const ui = () => $('#wak-chat-gallery')?.shadowRoot, q = s => ui().querySelector(s), all = s => [...ui().querySelectorAll(s)], tab = async t => { q('[data-tab="' + t + '"]').click(); await wait(400); };
  run(0); $('#dots').click(); await wait(200);
  const items = [...document.querySelectorAll('[role=menuitem]')].map(e => e.querySelector('span').textContent); check(items.join() === 'Informacje,Szukaj,Galeria czatu,Wybierz wiadomości,Motyw czatu,Zamknij czat', 'menu: ' + items);
  $('.wak-gal-item').click(); await wait(700); check(q('h2').textContent === 'Ola K.', 'title'); check(ui() && esc === 1 && !$('[role=menu]'), 'does not open from the menu');
  check(all('.pic').length >= 30 && !media.items.filter(m => m.isViewOnce).some(m => q('[data-gid="' + m.id._serialized + '"]')), 'pictures or a view-once one: ' + all('.pic').length);
  check(/^▶ 1:05$/.test(all('.pic')[0].textContent) && /grudzień 2026/i.test(q('h3').textContent), 'duration or month');
  q('.body').scrollTop = 1e6; q('.body').dispatchEvent(new Event('scroll')); await wait(600); q('[data-act=older]')?.click(); await wait(600);
  const months = all('[data-month]').map(b => b.textContent); check(months.join() === 'grudzień 2026,listopad 2026,styczeń 2025', 'months: ' + months);
  all('[data-month]')[1].click(); await wait(200); check(all('.pic').length === 1, 'filter: ' + all('.pic').length);
  q('.pic').click(); await until(() => q('.view .stage img')?.src.startsWith('blob:'), 'no real picture'); check(window.__wakHandleBack() === true && ui() && !q('.view'), 'back closes only the preview');
  await tab('voice'); check(all('.line').length === 2 && all('h3').length === 2, 'voice: ' + all('.line').length); q('[data-act=play]').click(); await until(() => q('audio'), 'no player');
  await tab('links'); check(all('.line').length === 1 && /example\\.com/.test(q('.line').textContent), 'links: ' + all('.line').length); let opened = ''; window.open = u => { opened = u; }; q('[data-act=open]').click(); check(opened === 'https://example.com/a?b=1', opened);
  await tab('docs'); check(/umowa\\.pdf/.test(q('.line').textContent) && /2,3 MB/.test(q('.line').textContent), 'files: ' + q('.line').textContent);
  q('[data-act=jump]').click(); await wait(50); check(!ui() && jumps.length === 1 && jumps[0].chat === chat && jumps[0].msgContext.key === docs.items[0].id._serialized, 'does not lead to the message');
  check(window.__wakHandleBack() === 'page', 'back'); active = null; __wakHubTools['chat-gallery.js'](); check(!ui() && /Otwórz rozmowę/.test(toasts.at(-1)), 'opens without a chat');
  active = { ...chat, getLinkMsgs: undefined }; __wakHubTools['chat-gallery.js'](); await wait(300); await tab('links'); check(/zmienił budowę/.test(q('.body').textContent), 'no explanation');`
});
