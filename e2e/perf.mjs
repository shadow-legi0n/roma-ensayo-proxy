import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8093);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 800 } });
if (process.env.THROTTLE) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +process.env.THROTTLE }); }
await page.goto('http://localhost:8093/' + (process.argv[2] || ''));
await page.waitForTimeout(2000);
if (process.argv[3]) await page.evaluate(process.argv[3]);
await page.waitForTimeout(1000);
const r = await page.evaluate(async () => {
  const R = window.roma.r; const ts = [];
  const orig = R.frame.bind(R);
  R.frame = (n, dt) => { const a = performance.now(); orig(n, dt); ts.push(performance.now() - a); };
  await new Promise(r => setTimeout(r, 3000));
  R.frame = orig; ts.sort((a, b) => a - b);
  return { n: ts.length, med: ts[ts.length >> 1].toFixed(1), p90: ts[Math.floor(ts.length * 0.9)].toFixed(1), fps: window.roma.fps.toFixed(0) };
});
console.log(JSON.stringify(r));
await browser.close(); srv.close();
