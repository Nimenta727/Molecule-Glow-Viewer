// Security regressions in a real browser: text from a coordinate file never becomes HTML in the classic viewer, and an embedding page gets nothing from either viewer without the user's consent.
//   node tools/security-check.cjs [output-dir]        (Playwright with Chromium; CHANNEL=chrome uses the installed Chrome; no network: any other request fails the check)
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const repo = path.resolve(__dirname, '..'), ORIGIN = 'http://localhost:8765';
const KNOWN = new Set();
const TYPES = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

async function probe({ kind, cif }) {
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const wait = async (predicate, label) => {
    const end = Date.now() + 60000;
    while (Date.now() < end) { if (await predicate()) return; await new Promise(r => setTimeout(r, 30)); }
    const child = document.querySelector('iframe')?.contentWindow;
    throw Error('Timeout: ' + label + ' ' + JSON.stringify({name:child?.__viewer?.current?.()?.name, status:child?.document?.querySelector('#status')?.textContent,disabled:child?.document?.querySelector('#load')?.disabled}));
  };
  function inject(w, name, text) {
    const transfer = new w.DataTransfer(); transfer.items.add(new w.File([text], name));
    const input = w.document.querySelector('#file'); input.files = transfer.files; input.dispatchEvent(new w.Event('change', { bubbles: true }));
  }
  if (kind === 'classic-dom') {
    await wait(() => window.__viewer && window.glow, 'classic');
    window.__xss = 0;
    const fetchOriginal = window.fetch;
    window.fetch = (url, options) => String(url).includes('residueSurroundings') ? Promise.resolve(new Response(cif))
      : String(url).includes('/ligand') ? Promise.resolve(new Response('', { status: 404 })) : fetchOriginal(url, options);
    inject(window, 'malicious.cif', cif);
    await wait(() => document.querySelector('#legend').textContent.includes('<img/src=x/onerror='), 'ligand legend');
    assert(!document.querySelector('#legend img,#legend svg'), 'legend parsed input HTML');
    assert(document.querySelector('#legend .nm').title.includes('<svg/'), 'entity title preserved');
    const ligand = __viewer.model().ligands[0];
    // Local structures have no remote binding-site source; emulate a ModelServer response
    // with the same synthetic coordinates to exercise the real focus renderer.
    ligand.src = 'security-fixture'; ligand.asym0 = ligand.asym;
    const buttons = document.querySelectorAll('#legend .fbtn'); buttons[buttons.length - 1].click();
    await wait(() => document.querySelector('#infoT').textContent.includes('结合位点'), 'binding site');
    assert(document.querySelector('#infoB').textContent.includes('<svg/'), 'host/contact labels lost');
    assert(!document.querySelector('#infoB img,#infoB svg'), 'binding site parsed input HTML');
    await new Promise(r => setTimeout(r, 150)); assert(window.__xss === 0, 'injected script executed');
    const pocket = document.querySelector('#pocketBtn'); assert(pocket, 'normal focus controls missing');
    assert(document.querySelector('#infoB').textContent.includes('氢键（1）'), 'interaction path not exercised');
    const bridge = await __viewer.bridgeTest(); assert(!bridge.unsafeAnswered.length, 'classic bridge bypass');
    const title = document.querySelector('#infoT').textContent;
    return { parserToLegend: true, bindingSiteTextOnly: true, focusControls: true, scriptExecutions: window.__xss, title };
  }
  await wait(() => document.querySelector('#status'), 'host');
  const frame = document.createElement('iframe'); frame.id = 'security-viewer'; frame.title = '嵌入权限回归';
  frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:white;border:0;z-index:100';
  const classic = kind === 'embed-classic';
  frame.src = classic ? '/web/index.html?dev=1&ws=local-test&startup=skip&q=low' : '/apps/viewer-web/index.html?dev=1&startup=skip'; document.body.append(frame);
  const child = frame.contentWindow;
  await wait(() => typeof child.glow?.run === 'function' && (classic || child.document.querySelector('#status').textContent === '基础几何示例'), 'embedded Viewer');
  if (!classic) {
    child.document.querySelector('#structure-enabled').click();
    await wait(() => !child.document.querySelector('#rcsb-load').disabled, 'structure plugin');
  }
  const loaded = name => classic ? child.__viewer?.current()?.name === name && !child.document.querySelector('#load').disabled : child.document.querySelector('#status').textContent === name;
  const pdb = [0, 3.8, 7.6, 11.4].map((x,i) => 'ATOM  '+String(i+1).padStart(5)+'  CA  GLY A'+String(i+1).padStart(4)+'    '+x.toFixed(3).padStart(8)+'   0.000   0.000  1.00  0.00           C').join('\n')+'\nEND\n';
  inject(child, 'private-structure.pdb', pdb);
  await wait(() => loaded('private-structure.pdb'), 'private file');
  let seq = 0; const responses = new Map();
  window.addEventListener('message', event => { if (event.source === child && event.data?.glow === 'reply') responses.set(event.data.id, event.data); });
  const send = (cmd, args) => {
    const id = ++seq; child.postMessage({ glow:'cmd',id,cmd,args }, location.origin);
    return { id, result: async () => { await wait(() => responses.has(id), cmd + ' reply'); return responses.get(id); } };
  };
  const control = action => child.document.querySelector(`#glow-bridge-permissions [data-action=${action}]`);
  const help = await send('help').result(); assert(help.ok, 'help rejected'); assert(!control('allow'), 'help requested data consent');
  const denied = send('exportPack'); await wait(() => control('deny'), 'sensitive prompt'); control('deny').click();
  assert(!(await denied.result()).ok, 'export not denied'); control('revoke').click();
  const camera = send('camera', 'reset'); await wait(() => control('allow'), 'control prompt'); control('allow').click();
  assert(JSON.stringify((await camera.result()).result) === JSON.stringify({accepted:true}), 'control leaked detailed result');
  const info = send('info'); await wait(() => control('allow'), 'separate data prompt');
  assert(child.document.querySelector('#glow-bridge-permissions').textContent.includes('未公开数据'), 'data disclosure absent');
  control('allow').click(); const details = await info.result(); assert(details.ok && JSON.stringify(details.result).includes('private-structure.pdb'), 'consented data unavailable');
  const pack = await send('exportPack').result(); assert(pack.ok && (classic ? pack.result.scene?.structure?.text === pdb : pack.result.encoding === 'base64'), 'consented export unavailable');
  control('revoke').click(); const afterRevoke = send('snapshot'); await wait(() => control('allow'), 'revoke reprompt'); control('deny').click(); assert(!(await afterRevoke.result()).ok, 'revoke ignored');
  // Scene replacement must reset both a denial and previous grants.
  inject(child, 'second-private.pdb', pdb);
  await wait(() => loaded('second-private.pdb'), 'replacement');
  const pending = send('info'); await wait(() => control('allow'), 'new scene consent');
  inject(child, 'third-private.pdb', pdb);
  assert(!(await pending.result()).ok, 'pending permission survived scene change');
  await wait(() => loaded('third-private.pdb'), 'third scene');
  // Leave an actual disclosure prompt visible for screenshot review.
  send('info'); await wait(() => control('allow'), 'final prompt');
  return { realParentIframe:true, refusedExport:true, separateScopes:true, mutationReplyRedacted:true,
    explicitPrivateFileRead:true, revoke:true, sceneChange:true, exportBytes:classic ? JSON.stringify(pack.result).length : atob(pack.result.data).length };
}

async function main(output = path.join(repo, 'dist/security-check')) {
  fs.mkdirSync(output, { recursive: true });
  const cif = fs.readFileSync(path.join(repo, 'tools/fixtures/security/malicious.cif'), 'utf8');
  const browser = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const kind of ['classic-dom', 'embed-consent', 'embed-classic']) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), errors = [];
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url()), three = url.hostname === 'cdn.jsdelivr.net' && /\/three@0\.160\.0\/(.+)$/.exec(url.pathname);
        if (url.hostname === 'files.rcsb.org') return route.abort();   // the classic viewer's own start scene
        if (!three && url.origin !== ORIGIN) { if (!KNOWN.has(url.hostname)) errors.push('unexpected external request: ' + url.href); return route.abort(); }
        const file = three ? path.join(repo, 'node_modules/three', three[1]) : path.join(repo, decodeURIComponent(url.pathname));
        if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, contentType: TYPES[path.extname(file)] ?? 'application/octet-stream', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) });
      });
      const page = await context.newPage(); page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(ORIGIN + (kind === 'classic-dom' ? '/web/index.html?ws=local-test&startup=skip&q=low' : '/apps/studio-web/index.html?startup=skip'));
      const result = await page.evaluate(`(${probe.toString()})(${JSON.stringify({ kind, cif })})`);
      for (const [name, width] of [['normal', 1440], ['narrow', 560]]) { await page.setViewportSize({ width, height: 900 }); await page.screenshot({ path: path.join(output, `${kind}-${name}.png`) }); }
      assert.deepEqual(errors, [], kind); console.log(`${kind}: ok ${JSON.stringify(result)}`); await context.close();
    }
  } finally { await browser.close(); }
}
main(process.argv[2]).catch((error) => { console.error(error); process.exit(1); });
