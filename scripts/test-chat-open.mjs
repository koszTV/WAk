import { readFileSync } from 'node:fs';
import { pageTest } from './page-test.mjs';

// Measured on the phone on 2 January: on the way into a chat every frame of a message measured itself between two paintings (18 layouts of 2 ms),
// and the screen was laid out once in vain before the movement started.
const from = (name, env) => readFileSync(process.env[env] || new URL('../plugins/' + name, import.meta.url), 'utf8');
pageTest({
  name: 'Frames of messages: all measured first, then painted OK.',
  html: `<style>.b{background:rgb(36,38,38);border-radius:7.5px;width:150px;height:36px}</style><div id="app"><div id="main" style="height:800px;display:flex;flex-direction:column"><header>x</header><div id="list" style="flex:1;overflow-y:auto;min-height:0"></div><footer><div contenteditable="true"></div></footer></div></div>`,
  setup: `
    root.className = 'wak-v62 dark wak-mode-chat'; localStorage.setItem('wak_theme_studio_v1', '{"theme":{"in":"#112233","inFrame":"cloud"}}'); window.WAk = { toast() {}, hubTools: () => true };
    $('#list').innerHTML = Array.from({ length: 16 }, (_, i) => '<div class="message-in" role="row" data-id="x' + i + '"><div class="b"><span class="selectable-text">x' + i + '</span></div></div>').join('');
    let wrote = false, again = 0, painted = 0;
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'), set = CSSStyleDeclaration.prototype.setProperty;
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { ...width, get() { if (wrote && this.matches('[data-wak-th-b]')) { again++; wrote = false; } return width.get.call(this); } });
    CSSStyleDeclaration.prototype.setProperty = function (name, ...a) { if (name === '--wak-fr') { wrote = true; painted++; } return set.call(this, name, ...a); };
  `,
  plugins: [from('theme-studio.js', 'THEME_PLUGIN')],
  body: `run(0); await until(() => painted >= 14, 'no frames'); await wait(500);
    check(document.querySelectorAll('#main [data-wak-th-b]').length === 16, 'bubbles'); check(again <= 4, 'the page is laid out again between paintings: ' + again + ' of ' + painted);`,
});
pageTest({
  name: 'Opening a chat: the movement starts without a layout of the screen before it, and happens once OK.',
  html: `<style>#app>div,.ws{display:flex;height:800px;flex:1}.rail{width:64px}.col{height:100%;flex:0 0 40%}.r{flex:1}</style><div id="app"><div><header class="rail"><button aria-label="Czaty" aria-selected="true"><span data-icon="chats"></span></button><button aria-label="Połączenia"><span data-icon="calls"></span></button><button aria-label="Ustawienia"><span data-icon="settings"></span></button></header>
    <div class="ws"><div class="col"><div id="side"><div id="pane-side"><div role="listitem"><span title="Ola">Ola</span></div><div role="listitem"><span title="Ewa">Ewa</span></div></div></div></div></div></div></div>`,
  setup: `
    window.WAk = { toast() {}, setOverlayOpen() {}, hubTools: () => true };
    const chat = n => { const d = document.createElement('div'); d.className = 'col r'; d.innerHTML = '<div id="main"><header><div role="button"><span title="' + n + '">' + n + '</span></div></header><div role="application"><div role="row"><div data-id="A">Hej</div></div></div><footer><div contenteditable="true" role="textbox"></div></footer></div>'; return d; };
    let laid = -1, runs = [], find = document.querySelector;
    document.querySelector = function (q) { if (q === '#app' && laid >= 0) laid++; return find.call(document, q); };
    window.__wakSmooth = { run(kind, change) { runs.push(kind + laid); laid = -1; setTimeout(change, 20); return true; } };
    const open = async n => { const old = find.call(document, '.r'); find.call(document, '[title="' + n + '"]').click(); await wait(20); laid = 0; old?.remove(); find.call(document, '.ws').append(chat(n)); await wait(700); };
  `,
  plugins: [from('mobile-view-v68.js', 'MOBILE_PLUGIN')],
  body: `run(0); await wait(1500); check(root.classList.contains('wak-mode-list'), 'list');
    await open('Ola'); check(root.classList.contains('wak-mode-chat'), 'not opened ' + runs); check(runs.length === 1, 'first: ' + runs); // the columns are not known yet, so the layout before it is right
    window.__wakHandleBack(); await wait(1500); check(root.classList.contains('wak-mode-list'), 'back'); runs = [];
    await open('Ewa'); check(root.classList.contains('wak-mode-chat'), 'second not opened ' + runs); check(runs.join() === 'in0', 'second: ' + runs);`,
});
