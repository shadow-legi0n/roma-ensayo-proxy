// Timelapse check: start a Legacy city, watch the replay, screenshot early/mid/end, return to the city.
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8094);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://localhost:8094/?lang=en&noprologue');
await page.waitForTimeout(1000);
await page.evaluate(() => { window.roma.playDemo(6); window.roma.s.flags.noEvents = true; window.roma.closeModal(); });
await page.waitForTimeout(500);
await page.click('.tl-btn');
for (const [i, w] of [[1, 3000], [2, 9000], [3, 30000]]) { await page.waitForTimeout(w); await page.screenshot({ path: `e2e/shots/tl${i}.png` }); }
const info = await page.evaluate(() => ({ i: window.roma.tl.i, total: window.roma.tl.total, dur: window.roma.tlDur, fps: window.roma.fps }));
await page.click('#tour [data-a=exit]');
await page.waitForTimeout(500);
const back = await page.evaluate(() => ({ mode: window.roma.mode, age: window.roma.s.age }));
console.log(JSON.stringify({ info, back, errs }));
await browser.close(); srv.close();
