import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8097);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', e => console.log('ERR', String(e)));
await page.goto('http://localhost:8097/?lang=en');
await page.click('text=Found a new city');
for (let i = 0; i < 4; i++) { await page.waitForTimeout(i ? 4200 : 2000); await page.screenshot({ path: `e2e/shots/pro${i}.png` }); }
await browser.close(); srv.close();
