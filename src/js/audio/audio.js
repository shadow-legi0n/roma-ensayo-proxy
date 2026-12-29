// Sound and music, all synthesized: lyre, aulos, frame drum, cornu; river and cicadas.
const MODES = {
  dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11], aeolian: [0, 2, 3, 5, 7, 8, 10], ionian: [0, 2, 4, 5, 7, 9, 11],
};
// Each age has its own music: mode, root, tempo, instrumentation.
export const AGE_MUSIC = [
  { mode: 'dorian', root: 50, bpm: 72, drum: 0.3, aulos: 0.4 },
  { mode: 'mixolydian', root: 48, bpm: 80, drum: 0.5, aulos: 0.5 },
  { mode: 'aeolian', root: 45, bpm: 76, drum: 0.45, aulos: 0.6 },
  { mode: 'phrygian', root: 52, bpm: 96, drum: 0.8, aulos: 0.5 },
  { mode: 'phrygian', root: 50, bpm: 88, drum: 0.7, aulos: 0.7 },
  { mode: 'lydian', root: 53, bpm: 70, drum: 0.35, aulos: 0.6 },
  { mode: 'ionian', root: 48, bpm: 60, drum: 0.2, aulos: 0.5 },
];

// The Founding's tune: [degree, eighths] in D dorian, three verses of four bars (A, B, A, and A varied)
const FOUNDING_THEME = [
  [[4, 2], [3, 1], [2, 1], [3, 2], [4, 2], [5, 4], [4, 2], [2, 2], [0, 6], [null, 2], [1, 2], [2, 2], [null, 4]],
  [[0, 2], [2, 2], [4, 3], [5, 1], [4, 2], [2, 2], [3, 4], [1, 2], [0, 2], [-1, 2], [0, 6], [null, 4]],
  [[7, 3], [5, 1], [4, 2], [5, 2], [4, 2], [2, 2], [3, 4], [2, 2], [1, 2], [0, 8], [null, 4]],
];
// The Kingdom's processional, C mixolydian: [degree, eighths], verses A, B, A, A varied
const KINGDOM_THEME = [
  [[0, 4], [2, 2], [4, 2], [5, 4], [4, 4], [6, 2], [5, 2], [4, 4], [2, 4], [null, 4]],
  [[4, 4], [5, 2], [4, 2], [2, 4], [1, 4], [2, 2], [3, 2], [2, 2], [1, 2], [0, 4], [null, 4]],
  [[7, 4], [6, 2], [5, 2], [4, 4], [5, 4], [4, 2], [2, 2], [1, 4], [0, 4], [null, 4]],
];
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export class Audio {
  constructor() {
    this.ctx = null; this.on = true; this.musicOn = true; this.age = 0; this.night = 0;
    try { const p = JSON.parse(localStorage.getItem('roma.audio') || '{}'); if (p.on === false) this.on = false; if (p.music === false) this.musicOn = false; } catch {}
  }
  persist() { try { localStorage.setItem('roma.audio', JSON.stringify({ on: this.on, music: this.musicOn })); } catch {} }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; this.master.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.musicOn ? 0.38 : 0;
    // a little hall: feedback delay reverb
    const dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter();
    dl.delayTime.value = 0.23; fb.gain.value = 0.35; lp.type = 'lowpass'; lp.frequency.value = 2200;
    this.mus.connect(this.master); this.mus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(this.master);
    this.sfx = c.createGain(); this.sfx.gain.value = 0.7; this.sfx.connect(this.master);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ambient();
    this.nextNote = c.currentTime + 0.3; this.beat = 0; this.phrase = [];
    this.timer = setInterval(() => this.schedule(), 120);
  }

  setOn(v) { this.on = v; this.persist(); if (this.master) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.1); }
  setMusic(v) { this.musicOn = v; this.persist(); if (this.mus) this.mus.gain.setTargetAtTime(v ? 0.38 : 0, this.ctx.currentTime, 0.3); }
  setRain(r) { if (this.rainG && Math.abs((this.rainV || 0) - r) > 0.01) { this.rainV = r; this.rainG.gain.setTargetAtTime(r * 0.09, this.ctx.currentTime, 0.5); } }
  setAge(a) { this.age = a; this.phrase = []; }
  setTod(t) { this.tod = t; }
  setNight(n, season = 0) {
    // crickets by night all year; in summer the cicadas sing through the heat of the day too, and winter is hushed
    const v = 0.012 * (season === 3 ? 0.3 * n : season === 1 ? Math.max(n, 0.7) : n);
    this.night = n;
    if (this.cicada && Math.abs((this.cicV ?? -1) - v) > 0.0002) { this.cicV = v; this.cicada.gain.setTargetAtTime(v, this.ctx.currentTime, 1); }
    if (this.birdsG) this.birdsG.gain.setTargetAtTime(1 - n, this.ctx.currentTime, 1);
  }

  ambient() {
    const c = this.ctx;
    // the Tiber: brown-ish noise, lowpassed
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = c.createGain(); g.gain.value = 0.035;
    src.connect(lp); lp.connect(g); g.connect(this.master); src.start();
    // cicadas / crickets at night
    const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 4400;
    const am = c.createOscillator(); am.frequency.value = 23; const amg = c.createGain(); amg.gain.value = 0.5;
    const cg = c.createGain(); cg.gain.value = 0;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4400; bp.Q.value = 8;
    am.connect(amg); amg.connect(cg.gain); o.connect(bp); bp.connect(cg); cg.connect(this.master); o.start(); am.start();
    this.cicada = cg;
    this.birdsG = c.createGain(); this.birdsG.gain.value = 1; this.birdsG.connect(this.master);
    // rain: bright noise, silent until a shower passes
    const rs = c.createBufferSource(); rs.buffer = this.noiseBuf; rs.loop = true; rs.playbackRate.value = 0.9;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
    const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 7000;
    this.rainG = c.createGain(); this.rainG.gain.value = 0;
    rs.connect(hp); hp.connect(lp2); lp2.connect(this.rainG); this.rainG.connect(this.master); rs.start();
    // the murmur of the stands while games are held, swelling now and then into a roar
    const cs = c.createBufferSource(); cs.buffer = this.noiseBuf; cs.loop = true; cs.playbackRate.value = 0.6;
    const cb = c.createBiquadFilter(); cb.type = 'bandpass'; cb.frequency.value = 700; cb.Q.value = 0.7;
    const sw = c.createOscillator(); sw.frequency.value = 0.13; const swg = c.createGain(); swg.gain.value = 0.35;
    this.crowdG = c.createGain(); this.crowdG.gain.value = 0;
    const crowdMod = c.createGain(); crowdMod.gain.value = 0.65;
    sw.connect(swg); swg.connect(crowdMod.gain); cs.connect(cb); cb.connect(crowdMod); crowdMod.connect(this.crowdG); this.crowdG.connect(this.master);
    cs.start(); sw.start();
    // the town: a low babble of voices, carts and hammers that grows with the city and as the eye comes closer
    const ts = c.createBufferSource(); ts.buffer = this.noiseBuf; ts.loop = true; ts.playbackRate.value = 0.45;
    const tb = c.createBiquadFilter(); tb.type = 'bandpass'; tb.frequency.value = 480; tb.Q.value = 1.4;
    const tw = c.createOscillator(); tw.frequency.value = 0.31; const twg = c.createGain(); twg.gain.value = 0.3;
    const townMod = c.createGain(); townMod.gain.value = 0.7; tw.connect(twg); twg.connect(townMod.gain);
    this.townG = c.createGain(); this.townG.gain.value = 0;
    ts.connect(tb); tb.connect(townMod); townMod.connect(this.townG); this.townG.connect(this.master); ts.start(); tw.start();
  }
  setTown(v) { if (this.townG && Math.abs((this.townV || 0) - v) > 0.02) { this.townV = v; this.townG.gain.setTargetAtTime(v * 0.035, this.ctx.currentTime, 1.2); } }
  setCrowd(v) { if (this.crowdG && Math.abs((this.crowdV || 0) - v) > 0.01) { this.crowdV = v; this.crowdG.gain.setTargetAtTime(v * 0.07, this.ctx.currentTime, 0.8); } }

  chirp(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const f = 2400 + Math.random() * 1800;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.06); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g); g.connect(this.birdsG); o.start(t); o.stop(t + 0.16);
  }

  lyre(t, m, vel = 0.25, dur = 1.6) {
    const c = this.ctx;
    for (const [mul, det, v] of [[1, 0, 1], [2, 3, 0.35], [3, -4, 0.12]]) {
      const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m) * mul; o.detune.value = det;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / mul);
      o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + dur);
    }
  }
  aulos(t, m, dur, vel = 0.07) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
    const o2 = c.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = mtof(m) * 1.004;
    const vib = c.createOscillator(); vib.frequency.value = 5.2; const vg = c.createGain(); vg.gain.value = 6; vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = mtof(m) * 2.2; bp.Q.value = 1.6;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.08); g.gain.setValueAtTime(vel, t + dur - 0.1); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(this.mus);
    for (const x of [o, o2, vib]) { x.start(t); x.stop(t + dur + 0.05); }
  }
  drum(t, vel = 0.3, low = true) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = low ? 110 : 900; bp.Q.value = low ? 2 : 1.2;
    const g = c.createGain(); g.gain.setValueAtTime(vel * (low ? 3 : 0.7), t); g.gain.exponentialRampToValueAtTime(0.0001, t + (low ? 0.35 : 0.09));
    src.connect(bp); bp.connect(g); g.connect(this.mus); src.start(t, Math.random()); src.stop(t + 0.4);
    if (low) { const o = c.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.2); const og = c.createGain(); og.gain.setValueAtTime(vel * 0.6, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(og); og.connect(this.mus); o.start(t); o.stop(t + 0.32); }
  }
  drone(t, root, dur) {
    const c = this.ctx;
    for (const m of [root - 12, root - 5]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(m);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 1.5); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g); g.connect(this.mus); o.start(t); o.stop(t + dur + 0.1);
    }
  }

  // --- the Founding's own voice: a shepherd's reed pipe over a reed drone, the hut-dwellers' song of the Palatine
  pipe(t, m, dur, vel = 0.06, grace = null) {
    const c = this.ctx, f = mtof(m);
    if (grace !== null) this.pipe(t - 0.07, grace, 0.09, vel * 0.7);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.975, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); // a breath's scoop up to the note
    const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2 * 0.975, t); o2.frequency.exponentialRampToValueAtTime(f * 2, t + 0.07);
    const vib = c.createOscillator(); vib.frequency.value = 4.6; const vg = c.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(dur > 0.5 ? 9 : 0, t + Math.min(dur, 0.6)); vib.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
    const br = c.createBufferSource(); br.buffer = this.noiseBuf; const bb = c.createBiquadFilter(); bb.type = 'bandpass'; bb.frequency.value = f * 1.5; bb.Q.value = 3; // the breath in the reed
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.05); g.gain.setValueAtTime(vel * 0.85, t + Math.max(0.06, dur - 0.12)); g.gain.linearRampToValueAtTime(0, t + dur);
    const g2 = c.createGain(); g2.gain.value = 0.12; const gb = c.createGain(); gb.gain.setValueAtTime(0, t); gb.gain.linearRampToValueAtTime(vel * 0.5, t + 0.03); gb.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); br.connect(bb); bb.connect(gb); gb.connect(this.mus); g.connect(this.mus);
    for (const x of [o, o2, vib]) { x.start(t); x.stop(t + dur + 0.05); } br.start(t, Math.random() * 1.5); br.stop(t + dur + 0.05);
  }
  reedDrone(t, root, dur) {
    const c = this.ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 2); g.gain.setValueAtTime(0.022, t + dur - 2); g.gain.linearRampToValueAtTime(0, t + dur);
    lp.connect(g); g.connect(this.mus);
    for (const [m, d] of [[root - 12, 0], [root - 5, 4], [root - 12, -5]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.1); }
  }
  bleat(t) { // a ewe on the hillside: a wavering nasal 'baa'
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), bp = c.createBiquadFilter();
    const f = 340 + Math.random() * 120; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.92, t + 0.5);
    vib.frequency.value = 7 + Math.random() * 3; vg.gain.value = f * 0.04; vib.connect(vg); vg.connect(o.frequency);
    bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 2.5;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.06); g.gain.setValueAtTime(0.011, t + 0.38); g.gain.linearRampToValueAtTime(0, t + 0.55);
    o.connect(bp); bp.connect(g); g.connect(this.master); o.start(t); vib.start(t); o.stop(t + 0.6); vib.stop(t + 0.6);
  }
  owl(t) { // the strix, an owl of ill omen, from the woods of the Aventine
    const c = this.ctx;
    for (const [d, len, f] of [[0, 0.32, 410], [0.5, 0.12, 390], [0.7, 0.5, 400]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.05, t + d); o.frequency.linearRampToValueAtTime(f * 0.95, t + d + len); g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.02, t + d + 0.05); g.gain.linearRampToValueAtTime(0, t + d + len); o.connect(g); g.connect(this.master); o.start(t + d); o.stop(t + d + len + 0.05); }
  }
  thunder(t) { // a crack, then the long roll of thunder
    const c = this.ctx;
    const cr = c.createBufferSource(); cr.buffer = this.noiseBuf; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900; const cg = c.createGain(); cg.gain.setValueAtTime(0.14, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    cr.connect(hp); hp.connect(cg); cg.connect(this.master); cr.start(t, Math.random()); cr.stop(t + 0.3);
    const ro = c.createBufferSource(); ro.buffer = this.noiseBuf; ro.playbackRate.value = 0.35; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(380, t); lp.frequency.exponentialRampToValueAtTime(90, t + 3.5);
    const rg = c.createGain(); rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(0.32, t + 0.18); rg.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    ro.connect(lp); lp.connect(rg); rg.connect(this.master); ro.start(t, Math.random()); ro.stop(t + 4.1);
  }
  croak(t) { // a frog in the Velabrum marsh
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), am = c.createOscillator(), ag = c.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(190 + Math.random() * 60, t); o.frequency.linearRampToValueAtTime(150, t + 0.18);
    am.frequency.value = 38; ag.gain.value = 0.5; am.connect(ag); ag.connect(g.gain);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.02); g.gain.linearRampToValueAtTime(0, t + 0.2);
    o.connect(lp); lp.connect(g); g.connect(this.master); o.start(t); am.start(t); o.stop(t + 0.22); am.stop(t + 0.22);
  }
  // --- the Kingdom's own voice: the Etruscan tibicen's double pipes, sounding a melody over its own drone a fifth below,
  // a processional frame drum, and the lituus horn at the verse's end (the kings' pomp came from Etruria: Livy 1.8)
  scheduleKingdom(M, t, b, spb) {
    const sc = MODES[M.mode], note = d => M.root + 12 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const night = this.night || 0;
    if (b % 32 === 0) {
      this.drone(t, M.root, spb * 32);
      const k = this.kPhrase = ((this.kPhrase ?? -1) + 1) % 4;
      let ph = KINGDOM_THEME[[0, 1, 0, 2][k]];
      if (k === 3) ph = ph.map(([d, l]) => [d !== null && Math.random() < 0.3 ? d + (Math.random() < 0.5 ? 1 : -1) : d, l]);
      const vel = night > 0.6 ? 0.035 : 0.05;
      let o = 0;
      for (const [d, l] of ph) { if (d !== null) { this.aulos(t + o * spb, note(d) + 12, l * spb * 0.92, vel); this.aulos(t + o * spb, note(d - 4) + 12, l * spb * 0.92, vel * 0.55); } o += l; } // the second pipe a fifth below
      if (k === 2 && night < 0.6) this.cornu(t + spb * 28, [M.root + 12, M.root + 19, M.root + 24], spb * 1.2); // the lituus
    }
    if (b % 8 === 0) this.lyre(t, M.root, 0.06, 2.6);
    if (this.musicOn && night < 0.7) { if (b % 8 === 0 || b % 8 === 4) this.drum(t, 0.16, true); if (b % 8 === 6 && Math.random() < 0.7) this.drum(t, 0.1, false); } // the procession's step
    if (night < 0.5 && Math.random() < 0.04) this.chirp(t + Math.random() * 0.2);
  }
  scheduleFounding(M, t, b, spb) {
    const sc = MODES[M.mode], note = d => M.root + 24 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const night = this.night || 0, dusk = Math.abs((this.tod ?? 0.3) - 0.5) < 0.07;
    if (b % 32 === 0) {
      this.reedDrone(t, M.root, spb * 32);
      const k = this.fPhrase = ((this.fPhrase ?? -1) + 1) % 4;
      let ph = FOUNDING_THEME[[0, 1, 0, 2][k]];
      if (k === 3 || (k === 2 && Math.random() < 0.5)) ph = ph.map(([d, l]) => [d !== null && Math.random() < 0.25 ? d + (Math.random() < 0.5 ? 1 : -1) : d, l]); // the shepherd varies the tune
      const quiet = night > 0.6 && k % 2 === 1; // at night the pipe falls silent every other verse, and the marsh sings
      let o = 0;
      if (!quiet) for (const [d, l] of ph) { if (d !== null) this.pipe(t + o * spb, note(d), l * spb * 0.95, (night > 0.6 ? 0.04 : 0.06) * (0.9 + Math.random() * 0.2), l >= 3 && Math.random() < 0.6 ? note(d + 1) : null); o += l; }
    }
    if (b % 16 === 8) this.lyre(t, M.root + 7, 0.05, 2.6);
    if (b % 16 === 0) this.lyre(t, M.root, 0.06, 3);
    if (dusk && this.musicOn) { if (b % 8 === 0) this.drum(t, 0.14, true); if (b % 8 === 3 || b % 8 === 6) this.drum(t, 0.1, false); } // the hearth drum at dusk
    if (night > 0.5 && Math.random() < 0.06 * night) this.croak(t + Math.random() * 0.3);
    if (night < 0.4 && Math.random() < 0.012) { this.bleat(t); if (Math.random() < 0.5) this.bleat(t + 0.7 + Math.random()); } // the flocks of the Palatine
    if (night < 0.4 && Math.random() < 0.02) this.bell(t, 1900 + Math.random() * 500, 0.008, 0.4); // a bell on the lead ewe
    if (night > 0.7 && Math.random() < 0.004) this.owl(t);
    if (night < 0.5 && Math.random() < 0.05) this.chirp(t + Math.random() * 0.2);
  }

  schedule() {
    const c = this.ctx; if (!c) return;
    const M = AGE_MUSIC[this.age] || AGE_MUSIC[0];
    const sc = MODES[M.mode], spb = 60 / M.bpm / 2; // eighth notes
    while (this.nextNote < c.currentTime + 0.5) {
      const t = this.nextNote, b = this.beat;
      if (this.age === 0) { this.scheduleFounding(M, t, b, spb); this.nextNote += spb; this.beat++; continue; }
      if (this.age === 1) { this.scheduleKingdom(M, t, b, spb); this.nextNote += spb; this.beat++; continue; }
      if (b % 32 === 0) {
        this.drone(t, M.root, spb * 32);
        // compose a phrase: a stepwise walk in the mode
        this.phrase = []; let deg = Math.floor(Math.random() * 3);
        for (let i = 0; i < 16; i++) { deg = Math.max(-2, Math.min(9, deg + [-1, 1, -2, 2, 0, 1, -1][Math.floor(Math.random() * 7)])); this.phrase.push(Math.random() < 0.72 ? deg : null); }
        this.useAulos = Math.random() < M.aulos;
      }
      const note = d => M.root + 12 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
      if (b % 2 === 0) {
        const d = this.phrase[(b / 2) % 16];
        if (d !== null && d !== undefined) {
          if (this.useAulos && b % 4 === 0 && b % 32 >= 8) this.aulos(t, note(d) + 12, spb * 3.6, 0.05);
          else this.lyre(t, note(d), 0.16 + Math.random() * 0.06);
        }
      }
      if (b % 8 === 4) this.lyre(t, M.root + sc[Math.floor(Math.random() * 3) * 2], 0.08, 2.4);
      if (M.drum && this.musicOn) {
        if (b % 8 === 0) this.drum(t, 0.25 * M.drum, true);
        if (b % 8 === 5 && Math.random() < M.drum) this.drum(t, 0.25 * M.drum, false);
        if (b % 8 === 6 && Math.random() < M.drum * 0.6) this.drum(t, 0.2 * M.drum, false);
      }
      if (this.night < 0.5 && Math.random() < 0.05) this.chirp(t + Math.random() * 0.2);
      this.nextNote += spb; this.beat++;
    }
  }

  // --- effects
  play(name) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime;
    if (name === 'build') {
      this.thunk(t, 140); this.thunk(t + 0.09, 180);
      this.bell(t + 0.12, 1320, 0.05);
    } else if (name === 'click') this.bell(t, 1760, 0.03, 0.08);
    else if (name === 'error') { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(120, t + 0.15); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.22); }
    else if (name === 'demolish') { this.noise(t, 600, 0.3, 0.2); this.thunk(t, 90); }
    else if (name === 'event') { this.cornu(t, [55, 62], 0.35); }
    else if (name === 'age') { this.cornu(t, [48, 55, 60, 64, 67, 72], 0.28); this.drum(t, 0.5); this.drum(t + 0.56, 0.5); }
    else if (name === 'omenGood') { for (let i = 0; i < 6; i++) this.cry(t + 0.3 + i * 0.28); this.cornu(t + 2.2, [55, 59, 62, 67], 0.22); }
    else if (name === 'omenBad') { for (let i = 0; i < 3; i++) this.cry(t + 0.3 + i * 0.5); this.drone(t + 1.5, 38, 2.5); }
    else if (name === 'games') { this.cornu(t, [60, 64, 67, 72, 67, 72], 0.2); this.crowd(t + 0.4, 3.5); }
    else if (name === 'triumph') { // tubae in thirds over marching drums, then the crowd: "Io triumphe!"
      this.cornu(t, [55, 55, 60, 64, 67, 64, 67, 72], 0.22); this.cornu(t + 0.11, [52, 52, 55, 60, 64, 60, 64, 67], 0.22);
      for (let i = 0; i < 8; i++) this.drum(t + i * 0.44, i % 2 ? 0.3 : 0.5);
      this.crowd(t + 1.2, 4);
    }
    else if (name === 'march') { this.cornu(t, [50, 57, 62, 57], 0.3); for (let i = 0; i < 12; i++) this.drum(t + 0.3 + i * 0.5, i % 4 ? 0.3 : 0.5); }
    else if (name === 'geese') { for (let i = 0; i < 14; i++) this.honk(t + i * 0.22 + Math.random() * 0.12); }
    else if (name === 'clash') { // sword on shield along the wall for eight seconds, and the shouting of the men
      for (let i = 0; i < 26; i++) { const d = Math.random() * 7.5; this.bell(t + d, 1800 + Math.random() * 1600, 0.025, 0.18); this.thunk(t + d + 0.02, 160 + Math.random() * 80); }
      this.noise(t, 600, 0.05, 8);
    }
    else if (name === 'assembly') { // the murmur of an assembly rising and falling as the votes are counted
      for (let i = 0; i < 6; i++) this.noise(t + i * 0.35, 380 + Math.random() * 260, 0.022, 0.7);
      this.thunk(t, 90);
    }
    else if (name === 'cheer') { // the centuries acclaim the new consul: a shout, and the cornu
      for (let i = 0; i < 3; i++) this.noise(t + i * 0.18, 900 + i * 200, 0.05, 1.0);
      this.cornu(t + 0.2, [55, 62, 67], 0.28);
    }
    else if (name === 'exile') { // a slow drum as the king's cart goes out, and the crowd's jeering swelling behind it
      for (let i = 0; i < 6; i++) this.thunk(t + i * 0.9, 60);
      for (let i = 0; i < 4; i++) this.noise(t + 0.4 + i * 1.1, 800 + i * 150, 0.05, 1.2);
      this.drone(t, 41, 5);
    }
    else if (name === 'timber') { // axes on the piles, the crack of the span, the splash, and a cheer from the bank
      for (let i = 0; i < 5; i++) this.thunk(t + i * 0.32, 120 + Math.random() * 40);
      this.noise(t + 1.7, 900, 0.25, 0.25); this.thunk(t + 1.7, 70);
      this.noise(t + 2.2, 400, 0.18, 1.6);
      this.noise(t + 3.0, 700, 0.05, 2.2);
    }
    else if (name === 'eagle') { // the eagle's cry, twice, high and falling, over a held drone
      for (const d of [0.2, 1.1, 4.3]) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(2600, t + d); o.frequency.exponentialRampToValueAtTime(1500, t + d + 0.5);
        const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 3;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.05, t + d + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6);
        o.connect(bp); bp.connect(g); g.connect(this.master); o.start(t + d); o.stop(t + d + 0.7); }
      this.drone(t, 45, 5);
    }
    else if (name === 'stones') { for (let i = 0; i < 40; i++) this.noise(t + Math.random() * 5, 1800 + Math.random() * 2000, 0.05 + Math.random() * 0.05, 0.05); this.drone(t, 36, 4); }
    else if (name === 'lituus') { this.cornu(t, [55, 62, 67, 74], 0.22); this.drum(t + 0.9, 0.3, true); } // the augur's curved horn hails a new king
    else if (name === 'laurel') { this.cornu(t, [67, 72, 76, 79], 0.14); }
    else if (name === 'coin') { this.bell(t, 2093, 0.04); this.bell(t + 0.07, 2637, 0.04); }
  }
  crowd(t, len) { // a roaring crowd: band-passed noise swelling and fading
    const c = this.ctx, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.8); g.gain.linearRampToValueAtTime(0.08, t + len * 0.6); g.gain.linearRampToValueAtTime(0, t + len);
    n.connect(bp); bp.connect(g); g.connect(this.sfx); n.start(t); n.stop(t + len);
  }
  honk(t) { // a goose: a nasal two-part call, up then down
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter(), f0 = 380 + Math.random() * 120;
    o.type = 'square'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.35, t + 0.07); o.frequency.linearRampToValueAtTime(f0 * 0.9, t + 0.2);
    bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(bp); bp.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.24);
  }
  cry(t) { // a vulture's harsh call
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), bp = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(900 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(bp); bp.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.32);
  }
  thunk(t, f) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.12);
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.16);
  }
  bell(t, f, v = 0.05, d = 0.6) {
    const c = this.ctx;
    for (const [m, k] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) {
      const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m;
      g.gain.setValueAtTime(v * k, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d / m);
      o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + d);
    }
  }
  noise(t, f, v, d) {
    const c = this.ctx, src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const lp = c.createBiquadFilter(); lp.frequency.value = f; const g = c.createGain();
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(lp); lp.connect(g); g.connect(this.sfx); src.start(t); src.stop(t + d);
  }
  cornu(t, notes, step) {
    const c = this.ctx;
    notes.forEach((m, i) => {
      const s = t + i * step, d = i === notes.length - 1 ? 1.4 : step * 1.1;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, s); lp.frequency.linearRampToValueAtTime(2400, s + 0.08); lp.frequency.linearRampToValueAtTime(1200, s + d);
      const g = c.createGain(); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.09, s + 0.04); g.gain.setValueAtTime(0.09, s + d - 0.08); g.gain.linearRampToValueAtTime(0, s + d);
      o.connect(lp); lp.connect(g); g.connect(this.sfx); o.start(s); o.stop(s + d + 0.02);
    });
  }
}
