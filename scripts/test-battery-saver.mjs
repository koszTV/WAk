import { readFileSync } from 'node:fs';
import { pageTest } from './page-test.mjs';

// One switch: animations end at once, but they do end, because the page waits for it.
pageTest({
  name: 'Battery saver: by itself on a weak battery, always or never, animations still report their end, remembered.',
  html: '<style>@keyframes k{from{opacity:0}to{opacity:1}}.k{animation:k 3s infinite}</style><div id="x"></div>',
  setup: `const battery = Object.assign(new EventTarget(), { level: 0.8, charging: false }); navigator.getBattery = async () => battery; window.WAk = { setOverlayOpen: v => { window.over = v; } }; window.__wakHandleBack = () => 'page';`,
  plugins: [readFileSync(new URL('../plugins/battery-saver.js', import.meta.url), 'utf8')],
  body: `
  let told = 0; window.addEventListener('wak-saver', () => told++);
  const on = () => root.classList.contains('wak-saver'), level = (l, c) => { battery.level = l; battery.charging = c; battery.dispatchEvent(new Event('levelchange')); };
  run(0); await wait(100); check(!on(), 'saves with a full battery');
  level(0.2, false); check(on() && told === 1, 'weak battery'); level(0.2, true); check(!on(), 'saves while charging');
  __wakHubTools['battery-saver.js'](); const q = s => $('#wak-battery-saver').shadowRoot.querySelector(s); check(window.over === true, 'penguin over the window');
  q('[data-mode=on]').click(); check(on() && localStorage.wak_battery_saver_v1 === 'on' && q('[data-mode=on]').getAttribute('aria-checked') === 'true', 'always');
  $('#x').className = 'k'; const look = getComputedStyle($('#x')); check(look.animationName === 'k' && parseFloat(look.animationDuration) > 0 && parseFloat(look.animationDuration) < 0.001 && look.animationIterationCount === '1', 'animation: ' + look.animation);
  check(window.__wakHandleBack() === true && !$('#wak-battery-saver') && window.__wakHandleBack() === 'page', 'back');
  __wakHubTools['battery-saver.js'](); q('[data-mode=off]').click(); level(0.05, false); check(!on(), 'never');
  delete window.__wakBatterySaver; localStorage.wak_battery_saver_v1 = 'on'; run(0); check(on(), 'forgotten after a reload');`
});
