import { createServer } from 'node:http';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

// WhatsApp sometimes sends "/" to "/login/", and that answer forbids the microphone and the camera for as long as the page lives.
// A real server is needed: the ban is in a header.
const source = readFileSync(process.env.CAMERA_PLUGIN || new URL('../plugins/call-camera.js', import.meta.url), 'utf8').replaceAll('</script', '<\\/script');
const html = `<!doctype html><html><head><script>${source}</script></head><body><script>
const p = document.featurePolicy; document.body.dataset.result = !p ? 'unknown' : p.allowsFeature('microphone') && p.allowsFeature('camera') ? 'allowed' : 'barred';
</script></body></html>`;

async function open(path, bans) {
  let asked = 0; // how many times "/" was wanted
  const server = createServer((req, res) => {
    if (req.url === '/favicon.ico') { res.writeHead(404); return res.end(); }
    if (req.url === '/' && asked++ < bans) { res.writeHead(302, { location: '/login/' }); return res.end(); }
    const no = req.url !== '/';
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'permissions-policy': no ? 'camera=(), microphone=()' : 'camera=(self), microphone=(self)' });
    res.end(html);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const dir = mkdtempSync(join(tmpdir(), 'wak-barred-'));
  try {
    const out = await new Promise((resolve, reject) => {
      const child = spawn(process.env.CHROMIUM_BIN || 'chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--user-data-dir=' + join(dir, 'p'), '--timeout=4000', '--dump-dom', `http://127.0.0.1:${server.address().port}${path}`], { stdio: ['ignore', 'pipe', 'ignore'] });
      let text = ''; child.stdout.on('data', d => text += d);
      const timer = setTimeout(() => child.kill('SIGKILL'), 25000);
      child.on('error', reject); child.on('close', () => { clearTimeout(timer); resolve(text); });
    });
    return [/data-result="(\w+)"/.exec(out)?.[1], asked];
  } finally { server.close(); server.closeAllConnections(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); }
}
const [plain, once, always, other] = await Promise.all([open('/', 0), open('/', 1), open('/', 99), open('/send/', 0)]);
assert.deepEqual(plain, ['allowed', 1], 'an ordinary page is loaded once');
assert.deepEqual(once, ['allowed', 2], 'a page that started at /login/ gets its microphone and camera back');
assert.deepEqual(always, ['barred', 3], 'two more tries and no loop');
assert.deepEqual(other, ['barred', 0], 'other addresses are left alone');
console.log('Barred page: loaded again once from /login/, at most twice, other addresses left alone OK.');
