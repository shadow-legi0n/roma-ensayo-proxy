// Offline check: load once (service worker caches), cut the network, reload: the game must still start.
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8097);
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto('http://localhost:8097/?lang=en');
await page.waitForFunction(() => navigator.serviceWorker.controller || null, null, { timeout: 10000 }).catch(() => {});
await page.reload(); // second load populates the cache with every module through the controlling SW
await page.waitForTimeout(2500);
await new Promise(r => { srv.close(r); if (srv.closeAllConnections) srv.closeAllConnections(); }); // the server is gone: as offline as it gets
await page.reload();
await page.waitForTimeout(2500);
const ok = await page.evaluate(() => !!(window.roma && document.querySelector('#title button')));
console.log(JSON.stringify({ offline: ok, errs }));
await browser.close();
process.exit(ok ? 0 : 1);
