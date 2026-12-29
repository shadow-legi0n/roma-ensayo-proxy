// Real-time newcomer through the Kingdom: reach Age II as newcomer.mjs does, then keep following only the hints
// (glowing tab and card, the auspices button) until the Republic can be proclaimed. Lines are dragged 6 tiles.
// Usage: node e2e/newcomer2.mjs [limitSeconds]
import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('dist', 8097);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:8097/?lang=en');
await page.click('text=Found a new city');
await page.click('#prologue .skip');
await page.click('#modal .go');
const t0 = Date.now(), limit = +(process.argv[2] || 900) * 1000;
let actions = 0, tII = null; const log = [];
const ring = (cx, cy) => { const out = []; for (let r = 1; r < 11; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) out.push([cx + dx, cy + dy]); return out; };
while (Date.now() - t0 < limit) {
  if (await page.$('#modal:not([hidden]) .choices button:not([disabled])')) { await page.click('#modal .choices button:not([disabled])'); continue; }
  if (await page.$('#modal:not([hidden]) .go')) { await page.click('#modal .go'); continue; }
  if (await page.$('#advance')) {
    const age = await page.evaluate(() => window.roma.s.age);
    if (age >= 1) break;
    await page.click('#advance'); tII = Math.round((Date.now() - t0) / 1000); log.push('II at ' + tII); await page.waitForTimeout(800); continue;
  }
  const om = await page.$('#omen button:not([disabled])');
  if (om && await page.evaluate(() => window.roma.s.age === 1 && !window.roma.s.stats.auspices)) { await om.click(); actions++; log.push('auspices ' + Math.round((Date.now() - t0) / 1000)); continue; }
  const cat = await page.$('#cats button.hint');
  if (cat) { await cat.click(); continue; }
  const hint = await page.$('#tools .tool.hint');
  if (hint) await hint.click();
  const tool = await page.evaluate(() => window.roma.tool);
  if (tool) {
    const line = ['road', 'wall', 'aqueduct'].includes(tool);
    const arrows = await page.evaluate(() => (window.roma.r.suggest || []).map(q => [Math.floor(q.x - q.sz / 2 + 0.01), Math.floor(q.y - q.sz / 2 + 0.01)])); // a newcomer clicks where the gold arrows point, then near the city
    for (const [x, y] of [...arrows, ...ring(22, 26)]) {
      const p = await page.evaluate(([x, y]) => window.roma.tileToScreen(x, y), [x, y]);
      if (p.x < 270 || p.y > 640 || p.y < 70 || p.x > 1270) { if (arrows.some(([ax, ay]) => ax === x && ay === y)) { await page.evaluate(([x, y]) => window.roma.r.centerOn(x + 0.5, y + 0.5), [x, y]); await page.waitForTimeout(200); } else continue; } // (an arrow off screen: the player pans to it)
      const p2 = await page.evaluate(([x, y]) => window.roma.tileToScreen(x, y), [x, y]); p.x = p2.x; p.y = p2.y;
      await page.mouse.move(p.x, p.y);
      const ok = await page.evaluate(() => window.roma.r.ghost && window.roma.r.ghost.tiles[0] && window.roma.r.ghost.tiles[0].ok);
      if (!ok) continue;
      if (line) {
        const q = await page.evaluate(([x, y]) => window.roma.tileToScreen(x + 6, y), [x, y]);
        await page.mouse.down(); await page.mouse.move(q.x, q.y, { steps: 6 }); await page.mouse.up();
      } else await page.mouse.click(p.x, p.y);
      actions++; log.push(`${tool} ${Math.round((Date.now() - t0) / 1000)}`);
      break;
    }
  }
  await page.waitForTimeout(1500);
}
const s = await page.evaluate(() => ({ age: window.roma.s.age, pop: Math.floor(window.roma.s.pop), b: window.roma.s.b.length, goals: [...document.querySelectorAll('#goals .goal')].map(g => g.innerText.replace(/\s+/g, ' ')).join(' | '), hint: (document.querySelector('#goals .hint') || {}).innerText }));
console.log(JSON.stringify({ seconds: Math.round((Date.now() - t0) / 1000), tII, actions, ...s, errors, log: log.slice(-40) }));
await page.screenshot({ path: 'e2e/shots/newcomer2.png' });
await browser.close(); srv.close();
