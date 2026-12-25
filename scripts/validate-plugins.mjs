import { readFileSync, readdirSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const root = new URL('../plugins/', import.meta.url);
const catalog = readFileSync(new URL('List.json', root));
assert.ok(catalog.length > 0 && catalog.length <= 64 * 1024);
const entries = JSON.parse(catalog.toString('utf8'));
assert.ok(Array.isArray(entries) && entries.length > 0 && entries.length <= 64);
const names = new Set();
let total = catalog.length;
for (const plugin of entries) {
  assert.match(plugin.file, /^[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.js$/);
  assert.ok(!names.has(plugin.file), 'Duplicate plugin: ' + plugin.file);
  names.add(plugin.file);
  assert.ok(typeof plugin.enabled === 'boolean');
  assert.ok(plugin.tool === undefined || (typeof plugin.tool === 'string' && plugin.tool.length <= 60 && plugin.optional === true));
  const bytes = readFileSync(new URL(plugin.file, root));
  assert.ok(bytes.length > 0 && bytes.length <= 512 * 1024);
  total += bytes.length;
  // Match WAk's WebView injection wrapper. Parse only; don't run plugins in CI.
  new Script('if (true) { try {\n' + bytes.toString('utf8') + '\n} catch (e) { console.error(e); } }', { filename: plugin.file });
}
assert.ok(total <= 4 * 1024 * 1024);
for (const file of readdirSync(root)) {
  if (file.endsWith('.js')) assert.ok(names.has(file), 'Unlisted plugin: ' + file);
}
console.log('Validated ' + names.size + ' plugins in List.json.');
