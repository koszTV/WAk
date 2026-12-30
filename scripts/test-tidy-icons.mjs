import { readFileSync } from 'node:fs';
import { pageTest } from './page-test.mjs';

// Floating icons hide by half after a while, but tapping, dragging and the remembered place work as before.
const icon = (id, css) => `<div id="${id}" data-wak-hub-shortcut="1" style="position:fixed;top:200px;width:42px;height:42px;${css}"></div>`;
pageTest({
  name: 'Tidy icons: half behind the nearer edge after 4 s, back on touch at the same place, only paler in the middle.',
  html: icon('a', 'left:10px') + icon('b', 'right:12px') + icon('c', 'left:200px'),
  plugins: [readFileSync(process.env.TIDY_PLUGIN || new URL('../plugins/tidy-icons.js', import.meta.url), 'utf8')],
  body: `
  // Without a window no frames come, so running transitions are finished by hand.
  const box = id => { document.getAnimations().forEach(a => a.finish()); return document.getElementById(id).getBoundingClientRect(); }, was = box('a').left;
  run(0); await wait(3000); check(box('a').left === was, 'hides too early');
  await wait(1800);
  check(Math.abs(box('a').left + 21) < 2, 'left one: ' + box('a').left); check(Math.abs(box('b').left - innerWidth + 21) < 2, 'right one: ' + box('b').left);
  check(box('c').left === 200 && getComputedStyle($('#c')).opacity === '0.5', 'the one in the middle runs away');
  let seen = null; $('#a').addEventListener('pointerdown', () => { seen = box('a').left; });
  $('#a').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); check(seen === was, 'the icon learns a wrong place: ' + seen);
  check(document.elementFromPoint(5, 220) === $('#a'), 'the icon runs from under the finger, so the tap is lost');
  await wait(4600); check(document.elementFromPoint(5, 220) !== $('#a'), 'takes taps beside the icon for ever'); check(box('a').left === was, 'hides under the finger');
  $('#a').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); await wait(4800); check(Math.abs(box('a').left + 21) < 2, 'does not hide again');
  check($('#a').style.left === '10px', 'the remembered place changed');
  // an icon made again later
  $('#b').remove(); const n = document.createElement('div'); n.dataset.wakHubShortcut = '1'; n.id = 'n'; n.style.cssText = 'position:fixed;left:8px;top:300px;width:40px;height:40px'; document.body.append(n);
  await wait(4900); check(box('n').left < 0, 'a new icon is not covered');`
});
