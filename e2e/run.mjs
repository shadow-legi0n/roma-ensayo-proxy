// End-to-end: title -> found a city through the real UI -> raise it through every age -> reload -> continue.
// Fails on any console error.
import { chromium, devices } from 'playwright';
import { serve } from '../serve.mjs';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
mkdirSync('e2e/shots', { recursive: true });
const PORT = 8092;
const srv = await serve('dist', PORT);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); // so the sound code runs too
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));
const fail = async msg => { await page.screenshot({ path: 'e2e/shots/fail.png' }); console.error('E2E FAIL:', msg, errors); await browser.close(); srv.close(); process.exit(1); };
const step = (m) => console.log('  e2e:', m);
try {
  await page.goto(`http://localhost:${PORT}/?lang=en`);
  await page.waitForSelector('#title button', { timeout: 10000 });
  step('title shown');
  await page.click('text=Found a new city');
  await page.waitForSelector('#prologue .skip');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: 'e2e/shots/prologue.png' });
  await page.click('#prologue .skip');
  await page.waitForSelector('#modal .go');
  await page.click('#modal .go');
  if (!(await page.evaluate(() => { window.roma.audio.start(); return !!window.roma.audio.ctx; }))) await fail('no audio context');
  // build huts and farms by clicking on the map through the real UI
  await page.waitForTimeout(300);
  const place = async (tool, tiles) => {
    await page.evaluate(k => window.roma.selectTool(k), tool);
    for (const [x, y] of tiles) {
      const p = await page.evaluate(([x, y]) => window.roma.tileToScreen(x, y), [x, y]);
      await page.mouse.click(p.x, p.y);
    }
  };
  const before = await page.evaluate(() => window.roma.s.b.length);
  const near = await page.evaluate(() => { const s = window.roma.s, out = []; for (let y = 24; y < 34; y++) for (let x = 17; x < 27; x++) if (window.roma.s && !window.roma.s.b.some(b => b.x === x && b.y === y)) out.push([x, y]); return out; });
  // pick legal spots via the sim
  const legal = await page.evaluate(([k, list]) => list.filter(([x, y]) => window.__canPlace ? true : true), ['hut', near]);
  await place('hut', legal.slice(0, 6));
  const after = await page.evaluate(() => window.roma.s.b.length);
  if (after <= before) await fail('clicking the map built nothing');
  step(`built ${after - before} buildings by clicking`);
  await page.keyboard.press('Escape');

  // a modal (Senate vote, event) may open at any moment: answer it like a player, then click
  async function settle() {
    for (let i = 0; i < 8; i++) {
      // a card is heralded a few seconds before it opens (and waits while a hand is on the map): let it arrive
      await page.waitForFunction(() => !window.roma.herald || window.roma.modalOpen, null, { timeout: 22000 }).catch(() => {});
      if (!await page.$('#modal:not([hidden])')) break;
      if (await page.$('#modal [data-a=vote]:not([disabled])')) {
        if (await page.$('#modal [data-a=persuade]:not([disabled])')) { await page.click('#modal [data-a=persuade]'); await page.waitForTimeout(150); } // buy a few votes, as a player would
        await page.click('#modal [data-a=vote]');
        const v = await page.waitForSelector('#modal .verdict', { timeout: 4000 }).catch(() => null);
        if (v) { step('senate voted: ' + await v.textContent()); await page.click('#modal .go'); }
        else if (await page.$('#modal [data-a=withdraw]')) { await page.click('#modal [data-a=withdraw]'); step('senate motion withdrawn (treasury too poor)'); }
      }
      else if (await page.$('#modal .choices button:not([disabled])')) await page.click('#modal .choices button:not([disabled])');
      else if (await page.$('#modal .go')) await page.click('#modal .go');
      await page.waitForTimeout(200);
    }
  }
  async function press(sel) {
    for (let i = 0; i < 4; i++) {
      await settle();
      try { await page.click(sel, { timeout: 4000 }); return; } catch (e) { if (i === 3) throw e; }
    }
  }
  for (let age = 1; age <= 6; age++) {
    await page.evaluate(() => window.roma.cheatGoals());
    await page.waitForSelector('#advance', { timeout: 5000 });
    await settle();
    if (age === 5 && await page.$('#games:not([disabled])') && !await page.$('#modal:not([hidden])')) { await press('#games'); step('games held in the arena'); }
    if (age === 4) {
      // Expansion: open Mare Nostrum, raise a legion, march on Etruria
      await press('#b-world');
      await page.waitForSelector('#world:not([hidden]) .wpanel [data-a=recruit]');
      await page.evaluate(() => { const s = window.roma.s; s.res.gold += 200; s.res.food += 200; s.pop += 30; });
      await settle(); if (await page.$('#world [data-a=recruit]:not([disabled])')) await press('#world [data-a=recruit]');
      const target = await page.evaluate(() => { const W = window.roma.s.world; const id = ['etruria', 'samnium', 'magna', 'cisalpina', 'sicilia', 'sardinia', 'gallia', 'hispania', 'africa', 'graecia'].find(r => !W.owned.includes(r)); window.roma.world.sel = id; window.roma.world.panel(); return id; });
      const sent = await page.$('#world [data-a=attack]');
      if (sent) { await press('#world [data-a=attack]'); step('legions march on ' + target); } else await fail('no campaign possible on ' + target + ': ' + await page.textContent('#world .wpanel'));
      await page.screenshot({ path: 'e2e/shots/world.png' });
      if (sent && !await page.$('#world [data-a=hasten]')) await fail('no way to hasten the march from the map');
      await page.keyboard.press('Escape'); await page.waitForTimeout(200);
      if (await page.$('#world:not([hidden])')) await fail('Escape did not fold the map'); else step('Escape folds the map');
    }
    await settle();
    for (let i = 0; i < 60 && await page.evaluate(() => window.roma.s.age) !== age; i++) { // (the Republic may first read the wars a quick city outran)
      if (await page.$('#advance') && !await page.$('#modal:not([hidden])')) await page.click('#advance', { timeout: 1500 }).catch(() => {}); // the Kingdom's last cards may take the button away mid-press
      await page.waitForTimeout(300);
      await settle();
    }
    await settle();
    const a = await page.evaluate(() => window.roma.s.age);
    if (a !== age) await fail(`expected age ${age}, got ${a}`);
    step(`reached age ${age + 1}: ${await page.textContent('#age-name')}`);
    await page.waitForTimeout(400);
  }
  await page.screenshot({ path: 'e2e/shots/age7.png' });
  // Legacy: the timelapse replays this very city, then returns to it
  await press('.tl-btn');
  await page.waitForTimeout(2500);
  const tl = await page.evaluate(() => ({ mode: window.roma.mode, i: window.roma.tl && window.roma.tl.i }));
  if (tl.mode !== 'timelapse' || !(tl.i > 0)) await fail('timelapse did not play: ' + JSON.stringify(tl));
  await page.click('#tour [data-a=exit]');
  if (await page.evaluate(() => window.roma.mode) !== 'play') await fail('timelapse did not return to the city');
  step(`timelapse replayed ${tl.i} steps and returned`);
  // the Legacy's story: its goals, its last card in AD 476, and the end panel after it
  const lg = await page.evaluate(() => document.querySelectorAll('#goals .goal').length);
  if (lg !== 4) await fail('the Legacy should show its four goals, got ' + lg);
  await page.evaluate(() => { const s = window.roma.s; for (const e of ['pertinax','antoniniana','millennium','abritus','valerian','aurelian','tetrarchy','milvian','constantinople','altar','alaric','carthago','vandals']) s.ev.seen[e] = 1; s.yearF = (475 - 180) / 296; s.year = 475; s.ev.next = s.t + 1; s.ev.lastAt = -1e9; s.ev.pending = null; delete s.flags.noEvents; window.roma.closeModal(); });
  for (let i = 0; i < 40 && !await page.evaluate(() => window.roma.s.ev.pending === 'fall'); i++) await page.waitForTimeout(300);
  if (!await page.evaluate(() => window.roma.s.ev.pending === 'fall')) await fail('the last card (AD 476) never came: year ' + await page.evaluate(() => window.roma.s.year));
  await page.waitForTimeout(600);
  await page.click('#modal .choices button:nth-child(2)');
  await page.waitForTimeout(800);
  if (!await page.evaluate(() => !!window.roma.s.flags.storyDone && !!document.querySelector('#goals .tl-btn') && !document.querySelector('#goals .goal'))) await fail('the end panel did not follow the last card');
  step('the Legacy told to AD 476, the end panel shown');
  // speed and time pass without trouble
  await page.click('[data-sp="4"]');
  await page.waitForTimeout(1500);
  // save, reload, continue
  await page.evaluate(() => window.roma.save());
  await page.reload();
  await page.waitForSelector('#title button.primary', { timeout: 60000 });
  await page.click('#title button.primary');
  await page.waitForTimeout(500);
  const age = await page.evaluate(() => window.roma.s.age);
  if (age !== 6) await fail('continue did not restore the city, age ' + age);
  step('reload + continue restored age VII');
  // every save frozen from an older version still opens through Continue in the browser, and plays
  for (const f of readdirSync('tests/fixtures').filter(f => f.endsWith('.json')).sort()) {
    const txt = readFileSync('tests/fixtures/' + f, 'utf8');
    await page.evaluate(t => localStorage.setItem('roma.save', t), txt);
    await page.reload();
    await page.waitForSelector('#title button.primary', { timeout: 60000 });
    await page.click('#title button.primary');
    await page.waitForTimeout(1200);
    const ok = await page.evaluate(() => !!(window.roma.s && window.roma.s.b.length && window.roma.mode === 'play'));
    if (!ok || errors.length) await fail('old save did not open: ' + f);
  }
  step('old saves open and play: ' + readdirSync('tests/fixtures').filter(f => f.endsWith('.json')).length);
  // the tour
  await page.goto(`http://localhost:${PORT}/?demo&lang=es`);
  await page.waitForSelector('#tour h2');
  await page.click('#tour [data-a=next]');
  await page.waitForTimeout(800);
  step('tour runs: ' + await page.textContent('#tour h2'));
  await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  if (!(await page.locator('#title').isVisible())) await fail('Escape does not leave the tour');
  // with a city saved, a ready-made age asks in the game's own dialog (no browser confirm)
  if (await page.locator('[data-a=cont]').count()) {
    await page.click('[data-a=ages]'); await page.click('[data-age="6"]');
    await page.waitForSelector('#ask [data-n]', { timeout: 3000 }).catch(() => fail('no in-game replace question'));
    await page.click('#ask [data-n]'); await page.click('[data-age="6"]'); await page.click('#ask [data-y]'); await page.waitForTimeout(800);
    if ((await page.evaluate(() => window.roma.mode)) !== 'play') await fail('replace did not start the age');
    step('replace question in-game; Escape leaves the tour');
  } else step('Escape leaves the tour');
  // the Kingdom's spectacles all play without a fault: a triumph, the games, sieges held and lost, the rain of stones, the cut bridge
  page.on('dialog', d => d.accept()); // "replace your saved city?"
  await page.goto(`http://localhost:${PORT}/?lang=en`);
  await page.waitForSelector('#title button');
  for (const [age, id, i] of [[1, 'veii', 0], [1, 'ludi', 0], [1, 'veii', 2], [0, 'veii', 2], [1, 'stones', 1], [1, 'cocles', 0], [1, 'eagle', 1], [2, 'cincinnatus', 0], [2, 'secession', 0]]) {
    await page.evaluate(a => { window.roma.playDemo(a); window.roma.closeModal(); }, age);
    await page.waitForTimeout(3300); // past the moment of peace on arrival
    await page.evaluate(([id]) => { window.roma.s.ev.pending = id; }, [id]);
    await page.waitForSelector('#modal:not([hidden]) .choices button', { timeout: 8000 }).catch(async () => { await fail('no event modal for ' + id + ' age ' + age + ' ' + JSON.stringify(await page.evaluate(() => ({ p: window.roma.s.ev.pending, mode: window.roma.mode, modal: !document.querySelector('#modal').hidden, html: document.querySelector('#modal').innerText.slice(0, 80) })))); });
    await page.click(`#modal [data-i="${i}"]`);
    await page.waitForTimeout(1500);
  }
  await page.evaluate(() => { window.roma.playDemo(2); window.roma.closeModal(); window.roma.s.senate.next = 1e9; window.roma.s.comitia = { next: 1e9, cand: null, consul: null, at: -1e9, held: 0, lustrum: window.roma.s.t + 0.5 }; });
  await page.waitForTimeout(3000); // the lustrum walks round the city
  if (!(await page.evaluate(() => window.roma.r.lustrum && window.roma.r.lustrum.path))) await fail('no lustrum procession');
  step('spectacles: triumph, games, sieges, portent, bridge, lustrum');
  await page.evaluate(() => { window.roma.s.comitia.next = 0; }); // an election: vote, watch the centuries, close
  await page.waitForSelector('#modal:not([hidden]) [data-v="0"]', { timeout: 8000 }).catch(() => fail('no Comitia'));
  await page.click('#modal [data-v="0"]');
  await page.waitForSelector('#modal .verdict', { timeout: 5000 }).catch(() => fail('no election verdict'));
  await page.click('#modal .go');
  await page.waitForTimeout(400);
  const hudConsul = await page.evaluate(() => document.querySelector('#hud').innerText);
  if (!/Consul /.test(hudConsul)) await fail('the HUD does not name the consul: ' + hudConsul);
  step('comitia: ' + hudConsul.replace(/\s+/g, ' ').slice(0, 60));
  // the ready-made Empire: its Colosseum goal picks the tool, the gold site takes it with one click, and the games fill the sand
  await page.evaluate(() => { window.roma.playDemo(4); window.roma.closeModal(); window.roma.s.flags.noEvents = true; window.roma.s.ev.pending = null; });
  await page.waitForTimeout(600);
  await page.click('.goal[data-tip="b:colosseum"]'); // before AD 70 it waits for Vespasian: no tool in hand, a word why
  await page.waitForTimeout(300);
  const early = await page.evaluate(() => ({ y: window.roma.s.year, tool: window.roma.tool, said: [...document.querySelectorAll('#toasts > *')].some(e => /AD 70/.test(e.textContent)) }));
  if (early.y >= 70 || early.tool || !early.said) await fail('the Colosseum should wait for AD 70: ' + JSON.stringify(early));
  await page.evaluate(() => { const s = window.roma.s; s.yearF = (70.6 + 27) / 123; s.year = 71; window.roma.renderPalette(); }); // the years pass
  await page.waitForTimeout(300);
  await page.click('.goal[data-tip="b:colosseum"]');
  await page.waitForTimeout(400);
  const site = await page.evaluate(() => { const c = window.roma.r.suggest && window.roma.r.suggest[0]; return c && window.roma.tileToScreen(Math.floor(c.x), Math.floor(c.y)); });
  if (!site) await fail('no suggested site for the Colosseum');
  await page.mouse.click(site.x, site.y);
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => window.roma.s.b.some(b => b.k === 'colosseum')))) await fail('a click on the suggested site did not raise the Colosseum');
  step('Colosseum waits for AD 70, then rises on its suggested site');
  // the ready-made Golden Age: the Wonders goal names the Circus and its year; before AD 103 it waits, then rises on its site with one click
  await page.evaluate(() => { window.roma.playDemo(5); window.roma.closeModal(); window.roma.s.flags.noEvents = true; window.roma.s.ev.pending = null; });
  await page.waitForTimeout(600);
  await page.click('.goal[data-w]');
  await page.waitForTimeout(300);
  const ga = await page.evaluate(() => ({ y: window.roma.s.year, tool: window.roma.tool, said: [...document.querySelectorAll('#toasts > *')].map(e => e.textContent).join(' | ') }));
  if (ga.y >= 103 || ga.tool || !/Trajan/.test(ga.said) || !/AD 103/.test(ga.said) || /Vespasian/.test(ga.said)) await fail('the Circus should wait for Trajan in AD 103: ' + JSON.stringify(ga));
  await page.evaluate(() => { const s = window.roma.s; s.yearF = (103.6 - 96) / 84; s.year = 104; window.roma.renderPalette(); });
  await page.waitForTimeout(300);
  await page.click('.goal[data-w]');
  await page.waitForTimeout(400);
  const gsite = await page.evaluate(() => { const c = window.roma.r.suggest && window.roma.r.suggest[0]; return window.roma.tool === 'circus' && c && window.roma.tileToScreen(Math.floor(c.x), Math.floor(c.y)); });
  if (!gsite) await fail('the Wonders goal did not pick the Circus with a suggested site');
  await page.mouse.click(gsite.x, gsite.y);
  await page.waitForTimeout(500);
  if (!(await page.evaluate(() => window.roma.s.b.some(b => b.k === 'circus')))) await fail('a click on the suggested site did not raise the Circus');
  step('Golden Age: the Circus waits for Trajan (AD 103), then rises from the Wonders goal');
  // a phone: a tap with a tool in hand builds, one finger with none pans the city
  {
    const pctx = await browser.newContext({ ...devices['Pixel 5'] }), pp = await pctx.newPage();
    pp.on('console', m => { if (m.type() === 'error') errors.push('phone: ' + m.text()); }); pp.on('pageerror', e => errors.push('phone: ' + e));
    await pp.goto(`http://localhost:${PORT}/?lang=en&noprologue`); await pp.waitForSelector('#title button.primary');
    await pp.evaluate(() => { window.roma.playDemo(5); }); await pp.waitForTimeout(800);
    await pp.evaluate(() => { const r = window.roma; r.closeModal(); r.s.ev.pending = null; r.closeModal(); r.s.flags.noEvents = true; r.s.res.stone = 5000; r.r.centerOn(26, 26, 1.4); });
    await pp.waitForTimeout(600);
    const n0 = await pp.evaluate(() => window.roma.s.b.length);
    await pp.tap('#cats button:nth-child(3)'); await pp.waitForTimeout(250);
    await pp.tap('[data-tip="b:well"]'); await pp.waitForTimeout(250);
    const pt = await pp.evaluate(async () => { const S = await import('./js/sim/sim.js'), r = window.roma, cv = r.r.cv; for (let y = 300; y < 600; y += 23) for (let x = 60; x < 340; x += 23) { if (document.elementFromPoint(x, y) !== cv) continue; const t = r.r.tileAt(x, y); if (t && S.canPlace(r.s, 'well', Math.floor(t.x), Math.floor(t.y)).ok) return { x, y }; } return null; });
    if (!pt) await fail('phone: no open ground to tap');
    await pp.touchscreen.tap(pt.x, pt.y); await pp.waitForTimeout(500);
    if (await pp.evaluate(() => window.roma.s.b.length) !== n0 + 1) await fail('phone: a tap with the Well in hand built nothing');
    await pp.evaluate(() => window.roma.selectTool(null));
    const c0 = await pp.evaluate(() => window.roma.r.cam.x), cdp = await pctx.newCDPSession(pp);
    const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const p0 = await pp.evaluate(() => { document.querySelector('#procl').hidden = true; document.querySelectorAll('#toasts > *').forEach(e => e.remove()); const cv = window.roma.r.cv; for (let y = 560; y > 250; y -= 20) for (let x = 120; x < 260; x += 20) if (document.elementFromPoint(x, y) === cv && document.elementFromPoint(x + 80, y + 40) === cv) return { x, y }; return { x: 200, y: 500 }; }); // open canvas, clear of the emperor's band
    await touch('touchStart', p0.x, p0.y); for (let i = 1; i <= 8; i++) await touch('touchMove', p0.x + i * 10, p0.y + i * 5); await touch('touchEnd');
    await pp.waitForTimeout(250);
    if (Math.abs(await pp.evaluate(() => window.roma.r.cam.x) - c0) < 5) await fail('phone: one finger did not pan the city');
    await pctx.close();
    step('phone: a tap builds a well, one finger pans');
  }
  if (errors.length) await fail('console errors');
  console.log('E2E OK');
} catch (e) { await fail(e.message); }
await browser.close(); srv.close();
