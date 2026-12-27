import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

// Synthetic page and message models: no WhatsApp account or private messages.
const source = readFileSync(new URL('../plugins/view-once-open.js', import.meta.url), 'utf8');
assert.ok(!/mediaData|mediaKey|deprecatedMms3Url|downloadMedia|directPath|\.body\b(?!,)/.test(source.replace('document.body', '')),
  'Must never touch message content or media');
const html = `<!doctype html><html><head></head><body><div id="main"></div><script>
const visited = [], toasts = [], errors = [];
window.onerror = m => { errors.push(m); };
const fakeLocation = { assign: url => visited.push(url) };
const check = (ok, why) => { if (!ok) throw Error(why); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const wid = s => ({ _serialized: s, toString: () => s });
const model = (key, remote, fromMe, extra) => {
  const m = { id: { _serialized: key, id: key.split('_').pop(), fromMe, remote: wid(remote) }, type: 'chat', ...extra };
  for (const secret of ['body', 'mediaData', 'caption']) Object.defineProperty(m, secret, { get() { errors.push('read ' + secret); return ''; } });
  return m;
};
const P = '48123456789@c.us', G = '1203630000@g.us', L = '99887766554433@lid';
const list = [
  model('false_' + P + '_FLAG', P, false, { type: 'image', isViewOnce: true }),
  model('true_' + P + '_MINE', P, true, { type: 'image', isViewOnce: true }),
  model('false_' + P + '_PLAIN', P, false),
  model('false_' + G + '_GROUP', G, false, { type: 'ciphertext', subtype: 'view_once_unavailable_fanout' }),
  model('false_' + L + '_LID', L, false, { type: 'ptt', isViewOnce: true }),
];
let active = { id: wid(L), contact: { phoneNumber: wid('48555666777@c.us') }, msgs: { getModelsArray: () => list } };
window.require = name => {
  if (name !== 'WAWebCollections') throw Error('missing');
  return { Msg: { get: id => list.find(m => m.id._serialized === id) }, Chat: { getActive: () => active, get: id => id === L ? active : null } };
};
window.WAk = { toast: t => toasts.push(t) };
const main = document.getElementById('main');
const row = (id, inner, cls = 'message-in') => '<div data-id="' + id + '"><div class="' + cls + '">' + inner + '</div></div>';
main.innerHTML = [
  row('false_' + P + '_FLAG', 'x'), row('true_' + P + '_MINE', 'x', 'message-out'), row('false_' + P + '_PLAIN', 'x'),
  row('false_' + G + '_GROUP', 'x'), row('LID', 'x'),
  row('false_' + P + '_ICON', '<span data-icon="view-once-1"></span>'),
  row('false_' + P + '_OPENED', '<span data-icon="view-once-viewed"></span>'),
  row('false_' + P + '_QUOTE', '<span data-icon="view-once-1"></span><div data-pre-plain-text="[1]">ok</div>'),
  row('false_' + P + '_TYPED', '<div data-pre-plain-text="[1]">jednorazowa wiadomość, otwórz na telefonie</div>'),
  row('false_' + P + '_LABEL', '<div>Wiadomość jednorazowa. Otwórz ją na telefonie.</div>'),
].join('');
const button = id => main.querySelector('[data-id$="' + id + '"] .wak-vo-open');
(async () => {
  try {
    for (let i = 0; i < 2; i++) (function (location) { ${source.replaceAll('</script', '<\\/script')} })(fakeLocation);
    await wait(450);
    for (const id of ['FLAG', 'GROUP', 'LID', 'ICON', 'LABEL']) check(button(id), 'missing button ' + id);
    for (const id of ['MINE', 'PLAIN', 'OPENED', 'QUOTE', 'TYPED']) check(!button(id), 'unexpected button ' + id);
    check(visited.length === 0, 'navigated without a tap');
    let leaked = 0; main.addEventListener('click', () => leaked++);
    button('FLAG').click(); button('LID').click(); button('ICON').click(); button('GROUP').click();
    check(visited.join() === 'https://wa.me/48123456789,https://wa.me/48555666777,https://wa.me/48123456789,whatsapp://send', visited.join());
    check(toasts.length === 1 && leaked === 0, 'group hint or leaked click');
    check(button('FLAG').getBoundingClientRect().height >= 40, 'touch target');
    main.insertAdjacentHTML('beforeend', row('false_' + P + '_NEW', '<span data-icon="view-once-1"></span>'));
    await wait(450); check(button('NEW'), 'new message ignored');
    list[0].isViewOnce = false; main.append(document.createElement('i'));
    await wait(450); check(!button('FLAG'), 'stale button');
    check(main.querySelectorAll('.wak-vo-open').length === 5, 'duplicates');
    active = null; button('LID').click(); check(visited.at(-1) === 'whatsapp://send', 'unknown number must not be guessed');
    // One-time code of a company: the notice of WhatsApp, not the code. Only the newest one gets the button.
    const F = '18668392077@c.us', notice = 'Wysłaliśmy jednorazowy kod dostępu. Ze względów bezpieczeństwa możesz go zobaczyć tylko na głównym urządzeniu, na którym korzystasz z WhatsAppa. ';
    const more = '<a role="button">Dowiedz się więcej</a>';
    main.innerHTML = row('false_' + F + '_C1', notice + more) + row('false_' + F + '_C2', '<div data-pre-plain-text="[1]">' + notice + more + '</div>') +
      row('false_' + F + '_FAKE', '<div data-pre-plain-text="[1]">' + notice + 'Dowiedz się więcej</div>') + row('true_' + F + '_OUT', notice + more, 'message-out') + row('false_' + F + '_TALK', '<div data-pre-plain-text="[1]">Podaj mi jednorazowy kod z telefonu</div>');
    await wait(450);
    check(main.querySelectorAll('.wak-vo-open').length === 1 && button('C2'), 'only the newest hidden code: ' + [...main.querySelectorAll('.wak-vo-open')].map(b => b.dataset.wakVoFor));
    check(button('C2').textContent === 'Pokaż kod w WhatsApp', 'label of the code button');
    button('C2').click(); check(visited.at(-1) === 'https://wa.me/18668392077', visited.at(-1));
    main.insertAdjacentHTML('beforeend', row('false_' + F + '_C3', 'You received a one-time passcode. For added security, you can only see it on your primary device for WhatsApp. <a>Learn more</a>'));
    await wait(450); check(button('C3') && !button('C2'), 'the button moves to the new code');
    const kept = button('C3'); main.append(document.createElement('i')); await wait(450); check(button('C3') === kept, 'the button is rebuilt for nothing');
    check(!errors.length, errors.join());
    document.body.setAttribute('data-result', 'pass');
  } catch (e) { document.body.setAttribute('data-result', 'fail'); document.body.append(e.message); }
})();
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-vo-'));
try {
  const file = join(dir, 'fixture.html');
  writeFileSync(file, html);
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c, ['--version'], { stdio: 'ignore' }).status === 0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  const res = spawnSync(browser, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking',
    '--no-first-run', '--virtual-time-budget=9000', '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', 'file://' + file],
    { encoding: 'utf8', timeout: 30000, maxBuffer: 2 * 1024 * 1024 });
  assert.equal(res.status, 0, res.error?.message || res.stderr);
  assert.match(res.stdout, /<body[^>]*data-result="pass"/, res.stdout.slice(-900));
  console.log('View-once shortcut: received only, exact chat, groups not guessed, no content access, no duplicates; hidden company codes: only the newest one.');
} finally { rmSync(dir, { recursive: true, force: true }); }
