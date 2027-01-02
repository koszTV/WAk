import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

// Measured on the phone on 30 December: the first choice from the menu of a message after a start of WAk often failed. The menu of the page was
// there, but for 300-400 ms its entries had no size. WAk gave up after 220 ms and opened it again, which closed the first one.
const source = readFileSync(process.env.MSG_PLUGIN || new URL('../plugins/msg-actions.js', import.meta.url), 'utf8');
const HOOK = '  function executeWaMenuAction(msgEl, origTarget, matchList, opts = {}) {';
assert.ok(source.includes(HOOK));
const code = source.replace(HOOK, '  window.__act = (m, list) => executeWaMenuAction(m, m, list);\n' + HOOK).replaceAll('</script', '<\\/script');
const page = (slow, dead) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header></header><div role="row"><div data-id="A" id="m"><div class="copyable-text" data-pre-plain-text="[x]" style="width:200px;height:40px">Nowa<button id="arrow" aria-label="Menu kontekstowe" style="width:24px;height:24px"><span data-icon="down-context"><svg width="16" height="16"></svg></span></button></div></div></div>
<footer style="min-height:60px"><div contenteditable="true" role="textbox" id="box" style="height:40px">.</div></footer></div></div>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = id => document.getElementById(id);
let opened = 0, picked = 0;
const menu = () => { opened++; $('menu')?.remove(); if (${dead}) return; const d = document.createElement('div'); d.id = 'menu'; d.style.cssText = 'position:fixed;left:100px;top:200px;display:none'; d.innerHTML = '<div role="menu">' + ['Odpowiedz', 'Kopiuj', 'Przypnij'].map(t => '<button role="menuitem" style="display:block;width:160px;height:40px">' + t + '</button>').join('') + '</div>'; document.body.append(d);
  setTimeout(() => { d.style.display = 'block'; }, ${slow}); d.querySelectorAll('button')[2].onclick = () => { picked++; d.remove(); }; };
$('m').addEventListener('contextmenu', e => { e.preventDefault(); menu(); }); $('arrow').addEventListener('click', menu);
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(400); window.__act($('m'), ['przypnij']); await wait(3500);
  if (${dead}) check(document.body.textContent.includes('Nie udało się otworzyć opcji'), 'no word about a menu that never opens');
  else { check(picked === 1, 'chosen ' + picked + ' times'); check(opened === 1, 'opened ' + opened + ' times'); }
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
for (const [name, text] of [['quick', page(20, false)], ['slow', page(500, false)], ['never', page(0, true)]]) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-slow-menu-'));
  try {
    writeFileSync(join(dir, 'page.html'), text);
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860', '--virtual-time-budget=9000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
    assert.match(body, /data-result="pass"/, name + ' ' + body);
  } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
}
console.log('Menu of a message: a slow menu is waited for and opened once, a menu that never opens is reported.');
