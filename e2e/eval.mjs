import { chromium } from 'playwright';
import { serve } from '../serve.mjs';
const srv = await serve('/home/roma/code/roma-ensayo-proxy/dist', 8095);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 800 } });
await p.goto('http://localhost:8095/'); await p.waitForTimeout(1500);
console.log(await p.evaluate(process.argv[2]));
await b.close(); srv.close();
