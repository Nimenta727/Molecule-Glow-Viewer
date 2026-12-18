// Opens a structure in the real Viewer (Playwright + Chromium, the repository served by request interception), applies a look pack the way the view panel does (with its colours and the
// representation it is made for) and saves a screenshot. For checking a look pack by eye against its reference.
// Usage: node tools/look-pack-shot.cjs <PDB id> <pack id> <output.png> [fixtures-dir]     e.g.  node tools/look-pack-shot.cjs 1KX5 glow.cinematic-plum docs/images/look-cinematic-plum.png
// Structures come from the fixtures directory (<ID>.cif) if present, otherwise from RCSB. SHOT_W / SHOT_H set the page size; SHOT_ZOOM (default 1) moves the camera closer.
const { chromium } = require('playwright'); const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..'), ORIGIN = 'http://localhost:8765', [ID, PACK, OUT] = process.argv.slice(2), FIXTURES = path.resolve(process.argv[5] || path.join(ROOT, 'desktop/dist/smoke-structures'));
if (!ID || !PACK || !OUT) { console.error('usage: node tools/look-pack-shot.cjs <PDB id> <pack id> <output.png> [fixtures-dir]'); process.exit(2); }
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glow': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: Number(process.env.SHOT_W || 1360), height: Number(process.env.SHOT_H || 900) }, deviceScaleFactor: 1 });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url()), cdn = /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\/(.+)$/.exec(url.href), rcsb = /^https:\/\/files\.rcsb\.org\/download\/([0-9A-Za-z]{4})\.cif$/.exec(url.href);
    if (cdn) { const f = [path.join(ROOT, 'desktop/vendor/three', cdn[1]), path.join(ROOT, 'desktop/node_modules/three', cdn[1])].find((file) => fs.existsSync(file)); return f ? route.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(f) }) : route.continue(); }
    if (rcsb) { const f = path.join(FIXTURES, rcsb[1].toUpperCase() + '.cif'); return fs.existsSync(f) ? route.fulfill({ status: 200, contentType: 'text/plain', body: fs.readFileSync(f) }) : route.continue(); }
    if (url.origin !== ORIGIN) return route.continue();
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] ?? 'application/octet-stream', body: fs.readFileSync(file) });
  });
  const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${ORIGIN}/apps/viewer-web/index.html?startup=skip`);
  await page.waitForFunction(() => window.glow, null, { timeout: 60000 });
  console.log('load:', JSON.stringify(await page.evaluate((id) => window.glow.load({ pdb: id }), ID)).slice(0, 200));
  const result = await page.evaluate((id) => window.glow.lookPack(id, { recolor: true, restyle: true }), PACK);
  console.log('lookPack:', JSON.stringify(result));
  const zoom = Number(process.env.SHOT_ZOOM || 1);
  if (zoom !== 1) await page.evaluate(async (z) => { const r = await window.glow.camera(); const c = r.camera ?? r; const t = c.target ?? [0, 0, 0]; await window.glow.camera({ position: c.position.map((v, i) => t[i] + (v - t[i]) / z), target: t }); }, zoom).catch((e) => console.log('zoom:', e.message));
  await page.waitForTimeout(5000);
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  await page.screenshot({ path: OUT });
  console.log('representation:', await page.evaluate(() => window.glow.info().representation), '| errors:', errors.slice(0, 5));
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
