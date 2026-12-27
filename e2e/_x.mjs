import { chromium } from 'playwright';
import { serve } from '../serve.mjs'; const srv = await serve('dist', 8125);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:8125/?noprologue&lang=en'); await p.waitForTimeout(1200);
await p.evaluate(() => { roma.playDemo(1); roma.closeModal(); roma.closeModal(); roma.r.autoDay = false; roma.r.tod = 0.4; roma.r.weather = false; const s = roma.s; delete s.ev.seen.horatii; s.ev.pending = 'horatii'; });
for (let i = 0; i < 30 && !(await p.evaluate(() => roma.modalOpen)); i++) await p.waitForTimeout(400);
await p.click('#modal [data-i="0"]');
await p.waitForTimeout(400);
const c = await p.evaluate(() => { const d = roma.r.duel; if (d) roma.r.centerOn(d.c.x - 0.5, d.c.y, 2.2); return d && d.c; }); console.log('site', c);
for (const [n, w] of [['a', 4500], ['b', 5500], ['c', 8000]]) { await p.waitForTimeout(w); await p.screenshot({ path: `e2e/shots/d${n}.png`, clip: { x: 383, y: 200, width: 600, height: 400 } }); }
await p.waitForTimeout(3000); console.log(await p.evaluate(() => document.querySelector('#toasts').innerText.slice(0, 200)));
console.log(errs);
await b.close(); srv.close();
