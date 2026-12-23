// Runs only in pages served by tools/dev-server.mjs, before the application. When a source file is saved it keeps what is open (IndexedDB, one entry per tab), reloads, and puts it back.
(() => {
  const script = document.currentScript, PENDING = 'glow-dev-restore', TAB = 'glow-dev-tab';
  const kind = location.pathname.startsWith('/apps/viewer-web') ? 'viewer' : location.pathname.startsWith('/apps/studio-web') ? 'studio' : location.pathname.startsWith('/web/') ? 'classic' : '';
  const tab = sessionStorage.getItem(TAB) ?? crypto.randomUUID(); sessionStorage.setItem(TAB, tab);
  const key = `${tab}:${kind}`, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (test, ms, what) => { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) { try { const value = await test(); if (value) return value; } catch { /* not yet */ } } throw new Error(what); };
  let version = Number(script.dataset.version), studio, reloading = false, unrestored = sessionStorage.getItem(PENDING) === kind && kind !== '';
  window.__glowDev = { studio: (door) => { studio = door; } };   // the Studio hands over its own way to pack and open a project (apps/studio-web/main.mjs)

  if (unrestored) {   // the kept content replaces the start page: no splash, no work from the address
    const address = location.href, url = new URL(address); url.searchParams.set('startup', 'skip'); url.searchParams.delete('work'); history.replaceState(history.state, '', url);
    addEventListener('load', () => setTimeout(() => history.replaceState(history.state, '', address), 1500));
  }

  // ---- a small notice at the top of the page
  let box;
  function notice(text, { error = false, action, hide = 0 } = {}) {
    if (!document.body) { addEventListener('DOMContentLoaded', () => notice(text, { error, action, hide }), { once: true }); return; }
    box?.remove(); box = undefined; if (!text) return;
    const mine = box = document.createElement('div'); mine.id = 'glow-dev-notice'; mine.setAttribute('role', 'status');
    mine.style.cssText = `position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483647;max-width:min(720px,90vw);padding:8px 12px;border-radius:6px;font:13px/1.5 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;color:#fff;background:${error ? '#a3262a' : '#2b3a67'}`;
    mine.append(text);
    if (action) { const button = document.createElement('button'); button.type = 'button'; button.textContent = action.label; button.style.cssText = 'margin-left:10px;font:inherit'; button.onclick = action.run; mine.append(button); }
    document.body.append(mine);
    if (hide) setTimeout(() => { if (box === mine) notice(''); }, hide);
  }

  // ---- one record per tab
  const store = async (mode, work) => {
    const db = await new Promise((resolve, reject) => { const open = indexedDB.open('glow-dev', 1); open.onupgradeneeded = () => open.result.createObjectStore('kept'); open.onsuccess = () => resolve(open.result); open.onerror = () => reject(open.error); });
    try { return await new Promise((resolve, reject) => { const transaction = db.transaction('kept', mode), request = work(transaction.objectStore('kept')); transaction.oncomplete = () => resolve(request?.result); transaction.onerror = transaction.onabort = () => reject(transaction.error); }); }
    finally { db.close(); }
  };
  const put = (value) => store('readwrite', (kept) => {
    const cursor = kept.openCursor(); cursor.onsuccess = () => { const at = cursor.result; if (!at) return; if (at.key !== key && Date.now() - at.value.savedAt > 86400000) at.delete(); at.continue(); };   // tabs closed long ago
    return kept.put(value, key);
  });

  // ---- what is open, and putting it back
  const tabs = () => [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].filter((node) => node.id && !node.closest('dialog')).map((node) => node.id);
  async function capture() {
    if (kind === 'viewer') return (await window.glow?.info())?.sceneId ? { pack: await window.glow.exportPack() } : null;
    if (kind === 'studio') return studio ? await studio.save() : null;
    if (kind === 'classic') return window.__viewer?.groups?.().length ? { pack: window.__viewer.packs.packFromCurrent() } : null;
    return null;
  }
  async function putBack({ content }) {
    if (kind === 'viewer') {
      await until(async () => (await window.glow?.info())?.sceneId, 30000, '页面没有启动完');
      await window.glow.load(content.pack);
    } else if (kind === 'studio') { await until(() => studio, 30000, '页面没有启动完'); await studio.open(content); }
    else { await until(() => window.glow && window.__viewer?.packs, 30000, '页面没有启动完'); await window.glow.load({ pack: content.pack }); }
  }
  async function restore() {
    const kept = await store('readonly', (all) => all.get(key)).catch(() => undefined);
    if (kept) {
      notice('正在恢复刚才的画面…');
      try { await putBack(kept); } catch (error) {
        notice(`代码已更新，但刚才的内容没有恢复：${error?.message ?? error}\n改好后保存，会再试一次。`, { error: true });
        // someone who carries on from here has new content, and that is what the next reload must keep
        const carryOn = (event) => { if (!event.isTrusted || box?.contains(event.target)) return; settle(); removeEventListener('pointerdown', carryOn, true); removeEventListener('keydown', carryOn, true); };
        addEventListener('pointerdown', carryOn, true); addEventListener('keydown', carryOn, true); return;
      }
      for (const id of kept.tabs) { const node = document.getElementById(id); if (node && !node.hidden && node.getAttribute('aria-selected') !== 'true') node.click(); }
      notice('已更新', { hide: 1200 });
    }
    settle(); await store('readwrite', (all) => all.delete(key)).catch(() => {});
  }
  const settle = () => { unrestored = false; sessionStorage.removeItem(PENDING); };
  const go = () => { reloading = true; location.reload(); };

  async function update() {
    if (reloading) return;
    reloading = true;
    if (!unrestored) {   // otherwise the record of the last good page is still the one to keep
      notice('代码有改动，正在刷新…');
      try {
        const content = await Promise.race([capture(), wait(60000).then(() => { throw new Error('保存画面超过 60 秒'); })]);
        if (content) { await put({ savedAt: Date.now(), content, tabs: tabs() }); sessionStorage.setItem(PENDING, kind); }
      } catch (error) {   // nothing is thrown away without a click
        reloading = false; notice(`代码已更新，但现在的内容没法自动保留：${error?.message ?? error}`, { error: true, action: { label: '仍然刷新', run: go } }); return;
      }
    }
    go();
  }

  const events = new EventSource('/__dev/events');
  addEventListener('pagehide', () => events.close());
  events.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.type === 'problem') notice(`没有刷新，代码有错误：\n${message.text}`, { error: true });
    else if (message.type === 'style') {
      for (const link of document.querySelectorAll('link[rel="stylesheet"]')) { const url = new URL(link.href); if (message.files.includes(url.pathname.slice(1))) { url.searchParams.set('dev', Date.now()); link.href = url.href; } }
      notice('样式已更新', { hide: 1200 });
    } else if (message.type === 'hello' ? message.version !== version : kind === 'classic' ? message.classic : message.apps) { version = message.version; update(); }
    else version = message.version;
  };

  addEventListener('load', async () => {
    if (unrestored) restore();
    // the pages catch a module that does not load and only say so; here the reason is wanted
    if (kind === 'viewer' || kind === 'studio') import(new URL('./main.mjs', document.baseURI).href).catch((error) => notice(`页面没有启动：${error?.message ?? error}\n详情在浏览器控制台（F12）。`, { error: true }));
  });
})();
