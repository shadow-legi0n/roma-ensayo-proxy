// Smoke-test the live site: loads, no console errors, service worker active, new city works.
import { chromium } from 'playwright';
const url = process.argv[2] || 'https://shadow-legi0n.github.io/roma-ensayo-proxy/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const logs = [];
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text()); });
page.on('pageerror', e => logs.push('pageerror: ' + e));
await page.goto(url + '?lang=en');
await page.waitForSelector('#title button');
await page.click('text=Found a new city');
await page.click('#prologue .skip');
await page.click('#modal .go');
await page.waitForTimeout(2000);
const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? (r.active ? 'active' : 'installing') : 'none'; });
const v = await page.evaluate(() => fetch('version.json').then(r => r.json()));
console.log(JSON.stringify({ sw, v, logs }));
await browser.close();
