// ROMA — boot, title, input, HUD and the game loop.
import { inCrisis, count, watered, yearLocked, newGame, step, seasonOf, bonusParts, TRADES, trade, canTrade, tradeFactor, build, demolish, canPlace, buildingAt, economy, reqProgress, advanceAge, mapOf, houseCap, bonusOf, costOf, canAfford, isFloodplain, flooding, canAuspice, takeAuspices, auspiceCost, omenFactor } from './sim/sim.js';
import { AGES, BUILDINGS, AGE_REQS, RES, rulerAt, KINGS, FASTI } from './sim/data.js';
import { eventById, chooseEvent, choiceFx, EVENTS, endOfKings, raidOdds, raidTarget } from './sim/events.js';
import { decreeById, senateState, supportOf, persuade, persuadeCost, vote, withdraw } from './sim/senate.js';
import { saveTo, loadFrom, serialize, deserialize, SAVE_KEY } from './sim/save.js';
import { planCity, topUp } from './sim/planner.js';
import { makeReplay } from './sim/replay.js';
import { hillAt, riverX, N as MAP_N } from './sim/map.js';
import { Renderer } from './render/renderer.js';
import { buildIcon } from './render/sprites.js';
import { clamp } from './sim/util.js';
import { Audio } from './audio/audio.js';
import { t, L, getLang, setLang, fmtYear, PN } from './ui/i18n.js';
import { playPrologue } from './ui/prologue.js';
import { WorldMap } from './ui/worldmap.js';
import { coinSVG } from './ui/coin.js';
import { vaseSVG, vaseAge } from './ui/vase.js';
import { regionById } from './sim/world.js';
import { CONSULS, CONSUL_TRAITS, elect, consulOf } from './sim/comitia.js';
import { ACHIEVEMENTS, achById } from './sim/achievements.js';
import { EMPERORS, emperorAt, traitOf, TRAITS, canHoldGames, holdGames, gamesOn, GAMES_COST } from './sim/empire.js';
const WONDERS = ['circus', 'column', 'pantheon', 'mausoleum']; // the Golden Age's wonders (any three open the Legacy), in the order of their years
const YEARLOCK = Object.keys(BUILDINGS).filter(k => BUILDINGS[k].yearFrom); // works that wait for their year in their own age (the Colosseum, the Golden Age's wonders)

const $ = s => document.querySelector(s);
// Storage that survives private mode and sandboxed frames.
const STORE = (() => {
  try { const s = window.localStorage; s.setItem('roma.t', '1'); s.removeItem('roma.t'); return s; }
  catch { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
})();
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ICON = {
  food: '<svg viewBox="0 0 24 24"><path d="M12 22V8" stroke="#8a6a2a" stroke-width="1.6"/><g fill="#e2b84e" stroke="#9a7426" stroke-width=".6"><ellipse cx="9" cy="7" rx="2" ry="3.4" transform="rotate(-25 9 7)"/><ellipse cx="15" cy="7" rx="2" ry="3.4" transform="rotate(25 15 7)"/><ellipse cx="9" cy="12" rx="2" ry="3.4" transform="rotate(-25 9 12)"/><ellipse cx="15" cy="12" rx="2" ry="3.4" transform="rotate(25 15 12)"/><ellipse cx="12" cy="4" rx="1.8" ry="3"/></g></svg>',
  wood: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="17" height="7" rx="3.5" fill="#8a5a33" stroke="#5a3a1e"/><ellipse cx="19" cy="12.5" rx="2.6" ry="3.5" fill="#d8b27e" stroke="#5a3a1e"/><ellipse cx="19" cy="12.5" rx="1.2" ry="1.7" fill="none" stroke="#a07a4a"/></svg>',
  stone: '<svg viewBox="0 0 24 24"><path d="M4 16l3-8 9-2 4 6-3 7H7z" fill="#c4a674" stroke="#7a6440"/><path d="M7 8l9-2 4 6-8 1z" fill="#e0c898"/></svg>',
  gold: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="#e2b84e" stroke="#9a7426" stroke-width="1.2"/><circle cx="12" cy="12" r="5.8" fill="none" stroke="#b8902e"/><text x="12" y="15.5" font-size="9" text-anchor="middle" fill="#7a5a1a" font-family="Georgia">D</text></svg>',
  pop: '<svg viewBox="0 0 24 24"><circle cx="12" cy="6.5" r="3.4" fill="#e0b08a"/><path d="M5 21c0-6 3-9 7-9s7 3 7 9z" fill="#efe6d4" stroke="#a8322a" stroke-width="1.2"/></svg>',
  happy: '<svg viewBox="0 0 24 24"><g fill="#7a9a4a"><ellipse cx="6" cy="10" rx="1.6" ry="3" transform="rotate(-30 6 10)"/><ellipse cx="5" cy="15" rx="1.6" ry="3" transform="rotate(-60 5 15)"/><ellipse cx="18" cy="10" rx="1.6" ry="3" transform="rotate(30 18 10)"/><ellipse cx="19" cy="15" rx="1.6" ry="3" transform="rotate(60 19 15)"/><ellipse cx="8" cy="6" rx="1.4" ry="2.6"/><ellipse cx="16" cy="6" rx="1.4" ry="2.6"/></g><path d="M7 18q5 4 10 0" stroke="#7a9a4a" stroke-width="1.6" fill="none"/></svg>',
};
const LAUREL = (() => { // a laurel wreath: two branches rising from a red ribbon round an ellipse, leaves paired along each stem
  const cx = 120, cy = 36, R = 104, r = 34;
  const branch = side => {
    let leaves = '', d = '';
    for (let i = 0; i <= 12; i++) {
      const th = (90 + side * (12 + i * 12.5)) * Math.PI / 180, x = cx + R * Math.cos(th), y = cy + r * Math.sin(th);
      d += (i ? 'L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1);
      if (i === 0) continue;
      const tang = Math.atan2(r * Math.cos(th), -R * Math.sin(th)) * 180 / Math.PI, sz = 1 - i * 0.035;
      for (const o of [-1, 1]) {
        const lx = x + Math.cos(th) * 6 * o, ly = y + Math.sin(th) * 6 * o;
        leaves += `<ellipse cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" rx="${(8 * sz).toFixed(1)}" ry="${(3.1 * sz).toFixed(1)}" transform="rotate(${(tang + o * 32 * side).toFixed(0)} ${lx.toFixed(1)} ${ly.toFixed(1)})"/>`;
      }
    }
    return `<path d="${d}" fill="none" stroke="#8a6a24" stroke-width="1.6"/><g fill="url(#lg)" stroke="#7a5a1a" stroke-width="0.6">${leaves}</g>`;
  };
  return `<svg class="laurel" viewBox="0 0 240 80"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d27a"/><stop offset="1" stop-color="#b8892e"/></linearGradient></defs>${branch(1)}${branch(-1)}<path d="M112,70 l-7,8 M128,70 l7,8" stroke="#a8322a" stroke-width="3" stroke-linecap="round"/><circle cx="120" cy="70" r="5" fill="#a8322a"/></svg>`;
})();

class Game {
  constructor() {
    this.canvas = $('#game');
    this.r = new Renderer(this.canvas);
    this.audio = new Audio();
    this.s = null; this.speed = 1; this.tool = null; this.cat = 'house'; this.mode = 'title';
    this.acc = 0; this.lastSave = 0; this.modalOpen = false; this.drag = null; this.toastSeen = 0;
    this.params = new URLSearchParams(location.search);
    this.errors = [];
    window.addEventListener('resize', () => this.r.resize());
    this.bindInput();
    this.buildStaticUI();
    window.roma = this; // test hook
    if (this.params.has('demo')) this.startTour();
    else this.showTitle();
    this.last = performance.now();
    requestAnimationFrame(n => { const sp = $('#splash'); if (sp) { sp.classList.add('gone'); setTimeout(() => sp.remove(), 600); } this.loop(n); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    window.addEventListener('pagehide', () => this.save());
  }

  // ---------------------------------------------------------------- title
  showTitle(sub) {
    this.mode = 'title'; $('#procl').hidden = true; this.proclEmp = null; this.r.replay = false; this.tool = null; this.r.suggest = null; this.r.suggestLine = null; this.r.ghost = null;
    $('#ui').hidden = true; $('#tour').hidden = true; $('#info').hidden = true;
    if (!this.titleCity) this.titleCity = planCity(5, 753, { show: true }); // the title stands over the Golden Age crowned: Circus, Column and Pantheon
    this.s = this.titleCity; this.r.setState(this.s); this.r.autoDay = true;
    this.r.fitAll(); this.r.cam.z *= 1.6; this.r.centerOn(24, 24);
    const el = $('#title'); el.hidden = false;
    const saved = loadFrom(STORE);
    if (sub === 'ages') {
      el.innerHTML = `${LAUREL}<h1>ROMA</h1><div class="tag">${t('demos')}</div><div class="ages">${AGES.map((a, i) => `<button data-age="${i}"><b>${ROMAN[i]}</b>${L(a.name)}<small>${fmtYear(a.start)}</small></button>`).join('')}<button data-back>${t('back')}</button></div>`;
      // pointing at an age shows that city behind the menu
      const cities = this.titleCities = this.titleCities || {}; let hov = 0;
      el.querySelectorAll('[data-age]').forEach(b => {
        b.onclick = () => this.askReplace(() => this.playDemo(+b.dataset.age));
        b.onpointerenter = () => { clearTimeout(hov); hov = setTimeout(() => {
          if (this.mode !== 'title') return;
          const a = +b.dataset.age, c = cities[a] = cities[a] || planCity(a);
          if (this.s !== c) { this.s = c; this.r.setState(c); }
        }, 150); };
      });
      el.querySelector('[data-back]').onclick = () => this.showTitle();
    } else {
      el.innerHTML = `${LAUREL}<h1>ROMA</h1><div class="sub">${t('subtitle')}</div><div class="tag">${t('tag')}</div>
        <div class="menu">
          ${saved ? `<button class="primary" data-a="cont">${t('cont')} <small>· ${ROMAN[saved.age]} ${L(AGES[saved.age].name)}, ${fmtYear(saved.year)}</small></button>` : ''}
          <button class="${saved ? '' : 'primary'}" data-a="new">${t('newGame')}</button>
          <button data-a="tour">${t('tour')}</button>
          <button data-a="ages">${t('demos')}</button>
        </div>
        <div class="foot"><button data-a="lang">${t('lang')}</button><button data-a="snd">${t('sound')}: ${t(this.audio.on ? 'on' : 'off')}</button><span>MIT · ${t('madeIn')}</span></div>`;
      el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        this.audio.start(); this.audio.play('click');
        const a = b.dataset.a;
        if (a === 'cont') this.startGame(loadFrom(STORE));
        if (a === 'new') this.askReplace(() => this.startGame(null));
        if (a === 'tour') this.startTour();
        if (a === 'ages') this.showTitle('ages');
        if (a === 'lang') { setLang(getLang() === 'es' ? 'en' : 'es'); this.buildStaticUI(); this.showTitle(); }
        if (a === 'snd') { this.audio.setOn(!this.audio.on); this.showTitle(); }
      });
    }
  }

  // "replace your saved city?" asked in the game's own style (a browser confirm() is ugly, and headless players never see it)
  askReplace(go) {
    if (!loadFrom(STORE)) return go();
    document.getElementById('ask')?.remove();
    const d = document.createElement('div'); d.id = 'ask';
    d.innerHTML = `<div class="box" role="dialog" aria-modal="true"><p>${t('newCityConfirm')}</p><div class="row"><button class="primary" data-y>${t('replaceYes')}</button><button data-n>${t('replaceNo')}</button></div></div>`;
    document.body.appendChild(d);
    const close = () => { d.remove(); removeEventListener('keydown', key, true); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true);
    d.querySelector('[data-y]').onclick = () => { close(); go(); };
    d.querySelector('[data-n]').onclick = close;
    d.onclick = e => { if (e.target === d) close(); };
    d.querySelector('[data-y]').focus();
  }

  // the building that cheers the people most for this age, that can still be built (unrest hint)
  cheer(s) {
    let best = null, v = 0;
    for (const [k, B] of Object.entries(BUILDINGS)) if (B.amen && B.age <= s.age && !(B.unique && s.b.some(b => b.k === k)) && !yearLocked(s, k) && B.cat !== 'wonder' && B.amen > v) { v = B.amen; best = k; }
    return best;
  }

  playDemo(age) { // the test hook calls this directly; the title's buttons ask first
    this.startGame(planCity(age));
    if (this.s.flags.readyAt !== undefined && age > 0) this.toast(t('readyAt', { y: fmtYear(this.s.year), a: L(AGES[this.s.age].name) }), false, 9000); // why the clock is not at the age's first year
    if (age >= 4) this.firstEmp = true; // a ready-made imperial city hails its emperor once the first card (if any) is read
  }

  startGame(s) {
    this.audio.start();
    const fresh = !s;
    this.s = s || newGame(753);
    this.hailed = false; this.palYL = undefined; this.lastKing = this.lastEmp = this.lastSeason = undefined; // a new city: no stale 'new king' or 'new season' toasts
    this.firstEmp = false; clearTimeout(this.proclW); const pr = $('#procl'); if (pr) pr.hidden = true; // nor a band or herald left over from the last city
    const ts = $('#toasts'); if (ts) ts.innerHTML = '';
    // a moment of peace on arrival: no vote or event in the first seconds of a loaded city
    if (this.s.senate && !this.s.senate.motion) this.s.senate.next = Math.max(this.s.senate.next, this.s.t + 20);
    if (!this.s.ev.pending) this.s.ev.next = Math.max(this.s.ev.next, 40);
    this.r.setState(this.s);
    this.mode = 'play'; this.r.replay = false; this.r.suggestLine = null;
    $('#title').hidden = true; $('#tour').hidden = true; $('#ui').hidden = false;
    this.r.centerOn(21, 27, 1.15);
    if (this.s.age > 0) { this.r.fitAll(); this.r.cam.z *= innerWidth < 760 ? 2.4 : 1.5; this.r.centerOn(23, 25); }
    this.audio.setAge(this.s.age);
    this.cat = 'house'; this.tool = null;
    this.speed = 1;
    this.renderPalette(); this.updateHUD(true);
    $('#goals').classList.toggle('mini', innerWidth < 760); // phones: the next goal only, tap the title for all
    if (fresh) this.s.flags.furrow = { from: this.s.t + 2 }; // a new Rome begins as Rome began: the sacred furrow round the Palatine
    this.save();
    if (fresh) {
      if (this.params.has('noprologue')) this.showWelcome();
      else { this.modalOpen = true; playPrologue(() => { this.modalOpen = false; this.showWelcome(); }, this.audio); }
    }
  }

  showWelcome() {
    this.modal(`${vaseAge(0)}<h2>${t('welcomeTitle')}</h2><div class="date">${fmtYear(-753)} · ${L(AGES[0].name)}</div><p>${t('welcomeText')}</p><ol>${t('welcomeSteps').map(x => `<li>${x}</li>`).join('')}</ol><div style="text-align:center"><button class="go">${t('begin')}</button></div>`,
      card => { card.querySelector('.go').onclick = () => { this.closeModal(); this.selectTool('hut'); const F = this.s.flags.furrow; if (F && F.wall === undefined && this.s.t < F.from + 6) F.from = this.s.t + 1.5; }; }); // the furrow is cut before the player's eyes, not behind the welcome
  }

  // ---------------------------------------------------------------- tour
  startTour() {
    this.mode = 'tour'; this.r.replay = false;
    $('#title').hidden = true; $('#ui').hidden = true;
    this.tourCities = this.tourCities || [];
    this.tourIdx = -1;
    this.nextTour();
  }
  nextTour() {
    this.tourIdx = (this.tourIdx + 1) % 7;
    const i = this.tourIdx;
    if (!this.tourCities[i]) this.tourCities[i] = planCity(i, 753, { show: true }); // the Tour shows each age crowned: Jupiter's temple, the Aqua Appia
    this.s = this.tourCities[i];
    this.r.setState(this.s);
    this.audio.setAge(i);
    this.tourT = 0;
    const A = AGES[i];
    const el = $('#tour'); el.hidden = false;
    el.innerHTML = `<div class="num">${t('ofAge')} ${ROMAN[i]}</div><h2>${L(A.name)}</h2><div class="yr">${fmtYear(A.start)} – ${fmtYear(A.end)} · ${L(A.motto)}</div><p>${L(A.hist)}</p>
      <div class="btns"><button data-a="next" title="→">${t('next')} ›</button><button data-a="play">${t('playThis')}</button><button data-a="exit">${t('exitTour')}</button></div>
      <div class="dots">${AGES.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="tbar"><i></i></div>`;
    el.querySelector('[data-a=next]').onclick = () => { this.audio.start(); this.nextTour(); };
    clearTimeout(this.tourPre); this.tourPre = setTimeout(() => { const j = (i + 1) % 7; if (this.mode === 'tour' && !this.tourCities[j]) this.tourCities[j] = planCity(j, 753, { show: true }); }, 900); // the next age is laid out while this one is watched, so 'Next' answers at once
    el.querySelector('[data-a=play]').onclick = () => this.askReplace(() => this.startGame(planCity(i))); // the playable city, its last work left to do
    el.querySelector('[data-a=exit]').onclick = () => { history.replaceState(null, '', location.pathname); this.showTitle(); };
    // camera path: sweep from the Palatine across the city
    const paths = [[[21, 27, 1.5], [18, 31, 1.2]], [[32, 23, 2.0], [24.5, 24, 1.8]], [[20, 24, 2.0], [26, 24, 1.2]], [[17, 16, 1.3], [26, 26, 0.95]], [[25, 27, 1.6], [22, 28, 1.0]], [[14, 18, 1.4], [18, 30, 1.0]], [[27, 34, 1.6], [24, 25, 0.7]]]; /* the Legacy: from the Baths of Caracalla out over the late city */
    this.tourPath = paths[i];
    if (i === 1 && this.s.b.some(b => b.k === 'temple')) { const T = this.s.b.find(b => b.k === 'temple'); this.s.flags.dedic = { wall: performance.now() / 1000 + 0.3, dur: 8 }; this.tourPath = [[T.x + 5, T.y + 7, 1.7], [T.x + 1.5, T.y + 4, 2.1]]; } // the Kingdom's stop: Jupiter's temple is dedicated
    if (i === 0) { this.s.flags.furrow = { wall: performance.now() / 1000 + 0.5, dur: 8 }; this.tourPath = [[21, 27.5, 1.7], [20.5, 28.5, 1.45]]; } // the Founding's stop: Romulus cuts the furrow, and the vultures come
    if (i === 1) { this.s.flags.triumph = { from: this.s.t, head: 11 }; this.audio.play('triumph'); } // the Kingdom's stop: a triumph marches in from the Esquiline gate
    if (i === 2) { this.s.flags.exile = this.s.t; this.audio.play('exile'); } // the Republic's stop: the Tarquins ride out
    if (i === 3) { this.s.flags.triumph = { from: this.s.t, by: 'sicilia' }; this.audio.play('triumph'); }
    if (i === 4) { const c = this.s.b.find(b => b.k === 'colosseum'); this.s.flags.games = { from: this.s.t, until: this.s.t + 60 }; this.audio.play('games'); if (c) this.tourPath = [[25, 27, 1.4], [c.x + 1.5, c.y + 1.2, 2.6]]; } // the Empire's stop: the games, closing in on the sand // the Expansion's stop: a triumph over Carthage, with its elephants
    this.r.tod = [0.05, 0.15, 0.25, 0.32, 0.42, 0.2, 0.47][i];
  }
  stepTour(dt) {
    this.tourT += dt;
    const [a, b] = this.tourPath; const f = Math.min(1, this.tourT / 12);
    const bar = $('#tour .tbar i'); if (bar) bar.style.width = Math.min(100, this.tourT / 13 * 100).toFixed(1) + '%'; // the Tour moves on by itself, and shows it
    const e = f * f * (3 - 2 * f);
    this.r.centerOn(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
    if (this.tourT > 13) this.nextTour();
  }

  // ---------------------------------------------------------------- timelapse (Legacy)
  startTimelapse() {
    if (this.mode === 'play') this.save();
    this.tlHome = this.s;
    this.closeModal();
    this.mode = 'timelapse'; this.r.replay = true;
    this.tl = makeReplay(this.s.log);
    this.tlT = 0; this.tlAge = 0;
    this.tlDur = Math.max(20, Math.min(45, this.tl.total * 0.1));
    this.r.setState(this.tl.s);
    this.r.selected = null; this.r.ghost = null;
    this.tlDay = this.r.dayLen; this.r.dayLen = 9; this.r.autoDay = true;
    this.audio.setAge(0);
    $('#ui').hidden = true;
    const el = $('#tour'); el.hidden = false; el.classList.add('tl');
    this.tlAnn = (this.tlHome.annals || []).filter(a => a.key !== 'pop' || a.args.n % 500 === 0);
    this.tlAi = 0; this.tlCapT = -9; this.tlDone = false;
    el.innerHTML = `<div class="num">${t('timelapse')}</div><h2 id="tl-year"></h2><div class="yr" id="tl-age"></div><div class="cap" id="tl-cap"></div><div class="tlbar"><i id="tl-bar"></i></div><p id="tl-count"></p>
      <div class="btns"><button data-a="again">${t('again')}</button><button data-a="exit">${t('backToCity')}</button></div>`;
    el.querySelector('[data-a=again]').onclick = () => this.startTimelapse();
    el.querySelector('[data-a=exit]').onclick = () => this.endTimelapse();
  }
  stepTimelapse(dt) {
    const tl = this.tl;
    this.tlT += dt;
    const f = Math.min(1, this.tlT / this.tlDur);
    const target = Math.ceil(tl.total * Math.pow(f, 1.25));
    if (target > tl.i) tl.advance(Math.min(target - tl.i, 6));
    if (tl.s.age !== this.tlAge) { this.tlAge = tl.s.age; this.audio.setAge(tl.s.age); this.audio.play('age'); }
    // camera: from the Palatine out to the whole city
    const e = f * f * (3 - 2 * f);
    const zEnd = Math.min(this.r.cv.width / this.r.dpr / 1500, this.r.cv.height / this.r.dpr / 900);
    this.r.centerOn(21 + 2 * e, 28 - 3 * e, 2.2 + (Math.max(0.5, zEnd) - 2.2) * e);
    $('#tl-year').textContent = fmtYear(tl.year());
    $('#tl-age').textContent = `${ROMAN[tl.s.age]} · ${L(AGES[tl.s.age].name)}`;
    $('#tl-bar').style.width = (100 * tl.i / Math.max(1, tl.total)).toFixed(1) + '%';
    $('#tl-count').textContent = t('tlCount', { n: tl.s.b.length });
    // captions from the city's own annals, as the replay passes their year
    const yr = tl.year(), cap = $('#tl-cap');
    let next = null;
    while (!this.tlDone && this.tlAi < this.tlAnn.length && this.tlAnn[this.tlAi].y <= yr) next = this.tlAnn[this.tlAi++];
    if (next && this.tlT - this.tlCapT > 1.6) { const txt = this.annalText(next); if (txt) { cap.textContent = txt; cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on'); this.tlCapT = this.tlT; } }
    else if (next) this.tlAi--; // keep it for the next free moment
    if (f >= 1 && tl.done() && !this.tlDone && this.tlT - this.tlCapT > 2) { // the end: a fanfare and the city's epitaph
      this.tlDone = true; this.audio.play('laurel');
      cap.textContent = t('tlEnd', { n: tl.s.b.length, p: Math.round(this.tlHome.pop) }); cap.classList.remove('on'); void cap.offsetWidth; cap.classList.add('on', 'end');
    }
    if (this.tlDone && this.tlHome && this.tlHome.year > tl.year()) $('#tl-year').textContent = fmtYear(this.tlHome.year); // the last frame is dated with the city's own year (AD 476 when the story is told), not its last building's
  }
  endTimelapse() {
    const el = $('#tour'); el.hidden = true; el.classList.remove('tl');
    this.r.dayLen = this.tlDay || this.r.dayLen;
    this.s = this.tlHome; this.tl = null;
    this.r.setState(this.s);
    this.mode = 'play'; this.r.replay = false;
    $('#ui').hidden = false;
    this.audio.setAge(this.s.age);
    this.updateHUD(true);
    if (this.tlDone && this.s.age >= 6) { // the story told to its end: a last triumph marches through the city
      this.s.flags.triumph = { from: this.s.t, by: 'legacy', head: 3 };
      requestAnimationFrame(() => requestAnimationFrame(() => { const T = this.r.triumph; if (T && T.path) { const P = T.path[Math.min(T.path.length - 1, 2)]; this.r.centerOn(P[0], P[1], 2.4); } }));
    }
  }

  // A keepsake: the city as it stands, framed in a parchment border with its deeds, saved as a PNG
  endCard() {
    const s = this.s, W = 1600, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), src = this.canvas;
    const k = Math.max(W / src.width, H / src.height);
    g.drawImage(src, (W - src.width * k) / 2, (H - src.height * k) / 2, src.width * k, src.height * k);
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,15,5,0.65)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e8c878'; g.lineWidth = 6; g.strokeRect(18, 18, W - 36, H - 36); g.lineWidth = 1.5; g.strokeRect(30, 30, W - 60, H - 60);
    // cartouche
    const cw = 760, ch = 170, cx = W / 2, cy = H - 150;
    g.fillStyle = 'rgba(243,230,196,0.94)'; g.strokeStyle = '#7a5a2a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - cw / 2, cy - ch / 2); g.lineTo(cx + cw / 2, cy - ch / 2); g.quadraticCurveTo(cx + cw / 2 + 30, cy, cx + cw / 2, cy + ch / 2); g.lineTo(cx - cw / 2, cy + ch / 2); g.quadraticCurveTo(cx - cw / 2 - 30, cy, cx - cw / 2, cy - ch / 2); g.closePath(); g.fill(); g.stroke();
    g.textAlign = 'center'; g.fillStyle = '#6a1a12'; g.font = '600 54px Georgia, serif'; g.fillText('ROMA', cx, cy - 22);
    g.fillStyle = '#4a3418'; g.font = 'italic 24px Georgia, serif';
    g.fillText(`${ROMAN[s.age]} · ${L(AGES[s.age].name)} · ${fmtYear(Math.round(s.year))}`, cx, cy + 16);
    const laur = Object.keys(s.ach || {}).length;
    g.font = '20px Georgia, serif';
    g.fillText(t('cardStats', { b: s.b.length, p: Math.round(s.pop), l: laur, n: ACHIEVEMENTS.length, m: Math.round(s.t / 60) }), cx, cy + 50);
    g.font = 'italic 16px Georgia, serif'; g.fillStyle = 'rgba(243,230,196,0.85)'; g.fillText(`Ab Urbe Condita · ${fmtYear(-753)}`, cx, 66);
    const a = document.createElement('a'); a.download = 'roma.png'; a.href = c.toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove();
    this.audio.play('laurel'); this.toast(t('cardSaved'));
  }

  openWorld() {
    { const pr = $('#procl'); if (pr && !pr.hidden) { pr.hidden = true; clearTimeout(this.proclT); } } // the emperor's band is put away: it would cover the map's title
    if (!this.world) this.world = new WorldMap(this);
    this.audio.play('click');
    this.world.open(); document.querySelectorAll('#toasts .tomap').forEach(el => el.remove()); // the map is open: its own invitations are done
  }

  // ---------------------------------------------------------------- static UI
  buildStaticUI() {
    document.documentElement.lang = getLang();
    $('#res').innerHTML = ['food', 'wood', 'stone', 'gold', 'pop', 'happy'].map(k => `<div class="chip" id="r-${k}" data-tip="res:${k}">${ICON[k]}<span class="v">0</span><span class="rate"></span></div>`).join('');
    $('#controls').innerHTML = `<button class="ib" data-sp="0" title="${t('paused')}">❚❚</button><button class="ib" data-sp="1">▶</button><button class="ib" data-sp="2">▶▶</button><button class="ib" data-sp="4">▶▶▶</button>
      <button class="ib" id="b-music" title="${t('music')}">♪</button><button class="ib" id="b-snd" title="${t('sound')}"></button><button class="ib" id="b-lang">${getLang() === 'es' ? 'EN' : 'ES'}</button><button class="ib" id="b-world" title="${t('world')}" hidden><svg viewBox="0 0 24 24" width="18" height="18"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 12h17M12 3.5q-4.5 8.5 0 17M12 3.5q4.5 8.5 0 17" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button><button class="ib" id="b-laurels" title="${t('laurels')}">${WREATH}</button><button class="ib" id="b-annals" title="${t('annals')}"><svg viewBox="0 0 24 24" width="18" height="18"><rect x="5" y="3" width="14" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.4"/></svg></button><button class="ib" id="b-help" title="?">?</button><button class="ib" id="b-menu" title="${t('saveQuit')}">⌂</button>`;
    $('#controls').querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { this.speed = +b.dataset.sp; this.updateHUD(true); this.audio.play('click'); });
    $('#b-music').onclick = () => { this.audio.setMusic(!this.audio.musicOn); this.updateHUD(true); };
    $('#b-snd').onclick = () => { this.audio.setOn(!this.audio.on); this.updateHUD(true); };
    $('#b-lang').onclick = () => { setLang(getLang() === 'es' ? 'en' : 'es'); $('#toasts').textContent = ''; this.buildStaticUI(); this.renderPalette(); this.updateHUD(true); }; // no old-language toasts left behind
    $('#b-menu').onclick = () => { this.save(); this.toast(t('saved')); this.showTitle(); };
    $('#b-help').onclick = () => this.showHelp();
    $('#b-annals').onclick = () => this.showAnnals();
    $('#b-world').onclick = () => this.openWorld();
    $('#b-laurels').onclick = () => this.showLaurels();
    $('#help').textContent = t('help');
    this.iconCache = this.iconCache || {};
  }

  renderPalette() {
    if (!this.s) return;
    const cats = ['house', 'prod', 'civic', 'infra', 'mil', 'wonder'];
    const avail = cats.filter(c => Object.values(BUILDINGS).some(B => B.cat === c && B.age <= this.s.age + 1));
    if (!avail.includes(this.cat)) this.cat = 'house';
    $('#cats').innerHTML = avail.map(c => `<button data-c="${c}" class="${c === this.cat ? 'on' : ''}">${t('cats.' + c)}</button>`).join('') + `<button data-c="demolish" class="${this.tool === 'demolish' ? 'on' : ''}">${PICK} ${t('demolish')}</button>`;
    $('#cats').querySelectorAll('button').forEach(b => b.onclick = () => {
      this.audio.play('click');
      if (b.dataset.c === 'demolish') { this.selectTool(this.tool === 'demolish' ? null : 'demolish'); return; }
      this.cat = b.dataset.c;
      if (this.tool && this.tool !== 'demolish' && BUILDINGS[this.tool] && BUILDINGS[this.tool].cat !== this.cat) this.selectTool(null); // never a hidden tool in hand: a tab change puts it away
      this.renderPalette();
    });
    const tools = $('#tools'); tools.innerHTML = '';
    let nKey = 0;
    const list = Object.entries(BUILDINGS).filter(([, B]) => B.cat === this.cat && B.age <= this.s.age + 1);
    if (this.cat === 'wonder') list.sort((a, b) => (a[1].yearFrom || 999) - (b[1].yearFrom || 999)); // the wonders in the order of their years
    for (const [k, B] of list) {
      const btn = document.createElement('button');
      const yl = yearLocked(this.s, k); // a work that waits for its year (the Colosseum for Vespasian)
      const done = B.unique && B.age <= this.s.age && this.s.b.some(b => b.k === k); // a wonder already raised: shown done, not for sale again
      btn.className = 'tool' + (this.tool === k ? ' on' : '') + (B.age > this.s.age || yl ? ' locked' : '') + (done ? ' built' : '');
      btn.dataset.k = k; btn.dataset.tip = 'b:' + k;
      if (!this.iconCache[k]) this.iconCache[k] = buildIcon(k);
      const ic = document.createElement('canvas'); ic.width = 88; ic.height = 88; ic.getContext('2d').drawImage(this.iconCache[k], 0, 0);
      btn.appendChild(ic);
      btn.insertAdjacentHTML('beforeend', `<kbd>${++nKey}</kbd>${L(B.name)}<span class="c">${done ? `✔ ${t('why.builtOne')}` : costStr(costOf(this.s, k))}</span>${B.age > this.s.age || yl ? `<span class="lock">${LOCK}</span>` : ''}`);
      btn.onclick = () => { this.audio.start(); if (B.age > this.s.age) { this.audio.play('error'); return; } const built = done && this.s.b.find(z => z.k === k); if (built) { this.audio.play('click'); this.r.glideTo(built.x + B.size / 2, built.y + B.size / 2, 2); return; } /* (a stale button: the wonder was pulled down since, so it is for sale again) a click on a raised wonder flies to it */ if (yearLocked(this.s, k)) { this.audio.play('error'); this.toast(this.whyYear(k)); return; } this.audio.play('click'); this.selectTool(k); }; // always select: a second click must never silently put the tool away
      tools.appendChild(btn);
    }
    const more = () => tools.classList.toggle('more', tools.scrollLeft + tools.clientWidth < tools.scrollWidth - 4); tools.onscroll = more; requestAnimationFrame(more); // on a phone the bar fades at its edge while more cards lie beyond
  }

  selectTool(k) {
    if (k && BUILDINGS[k] && yearLocked(this.s, k)) { this.audio.play('error'); this.toast(this.whyYear(k)); k = null; } // (a goal clicked before its year)
    this.tool = k; this.r.ghost = null; this.drag = null;
    if (k && BUILDINGS[k]) this.cat = BUILDINGS[k].cat;
    this.canvas.classList.toggle('tool', !!k);
    if (k) { this.r.selected = null; $('#info').hidden = true; }
    this.r.suggest = k ? this.suggestSpots(k) : null;
    if (k && BUILDINGS[k] && ((BUILDINGS[k].unique && (BUILDINGS[k].cat === 'wonder' || BUILDINGS[k].place === 'hill')) || BUILDINGS[k].place === 'shore') && !this.s.b.some(b => b.k === k)) { // (and the first river port: the bank may be out of view) // a monument's best site lies out of view: bring it into view, then show it
      const best = this.suggestSpots(k, true), c = best && best[0], v = this.r.suggest && this.r.suggest[0];
      if (c && (!v || Math.hypot(v.x - c.x, v.y - c.y) > 3)) { this.r.centerOn(c.x, c.y); this.r.suggest = this.suggestSpots(k); }
      else if (c && this.canvas.clientWidth < 700 && this.r.cam.z < 1.3) { this.r.cam.z = 1.6; this.r.centerOn(c.x, c.y); this.r.suggest = this.suggestSpots(k); } // on a phone the site is a speck: come closer
    }
    else if (k && BUILDINGS[k] && !this.r.suggest && this.s.age > 0 && reqProgress(this.s).list.some(q => !q.done && q.k === 'count' && q.b === k)) { const best = this.suggestSpots(k, true); if (best) { this.r.centerOn(best[0].x, best[0].y); this.r.suggest = this.suggestSpots(k); } } // a goal's building with no site in view: bring the nearest good one into view
    this.r.suggestLine = k === 'aqueduct' ? this.aqueductRoute() : null;
    if (this.r.suggestLine && !this.routeShown) { // the first time, bring the route into view if it lies off the screen
      this.routeShown = true;
      const L = this.r.suggestLine, W = this.canvas.clientWidth, H = this.canvas.clientHeight;
      const off = [L[0], L[L.length - 1]].some(t => { const p = this.tileToScreen(t.x, t.y); return p.x < 20 || p.x > W - 20 || p.y < 80 || p.y > H - 140; });
      if (off) { const m = L[Math.floor(L.length / 2)]; this.r.glideTo(m.x + 0.5, m.y + 0.5, Math.max(this.r.cam.z, W < 600 ? 0.8 : 0.9)); }
    }
    this.renderPalette();
  }

  // the next goal waits more than a minute on wood or stone at the present rate: point to the workshop that makes it
  shortage(s, e) {
    const L = reqProgress(s).list, qs = L.filter(q => !q.done && q.k === 'count' && BUILDINGS[q.b].age <= s.age);
    let q = qs.find(q => !yearLocked(s, q.b)); // a work still waiting for its year is not yet short of anything
    if (!q && L.some(z => !z.done && z.k === 'wonders')) { const w = WONDERS.find(k => BUILDINGS[k].age <= s.age && !yearLocked(s, k) && !s.b.some(b => b.k === k)); if (w) q = { b: w, n: 1, have: 0 }; } // nor is a wonder; the next one whose year has come is
    if (!q) return null;
    const B = BUILDINGS[q.b], n = B.line ? Math.max(1, q.n - q.have) : 1;
    for (const [r, k] of [['stone', 'quarry'], ['wood', 'woodcutter']]) {
      const need = (costOf(s, q.b)[r] || 0) * n - s.res[r];
      if (need > 0 && need / Math.max(0.05, e.rate[r]) > 60) return { r, k };
    }
    return null;
  }

  flashPalette() { const p = $('#palette'); p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); }

  // the auspices goal waits on gold that is not coming fast: point to the market
  needGold(s) {
    if (s.age < 1 || s.res.gold >= 15 || s.b.some(b => b.k === 'market')) return false;
    return reqProgress(s).list.some(q => !q.done && q.k === 'stat' && q.s === 'auspices');
  }

  // First steps: while the city is young, mark the three best free spots for the chosen building
  // The tile under the pointer; a click on one of the gold arrows (which float above their tile) means the tile it marks.
  pickTile(x, y) {
    const S = this.tool && this.r.suggest;
    if (S) for (const c of S) {
      const r = this.r, w = r.gp(c.x, c.y), z = r.cam.z;
      const dx = (x - ((w[0] - r.cam.x) * z + r.cv.width / 2 / r.dpr)) / z, dy = (y - ((w[1] - r.cam.y) * z + r.cv.height / 2 / r.dpr)) / z;
      if (Math.abs(dx) < 11 && dy < 2 && dy > -36) { const sz = c.sz || 1, h = sz / 2, o = Math.floor((sz - 1) / 2); return { x: Math.floor(c.x - h) + o, y: Math.floor(c.y - h) + o }; } // the tile the ghost centres on (a 3×3 centres on its middle) // the arrow spans 36 px above its tile
    }
    return this.r.tileAt(x, y);
  }

  aqHint(meanwhile) { // the water must come from the springs: arches that stand apart from them are dry
    const s = this.s, dry = count(s, 'aqueduct') - watered(s).size;
    return t(dry > 1 ? 'aqDry' : dry === 1 ? 'aqDry1' : meanwhile ? 'aqMeanwhile' : 'aqNext', { n: dry });
  }
  // A first aqueduct: a dashed gold route from the springs in the eastern hills, over the wall, to the baths quarter
  aqueductRoute() {
    const s = this.s; if (!s || watered(s).size >= 12) return null; // (only arches that carry water count)
    const pts = [[44, 21], [37, 21], [37, 25], [33, 25]], out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let k = (i ? 1 : 0); k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n); const c = canPlace(s, 'aqueduct', x, y); if (c.ok || c.why === 'cost') out.push({ x, y }); }
    }
    return out.length >= Math.min(6, 12 - watered(s).size) ? out : null; // (its last few tiles too, when they are all the goal still needs)
  }
  // where a building of this size goes for the tile under the cursor: its middle tile, or a glowing site's own corner when the cursor is on it
  // (an even footprint has no middle tile, so a click anywhere on the site must take it)
  anchor(tile, sz) {
    const sg = (this.r.suggest || []).find(c => c.sz === sz && tile.x >= c.x - sz / 2 && tile.x < c.x + sz / 2 && tile.y >= c.y - sz / 2 && tile.y < c.y + sz / 2);
    return sg ? { x: sg.x - sz / 2, y: sg.y - sz / 2 } : { x: tile.x - Math.floor((sz - 1) / 2), y: tile.y - Math.floor((sz - 1) / 2) };
  }
  unhurried() { // at ▶▶▶ the years fly, but the Senate, the Comitia and fortune keep their real-time spacing, and chapters come no faster than at ▶▶ (a tester counted 7 cards in 50 s)
    const s = this.s, f = 0.25 * (1 - 1 / this.speed);
    if (s.ev) { s.ev.next += f; if (typeof s.ev.lastAt === 'number') s.ev.lastAt += 0.25 * (1 - 2 / this.speed); }
    if (s.senate && typeof s.senate.next === 'number') s.senate.next += f;
    if (s.comitia && typeof s.comitia.next === 'number') s.comitia.next += f;
  }
  whyText(k, why) { // why a tile refuses: for a cost, what is missing and how much
    if (why === 'notYetY') return this.whyYear(k);
    if (why === 'cost' && BUILDINGS[k]) { const c = costOf(this.s, k), miss = Object.entries(c).filter(([r, v]) => (this.s.res[r] || 0) < v).map(([r, v]) => `${Math.ceil(v - (this.s.res[r] || 0))} ${t(r)}`); if (miss.length) return t('why.costMiss', { w: miss.join(', ') }); }
    return t('why.' + why);
  }
  whyYear(k) { const B = BUILDINGS[k]; return t('why.notYetY', { w: L(B.yearBy), y: fmtYear(B.yearFrom) }); } // a work that waits for its year: who raised it, and when
  suggestSpots(k, anywhere) {
    const s = this.s, B = BUILDINGS[k];
    if (!s || !B || B.line) return null;
    const mono = B.unique && (B.size >= 3 || B.cat === 'wonder' || B.place === 'hill') && !s.b.some(b => b.k === k); // (and a one-of-a-kind work bound to a hill, like the emperors' Palace: where it may stand is not obvious) // a great monument not yet raised: one good site near the Forum
    const hungry = k === 'farm' && s.age > 0 && economy(s).rate.food < 0; // a starving city is shown where new fields would do best, in any age
    const shore = B.place === 'shore' && !s.b.some(b => b.k === k); // the first river port: where on the bank it may stand is not obvious
    const goal = s.age > 0 && reqProgress(s).list.some(q => !q.done && q.k === 'count' && q.b === k); // a building the next goal asks for: where it fits is shown, even in a crowded city
    if (!mono && !hungry && !shore && !goal && (s.age > 0 || s.b.filter(b => b.k === k).length >= 3)) return null;
    const WL = mono && k === 'aurelian' && s.b.filter(b => b.k === 'wall').sort((a, b) => (b.x + b.y) - (a.x + a.y))[0]; // the Porta Appia stands on the city's wall where the Appian Way leaves it, to the south
    const F = mono && s.b.find(b => b.k === 'forum'), P = WL ? { x: WL.x - 1, y: WL.y - 1 } : F && k === 'mausoleum' ? { x: Math.round(riverX(F.y + 6)) + 3, y: F.y + 6 } : F ? { x: F.x + 1, y: F.y + 1 } : { x: 21, y: 28 }, out = []; // Hadrian's tomb by the Tiber
    const hide = ['#goals', '#palette', '#hud', '#omen'].map(q => $(q)).filter(e => e && !e.hidden).map(e => e.getBoundingClientRect());
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    const seen = (x, y) => { const p = this.tileToScreen(x, y); const t = this.r.tileAt(p.x, p.y); if (t.x !== x || t.y !== y) return false; /* hidden behind higher ground */ return p.x > 30 && p.x < W - 30 && p.y > 60 && p.y < H - 30 && !hide.some(r => p.x > r.left - 24 && p.x < r.right + 24 && p.y - 40 > r.top - 24 && p.y - 50 < r.bottom + 24); };
    const clear = (x, y) => { const p = this.tileToScreen(x, y); return p.y < H - 20 && p.x > 20 && p.x < W - 20 && !hide.some(r => p.x > r.left - 12 && p.x < r.right + 12 && p.y + 12 > r.top && p.y - 12 < r.bottom); }; // a footprint's bottom corner, out from under the panels
    for (let y = 6; y < 44; y++) for (let x = 6; x < 44; x++) {
      const d = Math.hypot(x - P.x, y - P.y); if (d > (mono || shore ? 14 : 11)) continue;
      const cp = canPlace(s, k, x, y); // a spot that only lacks the means is still a good spot to show
      if (!(cp.ok || cp.why === 'cost')) continue;
      if (!anywhere && (!seen(x, y) || (B.size > 1 && !clear(x + B.size, y + B.size)))) continue; // the whole footprint in view, not just its top // the whole footprint in view, not just its top
      const f = B.prod ? bonusOf(s, { k, x, y, id: -1 }) : 1;
      out.push({ x, y, score: f * (B.prod ? 25 : 10) - d * (B.house ? 0.6 : 0.25) }); // workshops go where their bonus is
    }
    out.sort((a, b) => b.score - a.score);
    const pick = [];
    for (const c of out) { if (pick.every(p => Math.hypot(p.x - c.x, p.y - c.y) > 2.5)) pick.push(c); if (pick.length === (mono ? 1 : 3)) break; }
    return pick.length ? pick.map(c => ({ x: c.x + B.size / 2, y: c.y + B.size / 2, sz: B.size })) : null;
  }

  updateHUD(force) {
    const s = this.s; if (!s || this.mode !== 'play') return;
    if (this.tool && !this.r.suggest && !this.drag && performance.now() - (this.sugAt || 0) > 2000) { this.sugAt = performance.now(); this.r.suggest = this.suggestSpots(this.tool); } // after a pan or a build, the arrows find the sites now in view
    const e = this.econ || economy(s);
    const A = AGES[s.age];
    if (s.age === 2 && !s.flags.appia && s.b.length && watered(s).size >= 12) { // Appius Claudius' water reaches the city (312 BC)
      s.flags.appia = 1; const W = watered(s), aq = s.b.filter(b => b.k === 'aqueduct' && W.has(b.y * MAP_N + b.x)).sort((a, b) => a.x - b.x)[0];
      this.audio.play('cheer'); this.toast(`${t('appiaFlows')} <u>${t('watch')}</u>`, true, 12000);
      const el = $('#toasts').lastChild; el.classList.add('click');
      el.onclick = () => { if (aq) this.r.glideTo(aq.x + 0.5, aq.y + 0.5, 1.6); el.remove(); };
    }
    $('#age-num').textContent = ROMAN[s.age];
    $('#age-name').textContent = L(A.name);
    const ru = rulerAt(s.year);
    const emp = s.age >= 4 ? emperorAt(s.year) : null;
    const co = ru && s.year >= -509 && s.year < -27 ? consulOf(s) : null; // the consul the city elected rules, even in a famous year of the Fasti (those consuls are named in a toast)
    $('#age-year').textContent = fmtYear(s.year) + (s.flags.storyDone ? ` · ${t('odoacer')}` : emp ? ` · ${PN(emp.n)}` : co ? ` · ${t('consul')} ${PN(co.n).split(' ').slice(1).join(' ')}` : ru ? ` · ${L(ru.title)} ${PN(ru.n)}` : '');
    // a different city (a demo, a load): forget the last reign and season, so nothing is announced on arrival
    if (this.trackS !== s) { this.trackS = s; this.trackT = performance.now(); }
    if (performance.now() - this.trackT < 3000) { this.lastKing = this.lastSeason = undefined; if (!this.hailed) this.lastEmp = undefined; } // the calendar settles in the first moments (but an emperor already hailed is remembered: Commodus follows Marcus within the Legacy's first seconds)
    // a new king takes the throne: a toast with his epithet
    const king = ru && ru.from && s.year < -509 ? ru.n : null;
    // the calendar passes a famous year of the Fasti: its consuls are named (the latest, if it leapt several)
    const fi = FASTI.filter(f => f.y <= s.year).length - 1;
    if (performance.now() - this.trackT < 3000) this.lastF = fi;
    else if (fi > (this.lastF ?? fi) && this.mode === 'play' && s.year < -27) { const f = FASTI[fi]; setTimeout(() => { if (this.mode === 'play') this.toast(t('consuls', { y: fmtYear(f.y), n: PN(f.n), e: L(f.epi) }), false, 7000); }, 2500); } // after the burst of a new age
    this.lastF = fi;
    if (king && this.lastKing && this.lastKing !== king && this.mode === 'play') { const kt = TRAITS[ru.trait]; this.toast(`<span class="wr">${WREATH}</span> ${t('newKing', { n: PN(king), e: L(ru.epi), a: fmtYear(ru.from), b: fmtYear(ru.to) })}${kt ? `<br><small><b>${L(kt.name)}</b>: ${L(kt.desc)}</small>` : ''}`, true, 9000); this.audio.play(this.s.age <= 1 ? 'lituus' : 'laurel'); }
    this.lastKing = king;
    const so = seasonOf(s), se = so.i;
    const sk = se + ':' + Math.floor(so.f * 12);
    if (this.seasonKey !== sk) { this.seasonKey = sk; $('#season').innerHTML = SEASON_ICON(se, so.f); }
    if (this.mode === 'play' && this.lastSeason !== undefined && this.lastSeason !== se) this.toast(`${t('seasons')[se]} — ${t('seasonFx')[se]}`);
    this.lastSeason = se;
    // the first emperor is hailed after the opening chapter, if one is on its way
    if (emp && this.firstEmp && this.mode === 'play' && !(s.ev && s.ev.pending)) {
      const nx = EMPERORS[EMPERORS.indexOf(emp) + 1]; // the card just read made his heir (Nerva adopting Trajan): hail the heir, not the old man for two seconds
      this.firstEmp = false; this.lastEmp = emp.n; this.hailed = true;
      if (!(nx && nx.after && s.ev.seen && s.ev.seen[nx.after] && nx.from - s.year <= 2)) this.proclaim(emp);
    }
    const waits = emp && emp.after && s.age >= 4 && !(s.flags && s.flags.noEvents) && !(s.ev && s.ev.seen && s.ev.seen[emp.after]); // Vespasian is hailed after the year of four emperors is told
    if (emp && this.lastEmp !== emp.n && !waits) { if (this.lastEmp && this.mode === 'play') this.proclaim(emp); this.lastEmp = emp.n; }
    for (const k of RES) {
      const el = $('#r-' + k);
      el.querySelector('.v').textContent = Math.floor(s.res[k]);
      const r = e.rate[k];
      const re = el.querySelector('.rate');
      re.textContent = (r >= 0 ? '+' : '') + r.toFixed(1);
      re.classList.toggle('neg', r < -0.01);
      el.classList.toggle('warn', k === 'food' && r < 0 && s.res.food < 30);
    }
    $('#r-pop .v').textContent = `${Math.floor(s.pop)}/${e.housing}`;
    $('#r-pop .rate').textContent = '';
    $('#r-happy .v').textContent = Math.round(s.happy) + '%';
    $('#r-happy .rate').textContent = '';
    $('#r-gold').hidden = s.age < 1 && s.res.gold < 1;
    $('#controls').querySelectorAll('[data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === this.speed));
    $('#b-music').classList.toggle('on', this.audio.musicOn);
    $('#b-snd').innerHTML = SPEAKER(this.audio.on);
    // goals
    const g = $('#goals');
    if (s.age < AGE_REQS.length || (s.age === 6 && !s.flags.storyDone)) { // (the Legacy keeps goals of its own until AD 476 is told)
      const p = reqProgress(s);
      const key = JSON.stringify(p.list.map(q => [q.have, q.done, q.b && yearLocked(s, q.b)])) + p.ready + getLang(); // (a work unlocked by its year refreshes the panel)
      const yl = YEARLOCK.filter(k => yearLocked(s, k)).join(); if (yl !== this.palYL) { const was = this.palYL; this.palYL = yl; if (was !== undefined) { this.renderPalette(); if (this.mode === 'play') for (const k of was.split(',').filter(k => k && BUILDINGS[k].age === s.age && !yl.split(',').includes(k) && !s.b.some(b => b.k === k))) { const nm = L(BUILDINGS[k].name); this.toast(t('nowBuild', { n: getLang() === 'en' ? (/'s /.test(nm) ? nm : 'the ' + nm) : ({ column: 'la ', caracalla: 'las ', aurelian: 'las ', basilica: 'la ', ecclesia: 'la ' }[k] || 'el ') + nm, w: L(BUILDINGS[k].yearBy) }), false, 7000); const el = $('#toasts').lastChild; if (el) { el.classList.add('click'); el.onclick = () => { this.cat = BUILDINGS[k].cat; this.renderPalette(); this.selectTool(k); el.remove(); }; if (BUILDINGS[k].unique && this.speed > 1) { this.speed = 1; this.updateHUD(true); } } } } } /* a goal's wonder opens: time drops to its normal pace, so the moment is not lost at ▶▶▶ */ /* a wonder's year has come: say so, and a click takes it in hand */ // AD 70: the Colosseum's lock comes off the palette (and the wonders' in their years)
      if (force || key !== this.goalKey) {
        this.goalKey = key;
        const doneNow = p.list.filter(q => q.done).map(q => q.k + (q.b || '')).join();
        if (this.goalDone !== undefined && this.goalAge === s.age && doneNow.length > this.goalDone.length) {
          const q = p.list.find(q => q.done && !this.goalDone.split(',').includes(q.k + (q.b || '')));
          if (q) { this.audio.play('coin'); this.toast('✔ ' + (q.k === 'year' ? `${t(s.age === 6 ? 'req.year6' : s.age === 3 ? 'req.year3' : 'req.year')} (${fmtYear(q.y)})` : q.k === 'count' ? `${q.n} × ${L(BUILDINGS[q.b].name)}` : `${q.n} ${t('req.' + (q.s || q.k))}`)); }
          if (p.ready) { this.audio.play('event'); }
        }
        this.goalDone = doneNow; this.goalAge = s.age;
        const next = AGES[s.age + 1], last = !next;
        const openQ = p.list.filter(z => !z.done), nextQ = openQ.find(q => !(q.k === 'count' && BUILDINGS[q.b] && yearLocked(s, q.b)) && !(q.k === 'stat' && q.s === 'games' && !s.b.some(b => b.k === 'colosseum')) && !(q.k === 'wonders' && !WONDERS.some(k => BUILDINGS[k].age <= s.age && !yearLocked(s, k) && !s.b.some(b => b.k === k)))) || openQ[0]; // the goal a folded panel shows is the one the advice names
        g.innerHTML = (last ? `<h3>${t('legacyGoals')}<b>${L(AGES[6].motto)}</b></h3>` : `<h3>${t('goals')}<b>${ROMAN[s.age + 1]} · ${L(next.name)}</b></h3>`) + p.list.map(q => {
          const label = q.k === 'count' ? L(BUILDINGS[q.b].name) : q.k === 'stat' ? t('req.' + q.s) : q.k === 'year' && last ? t('req.year6') : q.k === 'year' && s.age === 3 ? t('req.year3') : t('req.' + q.k);
          return `<div class="goal ${q.done ? 'done' : ''} ${q === nextQ ? 'next' : ''}" ${q.b ? `data-tip="b:${q.b}"` : ''} ${q.s ? `data-s="${q.s}"` : ''}${q.k === 'wonders' ? ' data-w="1"' : ''}${q.k === 'year' ? ` title="${t(last ? 'req.year6Tip' : s.age === 3 ? 'req.year3Tip' : 'req.yearTip')}"${s.age === 3 ? ' data-map="1"' : ''}` : ''}><span>${q.done ? '✔' : '○'}</span><span>${label}</span><span>${q.k === 'year' ? fmtYear(q.y) : `${q.k === 'pop' ? q.have : Math.min(q.have, q.n)}/${q.n}`}</span><div class="bar"><i style="width:${Math.min(100, q.have / q.n * 100)}%"></i></div></div>`;
        }).join('') + (p.ready && !last ? `<button id="advance">${t('proclaim')[s.age + 1] || t('advance') + ' ' + L(next.name)}</button>` : '') + `<div class="hint"></div>` + (last ? `<button class="tl-btn small">${t('timelapse')}</button>` : '');
        { const tb = g.querySelector('.tl-btn'); if (tb) tb.onclick = () => this.startTimelapse(); } // the Legacy: the city's own story can be watched at any time
        const adv = $('#advance'); if (adv) adv.onclick = () => this.doAdvance();
        g.dataset.legacy = '';
        g.querySelector('h3').onclick = () => { if (innerWidth < 760) { const st = g.classList.contains('mini') ? 'fold' : g.classList.contains('fold') ? 'full' : 'mini'; g.classList.toggle('mini', st === 'mini'); g.classList.toggle('fold', st === 'fold'); } else g.classList.toggle('mini'); }; // phones: the next goal → folded to its title → all the goals
        g.querySelectorAll('.goal[data-s=provinces]').forEach(el => el.onclick = () => this.openWorld());
        g.querySelectorAll('.goal[data-s=auspices]').forEach(el => el.onclick = () => { const b = $('#auspice'); if (b && !b.disabled) b.click(); });
        g.querySelectorAll('.goal[data-map]').forEach(el => el.onclick = () => $('#b-world').click()); // Carthage falls on the map
        g.querySelectorAll('.goal[data-w]').forEach(el => el.onclick = () => { // the next wonder whose year has come (or a word on when the first will)
          const left = WONDERS.filter(k => BUILDINGS[k].age <= s.age && !s.b.some(b => b.k === k)), k = left.find(k => !yearLocked(s, k)) || left[0];
          if (k) { this.cat = 'wonder'; this.selectTool(k); }
        });
        g.querySelectorAll('.goal[data-tip]').forEach(el => el.onclick = () => { const k = el.dataset.tip.slice(2); if (BUILDINGS[k].age <= s.age) { this.cat = BUILDINGS[k].cat; this.selectTool(k); } });
      }
      const hint = g.querySelector('.hint');
      if (p.ready && AGES[s.age + 1] && this.mode === 'play' && !this.modalOpen) { // every goal met: if the player lingers, say plainly that the age waits on them
        const now = performance.now(); if (this.readySince === undefined || this.readyAge !== s.age) { this.readySince = now; this.readyAge = s.age; this.readyToldAt = -Infinity; }
        if (now - this.readySince > 12000 && now - this.readyToldAt > 40000) { this.readyToldAt = now; this.toast(`${t('readyNow', { a: L(AGES[s.age + 1].name) })} <u>${t('proclaim')[s.age + 1] || t('advance')} ›</u>`, true, 12000); const el = $('#toasts').lastChild; if (el) { el.classList.add('click'); el.onclick = () => { el.remove(); this.doAdvance(); }; } }
      } else this.readySince = undefined;
      // with the citizens counted, point at the first goal still open
      const nextUp = () => { if (p.ready) return ''; const open = p.list.filter(q => !q.done && q.k !== 'pop'), q = open.find(q => !(q.k === 'count' && BUILDINGS[q.b] && yearLocked(s, q.b)) && !(q.k === 'stat' && q.s === 'games' && !s.b.some(b => b.k === 'colosseum')) && !(q.k === 'wonders' && !WONDERS.some(k => BUILDINGS[k].age <= s.age && !yearLocked(s, k) && !s.b.some(b => b.k === k)))) || open[0]; if (!q) return ''; /* a goal waiting for its year (Vespasian's Colosseum) gives way to one that can be done now */ if (q.k === 'stat' && q.s === 'auspices') return t('nextAuspice'); if (q.k === 'stat' && q.s === 'games' && s.b.some(b => b.k === 'colosseum')) return t(canHoldGames(s).ok || gamesOn(s) ? 'nextGames' : 'nextGamesCost', { g: GAMES_COST.gold, f: GAMES_COST.food });
        if (q.k === 'stat' && q.s === 'provinces') { // the wars are fought on the map: say which button, and what to do there
          const W = s.world || { legions: 0, campaign: null };
          return W.campaign ? t('warOn') : W.legions > 0 ? t('warMarch') : t('warRaise');
        }
        if (q.k === 'stat' && q.s === 'decrees') { // the Senate sits on its own: say when, and what else to do meanwhile
          if (!s.b.some(b => b.k === 'curia')) return t('nextGoal', { n: L(BUILDINGS.curia.name) });
          const left = s.senate ? Math.max(0, Math.ceil(s.senate.next - s.t)) : 0, other = p.list.find(z => !z.done && z.k === 'count');
          return (left > 300 ? t('nextDecreeLater') : left < 1 ? t('senateSoon') : t('nextDecree', { n: left })) + (other ? ' ' + (other.b === 'aqueduct' ? this.aqHint(true) : t(BUILDINGS[other.b].line ? 'meanwhileLine' : 'meanwhile', { b: L(BUILDINGS[other.b].name) })) : '');
        }
        if (q.k === 'year') { const lk = open.filter(z => z.k === 'count' && BUILDINGS[z.b] && yearLocked(s, z.b)).sort((u, v) => BUILDINGS[u.b].yearFrom - BUILDINGS[v.b].yearFrom)[0]; if (lk) return t('nextLocked', { n: L(BUILDINGS[lk.b].name), y: fmtYear(BUILDINGS[lk.b].yearFrom) }); } // a work whose year is coming is named before the far end of the age
        if (q.k === 'year') return t(s.age === 6 ? 'nextYear6' : s.age === 3 ? 'nextYear3' : 'nextYear', { y: fmtYear(q.y) }); // the age's history must be lived
        if (q.k === 'wonders') { // name the next wonder whose year has come, or the one that waits, with its year
          const left = WONDERS.filter(k => !s.b.some(b => b.k === k)), k = left.find(k => !yearLocked(s, k)) || left[0];
          if (k && !yearLocked(s, k)) { const c = costOf(s, k), miss = Object.entries(c).filter(([r, v]) => (s.res[r] || 0) < v).map(([r, v]) => `${Math.ceil(v - (s.res[r] || 0))} ${t(r)}`); return miss.length ? t('nextWonderShort', { n: L(BUILDINGS[k].name), w: miss.join(', ') }) : t('nextWonderNow', { n: L(BUILDINGS[k].name), c: Object.entries(c).map(([r, v]) => `${v} ${t(r)}`).join(', ') }); } // its year has come: build it now, or what is still missing
          if (k) return t('nextGoal', { n: L(BUILDINGS[k].name) + (yearLocked(s, k) ? ` (${fmtYear(BUILDINGS[k].yearFrom)})` : '') });
        }
        if (q.k === 'count' && BUILDINGS[q.b].unique && !yearLocked(s, q.b) && Object.entries(costOf(s, q.b)).some(([r, v]) => (s.res[r] || 0) < v)) return t('nextWonderShort', { n: L(BUILDINGS[q.b].name), w: Object.entries(costOf(s, q.b)).filter(([r, v]) => (s.res[r] || 0) < v).map(([r, v]) => `${Math.ceil(v - (s.res[r] || 0))} ${t(r)}`).join(', ') });
        if (q.k === 'count' && BUILDINGS[q.b].unique && !yearLocked(s, q.b)) return t('nextWonderNow', { n: L(BUILDINGS[q.b].name), c: Object.entries(costOf(s, q.b)).map(([r, v]) => `${v} ${t(r)}`).join(', ') }); // its year has come: build it now, and what it costs
        if (q.k === 'count' && yearLocked(s, q.b)) return t('nextLocked', { n: L(BUILDINGS[q.b].name), y: fmtYear(BUILDINGS[q.b].yearFrom) }); // nothing to do for it yet but let the years pass
        if (q.k === 'count' && q.b === 'aqueduct') return this.aqHint(false);
        return t(q.k === 'count' && BUILDINGS[q.b].line ? 'nextLine' : 'nextGoal', { n: q.k === 'count' ? L(BUILDINGS[q.b].name) + (yearLocked(s, q.b) ? ` (${fmtYear(BUILDINGS[q.b].yearFrom)})` : '') : q.k === 'stat' ? t('req.' + q.s) : t('req.' + q.k) }); };
      // the same order as the glowing card below, so the words and the glow never point two ways
      const qbs = p.list.filter(q => !q.done && q.k === 'count' && BUILDINGS[q.b].age <= s.age), qb = qbs.find(q => !yearLocked(s, q.b)) || qbs[0], /* (a work waiting for its year glows only when nothing else can be built) */ sh = this.shortage(s, e);
      const foodLeft = e.rate.food < -0.05 ? s.res.food / -e.rate.food : Infinity; // seconds until the granaries are empty
      $('#r-food') && $('#r-food').classList.toggle('warn', foodLeft < 60);
      if (foodLeft < 60 && s.res.food > 0 && (this.foodWarnAt === undefined || performance.now() - this.foodWarnAt > 90000)) { this.foodWarnAt = performance.now(); this.audio.play('error'); this.toast(t('foodLow', { n: Math.ceil(foodLeft) })); }
      { const pq0 = p.list.find(q => !q.done && q.k === 'pop'); this.homesFull = !!(pq0 && e.housing < pq0.n && s.pop >= e.housing - (this.homesFull ? 6 : 2)); } // (held until the homes are clearly roomier again: the words do not flicker)
      const pq = p.list.find(q => !q.done && q.k === 'pop'), homeK = s.age >= 2 ? 'insula' : s.age >= 1 ? 'domus' : 'hut'; // the citizens' goal waits on roofs: say so when every home is full
      const warn = s.res.food <= 0 ? t('starving')
        : foodLeft < 60 ? t('foodLow', { n: Math.ceil(foodLeft) })
        : e.staff < 0.6 && s.pop > 12 ? t('idle')
        : s.flags.plague && s.t < s.flags.plague.until ? t('plagueNow', { n: Math.ceil(s.flags.plague.until - s.t) }) /* the sickness explains the slow work */
        : inCrisis(s) && !p.ready ? t('crisisNow') /* the debased coin explains the thin treasury */
        : s.pop > e.housing * 1.2 + 20 ? t(s.flags.greatFireAt !== undefined || Object.keys(s.fire || {}).length ? 'rooflessFire' : 'roofless', { n: Math.round(s.pop - e.housing), b: L(BUILDINGS[s.age >= 2 ? 'insula' : 'domus'].name) }) /* after a great fire the homeless are named, and the way back */
        : s.age === 0 && !count(s, 'woodcutter') && s.res.wood < 45 && !(qb && qb.b === 'woodcutter') ? t('needWoodcutter') /* the goals spend the first 60 wood: the free woodcutter comes first */
        : pq && this.homesFull && !(qb && qb.b === homeK) ? t('homesFull', { b: L(BUILDINGS[homeK].name), n: pq.n })
        : sh ? t(count(s, sh.k) ? 'shortOf' : 'shortOf1', { r: t(sh.r), b: L(BUILDINGS[sh.k].name) })
        : s.happy < 30 && s.pop > 20 && this.cheer(s) ? t('unrest', { n: Math.round(s.happy), b: L(BUILDINGS[this.cheer(s)].name) })
        : null;
      if (hint) hint.textContent = warn ? warn + (qb && s.res.food > 0 && foodLeft >= 60 ? ' ' + nextUp() : '') // a warning never hides the next step (a famine's own words are the next step: farms)
        : qb ? nextUp()
        : this.needGold(s) ? t('needGold')
        : s.pop >= e.housing - 0.5 && !(p.list.find(q => q.k === 'pop') || {}).done ? t('homeless')
        : nextUp();
    } else {
      if (g.dataset.legacy !== getLang() + s.b.length) {
        g.dataset.legacy = getLang() + s.b.length;
        g.innerHTML = `<h3>${t('legacyTitle')}<b>${L(AGES[6].motto)}</b></h3><p class="lg">${t('legacyText')}</p>${s.age === 6 ? (() => { const W = ['caracalla', 'aurelian', 'basilica'], up = W.filter(k => s.b.some(b => b.k === k)); return `<p class="lg works">${up.length === W.length ? t('legacyAll') : t('legacyWorks', { n: up.length, m: W.length, l: W.filter(k => !up.includes(k)).map(k => L(BUILDINGS[k].name)).join(', ') })}</p>`; })() : ''}<button class="tl-btn">${t('timelapse')}</button><button class="card-btn">${t('endCard')}</button>`;
        g.querySelector('.tl-btn').onclick = () => this.startTimelapse();
        g.querySelector('.card-btn').onclick = () => this.endCard();
      }
    }
    this.layoutPanels();
    this.updateOmen();
    $('#b-world').hidden = s.age < 3;
    { const nq = s.age >= 3 ? reqProgress(s).list.find(q => !q.done && q.k !== 'pop') : null; // the next goal is a war: the globe glows
      $('#b-world').classList.toggle('hint', !!(nq && ((nq.k === 'stat' && nq.s === 'provinces') || (nq.k === 'year' && s.age === 3)) && !(this.world && this.world.isOpen))); }
    if (s.world && s.world.result) {
      const r = s.world.result; s.world.result = null;
      const R = regionById(r.id);
      this.audio.play(r.won ? 'age' : 'omenBad');
      const D = t(r.won ? 'dispWon' : 'dispLost'), d = D[r.id] || D._;
      this.toast(`${r.won ? `<span class="wr">${WREATH}</span> ` : ''}${t(r.won ? 'w.won' : 'w.lost', { p: L(R.name) })}${!r.won && r.k < 2 ? ' ' + t('w.lostFew') : ''}<br><i>«${d[0]}»</i> <small>${d[1]}</small>`, true);
      if (this.world && this.world.isOpen) this.world.panel();
    }
    // palette affordability, and a glow on what the next goal needs
    let hintK = null;
    if (s.age < AGE_REQS.length || (s.age === 6 && !s.flags.storyDone)) {
      const p = reqProgress(s);
      const qs = p.list.filter(q => !q.done && q.k === 'count' && BUILDINGS[q.b].age <= s.age), q = qs.find(q => !yearLocked(s, q.b)) || qs[0]; // the glow, like the words, passes over a work still waiting for its year
      const cnt = k => s.b.filter(b => b.k === k).length;
      if (e.rate.wood <= 0.05 && (s.res.wood < 25 || (s.age === 0 && s.res.wood < 45 && !cnt('woodcutter')))) hintK = 'woodcutter';
      else if (s.res.food < 25 && e.rate.food < 0.1) hintK = 'farm';
      else if (e.rate.stone <= 0.05 && s.res.stone < 15 && q && (BUILDINGS[q.b].cost.stone || 0) > s.res.stone && cnt('quarry') === 0) hintK = 'quarry';
      else if (s.pop > e.housing * 1.2 + 20) hintK = s.age >= 2 ? 'insula' : 'domus'; // the homeless first: their homes glow
      else if (this.shortage(s, e)) hintK = this.shortage(s, e).k;
      else if (p.list.find(z => !z.done) && p.list.find(z => !z.done).k === 'wonders' && (hintK = WONDERS.find(k => BUILDINGS[k].age <= s.age && !yearLocked(s, k) && !s.b.some(b => b.k === k)))) { /* the next goal is a wonder whose year has come: its tab glows, not the Library's */ }
      else if (q && !canAfford(s, q.b) && (() => { const pq = p.list.find(z => !z.done && z.k === 'pop'), hk = s.age >= 2 ? 'insula' : s.age >= 1 ? 'domus' : 'hut'; return pq && this.homesFull && BUILDINGS[hk].age <= s.age && canAfford(s, hk) && (hintK = hk); })()) { /* the next work must wait for its stone, the homes are full: a home glows meanwhile */ }
      else if (q) hintK = q.b;
      else if (this.needGold(s)) hintK = 'market';
      else if (p.list.some(q => !q.done && q.k === 'pop')) hintK = s.res.food < 20 || e.rate.food < 0.2 ? 'farm' : (s.age >= 2 ? 'insula' : s.age >= 1 ? 'domus' : 'hut');
    }
    document.querySelectorAll('#tools .tool').forEach(b => { b.classList.toggle('poor', !canAfford(s, b.dataset.k)); b.classList.toggle('hint', b.dataset.k === hintK && this.tool !== hintK); });
    if (hintK !== this.lastHintK) { this.lastHintK = hintK; const hb = document.querySelector('#tools .tool.hint'), T = $('#tools'); if (hb && T && (hb.offsetLeft < T.scrollLeft || hb.offsetLeft + hb.offsetWidth > T.scrollLeft + T.clientWidth)) T.scrollTo({ left: hb.offsetLeft - 8, behavior: 'smooth' }); } // a glowing card off the edge of a narrow bar is brought into view
    document.querySelectorAll('#cats button').forEach(b => b.classList.toggle('hint', !!hintK && b.dataset.c === BUILDINGS[hintK].cat && this.cat !== b.dataset.c));
  }

  annalText(a) {
    if (a.key === 'founded') return t('an.founded');
    if (a.key === 'age') return t('an.age', { age: L(AGES[a.args.age].name) });
    if (a.key === 'first') return t('an.first', { b: L(BUILDINGS[a.args.k].name) });
    if (a.key === 'pop') return t('an.pop', { n: a.args.n });
    if (a.key === 'omen') return t(a.args.good ? 'an.omenG' : 'an.omenB');
    if (a.key === 'greatFire') return t('feed.greatFire');
    if (a.key === 'sack') return t('feed.sack');
    if (a.key === 'circuit') return t('feed.circuit', a.args);
    if (a.key === 'campaign') { const R = regionById(a.args.id); return R ? t(a.args.won ? 'w.won' : 'w.lost', { p: L(R.name) }) : ''; }
    if (a.key === 'consul') return t('consulElected', { n: PN(a.args.n) });
    if (a.key === 'decree') { const d = decreeById(a.args.id); return d ? `${L(d.title)}: ${t(a.args.passed ? 'passed' : 'rejected')}` : ''; }
    if (a.key === 'event') { const e = eventById(a.args.id), R = a.args.p && regionById(a.args.p), sb = x => x.replaceAll('{p}', R ? L(R.name) : '—').replace(/ \(\{o\}[^)]*\)/, ''); return e ? sb(`${L(e.title)}: ${L(e.choices[a.args.i]?.label || e.choices[0].label)}`) : ''; }
    return '';
  }
  showAnnals() {
    const list = (this.s.annals || []).slice().reverse();
    this.modal(`${vaseSVG(null, 'scribe')}<h2>${t('annals')}</h2><div class="date">${t('annalsSub')}</div><div class="annals">${list.map(a => `<div><b>${fmtYear(a.y)}</b><span>${this.annalText(a)}</span></div>`).join('')}</div><div style="text-align:center"><button class="go">${t('close')}</button> <button class="go alt" data-a="tl">${t('timelapse')}</button></div>`,
      card => { card.querySelector('.go').onclick = () => this.closeModal(); card.querySelector('[data-a=tl]').onclick = () => this.startTimelapse(); }, 'annals');
  }

  layoutPanels() {
    const hb = $('#hud').getBoundingClientRect().bottom;
    const g = $('#goals');
    const top = Math.max(innerWidth < 760 ? 0 : 70, Math.round(hb + 4));
    if (g.style.top !== top + 'px') g.style.top = top + 'px';
  }
  updateOmen() {
    const s = this.s, el = $('#omen');
    const has = s.b.some(b => b.k === 'shrine' || b.k === 'temple');
    el.hidden = !has;
    if (!has) return;
    el.style.top = Math.round($('#goals').getBoundingClientRect().bottom + 8) + 'px';
    const c = canAuspice(s), o = s.flags.omen, active = o && o.until > s.t;
    const cost = Object.entries(auspiceCost(s)).map(([k, v]) => `${v} ${t(k)}`).join(', ');
    const status = active ? `<div class="st ${o.kind}">${t(o.kind === 'good' ? 'omenGood' : 'omenBad')} · ${Math.ceil(o.until - s.t)}s</div>` : '';
    const aq = reqProgress(s).list.find(q => q.k === 'stat' && q.s === 'auspices'), glowA = !!(aq && !aq.done && c.ok); // the goal asks for the auspices: the button glows like a tool
    const key = [glowA, cost, s.age === 6 && s.year >= 392, c.ok, c.left, active && Math.ceil(o.until - s.t), getLang(), canHoldGames(s).ok, canHoldGames(s).why, gamesOn(s) && Math.ceil(s.flags.games.until - s.t)].join('|');
    if (key === this.omenKey) return;
    this.omenKey = key;
    const gc = canHoldGames(s), arena = gc.why !== 'needArena', gon = gamesOn(s);
    el.innerHTML = `<button id="auspice" class="${glowA ? 'hint' : ''}" ${c.ok ? '' : 'disabled'} data-tip="omen">${BIRD} ${t(s.age === 6 && s.year >= 392 ? 'prayers' : 'auspices')} <small>${c.ok ? cost : c.why === 'wait' ? c.left + 's' : cost}</small></button>${status}`
      + (arena ? `<button id="games" class="${gc.ok && reqProgress(s).list.some(q => !q.done && q.k === 'stat' && q.s === 'games') ? 'hint' : ''}" ${gc.ok ? '' : 'disabled'} data-tip="games">${t('holdGames')} <small>${gon ? Math.ceil(s.flags.games.until - s.t) + 's' : `${GAMES_COST.gold} ${t('gold')}, ${GAMES_COST.food} ${t('food')}`}</small></button>` : '');
    const gb = $('#games');
    if (gb) gb.onclick = () => { if (holdGames(s).ok) { this.audio.play('games'); this.toast(t(s.year >= 404 ? 'gamesBeginLate' : 'gamesBegin')); this.omenKey = null; this.updateHUD(true); } };
    $('#auspice').onclick = () => {
      const r = takeAuspices(s);
      if (!r.ok) return;
      this.r.omenFlight(r.good);
      this.audio.play(r.good ? 'omenGood' : 'omenBad');
      setTimeout(() => this.toast(t(r.good ? 'omenGoodLong' : 'omenBadLong')), 1800); // while the birds still wheel, so the sign is not missed
      this.omenKey = null; this.updateHUD(true);
    };
  }

  // the lasting choices this city has made, as the event cards worded them
  keptHTML(s) {
    const out = [];
    for (const e of EVENTS) for (const c of e.choices) if (c.lasting && ((c.keep && s.flags.keep && s.flags.keep[c.keep]) || (c.arts && s.flags.etruscanArts)) && !out.some(o => o[1] === L(c.lasting))) out.push([L(e.title), L(c.lasting)]);
    return out.length ? `<div class="kept"><b>${t('kept')}</b>${out.map(([a, b]) => `<div>${a}: <i>${b}</i></div>`).join('')}</div>` : '';
  }
  fxText(d) {
    const out = [];
    if (d.fx.happy) out.push(`${d.fx.happy > 0 ? '+' : '−'}${Math.abs(d.fx.happy)} ${t('happy')}`);
    for (const [r, m] of Object.entries(d.fx.rate || {})) out.push(`${m > 1 ? '+' : '−'}${Math.abs(Math.round((m - 1) * 100))}% ${t(r)}`);
    for (const k of Object.keys(d.fx.cheaper || {})) out.push(`${L(BUILDINGS[k].name)} −${Math.round((1 - d.fx.cheaper[k]) * 100)}%`);
    if (d.fx.omen) out.push(t('omenUp', { n: Math.round(d.fx.omen * 100) }));
    if (d.fx.legion) out.push(t('legionCheaper', { n: Math.round((1 - d.fx.legion) * 100) }));
    return out.join(' · ');
  }
  showSenate() {
    const s = this.s, S = senateState(s), d = decreeById(S.motion);
    if (!d) return;
    this.audio.play('event');
    const dots = (votes, n) => {
      let html = '';
      for (let i = 0; i < 60; i++) {
        const row = Math.floor(i / 15), k = i % 15, a = Math.PI * (k / 14), r = 46 + row * 14;
        const x = 120 - Math.cos(a) * r, y = 112 - Math.sin(a) * r * 0.82;
        const c = votes && i < n ? (votes[i] ? '#5a9a3a' : '#a8322a') : '#bba98a';
        html += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${c}"/>`;
      }
      return `<svg viewBox="0 0 240 122" class="hemi">${html}<rect x="104" y="100" width="32" height="12" rx="2" fill="#7a1f19"/></svg>`;
    };
    const cost = Object.entries(d.cost).map(([k, v]) => `${v} ${t(k)}`).join(', ');
    const render = () => {
      const sup = supportOf(s);
      const afford = Object.entries(d.cost).every(([k, v]) => (s.res[k] || 0) >= v);
      const card = $('#modal .card');
      card.innerHTML = `<div class="date">${t('senateConvenes')} · ${fmtYear(s.year)}</div><h2>${L(d.title)}</h2><div class="lawdate">${t('inHistory', { d: L(d.date) })}</div><p>${L(d.text)}</p>
        <div class="fxline">${this.fxText(d)}${cost ? ` · <b>${t('cost')}:</b> ${cost}` : ''}</div>
        <div class="hemiwrap">${dots(null, 0)}</div>
        <div class="support"><span>${t('support')}</span><div class="bar"><i style="width:${sup}%"></i><em></em></div><b>${sup}%</b></div>${(() => { const c = s.age < 4 && consulOf(s), ct = c && CONSUL_TRAITS[c.trait]; return ct && ct.senate ? `<div class="fx" style="text-align:right;margin-top:-4px">${t('consul')} ${PN(c.n)}: <b class="${ct.senate > 0 ? 'good' : 'bad'}">${ct.senate > 0 ? '+' : '−'}${Math.abs(ct.senate)}%</b></div>` : ''; })()}
        <div class="choices">
          <button data-a="vote" ${afford ? '' : 'disabled'}>${t('putToVote')}${afford ? (sup < 52 ? `<span class="fx bad">${t('likelyFail')}</span>` : '') : `<span class="fx">${t('why.cost')}: ${cost}</span>`}</button>
          <button data-a="persuade" class="${sup < 60 && S.persuade < 3 && s.res.gold >= persuadeCost(s) ? 'hint' : ''}" ${S.persuade >= 3 || s.res.gold < persuadeCost(s) ? 'disabled' : ''}>${t('persuade')} <span class="fx">−${persuadeCost(s)} ${t('gold')}, +12% ${t('support')}</span></button>
          <button data-a="withdraw">${t('withdraw')}</button>
        </div>`;
      card.querySelector('[data-a=persuade]').onclick = () => { if (persuade(s)) { this.audio.play('coin'); render(); } };
      card.querySelector('[data-a=withdraw]').onclick = () => { withdraw(s); this.closeModal(); };
      card.querySelector('[data-a=vote]').onclick = () => {
        const r = vote(s);
        if (!r || r.error) { this.audio.play('error'); this.toast(t('why.cost')); return; }
        card.querySelectorAll('.choices button').forEach(b => b.disabled = true);
        this.audio.play('assembly');
        let n = 0;
        const tick = setInterval(() => {
          n = Math.min(60, n + 3);
          card.querySelector('.hemiwrap').innerHTML = dots(r.votes, n);
          if (n % 12 === 0) this.audio.play('click');
          if (n >= 60) {
            clearInterval(tick);
            this.audio.play(r.passed ? 'age' : 'omenBad');
            card.querySelector('.choices').innerHTML = `<div class="verdict ${r.passed ? 'yes' : 'no'}">${r.passed ? t('passed') : t('rejected')} · ${r.ayes}–${60 - r.ayes}</div>${!r.passed && s.senate && s.senate.grumble ? `<p class="small bad" style="text-align:center">${t('plebsGrumble', { n: s.senate.grumble })}</p>` : ''}<div style="text-align:center"><button class="go">${t('close')}</button></div>`;
            card.querySelector('.go').onclick = () => { this.closeModal(); this.renderPalette(); this.updateHUD(true); }; // prices may have changed (a decree, a consul)
          }
        }, 70);
      };
    };
    this.modal('', () => {});
    render();
  }

  // The Comitia: two candidates for the consulship, each a real Roman with a trait; the city's vote decides.
  showComitia() {
    const s = this.s, C = s.comitia; if (!C || !C.cand) return;
    this.audio.play('event');
    const bust = (i, col) => { // a profile bust in a toga, its hair and features varied by the man
      const h = ['#3a2a1a', '#6a5a4a', '#c8c0b0', '#2a1a10'][i % 4], nose = 1 + (i % 3) * 0.6;
      return `<svg viewBox="0 0 60 64" class="bust"><circle cx="30" cy="30" r="29" fill="${col}"/><path d="M12 64 Q14 44 30 42 Q46 44 48 64Z" fill="#f2eee2"/><path d="M14 62 Q22 48 40 46" stroke="#7a2a6a" stroke-width="3" fill="none"/>
        <path d="M23 42 L24 34 Q18 33 19 25 Q20 14 31 13 Q41 13 41 24 L${43 + nose} 28 L41 30 Q41 37 35 39 L35 43Z" fill="#d9a37a"/><path d="M19 25 Q19 12 31 12 Q42 12 41 22 Q36 17 28 19 Q24 21 23 27Z" fill="${h}"/><circle cx="37" cy="24" r="1.2" fill="#2a1a10"/></svg>`;
    };
    const card = i => { const c = CONSULS[i], tr = CONSUL_TRAITS[c.trait];
      return `<div class="cand"><div>${bust(i, i % 2 ? '#b89a6a' : '#a8865a')}</div><b>${PN(c.n)}</b><i>${L(c.epi)}</i><div class="trait"><b>${L(tr.name)}</b>: ${L(tr.desc)}</div></div>`; };
    this.modal(`<div class="date">${t('comitiaTitle')} · ${fmtYear(s.year)}</div><h2>${t('electConsul')}</h2><p>${t('comitiaText')}</p>
      <div class="cands">${card(C.cand[0])}${card(C.cand[1])}</div>
      <div class="choices two"><button data-v="0">${t('voteFor', { n: PN(CONSULS[C.cand[0]].n).split(' ').filter(w => !w.endsWith('.')).join(' ') })}</button><button data-v="1">${t('voteFor', { n: PN(CONSULS[C.cand[1]].n).split(' ').filter(w => !w.endsWith('.')).join(' ') })}</button></div>`, card => {
      card.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
        const c = elect(s, +b.dataset.v); if (!c) return this.closeModal();
        const ayes = 97 + Math.floor(Math.random() * 60); // of the 193 centuries
        card.querySelector('.choices').classList.remove('two');
        card.querySelector('.choices').innerHTML = `<div class="centuries">${Array.from({ length: 193 }, (_, k) => `<i class="${k < ayes ? 'y' : ''}" style="animation-delay:${(k * 6)}ms"></i>`).join('')}</div>`;
        this.audio.play('assembly');
        setTimeout(() => {
          this.audio.play('cheer');
          card.querySelector('.choices').insertAdjacentHTML('beforeend', `<div class="verdict yes">${t('elected', { n: PN(c.n), a: ayes })}</div><div style="text-align:center"><button class="go">${t('close')}</button></div>`);
          card.querySelector('.go').onclick = () => { this.closeModal(); this.renderPalette(); this.updateHUD(true); }; // prices may have changed (a decree, a consul)
        }, 1300);
      });
    });
  }

  showHelp() {
    this.modal(`<h2>${t('helpTitle')}</h2>${t('helpBody')}<div style="text-align:center"><button class="go">${t('close')}</button></div>`, card => card.querySelector('.go').onclick = () => this.closeModal(), 'help');
  }

  hasteBtn(card, gl, can) { // a long march (a rushed Republic reads eight chapters before the Empire): the rest may be answered in haste, each still written in the Annals
    if (!this.endKings || gl < 3) return;
    card.insertAdjacentHTML('beforeend', `<button class="haste">${t('haste', { n: gl })}</button>`);
    card.querySelector('.haste').onclick = () => {
      const s = this.s; let k = 0;
      for (let g = 0; g < 20 && s.ev.pending; g++) {
        const e = eventById(s.ev.pending); if (!e) break;
        const ey = e.y; if (ey !== undefined && s.year < ey - 0.5) { const A1 = AGES[s.age]; s.year = ey - 0.5; s.yearF = Math.max(s.yearF, (ey - 1 - A1.start) / (A1.end - A1.start)); }
        const i = Math.max(0, e.choices.findIndex(c => can(c))); chooseEvent(s, i); k++;
        s.ev.pending = endOfKings(s)[0] || null;
      }
      this.endKings = false; this.closeModal(); this.updateHUD(true); this.renderPalette();
      this.toast(t('hasteDone', { n: k })); setTimeout(() => this.doAdvance(), 350);
    };
  }

  doAdvance() {
    const s = this.s, y0 = Math.round(s.year);
    const ek = reqProgress(s).ready ? endOfKings(s) : [];
    if (ek.length) { // the last pages of the kings are read before the Republic is proclaimed
      if (this.modalOpen) return;
      s.ev.pending = ek[0]; this.endKings = true; this.herald = 'ev:' + ek[0];
      const ey = (EVENTS.find(e => e.id === ek[0]) || {}).y; if (ey !== undefined && s.year < ey - 0.5) { const A1 = AGES[s.age]; s.year = ey - 0.5; s.yearF = Math.max(s.yearF, (ey - 1 - A1.start) / (A1.end - A1.start)); this.updateHUD(true); } // and the calendar stays there between the cards (no '563 to 509' leap) // the header shows the card's year: 520, then 509
      this.showEvent(); return;
    }
    if (!advanceAge(s)) return;
    if (s.age === 1 && this.mode === 'play' && !this.r.replay) s.flags.inaug = { from: s.t + 15 }; // Numa is inaugurated on the citadel once Romulus' storm has passed
    this.r.suggest = null; // the first-step arrows belong to the Founding
    if (s.age === 4) this.firstEmp = true; // Augustus is hailed once the age's card is read
    this.audio.play('age'); this.audio.setAge(s.age);
    const A = AGES[s.age];
    this.modal(`${vaseAge(s.age)}<div class="numeral">${ROMAN[s.age]}</div><h2 style="text-align:center">${L(A.name)}</h2><div class="date" style="text-align:center">${fmtYear(A.start)} · ${L(A.motto)}</div><p>${L(A.hist)}</p>${A.start - y0 > 40 ? `<p class="leap">${t('yearsPass', { a: fmtYear(y0), b: fmtYear(A.start), n: A.start - y0 })}${s.age === 4 && y0 < -218 ? ' ' + t('yearsPass4') : ''}</p>` : ''}
      <p><b>${t('newBuildings')}:</b> ${Object.values(BUILDINGS).filter(B => B.age === s.age).map(B => L(B.name)).join(', ')}</p><div style="text-align:center"><button class="go">${t('advanceBtn')}</button></div>`,
      card => card.querySelector('.go').onclick = () => this.closeModal());
    this.renderPalette(); this.updateHUD(true); this.save();
  }

  // ---------------------------------------------------------------- modal
  modal(html, bind, kind = null) {
    this.modalOpen = true; this.modalKind = kind; // kind: a window that only informs (help, annals, laurels), closed by Escape
    const m = $('#modal'); m.hidden = false;
    if (this.proclEmp) { clearTimeout(this.proclT); $('#procl').hidden = true; const e = this.proclEmp; this.proclEmp = null; this.proclaim(e); } // the emperor waits for the card
    const card = m.querySelector('.card'); card.innerHTML = html;
    if (bind) bind(card);
  }
  closeModal() { const S = this.s, later = S && ((S.senate && S.senate.motion && this.herald && this.herald.startsWith('sen:')) || (S.comitia && S.comitia.cand && this.herald && this.herald.startsWith('com:'))); this.modalOpen = false; this.modalKind = null; $('#modal').hidden = true; this.audio.play('click'); if (later) this.heraldAt = performance.now() + 40000; } // the Senate or the Comitia put aside: they sit again in forty seconds, not at once

  // a new emperor: a purple band with his aureus, how he came to the throne and what his character means for the city
  proclaim(emp) {
    clearTimeout(this.proclW); // a hail still waiting behind a card is overtaken by this one (else Marcus, queued at AD 180, would cover Commodus)
    if (this.mode !== 'play') return;
    if (!$('#modal').hidden || (this.world && this.world.isOpen)) { this.proclW = setTimeout(() => { const s = this.s, cur = s && s.age >= 4 && emperorAt(s.year), early = cur && cur.after && !(s.ev && s.ev.seen && s.ev.seen[cur.after]); const who = cur && !early ? cur : emp; this.lastEmp = who.n; this.proclaim(who); }, 1000); return; } // after the card is answered, hail whoever reigns by then (unless his own chapter is still to come: Aurelian after his walls)
    const tr = TRAITS[emp.trait], el = $('#procl');
    el.innerHTML = `${coinSVG(emp.n, 76)}<div><h3>${t('newEmperor', { n: PN(emp.n), tr: L(tr.name) })}</h3><div class="reign">${fmtYear(emp.from)} – ${fmtYear(emp.to)}</div>${emp.how ? `<div class="how">${L(emp.how)}</div>` : ''}<div class="tr"><b>${L(tr.name)}</b>: ${L(tr.desc)}</div></div>`;
    el.hidden = false; el.classList.remove('out'); void el.offsetWidth;
    this.audio.play('age');
    clearTimeout(this.proclT);
    this.proclEmp = emp;
    const hide = () => { this.proclEmp = null; el.classList.add('out'); this.proclT = setTimeout(() => { el.hidden = true; }, 600); };
    el.onclick = hide; this.proclT = setTimeout(hide, innerWidth < 760 ? 4500 : 7000); // on a phone it covers the controls: shorter, and a tap dismisses it
  }
  showEvent() {
    const s = this.s, e = eventById(s.ev.pending);
    if (!e) { s.ev.pending = null; return; }
    if (e.id === 'quirinus' && !this.r.replay) this.r.storm = { t: 0, len: 14 }; // Romulus is wrapped in the storm cloud
    if (e.id === 'raid' && !(s.ev.raidOn && s.world && s.world.owned.includes(s.ev.raidOn))) { s.ev.raidOn = raidTarget(s); if (!s.ev.raidOn) { s.ev.pending = null; return; } } // the raided province must still be the city's
    this.audio.play('event');
    const fxStr = fx => Object.entries(fx).map(([k, v]) => k === 'flood' ? t('floodFx', { n: v }) : `${v > 0 ? '+' : '−'}${Math.abs(v)} ${k === 'pop' ? t('pop') : k === 'happy' ? t('happy') : t(k)}`).join(', ');
    const can = c => { const fx = choiceFx(s, c); return RES.every(r => !(fx[r] < 0) || s.res[r] >= -fx[r]) && !(c.defend && !(s.world && s.world.legions >= 1)); }; // (no legion at hand: none can be sent)
    const RP = e.id === 'raid' && s.ev.raidOn ? regionById(s.ev.raidOn) : null, sub = x => RP ? x.replaceAll('{p}', L(RP.name)).replaceAll('{o}', Math.round(raidOdds(s, RP.id) * 100)) : x.replaceAll('{p}', t('theFrontier')).replace(/ \(\{o\}[^)]*\)/, ''); // the raided province, and the chance a legion holds it
    const any = e.choices.some(can);
    const gl = this.endKings ? endOfKings(s).length : 0; // the march's pages: how many are left before the new age
    this.modal(`${vaseSVG(e.id)}<h2>${sub(L(e.title))}</h2><div class="date">${L(e.date)}${gl > 1 ? ` · <b>${t(gl === 2 ? 'pagesLeft1' : 'pagesLeft', { n: gl - 1 })}</b>` : gl === 1 ? ` · <b>${t('pageLast')}</b>` : ''}</div><p>${sub(L(e.text))}</p>${e.id === 'fall' ? (() => { const W = ['caracalla', 'aurelian', 'basilica'], up = W.filter(k => s.b.some(b => b.k === k)); return `<p class="tally">${up.length === W.length ? t('legacyAll') : t('legacyWorks', { n: up.length, m: W.length, l: W.filter(k => !up.includes(k)).map(k => L(BUILDINGS[k].name)).join(', ') })}</p>`; })() : ''}<div class="choices">${e.choices.map((c, i) => `<button data-i="${i}" ${any && !can(c) ? 'disabled' : ''}>${sub(L(c.label))}<span class="fx">${[fxStr(choiceFx(s, c)), ((ls) => ls.length ? t('loseLand', { r: ls.map(id => L(regionById(id).name)).join(', ') }) : '')([].concat(c.loseLand || []).filter(id => s.world && s.world.owned.includes(id))), c.legion ? t('plusLegion', { n: c.legion }) : ''].filter(Boolean).join(', ')}${c.lasting ? `${fxStr(choiceFx(s, c)) || c.legion ? ' · ' : ''}<b class="lasting">${sub(L(c.lasting))}</b>` : ''}${any && !can(c) ? ' · ' + t(c.defend && !(s.world && s.world.legions >= 1) ? 'why.noLegion' : 'why.cost') : ''}</span></button>`).join('')}</div>`,
      card => (this.hasteBtn(card, gl, can), card).querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const tl = (e.choices[+b.dataset.i] || {}).timelapse; const own0 = s.world ? [...s.world.owned] : []; chooseEvent(s, +b.dataset.i); this.renderPalette(); /* a choice can change prices (the gold of Dacia): the bar shows them at once */
        { const won = s.world ? s.world.owned.filter(id => !own0.includes(id)) : []; if (won.length) setTimeout(() => { // a province won in the telling (Britain, 43; Dacia, 106): shown on the map
          this.toast(`${t('landsWon', { p: won.map(id => L((regionById(id) || {}).name || { en: id })).join(', ') })} <u>${t('openMap')}</u>`, true, 12000);
          const el = $('#toasts').lastChild; el.classList.add('click', 'tomap'); el.onclick = () => { $('#b-world').click(); el.remove(); }; }, 400); }
        { const lost = own0.filter(id => !s.world.owned.includes(id)); if (lost.length) setTimeout(() => { this.audio.play('clash'); /* the frontier breaks: the clash of arms */ // provinces lost in the telling: say which, and where to win them back
          this.toast(`${t(lost.length === 1 ? 'landLost1' : 'landsLost', { p: lost.map(id => L((regionById(id) || {}).name || { en: id })).join(', ') })} <u>${t('openMap')}</u>`, true, 12000);
          const el = $('#toasts').lastChild; el.classList.add('click', 'tomap'); el.onclick = () => { $('#b-world').click(); el.remove(); }; }, 400); } this.closeModal(); this.updateHUD(true); this.renderPalette(); if (this.endKings && s.age >= 1 && s.age <= 3) { this.endKings = !!endOfKings(s).length; setTimeout(() => this.doAdvance(), 350); } if (tl) setTimeout(() => this.startTimelapse(), 400); })); // AD 476: the story ends with the city rising again from its first hut
  }

  // ---------------------------------------------------------------- input
  bindInput() {
    const cv = this.canvas;
    const pointers = new Map();
    let pinch = null, downAt = null, moved = false, panning = false;
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      this.audio.start();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a pointer the browser no longer tracks */ }
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; this.drag = null; this.r.ghost = null; return; }
      if (e.button === 2) { this.selectTool(null); return; }
      downAt = { x: e.clientX, y: e.clientY }; moved = false; this.handsAt = performance.now();
      panning = !this.tool || e.button === 1 || this.mode !== 'play';
      if (!panning && this.mode === 'play') {
        const tile = this.pickTile(e.clientX, e.clientY);
        this.drag = { start: tile, end: tile, painted: new Set(), at: performance.now() };
        if (!BUILDINGS[this.tool]?.line) this.paint(tile);
      }
    });
    cv.addEventListener('pointermove', e => {
      const p = pointers.get(e.pointerId);
      if (pinch && pointers.size === 2) {
        p.x = e.clientX; p.y = e.clientY;
        const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        this.r.pan(mx - pinch.mx, my - pinch.my); // two fingers pan as they pinch, even with a tool in hand
        this.r.zoomAt(d / pinch.d, mx, my); pinch.d = d; pinch.mx = mx; pinch.my = my; return;
      }
      if (p && panning) { this.r.pan(e.clientX - p.x, e.clientY - p.y); }
      if (p) { p.x = e.clientX; p.y = e.clientY; if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 5) moved = true; }
      if (this.tool) this.handsAt = performance.now(); // a tool in hand, aiming
      if (this.mode !== 'play') return;
      const tile = this.pickTile(e.clientX, e.clientY);
      this.r.hover = tile;
      if (this.drag) {
        this.drag.end = tile;
        if (!BUILDINGS[this.tool]?.line) this.paint(tile);
      }
      this.updateGhost(tile);
      this.hoverTip(e, tile);
    });
    const up = e => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (this.mode !== 'play') { downAt = null; return; }
      if (this.drag && BUILDINGS[this.tool]?.line) this.buildLine();
      if (this.drag && this.tool === 'demolish') {}
      if (!this.tool && downAt && !moved && e.button === 0) this.selectAt(this.r.tileAt(e.clientX, e.clientY));
      this.drag = null; downAt = null; panning = false;
      if (this.r.hover) this.updateGhost(this.r.hover);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { $('#tip').hidden = true; this.r.hover = null; this.r.ghost = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.r.zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
    this.keys = new Set();
    window.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      this.keys.add(e.key.toLowerCase());
      if (this.mode === 'timelapse' && e.key === 'Escape') { e.preventDefault(); this.endTimelapse(); return; } // the replay folds like every dialog
      if (this.mode === 'tour' && !$('#tour').hidden) { if (e.key === 'Escape') { e.preventDefault(); $('#tour [data-a=exit]')?.click(); return; } if (e.key === 'ArrowRight') { $('#tour [data-a=next]')?.click(); return; } } // the Tour: Escape leaves it, → goes on
      if (this.modalOpen && this.modalKind) { // a window that asks nothing: Escape closes it, and its own key (H, L) toggles it
        const k0 = e.key.toLowerCase();
        if (e.key === 'Escape' || (k0 === 'h' && this.modalKind === 'help') || (k0 === 'l' && this.modalKind === 'annals')) { e.preventDefault(); this.closeModal(); return; }
      }
      if (this.world && this.world.isOpen && !this.modalOpen && !' +=-'.includes(e.key)) { if (e.key === 'Escape') this.world.close(); return; } // the map has the keyboard while it is open: Escape folds it; space and + / − still set the pace
      if (e.key === 'Escape') { if (this.modalOpen) return; this.selectTool(null); this.r.selected = null; $('#info').hidden = true; }
      if (this.mode === 'play' && !this.modalOpen) {
        if (e.key === ' ') { this.speed = this.speed ? 0 : 1; this.updateHUD(true); e.preventDefault(); }
        // 1–9 pick a tool of the open tab; Tab cycles tabs; X demolish; L annals; H help; + / − speed
        if (/^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#tools .tool')[+e.key - 1]; if (b) b.click(); }
        if (e.key === 'Tab') { e.preventDefault(); const cs = [...document.querySelectorAll('#cats button[data-c]')].filter(b => b.dataset.c !== 'demolish'); const i = cs.findIndex(b => b.dataset.c === this.cat); cs[(i + (e.shiftKey ? cs.length - 1 : 1)) % cs.length].click(); }
        const k = e.key.toLowerCase();
        if (k === 'x') this.selectTool(this.tool === 'demolish' ? null : 'demolish');
        if (k === 'l') this.showAnnals();
        if (k === 'h' || e.key === '?') this.showHelp();
        if (e.key === '+' || e.key === '=') { this.speed = Math.min(4, (this.speed || 0.5) * 2); this.updateHUD(true); }
        if (e.key === '-') { this.speed = this.speed > 1 ? this.speed / 2 : 1; this.updateHUD(true); }
      }
    });
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    // tooltips on HUD
    document.addEventListener('pointerover', e => {
      const el = e.target.closest && e.target.closest('[data-tip]');
      if (!el) return;
      this.showTip(el.dataset.tip, el);
      clearTimeout(this.tipT); if (e.pointerType === 'touch') this.tipT = setTimeout(() => { $('#tip').hidden = true; }, 4000); // on a phone it stays to be read, then gets out of the way
    });
    document.addEventListener('pointerout', e => { if (e.pointerType === 'touch') return; const el = e.target.closest && e.target.closest('[data-tip]'); if (el) $('#tip').hidden = true; });
    // on a phone a tap shows the tip and it stays until the next tap elsewhere (a finger cannot hover)
    document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !(e.target.closest && e.target.closest('[data-tip], #tip'))) $('#tip').hidden = true; }, true);
  }

  paint(tile) {
    const key = tile.x + ',' + tile.y;
    if (this.drag.painted.has(key)) return;
    this.drag.painted.add(key);
    if (this.tool === 'demolish') {
      const r = demolish(this.s, tile.x, tile.y);
      if (r.ok) { this.audio.play('demolish'); if (this.r.selected === r.b) this.r.selected = null; }
      else if (r.why === 'sacred') this.toast(t('why.sacred'));
      return;
    }
    const k = this.tool, sz = BUILDINGS[k].size;
    const { x, y } = this.anchor(tile, sz);
    let r = build(this.s, k, x, y);
    if (!r.ok && r.why !== 'cost' && this.r.suggest) { // a click just beside a gold arrow means the arrow's spot
      const sp = this.r.suggest.find(p => p.sz === sz && Math.max(Math.abs(p.x - sz / 2 - x), Math.abs(p.y - sz / 2 - y)) <= 1);
      if (sp) { const r2 = build(this.s, k, sp.x - sz / 2, sp.y - sz / 2); if (r2.ok) r = r2; }
    }
    if (r.ok && k === 'temple' && this.s.b.filter(b => b.k === 'temple').length === 1 && this.s.age <= 3) this.s.flags.dedic = { from: this.s.t + 1 }; // Jupiter's temple is dedicated with a procession
    if (r.ok) { this.audio.play('build'); this.lastBuild = performance.now(); this.updateHUD(); this.r.suggest = this.suggestSpots(k); }
    else if (this.drag.painted.size === 1) { this.audio.play('error'); const tp = $('#tip'), shown = tp && !tp.hidden && tp.querySelector('.bad');
      if (shown) { tp.classList.remove('shake'); void tp.offsetWidth; tp.classList.add('shake'); } // the refusal is felt: the pointer's note shakes
      const B = BUILDINGS[k], site = (B.cat === 'wonder' || B.size >= 2) && r.why !== 'cost' && this.suggestSpots(k, true);
      if (site && site[0]) { this.toast(`${this.whyText(k, r.why)} <u>${t('showSite')}</u>`, true, 9000); const el = $('#toasts').lastChild; el.classList.add('click'); el.onclick = () => { this.r.centerOn(site[0].x, site[0].y); this.r.suggest = this.suggestSpots(k); el.remove(); }; } // a great work refused: offer to show the good ground
      else if (!shown) this.toast(this.whyText(k, r.why)); } // the pointer's tip already says why: no second notice (touch screens, with no tip, still get the toast)
  }

  lineTiles(a, b) {
    // L-shaped path: along x first, then y
    const out = [];
    const sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    let x = a.x, y = a.y; out.push({ x, y });
    while (x !== b.x) { x += sx; out.push({ x, y }); }
    while (y !== b.y) { y += sy; out.push({ x, y }); }
    return out.slice(0, 80);
  }

  buildLine() {
    let tiles = this.lineTiles(this.drag.start, this.drag.end);
    const R = this.tool === 'aqueduct' && this.r.suggestLine; // a click (not a drag) on the gold route lays the whole route, from the springs, as far as the stone allows
    if (R && tiles.length === 1 && R.some(p => p.x === tiles[0].x && p.y === tiles[0].y)) tiles = R;
    let n = 0, why = null;
    for (const p of tiles) { const r = build(this.s, this.tool, p.x, p.y); if (r.ok) n++; else if (r.why !== 'occupied') why = why || r.why; }
    if (n) this.audio.play('build'); else { this.audio.play('error'); if (why) this.toast(t('why.' + why)); }
    if (this.tool === 'aqueduct') this.r.suggestLine = this.aqueductRoute(); // the route fades once the water flows
    this.updateHUD();
  }

  updateGhost(tile) {
    if (!this.tool) { this.r.ghost = null; return; }
    if (this.tool === 'demolish') { const b = buildingAt(this.s, tile.x, tile.y); this.r.ghost = { k: 'demolish', tiles: b ? [{ x: b.x, y: b.y, ok: false }] : [{ ...tile, ok: false }] }; return; }
    const B = BUILDINGS[this.tool];
    if (B.line && this.drag) {
      const tiles = this.lineTiles(this.drag.start, this.drag.end).map(p => ({ ...p, ok: canPlace(this.s, this.tool, p.x, p.y).ok }));
      for (let i = 0; i < tiles.length; i++) {
        const a = tiles[i - 1], b = tiles[i + 1], c = tiles[i]; let m = 0;
        for (const o of [a, b]) if (o) m |= o.x > c.x ? 1 : o.y > c.y ? 2 : o.x < c.x ? 4 : 8;
        c.mask = m || 5;
      }
      const n = tiles.filter(t => t.ok).length, cost = Object.entries(costOf(this.s, this.tool)).map(([r, v]) => [r, v * n]);
      const label = `${n} × ${L(B.name)} · ` + cost.map(([r, v]) => `${v} ${t(r).toLowerCase()}`).join(' · ');
      this.r.ghost = { k: this.tool, tiles, label, poor: cost.some(([r, v]) => v > this.s.res[r]) };
    } else {
      const sz = B.size, { x, y } = this.anchor(tile, sz);
      const c = canPlace(this.s, this.tool, x, y);
      this.r.ghost = { k: this.tool, tiles: [{ x, y, ok: c.ok, why: c.why }] };
    }
  }

  hoverTip(e, tile) {
    const tip = $('#tip');
    const gt = this.r.ghost && this.r.ghost.tiles.length === 1 && this.r.ghost.tiles[0];
    if (this.tool && gt && gt.ok && BUILDINGS[this.tool].prod) {
      const B = BUILDINGS[this.tool], f = bonusOf(this.s, { k: this.tool, x: gt.x, y: gt.y, id: -1 });
      tip.innerHTML = Object.entries(B.prod).map(([r, v]) => `<b>+${(v * f).toFixed(2)}</b> ${t(r)}${t('perSec')}`).join(' · ') + (Math.abs(f - 1) > 0.01 ? ` <span class="${f > 1 ? 'good' : 'bad'}">(${f > 1 ? '+' : ''}${Math.round((f - 1) * 100)}%)</span>` : '')
        + (() => { // the reasons, in the same words as the info panel; seasons and tools are the same everywhere, so left out
          const ps = bonusParts(this.s, { k: this.tool, x: gt.x, y: gt.y, id: -1 }).filter(([k]) => !k.startsWith('season') && k !== 'ploughs');
          return ps.length ? `<br><small>${ps.map(([k, m]) => `${t('bp.' + k)} ${m >= 1 ? '+' : '−'}${Math.abs(Math.round((m - 1) * 100))}%`).join(' · ')}</small>` : '';
        })();
      this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
    }
    if (this.tool && gt && !gt.ok && gt.why) {
      tip.innerHTML = `<span class="bad">${this.whyText(this.tool, this.r.ghost.tiles[0].why)}</span>`;
      this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
    }
    if (!this.tool) {
      const b = buildingAt(this.s, tile.x, tile.y);
      const Ro = this.r.rostrataAt; // Duilius's column
      if (Ro && Math.floor(Ro[0]) === tile.x && Math.floor(Ro[1]) === tile.y) { tip.innerHTML = `<h4>${t('rostrataT')}</h4>${t('rostrataH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if ((this.r.spoilsAt || []).some(([sx, sy]) => Math.floor(sx) === tile.x && Math.floor(sy) === tile.y)) { tip.innerHTML = `<h4>${t('spoilsT')}</h4>${t('spoilsH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      const ash = !b && (this.s.flags.ash || []).find(([ax, ay, sz, t0]) => tile.x >= ax && tile.x < ax + sz && tile.y >= ay && tile.y < ay + sz && this.s.t - t0 < 240);
      if (ash) { const r = ash[4] === 'r'; tip.innerHTML = `<h4>${t(r ? 'rubbleT' : 'ashT')}</h4>${t(r ? 'rubbleH' : 'ashH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      const Dr = this.r.drillAt; // the legions at drill by the barracks
      if (Dr && this.s.world && this.s.world.legions > 0 && this.r.light().night < 0.5 && tile.x >= Dr[0] && tile.x <= Dr[0] + 1 && tile.y >= Dr[1] && tile.y <= Dr[1] + 2) {
        tip.innerHTML = `<h4>${t('drillT')}</h4>${t('drillH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
      }
      const Lu = this.r.lustrum; // the suovetaurilia going round
      if (Lu && Lu.at && Lu.path && performance.now() - Lu.at[2] < 400 && Math.hypot(tile.x + 0.5 - Lu.at[0], tile.y + 0.5 - Lu.at[1]) < 2) {
        tip.innerHTML = `<h4>${t('lustrumT')}</h4>${t('lustrumH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
      }
      const Lc = this.r.lict; // the ruler walking behind his lictors
      if (Lc && Lc.at && performance.now() - Lc.at[2] < 400 && Math.hypot(tile.x + 0.5 - Lc.at[0], tile.y + 0.5 - Lc.at[1]) < 1.3) {
        const y = this.s.year, kg = y < -509 ? rulerAt(y) : null;
        const em = this.s.age >= 4 ? emperorAt(y) : null;
        const co = !em && !kg && consulOf(this.s);
        tip.innerHTML = `<h4>${em ? PN(em.n) : kg ? `${L(kg.title)} ${PN(kg.n)}` : co ? `${t('consul')} ${PN(co.n)}` : t('lictCons')}</h4>${co ? `<i>${L(co.epi)}</i><br>` : ''}${t('lictors')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
      }
      const first = b && b.k === 'hut' && this.s.age >= 1 && b === this.s.b.filter(o => o.k === 'hut').reduce((a, o) => (o.id < a.id ? o : a), b);
      if (first) { tip.innerHTML = `<h4>Casa Romuli</h4>${t('casaRomuli')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (b && b.alba && b.k === 'domus') { tip.innerHTML = `<h4>${t('albaT')}</h4>${t('albaH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (b && b.sab && b.k === 'hut') { tip.innerHTML = `<h4>${t('sabHutT')}</h4>${t('sabHutH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (b) { const B = BUILDINGS[b.k]; tip.innerHTML = `<h4>${L(B.name)}</h4>${this.r.abandoned(b) ? `<i>${t(this.s.ev.seen.carthago ? 'emptyH2' : 'emptyH')}</i><br>` : ''}${L(B.desc)}${b.k === 'colosseum' && gamesOn(this.s) ? `<br><small class="good">${t(this.s.flags.games.naval && this.s.t - this.s.flags.games.from < 70 ? 'gamesNaval' : this.s.year >= 404 ? 'gamesLate' : 'gamesNow', { n: Math.ceil(this.s.flags.games.until - this.s.t) })}</small>` : ''}${b.k === 'farm' && isFloodplain(this.s, b.x, b.y) ? `<br><small class="${flooding(this.s) ? 'bad' : 'good'}">${t(flooding(this.s) ? 'flooded' : 'alluvial')}</small>` : ''}${B.hist && b.k !== 'road' && b.k !== 'wall' ? `<div class="hist">${L(B.hist)}</div>` : ''}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (this.r.tombs && this.r.tombs.some(o => o.x === tile.x && o.y === tile.y)) { tip.innerHTML = `<h4>${t('tombsT')}</h4>${t('tombs')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (!b && this.s.age >= 2 && this.s.age <= 5 && tile.x === 45 && tile.y === 20) { tip.innerHTML = `<h4>${t('springsT')}</h4>${t('springsH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      { const Au = this.r.aureaAt; if (!b && Au && tile.x >= Au[0] && tile.x <= Au[0] + 3 && tile.y >= Au[1] && tile.y <= Au[1] + 2) { tip.innerHTML = `<h4>${t('aureaT')}</h4>${t('aureaH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      { const Ma = this.r.marcusAt; if (!b && Ma && tile.x === Ma[0] && tile.y === Ma[1]) { tip.innerHTML = `<h4>${t('marcusT')}</h4>${t('marcusH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } } { const La = this.r.lateranAt; if (!b && La && tile.x >= La[0] && tile.x <= La[0] + 1 && tile.y >= La[1] && tile.y <= La[1] + 1) { tip.innerHTML = `<h4>${t('lateranT')}</h4>${t('lateranH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      { const Pa = this.r.paxAt; if (!b && Pa && tile.x === Pa[0] && tile.y === Pa[1]) { tip.innerHTML = `<h4>${t('paxT')}</h4>${t('paxH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      { const Tb = this.r.tablesAt; if (!b && Tb && tile.x === Tb[0] && tile.y === Tb[1]) { tip.innerHTML = `<h4>${t('tablesT')}</h4>${t('tablesH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      const Mk = this.s.flags.marks; // Romulus' marks on the Capitoline (see drawCapitolMarks)
      if (Mk && !b && Mk.asylum && this.r.markClear && this.r.markClear(16, 21) && Math.hypot(tile.x + 0.5 - 16.5, tile.y + 0.5 - 21.5) < 1) { tip.innerHTML = `<h4>${t('asylumT')}</h4>${t('asylumH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      { const cp = this.r.circusOn() && this.r.circ && this.r.circ.p; if (!b && cp && tile.x >= cp.x && tile.x < cp.x + 7 && tile.y >= cp.y && tile.y < cp.y + 3) { tip.innerHTML = `<h4>${t('circusT')}</h4>${t('circusH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      if (Mk && !b && Mk.quirinus && this.r.qs && tile.x === this.r.qs.x && tile.y === this.r.qs.y) { tip.innerHTML = `<h4>${t('quirinusT')}</h4>${t('quirinusH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      { const C = this.s.comitia, cs = C && (C.cand || this.s.t - C.at < 15) && this.r.campusSpot(); // election day: the voting pens
        if (cs && !b && Math.abs(tile.x - cs.x) <= 1 && Math.abs(tile.y - cs.y) <= 1) { tip.innerHTML = `<h4>${t('saeptaT')}</h4>${t('saeptaH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      if (Mk && !b && Mk.campus && this.r.cs && tile.x === this.r.cs.x && tile.y === this.r.cs.y) { tip.innerHTML = `<h4>${t('campusT')}</h4>${t('campusH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (Mk && !b && Mk.feretrius && this.r.markClear && this.r.markClear(17, 23) && Math.hypot(tile.x + 0.5 - 17.5, tile.y + 0.5 - 23.2) < 1) { tip.innerHTML = `<h4>${t('feretriusT')}</h4>${t('feretriusH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      const h = hillAt(tile.x, tile.y);
      { const Lu = this.s.age <= 2 && this.r.lupSpot(); if (!b && Lu && Math.abs(tile.x + 0.5 - Lu[0]) < 1 && Math.abs(tile.y + 0.5 - Lu[1]) < 1) { tip.innerHTML = `<h4>${t('lupcT')}</h4>${t('lupcH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; } }
      if (!b && this.r.parilia(this.r.light().night) && this.r.parSpots().some(([x, y]) => Math.abs(tile.x + 0.5 - x) < 1 && Math.abs(tile.y + 0.5 - y) < 1)) { tip.innerHTML = `<h4>${t('parT')}</h4>${t('parH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      const P0 = { x: 21, y: 28 }, d = Math.hypot(tile.x + 0.5 - P0.x, (tile.y + 0.5 - P0.y) / 0.9);
      if (this.r.lupercalia() >= 0 && Math.abs(d - 3.7) < 0.6) { tip.innerHTML = `<h4>${t('lupT')}</h4>${t('lupH')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      if (Math.abs(d - 3.3) < 0.45) { const Fu = this.s.flags.furrow, live = Fu && this.s.t >= Fu.from && this.s.t < Fu.from + (Fu.dur || 24) + 8; tip.innerHTML = live ? `<h4>${t('furrowT')} · 753 BC</h4>${t('furrowH')}` : `<h4>Pomerium</h4>${t('pomerium')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
      const br = this.r.bridge; // the bridge over the Tiber, once it stands
      if (br && br.x0 >= 0 && tile.y === 31 && tile.x >= br.x0 - 1 && tile.x <= br.x1 + 1 && (this.s.age > 1 || (this.s.age === 1 && this.s.year >= -642))) {
        tip.innerHTML = `<h4>${this.s.age >= 3 ? 'Pons Aemilius' : 'Pons Sublicius'}</h4>${t(this.s.age >= 3 ? 'pontAem' : 'pontSub')}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return;
      }
      if (h && !buildingAt(this.s, tile.x, tile.y)) { tip.innerHTML = `<h4>${L(h.name)}</h4>${t('hill_' + h.id)}`; this.placeTip(e.clientX + 16, e.clientY + 16); tip.hidden = false; return; }
    }
    tip.hidden = true;
  }

  showTip(key, el) {
    const tip = $('#tip'); const s = this.s;
    let html = '';
    if (key.startsWith('b:')) {
      const k = key.slice(2), B = BUILDINGS[k];
      const parts = [];
      if (B.house) parts.push(`${B.house} ${t('houses')}`);
      if (B.jobs) parts.push(`${B.jobs} ${t('jobs')}`);
      if (B.prod) for (const [r, v] of Object.entries(B.prod)) parts.push(`+${v} ${t(r)}${t('perSec')}`);
      if (B.amen) parts.push(`+${B.amen} ${t('amen')}`);
      html = `<h4>${L(B.name)}</h4>${L(B.desc)}<br><b>${t('cost')}:</b> ${costStr(s ? costOf(s, k) : B.cost)}${parts.length ? '<br>' + parts.join(' · ') : ''}${s && B.age > s.age ? `<br><span class="bad">${t('unlock')} ${L(AGES[B.age].name)}</span>` : ''}${s && yearLocked(s, k) ? `<br><span class="bad">${t('fromYear', { w: L(B.yearBy), y: fmtYear(B.yearFrom) })}</span>` : ''}<div class="hist">${L(B.hist)}</div>`;
    } else if (key.startsWith('res:')) {
      const k = key.slice(4);
      const label = k === 'pop' ? t('pop') : k === 'happy' ? t('happy') : t(k);
      const e = this.econ || (s && economy(s));
      html = `<h4>${label}</h4>`;
      if (e && RES.includes(k)) {
        let prod = 0; for (const b of s.b) { const B = BUILDINGS[b.k]; if (B.prod && B.prod[k]) prod += B.prod[k] * bonusOf(s, b) * e.staff; }
        const tax = k === 'gold' && s.age >= 1 ? s.pop * 0.004 : 0;
        const eat = k === 'food' ? s.pop * 0.045 : 0;
        html += `${t('tipProd')}: <b>+${(prod + tax).toFixed(2)}</b>${t('perSec')}` + (eat ? `<br>${t('tipEat')}: <b>−${eat.toFixed(2)}</b>${t('perSec')}` : '') + `<div class="hist">${t('tipRes.' + k)}</div><div class="hist">${t('tipHist.' + k)}</div>`;
      } else if (k === 'pop' && e) html += `${Math.floor(s.pop)} / ${e.housing} ${t('housing')}<br>${t('jobs')}: ${Math.round(e.workforce)} / ${e.jobs}<div class="hist">${t('tipRes.pop')}</div><div class="hist">${t('tipHist.pop')}</div>`;
      else if (k === 'happy' && e) html += `${t('amenFrom')}: <b>+${Math.round(e.amen)}</b><div class="hist">${t('tipRes.happy')}</div><div class="hist">${t('tipHist.happy')}</div>`;
    } else if (key === 'games') {
      html = `<h4>${t('holdGames')}</h4>${t('gamesTip')}<div class="hist">${t('gamesHist')}</div>`;
    } else if (key === 'omen') {
      const late = s && s.age === 6 && s.year >= 392; // Theodosius forbids the old sacrifices (391-392): the city prays in its churches instead
      html = `<h4>${t(late ? 'prayers' : 'auspices')}</h4>${t('omenTip')}<div class="hist">${t(late ? 'prayersHist' : 'omenHist')}</div>`;
    } else if (key === 'age' && s) {
      const A = AGES[s.age];
      const ru = rulerAt(s.year);
      const emp = s.age >= 4 ? emperorAt(s.year) : null, tr = emp && TRAITS[emp.trait];
      html = `<h4>${ROMAN[s.age]} · ${L(A.name)}</h4><span class="date">${fmtYear(A.start)} – ${fmtYear(A.end)}</span>${ru && ru.from ? `<br>${L(ru.title)}: <b>${PN(ru.n)}</b>, ${L(ru.epi)} (${ru.from === ru.to ? fmtYear(ru.from) : `${fmtYear(ru.from)} – ${fmtYear(ru.to)}`})${TRAITS[ru.trait] ? `<br><b>${L(TRAITS[ru.trait].name)}</b>: ${L(TRAITS[ru.trait].desc)}<div class="hist">${L(TRAITS[ru.trait].quote)}</div>` : ''}` : ''}`
        + `<br>${t('seasons')[seasonOf(s).i]}: ${t('seasonFx')[seasonOf(s).i]}`
        + this.keptHTML(s)
        + ((c => c ? `<br>${t('consul')}: <b>${PN(c.n)}</b>, ${L(c.epi)}<br><b>${L(CONSUL_TRAITS[c.trait].name)}</b>: ${L(CONSUL_TRAITS[c.trait].desc)}` : '')(consulOf(s)))
        + (s.age <= 1 ? `<div class="kings">${KINGS.map(k => `<div class="${ru && ru.n === k.n ? 'now' : s.year > k.to ? 'past' : ''}"><b>${PN(k.n)}</b><span>${fmtYear(k.from)} – ${fmtYear(k.to)}</span></div>`).join('')}</div>` : '')
        + (emp ? `<div class="coinrow">${coinSVG(emp.n, 56)}</div>${t('emperor')}: <b>${PN(emp.n)}</b> (${fmtYear(emp.from)} – ${fmtYear(emp.to)})<br><b>${L(tr.name)}</b>: ${L(tr.desc)}<div class="hist">${L(tr.quote)}</div>` : `<div class="hist">${L(A.hist)}</div>`);
    }
    if (!html) return;
    tip.innerHTML = html; tip.hidden = false;
    const r = el.getBoundingClientRect(), side = el.closest && el.closest('#goals, #omen');
    if (side && innerWidth >= 600) { const pr = side.getBoundingClientRect(); this.placeTip(pr.right + 10, r.top); return; } // beside the goals, not over the goal just clicked
    this.placeTip(r.left, r.top > innerHeight / 2 ? r.top - tip.offsetHeight - 8 : r.bottom + 8);
  }
  placeTip(x, y) {
    const tip = $('#tip');
    tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, x)) + 'px';
    tip.style.top = Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, y)) + 'px';
  }

  selectAt(tile) {
    const b = buildingAt(this.s, tile.x, tile.y);
    this.r.selected = b;
    const el = $('#info');
    if (!b) { el.hidden = true; if (this.s.age === 0 && !(this.pickHint && performance.now() - this.pickHint < 6000)) { this.pickHint = performance.now(); this.toast(t('pickTool')); this.flashPalette(); } return; }
    this.audio.play('click');
    const B = BUILDINGS[b.k];
    const rows = [];
    if (B.house) rows.push([t('houses'), houseCap(this.s, b)]);
    if (B.prod) for (const [r, v] of Object.entries(B.prod)) rows.push([t(r), '+' + (v * bonusOf(this.s, b) * (this.econ?.staff ?? 1)).toFixed(2) + t('perSec')]);
    const parts = bonusParts(this.s, b);
    if (parts.length) rows.push([t('bonuses'), parts.map(([k, m]) => `<span class="bp ${m >= 1 ? 'up' : 'dn'}">${t('bp.' + k)} ${m >= 1 ? '+' : '−'}${Math.abs(Math.round((m - 1) * 100))}%</span>`).join(' ')]);
    if (B.jobs) rows.push([t('jobs'), B.jobs]);
    if (B.amen) rows.push([t('amen'), '+' + B.amen]);
    const casa = this.s.flags.casaRomuli && b.x === this.s.flags.casaRomuli.x && b.y === this.s.flags.casaRomuli.y && b.k === 'hut';
    let laws = '';
    if (b.k === 'curia') { // the laws of Rome, and when the Senate sits next
      const S = senateState(this.s);
      laws = `<h4 class="laws">${t('laws')}</h4>` + (S.passed.length ? S.passed.map(id => { const d = decreeById(id); return d ? `<div class="law"><b>${L(d.title)}</b> <span class="date">${L(d.date)}</span><br><small>${this.fxText(d)}</small></div>` : ''; }).join('') : `<div class="law"><small>${t('noLaws')}</small></div>`)
        + (S.motion ? '' : `<div class="law"><small>${t('nextSitting', { n: Math.max(0, Math.ceil(S.next - this.s.t)) })}</small></div>`);
    }
    if (b.k === 'market') { // trade a surplus for gold, or gold for what is short
      laws = `<h4 class="laws">${t('trade')}</h4><div class="trades">` + TRADES.map(x => {
        const f = tradeFactor(this.s, x.id), fmt = o => Object.entries(o).map(([r, v]) => `${Math.round(v * (o === x.get ? f : 1))} ${t(r)}`).join(' ');
        return `<button data-tr="${x.id}" ${canTrade(this.s, x.id) ? '' : 'disabled'}>${fmt(x.give)} → <b>${fmt(x.get)}</b></button>`;
      }).join('') + `</div>`;
    }
    el.innerHTML = `<h2>${casa ? 'Casa Romuli' : L(B.name)}</h2><div>${L(B.desc)}</div>${rows.map(r => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}${laws}<div class="hist">${L(B.hist)}</div>${casa ? '' : `<button data-a="demo">${PICK} ${t('demolish')}</button>`}<button data-a="close">${t('close')}</button>`;
    el.hidden = false;
    const d = el.querySelector('[data-a=demo]'); if (d) d.onclick = () => { demolish(this.s, b.x, b.y); this.audio.play('demolish'); el.hidden = true; this.r.selected = null; };
    el.querySelector('[data-a=close]').onclick = () => { el.hidden = true; this.r.selected = null; };
    el.querySelectorAll('[data-tr]').forEach(btn => btn.onclick = () => { if (trade(this.s, btn.dataset.tr)) { this.audio.play('coin'); this.updateHUD(true); this.selectAt(tile); } });
  }

  toast(msg, html, ms) {
    if (!msg) return;
    const same = [...$('#toasts').children].find(e => html ? e.classList.contains('gold') && e.innerHTML === msg : !e.classList.contains('gold') && e.textContent === msg); // (a scene told twice, e.g. two triumphs at a gateway: one toast) // the same words again (a second click on a taken tile): one toast, brought last and held a little longer
    if (same) { clearTimeout(same._t); $('#toasts').appendChild(same); same._t = setTimeout(() => same.remove(), ms || 4200); return; }
    const el = document.createElement('div'); el.className = 'toast' + (html ? ' gold' : '');
    if (html) el.innerHTML = msg; else el.textContent = msg;
    $('#toasts').appendChild(el);
    el._t = setTimeout(() => el.remove(), ms || (html ? 6000 : 4200));
    const cap = innerWidth < 760 ? 2 : 4; // phones keep the map in view
    while ($('#toasts').children.length > cap) { const T = $('#toasts'), plain = [...T.children].find(e => !e.classList.contains('click')); (plain || T.firstChild).remove(); } // a 'Watch ›' scene outlasts plain news
  }

  drainFeed() {
    const s = this.s;
    while (s.feed.length) {
      const f = s.feed.shift();
      if (f.key === 'eventDone') continue;
      if (f.key === 'ach') { this.laurel(f.args.id); continue; }
      if (f.key === 'collapse') { this.audio.play('demolish'); setTimeout(() => this.audio.play('demolish'), 180); }
      if (f.key === 'fire') { if (s.t - (this.fireToastT ?? -1e9) < 45) continue; this.fireToastT = s.t; if (s.b.some(b => b.k === 'vigiles')) f.key = 'fireV'; } // one alarm, not twenty: a crowded city burns often
      const args = { ...f.args };
      if (f.key === 'newAge') args.age = L(AGES[args.age].name);
      if (args.id && regionById(args.id)) args.p = L(regionById(args.id).name); // a province named in the news
      if (f.key === 'raidHeld') this.audio.play('cheer');
      this.toast(t('feed.' + f.key, args));
    }
  }

  laurels() { try { return JSON.parse(STORE.getItem('roma.laurels') || '{}'); } catch { return {}; } }
  laurel(id) {
    const a = achById(id); if (!a) return;
    const all = this.laurels(); all[id] = all[id] || Date.now(); STORE.setItem('roma.laurels', JSON.stringify(all));
    this.audio.play('laurel');
    this.toast(`<span class="wr">${WREATH}</span> ${t('laurelWon')}: <b>${L(a.name)}</b> · <i>${L(a.desc)}</i>`, true, 7000); // won, not a task: its deed is shown as done
  }
  showLaurels() {
    const mine = this.s.ach || {}, all = this.laurels();
    const n = ACHIEVEMENTS.filter(a => mine[a.id] || all[a.id]).length;
    this.modal(`<h2>${t('laurels')}</h2><div class="date">${n} / ${ACHIEVEMENTS.length}</div><div class="laurels">${ACHIEVEMENTS.map(a => `<div class="${mine[a.id] ? 'got' : all[a.id] ? 'once' : ''}">${WREATH}<b>${L(a.name)}</b><small>${L(a.desc)}</small></div>`).join('')}</div><p class="small">${t('laurelsNote')}</p><div style="text-align:center"><button class="go">${t('close')}</button></div>`,
      card => card.querySelector('.go').onclick = () => this.closeModal(), 'laurels');
  }

  // test & debug helpers
  tileToScreen(x, y) { const m = mapOf(this.s); const e = m.elev[y * m.n + x]; const w = this.r.gp(x + 0.5, y + 0.5); const r = this.r; return { x: (w[0] - r.cam.x) * r.cam.z + r.cv.width / 2 / r.dpr, y: (w[1] - r.cam.y) * r.cam.z + r.cv.height / 2 / r.dpr, e }; } // the exact inverse of renderer.toWorld
  cheatGoals() { topUp(this.s); this.updateHUD(true); }
  debugBuild(k, x, y) { return build(this.s, k, x, y); }

  save() { if (this.mode === 'play' && this.s) { saveTo(STORE, this.s); this.lastSave = performance.now(); } }

  // ---------------------------------------------------------------- loop
  loop(now) {
    requestAnimationFrame(n => this.loop(n));
    let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    this.fpsAcc = (this.fpsAcc || 0) * 0.95 + dt * 0.05; this.fps = 1 / this.fpsAcc;
    const kp = 600 * dt;
    if (this.keys.has('arrowleft') || this.keys.has('a')) this.r.pan(kp, 0);
    if (this.keys.has('arrowright') || this.keys.has('d')) this.r.pan(-kp, 0);
    if (this.keys.has('arrowup') || this.keys.has('w')) this.r.pan(0, kp);
    if (this.keys.has('arrowdown') || this.keys.has('s')) this.r.pan(0, -kp);
    if (this.mode === 'play') {
      if (!this.modalOpen && this.speed > 0) {
        this.acc += dt * this.speed;
        let n = 0;
        while (this.acc >= 0.25 && n++ < 20) { this.econ = step(this.s, 0.25); this.acc -= 0.25; if (this.speed >= 4) this.unhurried(); }
      } else this.econ = economy(this.s);
      const busy = this.tool && performance.now() - (this.lastBuild || 0) < 6000; // never snatch the click of someone building
      const drawing = this.drag && performance.now() - (this.drag.at || 0) < 8000; // nor a line being drawn (a lost pointer-up cannot hold the Senate back for long)
      const pn = performance.now(), aiming = this.tool && pn - (this.handsAt || 0) < 2500; // a tool in hand over the map: about to build
      const S0 = this.s, want = this.modalOpen ? null : S0.ev.pending ? 'ev:' + S0.ev.pending : S0.senate && S0.senate.motion ? 'sen:' + S0.senate.motion : S0.comitia && S0.comitia.cand ? 'com:' + S0.comitia.cand.join() : null;
      if (!want) this.herald = null;
      else {
        if (this.herald !== want) { // a herald first: the card follows in a few seconds, never in the middle of a stroke
          this.herald = want; this.heraldAt = pn;
          const kind = want.slice(0, want.indexOf(':'));
          if (kind === 'ev') { const ev = EVENTS.find(e => e.id === S0.ev.pending); this.toast(t('heraldEvent', { e: ev ? L(ev.title) : '' })); if (ev && ev.story && S0.age <= 1 && this.speed > 1) { this.speed = 1; this.updateHUD(true); } } // a chapter of the kings is read at the pace of a reader, not of the fast-forward
          else if (kind === 'com') this.toast(t('heraldComitia')); // the Senate has its own herald: the senators seen walking to the Curia
        }
        const held = (busy || drawing || aiming) && pn - this.heraldAt < 20000; // but no one may hold the city's business back for long
        if (!held && pn - this.heraldAt > 3000) { const k = want.slice(0, want.indexOf(':')); if (k === 'ev') this.showEvent(); else if (k === 'sen') this.showSenate(); else this.showComitia(); }
      }
      const Sf = S0.flags.scipio; // and Scipio's road to Zama
      if (Sf && this.sciSeen !== Sf.from && S0.t >= Sf.from && S0.t - Sf.from < 10 && !this.modalOpen) {
        this.sciSeen = Sf.from; this.toast(`${t('scipioMap')} <u>${t('seeMap')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click'); el.onclick = () => { $('#b-world').click(); el.remove(); };
      }
      const Hf = S0.flags.hannibal; // Hannibal's road is drawn on the map: say so, and open it on a click
      if (Hf && this.hanSeen !== Hf.from && S0.year >= -225 && S0.t >= Hf.from && S0.t - Hf.from < 10 && !this.modalOpen) {
        this.hanSeen = Hf.from; this.audio.play('march'); this.toast(`${t('hannibalMap')} <u>${t('seeMap')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click'); el.onclick = () => { $('#b-world').click(); el.remove(); };
      }
      this.drainFeed();
      this.hudT = (this.hudT || 0) + dt;
      if (this.hudT > 0.25) { this.hudT = 0; this.updateHUD(); }
      if (now - this.lastSave > 10000) this.save();
    } else if (this.mode === 'tour') this.stepTour(dt);
    else if (this.mode === 'timelapse') this.stepTimelapse(dt);
    else if (this.mode === 'title') { this.r.cam.x += dt * 6; if (this.r.cam.x > 2600) this.r.cam.x = 600; }
    if (this.world && this.world.isOpen) { if (this.mode !== 'play') this.world.close(); else this.world.frame(dt); }
    this.r.hideLabels = this.mode !== 'play';
    if (this.r.events && this.r.events.length) { // a monument finished rising
      for (const ev of this.r.events.splice(0)) if (ev.type === 'triumph' && this.mode === 'play') {
        this.audio.play('triumph'); this.toast(`<span class="wr">${WREATH}</span> ${t('triumph')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click'); // follow the chariot
        el.onclick = () => { const T = this.r.triumph; if (!T || !T.path) return; const P = T.path, d = Math.max(0, Math.min(P.length - 1, Math.floor(T.head - 7 * 0.55))); this.r.glideTo(P[d][0], P[d][1], 2.6); el.remove(); };
      }
      else if (ev.type === 'siege' && this.mode === 'play') {
        this.audio.play(ev.held ? 'event' : 'omenBad'); this.toast(`${ev.sab ? t(ev.held ? 'tarpeiaHeld' : 'tarpeiaLost') : t(ev.held ? 'siegeHeld' : ev.open ? 'siegeOpen' : 'siegeLost', { e: t(ev.gaul ? 'theGauls' : ev.volsci ? 'theVolsci' : ev.punic ? 'theHannibal' : 'theVeii') })} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const S = this.r.siege; if (S) this.r.glideTo(S.tgt.x - 2, S.tgt.y - 2, 2.2); el.remove(); };
      }
      else if (ev.type === 'stones' && this.mode === 'play') this.audio.play('stones');
      else if (ev.type === 'duel' && this.mode === 'play') this.toast(t('duelWon'));
      else if (ev.type === 'duelStart' && this.mode === 'play') {
        this.toast(`${t(ev.won ? 'duelStart' : 'duelPeace')} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const D = this.r.duel; if (D) this.r.glideTo(D.c.x - 1, D.c.y, 2.4); el.remove(); };
      }
      else if (ev.type === 'bridgeCut' && this.mode === 'play') {
        this.audio.play('timber'); this.toast(`${t('bridgeCut')} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const B = this.r.bridge; if (B && B.x0 >= 0) this.r.glideTo((B.x0 + B.x1) / 2 + 0.5, 31.5, 2.6); el.remove(); };
      }
      else if (ev.type === 'clash' && this.mode === 'play') this.audio.play('clash');
      else if (ev.type === 'geese' && this.mode === 'play') this.audio.play('geese');
      else if ((ev.type === 'pyre' || ev.type === 'pyreAug') && this.mode === 'play') {
        this.toast(`${t(ev.type === 'pyreAug' ? (this.s.flags.pyre && this.s.flags.pyre.eagle ? 'pyreAugEagle' : 'pyreAug') : 'pyreGo')} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const P = this.r.pyreAt; if (P) this.r.glideTo(P[0], P[1], 2.4); el.remove(); };
      }
      else if (ev.type === 'sejanus' && this.mode === 'play') {
        this.toast(`${t('sejanusGo')} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const M = this.r.sejMid; if (M) this.r.glideTo(M[0], M[1], 2.8); el.remove(); };
      }
      else if (ev.type === 'matres' && this.mode === 'play') {
        this.toast(`${t('matresGo')} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const M = this.r.matresMid; if (M) this.r.glideTo(M[0], M[1], 1.4); el.remove(); };
      }
      else if (ev.type === 'thunder') { if (this.audio.ctx) this.audio.thunder(this.audio.ctx.currentTime + 0.05 + Math.random() * 0.3); }
      else if (ev.type === 'inaug') { this.audio.play('lituus'); if (this.mode === 'play') this.toast(`<span class="wr">${WREATH}</span> ${t('inaugDone')}`, true, 11000); }
      else if (ev.type === 'dedic') { this.audio.play('omenGood'); if (this.mode === 'play') this.toast(`<span class="wr">${WREATH}</span> ${t('dedicDone')}`, true, 11000); }
      else if (ev.type === 'vultures') { this.audio.play('omenGood'); if (this.mode === 'play') this.toast(`<span class="wr">${WREATH}</span> ${t('furrowDone')}`, true, 11000); }
      else if (ev.type === 'plough' && this.mode === 'play') {
        this.toast(`${t('ploughBack')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const B = this.r.ploughFarm; if (B) this.r.glideTo(B.x + 0.5, B.y + 0.5, 3); el.remove(); };
      }
      else if (ev.type === 'senate' && this.mode === 'play') {
        this.toast(`${t('senateGathers')} <u>${t('watch')}</u>`, true, 9000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { this.r.glideTo(ev.x + 0.5, ev.y + 1, 3); el.remove(); };
      }
      else if (ev.type === 'lustrum' && this.mode === 'play') {
        this.audio.play('march'); this.toast(`${t('lustrum')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const M = this.r.lustrum; if (M && M.path) { const P = M.path[Math.max(0, Math.min(M.path.length - 1, Math.floor(M.head - 2)))]; this.r.glideTo(P[0], P[1], 2.8); } el.remove(); };
      }
      else if (ev.type === 'plebs' && this.mode === 'play') {
        this.audio.play('march'); this.toast(`${t('plebsBack')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const M = this.r.plebs; if (M && M.path) { const P = M.path[Math.max(0, Math.min(M.path.length - 1, Math.floor(M.head - 5)))]; this.r.glideTo(P[0], P[1], 2.6); } el.remove(); };
      }
      else if (ev.type === 'march' && this.mode === 'play') {
        this.audio.play('march'); this.toast(`${t('marchOut', { r: L(regionById(ev.to).name) })}${ev.seen ? ` <u>${t('watch')}</u>` : ''}`, true, 12000);
        const el = $('#toasts').lastChild; if (ev.seen) el.classList.add('click');
        if (ev.seen) el.onclick = () => { if (this.world && this.world.isOpen) this.world.close(); const M = this.r.march; if (M && M.path) { const P = M.path[Math.min(M.path.length - 1, Math.floor(M.head))]; this.r.glideTo(P[0], P[1], 2.6); } el.remove(); };
      }
      else if (ev.type === 'exile' && this.mode === 'play') {
        this.audio.play('exile'); this.toast(`${t('exile')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const E = this.r.exile; if (E && E.path) { const P = E.path[Math.min(E.path.length - 1, Math.floor(E.head))]; this.r.glideTo(P[0], P[1], 2.6); } el.remove(); };
      }
      else if (ev.type === 'eagle' && this.mode === 'play') {
        this.audio.play('eagle'); this.toast(`${t('eagleSeen')} <u>${t('watch')}</u>`, true, 11000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { this.r.glideTo(ev.at.x, ev.at.y - 1, 2.6); el.remove(); };
      }
      else if (ev.type === 'ludi' && this.mode === 'play') {
        this.audio.play('games'); this.toast(`<span class="wr">${WREATH}</span> ${t(ev.consus ? 'consualia' : 'ludi')} <u>${t('watch')}</u>`, true, 14000);
        const el = $('#toasts').lastChild; el.classList.add('click');
        el.onclick = () => { const L = this.r.ludi; if (L && L.at) this.r.glideTo(L.at.x + 3.5, L.at.y + 1.5, 2.4); el.remove(); };
      }
      else if (ev.type === 'monument' && this.mode === 'play') {
        this.audio.play('laurel'); this.toast(`<span class="wr">${WREATH}</span> ${t(/^Baths\b|Walls$/.test(BUILDINGS[ev.b.k].name.en) ? 'monumentDoneP' : 'monumentDone', { n: ((nm) => getLang() === 'en' && !/'s /.test(nm) ? 'The ' + nm : nm)(L(BUILDINGS[ev.b.k].name)) })} <u>${t('watch')}</u>`, true, 12000);
        const el = $('#toasts').lastChild, sz = BUILDINGS[ev.b.k].size; el.classList.add('click');
        el.onclick = () => { this.r.glideTo(ev.b.x + sz / 2, ev.b.y + sz / 2, 2.6, 2.4); el.remove(); };
      }
    }
    try { this.r.frame(now, dt); } catch (err) { if (!this.frameErr) { this.frameErr = true; console.error(err); } } // report once, keep the city alive
    if (this.audio.ctx) { this.audio.setNight(this.r.light().night, this.s ? seasonOf(this.s).i : 0); this.audio.setTod(this.r.tod); this.audio.setRain(this.r.rain); const s = this.s, live = s && this.mode !== 'title';
      const cheer = live && (gamesOn(s) || (s.flags.ludi && s.flags.ludi.until > s.t) || (s.flags.triumph && s.t - s.flags.triumph.from < 25));
      let races = 0; // the Circus by day: its crowd murmurs when the eye is near (the races run, see drawRaces)
      if (live && !cheer && this.r.light().night < 0.6 && this.r.cam.z > 0.8) { const C = s.b.find(b => b.k === 'circus'); if (C) { const c = this.r.tileAt(this.canvas.clientWidth / 2, this.canvas.clientHeight / 2), d = Math.hypot(c.x - C.x - 1.5, c.y - C.y - 1.5); races = clamp(1 - d / 9, 0, 1) * 0.45; } }
      this.audio.setCrowd(cheer ? 1 : races);
      this.audio.setTown(live ? Math.min(1, s.pop / 300) * clamp((this.r.cam.z - 0.4) / 1.4, 0.15, 1) * (1 - 0.7 * this.r.light().night) : 0); }
  }
}

function costStr(c) {
  if (!Object.keys(c).length) return t('free');
  return Object.entries(c).map(([k, v]) => `${v}<i class="ri">${ICON[k]}</i>`).join(' ');
}
const SPEAKER = on => `<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${on ? '<path d="M16 8q3 4 0 8M18.5 5.5q5 6.5 0 13" stroke="currentColor" stroke-width="1.6" fill="none"/>' : '<path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="1.8"/>'}</svg>`;
const PICK = '<svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align:-2px"><path d="M3 8q9-7 18 0q-9-3-18 0z" fill="#c9c2b0"/><path d="M12 6l-1 16h2z" fill="#a07a4a"/></svg>';
const BIRD = '<svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><path d="M2 12q5-6 10 0q5-6 10 0q-5-3-10 2q-5-5-10-2z" fill="currentColor"/></svg>';
// season dial: the icon of the season inside a ring that fills as it passes
const SEASON_ICON = (i, f) => {
  const col = ['#8fc46a', '#f2c24a', '#d9823a', '#9fb6d6'][i];
  const a = f * Math.PI * 2, x = 13 + 11 * Math.sin(a), y = 13 - 11 * Math.cos(a);
  const ring = `<circle cx="13" cy="13" r="11" fill="none" stroke="#ffffff22" stroke-width="2"/><path d="M13,2 A11,11 0 ${f > 0.5 ? 1 : 0},1 ${x.toFixed(2)},${y.toFixed(2)}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round"/>`;
  const g = [
    `<path d="M13,19 V12" stroke="${col}" stroke-width="1.6"/><path d="M13,13 C9,13 8,10 8,8 C11,8 13,10 13,13 Z M13,12 C13,9 15,7 18,7 C18,10 16,12 13,12 Z" fill="${col}"/>`,
    `<circle cx="13" cy="13" r="3.6" fill="${col}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(k => { const b = k * Math.PI / 4; return `<line x1="${13 + 5.5 * Math.cos(b)}" y1="${13 + 5.5 * Math.sin(b)}" x2="${13 + 7.5 * Math.cos(b)}" y2="${13 + 7.5 * Math.sin(b)}" stroke="${col}" stroke-width="1.4" stroke-linecap="round"/>`; }).join('')}`,
    `${[[11, 11], [15, 11], [13, 14], [9, 14], [17, 14], [11, 17], [15, 17], [13, 20]].slice(0, 7).map(([x, y]) => `<circle cx="${x}" cy="${y - 1}" r="2" fill="#7a3a6a" stroke="${col}" stroke-width="0.5"/>`).join('')}<path d="M13,8 q2,-3 4,-2" stroke="${col}" stroke-width="1.3" fill="none"/>`,
    `<path d="M7,13 a3,3 0 0,1 3,-4 a4,4 0 0,1 7,0 a3,3 0 0,1 2,5 z" fill="${col}"/>${[[9, 16], [13, 17], [17, 16]].map(([x, y]) => `<line x1="${x}" y1="${y}" x2="${x - 1}" y2="${y + 3}" stroke="${col}" stroke-width="1.2" stroke-linecap="round"/>`).join('')}`,
  ][i];
  return `<svg viewBox="0 0 26 26">${ring}${g}</svg>`;
};
const WREATH = '<svg viewBox="0 0 24 24" width="18" height="18"><g fill="currentColor"><path d="M12 21c-5-1-8-5-8-11" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M12 21c5-1 8-5 8-11" stroke="currentColor" stroke-width="1.4" fill="none"/><ellipse cx="5" cy="8" rx="1.3" ry="2.4" transform="rotate(-20 5 8)"/><ellipse cx="4.6" cy="12.5" rx="1.3" ry="2.4" transform="rotate(-50 4.6 12.5)"/><ellipse cx="6.5" cy="16.5" rx="1.3" ry="2.4" transform="rotate(-70 6.5 16.5)"/><ellipse cx="19" cy="8" rx="1.3" ry="2.4" transform="rotate(20 19 8)"/><ellipse cx="19.4" cy="12.5" rx="1.3" ry="2.4" transform="rotate(50 19.4 12.5)"/><ellipse cx="17.5" cy="16.5" rx="1.3" ry="2.4" transform="rotate(70 17.5 16.5)"/></g></svg>';
const LOCK = '<svg viewBox="0 0 24 24" width="12" height="12"><rect x="5" y="10" width="14" height="11" rx="2" fill="#e8d6b0"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="#e8d6b0" stroke-width="2" fill="none"/></svg>';

window.addEventListener('error', e => { (window.__romaErrors = window.__romaErrors || []).push(String(e.message)); });
new Game();

if ('serviceWorker' in navigator && isSecureContext && !new URLSearchParams(location.search).has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
