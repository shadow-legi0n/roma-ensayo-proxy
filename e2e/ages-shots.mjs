// Screenshot the ready-made city of every age: e2e/shots/age0.png … age6.png
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8098);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://localhost:8098/?lang=en&noprologue');
await page.waitForTimeout(1200);
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 1, 2, 3, 4, 5, 6];
for (const a of only) {
  await page.evaluate(async a => { const P = await import(document.querySelector('script[type=module]').src.replace('main.js', 'sim/planner.js')); const r = window.roma; r.startGame(P.planCity(a)); r.r.fitAll(); r.r.cam.z *= 1.7; r.r.centerOn(23, 25); r.r.tod = 0.3; r.r.autoDay = false; r.r.weather = false; r.speed = 0; document.querySelector('#toasts').innerHTML = ''; }, a);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `e2e/shots/age${a}.png` });
}
console.log('errors', JSON.stringify(errs).slice(0, 400));
await browser.close(); srv.close();
