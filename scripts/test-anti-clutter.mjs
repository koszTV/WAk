import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

// Minimal page fixture: no WhatsApp account or private messages are needed.
const attrs = new Map();
const all = [];
class Element {
  constructor(id = '', tab) {
    this.id = id;
    this.nodeType = 1;
    this.isConnected = true;
    this.children = [];
    this.style = { display: 'flex' };
    this.classList = { contains: () => false };
    this.attrs = new Map();
    if (tab) this.attrs.set('data-tab', tab);
    all.push(this);
  }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  setAttribute(k,v) { this.attrs.set(k,v); }
  removeAttribute(k) { this.attrs.delete(k); }
  querySelector() { return null; }
  querySelectorAll(s) { return s.includes('.wbn-tab') ? this.children : []; }
  closest() { return null; }
  remove() { this.isConnected = false; if (this.id) attrs.delete(this.id); }
}
const nav = new Element('wak-bottom-nav');
for (const tab of ['chats','status','channels','communities','calls','profile','future-tab']) nav.children.push(new Element('',tab));
const head = new Element('head');
head.appendChild = el => attrs.set(el.id,el);
const document = {
  head, body: new Element('body'), documentElement: new Element('html'),
  getElementById: id => id === nav.id ? nav : attrs.get(id) ?? null,
  createElement: () => new Element(),
  querySelectorAll: s => s.startsWith('[data-wak-ac-hide')
    ? all.filter(el => el.getAttribute('data-wak-ac-hide') === '1')
    : s === '[data-wak-ac-nav]' ? all.filter(el => el.getAttribute('data-wak-ac-nav') === '1') : [],
};
const window = {};
const sandbox = {
  document, window, console: { log() {}, error(e) { throw e; } },
  MutationObserver: class { observe() {} disconnect() {} },
  setTimeout: () => 1, clearTimeout() {}, setInterval: () => 2, clearInterval() {},
  requestAnimationFrame: () => 3, cancelAnimationFrame() {},
  getComputedStyle: el => ({ display: el.getAttribute('data-wak-ac-hide') === '1' ? 'none' : 'flex', visibility: 'visible' }),
};
const source = readFileSync(new URL('../plugins/anti-clutter.js', import.meta.url), 'utf8');
runInNewContext(source,sandbox);
assert.equal(window.__wakAntiClutterV5, true);
const hidden = nav.children.filter(el => el.getAttribute('data-wak-ac-hide') === '1').map(el => el.getAttribute('data-tab'));
assert.deepEqual(hidden, ['status','channels','communities']);
assert.equal(nav.getAttribute('data-wak-ac-hide'), null);
for (const el of nav.children) assert.equal(el.style.display,'flex','Do not change other plugins’ inline display');
assert.deepEqual(Array.from(window.__wakAntiClutterDiag().visibleTabs), ['chats','calls','profile','future-tab']);
window.__wakAntiClutterCleanup();
assert.equal(nav.children.some(el => el.getAttribute('data-wak-ac-hide') === '1'), false);
assert.equal(window.__wakAntiClutterV5, undefined);
runInNewContext(source,sandbox);
assert.equal(nav.children.filter(el => el.getAttribute('data-wak-ac-hide') === '1').length,3);
console.log('Anti-Clutter fixture: stable selectors, no inline mutation, cleanup and reinjection OK.');
