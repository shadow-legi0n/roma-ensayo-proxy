// Regenerates docs/screenshot.png for README and GOALCUP.
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8094);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:8094/?lang=en');
await page.waitForTimeout(1500);
await page.evaluate(() => { localStorage.clear(); window.roma.startGame(window.roma.constructor.name && null); });
await page.evaluate(() => { const r = window.roma; r.closeModal(); r.s = null; });
await page.evaluate(async () => { const r = window.roma; const { planCity } = await import(document.querySelector('script[type=module]').src.replace('main.js', 'sim/planner.js')); r.startGame(planCity(5)); r.r.centerOn(22, 25, 1.05); r.r.tod = 0.33; r.r.autoDay = false; r.speed = 0; });
await page.waitForTimeout(2500);
await page.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; });
await page.screenshot({ path: 'docs/screenshot.png' });
await browser.close(); srv.close();
