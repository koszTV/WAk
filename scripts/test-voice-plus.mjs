import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Real audio playback in a mock chat. The page's players are not attached to the document,
// as a web app may do. No WhatsApp session, no real recordings.
const source = readFileSync(new URL('../plugins/voice-plus.js', import.meta.url), 'utf8');
const entry = JSON.parse(readFileSync(new URL('../plugins/List.json', import.meta.url), 'utf8')).find(p => p.file === 'voice-plus.js');
assert.ok(entry.optional && entry.tool);
assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|saveBase64File|MediaRecorder|captureStream|createMediaElementSource|https?:\/\/(?!www\.w3\.org)/.test(source), 'Voice+ must not save or send recordings');
assert.deepEqual(source.match(/.*fetch\(.*/g).map(l => l.trim().slice(0, 70)), ['if (item.src.startsWith("blob:")) try { return await (await fetch(item'], 'only a recording already in the page may be read');
const code = source.replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0"><div id="app"><div id="main"><header style="height:60px">Ola</header><div id="scroll" style="height:300px;overflow-y:auto"><div id="list"></div></div><footer style="position:fixed;bottom:0;height:60px;width:100%"><div contenteditable="true" id="box">x</div></footer></div></div>
<script>
const scroll = document.getElementById('scroll'), wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); };
const until = async (fn, why, ms = 6000) => { const end = performance.now() + ms; while (performance.now() < end) { if (fn()) return; await wait(30); } throw Error(why); };
function wav(seconds) { const n = 8000 * seconds, b = new DataView(new ArrayBuffer(44 + n)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); b.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); s(36, 'data'); b.setUint32(40, n, true);
  for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); return URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); }
const audio = {}, delay = {};
function voice(id, seconds, once) { const d = document.createElement('div'); d.setAttribute('role', 'row'); d.innerHTML = '<div data-id="' + id + '"><button class="pp"><span data-icon="audio-play">p</span></button><button class="sp">1x</button>' + (once ? '<span data-icon="view-once-1"></span>' : '') + '</div>'; list.append(d);
  const a = audio[id] = new Audio(wav(seconds)), i = d.querySelector('[data-icon]');
  a.addEventListener('play', () => i.setAttribute('data-icon', 'audio-pause')); a.addEventListener('pause', () => i.setAttribute('data-icon', 'audio-play'));
  d.querySelector('.pp').onclick = () => { if (a.paused) setTimeout(() => { a.playbackRate = 1; a.play(); }, delay[id] || 0); else a.pause(); };
  d.querySelector('.sp').onclick = () => { a.playbackRate = 1.5; }; return d; }
const KEY = 'wak_voice_plus_v1', stored = () => JSON.parse(localStorage.getItem(KEY) || '{}');
localStorage.setItem(KEY, '{"speed":99,"resume":"x","at":{"bad id":[5,1],"abcdef1":["x",2]}}');
window.toasts = []; window.WAk = { toast: t => toasts.push(t) };
</script><script>try{${code}}catch(e){window.failed=e.message}</script><script>
const ui = () => document.getElementById('wak-voice-plus')?.shadowRoot, q = s => ui()?.querySelector(s), near = (a, b, d = 0.7) => Math.abs(a - b) < d;
const press = id => document.querySelector('[data-id="' + id + '"] .pp').click();
(async () => { try {
  check(!window.failed, window.failed); check(!ui(), 'bar without a voice message');
  const ding = new Audio(wav(1)); await ding.play(); await wait(200); check(!ui(), 'notification sound recognised as a voice message');
  voice('false_1@c.us_A', 40); voice('false_1@c.us_B', 30); voice('false_1@c.us_C', 30, true); voice('false_1@c.us_D', 1); voice('false_1@c.us_E', 30);
  const A = audio['false_1@c.us_A'], B = audio['false_1@c.us_B'];
  press('false_1@c.us_A'); await until(() => ui() && !A.paused, 'bar not shown'); check(A.playbackRate === 1, 'speed changed without being asked');
  await until(() => A.currentTime > 0.1, 'not playing');
  let t = A.currentTime; q('[data-jump="10"]').click(); check(near(A.currentTime, t + 10), '+10'); q('[data-jump="5"]').click(); check(near(A.currentTime, t + 15), '+5');
  q('[data-jump="-5"]').click(); check(near(A.currentTime, t + 10), '-5'); q('[data-jump="-10"]').click(); q('[data-jump="-10"]').click(); check(A.currentTime < 0.5, 'below zero');
  box.focus(); const md = new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true }); q('[data-jump="5"]').dispatchEvent(md); check(md.defaultPrevented, 'bar takes the cursor from the message box');
  q('[data-act=speed]').click(); q('[data-speed="3"]').click(); check(A.playbackRate === 3 && A.preservesPitch && stored().speed === 3, 'speed 3');
  A.playbackRate = 1; await until(() => A.playbackRate === 3, 'page reset the speed'); q('[data-speed="0.5"]').click(); check(A.playbackRate === 0.5, 'speed 0.5');
  await wait(100); document.querySelector('[data-id="false_1@c.us_A"] .sp').click(); await wait(200); check(A.playbackRate === 1.5 && stored().speed === 1.5, "WhatsApp's own speed button ignored");
  q('[data-act=done]').click();
  q('[data-jump="10"]').click(); q('[data-jump="10"]').click(); q('.main').click(); await until(() => A.paused, 'pause'); await wait(150); const left = A.currentTime;
  const keys = Object.keys(stored().at); check(keys.length === 1 && /^[a-z0-9]+$/.test(keys[0]) && !localStorage.getItem(KEY).includes('c.us') && !localStorage.getItem(KEY).includes('bad'), 'place not stored under a digest');
  // another message, then back: new player, same message
  press('false_1@c.us_B'); await until(() => !B.paused && B.playbackRate === 1.5, 'speed not kept for the next message'); B.pause();
  const old = A.src; A.currentTime = 0; await wait(200); press('false_1@c.us_A'); await until(() => near(A.currentTime, left - 1, 1.2), 'not resumed: ' + A.currentTime + ' / ' + left);
  check(!q('.note').hidden && q('.note').textContent.includes('Wznowiono'), 'no note about resuming'); q('[data-act=begin]').click(); check(A.currentTime < 0.6, 'from the beginning');
  A.pause(); await wait(100);
  // slow download
  delay['false_1@c.us_E'] = 3200; press('false_1@c.us_E'); await until(() => !audio['false_1@c.us_E'].paused && audio['false_1@c.us_E'].playbackRate === 1.5, 'slow download', 6000); audio['false_1@c.us_E'].pause(); await wait(50);
  // view once: no bar, no speed, nothing stored
  const before = localStorage.getItem(KEY); press('false_1@c.us_C'); await wait(500); const C = audio['false_1@c.us_C']; check(!C.paused && !ui() && C.playbackRate === 1 && localStorage.getItem(KEY) === before, 'view-once message touched'); C.pause();
  // short one plays to the end and the bar goes away; next starts by itself
  press('false_1@c.us_D'); await until(() => audio['false_1@c.us_D'].ended, 'short'); await wait(200); B.currentTime = 0; B.play(); await until(() => B.playbackRate === 1.5 && ui(), 'automatic next message'); B.pause();
  window.__wakCallAudioTraceV1 = () => ({ inCall: true }); await wait(2600); press('false_1@c.us_A'); await wait(400); check(!A.paused && A.playbackRate === 1, 'audio touched during a call'); A.pause(); await wait(50);
  delete window.__wakCallAudioTraceV1;
  check(window.__wakHubTools['voice-plus.js']() === true && !q('.panel').hidden, 'settings from the Hub'); q('[data-act=native]').click(); check(stored().speed === null, 'back to WhatsApp speed');
  const low = q('[data-set=low]'); low.click(); check(stored().low === true && q('.box').getBoundingClientRect().bottom <= innerHeight - 60, 'bar at the bottom covers the message box');
  q('[data-act=forget]').click(); check(!Object.keys(stored().at).length && toasts.length === 1, 'forget'); q('[data-act=done]').click();
  // speech to text: older app, question before the download, samples, progress, errors
  const press2 = () => q('[data-act=text]').click(), text = () => q('.read').hidden ? null : q('.read p').textContent, say = o => window.__wakSpeech(JSON.stringify({ id: '', percent: 0, text: '', ...o }));
  const quiet = async id => { press(id); await until(() => cur0(id), 'bar for ' + id); audio[id].pause(); await wait(200); }, cur0 = id => !audio[id].paused && ui();
  await quiet('false_1@c.us_A'); toasts.length = 0; press2(); await wait(100); check(toasts[0]?.includes('1.1.20') && text() === null, 'older app not explained');
  let info = { supported: true, ready: false, downloading: false, percent: 0, model: 'szybki, 190 MB', maxSeconds: 900 }, sent = [], setups = 0, stops = 0;
  Object.assign(window.WAk, { speechState: () => JSON.stringify(info), speechAudio: (id, b, last, lang) => sent.push({ id, b, last, lang }), speechSetup: () => setups++, speechAudioHint: (id, b, last, lang, hint) => sent.push({ id, b, last, lang, hint }), speechStop: () => stops++, speechManage: () => {} });
  press2(); await wait(100); check(setups === 1 && !sent.length, 'must ask before the download'); say({ type: 'model', percent: 40 }); check(q('.read').textContent.includes('40%'), 'download progress');
  info.ready = true; say({ type: 'model', percent: 100 }); await until(() => sent.some(p => p.last), 'samples not sent after the download');
  check(sent.length === 2 && sent.every(p => p.id === sent[0].id && /^[a-z0-9]{4,20}$/.test(p.id) && p.lang === 'pl' && p.hint === undefined), 'parts'); check(sent.reduce((n, p) => n + atob(p.b).length, 0) === 40 * 16000 * 2, 'not 16 kHz mono 16-bit: ' + sent.reduce((n, p) => n + atob(p.b).length, 0));
  const first = sent[0].id; say({ type: 'progress', id: first, percent: 30, text: 'Cześć <b>Ola</b>' }); check(text() === 'Cześć <b>Ola</b>' && q('.read').textContent.includes('30%') && q('[data-act=copy]').hidden, 'progress');
  say({ type: 'done', id: 'other1', text: 'x' }); say({ type: 'done', id: first, percent: 100, text: 'Cześć Ola, będę o piątej.' }); check(text() === 'Cześć Ola, będę o piątej.' && !q('[data-act=copy]').hidden, 'done');
  press2(); check(text() === null, 'text not hidden'); press2(); check(text().includes('piątej') && sent.length === 2, 'counted twice'); check(!localStorage.getItem(KEY).includes('piąt'), 'text stored');
  // the page forgets the address of the recording; another message replaces the job
  URL.revokeObjectURL(B.src); sent = []; q('[data-act=speed]').click(); q('[data-set=auto]').click(); q('[data-act=done]').click(); check(stored().auto === true, 'automatic text');
  await quiet('false_1@c.us_B').catch(() => {}); await until(() => sent.some(p => p.last), 'automatic text did not start'); const second = sent[0].id; check(second !== first && text() === '', 'second'); say({ type: 'done', id: first, text: 'old' }); check(text() === '', 'answer to an older question');
  say({ type: 'error', id: second, text: 'memory:1400:874' }); check(text().includes('RAM') && text().includes('1,4 GB') && text().includes('0,9 GB') && q('[data-act=force]').hidden, 'error');
  let forced = 0; info.force = true; window.WAk.speechForce = () => forced++; const tries = sent.filter(p => p.last).length; press2(); press2(); await until(() => sent.filter(p => p.last).length === tries + 1, 'again'); say({ type: 'error', id: second, text: 'memory:1400:874' });
  check(!q('[data-act=force]').hidden, 'no way past the refusal'); q('[data-act=force]').click(); await until(() => forced === 1 && sent.filter(p => p.last).length === tries + 2, 'try anyway'); say({ type: 'error', id: second, text: 'engine' }); check(text().includes('(engine)') && q('.read div').hidden, 'other error'); press2(); press2(); await until(() => sent.filter(p => p.last).length === tries + 3, 'no second attempt'); say({ type: 'done', id: second, percent: 100 }); check(text() === 'Nie słychać tu mowy.', 'silence');
  // WhatsApp's own short sound between messages is not a message; the text stays when the next one starts by itself
  q('[data-act=speed]').click(); q('[data-set=auto]').click(); q('[data-act=done]').click(); toasts.length = 0;
  voice('false_1@c.us_F', 3); const F = audio['false_1@c.us_F']; press('false_1@c.us_F'); await until(() => ui() && !F.paused, 'F'); sent = []; info.hints = true; press2(); await until(() => sent.some(p => p.last), 'F not sent'); check(sent.every(p => p.hint.includes('gówno')), 'hint for the newer app'); const sixth = sent[0].id;
  await until(() => F.ended, 'F end'); const chime = new Audio(wav(1)); await chime.play(); await wait(1300); check(text() === '' && q('.read').textContent.includes('Zamieniam') && !q('.read').textContent.includes('Poprzednia'), 'the sound between messages replaced the message');
  await wait(1700); audio['false_1@c.us_E'].currentTime = 0; audio['false_1@c.us_E'].play(); await until(() => q('.read')?.textContent.includes('Poprzednia'), 'next message after the sound has no bar'); check(q('time:last-of-type').textContent === '0:30', 'wrong player');
  say({ type: 'done', id: sixth, percent: 100, text: 'Co za główno. Kuj z tym, kój mnie to obchodzi. Kuj żelazo, główna ulica, kujmy.' }); check(text() === 'Co za gówno. Chuj z tym, chuj mnie to obchodzi. Kuj żelazo, główna ulica, kujmy.', 'text lost when the next message started'); audio['false_1@c.us_E'].pause();
  press('false_1@c.us_A'); await until(() => !A.paused, 'A'); await wait(100); check(text() === null, 'old text kept after another message was chosen'); A.pause(); await wait(100);
  // the bar at the bottom does not cover the last message
  check(stored().low === true && parseInt(scroll.style.paddingBottom) >= q('.box').offsetHeight, 'no space under the list: ' + scroll.style.paddingBottom);
  scroll.scrollTop = scroll.scrollHeight; q('[data-act=speed]').click(); check(!scroll.style.paddingBottom, 'space left while settings are open'); q('[data-act=done]').click(); check(scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 2 && parseInt(scroll.style.paddingBottom) > 50, 'list not kept at the end');
  // counting may take longer than the bar normally stays (three minutes, shortened here a hundred times)
  voice('false_1@c.us_G', 4); const G = audio['false_1@c.us_G']; press('false_1@c.us_G'); await until(() => ui() && !G.paused, 'G'); sent = []; press2(); await until(() => sent.some(p => p.last), 'G not sent'); const seventh = sent[0].id;
  const slow = window.setTimeout; window.setTimeout = (f, ms, ...rest) => slow(f, ms >= 100000 ? ms / 100 : ms, ...rest); G.pause(); await new Promise(ok => slow(ok, 4500)); check(ui() && text() === '', 'the bar left while the phone was still counting');
  say({ type: 'done', id: seventh, percent: 100, text: 'długa głosówka' }); check(text() === 'długa głosówka', 'no text after a long wait'); await new Promise(ok => slow(ok, 1000)); check(text() === 'długa głosówka', 'no time to read'); await new Promise(ok => slow(ok, 1800)); check(!ui(), 'the bar stays for ever'); window.setTimeout = slow;
  // the one-time rewriting of the model says what it is
  press('false_1@c.us_G'); await until(() => ui() && !G.paused, 'G again'); info.ready = true; say({ type: 'model', percent: 100 }); sent = []; press2(); await until(() => sent.some(p => p.last), 'G not sent again'); say({ type: 'prepare', id: sent[0].id, percent: 40 }); check(q('.read').textContent.includes('jeden raz') && q('.read').textContent.includes('40%'), 'rewriting not explained');
  say({ type: 'done', id: sent[0].id, percent: 100, text: 'gotowe' }); check(text() === 'gotowe', 'after rewriting'); G.pause(); await wait(100);
  // view once is never read
  sent = []; press('false_1@c.us_C'); await wait(500); check(!sent.length && !ui(), 'view-once message read'); C.pause();
  document.body.setAttribute('data-result', 'pass');
} catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.setAttribute('data-reason', e.message); } fetch('/done'); })();
</script><img src="/hold"></body></html>`;

const dir = mkdtempSync(join(tmpdir(), 'wak-voice-'));
try {
  let hold = null, done = false;
  const server = createServer((req, res) => {
    if (req.url === '/hold') { if (done) res.end(); else hold = res; return; }
    if (req.url === '/done') { done = true; res.end(); hold?.end(); return; }
    res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(req.url === '/' ? html : '');
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const browser = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean).find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const child = spawn(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
    '--window-size=500,860', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', `http://127.0.0.1:${server.address().port}/`], { stdio: ['ignore', 'pipe', 'ignore'] });
  let out = '';
  child.stdout.setEncoding('utf8').on('data', part => { out += part; });
  const limit = setTimeout(() => child.kill('SIGKILL'), 60000);
  await new Promise(ok => child.on('close', ok));
  clearTimeout(limit); server.close(); server.closeAllConnections();
  assert.match(out, /<body[^>]*data-result="pass"/, (/<body[^>]*>/.exec(out) || ['no page'])[0]);
  console.log('Voice+: real playback at 0.5-3x, jumps, resuming, slow downloads and automatic next message; view-once and call audio untouched, only digests stored; text only after consent, 16 kHz samples to the app alone.');
} finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
