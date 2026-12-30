import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';

/** Runs [body] (an async script with wait() and check()) in Chromium on a phone-sized page. [setup] runs before it. */
export function pageTest({ name, html = '', setup = '', plugins, body }) {
  const text = s => JSON.stringify(s).replaceAll('</', '<\\/');
  const page = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">${html}<script>
const wait = ms => new Promise(r => setTimeout(r, ms)), check = (ok, why) => { if (!ok) throw Error(why); }, $ = q => document.querySelector(q), root = document.documentElement;
const until = async (f, why) => { for (let i = 0; i < 60; i++) { if (f()) return; await wait(50); } throw Error(why); };
const run = i => (0, eval)(${text(plugins)}[i]);
${setup}
(async () => { try { ${body}
  document.body.dataset.result = 'pass'; } catch (e) { document.body.dataset.result = 'fail'; document.body.dataset.reason = e.message + ' ' + String(e.stack).split('\\n')[1]; } })();
</script></body></html>`;
  const dir = mkdtempSync(join(tmpdir(), 'wak-page-'));
  try {
    writeFileSync(join(dir, 'index.html'), page);
    const out = spawnSync(process.env.CHROMIUM_BIN || 'chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--window-size=500,850', '--virtual-time-budget=90000', '--user-data-dir=' + join(dir, 'p'), '--dump-dom', 'file://' + join(dir, 'index.html')], { encoding: 'utf8', timeout: 60000, maxBuffer: 1 << 26 });
    const tag = /<body[^>]*>/.exec(out.stdout || '')?.[0] || String(out.stderr).slice(-500);
    assert.ok(tag.includes('data-result="pass"'), tag);
    console.log(name);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
