import { readFileSync } from 'node:fs';
import { pageTest } from './page-test.mjs';

// Measured on the phone on 30 December: a tap on "Discard" went through the question to the photo below, WhatsApp took it for a tap beside
// the question, and nobody could leave the photo without closing the app.
const plugin = readFileSync(process.env.VIDEO_PLUGIN || new URL('../plugins/video-send-fix.js', import.meta.url), 'utf8');
const mobile = readFileSync(process.env.MOBILE_PLUGIN || new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8');
pageTest({
  name: 'Discard media: the question above a photo gets the taps, "Discard" leaves the photo, Back closes only the question.',
  html: `<style>#app>div{display:flex;height:100vh}.ws{display:flex;flex:1}.col{flex:1}#main{display:flex;flex-direction:column;height:100%}#msgs{flex:1}footer{height:62px}.ov{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center}.ov>.back{position:absolute;inset:0;border:0;background:rgba(0,0,0,.5)}</style>
    <div id="app"><div><div class="ws"><div class="col"><div id="side"></div></div><div class="col"><div id="main"><header><button>Ola</button></header><div id="msgs"><div role="row">wiadomość</div></div><footer><div contenteditable="true" role="textbox"></div></footer></div></div></div></div></div><div id="layers"></div>`,
  setup: `root.className = 'wak-v62 wak-mode-chat'; Object.defineProperty(window, 'innerWidth', { value: 384 });
    // Like WhatsApp: a question listens only to key code 27, and any other Escape goes past it and closes the chat.
    window.stayed = 0; window.left = 0;
    window.addEventListener('keydown', e => { const o = document.querySelector('.ov'); if (e.keyCode === 27 && o) { e.stopPropagation(); stayed++; o.remove(); } }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') left++; });`,
  plugins: [mobile, plugin],
  body: `
    const editor = document.createElement('div'); editor.id = 'ed'; editor.style.cssText = 'position:fixed;left:0;top:0;width:384px;height:750px;background:#111';
    editor.innerHTML = '<button id="x" aria-label="Zamknij" style="position:absolute;left:10px;top:10px;width:40px;height:40px"><span data-icon="x"></span></button><span data-icon="crop"></span>' +
      '<img id="photo" style="position:absolute;left:20px;top:150px;width:340px;height:420px" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22340%22 height=%22420%22/%3E">' +
      '<div contenteditable="true" role="textbox" style="position:absolute;left:40px;top:640px;width:200px;height:30px"></div>' +
      '<button id="send" aria-label="Wyślij" style="position:absolute;left:310px;top:680px;width:56px;height:56px"><span data-icon="send">s</span></button>';
    document.body.append(editor); run(0); run(1); await wait(900); $('#main header button').click(); await wait(900);
    check(root.classList.contains('wak-vsf-open'), 'the photo before sending is not recognised: ' + root.className);
    let discarded = 0;
    const ask = async () => {
      const o = document.createElement('div'); o.className = 'ov'; o.setAttribute('data-wds-dialog-overlay', 'true');
      o.innerHTML = '<button class="back" aria-hidden="true"></button><div data-wds-dialog-content="true" style="position:relative;background:#222"><div role="alertdialog" aria-modal="true" style="width:300px;height:220px"><button id="yes" style="display:block;width:260px;height:44px;margin:90px 20px 0">Odrzuć</button><button id="no" style="display:block;width:260px;height:44px;margin:4px 20px">Anuluj</button></div></div>';
      o.querySelector('#yes').onclick = () => { discarded++; o.remove(); };
      $('#layers').append(o); o.querySelector('#no').focus(); await wait(900); return o;
    };
    const at = q => { const r = $(q).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    await ask(); check(at('#yes') === $('#yes'), 'the tap goes through to ' + (at('#yes')?.id || at('#yes')?.tagName)); check(at('#x')?.className === 'back', 'the cross under the question can be tapped');
    at('#yes').click(); check(discarded === 1, 'Discard does nothing');
    await wait(300); check(at('#x').closest('#x'), 'the cross does not work after the question');
    await ask(); check(window.__wakHandleBack() === true && stayed === 1 && !left && $('#ed').isConnected, 'Back above a photo: ' + [stayed, left]);
    $('#ed').remove(); await wait(900); await ask();
    check(window.__wakHandleBack() === true && stayed === 2 && !left, 'Back in a chat: ' + [stayed, left]);
  `,
});
