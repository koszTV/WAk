import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

const mobile = readFileSync(new URL('../plugins/mobile-view-v68.js', import.meta.url), 'utf8');
const modal = readFileSync(new URL('../plugins/modal-fix.js', import.meta.url), 'utf8');
function section(source, from, to) {
  const a = source.indexOf(from), b = source.indexOf(to, a + from.length);
  assert.ok(a >= 0 && b > a, 'Missing fixture section: ' + from);
  return source.slice(a, b);
}
// Run the production functions and scoped CSS using real browser layout, against
// a synthetic message row. No session, network calls or chat data.
const gutterCss = section(modal, '      /* Reserve a gutter', '      /* Zapasowy przycisk');
const barCode = section(modal, '  function findSelectionBarInMain()', '  function findForwardBtnInSelBar');
const countPattern = modal.match(/const SEL_COUNT_RE = [^;]+;/)?.[0];
assert.ok(countPattern);
const gutterCode = section(modal, '  const selectionOffsets = new Map();', '  function syncSelectionMode()');
const navCode = section(mobile, ' function readNativeActiveTab(map)', ' function switchBottomTab(tabId)');
const html = `<!doctype html><html class="wak-v62 wak-mode-chat wak-mod-sel-open">
<head><meta charset="utf-8"><style>
body{margin:0} #main{width:392px;overflow:hidden}
html.wak-v62.wak-mode-chat #main [role="row"]{position:relative;box-sizing:border-box;padding-left:0!important;height:70px;width:100%}
.message-in,.message-out{width:200px;padding:4px}
#bar{position:fixed;bottom:0;height:40px;line-height:24px;width:320px}
.select-control{position:absolute;left:-18px;top:15px;width:24px;height:24px;padding:0}
${gutterCss}
</style></head>
<body><main id="main">
<div role="row" id="r1"><button class="select-control" role="checkbox" id="check1" aria-checked="false"><span data-icon="checkbox-round"></span></button><div class="message-in">Example</div></div>
<div role="row" id="r2"><button class="select-control" role="checkbox" id="check2" aria-checked="true"><span data-icon="checkbox-round-checked"></span></button><div class="message-out">Example</div></div>
<div role="row" id="r3"><button class="select-control" role="checkbox" id="check3" aria-checked="false"></button><div data-id="ABC" class="bubble">Bez klas message-in/out, jak na telefonie<input id="answer" type="checkbox"></div></div>
<div role="row" id="poll"><div class="message-in"><div data-testid="poll-option"><input id="poll-input" type="checkbox"></div></div></div>
<footer id="bar"><span>Wybrano 1</span><button>Przekaż</button></footer></main>
<nav id="native"><button id="native-chats" aria-selected="true">Chats</button><button id="native-calls" aria-selected="false">Calls</button><button id="native-profile" aria-selected="false">Profile</button></nav>
<nav id="wak-bottom-nav">${['chats','calls','profile'].map(t => '<button class="wbn-tab" data-tab="'+t+'"><span class="wbn-pill"><span class="wbn-badge"></span></span></button>').join('')}</nav>
<button id="metaFab"></button>
<script>
try {
const check = (v,m) => {if(!v) throw Error(m)};
${gutterCode}
const main = document.querySelector('#main'), bar = document.querySelector('#bar');
const getVh=()=>window.innerHeight;
const stripZeroWidth=s=>s.replace(/[\\u200b-\\u200d\\ufeff]/g,'');
${countPattern}
${barCode}
check(findSelectionBarInMain()?.bar===bar,'selection count in span with text actions was not recognized');
const c1 = document.querySelector('#check1'), c2 = document.querySelector('#check2');
let clicked = 0;
c1.addEventListener('click', () => clicked++);
for(const width of [320,392,480]) {
 main.style.width=width+'px';
 syncSelectionGutters(main,bar,width);
 check(c1.getBoundingClientRect().left>=8 && c2.getBoundingClientRect().left>=8,'clipped checkbox @'+width);
 check(document.querySelector('#check3').getBoundingClientRect().left>=8,'clipped checkbox in a row without message classes'); check(!document.getElementById('answer').hasAttribute('data-wak-mod-selchk'),'an answer of a poll moved');
 check(c1.getBoundingClientRect().right<=width,'checkbox outside screen');
 check(document.getElementById('r1').querySelector('.message-in').getBoundingClientRect().left>=40,'missing message gutter');
 const prev=c1.getBoundingClientRect().left;
 syncSelectionGutters(main,bar,width);
 check(c1.getBoundingClientRect().left===prev,'shift accumulated');
 check(!document.getElementById('poll-input').hasAttribute('data-wak-mod-selchk'),'poll modified');
}
// Deleting, measured on the phone: the page itself moves the row 40 px to the right, so its right side left the screen.
const r3=document.getElementById('r3'), b3=r3.querySelector('.bubble'), c3=document.getElementById('check3'); r3.style.cssText='left:40px'; c3.style.left='-18px'; b3.style.cssText='width:120px;margin-left:auto'; main.style.width='392px';
syncSelectionGutters(main,bar,392); syncSelectionGutters(main,bar,392);
check(b3.getBoundingClientRect().right<=392,'message cut on the right while deleting: '+b3.getBoundingClientRect().right); check(c3.getBoundingClientRect().left>=8&&c3.getBoundingClientRect().left<40,'checkbox while deleting');
r3.style.cssText=''; syncSelectionGutters(main,bar,392); check(r3.getAttribute('data-wak-mod-selrow')==='1'&&c3.getBoundingClientRect().left>=8,'choosing after deleting'); main.style.width='480px';
c1.click();check(clicked===1,'native handler lost');
c2.remove();syncSelectionGutters(main,bar,480);
check(!document.getElementById('r2').hasAttribute('data-wak-mod-selrow'),'stale gutter');
clearSelectionGutters();
check(!c1.hasAttribute('data-wak-mod-selchk')&&c1.getBoundingClientRect().left===-18,'cleanup failed');
check(!document.querySelector('[data-wak-mod-selrow]'),'stale row');
const TAB_DEFS=['chats','calls','profile'].map(id=>({id}));
const bottomNav=document.getElementById('wak-bottom-nav'),metaFab=document.getElementById('metaFab');
const curRailEl=document.getElementById('native');
const mapRailButtons=()=>Object.fromEntries(TAB_DEFS.map(d=>[d.id,document.getElementById('native-'+d.id)]));
let railMap=mapRailButtons(),activeTab='chats',tabIntentUntil=0,callsSubView='list',hasCallsSplit=false;
function updateCallsFabIcon(){}
${navCode}
function active() {return [...bottomNav.querySelectorAll('.is-active')].map(e=>e.dataset.tab).join(',')}
function selectNative(id){for (const d of TAB_DEFS) railMap[d.id].setAttribute('aria-selected',String(id===d.id))}
syncBottomNavUI(); check(active()==='chats','initial state');
activeTab='calls';tabIntentUntil=1000;
reconcileActiveTab(500);syncBottomNavUI();check(activeTab==='calls'&&active()==='chats','in-flight tab unexpectedly confirmed');
selectNative('calls');reconcileActiveTab(700);syncBottomNavUI();check(active()==='calls'&&tabIntentUntil===0,'native call tab not confirmed');
activeTab='profile';tabIntentUntil=1500;selectNative('calls');reconcileActiveTab(1600);syncBottomNavUI();check(activeTab==='calls'&&active()==='calls','ignored navigation did not recover');
selectNative('profile');reconcileActiveTab(1700);syncBottomNavUI();check(active()==='profile'&&bottomNav.querySelectorAll('[aria-current="page"]').length===1,'profile not synced');
selectNative(null);activeTab='chats';syncBottomNavUI();check(active()==='chats','fallback failed');
document.body.setAttribute('data-result','pass');
} catch(e) { document.body.setAttribute('data-result','fail'); document.body.append(e.message); }
</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), 'wak-ui-'));
try {
  const file=join(dir,'fixture.html');
  writeFileSync(file,html);
  const candidates = [process.env.CHROMIUM_BIN, 'chromium', 'google-chrome', 'google-chrome-stable', 'chromium-browser'].filter(Boolean);
  const browser = candidates.find(c => spawnSync(c,['--version'],{stdio:'ignore'}).status===0);
  assert.ok(browser, 'Install Chromium or set CHROMIUM_BIN');
  // Seen on GitHub: the first start of the browser may end well and print nothing at all. Only that is repeated, never a failed check.
  const open=()=>spawnSync(browser,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--user-data-dir='+join(dir,'profile'),'--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:2*1024*1024});
  let res=open();
  for(let i=0;i<2&&res.status===0&&!res.stdout.trim();i++){console.log('The browser printed nothing, once more.');res=open();}
  assert.equal(res.status,0,res.error?.message || res.stderr);
  assert.match(res.stdout,/<body[^>]*data-result="pass"/,res.stdout.slice(-600));
  console.log('Mobile UI fixture: clickable selection gutters at 320/392/480px, cleanup, tab state, rejected navigation and fallback OK.');
} finally { rmSync(dir,{recursive:true,force:true}); }
