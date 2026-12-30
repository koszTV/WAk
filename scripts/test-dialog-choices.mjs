import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// Seen on the phone on 30 December in "how long should the message be pinned": the circles were 4 px wide bars. Their size at WhatsApp is only a minimum.
const plugin = readFileSync(process.env.MOBILE_PLUGIN || new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const modal = readFileSync(process.env.MODAL_PLUGIN || new URL('../plugins/modal-fix.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script'); // has the same rule for its own windows
const ring = 'display:flex;min-width:22px;min-height:22px;border:2px solid #888;border-radius:50%;box-sizing:border-box';
const row = (id, control, inside) => `<div style="display:flex"><div style="position:relative;display:flex;justify-content:center;width:26px">${inside ? '' : `<div id="${id}" style="${ring};align-items:center;justify-content:center"><div id="dot" style="min-width:10px;min-height:10px;border-radius:50%;background:#2c6"></div></div>`}${control}</div><span>7 dni</span></div>`;
const page = `<!doctype html><html><head><meta charset="utf-8"></head><body><div id="app"><div><div id="side"></div><div id="main"></div></div></div>
<div data-animate-modal-backdrop="true"><div data-animate-modal-popup="true"><p>Jak długo?</p>
${row('a', '<input type="radio" style="position:absolute;opacity:0;width:26px;height:26px">')}
${row('b', `<button role="radio" style="padding:0;display:flex"><div id="b" style="${ring}"></div></button>`, true)}
<div id="wide" style="min-width:900px">szeroki element</div></div></div>
<script>try{${plugin}}catch(e){window.failed=e.message}</script><script>try{${modal}}catch(e){window.failed=e.message}</script><script>
setTimeout(() => { const bad = []; if (!document.querySelector('[data-wak-mod-popup]')) bad.push('modal-fix does not see the window'); if (window.failed) bad.push(window.failed); for (const id of ['a', 'b']) { const r = document.getElementById(id).getBoundingClientRect(); if (Math.abs(r.width - r.height) > 1 || r.width < 20) bad.push(id + ' ' + r.width + 'x' + r.height); }
if (document.getElementById('dot').getBoundingClientRect().width < 9) bad.push('no dot in the chosen circle');
if (document.getElementById('wide').getBoundingClientRect().width > innerWidth) bad.push('a wide element sticks out'); // Back while messages are being chosen ends the choosing and does not leave the chat.
document.querySelector('[data-animate-modal-backdrop]').remove(); let ended = 0; const main = document.getElementById('main'); main.innerHTML = '<div role="row"><div data-id="A">x</div></div><footer style="position:fixed;left:0;right:0;bottom:0;height:50px"><button aria-label="Anuluj wybór" id="end">x</button><span style="display:inline-block;height:24px">Wybrano 1</span><button aria-label="Usuń">u</button></footer>';
document.getElementById('end').onclick = () => { ended++; main.querySelector('footer').remove(); };
setTimeout(() => { window.__wakHandleBack(); if (ended !== 1) bad.push('Back does not end choosing messages'); document.body.setAttribute('data-result', bad.join(', ') || 'pass'); }, 1500); }, 800);
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
const dir = mkdtempSync(join(tmpdir(), 'wak-dialog-'));
try {
  writeFileSync(join(dir, 'page.html'), page);
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=7000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(res.stdout) || ['no page'])[0]);
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log('Dialogs: circles and boxes to choose from keep their shape, wide elements still fit the screen; Back ends choosing messages.');
