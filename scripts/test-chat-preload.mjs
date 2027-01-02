import { readFileSync } from 'node:fs';
import { pageTest } from './page-test.mjs';

// WhatsApp Web loads a chat ahead when a mouse is over it. A phone has no mouse, so the first opening showed a spinner and then jumped.
const plugin = readFileSync(new URL('../plugins/chat-preload.js', import.meta.url), 'utf8');
pageTest({
  name: 'Chat preload: top chats one by one after the offline messages, a touched one at once, no channels, names only when unique OK.',
  html: '<div id="pane-side" style="height:300px;overflow:auto"><div style="height:2000px"></div></div>',
  setup: `
    window.requestIdleCallback = f => setTimeout(f, 5); // a headless browser hardly ever reports a free moment
    const loaded = [], when = [], Cmd = { isOfflineDeliveryEnd: false };
    const chat = (n, server = 'c.us', more = {}) => ({ id: { server }, formattedTitle: n, t: 1000 - Number(n.replace(/\\D/g, '') || 0), msgs: [], ...more });
    const all = Array.from({ length: 40 }, (_, i) => chat('Czat ' + i));
    all.unshift(chat('Kanał', 'newsletter', { t: 9999 }), chat('Archiwum', 'c.us', { t: 9998, archive: true }));
    all.push(chat('Dwa razy', 'c.us', { t: 1 }), chat('Dwa razy', 'c.us', { t: 1 }));
    window.require = n => ({ WAWebCmd: { Cmd }, WAWebChatCollection: { ChatCollection: { getModelsArray: () => all } },
      WAWebPreloadChatMessagesJob: { preloadChatMessages: async c => { loaded.push(c.formattedTitle); when.push(performance.now()); if (c.formattedTitle === 'Czat 2') throw Error('no'); } } })[n];
    const show = names => { $('#pane-side').firstChild.innerHTML = names.map(n => '<div role="listitem"><span title="' + n + '">' + n + '</span></div>').join(''); };
    const touch = n => $('[title="' + n + '"]').dispatchEvent(new Event('touchstart', { bubbles: true }));
  `,
  plugins: [plugin],
  body: `
    show(['Czat 0', 'Czat 1', 'Czat 20', 'Dwa razy']);
    run(0); await wait(5000);
    check(!loaded.length, 'started before the offline messages came');
    touch('Czat 0'); check(!loaded.length, 'a touch started it too early');
    Cmd.isOfflineDeliveryEnd = true; await wait(12000);
    check(loaded.slice(0, 14).join() === Array.from({ length: 14 }, (_, i) => 'Czat ' + i).join(), 'not the newest first: ' + loaded);
    check(loaded.length === 15 && loaded[14] === 'Czat 20', 'the visible ones: ' + loaded);
    check(when.every((t, i) => !i || t - when[i - 1] >= 200), 'all at once');
    show(['Czat 30', 'Czat 31', 'Dwa razy']); touch('Czat 30');
    check(loaded.at(-1) === 'Czat 30', 'the touched one is not loaded at once');
    touch('Dwa razy'); touch('Czat 30'); check(loaded.length === 16, 'a doubtful name or the same chat twice');
    $('#pane-side').dispatchEvent(new Event('scroll')); await wait(4000);
    check(loaded.at(-1) === 'Czat 31' && loaded.length === 17, 'scrolled to: ' + loaded);
    window.require = () => { throw Error('changed'); }; touch('Czat 31');
  `,
});
