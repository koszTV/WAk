import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';

// Phone screenshot of 28 December: the typing bubble (three dots) kept WhatsApp's colour, corners and desktop margin,
// and the "Ty" colour in quotes could not be changed. How WhatsApp builds them is not known, so several builds are tried. Mock page only.
const plugin = readFileSync(new URL('../plugins/theme-studio.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const tail = named => `<span ${named ? 'data-icon="tail-in"' : ''} style="position:absolute;left:-8px;top:0;width:8px;height:13px;display:block"><svg width="8" height="13" style="display:block"><path fill="#242625" d="M0 0h8v13z"/></svg></span>`;
const dots = '<span class="d"></span><span class="d"></span><span class="d"></span>';
const typing = {
  sibling: `<div id="T"><div style="padding:0 63px"><div class="bub" style="position:relative;background:#242625;border-radius:7.5px;width:40px;height:32px">${tail(true)}<svg width="24" height="8"><circle r="3" cx="4" cy="4"/></svg></div></div></div>`,
  row: `<div id="T" role="row"><div style="margin:0 63px"><div style="position:relative;width:40px">${tail(false)}<div class="bub" style="background:#242625;border-radius:7.5px;width:40px;height:32px">${dots}</div></div></div></div>`,
  pseudo: `<div id="T"><div style="padding-left:63px"><div class="bub ps" style="position:relative;width:44px;height:30px">${dots}</div></div></div>`,
  growing: `<div id="T"><div style="padding:0 63px"><div class="bub" style="background:#242625;width:40px;height:0;overflow:hidden">${dots}</div></div></div>`,
  avatar: `<div id="T"><div style="padding:0 63px;display:flex"><img width="28" height="28" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA="><div class="bub" style="background:#242625;width:40px;height:32px">${dots}</div></div></div>`
};
const quotes = {
  edge: '<div role="button" class="box" style="border-left:4px solid #dba686;padding:4px 8px"><div style="color:#dba686"><span class="n">Ty</span></div><div><span class="quoted-mention">Zobacz</span></div></div>',
  bar: '<div role="button" class="box" style="display:flex;background:#2c2a2b"><span class="bar" style="width:4px;height:44px;background:#dba686"></span><div><div style="color:#dba686"><span class="n">Ty</span></div><span class="quoted-mention">Zobacz</span></div></div>',
  pseudo: '<div role="button" class="box qp" style="position:relative;padding:4px 10px;height:40px"><span class="n" style="color:#dba686">You</span><div class="quoted-mention">Zobacz</div></div>'
};
const msg = (id, side, inner) => `<div role="row"><div data-id="${id}" class="message-${side}" style="padding:2px 8px"><div style="background:#363533;border-radius:7.5px;width:230px;padding:6px" id="b_${id}">${inner}<div data-pre-plain-text="x"><span class="selectable-text">Treść</span></div></div></div></div>`;
const html = `<!doctype html><html class="wak-v62 wak-mode-chat dark"><head><meta charset="utf-8"><style>body{margin:0}*{box-sizing:border-box}.d{display:inline-block;width:5px;height:5px;margin:12px 2px;border-radius:50%;background:#8596a0}
.ps::before{content:"";position:absolute;inset:0;background:#242625}.qp::before{content:"";position:absolute;left:0;top:0;width:4px;height:100%;background:#dba686}#main{width:384px;height:760px}</style></head><body>
<div id="app"><div id="main"><header>x</header><div id="mid"><div role="application" id="list">${msg('m1', 'in', '')}
${Object.entries(quotes).map(([k, v]) => msg('q_' + k, 'in', v)).join('')}
${msg('other', 'in', quotes.edge.replace('Ty', 'Ola').replaceAll('#dba686', '#53bdeb'))}
<div role="row"><div data-id="word" class="message-in" style="padding:2px 8px"><div style="background:#363533;width:230px;padding:6px;border-left:4px solid red" id="b_word"><div data-pre-plain-text="x"><span class="selectable-text"><span class="n">Ty</span></span></div></div></div></div>
${msg('last', 'out', '')}</div>
<div id="slot"></div><div id="down"><button style="margin-left:330px;width:42px;height:42px;background:#333"><svg width="20" height="20"></svg></button></div>
<div id="spin"><div style="width:40px;height:40px;margin:0 auto;background:#333"><svg width="20" height="20"></svg></div></div></div>
<footer><div contenteditable="true">pole</div></footer></div></div>
<script>const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), css = (el, p, ps) => getComputedStyle(el, ps)[p];
window.WAk = { toast() {}, hubTools: () => true };
const T = ${JSON.stringify(typing)}, KEY = 'wak_theme_studio_v1', BASE = { in: '#363533', out: '#000000', radius: 24 };
localStorage.setItem(KEY, JSON.stringify({ v: 1, theme: START, saved: [], chats: {} }));</script>
<script>try { ${plugin} } catch (e) { window.failed = e.message; }</script>
<script>(async () => { try {
  check(!window.failed, window.failed); await wait(300);
  const put = async h => { $('#slot').innerHTML = h; await wait(60); return $('#slot .bub'); }, until = async f => { for (let i = 0; i < 60 && !f(); i++) await wait(50); };
  for (const [name, h] of Object.entries(T)) {
    const bub = await put(h);
    if (name === 'growing') { check(!bub.dataset.wakThB, 'marked before it has a size'); bub.style.height = '32px'; await wait(500); }
    await until(() => 'wakThB' in bub.dataset); const left = Math.round(bub.getBoundingClientRect().left);
    check(left === (name === 'avatar' ? 36 : 8), name + ': typing bubble is not at the edge: ' + left);
    if (!THEMED) continue;
    check((name === 'pseudo' ? css(bub, 'backgroundColor', '::before') : css(bub, 'backgroundColor')) === 'rgb(54, 53, 51)', name + ': colour ' + css(bub, 'backgroundColor'));
    check(css(bub, 'borderBottomLeftRadius') === '24px', name + ': corners'); const p = $('#slot path'); if (p) check(css(p, 'fill') === 'rgb(54, 53, 51)' && css(bub, 'borderTopLeftRadius') === '0px', name + ': tail');
    // The same bubble goes and comes back.
    await put(''); const next = await put(T.sibling); await until(() => next.dataset.wakThB); check(css(next, 'backgroundColor') === 'rgb(54, 53, 51)', name + ': second time');
  }
  await put(''); await wait(1100);
  check(!document.querySelector('#down [data-wak-th-b], #spin [data-wak-th-b], #down[data-wak-th-typing-row], #spin[data-wak-th-typing-row]'), 'scroll button or spinner taken for a bubble');
  await put('<div style="padding:0 63px"><div class="bub" style="background:#242625;width:90px;height:30px">Dzisiaj</div></div>'); await wait(1100); check(!$('#slot .bub').dataset.wakThTyping, 'a label with text taken for typing');
  const colour = 'rgb(219, 166, 134)', mine = QUOTE || colour; if (QUOTE) await until(() => $('#b_q_edge [data-wak-th-q]'));
  check(css($('#b_q_edge .n'), 'color') === mine && css($('#b_q_edge .box'), 'borderLeftColor') === mine, 'quote with an edge ' + css($('#b_q_edge .n'), 'color'));
  check(css($('#b_q_bar .n'), 'color') === mine && css($('#b_q_bar .bar'), 'backgroundColor') === mine, 'quote with a bar');
  check(css($('#b_q_pseudo .n'), 'color') === mine && css($('#b_q_pseudo .box'), 'backgroundColor', '::before') === mine, 'quote with a pseudo bar');
  check(css($('#b_other .box'), 'borderLeftColor') === 'rgb(83, 189, 235)' && css($('#b_word'), 'borderLeftColor') === 'rgb(255, 0, 0)' && css($('#b_word .n'), 'color') !== mine, 'foreign quote or a plain message changed');
  if (QUOTE) { // editor: own row in Bubbles, light brown among the colours, cancel restores
    window.__wakHubTools['theme-studio.js'](); const ui = document.getElementById('wak-theme-studio-host').shadowRoot, tap = q => { check(ui.querySelector(q), 'no control ' + q); ui.querySelector(q).click(); };
    tap('[data-tab=bubbles]'); check(css(ui.querySelector('.reply'), 'display') === 'block' && css(ui.querySelector('.cite'), 'borderLeftColor') === mine, 'quote missing in the preview');
    tap('[data-color=quote]'); tap('[aria-label="Kolor #dba686"]'); check(css($('#b_q_edge .n'), 'color') === colour && css(ui.querySelector('.cite b'), 'color') === colour, 'light brown'); tap('[data-act=cancel]'); check(css($('#b_q_edge .n'), 'color') === mine, 'cancel');
  }
  document.body.dataset.result = 'pass';
} catch (e) { document.body.dataset.result = 'fail'; document.body.dataset.reason = e.message; } fetch('/done'); })();</script><img src="/hold" style="position:absolute" alt=""></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-details-'));
try {
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  for (const [name, start, themed, quote] of [['theme', '{ ...BASE, quote: "#38bdf8" }', 'true', '"rgb(56, 189, 248)"'], ['theme without the quote colour', 'BASE', 'true', '""'], ['no theme', '{}', 'false', '""']]) {
    // Real time, because frames get lost in virtual time: the page stays "loading" until its test reports the end.
    const page = html.replaceAll('START', () => start).replaceAll('THEMED', () => themed).replaceAll('QUOTE', () => quote);
    let hold = null, done = false, out = '';
    const server = createServer((req, res) => {
      if (req.url === '/hold') { if (done) res.end(); else hold = res; return; }
      if (req.url === '/done') { done = true; res.end(); hold?.end(); return; }
      res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(req.url === '/' ? page : '');
    });
    await new Promise(ok => server.listen(0, '127.0.0.1', ok));
    const child = spawn(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--user-data-dir=' + join(dir, name.replaceAll(' ', '')), '--dump-dom', `http://127.0.0.1:${server.address().port}/`], { stdio: ['ignore', 'pipe', 'ignore'] });
    child.stdout.setEncoding('utf8').on('data', part => { out += part; });
    const limit = setTimeout(() => child.kill('SIGKILL'), 60000);
    await new Promise(ok => child.on('close', ok));
    clearTimeout(limit); server.close(); server.closeAllConnections();
    assert.match(out, /<body[^>]*data-result="pass"/, name + ': ' + (/<body[^>]*>/.exec(out) || ['no page'])[0]);
  }
  console.log('Chat details: typing bubble in five builds has the theme, tail and margin of other bubbles; "Ty" in quotes has its own colour, foreign quotes, buttons and plain text untouched.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
