// The development server (npm run dev) in a real browser: saving a source file reloads the page and what was open comes back, in the Viewer, the Studio and the classic version; an error in the code loses nothing.
//   node tools/dev-reload-check.cjs [folder with 1AKE.cif]        (works on a copy of the repository in the temporary folder; CHANNEL=chrome uses the installed Chrome)
const { chromium } = require('playwright'); const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert/strict');
const REPO = path.resolve(__dirname, '..'), FIXTURES = path.resolve(process.argv[2] ?? path.join(REPO, 'desktop/dist/smoke-structures')), ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'glow-dev-check-'));
(async () => {
  for (const name of ['apps', 'packages', 'plugins', 'src', 'web', 'workshop', 'skill', 'tools', 'node_modules']) fs.cpSync(path.join(REPO, name), path.join(ROOT, name), { recursive: true });
  const { startDevServer } = await import('./dev-server.mjs'), server = await startDevServer({ root: ROOT, port: 8931 }), base = `http://localhost:${server.port}`;
  const browser = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    await context.route(/^https:/, (route) => {
      const url = route.request().url(), cdn = /three@0\.160\.0\/(.+)$/.exec(url), code = /([0-9A-Za-z]{4})\.cif$/.exec(url), file = cdn ? path.join(REPO, 'desktop/node_modules/three', cdn[1]) : code ? path.join(FIXTURES, `${code[1].toUpperCase()}.cif`) : '';
      return file && fs.existsSync(file) ? route.fulfill({ status: 200, contentType: cdn ? 'text/javascript' : 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) }) : route.abort();
    });
    const edit = (file, from, to) => { const full = path.join(ROOT, file), text = fs.readFileSync(full, 'utf8'); assert.ok(text.includes(from), `${file}: ${from}`); fs.writeFileSync(full, text.replace(from, to)); };
    const near = (a, b) => a.position.every((value, i) => Math.abs(value - b.position[i]) < 1e-3) && a.target.every((value, i) => Math.abs(value - b.target[i]) < 1e-3);
    const open = async (where) => { const page = await context.newPage(); page.setDefaultTimeout(60000); await page.goto(base + where); return page; };
    const poll = async (page, test) => { for (const end = Date.now() + 60000; Date.now() < end; await page.waitForTimeout(100)) if (await page.evaluate(test).catch(() => false)) return; throw new Error(`waited 60 s for ${test}`); };
    const mark = (page) => page.evaluate(() => { window.oldPage = true; }), restored = (page) => page.waitForFunction(() => !window.oldPage && !sessionStorage.getItem('glow-dev-restore') && document.readyState === 'complete' && document.getElementById('glow-dev-notice')?.textContent !== '正在恢复刚才的画面…');
    const noticeSays = (page, pattern) => page.waitForFunction((source) => new RegExp(source).test(document.getElementById('glow-dev-notice')?.textContent ?? ''), pattern.source);

    // the Viewer
    const viewer = await open('/apps/viewer-web/'); await poll(viewer, async () => (await window.glow?.info())?.sceneId);
    await viewer.evaluate(async () => { await window.glow.load({ pdb: '1AKE' }); await window.glow.represent('blob'); await window.glow.camera('orbit 70'); }); await viewer.waitForTimeout(1200); await viewer.click('#panel-tab-structure');
    const state = () => viewer.evaluate(async () => ({ style: document.getElementById('representation-style').value, summary: document.getElementById('structure-summary').textContent, tab: document.querySelector('#panel-tab-structure').getAttribute('aria-selected'), camera: (await window.glow.info()).camera }));
    const before = await state(), same = async (what) => { const now = await state(); assert.deepEqual({ ...now, camera: 0 }, { ...before, camera: 0 }, what); assert.ok(near(now.camera, before.camera), `${what}: camera ${JSON.stringify([before.camera, now.camera])}`); };
    assert.match(before.summary, /3,816/);
    await mark(viewer); edit('apps/viewer-web/index.html', '>重置视角<', '>回到开头<'); await restored(viewer); await same('after a change');
    assert.ok(await viewer.locator('text=回到开头').count(), 'the new code runs'); console.log('viewer: reloaded and restored');
    await mark(viewer); edit('plugins/structure/original.mjs', 'export const', 'export konst'); await noticeSays(viewer, /original\.mjs:\d+ SyntaxError/); assert.ok(await viewer.evaluate(() => window.oldPage), 'the page was left alone');
    edit('plugins/structure/original.mjs', 'export konst', 'export const'); await restored(viewer); await same('after a syntax error'); console.log('viewer: a syntax error is shown, the page stays');
    await mark(viewer); edit('apps/viewer-web/main.mjs', 'describeOriginal, describeAtom', 'describeOriginal, noSuchName, describeAtom'); await viewer.waitForFunction(() => !window.oldPage); await noticeSays(viewer, /noSuchName|没有恢复/);
    edit('apps/viewer-web/main.mjs', 'noSuchName, ', ''); await restored(viewer); await same('after a page that did not start'); console.log('viewer: what was open survives a version that does not start');
    await mark(viewer); fs.appendFileSync(path.join(ROOT, 'apps/viewer-web/viewer.css'), '\n#status{letter-spacing:7px}\n'); await viewer.waitForFunction(() => getComputedStyle(document.getElementById('status')).letterSpacing === '7px'); assert.ok(await viewer.evaluate(() => window.oldPage)); console.log('viewer: a style changes without a reload');
    await viewer.close();

    // the Studio
    const studio = await open('/apps/studio-web/'); await studio.waitForFunction(() => window.studio);
    await studio.evaluate(async () => { await window.studio.import({ pdb: '1AKE' }); await window.studio.title('刷新测试'); await window.studio.camera({ position: [3, 2, 6], target: [0.1, 0, 0] }); }); await studio.click('#tab-look'); await studio.waitForTimeout(1200);
    const project = () => studio.evaluate(async () => ({ info: JSON.stringify((await window.studio.info()).scene), camera: (await window.studio.camera()).camera, structures: JSON.stringify(await window.studio.structures()), tab: document.getElementById('tab-look').getAttribute('aria-selected') })), was = await project();
    await mark(studio); edit('apps/studio-web/index.html', '>外观</button>', '>外观新</button>'); await restored(studio); await poll(studio, async () => JSON.stringify(await window.studio.structures()).includes('1AKE')); const now = await project(); assert.deepEqual({ ...now, camera: 0 }, { ...was, camera: 0 }); assert.ok(near(now.camera, was.camera), 'studio camera'); assert.equal(await studio.textContent('#tab-look'), '外观新'); console.log('studio: reloaded and restored', was.info.slice(0, 80)); await studio.close();

    // the classic version, built from src/
    const classic = await open('/web/'); await classic.waitForFunction(() => window.glow && window.__viewer?.packs);
    fs.copyFileSync(path.join(FIXTURES, '1AKE.cif'), path.join(ROOT, 'sample.cif')); await classic.evaluate(() => window.glow.load({ url: `${location.origin}/sample.cif` })); await classic.waitForFunction(() => window.__viewer.groups().length); const groups = await classic.evaluate(() => window.__viewer.groups().length);
    await mark(classic); fs.appendFileSync(path.join(ROOT, 'src/core/start.js'), '\nwindow.__viewer.changed = true;\n'); await restored(classic); await classic.waitForFunction(() => window.__viewer?.changed && window.__viewer.groups().length); assert.equal(await classic.evaluate(() => window.__viewer.groups().length), groups); console.log('classic: rebuilt, reloaded and restored');
    console.log('development reload: ok');
  } finally { await browser.close(); await server.close(); fs.rmSync(ROOT, { recursive: true, force: true }); }
})().catch((error) => { console.error(error); process.exit(1); });
