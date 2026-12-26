// Quick visual check: node e2e/shot.mjs [query] [actions...] — writes e2e/shots/*.png
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8091);
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: +(process.env.W || 1366), height: +(process.env.H || 800) } });
const errs = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
page.on('pageerror', e => errs.push(String(e)));
const q = process.argv[2] || '';
await page.goto('http://localhost:8091/' + q);
await page.waitForTimeout(2500);
await page.screenshot({ path: 'e2e/shots/a.png' });
const script = process.argv[3];
if (script) { await page.evaluate(script); await page.waitForTimeout(+(process.env.WAIT || 2500)); await page.screenshot({ path: 'e2e/shots/b.png' }); }
console.log('fps', await page.evaluate(() => window.roma && window.roma.fps));
console.log('errors', JSON.stringify(errs).slice(0, 400));
await browser.close(); srv.close();
