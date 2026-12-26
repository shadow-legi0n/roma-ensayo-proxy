import { chromium } from 'playwright';
import { serve } from '../serve.mjs'; const srv = await serve('dist', 8105);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:8105/?lang=en&noprologue'); await p.waitForTimeout(1500);
await p.evaluate(() => roma.playDemo(6)); await p.waitForTimeout(800);
await p.evaluate(() => { roma.closeModal(); roma.closeModal(); const s = roma.s; for (const id of ['pertinax','antoniniana','millennium','valerian','aurelian','tetrarchy','milvian','constantinople','altar','alaric','vandals']) s.ev.seen[id] = 1; s.yearF = (474 - 180) / 296; s.year = 474; s.ev.next = s.t + 1; });
for (let i = 0; i < 40; i++) { await p.waitForTimeout(500); if (await p.evaluate(() => !document.querySelector('#modal').hidden && roma.s.ev.pending === 'fall')) break; }
await p.waitForTimeout(800); await p.screenshot({ path: '/tmp/end1.png' });
await p.click('#modal .choices button'); await p.waitForTimeout(4000); await p.screenshot({ path: '/tmp/end2.png' });
for (let i = 0; i < 60; i++) { await p.waitForTimeout(1000); if (await p.evaluate(() => !roma.r.replay)) break; }
await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/end3.png' });
console.log(await p.evaluate(() => document.querySelector('#goals').innerText.slice(0, 300)));
console.log('errors', JSON.stringify(errs));
await b.close(); srv.close();
