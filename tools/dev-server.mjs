#!/usr/bin/env node
// Development only, never packaged: serves the repository to this computer and reloads the open pages when a source file is saved.
//   npm run dev                                  opens the new Viewer in the browser
//   node tools/dev-server.mjs [--port 8000] [--open]
// What is on screen is kept across the reload by tools/dev-client.js. A file with a syntax error does not reload anything: the page keeps running the last good code and shows where the error is.
// A change in src/ rebuilds the classic version first (tools/sync-copies.mjs).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WATCHED = ['apps', 'packages', 'plugins', 'src', 'web', 'workshop'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.glow': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.cif': 'text/plain; charset=utf-8', '.pdb': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };

/** Which kind of change a repository path is: null (nothing on a page depends on it), 'classic-source', 'classic', 'style' or 'app'. */
export function changeKind(file) {
  const parts = file.split('/');
  if (!WATCHED.includes(parts[0]) || parts.some((part) => part.startsWith('.') || part === 'test' || part === 'node_modules') || !/\.(mjs|js|css|html|json|glow|jpg|png|svg)$/.test(file)) return null;
  if (parts[0] === 'web') return 'classic';
  if (parts[0] === 'src') return 'classic-source';
  return file.endsWith('.css') ? 'style' : 'app';
}

/** The file a request asks for, or null when it is outside the repository or hidden (.git, .env). */
export function resolveRequest(root, pathname) {
  let decoded; try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (/[\\\0:]/.test(decoded) || decoded.split('/').some((part) => part.startsWith('.'))) return null;
  const file = path.join(root, decoded);
  return file === root || file.startsWith(root.endsWith(path.sep) ? root : root + path.sep) ? file : null;
}

/** The page with the development script as the first thing in its head, so it runs before the application. */
export const withClient = (html, version) => html.replace(/<head[^>]*>/i, (head) => `${head}<script src="/__dev/client.js" data-version="${version}"></script>`);

const run = (args, cwd) => new Promise((resolve) => {
  const child = spawn(process.execPath, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }); let output = '';
  child.stdout.on('data', (data) => { output += data; }); child.stderr.on('data', (data) => { output += data; });
  child.on('error', (error) => resolve({ ok: false, output: error.message })); child.on('close', (code) => resolve({ ok: code === 0, output }));
});

/** The first error of a saved file as "file:line message", or '' when it can be read. */
export async function problemIn(root, file) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) return '';   // deleted: whoever still imports it will say so in the page
  if (file.endsWith('.json')) { try { JSON.parse(fs.readFileSync(full, 'utf8')); return ''; } catch (error) { return `${file} ${error.message}`; } }
  if (!/\.(mjs|js)$/.test(file)) return '';
  const { ok, output } = await run(['--check', full], root);
  if (ok) return '';
  const line = /:(\d+)\r?\n/.exec(output)?.[1], message = /^\w*Error: .*$/m.exec(output)?.[0] ?? output.trim().slice(0, 200);
  return `${file}${line ? `:${line}` : ''} ${message}`;
}

export async function startDevServer({ root, port = 8000, tries = 10, log = console.log, build = () => run([path.join(root, 'tools/sync-copies.mjs')], root) }) {
  root = path.resolve(root);
  const clients = new Set(), problems = new Map(), stamps = new Map(), pending = new Set(), watchers = [];
  let version = Date.now(), timer, working = false;
  const send = (client, data) => client.write(`data: ${JSON.stringify(data)}\n\n`);
  const broadcast = (data) => { for (const client of clients) send(client, data); };

  const stampOf = (file) => { try { const stat = fs.statSync(path.join(root, file)); return `${stat.mtimeMs}:${stat.size}`; } catch { return ''; } };

  async function flush() {
    if (working) return;
    working = true;
    try {
      while (pending.size) {
        const files = [...pending]; pending.clear();
        const kinds = new Set(files.map(changeKind));
        for (const file of files) { const problem = changeKind(file) === 'classic-source' && !file.startsWith('src/ui/startup') ? '' : await problemIn(root, file); if (problem) problems.set(file, problem); else problems.delete(file); }
        if (kinds.has('classic-source')) { const { ok, output } = await build(); if (ok) problems.delete('src'); else problems.set('src', `经典版没有构建成功：${output.trim().slice(-300)}`);
          for (const built of ['web/index.html', 'web/dev.html']) { const stamp = stampOf(built); if (stamp) stamps.set(built, stamp); pending.delete(built); } }   // its own output is not a second change
        if (problems.size) { log(`✗ ${[...problems.values()].join('\n  ')}`); broadcast({ type: 'problem', text: [...problems.values()].join('\n') }); continue; }
        if ([...kinds].every((kind) => kind === 'style')) { log(`样式 ${files.join('、')}`); broadcast({ type: 'style', files }); continue; }
        version++;
        log(`刷新 ${files.slice(0, 4).join('、')}${files.length > 4 ? ` 等 ${files.length} 个文件` : ''}`);
        broadcast({ type: 'reload', version, classic: kinds.has('classic') || kinds.has('classic-source'), apps: [...kinds].some((kind) => kind !== 'classic') });
      }
    } finally { working = false; }
  }
  function changed(file) {
    if (!changeKind(file)) return;
    let stamp = 'gone';
    try { const stat = fs.statSync(path.join(root, file)); if (stat.isDirectory()) return; stamp = `${stat.mtimeMs}:${stat.size}`; if (!stamps.has(file) && stat.mtimeMs < started) return; } catch { /* deleted */ }
    if (stamps.get(file) === stamp) return;   // Windows also reports a file that was only read, and one save several times
    stamps.set(file, stamp); pending.add(file);
    clearTimeout(timer); timer = setTimeout(flush, 250);
  }
  const started = Date.now() - 1000;

  const server = http.createServer((request, response) => {
    const answer = (status, type, body) => { response.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); response.end(request.method === 'HEAD' ? undefined : body); };
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(request.headers.host ?? '')) return answer(403, 'text/plain', 'localhost only');   // another site must not reach these files through a name that points here
    if (!['GET', 'HEAD'].includes(request.method)) return answer(405, 'text/plain', 'GET only');
    let url; try { url = new URL(request.url, 'http://localhost'); } catch { return answer(400, 'text/plain', 'bad request'); }
    if (url.pathname === '/__dev/client.js') return answer(200, TYPES['.js'], fs.readFileSync(new URL('./dev-client.js', import.meta.url)));
    if (url.pathname === '/__dev/events') {
      response.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); clients.add(response); request.on('close', () => clients.delete(response));
      send(response, { type: 'hello', version }); if (problems.size) send(response, { type: 'problem', text: [...problems.values()].join('\n') });
      return undefined;
    }
    if (url.pathname === '/') { response.writeHead(302, { location: '/apps/viewer-web/' }); return response.end(); }
    let file = resolveRequest(root, url.pathname);
    try {
      if (file && fs.statSync(file).isDirectory()) {
        if (!url.pathname.endsWith('/')) { response.writeHead(302, { location: `${url.pathname.replace(/^\/+/, '/')}/${url.search}` }); return response.end(); }
        file = path.join(file, 'index.html');
      }
      const type = TYPES[path.extname(file ?? '').toLowerCase()] ?? 'application/octet-stream', body = file && fs.readFileSync(file);
      if (!body) return answer(404, 'text/plain', 'not found');
      return answer(200, type, type.startsWith('text/html') ? withClient(body.toString('utf8'), version) : body);
    } catch { return answer(404, 'text/plain', 'not found'); }
  });
  for (let attempt = 0; ; attempt++) {
    try { await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port ? port + attempt : 0, '127.0.0.1', () => { server.off('error', reject); resolve(); }); }); break; }
    catch (error) { if (!['EADDRINUSE', 'EACCES'].includes(error.code) || attempt + 1 >= tries) throw error; }
  }
  for (const directory of WATCHED) if (fs.existsSync(path.join(root, directory))) {
    watchers.push(fs.watch(path.join(root, directory), { recursive: true }, (_event, name) => { if (name) changed(`${directory}/${String(name).replaceAll('\\', '/')}`); }));
  }
  return { port: server.address().port, close: () => new Promise((resolve) => { clearTimeout(timer); for (const watcher of watchers) watcher.close(); for (const client of clients) client.end(); server.close(resolve); server.closeAllConnections(); }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = process.argv.indexOf('--port'), wanted = at > 0 ? Number(process.argv[at + 1]) : 8000;
  if (!Number.isInteger(wanted) || wanted < 1 || wanted > 65535) { console.error('--port 应为 1 到 65535 的整数'); process.exit(1); }
  if (!fs.existsSync(path.join(root, 'node_modules'))) { console.error('还没有安装依赖，请先运行 npm ci'); process.exit(1); }
  const { port } = await startDevServer({ root, port: wanted }), base = `http://localhost:${port}`;
  if (port !== wanted) console.log(`端口 ${wanted} 已被占用，改用 ${port}。`);
  console.log(`新 Viewer  ${base}/apps/viewer-web/\nStudio     ${base}/apps/studio-web/\n经典版     ${base}/web/\n\n保存文件后网页会自动刷新，并恢复打开的内容和视角。按 Ctrl+C 停止。\n`);
  if (process.argv.includes('--open')) {
    const url = `${base}/apps/viewer-web/`, [command, args] = process.platform === 'win32' ? ['explorer.exe', [url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
    spawn(command, args, { stdio: 'ignore', detached: true }).on('error', () => console.log(`请自己打开 ${url}`)).unref();
  }
}
