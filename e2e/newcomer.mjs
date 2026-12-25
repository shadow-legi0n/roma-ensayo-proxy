// Real-time newcomer: clicks only the hinted (glowing) tool, then a tile where the placement ghost is green.
// Reports seconds to Age II at 1x speed. Usage: node e2e/newcomer.mjs [limitSeconds]
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8096);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:8096/?lang=en');
await page.click('text=Found a new city');
await page.click('#prologue .skip');
await page.click('#modal .go');
const t0 = Date.now(), limit = +(process.argv[2] || 300) * 1000;
let actions = 0;
while (Date.now() - t0 < limit) {
  if (await page.$('#modal:not([hidden]) .choices button:not([disabled])')) { await page.click('#modal .choices button:not([disabled])'); continue; }
  if (await page.$('#advance')) { await page.click('#advance'); break; }
  const hint = await page.$('#tools .tool.hint');
  const cat = await page.$('#cats button.hint');
  if (cat) { await cat.click(); continue; }
  if (hint) await hint.click();
  const tool = await page.evaluate(() => window.roma.tool);
  if (tool) {
    // scan tiles near the Palatine for a green ghost by hovering
    const spots = await page.evaluate(() => { const out = []; for (let r = 1; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) out.push([21 + dx, 28 + dy]); return out; });
    for (const [x, y] of spots) {
      const p = await page.evaluate(([x, y]) => window.roma.tileToScreen(x, y), [x, y]);
      if (p.x < 270 || p.y > 660 || p.y < 60 || p.x > 1270) continue;
      await page.mouse.move(p.x, p.y);
      const ok = await page.evaluate(() => window.roma.r.ghost && window.roma.r.ghost.tiles[0].ok);
      if (ok) { await page.mouse.click(p.x, p.y); actions++; break; }
    }
  }
  await page.waitForTimeout(1500);
}
const s = await page.evaluate(() => ({ age: window.roma.s.age, pop: Math.floor(window.roma.s.pop), b: window.roma.s.b.length }));
console.log(JSON.stringify({ seconds: Math.round((Date.now() - t0) / 1000), actions, ...s, errors }));
await page.screenshot({ path: 'e2e/shots/newcomer.png' });
await browser.close(); srv.close();
