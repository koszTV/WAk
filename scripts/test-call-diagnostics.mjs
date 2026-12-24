import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('../app/src/main/assets/wak-call-diagnostics.js', import.meta.url), 'utf8');
const secret = 'PRIVATE-CHAT-123456789';
const style = { display: 'block', visibility: 'visible', opacity: '1', pointerEvents: 'auto' };
const header = {
  parentElement: null,
  contains: () => true,
  querySelectorAll: () => controls,
  style
};
class Button {
  constructor(label, x, opt = {}) {
    this.label = label; this.x = x; this.disabled = !!opt.disabled;
    this.style = { ...style, ...opt.style }; this.parentElement = header;
  }
  closest(s) {
    if (s.startsWith('button,')) return this;
    if (s.startsWith(':disabled')) return this.disabled ? this : null;
    return null;
  }
  querySelectorAll() { return []; }
  getAttribute(k) { return k === 'aria-label' ? this.label : k === 'title' ? secret : null; }
  contains(e) { return e === this; }
  getBoundingClientRect() { return { left: this.x, right: this.x + 30, top: 20, bottom: 50 }; }
  click() { throw Error('Must never click'); }
}
const controls = [
  new Button('Voice call', 5, { disabled: true }),
  new Button('Video call', 40),
  new Button('Call', 80),
  new Button('Połączenie głosowe', 120, { style: { pointerEvents: 'none' } }),
  new Button('Video call', 600),
  new Button('Search', 160),
];
const overlay = { closest: () => overlay };
const doc = {
  documentElement: {},
  querySelector: () => header,
  elementFromPoint: x => x >= 40 && x < 70 ? overlay : controls.find(b => b.x <= x && x < b.x + 30)
};
let captureRequests = 0, closed = 0, offers = 0, stopped = 0;
let lastConstraints = null;
const makeTrack = kind => ({ kind, readyState: 'live', stop() { this.readyState = 'ended'; stopped++; } });
class Peer {
  constructor(config) { assert.equal(config.iceServers.length, 0); this.transceivers = []; }
  addTransceiver(kind, opt) { assert.equal(opt.direction, 'recvonly'); this.transceivers.push(kind); }
  async createOffer() { assert.deepEqual(this.transceivers, ['audio','video']); offers++; return { sdp: secret }; }
  setLocalDescription() { throw Error('Must never gather ICE'); }
  close() { closed++; }
}
const win = {
  isSecureContext: true, innerWidth: 400, innerHeight: 800, RTCPeerConnection: Peer,
  RTCRtpSender: { getCapabilities: kind => ({ codecs: [{ mimeType: kind === 'audio' ? 'audio/opus' : 'video/VP8' }] }) },
  __wakBootToken: secret, __wakMobileViewV68: true, __wakCallsTabFixV7: true
};
const navigator = {
  userAgent: 'Chrome/145.0.0.0 ' + secret, userAgentData: { platform: 'Windows' },
  mediaDevices: {
    async getUserMedia(constraints) {
      captureRequests++; lastConstraints = constraints;
      return { getTracks: () => [makeTrack(constraints.audio ? 'audio' : 'video')] };
    },
    enumerateDevices() { throw Error('Must not enumerate private devices'); }
  }
};
const createProbe = (overrides = {}) => runInNewContext(source, {
  window: win, navigator, document: doc, getComputedStyle: e => e.style || style,
  setTimeout, clearTimeout, ...overrides
});
const clean = v => JSON.parse(JSON.stringify(v));
let probe = createProbe();
const initial = clean(await probe('passive', { cancelled: false }));
assert.equal(initial.offer, 'ok');
assert.equal(initial.capture, 'not-tested');
assert.equal(initial.chromeMajor,145);
assert.equal(initial.platform,'Windows');
assert.equal(initial.codecs.opus,'yes');
assert.equal(initial.codecs.h264,'no');
assert.deepEqual(initial.buttons.audio,['disabled','pointer-blocked']);
assert.deepEqual(initial.buttons.video,['covered-wak','offscreen']);
assert.deepEqual(initial.buttons.generic,['available']);
assert.equal(initial.markers.pack,true);
assert.equal(initial.capabilities.sharedMemoryWorks, true);
assert.equal(initial.capabilities.wasmSharedMemory, true);
const locked = createProbe({SharedArrayBuffer: undefined, WebAssembly: undefined});
const unavailableMemory = await locked('audio', {cancelled:true});
assert.equal(unavailableMemory.capabilities.sharedArrayBuffer, false);
assert.equal(unavailableMemory.capabilities.sharedMemoryWorks, false);
assert.equal(unavailableMemory.capabilities.wasmSharedMemory, false);
const broken = createProbe({SharedArrayBuffer: function() { throw new Error(secret); }});
const brokenMemory = await broken('audio', {cancelled:true});
assert.equal(brokenMemory.capabilities.sharedArrayBuffer, true);
assert.equal(brokenMemory.capabilities.sharedMemoryWorks, false);
assert.ok(!JSON.stringify(brokenMemory).includes(secret));
assert.equal(captureRequests,0);
assert.equal(offers,1);
assert.equal(closed,1);
assert.ok(!JSON.stringify(initial).includes(secret), 'No contact data, raw UA, token or SDP in report');
const mic = await probe('audio', {cancelled:false});
assert.equal(mic.capture,'ok'); assert.equal(lastConstraints.audio,true); assert.equal(lastConstraints.video,false);
assert.equal(stopped,1); assert.equal(offers,1);
const video = await probe('video', {cancelled:false});
assert.equal(video.capture,'ok'); assert.equal(lastConstraints.audio,false); assert.equal(lastConstraints.video,true);
assert.equal(stopped,2);
navigator.mediaDevices.getUserMedia = async () => { const e = new Error(secret); e.name='NotAllowedError'; throw e; };
const denied = await probe('audio', {cancelled:false});
assert.equal(denied.capture, 'NotAllowedError');
assert.ok(!JSON.stringify(denied).includes(secret));
win.RTCPeerConnection = undefined;
assert.equal((await probe('passive', {cancelled:false})).offer,'unsupported');
doc.querySelector = () => null;
const missing = await probe('passive', {cancelled:false});
assert.equal(missing.buttons.header,false);
let resolveLate;
navigator.mediaDevices.getUserMedia = () => new Promise(resolve => { resolveLate = resolve; });
const state = {cancelled:false};
const pending = probe('video',state);
state.cancelled=true;
resolveLate({getTracks:()=>[makeTrack('video')]});
assert.equal((await pending).capture,'cancelled');
assert.equal(stopped,3);
// A stream returned after a timed-out permission prompt must still be stopped.
const fastProbe = createProbe({setTimeout: fn=>setTimeout(fn,0)});
const timed = await fastProbe('audio',{cancelled:false});
assert.equal(timed.capture,'timeout');
resolveLate({ getTracks: () => [makeTrack('audio')] });
await new Promise(r=>setTimeout(r,5));
assert.equal(stopped,4);
console.log('Call diagnostics: passive/no-ICE offer, button states, isolated captures, late track cleanup, errors and report privacy OK.');
