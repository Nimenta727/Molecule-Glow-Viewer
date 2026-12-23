// The part of Electron's window interface that tools/studio-smoke.cjs uses, on top of Playwright, so that check runs in an ordinary Chromium.
//   CHANNEL=chrome uses the installed Chrome instead of Playwright's own browser.
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { EventEmitter } = require('node:events'), zlib = require('node:zlib');
const { chromium } = require('playwright');

/** PNG (8-bit RGB or RGBA, not interlaced: what Chromium writes) -> BGRA rows, the order Electron's toBitmap gives. */
function decodePng(png) {
  let width, height, channels, at = 8; const data = [];
  while (at < png.length) {
    const size = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), body = png.subarray(at + 8, at + 8 + size); at += size + 12;
    if (type === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); channels = { 2: 3, 6: 4 }[body[9]]; if (body[8] !== 8 || !channels || body[12]) throw new Error('unexpected PNG format'); }
    else if (type === 'IDAT') data.push(body);
  }
  const raw = zlib.inflateSync(Buffer.concat(data)), stride = width * channels, rows = Buffer.alloc(stride * height), out = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], from = y * (stride + 1) + 1, to = y * stride;
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? rows[to + x - channels] : 0, up = y ? rows[to + x - stride] : 0, corner = y && x >= channels ? rows[to + x - stride - channels] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left; else if (filter === 2) predicted = up; else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) { const p = left + up - corner, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - corner); predicted = a <= b && a <= c ? left : b <= c ? up : corner; }
      rows[to + x] = raw[from + x] + predicted;
    }
  }
  for (let i = 0; i < width * height; i++) { out[i * 4] = rows[i * channels + 2]; out[i * 4 + 1] = rows[i * channels + 1]; out[i * 4 + 2] = rows[i * channels]; out[i * 4 + 3] = channels === 4 ? rows[i * channels + 3] : 255; }
  return { width, height, bitmap: out };
}
const image = (png) => { let decoded; const get = () => (decoded ??= decodePng(png)); return { toPNG: () => png, getSize: () => ({ width: get().width, height: get().height }), toBitmap: () => get().bitmap }; };

let browser, context, onRequest; const starting = [];
const defaultSession = Object.assign(new EventEmitter(), { webRequest: { onBeforeRequest(listener) { onRequest = listener; } } });
async function ready() {
  browser = await chromium.launch({ channel: process.env.CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  context = await browser.newContext({ acceptDownloads: true });
  await context.route('**/*', (route) => {
    const details = { url: route.request().url() };
    if (!onRequest) return route.continue();
    return onRequest(details, async ({ cancel, redirectURL } = {}) => {
      if (cancel) return route.abort();
      if (!redirectURL) return route.continue();
      const answer = await fetch(redirectURL);
      return route.fulfill({ status: answer.status, headers: { 'content-type': answer.headers.get('content-type') ?? 'application/octet-stream', 'access-control-allow-origin': '*' }, body: Buffer.from(await answer.arrayBuffer()) });
    });
  });
}

class BrowserWindow {
  constructor({ width, height }) {
    this.size = [width, height]; const contents = this.webContents = new EventEmitter();
    this.page = context.newPage().then(async (page) => {
      await page.setViewportSize({ width, height });
      page.on('console', (message) => contents.emit('console-message', {}, message.type() === 'error' ? 3 : 1, message.text()));
      page.on('pageerror', (error) => contents.emit('console-message', {}, 3, `Uncaught ${error.message}`));
      page.on('download', (download) => {
        const item = new EventEmitter(); let target = this.savePath;
        item.setSavePath = (file) => { target = file; }; item.getFilename = () => download.suggestedFilename();
        defaultSession.emit('will-download', {}, item);
        target ??= path.join(os.tmpdir(), download.suggestedFilename());
        download.saveAs(target).then(() => item.emit('done', {}, 'completed'), () => item.emit('done', {}, 'interrupted'));
      });
      return page;
    });
    starting.push(this.page);
    contents.executeJavaScript = async (source) => (await this.page).evaluate((code) => (0, eval)(code), source);
    contents.capturePage = (rect) => this.capturePage(rect);
    contents.sendInputEvent = async ({ type, x, y, button }) => { const { mouse } = await this.page; await mouse.move(x, y); if (type === 'mouseDown') await mouse.down({ button }); else if (type === 'mouseUp') await mouse.up({ button }); };
    let protocol;
    contents.debugger = { attach() {}, detach() { protocol?.then((it) => it.detach()); protocol = undefined; }, sendCommand: async (method, parameters) => (await (protocol ??= this.page.then((page) => context.newCDPSession(page)))).send(method, parameters) };
  }
  async loadURL(url) { await (await this.page).goto(url); }
  async capturePage(rect) { const page = await this.page; return image(await page.screenshot(rect ? { clip: rect } : {})); }
  getContentSize() { return [...this.size]; }
  setContentSize(width, height) { this.size = [width, height]; this.page.then((page) => page.setViewportSize({ width, height })); }
  show() { this.page.then((page) => page.bringToFront()); }
  focus() { this.show(); }
  destroy() { this.page.then((page) => page.close()).catch(() => {}); }
}
const app = { whenReady: ready, quit() { browser?.close().then(() => process.exit(process.exitCode ?? 0)); }, exit(code) { process.exitCode = code; (browser?.close() ?? Promise.resolve()).finally(() => process.exit(code)); } };
module.exports = { app, BrowserWindow, session: { defaultSession }, nativeImage: { createFromDataURL: (url) => image(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')) }, decodePng };
