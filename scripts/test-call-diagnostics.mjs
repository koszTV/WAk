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

// Call audio observer: forwards the real calls/results, and records only fixed codes.
const traceSource = readFileSync(new URL('../app/src/main/assets/wak-call-audio-trace.js', import.meta.url), 'utf8');
class FakeAudioTrack {
  constructor() { this.kind = 'audio'; this._enabled = true; this.muted = false; this.readyState = 'live'; this.listeners = {}; }
  get enabled() { return this._enabled; }
  set enabled(v) { this._enabled = Boolean(v); }
  addEventListener(name, cb) { this.listeners[name] = cb; }
}
const audioTrack = new FakeAudioTrack();
const expectedStream = { getAudioTracks: () => [audioTrack] };
const expectedPromise = Promise.resolve(expectedStream);
let realRequests = 0;
const exactConstraints = { audio: { deviceId: { exact: secret } } };
const mockNavigator = {
  mediaDevices: { getUserMedia(arg) { assert.equal(this, mockNavigator.mediaDevices); assert.equal(arg, exactConstraints); realRequests++; return expectedPromise; } },
  permissions: { query() { return Promise.resolve({ state: 'prompt', private: secret }); } }
};
const traceWindow = { MediaStreamTrack: FakeAudioTrack };
traceWindow.top = traceWindow;
const traceContext = { window: traceWindow, navigator: mockNavigator, location: { origin: 'https://web.whatsapp.com' } };
runInNewContext(traceSource, { ...traceContext, location: { origin: 'https://other.example' } });
assert.equal(traceWindow.__wakCallAudioTraceV1, undefined);
runInNewContext(traceSource, traceContext);
assert.equal(realRequests, 0, 'observer must never start capture on its own');
assert.equal(mockNavigator.mediaDevices.getUserMedia(exactConstraints), expectedPromise);
await expectedPromise;
await mockNavigator.permissions.query({ name: 'microphone' });
assert.equal(audioTrack.enabled, true);
audioTrack.enabled = false;
assert.equal(audioTrack.enabled, false, 'observer must respect mute');
audioTrack.enabled = true;
assert.equal(audioTrack.enabled, true);
audioTrack.muted = true;
audioTrack.listeners.mute();
audioTrack.readyState = 'ended';
audioTrack.listeners.ended();
const trace = clean(traceWindow.__wakCallAudioTraceV1());
assert.deepEqual(trace.events, ['capture:device', 'capture:ok', 'track-start:enabled', 'permission:prompt',
  'track-set:disabled', 'track-set:enabled', 'track-event:muted', 'track-event:ended']);
assert.equal(realRequests, 1);
assert.ok(!JSON.stringify(trace).includes(secret));
// Report retains the observer snapshot; no raw captured device identifier enters it.
win.__wakCallAudioTraceV1 = traceWindow.__wakCallAudioTraceV1;
const tracedReport = await probe('passive', { cancelled: false });
assert.deepEqual(clean(tracedReport.audioTrace), trace);
assert.ok(!JSON.stringify(tracedReport).includes(secret));
delete win.__wakCallAudioTraceV1;
// An error preserves the same rejection; only the class is retained.
const captureError = new Error(secret);
captureError.name = 'OverconstrainedError';
const badWindow = { MediaStreamTrack: FakeAudioTrack };
badWindow.top = badWindow;
const rejectedPromise = Promise.reject(captureError);
const badNavigator = { mediaDevices: { getUserMedia: () => rejectedPromise } };
runInNewContext(traceSource, { window: badWindow, navigator: badNavigator, location: traceContext.location });
const failed = badNavigator.mediaDevices.getUserMedia({ audio: true });
assert.equal(failed, rejectedPromise);
await assert.rejects(failed, e => e === captureError);
assert.deepEqual(clean(badWindow.__wakCallAudioTraceV1().events), ['capture:default', 'capture-error:OverconstrainedError']);
assert.ok(!JSON.stringify(badWindow.__wakCallAudioTraceV1()).includes(secret));
console.log('Call audio observer: exact origin, original promise/constraints, opt-in mute respected, fixed metadata only OK.');

// Compatibility does not change denied states or create permission before a
// successful capture. It preserves the actual status object and user mute.
const adaptedSource = traceSource.replace('const adaptPermission = false;', 'const adaptPermission = true;');
let clock = 100000;
class Clock extends Date { static now() { return clock; } }
class Status {
  constructor(state) { this.realState = state; }
  get state() { return this.realState; }
}
const statusObject = new Status('prompt');
let captureTrack = new FakeAudioTrack();
let requests = 0;
const adaptedDocument = { visibilityState: 'visible', addEventListener(name, callback) { this[name] = callback; } };
const adaptedWindow = { MediaStreamTrack: FakeAudioTrack, document: adaptedDocument };
adaptedWindow.top = adaptedWindow;
const adaptedNavigator = { permissions: { query: async ({name}) => name === 'microphone' ? new Status(statusObject.realState) : new Status('prompt') },
  mediaDevices: { getUserMedia: async () => { requests++; return { getAudioTracks: () => [captureTrack] }; } } };
runInNewContext(adaptedSource, { window: adaptedWindow, navigator: adaptedNavigator, location: traceContext.location, Date: Clock });
const earlyPermission = await adaptedNavigator.permissions.query({name:'microphone'});
assert.equal(earlyPermission.state, 'prompt');
assert.equal(requests, 0);
await adaptedNavigator.mediaDevices.getUserMedia({ audio: true });
assert.equal(earlyPermission.state, 'granted', 'an existing status reflects verified capture');
const verifiedStatus = await adaptedNavigator.permissions.query({name:'microphone'});
assert.ok(verifiedStatus instanceof Status);
assert.equal(verifiedStatus.state, 'granted');
assert.equal((await adaptedNavigator.permissions.query({name:'camera'})).state, 'prompt');
captureTrack.enabled = false;
assert.equal(captureTrack.enabled, false);
captureTrack.readyState = 'ended';
clock += 16000;
assert.equal(verifiedStatus.state, 'prompt', 'evidence expires after short stopped-probe interval');
captureTrack = new FakeAudioTrack();
await adaptedNavigator.mediaDevices.getUserMedia({audio:true});
assert.equal((await adaptedNavigator.permissions.query({name:'microphone'})).state, 'granted');
statusObject.realState = 'denied';
assert.equal((await adaptedNavigator.permissions.query({name:'microphone'})).state, 'denied');
statusObject.realState = 'prompt';
assert.equal((await adaptedNavigator.permissions.query({name:'microphone'})).state, 'prompt');
captureTrack = new FakeAudioTrack();
await adaptedNavigator.mediaDevices.getUserMedia({audio:true});
adaptedDocument.visibilityState = 'hidden';
adaptedDocument.visibilitychange();
assert.equal((await adaptedNavigator.permissions.query({name:'microphone'})).state, 'granted', 'switching apps during a call keeps a live microphone');
captureTrack.readyState = 'ended';
adaptedDocument.visibilitychange();
assert.equal((await adaptedNavigator.permissions.query({name:'microphone'})).state, 'prompt', 'hidden page without a live microphone');
console.log('Microphone adapter: real capture first, bounded evidence, denied/camera unchanged, no forced unmute.');

// System microphone variant is opt-in; preserves camera constraints and caller
// objects, uses the real capture promise, never enables a disabled track.
const systemSource = traceSource.replace('const systemMic = false;', 'const systemMic = true;');
const systemTrack = new FakeAudioTrack();
let systemArgs, systemRequests = 0, disconnected = 0, closedAudio = 0;
const systemPromise = Promise.resolve({getAudioTracks: () => [systemTrack]});
const constraints = { audio: { deviceId: { exact: secret }, groupId: 'private-group', echoCancellation: false, sampleRate: 48000 }, video: {width: 640} };
let signalValue = .02;
let sampleClock = 0;
class SampleClock extends Date { static now() { return sampleClock; } }
class SampleAudio {
  state = 'running';
  async resume() {}
  createMediaStreamSource(stream) {
    assert.equal(stream.tracks[0], systemTrack);
    return { connect() {}, disconnect() { disconnected++; } };
  }
  createAnalyser() { return { fftSize: 1024, getFloatTimeDomainData(buffer) { buffer.fill(signalValue); }, disconnect() {} }; }
  async close() { closedAudio++; }
}
const systemWindow = { MediaStreamTrack: FakeAudioTrack, AudioContext: SampleAudio,
  MediaStream: class { constructor(tracks) { this.tracks = tracks; } } };
systemWindow.top = systemWindow;
const systemNavigator = { mediaDevices: { getUserMedia(arg) { systemArgs = arg; systemRequests++; return systemPromise; } }, permissions: { query: async () => ({state:'prompt'}) } };
runInNewContext(systemSource, { window: systemWindow, navigator: systemNavigator, location: traceContext.location,
  Date: SampleClock, setTimeout(fn, ms) { if (ms === 80) sampleClock += ms; return setTimeout(fn, 0); } });
assert.equal(systemWindow.__wakCallAudioTraceV1().liveAudio, 0);
assert.equal(await systemWindow.__wakCallMeasureAudioV1({cancelled:false}), 'no-live-track');
assert.equal(systemRequests, 0);
assert.equal(systemNavigator.mediaDevices.getUserMedia(constraints), systemPromise);
await systemPromise;
assert.equal(systemArgs.audio.deviceId, undefined);
assert.equal(systemArgs.audio.groupId, undefined);
assert.equal(systemArgs.audio.echoCancellation, true);
assert.equal(systemArgs.audio.sampleRate, 48000);
assert.equal(systemArgs.video, constraints.video);
assert.equal(constraints.audio.deviceId.exact, secret);
assert.equal(constraints.audio.echoCancellation, false);
assert.equal(systemWindow.__wakCallAudioTraceV1().liveAudio, 1);
assert.equal(await systemWindow.__wakCallMeasureAudioV1({cancelled:false}), 'signal-present');
signalValue = .0005;
assert.equal(await systemWindow.__wakCallMeasureAudioV1({cancelled:false}), 'signal-silent');
signalValue = 0;
assert.equal(await systemWindow.__wakCallMeasureAudioV1({cancelled:false}), 'signal-zero', 'exact zeros are a broken capture, not a quiet room');
assert.equal(closedAudio, 3);
assert.equal(disconnected, 3);
systemTrack.enabled = false;
assert.equal(await systemWindow.__wakCallMeasureAudioV1({cancelled:false}), 'no-live-track');
assert.equal(systemRequests, 1, 'live signal probe does not request another microphone');
assert.ok(!JSON.stringify(systemWindow.__wakCallAudioTraceV1()).includes(secret));
win.__wakCallMeasureAudioV1 = async () => 'signal-present';
const measured = await probe('live-audio', {cancelled:false});
assert.equal(measured.liveSignal, 'signal-present');
delete win.__wakCallMeasureAudioV1;
console.log('System microphone: opt-in real default device, caller/video preserved, explicit live-signal measurement, no second capture.');

// Outbound path: observes page-created peers and inputs, reports fixed codes and
// rates only, and keeps constructor behavior (instanceof, statics, arguments).
let pathClock = 0, sentBytes = 1000, sentEnergy = 0, peerArgs;
class PathClock extends Date { static now() { return pathClock; } }
const pathTrack = new FakeAudioTrack();
const pathStream = { getAudioTracks: () => [pathTrack] };
class FakePeer {
  static generateCertificate() { return 'static-kept'; }
  constructor(config) { peerArgs = config; this.connectionState = 'connected'; }
  getSenders() { return [{ track: pathTrack }, { track: null }]; }
  async getStats() {
    return new Map([['a', { type: 'outbound-rtp', kind: 'audio', bytesSent: sentBytes, id: secret }],
      ['m', { type: 'media-source', kind: 'audio', totalAudioEnergy: sentEnergy }],
      ['l', { type: 'local-candidate', address: secret }]]);
  }
}
class PathAudio extends SampleAudio {
  createMediaStreamSource() { return { connect() {}, disconnect() {} }; }
}
const pathWindow = { MediaStreamTrack: FakeAudioTrack, AudioContext: PathAudio, RTCPeerConnection: FakePeer,
  MediaStream: class { constructor(tracks) { this.tracks = tracks; } getAudioTracks() { return this.tracks; } } };
pathWindow.top = pathWindow;
const pathNavigator = { mediaDevices: { getUserMedia: async () => pathStream } };
runInNewContext(systemSource, { window: pathWindow, navigator: pathNavigator, location: traceContext.location, Date: PathClock,
  setTimeout(fn, ms) { if (ms === 80) { pathClock += ms; sentBytes += 240; sentEnergy += .01; } return setTimeout(fn, 0); } });
await pathNavigator.mediaDevices.getUserMedia({ audio: true });
assert.equal(clean(pathWindow.__wakCallAudioTraceV1()).outbound, null, 'nothing is measured before an explicit request');
const peerConfig = { iceServers: [] };
const peer = new pathWindow.RTCPeerConnection(peerConfig);
assert.equal(peerArgs, peerConfig);
assert.ok(peer instanceof pathWindow.RTCPeerConnection && peer instanceof FakePeer);
assert.equal(pathWindow.RTCPeerConnection.generateCertificate(), 'static-kept');
const callContext = new pathWindow.AudioContext();
callContext.createMediaStreamSource(pathStream);
signalValue = .02;
assert.equal(await pathWindow.__wakCallMeasureAudioV1({ cancelled: false }), 'signal-present');
const sending = clean(pathWindow.__wakCallAudioTraceV1()).outbound;
assert.deepEqual({ ...sending, rtpRate: sending.rtpRate > 0 }, { peers: 1, connected: 1, senders: ['captured:running'],
  inputs: ['running'], worklets: 0, rtpRate: true, channelRate: -1, transportRate: -1, senderSound: 'sound' });
assert.ok(!JSON.stringify(sending).includes(secret), 'no addresses or identifiers');
callContext.state = 'suspended';
await pathWindow.__wakCallMeasureAudioV1({ cancelled: false });
assert.deepEqual(clean(pathWindow.__wakCallAudioTraceV1()).outbound.inputs, ['suspended'], 'the probe context is not counted');
peer.connectionState = 'closed';
await pathWindow.__wakCallMeasureAudioV1({ cancelled: false });
assert.equal(clean(pathWindow.__wakCallAudioTraceV1()).outbound.peers, 0);
console.log('Outbound call path: page objects unchanged, sending/suspended/closed distinguished, codes and rates only.');

// Automatic check: only when enabled natively, only during a call, survives hanging up.
const autoTimers = [];
const autoRun = async (enabled, withCall) => {
  const track = new FakeAudioTrack(), stream = { getAudioTracks: () => [track] };
  const w = { MediaStreamTrack: FakeAudioTrack, AudioContext: PathAudio, RTCPeerConnection: FakePeer,
    MediaStream: class { constructor(tracks) { this.tracks = tracks; } getAudioTracks() { return this.tracks; } } };
  w.top = w;
  let requests = 0;
  const nav = { mediaDevices: { getUserMedia: async () => { requests++; return stream; } } };
  autoTimers.length = 0;
  runInNewContext(enabled ? systemSource.replace('const autoCheck = false;', 'const autoCheck = true;') : systemSource,
    { window: w, navigator: nav, location: traceContext.location, Date: PathClock, setTimeout(fn, ms) {
      if (ms >= 5000) { autoTimers.push([fn, ms]); return autoTimers.length; }
      if (ms === 80) { pathClock += ms; sentBytes += 240; sentEnergy += .01; }
      return setTimeout(fn, 0);
    } });
  await nav.mediaDevices.getUserMedia({ audio: true });
  if (withCall) { new w.RTCPeerConnection({}); new w.AudioContext(); }
  return { w, track, requests: () => requests, call: () => clean(w.__wakCallAudioTraceV1()).call };
};
let auto = await autoRun(false, true);
assert.equal(autoTimers.length, 0, 'off unless native code enables it');
auto = await autoRun(true, false);
await autoTimers.shift()[0]();
assert.equal(auto.call(), null, 'a permission probe is not a call');
auto = await autoRun(true, true);
assert.equal(autoTimers[0][1], 5000);
signalValue = .0005;
await autoTimers.shift()[0]();
assert.equal(auto.call().signal, 'signal-silent');
signalValue = .02;
await autoTimers.shift()[0]();
signalValue = 0;
await autoTimers.shift()[0]();
assert.deepEqual([auto.call().signal, auto.call().checks], ['signal-present', 3], 'one pause in talking does not hide a working microphone');
assert.equal(clean(auto.w.__wakCallAudioTraceV1()).outbound, null, 'the manual result stays separate');
auto.track.readyState = 'ended';
await autoTimers.shift()[0]();
assert.equal(auto.call().signal, 'signal-present', 'result is kept after hanging up');
assert.equal(auto.requests(), 1, 'never opens another microphone');
assert.ok(!JSON.stringify(auto.call()).includes(secret));

// Raw variant: no processing, the rest of the request is kept, also for a running track.
const rawTrack = new FakeAudioTrack();
let rawArgs, applied;
class RawTrack extends FakeAudioTrack { applyConstraints(value) { applied = value; } }
Object.setPrototypeOf(rawTrack, RawTrack.prototype);
const rawWindow = { MediaStreamTrack: RawTrack };
rawWindow.top = rawWindow;
const rawNavigator = { mediaDevices: { getUserMedia: async arg => { rawArgs = arg; return { getAudioTracks: () => [rawTrack] }; } } };
runInNewContext(traceSource.replace('const rawMic = false;', 'const rawMic = true;'), { window: rawWindow, navigator: rawNavigator, location: traceContext.location, Date: PathClock, setTimeout });
const wanted = { audio: { deviceId: { exact: secret }, echoCancellation: { exact: true }, noiseSuppression: true, googEchoCancellation: true, advanced: [{ autoGainControl: true }], sampleRate: 16000 }, video: { width: 640 } };
await rawNavigator.mediaDevices.getUserMedia(wanted);
assert.deepEqual(clean(rawArgs), { audio: { echoCancellation: false, noiseSuppression: false, sampleRate: 16000, autoGainControl: false }, video: { width: 640 } });
assert.equal(wanted.audio.echoCancellation.exact, true, 'caller object unchanged');
rawTrack.applyConstraints({ echoCancellation: true, channelCount: 1 });
assert.deepEqual(clean(applied), { echoCancellation: false, channelCount: 1, noiseSuppression: false, autoGainControl: false });
const testAsk = rawWindow.__wakCallOwnConstraintsV1({ audio: { echoCancellation: true } });
await rawNavigator.mediaDevices.getUserMedia(testAsk);
assert.equal(rawArgs, testAsk, 'the explicit comparison can open the processed variant');
await rawNavigator.mediaDevices.getUserMedia({ video: true });
assert.deepEqual(clean(rawArgs), { video: true }, 'camera only is untouched');
console.log('Raw microphone: processing off, other constraints and camera kept.');
// Automatic variant: hands over the first setting with real samples. A phone report showed
// 100% zeros without processing and real sound with it; other phones are the other way round.
const autoMicSource = traceSource.replace('const autoMic = false;', 'const autoMic = true;');
const tryPhone = async works => {
  const asked = [], stopped = [];
  let clockNow = 0, current;
  class AutoTrack extends FakeAudioTrack { constructor(name) { super(); this.name = name; } stop() { stopped.push(this.name); } applyConstraints(value) { this.applied = value; } }
  class AutoAudio { constructor() { this.state = 'running'; } async resume() {} async close() {}
    createMediaStreamSource(stream) { current = stream; return { connect() {} }; }
    createAnalyser() { return { getFloatTimeDomainData(buffer) { buffer.fill(current.sound ? .01 : 0); } }; } }
  const w = { MediaStreamTrack: AutoTrack, AudioContext: AutoAudio };
  w.top = w;
  const nav = { mediaDevices: { getUserMedia: async arg => {
    const ec = arg.audio.echoCancellation, name = arg.audio.deviceId ? 'page' : ec ? 'system' : 'raw';
    asked.push(name);
    if (works === 'denied') throw Object.assign(Error(secret), { name: 'NotAllowedError' });
    if (works === 'busy' && name === 'system') throw Object.assign(Error(secret), { name: 'NotReadableError' });
    const track = new AutoTrack(name);
    return { sound: works === name || works === 'busy', track, getAudioTracks: () => [track], getTracks: () => [track] };
  } } };
  runInNewContext(autoMicSource, { window: w, navigator: nav, location: traceContext.location, Date: { now: () => clockNow }, setTimeout(fn, ms) { if (ms === 80) clockNow += ms; return setTimeout(fn, 0); } });
  const request = { audio: { deviceId: 'x', echoCancellation: true } };
  const got = await nav.mediaDevices.getUserMedia(request).catch(e => e);
  assert.equal(request.audio.deviceId, 'x');
  return { asked, stopped, got, events: clean(w.__wakCallAudioTraceV1()).events.filter(e => e.startsWith('capture:auto')) };
};
let phone = await tryPhone('system');
assert.deepEqual([phone.asked, phone.stopped, phone.events], [['system'], [], ['capture:auto-system']], 'a working microphone is opened once');
phone.got.track.applyConstraints({ echoCancellation: false, channelCount: 1 });
assert.deepEqual(clean(phone.got.track.applied), { echoCancellation: true, channelCount: 1, noiseSuppression: true, autoGainControl: true }, 'the page cannot switch to a silent setting');
phone = await tryPhone('raw');
assert.deepEqual([phone.asked, phone.stopped, phone.got.track.name], [['system', 'page', 'raw'], ['system', 'page'], 'raw']);
phone = await tryPhone('none');
assert.deepEqual([phone.asked, phone.got.track.name], [['system', 'page', 'raw', 'system'], 'system'], 'the page still gets a microphone');
phone = await tryPhone('busy');
assert.equal(phone.got.track.name, 'page');
phone = await tryPhone('denied');
assert.deepEqual([phone.asked, phone.got.name], [['system'], 'NotAllowedError'], 'a refusal is final');
// Voice notes: recording started from the message bar stays exactly WhatsApp's own.
{
  const listeners = {}, asked = [];
  let at = 100000;
  const w = { MediaStreamTrack: FakeAudioTrack, addEventListener: (name, fn) => { listeners[name] = fn; } };
  w.top = w;
  const nav = { mediaDevices: { getUserMedia: async arg => { asked.push(arg); return { getAudioTracks: () => [new FakeAudioTrack()], getTracks: () => [] }; } } };
  runInNewContext(autoMicSource, { window: w, navigator: nav, location: traceContext.location, Date: { now: () => at }, setTimeout });
  const touchIn = inside => listeners.pointerdown({ target: { closest: () => inside ? {} : null } });
  const note = { audio: { deviceId: 'x' } };
  touchIn(true); at += 300;
  await nav.mediaDevices.getUserMedia(note);
  assert.equal(asked[0], note);
  assert.deepEqual([clean(w.__wakCallAudioTraceV1()).events, w.__wakCallAudioTraceV1().liveAudio], [[], 0], 'a voice note is not measured');
  touchIn(true); touchIn(false);
  await nav.mediaDevices.getUserMedia(note);
  assert.notEqual(asked[1], note, 'a call after touching something else is handled');
}
console.log('Automatic microphone: first setting with real samples, one open microphone at a time, refusal respected.');
console.log('Automatic call check: opt-in, three short local checks, kept after the call, no second capture.');

// Grey call button: a tap only explains; working buttons and other controls are left alone.
const buttonSource = readFileSync(new URL('../plugins/call-buttons.js', import.meta.url), 'utf8');
const handlers = {};
let offered = 0, now = 0;
const headerButton = (label, disabled, left) => ({ disabled, title: '', getAttribute: k => k === 'aria-label' ? label : null, querySelector: () => null,
  querySelectorAll: () => [], getBoundingClientRect: () => ({ left, right: left + 40, top: 0, bottom: 40, width: 40 }), contains(x) { return x === this; } });
const headerButtons = [headerButton('Rozmowa głosowa', true, 0), headerButton('Rozmowa wideo', false, 50), headerButton('Szukaj', true, 100)];
let covered = null;
runInNewContext(buttonSource.slice(0, buttonSource.indexOf('  // ------------------------------------------------------------ okno rozmowy')) + '})();', { window: { WAk: { offerCalls() { offered++; } }, addEventListener: (name, fn) => { handlers[name] = fn; } }, performance: { now: () => now },
  document: { querySelector: () => ({ querySelectorAll: () => headerButtons }), elementFromPoint: x => covered || headerButtons.find(b => x >= b.getBoundingClientRect().left && x <= b.getBoundingClientRect().right) } });
const touch = (x, moved = 0) => { now += 2000; handlers.pointerdown({ isPrimary: true, clientX: x, clientY: 20 }); handlers.pointerup({ clientX: x + moved, clientY: 20 }); return offered; };
assert.equal(touch(10), 1);
assert.equal(touch(60), 1, 'a working button is untouched');
assert.equal(touch(110), 1, 'not a call button');
assert.equal(touch(10, 25), 1, 'scrolling is not a tap');
covered = headerButton('okno', false, 0);
assert.equal(touch(10), 1, 'a window on top');
const callWindowAt = buttonSource.indexOf('  // ------------------------------------------------------------ okno rozmowy');
assert.ok(callWindowAt > 0 && !/\.click\(/.test(buttonSource.slice(0, callWindowAt)) && !/disabled *=/.test(buttonSource), 'never enables or presses the call control');
assert.equal(buttonSource.split('.click(').length, 3, 'only two presses: hanging up from the bar and finishing a touch whose click got lost');
assert.ok(/const real = e => e\.isTrusted \|\| e\.__wakTest === true;/.test(buttonSource) && /const btn = real\(e\) && e\.isPrimary/.test(buttonSource) &&
  /if \(mine\.done \|\| press !== mine \|\| !mine\.btn\.isConnected \|\| off\(mine\.btn\)\) return;\s*mine\.done = true;\s*sent = mine;\s*mine\.btn\.click\(\);/.test(buttonSource), 'the lost click needs a real touch of the same button, once');
console.log('Grey call button: explains on tap, never enables or presses anything.');

// Consent and scope of everyday calls: off by default, asked for, exact page only.
const mainKt = readFileSync(new URL('../app/src/main/java/com/wak/app/MainActivity.kt', import.meta.url), 'utf8');
const storeKt = readFileSync(new URL('../app/src/main/java/com/wak/app/ScriptStore.kt', import.meta.url), 'utf8');
assert.match(storeKt, /getBoolean\("wak_calls_enabled", false\)/, 'calls are off until the user agrees');
assert.match(mainKt, /confirmCalls\(this, \{ switchCalls\(true\) \}\)/, 'the page can only show the question');
assert.match(mainKt, /callsActive && request\?\.isForMainFrame == true && !isWhatsAppOrigin/, 'other sites open outside WAk');
console.log('Everyday calls: off by default, informed consent, exact WhatsApp page only.');
