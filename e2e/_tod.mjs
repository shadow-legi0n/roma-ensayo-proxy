// usage: node e2e/_tod.mjs <age> <out-prefix> [W H]
import { chromium } from 'playwright';
import { serve } from '../serve.mjs'; const port = 8180 + Math.floor(Math.random() * 5); const srv = await serve('dist', port);
const [age, out, W = 1366, H = 800] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +W, height: +H } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(`http://localhost:${port}/?noprologue&lang=en`); await p.waitForTimeout(1200);
await p.evaluate(a => roma.playDemo(+a), age); await p.waitForTimeout(1200);
await p.evaluate(() => { while (roma.modalOpen) roma.closeModal(); roma.s.flags.noEvents = true; roma.r.autoDay = false; document.querySelector('#procl').hidden = true; document.querySelectorAll('#toasts > *').forEach(e => e.remove()); });
for (const [n, t] of [['dawn', 0.03], ['noon', 0.25], ['dusk', 0.5], ['night', 0.75]]) { await p.evaluate(t => { roma.r.tod = t; }, t); await p.waitForTimeout(900); await p.screenshot({ path: `e2e/shots/${out}-${n}.png` }); }
console.log(errs); await b.close(); srv.close();
