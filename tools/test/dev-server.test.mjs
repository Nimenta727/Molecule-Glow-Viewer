import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { changeKind, problemIn, resolveRequest, startDevServer, withClient } from '../dev-server.mjs';

const get = (port, target, headers = {}) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port, path: target, headers }, (response) => { let body = ''; response.on('data', (part) => { body += part; }); response.on('end', () => resolve({ status: response.statusCode, headers: response.headers, body })); }).on('error', reject));

test('only files a page depends on count as a change', () => {
  assert.equal(changeKind('apps/viewer-web/main.mjs'), 'app'); assert.equal(changeKind('apps/viewer-web/viewer.css'), 'style');
  assert.equal(changeKind('src/ui/controls.js'), 'classic-source'); assert.equal(changeKind('web/index.html'), 'classic');
  for (const file of ['docs/STATUS.md', 'apps/viewer-web/README.md', 'plugins/structure/test/parser.test.mjs', 'tools/build.mjs', 'apps/.main.mjs.swp', 'apps/viewer-web/main.mjs~']) assert.equal(changeKind(file), null, file);
});

test('requests cannot leave the repository or read hidden files', () => {
  const root = path.resolve('/repo');
  assert.equal(resolveRequest(root, '/apps/a.mjs'), path.join(root, 'apps/a.mjs'));
  for (const wanted of ['/../secret', '/%2e%2e/secret', '/..%2fsecret', '/..%5csecret', '/.git/config', '/apps/.env', '/C:/Windows/win.ini', '/%00', '/%zz']) assert.equal(resolveRequest(root, wanted), null, wanted);
});

test('the development script comes first in the page', () => assert.match(withClient('<html><head lang="x">\n<script>a</script>', 7), /<head lang="x"><script src="\/__dev\/client\.js" data-version="7"><\/script>\n<script>a/));

test('a saved file reloads, a broken one is reported with its line, a style is swapped, and only this computer is answered', { timeout: 30000 }, async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'glow-dev-')), file = path.join(root, 'apps/a.mjs'); fs.mkdirSync(path.join(root, 'apps')); fs.mkdirSync(path.join(root, 'src')); fs.writeFileSync(file, 'export const a = 1;\n'); fs.writeFileSync(path.join(root, 'apps/index.html'), '<head></head>');
  let builds = 0; const server = await startDevServer({ root, port: 0, log: () => {}, build: async () => { builds++; return { ok: true, output: '' }; } });
  const events = []; let stream;
  t.after(async () => { stream?.destroy(); await server.close(); fs.rmSync(root, { recursive: true, force: true }); });
  await new Promise((resolve) => http.get({ host: '127.0.0.1', port: server.port, path: '/__dev/events' }, (response) => { stream = response; response.on('error', () => {}); response.on('data', (data) => { for (const line of String(data).split('\n')) if (line.startsWith('data: ')) events.push(JSON.parse(line.slice(6))); resolve(); }); }));
  const next = async () => { const from = events.length; for (let i = 0; i < 200 && events.length === from; i++) await new Promise((resolve) => setTimeout(resolve, 50)); return events.at(-1); };
  assert.equal(events[0].type, 'hello');
  const page = await get(server.port, '/apps/'); assert.match(page.body, /__dev\/client\.js/); assert.equal(page.headers['cache-control'], 'no-store');
  assert.equal((await get(server.port, '/apps/', { host: 'evil.example' })).status, 403); assert.equal((await get(server.port, '/apps/none.mjs')).status, 404);
  let event = next(); fs.writeFileSync(file, 'export const a = 22;\n'); event = await event; assert.equal(event.type, 'reload'); assert.ok(event.apps && !event.classic && event.version > events[0].version);
  event = next(); fs.writeFileSync(file, 'export const b = 1;\nexport const a = ;\n'); event = await event; assert.equal(event.type, 'problem'); assert.match(event.text, /^apps\/a\.mjs:2 SyntaxError/);
  event = next(); fs.writeFileSync(file, 'export const a = 333;\n'); assert.equal((await event).type, 'reload');
  event = next(); fs.writeFileSync(path.join(root, 'apps/a.css'), 'a{}'); assert.deepEqual(await event, { type: 'style', files: ['apps/a.css'] });
  event = next(); fs.writeFileSync(path.join(root, 'src/a.js'), 'a();'); event = await event; assert.ok(event.type === 'reload' && event.classic); assert.equal(builds, 1);
  fs.writeFileSync(path.join(root, 'apps/a.json'), '{'); assert.match(await problemIn(root, 'apps/a.json'), /^apps\/a\.json /);
});
