import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// A phone recording of 1.2.1: after a swipe the keyboard opened, closed and opened again, because the quote
// slides in slowly, WAk took it for a failure after 95 ms and answered a second time through the menu.
const source = readFileSync(new URL('../plugins/msg-actions.js', import.meta.url), 'utf8');
const HOOK = '  function runReplyAction(msgEl, origTarget) {';
assert.ok(source.includes(HOOK));
const code = source.replace(HOOK, '  window.__reply = (m, t) => runReplyAction(m, t);\n' + HOOK).replaceAll('</script', '<\\/script');
const page = (delay, steal) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header></header><div role="row"><div data-id="false_1@c.us_A" id="m"><div class="message-in"><div class="copyable-text" data-pre-plain-text="[x]">Cześć</div></div></div></div>
<footer style="min-height:60px"><div id="quote"></div><div contenteditable="true" role="textbox" id="box" style="height:40px">.</div></footer></div></div><button id="other">x</button>
<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = id => document.getElementById(id);
let calls = 0, menus = 0, gone = 0, log = [];
const chat = { id: '1@c.us' }, msg = { id: { _serialized: 'false_1@c.us_A' }, type: 'chat', t: 1, chat };
const quote = () => { $('quote').innerHTML = '<div style="height:60px">Cześć <button aria-label="Anuluj" style="width:30px;height:30px"></button></div>'; };
const mods = { WAWebReplyMsgAction: { setQuotedMsg() { calls++; setTimeout(quote, ${delay}); setTimeout(() => $('box').focus(), 60); ${steal ? "setTimeout(() => $('other').focus(), 260);" : ''} } }, WAWebMsgCollection: { MsgCollection: { get: () => msg } } };
window.require = n => n === '__debug' ? { modulesMap: Object.fromEntries(Object.keys(mods).map(k => [k, { exports: mods[k] }])) } : mods[n];
for (const n of ['contextmenu', 'mouseover', 'click']) $('m').addEventListener(n, () => menus++, true);
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
(async () => { try {
  check(!window.failed, window.failed); await wait(400);
  // Android hides the keyboard only when the field stays without focus for a moment.
  let away = 0, was = false;
  setInterval(() => { const on = document.activeElement === $('box'); if (on) { was = true; away = 0; } else if (was && ++away === 4) gone++; }, 10);
  window.__reply($('m'), $('m')); await wait(3000);
  check(calls === 1, 'answered ' + calls + ' times'); check(menus === 0, 'the menu was opened as well: ' + menus);
  check(document.activeElement === $('box') && gone === 0, 'keyboard closed ' + gone + ' times');
  $('other').focus(); await wait(300); check(document.activeElement === $('other'), 'the field keeps the focus for ever');
  // a touch ends the guard at once
  $('quote').innerHTML = ''; window.__reply($('m'), $('m')); await wait(${delay} + 150); window.dispatchEvent(new Event('pointerdown')); $('other').focus(); await wait(400); check(document.activeElement === $('other'), 'taken back after a touch');
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } })();
</script></body></html>`;
const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
for (const [delay, steal] of [[20, false], [450, false], [450, true]]) {
  const dir = mkdtempSync(join(tmpdir(), 'wak-reply-'));
  try {
    writeFileSync(join(dir, 'page.html'), page(delay, steal));
    const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--window-size=500,860',
      '--virtual-time-budget=20000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + join(dir, 'page.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    const body = (/<body[^>]*>/.exec(res.stdout || '') || ['no page'])[0];
    assert.match(body, /data-result="pass"/, delay + '/' + steal + ' ' + body);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
console.log('Reply: answered once, the keyboard stays open while the quote slides in, a touch ends the guard.');
