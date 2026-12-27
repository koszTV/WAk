import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

// The transition must never stand between the user and the screen: whatever fails, the change happens once.
const source = readFileSync(new URL('../plugins/smooth.js', import.meta.url), 'utf8');
function world({ start, hidden = false, calm = false } = {}) {
  const attrs = {}, timers = [], sent = [], float = { offsetWidth: 40, names: {}, style: { setProperty(k, v) { float.names[k] = v; }, removeProperty(k) { delete float.names[k]; } } };
  const root = { setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: k => { delete attrs[k]; }, append() {} };
  const document = { documentElement: root, head: { append() {} }, createElement: () => ({}), visibilityState: hidden ? 'hidden' : 'visible', querySelectorAll: () => [float], addEventListener() {} };
  if (start) document.startViewTransition = start;
  const window = { matchMedia: () => ({ matches: calm }), dispatchEvent: e => { sent.push(e.type); } };
  const setTimeout = (fn, ms) => { timers.push({ fn, ms, on: true }); return timers.length - 1; };
  vm.runInNewContext(source, { window, document, Event: class { constructor(t) { this.type = t; } }, setTimeout, clearTimeout: i => { if (timers[i]) timers[i].on = false; }, Object, Array });
  return { run: window.__wakSmooth.run, attrs, float, sent, tick: ms => timers.filter(t => t.on && t.ms <= ms).forEach(t => { t.on = false; t.fn(); }) };
}
const defer = () => { let ok, bad; const promise = new Promise((a, b) => { ok = a; bad = b; }); return { promise, ok, bad }; };
const flush = () => new Promise(r => setImmediate(r));

{ // ordinary run
  let cb; const fin = defer(), w = world({ start: f => { cb = f; return { ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), finished: fin.promise, skipTransition() {} }; } });
  let n = 0;
  assert.equal(w.run('in', () => n++), true);
  assert.equal(n, 0, 'the old screen is photographed first');
  assert.equal(w.attrs['data-wak-go'], 'in');
  assert.equal(w.float.names['view-transition-name'], 'wak-float-0', 'floating icons stay in place');
  assert.equal(w.run('out', () => n++), false, 'one at a time');
  cb(); assert.equal(n, 1); assert.deepEqual(w.sent, ['wak-screen']);
  fin.ok(); await flush();
  assert.deepEqual([w.attrs, w.float.names, n], [{}, {}, 1], 'nothing left behind');
  assert.equal(w.run('out', () => n++), true, 'next one possible');
}
{ // the browser never calls back
  let skipped = 0; const w = world({ start: () => ({ ready: new Promise(() => {}), updateCallbackDone: new Promise(() => {}), finished: new Promise(() => {}), skipTransition() { skipped++; } }) });
  let n = 0; w.run('in', () => n++); w.tick(400); assert.equal(n, 1, 'the screen must change anyway'); assert.equal(skipped, 1); w.tick(1500); assert.deepEqual(w.attrs, {}); assert.equal(n, 1);
}
{ // rejected and throwing transitions
  let n = 0; const w = world({ start: () => ({ ready: Promise.reject(Error()), updateCallbackDone: Promise.reject(Error()), finished: Promise.reject(Error()), skipTransition() {} }) });
  w.run('out', () => n++); await flush(); assert.equal(n, 1); assert.deepEqual(w.attrs, {});
  const t = world({ start: () => { throw Error(); } }); assert.equal(t.run('in', () => n++), true); assert.equal(n, 2);
}
for (const setup of [{}, { start: () => assert.fail(), hidden: true }, { start: () => assert.fail(), calm: true }]) assert.equal(world(setup).run('in', () => assert.fail()), false, 'the caller changes the screen itself');

const view = readFileSync(new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8');
assert.match(view, /if \(window\.__wakSmooth\?\.run\(kind, change\)\) return true; \} catch \(_\) \{\}\s+flipPending = 0;\s+return false;/, 'works without the add-on');
console.log('Smooth screens: changed exactly once whatever the browser does, floating icons fixed, nothing left behind, off without animations.');
