// The original view in a real browser: a coordinate file opens in it, every atom of the file is drawn, an atom can be clicked, and every simplified representation is still one choice away and back.
//   node tools/original-view-check.cjs <folder of PDB .cif files> <out-dir> [ids, e.g. 1AKE,1K4C]        (CHANNEL=chrome uses the installed Chrome instead of Playwright's own browser)
const { chromium } = require('playwright'); const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..'), ORIGIN = 'http://localhost:8765', FIXTURES = process.argv[2], OUT = process.argv[3], IDS = (process.argv[4] ?? '1AKE,1K4C').split(',');
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route('**/*', (route) => {
    const url = new URL(route.request().url()), cdn = /^https:\/\/cdn\.jsdelivr\.net\/npm\/three@0\.160\.0\/(.+)$/.exec(url.href), rcsb = /^https:\/\/files\.rcsb\.org\/download\/([0-9A-Za-z]{4})\.cif$/.exec(url.href);
    const file = cdn ? path.join(ROOT, 'desktop/node_modules/three', cdn[1]) : rcsb ? path.join(FIXTURES, `${rcsb[1].toUpperCase()}.cif`) : url.origin === ORIGIN ? path.join(ROOT, decodeURIComponent(url.pathname)) : '';
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ status: 200, contentType: cdn ? 'text/javascript' : TYPES[path.extname(file)] ?? 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) });
  });
  fs.mkdirSync(OUT, { recursive: true });
  for (const id of IDS) {
    const page = await context.newPage(), errors = []; page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${ORIGIN}/apps/viewer-web/index.html?startup=skip`); await page.waitForFunction(() => window.glow);
    await page.click('#panel-tab-structure'); await page.check('#structure-enabled'); await page.waitForFunction(() => !document.getElementById('rcsb-load').disabled);
    await page.fill('#accession', id); await page.click('#rcsb-load');
    await page.waitForFunction((name) => document.getElementById('status').textContent.toUpperCase().includes(name) && !document.getElementById('original-note').hidden, id, { timeout: 60000 });
    assert.equal(await page.inputValue('#representation-style'), 'original');
    await page.click('#panel-tab-structure'); assert.ok(await page.locator('#original-note-list').isVisible(), 'the note can be read on the structure page');
    const inFile = fs.readFileSync(path.join(FIXTURES, `${id}.cif`), 'utf8').split('\n').filter((line) => /^(ATOM|HETATM)/.test(line)).length;
    assert.ok((await page.textContent('#original-note-list')).includes(`全部 ${inFile.toLocaleString('en-US')} 个原子`), 'atom count');
    await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, `${id}-original.png`) });
    // click around the middle until an atom answers
    const box = await page.locator('#viewport canvas').boundingBox(); let card = '';
    for (let i = 0; i < 40 && !/占有率/.test(card); i++) {
      await page.mouse.click(box.x + box.width * (0.62 + 0.012 * (i % 8 - 4)), box.y + box.height * (0.5 + 0.03 * (Math.floor(i / 8) - 2)));
      await page.waitForTimeout(150); card = await page.locator('#structure-pick').evaluate((node) => (node.hidden ? '' : node.textContent));
    }
    if (process.env.PICK !== '0') assert.match(card, /坐标 .+ Å · 占有率/); console.log(id, card);
    await page.waitForTimeout(800); await page.screenshot({ path: path.join(OUT, `${id}-picked.png`) });
    await page.evaluate(() => window.glow.camera('reset'));
    for (const style of ['cartoon', 'backbone', 'blob', 'functional', 'surface', 'spacefill', 'original']) {
      await page.selectOption('#representation-style', style); assert.equal(await page.locator('#original-note').isHidden(), style !== 'original', style);
      if (style === 'cartoon') { await page.waitForTimeout(700); await page.screenshot({ path: path.join(OUT, `${id}-cartoon.png`) }); }
    }
    // one part simplified inside the original view, then back; hidden and shown again stays as deposited
    for (const args of [['chain A', 'cartoon'], ['chain A', 'original'], ['chain A', 'hidden'], ['reset']]) await page.evaluate((a) => window.glow.show(a), args);
    const pack = await page.evaluate(async () => { const p = await window.glow.exportPack(); await window.glow.load(p); return document.getElementById('representation-style').value; });
    assert.equal(pack, 'original', 'saved and opened again');
    await page.setViewportSize({ width: 560, height: 900 }); await page.waitForTimeout(700); await page.screenshot({ path: path.join(OUT, `${id}-narrow.png`) });
    assert.deepEqual(errors, []); console.log(`${id}: ok (${inFile} atoms)`); await page.close();
  }
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
