import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { newGame, build, canPlace, step, costOf, economy, count, reqProgress, advanceAge, demolish, mapOf, buildingAt, takeAuspices, canAuspice, omenFactor, homesInWalls } from '../src/js/sim/sim.js';
import { serialize, deserialize } from '../src/js/sim/save.js';
import { planCity, topUp } from '../src/js/sim/planner.js';
import { chooseEvent, EVENTS, inItsTime } from '../src/js/sim/events.js';
import { AGES, BUILDINGS, AGE_REQS } from '../src/js/sim/data.js';
import { T, idx, N } from '../src/js/sim/map.js';
import { runNewcomer } from './bot.mjs';

test('a new city starts with the Casa Romuli on the Palatine', () => {
  const s = newGame();
  assert.equal(s.b[0].k, 'hut');
  assert.ok(s.b.some(b => b.k === 'lupercal'), 'the Lupercal is there');
  assert.ok(s.b.some(b => b.k === 'ficus'), 'the Ficus Ruminalis is there');
  const lup = s.b.find(b => b.k === 'lupercal');
  assert.equal(demolish(s, lup.x, lup.y).why, 'sacred');
  assert.equal(s.age, 0);
  assert.equal(s.year, -753);
  assert.ok(s.pop >= 5);
});

test('placement rules: water, marsh, hills, uniqueness', () => {
  const s = newGame();
  const m = mapOf(s);
  s.res.wood = s.res.stone = 1000;
  let water, marsh, flat, hill;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const t = m.terr[idx(x, y)];
    if (t === T.WATER && !water) water = { x, y };
    if (t === T.MARSH && !marsh) marsh = { x, y };
    if (t === T.MEADOW && m.elev[idx(x, y)] < 0.5 && !flat && !buildingAt(s, x, y)) flat = { x, y };
    if (m.elev[idx(x, y)] > 1.5 && t !== T.WATER && !hill && !buildingAt(s, x, y)) hill = { x, y };
  }
  assert.equal(canPlace(s, 'hut', water.x, water.y).why, 'water');
  assert.equal(canPlace(s, 'hut', marsh.x, marsh.y).why, 'marsh');
  assert.equal(canPlace(s, 'quarry', flat.x, flat.y).why, 'needHill');
  assert.ok(canPlace(s, 'quarry', hill.x, hill.y).ok);
  assert.equal(canPlace(s, 'forum', flat.x, flat.y).why, 'locked');
  assert.ok(build(s, 'farm', flat.x, flat.y).ok);
  assert.equal(canPlace(s, 'farm', flat.x, flat.y).why, 'occupied');
});

test('building costs resources; demolishing refunds half', () => {
  const s = newGame();
  const w = s.res.wood;
  const p = { x: 24, y: 40 };
  const r = build(s, 'hut', p.x, p.y);
  assert.ok(r.ok, JSON.stringify(r));
  assert.ok(s.res.wood <= w - 10 + 4 * 1);
  const w2 = s.res.wood;
  assert.ok(demolish(s, p.x, p.y).ok);
  assert.equal(s.res.wood, w2 + 5);
});

test('farms feed the people; famine shrinks the city', () => {
  const s = newGame();
  s.res.food = 0;
  s.pop = 6;
  for (let i = 0; i < 40; i++) step(s, 0.25);
  assert.ok(s.pop < 6);
  const s2 = newGame();
  s2.res.wood = 200;
  for (let x = 26; x < 34; x++) build(s2, 'farm', x, 39);
  assert.ok(economy(s2).rate.food > 0);
});

test('a newcomer reaches the Kingdom within three minutes of play', () => {
  const s = newGame();
  const t = runNewcomer(s, 400);
  assert.ok(t > 0, 'never reached age II');
  assert.ok(t <= 180, `took ${t}s`);
  assert.equal(s.age, 1);
});

test('the planner raises a city through every age, meeting real requirements', () => {
  const s = planCity(6);
  assert.equal(s.age, 6);
  assert.equal(s.year, AGES[6].start + 1); // the ready-made Legacy opens under Commodus, in AD 181
  for (let a = 0; a < 6; a++) {
    for (const q of AGE_REQS[a]) if (q.k === 'count') assert.ok(count(s, q.b) + (q.b === 'hut' ? count(s, 'domus') : 0) >= q.n, `${q.b} for age ${a}`); // huts are rebuilt as domus
  }
  assert.ok(economy(s).rate.food > 0);
});

test('save round-trip preserves the city', () => {
  const s = planCity(2);
  for (let i = 0; i < 20; i++) step(s, 0.25);
  const t = deserialize(serialize(s));
  assert.equal(t.b.length, s.b.length);
  assert.equal(t.age, s.age);
  assert.deepEqual(t.mods, s.mods);
  assert.equal(economy(t).housing, economy(s).housing);
});

const RES_OK = s => Object.values(s.res).every(Number.isFinite);
test('old saves still load (frozen fixtures)', () => {
  const dir = new URL('./fixtures/', import.meta.url);
  const v1 = new URL('save-v1.json', dir);
  if (!existsSync(v1)) { const s = planCity(1); writeFileSync(v1, serialize(s)); }
  for (const f of ['save-v1.json', 'save-v1-late.json', 'save-v2-republic.json', 'save-v3-expansion.json', 'save-v4-empire.json', 'save-v5-golden.json', 'save-v6-legacy.json', 'save-v7-golden-brick.json', 'save-v8-legacy-brick.json']) { // v2: a Republic of visit 2, with Senate, consul and an arch on the wall
    const s = deserialize(readFileSync(new URL(f, dir), 'utf8'));
    assert.ok(s.b.length > 0, f);
    for (let i = 0; i < 40; i++) step(s, 0.25);
    assert.ok(Number.isFinite(s.pop) && RES_OK(s), f);
    assert.ok(economy(s).housing > 0, f);
  }
});

test('events offer choices and apply their effects', () => {
  const s = newGame();
  s.pop = 20; s.res.food = 100;
  s.ev.pending = 'harvest';
  chooseEvent(s, 0);
  assert.equal(s.res.food, 150);
  assert.equal(s.ev.pending, null);
  for (const e of EVENTS) { assert.ok(e.title.en && e.title.es && e.text.es); assert.ok(e.choices.length >= 2); }
});

test('every building has Spanish and English text and a history note', () => {
  for (const [k, B] of Object.entries(BUILDINGS)) {
    for (const f of ['name', 'desc', 'hist']) { assert.ok(B[f].en, k + f); assert.ok(B[f].es, k + f); }
  }
});

test('advancing requires meeting goals', () => {
  const s = newGame();
  assert.equal(advanceAge(s), false);
  assert.equal(reqProgress(s).ready, false);
});

test('no softlock: a woodcutter can always be built even with no wood', () => {
  const s = newGame();
  s.res.wood = 0;
  let ok = false;
  for (let y = 30; y < 45 && !ok; y++) for (let x = 24; x < 40 && !ok; x++) ok = build(s, 'woodcutter', x, y).ok;
  assert.ok(ok);
  for (let i = 0; i < 40; i++) step(s, 0.25);
  assert.ok(s.res.wood > 0);
});

test('augury: needs a shrine, costs, first sign is favourable, then a cooldown', () => {
  const s = newGame();
  assert.equal(canAuspice(s).why, 'needShrine');
  s.res.stone = 50;
  let ok = false;
  for (let y = 30; y < 40 && !ok; y++) for (let x = 22; x < 32 && !ok; x++) ok = build(s, 'shrine', x, y).ok;
  assert.ok(ok);
  const food = s.res.food;
  const r = takeAuspices(s);
  assert.ok(r.ok && r.good);
  assert.equal(s.res.food, food - 15);
  assert.equal(omenFactor(s), 1.25);
  assert.equal(canAuspice(s).why, 'wait');
  for (let i = 0; i < 400; i++) step(s, 0.25);
  assert.equal(omenFactor(s), 1);
});

test('senate: motions need a curia, persuasion costs gold, a passed decree lowers costs', async () => {
  const S = await import('../src/js/sim/senate.js');
  const { costOf } = await import('../src/js/sim/sim.js');
  const s = newGame();
  S.stepSenate(s);
  assert.equal(s.senate, undefined);
  s.b.push({ id: 999, k: 'curia', x: 1, y: 1 });
  s.res.gold = 500;
  S.senateState(s).next = 0;
  S.stepSenate(s);
  assert.ok(s.senate.motion);
  s.senate.motion = 'appia';
  const before = S.supportOf(s);
  assert.ok(S.persuade(s));
  assert.equal(s.res.gold, 480);
  assert.equal(S.supportOf(s), Math.min(95, before + 12));
  s.senate.persuade = 3; s.happy = 100;
  const base = costOf(s, 'aqueduct');
  let r; do { s.senate.motion = 'appia'; r = S.vote(s); } while (!r.passed);
  assert.equal(r.votes.length, 60);
  const after = costOf(s, 'aqueduct');
  for (const k in base) assert.equal(after[k], Math.ceil(base[k] * 0.5));
});

test('Tiber floods: riverside farms earn +25% but yield nothing under water', async () => {
  const { isFloodplain, bonusOf } = await import('../src/js/sim/sim.js');
  const s = newGame();
  let spot = null;
  for (let y = 10; y < 46 && !spot; y++) for (let x = 2; x < 46 && !spot; x++) if (isFloodplain(s, x, y) && canPlace(s, 'farm', x, y).ok) spot = [x, y];
  assert.ok(spot, 'there is floodplain to farm');
  const b = { k: 'farm', x: spot[0], y: spot[1], id: -1 };
  const dry = bonusOf(s, b);
  s.flags.flood = { from: s.t, until: s.t + 30 };
  assert.equal(bonusOf(s, b), 0);
  s.t += 31;
  assert.equal(bonusOf(s, b), dry);
});

test('every history tooltip carries a real date, in both languages', async () => {
  const { BUILDINGS, AGES } = await import('../src/js/sim/data.js');
  const { EVENTS } = await import('../src/js/sim/events.js');
  const { DECREES } = await import('../src/js/sim/senate.js');
  for (const [k, B] of Object.entries(BUILDINGS)) for (const l of ['en', 'es']) assert.match(B.hist[l], /\d|siglo [IVX]+/, `${k} ${l}`);
  for (const A of AGES) for (const l of ['en', 'es']) assert.match(A.hist[l], /\d|siglo [IVX]+/, `${A.id} ${l}`);
  for (const e of EVENTS) for (const l of ['en', 'es']) assert.match(e.date[l], /\d/, `${e.id} ${l}`);
  for (const d of DECREES) for (const l of ['en', 'es']) assert.match(d.date[l], /\d/, `${d.id} ${l}`);
});

test('walls blunt raids: holding the walls costs less with a real circuit', async () => {
  const E = await import('../src/js/sim/events.js');
  const veii = E.eventById('veii'), hold = veii.choices[2];
  const s = newGame();
  const bare = E.choiceFx(s, hold);
  for (let i = 0; i < 10; i++) s.b.push({ id: 900 + i, k: 'wall', x: i, y: 0 });
  const walled = E.choiceFx(s, hold);
  assert.ok((bare.food || 0) < 0 && !(walled.food < 0) && walled.happy > 0);
});

test('replay: the build log rebuilds the very same city (Legacy timelapse)', async () => {
  const { makeReplay } = await import('../src/js/sim/replay.js');
  const { planCity } = await import('../src/js/sim/planner.js');
  const city = planCity(6);
  // a demolition too
  const hut = city.b.find(b => b.k === 'domus');
  demolish(city, hut.x, hut.y);
  const r = makeReplay(city.log);
  while (!r.done()) r.advance(7);
  const key = s => s.b.map(b => `${b.k}@${b.x},${b.y}`).sort().join('|');
  assert.equal(key(r.s), key(city));
  assert.equal(r.s.age, city.age);
  assert.ok(r.year() > 0);
});

test('world: legions need barracks, campaigns resolve, provinces pay tribute (overseas needs a port)', async () => {
  const Wd = await import('../src/js/sim/world.js');
  const s = newGame();
  s.res = { food: 999, wood: 999, stone: 999, gold: 999 }; s.pop = 100;
  assert.equal(Wd.canRecruit(s).why, 'needBarracks');
  s.b.push({ id: 990, k: 'barracks', x: 2, y: 2 });
  assert.ok(Wd.recruit(s).ok && Wd.recruit(s).ok);
  assert.equal(Wd.canRecruit(s).why, 'legionCap');
  assert.equal(s.pop, 84);
  assert.equal(Wd.canAttack(s, 'sicilia').why, 'notAdjacent');
  assert.ok(Wd.attack(s, 'etruria', 2).ok);
  assert.equal(s.world.legions, 0);
  for (let i = 0; i < 130; i++) step(s, 0.25);
  assert.equal(s.world.campaign, null);
  assert.ok(s.world.result);
  if (s.world.result.won) assert.ok(Wd.worldIncome(s).wood > 0);
  s.world.owned.push('samnium', 'magna', 'sicilia');
  const noPort = Wd.worldIncome(s).food; // Sicily's grain waits for a port
  s.b.push({ id: 991, k: 'port', x: 4, y: 4 });
  assert.ok(Math.abs(Wd.worldIncome(s).food - noPort - 1.6) < 1e-9);
  // legions cost upkeep
  const before = Wd.worldIncome(s).gold; s.world.legions++;
  assert.ok(Math.abs(before - Wd.worldIncome(s).gold - 0.25) < 1e-9);
});

test('empire: emperors by year with traits; fire spreads unless vigiles are near; games lift the mood', async () => {
  const E = await import('../src/js/sim/empire.js');
  const { costOf, economy } = await import('../src/js/sim/sim.js');
  assert.equal(E.emperorAt(-20).n, 'Augustus');
  assert.equal(E.emperorAt(64).n, 'Nero');
  assert.equal(E.emperorAt(110).n, 'Trajan');
  assert.equal(E.emperorAt(-100), null);
  const s = newGame();
  const base = costOf(s, 'insula').wood;
  s.age = 4; s.year = 0; // Augustus, the builder
  assert.equal(costOf(s, 'insula').wood, Math.ceil(base * 0.85));
  // a row of insulae, no vigiles: the fire spreads and destroys
  s.flags.noEvents = true;
  const row = [];
  for (let i = 0; i < 6; i++) { const b = { id: 500 + i, k: 'insula', x: 5 + i, y: 5 }; s.b.push(b); row.push(b); }
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  E.ignite(s, row[0]);
  let gone = [];
  for (let i = 0; i < 200; i++) gone = gone.concat(E.stepFire(s, 0.25, rnd));
  assert.ok(gone.length >= 2, 'fire spread: ' + gone.length);
  // with vigiles beside it, the fire is put out
  const s2 = newGame(); s2.age = 4;
  const h = { id: 600, k: 'insula', x: 5, y: 5 }; s2.b.push(h, { id: 601, k: 'vigiles', x: 7, y: 5 });
  E.ignite(s2, h);
  let g2 = []; for (let i = 0; i < 80; i++) g2 = g2.concat(E.stepFire(s2, 0.25, rnd));
  assert.equal(g2.length, 0);
  assert.equal(Object.keys(s2.fire).length, 0);
  // games
  s2.res.gold = 500; s2.res.food = 500;
  assert.equal(E.canHoldGames(s2).why, 'needArena');
  s2.b.push({ id: 602, k: 'colosseum', x: 20, y: 5 });
  s2.pop = 400;
  const r = E.holdGames(s2);
  assert.ok(r.ok, JSON.stringify(r));
  const on = economy(s2).happy; s2.flags.games = null; const off = economy(s2).happy;
  assert.ok(on > off, `${on} > ${off}`);
});

test('achievements: earned once, kept in saves, quiet in ready-made cities', async () => {
  const A = await import('../src/js/sim/achievements.js');
  const { planCity } = await import('../src/js/sim/planner.js');
  const { serialize, deserialize } = await import('../src/js/sim/save.js');
  const s = newGame();
  s.res.wood = 100;
  let ok = 0; for (let y = 26; y < 36 && ok < 2; y++) for (let x = 18; x < 30 && ok < 2; x++) if (build(s, 'hut', x, y).ok) ok++;
  step(s, 1);
  assert.ok(s.ach.founder);
  assert.ok(s.feed.some(f => f.key === 'ach' && f.args.id === 'founder'));
  assert.deepEqual(A.checkAchievements(s), []);
  assert.ok(deserialize(serialize(s)).ach.founder);
  const c = planCity(6);
  assert.ok(c.ach.legacy && c.ach.republic);
  assert.equal(c.feed.length, 0);
  for (const a of A.ACHIEVEMENTS) for (const l of ['en', 'es']) assert.ok(a.name[l] && a.desc[l]);
});

test('balance: a competent player reaches the Legacy with the real economy, and no later age is a formality', async () => {
  const { playAll } = await import('./fullbot.mjs');
  const { s, out } = playAll(60 * 60);
  assert.equal(s.age, 6, 'bot finished: ' + JSON.stringify(out.map(o => [o.age, o.at])));
  const total = out[out.length - 1].at;
  assert.ok(total > 12 * 60 && total < 40 * 60, 'total ' + total);
  for (const o of out.slice(2)) assert.ok(o.took >= 90, `age ${o.age} took only ${o.took}s`);
});

test('walls: a closed circuit shelters the homes inside (more room, safer city)', async () => {
  const { enclosure, inWalls, homesInWalls, houseCap } = await import('../src/js/sim/sim.js');
  const s = newGame();
  const casa = s.b.find(b => b.k === 'hut');
  const cap0 = houseCap(s, casa);
  assert.equal(inWalls(s, casa), false);
  // an open arc does not shelter
  const ring = [];
  for (let x = 16; x <= 27; x++) ring.push([x, 22], [x, 36]);
  for (let y = 23; y <= 35; y++) ring.push([16, y], [27, y]);
  for (const [x, y] of ring.slice(0, -3)) build(s, 'wall', x, y, { free: true });
  assert.equal(inWalls(s, casa), false);
  for (const [x, y] of ring.slice(-3)) build(s, 'wall', x, y, { free: true });
  assert.equal(inWalls(s, casa), true);
  assert.equal(houseCap(s, casa), cap0 + 1);
  assert.ok(homesInWalls(s) >= 1);
  assert.ok(enclosure(s).reduce((a, b) => a + b, 0) > 50);
});

test('interface strings: every English key has a Spanish twin, and every event/decree/region speaks both', async () => {
  const I = await import('../src/js/ui/i18n.js');
  const { EVENTS } = await import('../src/js/sim/events.js');
  const { DECREES } = await import('../src/js/sim/senate.js');
  const { REGIONS } = await import('../src/js/sim/world.js');
  const { TRAITS } = await import('../src/js/sim/empire.js');
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, p + k + '.') : [p + k]));
  const en = keys(I.STR.en), es = new Set(keys(I.STR.es));
  const missing = en.filter(k => !es.has(k));
  assert.deepEqual(missing, []);
  for (const e of EVENTS) { for (const l of ['en', 'es']) { assert.ok(e.title[l] && e.text[l], e.id); for (const c of e.choices) assert.ok(c.label[l], e.id); } }
  for (const d of DECREES) for (const l of ['en', 'es']) assert.ok(d.title[l] && d.text[l], d.id);
  for (const r of REGIONS) for (const l of ['en', 'es']) assert.ok(r.name[l] && r.hist[l], r.id);
  for (const [k, tr] of Object.entries(TRAITS)) for (const l of ['en', 'es']) assert.ok(tr.name[l] && tr.desc[l] && tr.quote[l], k);
});

test('seasons: summer farms outyield winter farms; the year averages out', async () => {
  const S = await import('../src/js/sim/sim.js');
  const s = planCity(0);
  const at = t => { s.t = t; return S.economy(s).rate.food; };
  const spring = at(10), summer = at(S.SEASON_LEN + 10), winter = at(S.SEASON_LEN * 3 + 10);
  assert.ok(summer > spring && spring > winter, `${summer} ${spring} ${winter}`);
  assert.ok(Math.abs(S.SEASON_FARM.reduce((a, b) => a + b) / 4 - 1) < 1e-9);
});

test('market trade: needs a market, pays less as the market fills, recovers with time', async () => {
  const S = await import('../src/js/sim/sim.js');
  const s = planCity(1);
  s.res.food = 1000; s.res.gold = 0;
  assert.ok(S.trade(s, 'sellFood'));
  const g1 = s.res.gold;
  assert.equal(g1, 20);
  S.trade(s, 'sellFood'); S.trade(s, 'sellFood');
  assert.ok(s.res.gold - g1 < 40, 'glut lowers the price');
  s.t += 200;
  const g = s.res.gold; S.trade(s, 'sellFood'); assert.equal(s.res.gold - g, 20, 'prices recover');
  const s0 = newGame(); s0.res.food = 500;
  assert.equal(S.trade(s0, 'sellFood'), false, 'no market, no trade');
});

test('a won war earns a triumph; a truce does not', async () => {
  const { chooseEvent } = await import('../src/js/sim/events.js');
  const s = newGame(753); s.pop = 40; s.flags = s.flags || {};
  s.ev.pending = 'veii'; chooseEvent(s, 1); // buy a truce
  assert.equal(s.flags.triumph, undefined);
  s.ev.pending = 'veii'; chooseEvent(s, 0); // march out
  assert.ok(s.flags.triumph && s.flags.triumph.by === 'veii');
});

test('Horatius: cutting the bridge leaves it down for a while; the event waits for Ancus\'s bridge', () => {
  const s = newGame(753); s.pop = 60; s.age = 1; s.year = -700;
  const ok = e => e.id === 'cocles' && inItsTime(s, e);
  assert.equal(EVENTS.filter(ok).length, 0);
  s.year = -530; assert.equal(EVENTS.filter(ok).length, 0, 'not before 508 BC: Horatius held the bridge for the young Republic');
  s.year = -508; assert.equal(EVENTS.filter(ok).length, 1);
  s.ev.pending = 'cocles'; chooseEvent(s, 0);
  assert.ok(s.flags.bridgeCut > s.t);
});

test('the Roman Games: holding them sets the races going for 45 s and costs grain', () => {
  const s = newGame(753); s.pop = 50; s.age = 1; s.res.food = 100; s.res.gold = 50;
  s.ev.pending = 'ludi'; chooseEvent(s, 0);
  assert.ok(s.flags.ludi && s.flags.ludi.until - s.t === 45);
  assert.equal(s.res.food, 75);
});

test('holding the walls against Veii: the siege is held with 10 sections, lost without', () => {
  const s = newGame(753); s.pop = 40; s.res.food = 100;
  s.ev.pending = 'veii'; chooseEvent(s, 2);
  assert.equal(s.flags.siege.held, false);
  const k = planCity(1); // the ready-made Kingdom has its Servian circuit
  k.ev.pending = 'veii'; chooseEvent(k, 2);
  assert.equal(k.flags.siege.held, true);
});

test('the rain of stones: gathering them gives stone and costs happiness; either answer marks the portent', () => {
  const s = newGame(753); s.pop = 40; s.age = 1; s.res.stone = 0; s.happy = 60;
  s.ev.pending = 'stones'; chooseEvent(s, 1);
  assert.equal(s.res.stone, 25);
  assert.equal(s.flags.stonerain, s.t);
});

test('the Cloaca drains the Velabrum into meadow, and the save keeps the new land', () => {
  const s = newGame(7); s.age = 1; s.res.stone = 500;
  const before = mapOf(s).terr.filter(t => t === T.MARSH).length;
  assert.ok(build(s, 'cloaca', 19, 25).ok);
  assert.ok(s.flags.drain && s.flags.drain.tiles.length > 5, 'the renderer is told which pools ebb away');
  for (const i of s.flags.drain.tiles) assert.equal(mapOf(s).terr[i], T.MEADOW);
  const back = deserialize(serialize(s));
  assert.equal(mapOf(back).terr.filter(t => t === T.MARSH).length, before - s.flags.drain.tiles.length);
});

test('Tanaquil\'s eagle: the omen is shown whichever answer, and comes once', () => {
  const s = planCity(1); delete s.ev.seen.eagle; s.ev.pending = 'eagle';
  const before = costOf(s, 'temple').stone, house = costOf(s, 'domus').stone;
  chooseEvent(s, 0);
  assert.equal(s.flags.eagle, s.t);
  assert.ok(costOf(s, 'temple').stone < before, 'Etruscan craftsmen make civic works cheaper for good');
  assert.equal(costOf(s, 'domus').stone, house, 'but not homes');
  assert.ok(deserialize(serialize(s)).flags.etruscanArts);
  assert.equal(s.ev.seen.eagle, 1);
  assert.equal(EVENTS.find(e => e.id === 'eagle').once, true);
});

test('a house that burns leaves an ash plot for the eye, kept short and saved', () => {
  const s = planCity(4); s.flags.noEvents = true;
  const b = s.b.find(o => o.k === 'insula' || o.k === 'domus');
  s.b = s.b.filter(o => o.k !== 'vigiles'); // no one to put it out
  s.fire = { [b.id]: 999 };
  step(s, 0.1);
  assert.ok(!s.b.includes(b), 'the house is gone');
  assert.deepEqual(s.flags.ash.at(-1).slice(0, 2), [b.x, b.y]);
  assert.ok(s.flags.ash.length <= 24);
  assert.deepEqual(deserialize(serialize(s)).flags.ash, s.flags.ash);
});

test('kings\' lasting choices: the twelve months and the census raise rates for good', () => {
  const s = planCity(1); s.flags.noEvents = true;
  const e0 = economy(s);
  s.ev.pending = 'calendar'; chooseEvent(s, 0);
  s.ev.pending = 'census'; chooseEvent(s, 0);
  const e1 = economy(s);
  assert.ok(s.flags.keep.calendar && s.flags.keep.census);
  assert.ok(e1.rate.gold > e0.rate.gold * 1.04, 'gold +5%');
  assert.ok(deserialize(serialize(s)).flags.keep.census);
});

test('proclaiming the Republic marks the expulsion of the Tarquins for the eye', () => {
  const s = planCity(1); s.flags.noEvents = true;
  assert.ok(!s.b.some(b => b.k === 'temple'), 'the ready-made Kingdom leaves Jupiter\'s temple to the player');
  topUp(s); s.stats.auspices = 1;
  assert.ok(advanceAge(s));
  assert.equal(s.age, 2); assert.equal(s.flags.exile, s.t);
});

test('the Fasti name real consuls in their years, kings before 509 BC, and no king after', async () => {
  const { rulerAt, FASTI } = await import('../src/js/sim/data.js');
  assert.equal(rulerAt(-509).n, 'Brutus & Collatinus');
  assert.equal(rulerAt(-216).n, 'Paullus & Varro');
  assert.equal(rulerAt(-300).n, 'SPQR');
  assert.equal(rulerAt(-510).title.en, 'King');
  for (let i = 1; i < FASTI.length; i++) assert.ok(FASTI[i].y > FASTI[i - 1].y, 'in order');
});

test('Kingdom laurels: a triumph, the cut bridge, the drained Velabrum, two lasting choices', async () => {
  const { checkAchievements } = await import('../src/js/sim/achievements.js');
  const s = planCity(1); checkAchievements(s);
  s.ev.pending = 'veii'; chooseEvent(s, 0);
  s.ev.pending = 'cocles'; chooseEvent(s, 0);
  s.ev.pending = 'calendar'; chooseEvent(s, 0);
  s.ev.pending = 'census'; chooseEvent(s, 0);
  const got = checkAchievements(s);
  for (const id of ['triumphe', 'cocles', 'mos']) assert.ok(got.includes(id) || s.ach[id] !== undefined, id);
  assert.ok(s.ach.velabrum !== undefined, 'the ready-made Kingdom has its Cloaca');
});

test('launching a campaign sends the legions marching out of the city (a flag for the eye)', async () => {
  const W = await import('../src/js/sim/world.js');
  const s = planCity(3); W.worldState(s); s.world.legions = 2;
  const target = W.REGIONS.map(R => R.id).find(id => W.canAttack(s, id).ok);
  assert.ok(target, 'a land beyond Italy can be attacked (Cisalpine Gaul by land)');
  assert.ok(W.attack(s, target, 2).ok);
  assert.equal(s.flags.march.to, target); assert.equal(s.flags.march.k, 2);
});

test('the Regia shortens the wait between auspices to 60 s', async () => {
  const { takeAuspices } = await import('../src/js/sim/sim.js');
  const s = planCity(1); s.res.gold = 500; s.flags.omenReady = 0;
  assert.ok(s.b.some(b => b.k === 'regia'), 'the ready-made Kingdom has its Regia beside Vesta');
  assert.ok(takeAuspices(s).ok); assert.equal(Math.round(s.flags.omenReady - s.t), 60);
  s.b = s.b.filter(b => b.k !== 'regia'); s.flags.omenReady = 0;
  assert.ok(takeAuspices(s).ok); assert.equal(Math.round(s.flags.omenReady - s.t), 90);
  s.b.push({ k: 'regia', x: 0, y: 0, id: 9999 }); s.flags.omenReady = 0;
  assert.ok(takeAuspices(s).ok); assert.equal(Math.round(s.flags.omenReady - s.t), 60);
});

test('the years run forward gradually when a goal is met at once, instead of leaping', async () => {
  const { step } = await import('../src/js/sim/sim.js');
  const s = planCity(2); const y0 = s.year; s.yearF = 0; s.year = -509;
  step(s, 1); assert.ok(s.year - -509 <= 2, 'one second moves the calendar two years at most: ' + s.year);
  for (let i = 0; i < 150; i++) step(s, 1);
  assert.ok(s.year >= y0 - 2, 'and it catches up with the works within a few minutes: ' + s.year + ' vs ' + y0);
});

test('dated events come in their own time: no Spolia Opima under Servius, no Gauls in 485 BC', () => {
  const by = id => EVENTS.find(e => e.id === id);
  const s = newGame(753);
  s.year = -601; assert.equal(inItsTime(s, by('spolia')), false); assert.equal(inItsTime(s, by('calendar')), false);
  s.year = -703; assert.equal(inItsTime(s, by('horatii')), false); assert.equal(inItsTime(s, by('calendar')), false, 'Numa\'s calendar waits for the Vestals'); s.ev.seen.vestal = 1; assert.equal(inItsTime(s, by('calendar')), true);
  s.year = -690; assert.equal(inItsTime(s, by('horatii')), false, 'the Horatii wait for their year and for Numa\'s calendar'); s.ev.seen.calendar = 1; s.year = -670; assert.equal(inItsTime(s, by('horatii')), true);
  s.year = -485; assert.equal(inItsTime(s, by('gauls')), false);
  s.year = -400; assert.equal(inItsTime(s, by('gauls')), false, 'the Gauls wait for their year (390) and for Cincinnatus'); s.ev.seen.camillus = 1; s.year = -390; assert.equal(inItsTime(s, by('gauls')), true);
  s.year = -620; assert.equal(inItsTime(s, by('ludi')), false); s.year = -590; assert.equal(inItsTime(s, by('ludi')), true);
});

test('ready-made cities leave the age its last work, sit the Senate soon, and eat through winter', async () => {
  const { economy } = await import('../src/js/sim/sim.js');
  const r = planCity(2);
  assert.equal(r.b.filter(b => b.k === 'aqueduct').length, 0, 'the Aqua Appia is the player\'s to draw');
  assert.ok(r.senate && r.senate.next - r.t <= 20, 'the Senate sits soon');
  for (let a = 0; a < 7; a++) {
    const s = planCity(a); s.pop = economy(s).housing; s.t = Math.floor(s.t / 360) * 360 + 270;
    assert.ok(economy(s).rate.food > 0, 'age ' + a + ' starves in winter: ' + economy(s).rate.food);
  }
});

test('the Comitia: two candidates of their own time stand, the city elects one, his trait rules', async () => {
  const C = await import('../src/js/sim/comitia.js');
  const { traitOf } = await import('../src/js/sim/empire.js');
  const { economy } = await import('../src/js/sim/sim.js');
  const s = planCity(2); s.year = -460; s.flags.noEvents = false; s.ev.pending = null; s.senate.motion = null; s.senate.next = 1e9;
  const st = C.comitiaState(s); st.next = s.t;
  C.stepComitia(s);
  assert.equal(st.cand.length, 2);
  for (const i of st.cand) assert.ok(Math.abs(C.CONSULS[i].y - -460) <= 60, C.CONSULS[i].n + ' is of his time');
  const g0 = economy(s).rate.gold;
  const ci = st.cand.find(i => C.CONSULS[i].trait === 'c_plough') ?? st.cand[0];
  const who = C.elect(s, st.cand.indexOf(ci));
  assert.equal(C.consulOf(s), who); assert.equal(traitOf(s), C.CONSUL_TRAITS[who.trait]);
  assert.ok(st.next > s.t && !st.cand);
  if (who.trait === 'c_plough') assert.ok(economy(s).rate.gold < g0, 'the farmer costs gold');
  s.age = 4; assert.equal(C.consulOf(s), null, 'no consul rules the Empire');
});

test('the Senate takes up laws in their own time', async () => {
  const { stepSenate, senateState } = await import('../src/js/sim/senate.js');
  for (const [year, ok] of [[-500, ['provocatio']], [-450, ['tables', 'provocatio']], [-300, ['roads', 'appia', 'ogulnia', 'hortensia']]]) {
    const s = planCity(2); s.year = year; const S = senateState(s); S.motion = null; S.next = 0; S.passed = []; S.failed = [];
    stepSenate(s); assert.ok(ok.includes(S.motion), year + ': ' + S.motion);
  }
  const s = planCity(2); s.year = -150; const S = senateState(s); S.passed = ['provocatio', 'canuleia', 'poetelia', 'ogulnia', 'tables', 'licinian', 'appia', 'roads', 'hortensia', 'claudia', 'oppia']; S.motion = null; S.next = 0;
  stepSenate(s); assert.ok(['calpurnia', 'sempronia'].includes(S.motion), S.motion); // the two laws nearest to 150 BC
});

test('Republic events: the Secession keeps tribunes (+4 happiness for good); Cincinnatus earns a triumph', async () => {
  const { economy } = await import('../src/js/sim/sim.js');
  const s = planCity(2); const h0 = economy(s).happy;
  s.ev.pending = 'secession'; chooseEvent(s, 0);
  assert.ok(s.flags.keep.tribunes); assert.ok(economy(s).happy >= Math.min(100, h0 + 4) - 0.01);
  s.ev.pending = 'cincinnatus'; chooseEvent(s, 0); assert.ok(s.flags.triumph && s.flags.triumph.by === 'cincinnatus');
  const by = id => EVENTS.find(e => e.id === id);
  s.ev.seen.torquatus = 1; s.year = -321; assert.ok(inItsTime(s, by('caudine'))); assert.ok(!inItsTime(s, by('secession')));
});

test('no war with Veii after Veii fell (396 BC); Torquatus in his time', () => {
  const veii = EVENTS.find(e => e.id === 'veii'), tq = EVENTS.find(e => e.id === 'torquatus');
  assert.ok(inItsTime({ year: -420 }, veii));
  assert.ok(!inItsTime({ year: -300 }, veii));
  assert.ok(inItsTime({ year: -340 }, tq) && !inItsTime({ year: -450 }, tq));
});

test('an aqueduct may ride over the wall and the circuit stays closed', () => {
  const s = planCity(2);
  const before = homesInWalls(s);
  const w = s.b.find(b => b.k === 'wall');
  const r = build(s, 'aqueduct', w.x, w.y);
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(buildingAt(s, w.x, w.y).k, 'aqueduct');
  assert.equal(homesInWalls(s), before);
  const t = deserialize(serialize(s));
  assert.equal(homesInWalls(t), before);
  assert.ok(before > 20, 'the ready-made Republic shelters its homes: ' + before);
  demolish(s, w.x, w.y); // the arch comes down: the wall is mended
  assert.equal(buildingAt(s, w.x, w.y).k, 'wall');
  assert.equal(homesInWalls(s), before);
});

test('every walled ready-made city shelters most of its homes', () => {
  for (let a = 1; a <= 6; a++) {
    const s = planCity(a), houses = s.b.filter(b => BUILDINGS[b.k].house).length;
    assert.ok(homesInWalls(s) >= houses * 0.8, `age ${a}: ${homesInWalls(s)} of ${houses}`);
  }
});

test('the consul sways the Senate: Cicero carries it, Caesar sets it against him', async () => {
  const S = await import('../src/js/sim/senate.js'), C = await import('../src/js/sim/comitia.js');
  const s = planCity(2); S.senateState(s).motion = S.DECREES[0].id;
  C.comitiaState(s);
  const base = S.supportOf(s);
  s.comitia.consul = C.CONSULS.findIndex(c => c.trait === 'c_cicero');
  assert.equal(S.supportOf(s), Math.min(95, base + 15));
  s.comitia.consul = C.CONSULS.findIndex(c => c.trait === 'c_caesar');
  assert.equal(S.supportOf(s), Math.max(5, base - 10));
});

test('the lustrum is held in the Republic every five minutes', async () => {
  const C = await import('../src/js/sim/comitia.js');
  const s = planCity(2); s.flags.noEvents = false; delete s.flags.noEvents;
  for (let i = 0; i < 4 * 130; i++) step(s, 0.25);
  assert.ok(s.flags.lustrum, 'a lustrum by 130 s');
  const first = s.flags.lustrum.from;
  for (let i = 0; i < 4 * (C.LUSTRUM_EVERY + 5); i++) step(s, 0.25);
  assert.ok(s.flags.lustrum.from > first, 'and again five minutes later');
});

test('the Expansion opens with Italy Roman and is dated by its wars; an old save keeps its conquests', async () => {
  const W = await import('../src/js/sim/world.js');
  const { step } = await import('../src/js/sim/sim.js');
  const s = planCity(3);
  for (const id of W.ITALY) assert.ok(s.world.owned.includes(id), id + ' is Roman by 264 BC');
  assert.ok(s.year <= -255, 'the ready-made Expansion stands at the start of the Punic Wars: ' + s.year);
  assert.equal(W.conquests(s.world), 0);
  s.world.owned.push('hispania'); // Ilipa, 206 BC
  const { chooseEvent } = await import('../src/js/sim/events.js');
  let held = null; for (let i = 0; i < 40; i++) { step(s, 1); if (s.ev.pending === 'mylae') { held = held ?? s.year; break; } }
  assert.ok(held !== null && held <= -255, 'the calendar waits at Mylae before walking on to the conquest: ' + held);
  for (let i = 0; i < 400 && s.year < -208; i++) { step(s, 1); if (s.ev.pending) chooseEvent(s, 0); }
  assert.ok(s.year >= -212 && s.year <= -190, 'the year follows the latest conquest, its chapters read: ' + s.year);
  // a save from before: Italy conquered as its three provinces, stats.provinces = 3
  const o = planCity(3); o.world.owned = ['latium', 'etruria', 'samnium', 'magna']; o.stats.provinces = 3; o.world.legions = 2;
  const reg = { sicilia: 1 }; o.world.campaign = { id: 'sicilia', k: 2, t0: o.t, t1: o.t, p: 1 }; W.stepWorld(o);
  assert.equal(o.stats.provinces, 3, 'old progress is never taken back');
});

test('the Punic Wars come in order (Hannibal, then Cannae, then Zama) and their choices last', async () => {
  const W = await import('../src/js/sim/world.js');
  const s = planCity(3); s.year = -216;
  const by = id => EVENTS.find(e => e.id === id);
  assert.ok(inItsTime(s, by('hannibal'))); assert.ok(!inItsTime(s, by('cannae')), 'no Cannae before Hannibal');
  s.ev.pending = 'hannibal'; const l0 = s.world.legions; chooseEvent(s, 0);
  assert.equal(s.world.legions, l0 + 1, 'a legion levied at once'); assert.ok(s.flags.hannibal, 'his march is drawn on the map');
  assert.ok(inItsTime(s, by('cannae'))); s.year = -205; assert.ok(!inItsTime(s, by('zama')), 'no Zama before Cannae');
  const o0 = W.odds(s, 'sicilia', 1); s.ev.pending = 'cannae'; chooseEvent(s, 0);
  assert.ok(W.odds(s, 'sicilia', 1) > o0, 'after Cannae the Senate\'s resolve raises the odds'); assert.ok(inItsTime(s, by('zama')));
  const c0 = W.legionCost(s).gold; s.flags.keep.marius = true; assert.ok(W.legionCost(s).gold < c0, 'Marius makes legions cheaper');
  s.world.owned.push('sicilia'); const t0 = W.worldIncome(s).food; s.flags.keep.gabinia = true; assert.ok(W.worldIncome(s).food > t0, 'the Lex Gabinia raises tribute');
});

test('the story chapters of the late Republic come in the order of their years', async () => {
  const { planCity } = await import('../src/js/sim/planner.js');
  const { stepEvents } = await import('../src/js/sim/events.js');
  const s = planCity(3, 753); s.year = -60; s.ev.lastAt = -1e9; s.ev.pending = null;
  for (const id of ['mylae', 'hannibal', 'cannae', 'zama', 'delenda', 'gracchi', 'marius', 'mithridates']) s.ev.seen[id] = 1;
  stepEvents(s, 0.1);
  assert.equal(s.ev.pending, 'spartacus');
});

test('a law whose moment passed two generations ago is not raised again', async () => {
  const { stepSenate, senateState } = await import('../src/js/sim/senate.js');
  const s = planCity(3); s.year = -125; const S = senateState(s); S.motion = null; S.next = 0; S.passed = []; S.failed = [];
  for (let i = 0; i < 6; i++) { S.motion = null; S.next = 0; s.t += 13; stepSenate(s); assert.ok(!['oppia', 'tables', 'provocatio', 'canuleia'].includes(S.motion), S.motion); }
});

test('the Empire holds the lands its card says were won, and no consul stands before his deeds', async () => {
  const { candidatesFor, CONSULS } = await import('../src/js/sim/comitia.js');
  const { REGIONS, conquests } = await import('../src/js/sim/world.js');
  const s = planCity(3, 753); s.world.owned.push('sicilia', 'sardinia', 'cisalpina', 'africa'); s.stats.provinces = 4; s.year = -146; // Carthage has fallen
  advanceAge(s);
  assert.equal(s.age, 4);
  for (const R of REGIONS.filter(R => R.date <= -27)) assert.ok(s.world.owned.includes(R.id), R.id + ' should be Roman in 27 BC');
  assert.ok(!s.world.owned.includes('britannia'), 'Britain is still to cross to');
  assert.ok(conquests(s.world) >= 10);
  const r = planCity(3, 753); r.year = -222;
  const { comitiaState } = await import("../src/js/sim/comitia.js"); for (let k = 0; k < 3; k++) { comitiaState(r).held = k; for (const i of candidatesFor(r)) assert.ok(CONSULS[i].y <= -219, CONSULS[i].n + ' stands in 222 BC'); }
});

test('the Empire lives its chapters in order, and the Great Fire burns only when its card is read', async () => {
  const { stepEvents } = await import('../src/js/sim/events.js');
  const s = planCity(4, 753); s.ev.seen = {}; s.flags.greatFire = false; s.ev.pending = null;
  const order = [];
  for (let y = -27; y <= 96; y++) {
    s.year = y; s.ev.lastAt = -1e9;
    stepEvents(s, 0.1);
    const e = s.ev.pending && EVENTS.find(x => x.id === s.ev.pending);
    if (e && e.story) { order.push(e.id); if (e.id === 'greatfire') assert.ok(!s.flags.greatFire, 'no fire before the card'); chooseEvent(s, 0); }
    else s.ev.pending = null;
  }
  const want = ['teutoburg', 'britannia', 'greatfire', 'fouremperors', 'jerusalem', 'vesuvius', 'plague80'];
  assert.deepEqual(order.filter(id => want.includes(id)), want);
  assert.ok(s.flags.blaze || s.flags.greatFire, 'the fire is set once the card is read');
  assert.ok(s.flags.keep.firecode && s.flags.keep.spoils, 'the lasting choices are kept');
  if (s.b.some(b => b.k === 'colosseum')) assert.ok(order.includes('hundreddays'));
  const fresh = planCity(4, 753);
  assert.ok(fresh.ev.seen.teutoburg && !fresh.ev.seen.vesuvius, 'a ready-made Empire has lived the chapters before its date: ' + fresh.year);
});

test('the Empire\'s calendar waits for an unread chapter, and never runs backwards', () => {
  const s = planCity(4, 753); s.flags.noEvents = false;
  for (const id of ['britannia']) s.ev.seen[id] = 1;
  s.ev.pending = 'x'; // a card stays open: no chapter is read
  const y0 = s.year;
  for (let i = 0; i < 2000; i++) step(s, 0.5);
  assert.ok(s.year <= 64 && s.year >= y0, 'the year waits at the Great Fire: ' + s.year);
  const o = planCity(4, 753); o.year = 90; o.yearF = (90 + 27) / 123; o.ev.seen = {}; o.flags.noEvents = false; o.ev.pending = 'x';
  step(o, 0.5); assert.ok(o.year >= 90, 'an old save keeps its year: ' + o.year);
});

test('Britain can be crossed to only in the days of the emperors, from Gaul', async () => {
  const W = await import('../src/js/sim/world.js');
  const r = planCity(3, 753); r.world.owned.push('gallia'); r.world.legions = 2;
  assert.equal(W.canAttack(r, 'britannia').why, 'notYet');
  const s = planCity(4, 753); s.world.legions = 2; s.world.owned = s.world.owned.filter(id => id !== 'britannia'); // (the ready-made Empire holds it since Claudius, 43)
  const c = W.canAttack(s, 'britannia'); assert.ok(c.ok || c.why === 'needPort', c.why);
});

test('Boudica rises only where Rome holds Britain, and giving up the island loses it', async () => {
  const { stepEvents, chapterReady } = await import('../src/js/sim/events.js');
  const s = planCity(4, 753); s.flags.noEvents = false; s.year = 61; s.ev.pending = null;
  for (const e of EVENTS) if (e.story && e.y < 61) s.ev.seen[e.id] = 1;
  delete s.ev.seen.boudica; s.world.owned = s.world.owned.filter(id => id !== 'britannia');
  assert.ok(!chapterReady(s, EVENTS.find(e => e.id === 'boudica')), 'no revolt in a Britain never won');
  s.world.owned.push('britannia'); s.ev.lastAt = -1e9;
  stepEvents(s, 0.1); assert.equal(s.ev.pending, 'boudica');
  chooseEvent(s, 1); assert.ok(!s.world.owned.includes('britannia'), 'the island given up');
});

test('an insula left to fall comes down and leaves rubble', () => {
  const s = planCity(4, 753); s.flags.noEvents = true;
  const n0 = s.b.filter(b => b.k === 'insula').length; assert.ok(n0 > 0);
  s.ev.pending = 'insula'; chooseEvent(s, 1); step(s, 0.1);
  assert.equal(s.b.filter(b => b.k === 'insula').length, n0 - 1);
  assert.ok((s.flags.ash || []).length >= 1);
});

test('a chapter past its time never holds the calendar', () => {
  const s = planCity(4, 753); s.flags.noEvents = false; s.ev.pending = null;
  for (const e of EVENTS) if (e.story && e.y < 69) s.ev.seen[e.id] = 1;
  delete s.ev.seen.boudica; s.world.owned.push('britannia'); // Britain won only after Boudica's years
  s.yearF = (69 - (-27)) / 123; step(s, 0.01); const y0 = s.year;
  for (let i = 0; i < 600; i++) { step(s, 0.5); if (s.ev.pending) { assert.notEqual(s.ev.pending, 'boudica'); chooseEvent(s, 0); } }
  assert.ok(s.year > y0, `calendar moved from ${y0} to ${s.year}`);
});

test('the ready-made Empire opens under Nero; the Colosseum waits for AD 70; the Great Fire outruns the vigiles', async () => {
  const { nearestFree } = await import('../src/js/sim/sim.js');
  const { emperorAt } = await import('../src/js/sim/empire.js');
  const s = planCity(4, 753); s.flags.noEvents = true;
  assert.equal(s.year, 62); assert.equal(emperorAt(s.year).n, 'Nero'); assert.equal(emperorAt(68).n, 'Nero'); assert.equal(emperorAt(69).n, 'Vespasian');
  const p = nearestFree(s, 'colosseum', 25, 27, 22); assert.ok(p, 'a site exists');
  assert.equal(canPlace(s, 'colosseum', p.x, p.y).why, 'notYetY');
  const t = planCity(4, 753); t.yearF = (70.6 + 27) / 123; t.year = 71;
  assert.ok(canPlace(t, 'colosseum', p.x, p.y).ok, 'from AD 70 it may rise');
  const n0 = s.b.length; s.ev.pending = 'greatfire'; chooseEvent(s, 0);
  for (let i = 0; i < 120; i++) step(s, 0.5);
  assert.ok(n0 - s.b.length >= 5, `the Great Fire took ${n0 - s.b.length} buildings despite the vigiles`);
});

test('the ready-made Golden Age opens with Nerva in AD 97; its chapters come in order and its wonders in their years', async () => {
  const { emperorAt } = await import('../src/js/sim/empire.js');
  const { nearestFree, yearLocked } = await import('../src/js/sim/sim.js');
  const { worldIncome } = await import('../src/js/sim/world.js');
  const s = planCity(5);
  assert.equal(s.year, 97); assert.equal(emperorAt(s.year).n, 'Nerva');
  for (const k of ['circus', 'column', 'pantheon']) { assert.equal(count(s, k), 0, k + ' is left to raise'); assert.ok(yearLocked(s, k), k + ' waits for its year'); }
  assert.ok(s.world.owned.includes('britannia') && !s.world.owned.includes('dacia'));
  const order = [], built = {};
  const col0 = costOf(s, 'column').gold;
  const GA = ['nerva', 'dacia', 'parthia', 'vallum', 'roma900', 'plague', 'marcomanni'];
  for (let t = 0; t < 900 && order.filter(o => GA.includes(o.split('@')[0])).length < 7; t += 0.5) {
    step(s, 0.5);
    if (s.ev.pending) { order.push(s.ev.pending + '@' + s.year); chooseEvent(s, 0); }
    for (const k of ['circus', 'column', 'pantheon']) if (!built[k] && !yearLocked(s, k)) built[k] = s.year;
  }
  const ids = order.map(o => o.split('@')[0]).filter(id => GA.includes(id));
  assert.deepEqual(ids, GA, 'chapters in order: ' + order.join(' '));
  assert.ok(built.circus >= 103 && built.column >= 113 && built.pantheon >= 118, JSON.stringify(built));
  assert.ok(s.world.owned.includes('dacia'), 'Dacia won with the first choice');
  assert.ok(costOf(s, 'column').gold <= Math.ceil(col0 / 2) + 1, 'the Dacian gold halves the Column');
  assert.ok(s.flags.keep.limes && s.flags.keep.vallum && s.flags.keep.adoptio);
  const before = worldIncome(s).gold; delete s.flags.keep.vallum; assert.ok(worldIncome(s).gold < before, "Hadrian's Wall raises Britain's tribute");
  const pl = planCity(4); pl.year = 100; assert.ok(!yearLocked(pl, 'circus'), 'a wonder waits only in its own age');
});

test('a Golden Age saved in AD 150 before its chapters existed does not hear of Trajan at the Persian Gulf', () => {
  const s = planCity(5); s.yearF = (150 - 96) / 84; s.year = 150;
  for (const id of ['nerva', 'dacia', 'parthia', 'vallum', 'roma900']) delete s.ev.seen[id]; // as an older save would have it
  const o = deserialize(serialize(s));
  assert.ok(o.ev.seen.parthia && o.ev.seen.nerva, 'past chapters count as lived');
  assert.ok(!o.ev.seen.roma900, 'the 900th birthday (148) is still to come in AD 150');
});

test('the Golden Age is lived to Marcus Aurelius: its wonders and libraries alone do not open the Legacy before AD 170', () => {
  const s = planCity(5); s.flags.noEvents = true;
  topUp(s); // everything built, and the years lived
  assert.ok(reqProgress(s).ready && s.year >= 170, 'topped up, the years pass too');
  s.yearF = (130 - 96) / 84; s.year = 130;
  const p = reqProgress(s), q = p.list.find(q => q.k === 'year');
  assert.ok(!p.ready && q && !q.done && q.n === 74, 'in AD 130 the age is not yet lived');
  assert.equal(advanceAge(s), false);
  for (let i = 0; i < 400 && s.year < 170; i++) step(s, 0.5);
  assert.ok(s.year >= 170, 'the years walk on to AD 170 without a chapter to hold them: ' + s.year);
  assert.ok(advanceAge(s)); assert.equal(s.age, 6);
});

test('the Senate under the emperors debates each decree in its own reign, and never one of a reign to come', async () => {
  const { openDecrees } = await import('../src/js/sim/senate.js');
  const ids = (age, y) => { const s = planCity(age); s.year = y; return openDecrees(s).map(d => d.id); };
  assert.deepEqual(ids(5, 97), [], 'no Optimus for Trajan before he reigns');
  assert.ok(ids(5, 110).includes('optimus') && !ids(5, 110).includes('imperio'), "no law of Vespasian's under Trajan");
  assert.ok(ids(4, 70).includes('imperio') && !ids(4, 70).includes('optimus'));
  const s3 = planCity(3); s3.year = -40; assert.ok(!openDecrees(s3).some(d => d.minAge), 'no Augustan decree in the late Republic');
});

test("Hadrian's Mausoleum waits for AD 134, and any three wonders meet the Golden Age's goal", async () => {
  const { wonders } = await import('../src/js/sim/sim.js');
  const s = planCity(5); s.flags.noEvents = true; s.res.stone = s.res.gold = s.res.wood = 9999;
  const raise = k => { for (let y = 2; y < N - 4; y++) for (let x = 2; x < N - 4; x++) { const r = build(s, k, x, y); if (r.ok) return r; if (r.why === 'notYetY') return r; } return { ok: false, why: 'nowhere' }; };
  s.yearF = (120 - 96) / 84; s.year = 120;
  assert.equal(raise('mausoleum').why, 'notYetY', 'not before Hadrian begins it');
  for (const k of ['circus', 'pantheon']) assert.ok(raise(k).ok, k);
  s.yearF = (135 - 96) / 84; s.year = 135;
  const r = raise('mausoleum');
  assert.ok(r.ok, "Hadrian's tomb rises in 135: " + JSON.stringify(r));
  for (const b of s.b) b.at = 0; // finish the works
  assert.equal(wonders(s), 3, 'the Circus, the Pantheon and the Mausoleum: three wonders, without the Column');
  const q = reqProgress(s).list.find(q => q.k === 'wonders' || q.k === 'wonder');
  assert.ok(!q || q.done, 'the wonders goal is met by any three: ' + JSON.stringify(q));
});

test('each imperial decree is debated only within the reign of the emperor it names', async () => {
  const { DECREES } = await import('../src/js/sim/senate.js');
  const { emperorAt } = await import('../src/js/sim/empire.js');
  for (const d of DECREES.filter(d => d.minAge && !d.lasting)) { // (a lasting measure, like Aurelian's pork dole, outlives its maker)
    const a = d.y - (d.early ?? 40), b = d.y + (d.late ?? 60);
    assert.equal(emperorAt(Math.max(a, -27)).n, emperorAt(b).n, d.id + ': from ' + a + ' to ' + b + ' spans two reigns');
  }
});

test("an emperor's decree still waiting when his reign ends is dropped, not debated under his heir", async () => {
  const { senateState } = await import('../src/js/sim/senate.js');
  const s = planCity(5); s.flags.noEvents = true;
  const S = senateState(s); S.motion = 'optimus'; S.next = s.t;
  s.yearF = (118 - 96) / 84; s.year = 118;
  step(s, 0.25);
  assert.notEqual(S.motion, 'optimus', 'Trajan is dead: no title Optimus for him in 118');
  assert.ok(!S.failed.includes('optimus'), 'dropped, not counted as a defeat');
});

test('legions marching on a land the story makes Roman come home at once', async () => {
  const W = await import('../src/js/sim/world.js');
  const s = planCity(5); s.flags.noEvents = true; s.world.legions = 2; s.res.gold = s.res.food = 9999;
  const r = W.attack(s, 'dacia', 2);
  assert.ok(r.ok, 'the legions march on Dacia: ' + JSON.stringify(r));
  s.ev.pending = 'dacia'; chooseEvent(s, 0); // Cross the Danube: Dacia is won in the telling
  assert.ok(s.world.owned.includes('dacia'));
  step(s, 0.25);
  assert.equal(s.world.campaign, null, 'no march on a Roman province');
  assert.equal(s.world.legions, 2, 'both legions are home');
});

test('the Legacy lives its chapters in order to AD 476, hails its emperors, gives up Dacia, and ends the story there', async () => {
  const { emperorAt } = await import('../src/js/sim/empire.js');
  const { yearLocked } = await import('../src/js/sim/sim.js');
  const { checkAchievements } = await import('../src/js/sim/achievements.js');
  const s = planCity(6);
  assert.equal(s.age, 6); assert.ok(s.year >= 176 && s.year <= 192, 'opens under Marcus or Commodus: ' + s.year);
  for (const k of ['caracalla', 'aurelian', 'basilica']) { assert.equal(count(s, k), 0, k + ' is left to raise'); assert.ok(yearLocked(s, k), k + ' waits for its year'); }
  s.world.owned.includes('dacia') || s.world.owned.push('dacia');
  const L = ['pertinax', 'antoniniana', 'millennium', 'abritus', 'valerian', 'aurelian', 'tetrarchy', 'milvian', 'constantinople', 'altar', 'ravenna', 'alaric', 'carthago', 'vandals', 'fall'];
  const order = [], built = {}, emps = new Set();
  for (let t = 0; t < 1500 && !s.flags.storyDone; t += 0.5) {
    step(s, 0.5); emps.add(emperorAt(s.year).n);
    if (s.ev.pending) { order.push(s.ev.pending + '@' + s.year); chooseEvent(s, 0); }
    for (const k of ['caracalla', 'aurelian', 'basilica']) if (!built[k] && !yearLocked(s, k)) built[k] = s.year;
    if (s.ev.seen.aurelian && !s.ev.seen.tetrarchy) assert.ok(!s.world.owned.includes('dacia'), 'Dacia given up in 271');
  }
  const ids = order.map(o => o.split('@')[0]).filter(id => L.includes(id));
  assert.deepEqual(ids, L, 'chapters in order: ' + order.join(' '));
  assert.ok(s.flags.storyDone && s.year === 476, 'the story ends in 476: ' + s.year);
  assert.ok(built.caracalla >= 212 && built.aurelian >= 271 && built.basilica >= 308, JSON.stringify(built));
  for (const n of ['Septimius Severus', 'Aurelian', 'Constantine', 'Romulus Augustulus']) assert.ok(emps.has(n), n + ' reigns: ' + [...emps].join(', '));
  assert.ok(s.flags.keep.civitas && s.flags.keep.chiRho);
  checkAchievements(s); assert.ok(s.ach.aeterna && s.ach.civitas && s.ach.chiRho);
  assert.equal(advanceAge(s), false, 'there is no eighth age');
  for (const id of ['gallia', 'hispania', 'britannia', 'syria', 'aegyptus']) assert.ok(!s.world.owned.includes(id), id + ' broke away in 260 and stays away until won back');
  assert.deepEqual(s.flags.secession.slice().sort(), ['aegyptus', 'britannia', 'gallia', 'hispania', 'syria']);
  assert.ok(!s.ach.restitutor); s.world.owned.push(...s.flags.secession); checkAchievements(s); assert.ok(s.ach.restitutor, 'winning them back is Restitutor Orbis');
  const p = reqProgress(s); assert.equal(p.list.length, 4); assert.ok(p.list.find(q => q.k === 'year').done);
  const { openDecrees } = await import('../src/js/sim/senate.js');
  const d = planCity(6); d.senate.passed = [];
  for (const [y, id] of [[181, null], [280, 'porcus'], [305, 'pretia'], [445, 'codex']]) { d.year = y; const o = openDecrees(d).map(x => x.id); assert.ok(id ? o.includes(id) : !o.length, y + ': ' + o.join()); }
});

test('provinces that broke away in 260 pay the city once won back, and the old migration does not hand them back', async () => {
  const { worldIncome } = await import('../src/js/sim/world.js');
  const s = planCity(6); s.flags.noEvents = true;
  s.ev.pending = 'valerian'; chooseEvent(s, 0);
  const food0 = worldIncome(s).food;
  for (let i = 0; i < 8; i++) step(s, 0.25);
  assert.ok(!s.world.owned.includes('aegyptus'), 'no re-grant of the Empire\'s provinces after the breakaway');
  s.world.owned.push('aegyptus');
  assert.ok(worldIncome(s).food > food0 + 2, 'Egypt won back sends its grain to the city');
});

test('AD 410: the sack burns houses by the gate and sends the Goths in; AD 455 brings the Vandal ships', () => {
  const s = planCity(6); s.flags.noEvents = true;
  s.year = 410; s.ev.pending = 'alaric'; chooseEvent(s, 0);
  assert.ok(s.flags.sack && !s.world.owned.includes('britannia'), 'the sack is set and Britain is left to itself');
  step(s, 0.25);
  assert.ok(s.flags.goths && !s.flags.sack, 'the Goths come in');
  assert.ok(Object.keys(s.fire || {}).length > 0, 'houses burn');
  s.ev.pending = 'vandals'; chooseEvent(s, 0);
  assert.ok(s.flags.vandals && s.flags.vandals.until > s.t);
});

test("Romulus' reign comes as chapters in order, the calendar waits for each, and Tatius' farmers stay", async () => {
  const { newcomerTurn } = await import('./bot.mjs');
  const s = newGame(753); const order = [];
  for (let t = 0; t < 600 && order.length < 5; t++) {
    if (t % 8 === 0) newcomerTurn(s);
    for (let k = 0; k < 4; k++) { step(s, 0.25); if (s.ev.pending) { const e = EVENTS.find(e => e.id === s.ev.pending); if (e.story) { order.push(e.id); assert.ok(s.year <= e.y + 1, `${e.id} told in ${s.year}, its year is ${e.y}`); } chooseEvent(s, 0); } }
  }
  assert.deepEqual(order, ['asylum', 'spolia', 'sabinae', 'tarpeia', 'sabines']);
  assert.ok(s.flags.keep && s.flags.keep.tatius, 'sharing the throne with Tatius is a lasting choice');
  assert.ok(s.b.filter(b => b.sab && b.k === 'hut' && Math.hypot(b.x - 21, b.y - 14) < 8).length === 3, 'the Sabines settle the Quirinal in three huts');
  const rob = EVENTS.find(e => e.id === 'robigalia').choices[0];
  const fx = rob.fxFn(newGame(753));
  assert.ok(!fx.gold, 'a Founding city, which has no gold, can make the Robigalia offering');
});

test('the Kingdom opens as Romulus vanishes in the storm (716 BC), before Numa', () => {
  const s = newGame(753); s.flags.noEvents = false;
  runNewcomer(s, 400);
  assert.equal(s.age, 1);
  let first = null;
  for (let i = 0; i < 400 && !first; i++) { step(s, 0.25); if (s.ev.pending) { const e = EVENTS.find(e => e.id === s.ev.pending); if (e.story) first = e.id; else chooseEvent(s, 0); } }
  assert.equal(first, 'quirinus');
});

test('an old Kingdom save that never read Romulus\' last chapter keeps its calendar running', () => {
  const s = newGame(753); runNewcomer(s, 400); assert.equal(s.age, 1);
  s.flags.noEvents = true; s.yearF = 0.3; s.year = Math.round(-716 + 207 * 0.3); delete s.ev.seen.quirinus; s.flags.noEvents = false; s.ev.lastAt = s.t; s.ev.next = 1e9;
  const y0 = s.year; for (let i = 0; i < 40; i++) { step(s, 0.5); if (s.ev.pending) chooseEvent(s, 0); }
  assert.ok(s.year >= y0, 'never backwards'); assert.ok(!s.ev.seen.quirinus, 'a chapter long past is not told');
});

test('a chapter missed for good does not block the ones after it: no shrine, no Vestals, but the Horatii still come', async () => {
  const { passed, inItsTime } = await import('../src/js/sim/events.js');
  const s = planCity(1); s.b = s.b.filter(b => b.k !== 'shrine');
  delete s.ev.seen.vestal; delete s.ev.seen.calendar; delete s.ev.seen.horatii;
  s.year = -700; assert.equal(passed(s, 'vestal'), false, 'the Vestals can still come while their time lasts');
  s.year = -670; assert.equal(passed(s, 'calendar'), true, 'by 670 BC Numa\'s time is long gone');
  assert.equal(inItsTime(s, EVENTS.find(e => e.id === 'horatii')), true);
});

test('a Founding card still waiting when the Kingdom is proclaimed is dropped, not shown out of its time', () => {
  const s = planCity(0); s.ev.pending = 'spolia'; delete s.ev.seen.spolia;
  assert.equal(advanceAge(s), true);
  assert.equal(s.ev.pending, null);
  const k = planCity(0); k.ev.pending = 'harvest';
  advanceAge(k); assert.equal(k.ev.pending, 'harvest', 'a card of no date may still come');
});

test('Tatius dies at Lavinium only in a city that shared the throne with him, after the Sabine peace', async () => {
  const { chapterReady, inItsTime } = await import('../src/js/sim/events.js');
  const e = EVENTS.find(x => x.id === 'tatius');
  const s = newGame(1); s.pop = 30; s.year = -744; s.ev.seen.sabines = 1;
  assert.equal(chapterReady(s, e), false, 'no Tatius, no death of Tatius');
  s.flags.keep = { tatius: true };
  assert.equal(chapterReady(s, e) && inItsTime(s, e), true);
  s.year = -748; assert.equal(inItsTime(s, e), false, 'not before its year');
  assert.ok(e.choices.every(c => Object.values(c.fx).some(v => v < 0)), 'each answer costs something');
});

test('no "Veni, vidi" for proclaiming the Kingdom from a ready-made Founding', async () => {
  const { checkAchievements } = await import('../src/js/sim/achievements.js');
  const s = planCity(0); assert.equal(advanceAge(s), true);
  assert.ok(!checkAchievements(s).includes('swift'));
});

test('trust the Horatii and the Albans settle the Caelian: three free homes there, saved with their mark', () => {
  const s = planCity(1); s.flags.noEvents = true; s.ev.pending = 'horatii'; delete s.ev.seen.horatii;
  const n0 = s.b.length, stone = s.res.stone;
  chooseEvent(s, 0); step(s, 0.1);
  const al = s.b.filter(b => b.alba);
  assert.equal(al.length, 3); assert.equal(s.b.length, n0 + 3);
  assert.ok(al.every(b => Math.hypot(b.x - 28, b.y - 32) < 9), 'on the Caelian');
  assert.ok(s.res.stone >= stone, 'free');
  assert.equal(deserialize(serialize(s)).b.filter(b => b.alba).length, 3);
});

test('every chapter of Romulus\' reign has an answer a poor village can give (no grain, wood or stone needed)', () => {
  const s = newGame(1); s.res = { food: 0, wood: 0, stone: 0, gold: 0 };
  for (const e of EVENTS.filter(e => e.story && e.age[0] === 0)) {
    const free = e.choices.some(c => { const fx = c.fxFn ? c.fxFn(s) : c.fx; return ['food', 'wood', 'stone', 'gold'].every(r => !(fx[r] < 0)); });
    assert.ok(free, e.id + ' leaves a poor village no choice');
  }
});

test('woodcutters stand by the forest, and only the first two are free', async () => {
  const { T, idx, inBounds } = await import('../src/js/sim/map.js');
  const { mapOf } = await import('../src/js/sim/sim.js');
  const s = newGame(3); s.res.wood = 500; const m = mapOf(s);
  let far = null, nearT = null;
  for (let y = 2; y < 46 && !(far && nearT); y++) for (let x = 2; x < 46; x++) {
    if (m.terr[idx(x, y)] === T.WATER || m.terr[idx(x, y)] === T.FOREST || m.terr[idx(x, y)] === T.MARSH) continue;
    let f = false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inBounds(x + dx, y + dy) && m.terr[idx(x + dx, y + dy)] === T.FOREST) f = true;
    if (!f && !far) far = [x, y]; if (f && !nearT && canPlace(s, 'woodcutter', x, y).ok) nearT = [x, y];
  }
  assert.equal(canPlace(s, 'woodcutter', ...far).why, 'needForest');
  assert.deepEqual(costOf(s, 'woodcutter'), {});
  const spots = []; for (let y = 0; y < 48 && spots.length < 3; y++) for (let x = 0; x < 48 && spots.length < 3; x++) if (canPlace(s, 'woodcutter', x, y).ok && !spots.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)) spots.push([x, y]);
  build(s, 'woodcutter', ...spots[0]); build(s, 'woodcutter', ...spots[1]);
  assert.equal(count(s, 'woodcutter'), 2);
  assert.deepEqual(costOf(s, 'woodcutter'), { wood: 8 });
});

test('the Kingdom ends in 509: the Sibyl and Tarquin\'s fall wait for the proclamation, never come by chance', async () => {
  const { endOfKings, chapterReady } = await import('../src/js/sim/events.js');
  const s = planCity(1);
  assert.deepEqual(endOfKings(s), ['census', 'sibyl', 'tarquin'], 'the ready-made city (582) has Servius\' census still to read');
  s.ev.seen.census = 1; assert.deepEqual(endOfKings(s), ['sibyl', 'tarquin']);
  const q = newGame(2); q.age = 1; q.year = -660; q.ev.seen = { horatii: 1 };
  assert.deepEqual(endOfKings(q), ['stones', 'ostia', 'eagle', 'census', 'sibyl', 'tarquin'], 'a quick city that outran its kings reads their reigns before the end, in order');
  const tq = EVENTS.find(e => e.id === 'tarquin');
  s.year = -509; s.pop = 500; assert.equal(chapterReady(s, tq), false, 'Tarquin\'s fall is the gateway, not a chapter');
  s.flags.noEvents = false; s.ev.seen.sibyl = 1;
  for (let i = 0; i < 4000; i++) { step(s, 0.5); if (s.ev.pending) { assert.notEqual(s.ev.pending, 'tarquin'); chooseEvent(s, 0); } }
  { const r = planCity(2); const owed = endOfKings(r); assert.ok(owed.every(id => EVENTS.find(e => e.id === id).age[0] === 2), 'the Republic owes only its own chapters: ' + owed);
    r.year = -300; r.ev.seen = { torquatus: 1 }; assert.deepEqual(endOfKings(r), ['caudine', 'pyrrhus'], 'a quick Republic reads the wars it outran before the legions march out'); }
  { const x = endOfKings(planCity(3)); assert.equal(x[0], 'mylae'); assert.equal(x[x.length - 1], 'ides', 'the Expansion owes its wars, from Mylae to the Ides of March, before the Empire: ' + x); }
  assert.ok(tq.choices.length === 3 && tq.choices.every(c => Object.values(c.fx).some(v => v < 0)), 'three answers, each with its cost');
});

test('every chapter of the kings has an answer a poor city can give', () => {
  const s = newGame(1); s.age = 1; s.res = { food: 0, wood: 0, stone: 0, gold: 0 };
  for (const e of EVENTS.filter(e => (e.story || e.gate) && e.age[0] === 1)) {
    const free = e.choices.some(c => { const fx = c.fxFn ? c.fxFn(s) : c.fx; return ['food', 'wood', 'stone', 'gold'].every(r => !(fx[r] < 0)); });
    assert.ok(free, e.id + ' leaves a poor city no choice');
  }
});

test('every chapter of the Republic has an answer a poor city can give', () => {
  const s = newGame(1); s.age = 2; s.res = { food: 0, wood: 0, stone: 0, gold: 0 };
  for (const e of EVENTS.filter(e => e.story && e.age[0] === 2)) {
    const free = e.choices.some(c => { const fx = c.fxFn ? c.fxFn(s) : c.fx; return ['food', 'wood', 'stone', 'gold'].every(r => !(fx[r] < 0)); });
    assert.ok(free, e.id + ' leaves a poor city no choice');
  }
});

test('the Republic lives its chapters in order, 508 to 280, each in its year', async () => {
  const { stepEvents } = await import('../src/js/sim/events.js');
  const s = planCity(2, 753); s.ev.seen = { sibyl: 1, tarquin: 1 }; s.ev.pending = null;
  const order = [];
  for (let y = -509; y <= -270; y++) {
    s.year = y; s.ev.lastAt = -1e9;
    stepEvents(s, 0.1);
    const e = s.ev.pending && EVENTS.find(x => x.id === s.ev.pending);
    if (e && e.story) { order.push(e.id); assert.ok(y >= e.y, e.id + ' came before its year: ' + y); chooseEvent(s, 0); }
    else s.ev.pending = null;
  }
  assert.deepEqual(order, ['cocles', 'secession', 'coriolanus', 'cincinnatus', 'camillus', 'gauls', 'torquatus', 'caudine', 'pyrrhus']);
  assert.ok(s.flags.keep.veientanus, 'Veii\'s fields are kept');
});

test('a popular law voted down sets the plebs grumbling, and the grudge fades', async () => {
  const S = await import('../src/js/sim/senate.js');
  const s = planCity(2); const st = S.senateState(s);
  let r = null;
  for (let i = 0; i < 400 && !(r && !r.passed); i++) { st.motion = 'hortensia'; s.flags.happyMod = 0; s.rng = (i * 2654435761) >>> 0; s.t += 1.7; r = S.vote(s); if (r && r.passed) { st.passed = st.passed.filter(x => x !== 'hortensia'); } }
  assert.ok(r && !r.passed, 'some roll fails the Lex Hortensia');
  assert.ok(s.flags.happyMod <= -7 && st.grumble >= 7, 'the plebs grumble: ' + s.flags.happyMod);
  for (let i = 0; i < 600; i++) step(s, 1);
  assert.ok(Math.abs(s.flags.happyMod || 0) < 1, 'and it fades within minutes');
});

test('Gauls: holding the walls keeps Juno Moneta (gold +5% for good); paying does not', async () => {
  const { economy } = await import('../src/js/sim/sim.js');
  const a = planCity(2), b = planCity(2), g0 = economy(a).rate.gold;
  a.ev.pending = 'gauls'; chooseEvent(a, 1); b.ev.pending = 'gauls'; chooseEvent(b, 0);
  assert.ok(a.flags.keep.moneta); assert.ok(!(b.flags.keep && b.flags.keep.moneta));
  assert.ok(economy(a).rate.gold > g0 * 1.02, 'the mint adds gold');
});

test('Mithridates: buying peace loses Asia and Greece; the Rubicon keeps the Julian calendar (+5% harvests)', async () => {
  const { economy } = await import('../src/js/sim/sim.js');
  const a = planCity(3); a.world.owned.push('asia', 'graecia'); a.ev.pending = 'mithridates'; chooseEvent(a, 1);
  assert.ok(!a.world.owned.includes('asia') && !a.world.owned.includes('graecia'), 'Asia and Greece go over to the king');
  const b = planCity(3); b.world.owned.push('asia'); b.ev.pending = 'mithridates'; chooseEvent(b, 0); assert.ok(b.world.owned.includes('asia'), 'Sulla keeps Asia');
  const c = planCity(3), f0 = economy(c).rate.food; c.ev.pending = 'rubicon'; chooseEvent(c, 0);
  assert.ok(c.flags.keep.julian && economy(c).rate.food > f0 * 1.02, 'the Julian calendar feeds the city');
});

test('Empire chapters last: Luna marble (+10% stone), Portus (+5% food), the Rhine held (cheaper legions), "pecunia non olet" (+5% gold), the Ara Pacis (+3 happy)', async () => {
  const W = await import('../src/js/sim/world.js');
  const pick = (id, i) => { const s = planCity(4); s.flags.keep = { tatius: true }; const r0 = economy(s).rate, w0 = W.worldIncome(s); s.ev.pending = id; chooseEvent(s, i); return { s, r0, r1: economy(s).rate, w0, w1: W.worldIncome(s) }; };
  let o = pick('marmor', 0); assert.ok(o.s.flags.keep.luna && o.r1.stone > o.r0.stone * 1.08, 'Luna');
  o = pick('portus', 0); assert.ok(o.s.flags.keep.portus && o.r1.food > o.r0.food * 1.03, 'Portus');
  o = pick('pecunia', 0); assert.ok(o.s.flags.keep.vectigal && o.r1.gold > o.r0.gold * 1.03, 'vectigal');
  const a = planCity(4); a.flags.keep = {}; a.world.legions = 2; const g0 = W.worldIncome(a).gold; a.ev.pending = 'teutoburg'; chooseEvent(a, 1); assert.ok(a.flags.keep.rhenus && W.worldIncome(a).gold > g0, 'the Rhine held');
  o = pick('arapacis', 0); assert.ok(o.s.flags.keep.pax, 'the altar carved');
  const m = planCity(4); m.flags.keep = {}; m.ev.pending = 'marmor'; chooseEvent(m, 1); assert.ok(!(m.flags.keep && m.flags.keep.luna), 'brick keeps nothing');
});

test('the great works rise on the city side of the Tiber, not in the fields across it', async () => {
  const { riverX } = await import('../src/js/sim/map.js');
  const s = planCity(4); s.year = 80; s.res.stone = 5000; s.res.gold = 5000;
  let far = null; for (let y = 6; y < 40 && !far; y++) for (let x = 1; x < riverX(y + 1.5) - 2; x++) { const c = canPlace(s, 'colosseum', x, y); if (c.why === 'farBank') { far = c; break; } }
  assert.ok(far, 'a site across the river is refused as farBank');
  assert.ok(canPlace(s, 'farm', 3, 30).why !== 'farBank', 'fields may still be laid there');
});

test('the Marcomanni strike back: two Italian legions guard Dacia (+50%), or Dacia is given up; the 900th year keeps +2 happiness', async () => {
  const W = await import('../src/js/sim/world.js');
  const mk = () => { const s = planCity(5); s.flags.keep = {}; if (!s.world.owned.includes('dacia')) s.world.owned.push('dacia'); s.ev.pending = 'marcomanni'; return s; };
  const a = mk(), base = W.worldIncome(a).gold, L0 = a.world.legions; chooseEvent(a, 0);
  assert.ok(a.flags.keep.italica && a.world.legions === L0 + 2, 'two legions raised and kept');
  assert.ok(W.worldIncome(a).gold > base, 'Dacia pays more under their guard');
  const c = mk(); chooseEvent(c, 2); assert.ok(!c.world.owned.includes('dacia'), 'Dacia given up');
  const h = planCity(5); h.flags.keep = {}; h.ev.pending = 'roma900'; chooseEvent(h, 0); assert.ok(h.flags.keep.saeculum); assert.ok(h.flags.games && h.flags.games.until > h.t, 'the games are held at once in the arena');
});

test('the Antonine Wall (142) farms the Lowlands: Britannia pays a quarter more', async () => {
  const W = await import('../src/js/sim/world.js');
  const s = planCity(5); s.flags.keep = {}; if (!s.world.owned.includes('britannia')) s.world.owned.push('britannia');
  const before = W.worldIncome(s).food + W.worldIncome(s).gold + W.worldIncome(s).wood + W.worldIncome(s).stone;
  s.ev.pending = 'antonina'; chooseEvent(s, 0); assert.ok(s.flags.keep.antonina);
  const after = W.worldIncome(s).food + W.worldIncome(s).gold + W.worldIncome(s).wood + W.worldIncome(s).stone;
  assert.ok(after > before, 'tribute grows');
});

test('Legacy chapters last: Severus\' oil (+5% food), the millennium coins (+5% gold), Leo spares the city (fires halved)', async () => {
  const { fireRisk } = await import('../src/js/sim/empire.js');
  const base = () => { const s = planCity(6); s.flags.keep = {}; s.flags.noEvents = false; return s; };
  const a = base(), fa = economy(a).rate.food; a.ev.pending = 'pertinax'; chooseEvent(a, 0); assert.ok(a.flags.keep.oleum && economy(a).rate.food > fa);
  const b = base(), gb = economy(b).rate.gold; b.ev.pending = 'millennium'; chooseEvent(b, 0); assert.ok(b.flags.keep.philippus && economy(b).rate.gold > gb);
  const c = base(), r0 = fireRisk(c); c.ev.pending = 'vandals'; chooseEvent(c, 0); assert.ok(c.flags.keep.leo && fireRisk(c) < r0);
});

test('Legacy keeps that bite: citizenship for all (+10% gold), the guilds on the walls (Aurelian Walls a third cheaper), the sign at the bridge (+5% odds)', async () => {
  const { odds } = await import('../src/js/sim/world.js');
  const base = () => { const s = planCity(6); s.flags.keep = {}; s.flags.noEvents = false; return s; };
  const a = base(), ga = economy(a).rate.gold; a.ev.pending = 'antoniniana'; chooseEvent(a, 0); assert.ok(a.flags.keep.civitas && economy(a).rate.gold > ga * 1.05);
  const b = base(), cb = costOf(b, 'aurelian').stone; b.ev.pending = 'aurelian'; chooseEvent(b, 0); assert.ok(b.flags.keep.muri && costOf(b, 'aurelian').stone < cb * 0.7);
  const c = base(), oc = odds(c, 'sicilia', 1); c.ev.pending = 'milvian'; chooseEvent(c, 0); assert.ok(c.flags.keep.chiRho && odds(c, 'sicilia', 1) > oc);
});

test('Legacy laurels for winning back: Gothicus (Greece after Abritus) and Africa Recepta (Africa after 439)', async () => {
  const { checkAchievements } = await import('../src/js/sim/achievements.js');
  const s = planCity(6); s.flags.noEvents = false;
  for (const id of ['graecia', 'africa']) if (!s.world.owned.includes(id)) s.world.owned.push(id);
  s.ev.pending = 'abritus'; chooseEvent(s, 1); assert.ok(!s.world.owned.includes('graecia') && s.flags.raid0.abritus);
  s.ev.pending = 'carthago'; chooseEvent(s, 0); assert.ok(!s.world.owned.includes('africa'));
  const before = checkAchievements(s); assert.ok(!before.includes('gothicus') && !before.includes('africaRecepta'), 'not while the lands are lost');
  s.world.owned.push('graecia', 'africa'); const got = checkAchievements(s);
  assert.ok(got.includes('gothicus'), 'Gothicus'); assert.ok(got.includes('africaRecepta'), 'Africa Recepta');
});

test('the Crisis of the Third Century: gold −30% from 235 to 284 in the Legacy, not before or after', () => {
  const s = planCity(6); s.flags.noEvents = true;
  const at = y => { s.yearF = (y - AGES[6].start) / (AGES[6].end - AGES[6].start); s.year = y; return economy(s).rate.gold; };
  const g0 = at(230), g1 = at(250), g2 = at(290);
  assert.ok(g1 < g0 * 0.8 && g1 < g2 * 0.8, `gold ${g0} → ${g1} → ${g2}`);
});

test('frontier raids: hold with a legion (win or lose the legion and the land), pay the raiders, or let the province go', async () => {
  const { raidTarget } = await import('../src/js/sim/events.js');
  const base = () => { const s = planCity(5); s.flags.noEvents = false; if (!s.world.owned.includes('britannia')) s.world.owned.push('britannia'); s.world.owned = s.world.owned.filter(id => ['britannia'].includes(id) || !['gallia', 'dacia', 'syria', 'africa', 'aegyptus', 'asia'].includes(id)); s.world.legions = 2; return s; };
  const a = base(); assert.equal(raidTarget(a), 'britannia');
  a.ev.pending = 'raid'; a.ev.raidOn = 'britannia'; chooseEvent(a, 2); assert.ok(!a.world.owned.includes('britannia'), 'let go');
  const b = base(), g = b.res.gold; b.ev.pending = 'raid'; b.ev.raidOn = 'britannia'; chooseEvent(b, 1); assert.ok(b.world.owned.includes('britannia') && b.res.gold === g - 200, 'paid');
  let held = 0, lost = 0;
  for (let k = 0; k < 30; k++) { const c = base(); c.rng = 12345 + k * 7919; c.ev.pending = 'raid'; c.ev.raidOn = 'britannia'; chooseEvent(c, 0); if (c.world.owned.includes('britannia')) { held++; assert.equal(c.world.legions, 2); } else { lost++; assert.equal(c.world.legions, 1); } }
  assert.ok(held > 0 && lost > 0 && held > lost, `held ${held}, lost ${lost}`);
  const d = base(); d.world.owned = d.world.owned.filter(id => id !== 'britannia'); assert.equal(raidTarget(d), null, 'no frontier province, no raid');
});

test('a card that costs happiness is felt even in a city brimming with temples', () => {
  const s = planCity(6); s.flags.happyMod = 0;
  assert.equal(Math.round(economy(s).happy), 100);
  s.flags.happyMod = -12;
  assert.ok(economy(s).happy <= 88.5, 'Alaric at the gates (−12) must show');
  s.flags.happyMod = 10;
  assert.equal(Math.round(economy(s).happy), 100);
});
