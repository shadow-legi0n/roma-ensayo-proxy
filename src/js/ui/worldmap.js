// The Mare Nostrum map: coasts drawn in code, provinces, legions on the march, trade routes with ships.
import { ITALY, REGIONS, ADJ, REALMS, realmOf, conquests, regionById, worldState, canRecruit, recruit, canAttack, attack, odds, legionCap, hasPort, LEGION_COST, LEGION_MEN, worldIncome, legionCost } from '../sim/world.js';
import { t, L, fmtYear } from './i18n.js';

const LON0 = -10, LAT0 = 47, KX = 20, KY = 25, MW = 1000, MH = 500;
export const proj = (lon, lat) => [(lon - LON0) * KX, (LAT0 - lat) * KY];

// Simplified coasts (lon, lat). Sea bodies are cut out of a land-coloured rectangle.
const MED = [[-5.6, 36.0], [-4.4, 36.7], [-2.4, 36.8], [-1.0, 37.6], [-0.3, 39.4], [0.8, 40.7], [2.2, 41.4], [3.3, 42.3], [3.1, 43.1], [5.4, 43.3], [7.3, 43.7], [8.9, 44.4],
  [9.8, 44.1], [10.3, 43.7], [10.5, 42.9], [11.2, 42.4], [12.3, 41.7], [13.5, 41.2], [14.2, 40.8], [14.8, 40.6], [15.6, 40.0], [15.8, 39.2], [15.6, 38.0], [16.1, 37.9],
  [16.6, 38.4], [17.1, 39.0], [16.6, 39.6], [17.2, 40.5], [18.0, 40.0], [18.4, 39.8], [18.5, 40.1], [17.9, 40.6], [16.9, 41.1], [16.0, 41.5], [16.1, 41.9], [15.1, 42.0],
  [14.2, 42.5], [13.5, 43.6], [12.6, 44.1], [12.4, 44.9], [12.3, 45.4], [13.8, 45.6], [13.9, 44.8], [14.5, 45.3], [15.2, 44.1], [16.4, 43.5], [18.1, 42.6], [19.4, 41.8],
  [19.4, 41.3], [19.5, 40.4], [20.0, 39.7], [20.7, 38.8], [21.3, 38.3], [21.3, 37.6], [21.7, 36.8], [22.4, 36.4], [23.0, 36.5], [23.2, 37.2], [23.0, 37.6], [23.5, 37.9],
  [24.0, 38.2], [23.2, 38.9], [22.9, 39.4], [22.6, 40.2], [22.9, 40.6], [23.8, 40.0], [24.4, 40.9], [26.0, 40.8], [26.6, 40.3], [26.2, 39.5], [26.8, 38.6], [27.1, 38.4],
  [26.6, 38.1], [27.3, 37.5], [27.5, 36.9], [28.2, 36.7], [29.3, 36.3], [30.6, 36.8], [32.0, 36.3], [34.0, 36.3], [35.0, 36.8], [36.2, 36.6], [35.8, 35.8], [35.9, 34.5],
  [35.5, 33.8], [35.0, 32.8], [34.6, 31.6], [34.2, 31.2], [32.3, 31.2], [31.0, 31.5], [29.9, 31.2], [27.2, 31.4], [25.1, 31.6], [23.0, 32.6], [21.5, 32.9], [20.0, 32.0],
  [19.0, 30.3], [17.0, 31.0], [15.2, 32.3], [13.2, 32.9], [11.1, 33.2], [10.2, 34.3], [11.0, 35.5], [10.6, 36.5], [11.1, 37.0], [10.3, 36.9], [9.8, 37.3], [8.6, 36.9],
  [6.6, 37.0], [5.0, 36.7], [3.0, 36.8], [1.0, 36.5], [-0.6, 35.8], [-2.0, 35.1], [-5.3, 35.9]];
const ATL = [[-10, 47], [-4.5, 47.6], [-2.5, 47.3], [-1.2, 46.2], [-1.2, 44.6], [-1.5, 43.4], [-3.8, 43.4], [-8.0, 43.7], [-9.3, 43.0], [-8.8, 42.0], [-9.0, 40.5],
  [-9.5, 38.8], [-8.9, 37.0], [-7.4, 37.2], [-6.3, 36.6], [-5.6, 36.0], [-5.3, 35.9], [-5.9, 35.8], [-6.2, 35.0], [-6.8, 34.0], [-8.5, 33.3], [-9.3, 32.3], [-9.8, 31.0], [-10, 30]];
const BLACK = [[29.0, 41.2], [28.0, 42.0], [27.9, 43.2], [28.7, 44.3], [29.8, 45.4], [31.0, 46.6], [32.6, 46.0], [33.4, 44.5], [34.8, 44.8], [36.6, 45.3], [38.3, 47.0],
  [40, 47], [40, 41.0], [37.5, 41.1], [35.5, 42.0], [34.0, 42.0], [32.0, 41.6], [30.0, 41.2]];
const ISLANDS = [
  [[12.4, 38.1], [13.3, 38.2], [15.6, 38.3], [15.1, 37.3], [15.1, 36.7], [14.3, 37.0], [12.6, 37.6]],
  [[8.2, 40.9], [9.2, 41.2], [9.8, 40.6], [9.6, 39.2], [9.0, 39.1], [8.5, 39.0], [8.4, 39.9]],
  [[8.6, 42.8], [9.4, 43.0], [9.5, 42.0], [9.2, 41.4], [8.6, 41.8], [8.7, 42.6]],
  [[23.5, 35.6], [24.3, 35.4], [26.3, 35.3], [26.0, 35.0], [24.7, 35.1], [23.5, 35.3]],
  [[32.3, 35.1], [33.0, 35.4], [34.5, 35.6], [33.9, 35.0], [33.0, 34.6], [32.4, 34.8]],
  [[2.4, 39.6], [3.1, 39.9], [3.4, 39.5], [2.8, 39.3]],
  [[24.4, 38.0], [23.2, 39.0], [22.8, 38.8], [24.0, 38.1]],
];
// Mountain chains and rivers (lon, lat), drawn into the parchment as a painter's relief
const MOUNTAINS = [
  [[5.8, 44.2], [6.6, 45.0], [7.0, 45.9], [8.5, 46.4], [10.0, 46.5], [11.5, 46.8], [13.0, 46.5], [14.5, 46.3]], // Alpes
  [[8.6, 44.4], [10.0, 44.2], [11.5, 43.8], [12.8, 43.0], [13.6, 42.2], [14.6, 41.6], [15.6, 40.6], [16.1, 39.5]], // Appenninus
  [[-1.8, 43.0], [0.0, 42.7], [1.5, 42.5], [2.8, 42.4]], // Pyrenaei
  [[-6.2, 40.3], [-4.2, 40.6], [-2.2, 41.1]], [[-4.6, 37.4], [-2.8, 37.1]], // Hispania's sierras
  [[-8.0, 31.5], [-5.5, 32.5], [-3.0, 33.6], [0.0, 34.6], [3.0, 35.5], [6.0, 35.6], [8.4, 35.3]], // Atlas
  [[29.5, 37.2], [32.0, 37.0], [34.0, 37.2], [36.0, 37.6], [38.5, 38.2]], // Taurus
  [[20.6, 40.6], [21.2, 39.6], [21.8, 38.8]], [[22.6, 42.6], [24.6, 42.7], [26.8, 42.7]], // Pindus, Haemus
  [[35.9, 33.6], [36.4, 34.6]], [[3.0, 45.9], [3.0, 44.9]], [[9.0, 40.4], [9.3, 39.6]], [[14.6, 37.8], [15.0, 37.7]], // Libanus, Cevenna, Sardinia, Aetna
];
const RIVERS = [
  [[7.2, 45.1], [9.0, 45.1], [10.6, 45.0], [12.0, 44.95], [12.4, 44.95]], // Padus
  [[6.4, 46.4], [5.0, 45.8], [4.8, 44.9], [4.7, 43.6]], // Rhodanus
  [[12.1, 43.6], [12.4, 42.6], [12.5, 41.9], [12.25, 41.75]], // Tiberis
  [[-3.8, 43.0], [-1.6, 42.0], [0.3, 41.2], [0.8, 40.7]], // Hiberus
  [[-2.6, 38.0], [-4.8, 37.9], [-6.2, 36.9]], // Baetis
  [[31.4, 27.2], [31.2, 29.0], [31.2, 30.1], [30.4, 31.4]], [[31.2, 30.1], [31.8, 31.4]], // Nilus and its delta
  [[38.6, 38.0], [38.4, 36.6], [39.6, 35.4], [40, 34.8]], [[1.0, 47.0], [1.6, 46.3], [3.0, 46.6]], // Euphrates, Liger
];
// Cities that crown the realms: drawn as towers, a ruin once Carthage falls
const CITIES = [
  { n: 'Carthago', lon: 10.3, lat: 36.85, realm: 'carthage', land: 'africa' }, { n: 'Carthago Nova', lon: -1.0, lat: 37.6, realm: 'carthage', land: 'hispania' },
  { n: 'Syracusae', lon: 15.3, lat: 37.1, land: 'sicilia' }, { n: 'Athenae', lon: 23.7, lat: 37.98, land: 'graecia' }, { n: 'Pergamum', lon: 27.2, lat: 39.1, land: 'asia', left: true },
  { n: 'Antiochia', lon: 36.2, lat: 36.2, land: 'syria', left: true }, { n: 'Alexandria', lon: 29.9, lat: 31.2, land: 'aegyptus' }, { n: 'Massilia', lon: 5.4, lat: 43.3, land: 'gallia' },
  { n: 'Sarmizegetusa', lon: 23.3, lat: 45.6, realm: 'dacians', land: 'dacia', left: true },
];
// Hannibal's road (lon, lat), and his victories with their place along it (0–1)
const HANNIBAL = [[-1.0, 37.6], [-0.9, 38.6], [-0.6, 39.6], [0.4, 40.6], [2.4, 42.3], [4.0, 43.5], [4.8, 44.2], [6.2, 44.9], [7.0, 45.3], [7.7, 45.1], [9.4, 45.0], [11.0, 44.3], [12.1, 43.2], [13.6, 42.2], [15.4, 41.5], [16.1, 41.3]];
const SCIPIO = [[15.1, 37.1], [13.6, 37.4], [12.4, 37.6], [11.6, 37.4], [10.8, 37.1], [10.2, 36.6], [9.9, 36.3], [9.6, 36.0]]; // from Syracuse and Lilybaeum to Utica, then inland to Zama
const clamp01 = v => Math.max(0, Math.min(1, v));
const CAESAR = [[6.15, 46.2], [5.2, 46.6], [4.04, 46.92], [6.0, 47.24], [4.6, 48.6], [3.9, 49.4], [2.6, 48.2], [3.12, 45.71], [3.9, 46.8], [4.5, 47.54]]; // Caesar in Gaul, 58–52 BC: Genava, Bibracte, Vesontio, the Aisne, Gergovia, Alesia
const CBATTLES = [{ n: 'Bibracte 58', lon: 4.04, lat: 46.92, at: 0.2, dx: -7, dy: 10, al: 'right' }, { n: 'Axona 57', lon: 3.9, lat: 49.4, at: 0.5, dx: 7, dy: 2 }, { n: 'Gergovia 52', lon: 3.12, lat: 45.71, at: 0.8, dx: -7, dy: 4, al: 'right' }, { n: 'Alesia 52', lon: 4.5, lat: 47.54, at: 0.99, dx: 8, dy: -3 }];
const HBATTLES = [{ n: 'Trebia 218', lon: 9.5, lat: 45.0, at: 0.6 }, { n: 'Trasimenus 217', lon: 12.1, lat: 43.15, at: 0.8 }, { n: 'Cannae 216', lon: 16.1, lat: 41.3, at: 0.99 }];
// Sea lanes for overseas routes: a waypoint between Rome and each province.
const LANE = { sicilia: [[12.0, 39.5]], sardinia: [[11.0, 41.0]], hispania: [[8.0, 39.5], [2.0, 38.5]], africa: [[12.0, 39.5], [11.0, 37.6]],
  graecia: [[12.0, 39.5], [15.5, 37.7], [19.0, 38.0]], asia: [[12.0, 39.5], [15.5, 37.7], [21.0, 36.0], [26.0, 36.8]],
  syria: [[12.0, 39.5], [15.5, 37.7], [24.0, 34.6], [33.5, 34.2]], britannia: [[9.0, 42.0], [5.4, 42.9], [1.0, 45.6]], aegyptus: [[12.0, 39.5], [15.5, 37.7], [24.0, 34.0], [29.9, 31.9]] };

export class WorldMap {
  constructor(game) {
    this.g = game;
    this.el = document.getElementById('world');
    this.cv = this.el.querySelector('canvas');
    this.ctx = this.cv.getContext('2d');
    this.sel = null; this.k = 99; this.time = 0; // (every legion at hand, unless the player holds some back)
    this.panX = 0; // on a phone the map is shown large and dragged east and west; a tap still picks a province
    this.cv.addEventListener('pointerdown', e => { this.down = { x: e.clientX, p: this.panX, moved: false }; try { this.cv.setPointerCapture(e.pointerId); } catch (err) { /* gone */ } });
    this.cv.addEventListener('pointermove', e => {
      if (this.down && this.wide && e.buttons) { const dx = e.clientX - this.down.x; if (Math.abs(dx) > 6) this.down.moved = true; if (this.down.moved) { this.panX = this.down.p + dx; this.layout(true); } return; }
      this.hover(e);
    });
    this.cv.addEventListener('pointerup', e => { const d = this.down; this.down = null; if (d && !d.moved) this.click(e); });
    addEventListener('resize', () => { if (this.isOpen) this.layout(); });
  }
  open() {
    this.el.hidden = false; this.isOpen = true; document.body.classList.add('mapopen'); // the city's news is shown over the map
    this.bake();
    this.sel = this.sel || null;
    this.panel();
  }
  close() { this.el.hidden = true; this.isOpen = false; document.body.classList.remove('mapopen'); }
  layout(panOnly) {
    const dpr = Math.min(2, devicePixelRatio || 1), narrow = innerWidth < 760;
    const w = Math.max(300, narrow ? innerWidth : innerWidth - (innerWidth <= 1100 ? 260 : 320)), // the panel's width, as the stylesheet sets it
          h = Math.max(200, narrow ? innerHeight * 0.5 : innerHeight);
    this.scale = Math.min(w / MW, (h - 10) / MH);
    this.wide = false;
    if (narrow && (h - 10) / MH > this.scale * 1.3) { // a phone: fill the height, centre on Rome, drag to see the rest
      this.scale = (h - 10) / MH; this.wide = true;
      const rome = proj(12.5, 41.9)[0] * this.scale, min = w - MW * this.scale;
      this.panX = Math.max(min - (w / 2 - rome), Math.min(-(w / 2 - rome), this.panX));
      this.ox = w / 2 - rome + this.panX;
    } else this.ox = (w - MW * this.scale) / 2;
    this.oy = Math.max(0, (h - MH * this.scale) / 2);
    if (panOnly) return;
    this.cv.width = w * dpr; this.cv.height = h * dpr; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.dpr = dpr;
    this.table = null; // the writing table under the map is repainted at the new size
  }
  // A dark walnut table with grain, under the parchment: painted once per size
  paintTable() {
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height;
    const g = c.getContext('2d'), W = c.width, H = c.height;
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3a2414'); gr.addColorStop(0.5, '#2e1c10'); gr.addColorStop(1, '#24160c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) {
      const y = (i * 53.7) % H, a = 0.04 + (i % 4) * 0.015;
      g.strokeStyle = i % 3 ? `rgba(20,10,4,${a})` : `rgba(120,80,40,${a * 0.6})`; g.lineWidth = 1 + (i % 3);
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= W; x += 40) g.lineTo(x, y + Math.sin(x / 140 + i) * 4 + Math.sin(x / 37 + i * 2) * 1.5);
      g.stroke();
    }
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    this.table = c;
  }
  // Title cartouche above the map, legend below, when the table leaves room for them
  drawFrame(g, s, W) {
    const d = this.dpr, top = this.oy, bottom = this.oy + MH * this.scale, cx = this.ox + MW * this.scale / 2;
    g.setTransform(d, 0, 0, d, 0, 0);
    if (top > 64) {
      const y = top / 2, w = Math.min(460, MW * this.scale * 0.6);
      g.fillStyle = '#e9d6a8'; g.strokeStyle = '#7a5a2a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(cx - w / 2, y - 22); g.lineTo(cx + w / 2, y - 22); g.quadraticCurveTo(cx + w / 2 + 18, y, cx + w / 2, y + 22); g.lineTo(cx - w / 2, y + 22); g.quadraticCurveTo(cx - w / 2 - 18, y, cx - w / 2, y - 22); g.closePath(); g.fill(); g.stroke();
      for (const sx of [-1, 1]) { g.fillStyle = '#c9a86a'; g.beginPath(); g.ellipse(cx + sx * (w / 2 + 10), y, 7, 24, 0, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#5a1a12'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `600 ${Math.round(Math.min(24, w / 16))}px Georgia, serif`; g.fillText('IMPERIVM · ROMANVM', cx, y - 5);
      g.font = `italic 13px Georgia, serif`; g.fillStyle = '#6a4a22'; g.fillText(`${fmtYear(Math.round(s.year))} · ${t('provincesWon')}: ${conquests(W)}`, cx, y + 12); // Italy was Roman land, not a province: Sicily was the first
    }
    if (this.g.r && innerHeight - bottom > 46 && innerWidth >= 760) {
      const y = bottom + Math.min(34, (innerHeight - bottom) / 2);
      const items = [['#5e1c14', t('w.legItaly')], ['#a8322a', t('w.legRoman')], ['#f3e6c4', t('w.legFree')], ['dash', t('w.legRoute')]];
      g.font = '13px Georgia, serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      const ws = items.map(([, l]) => g.measureText(l).width + 34), tot = ws.reduce((a, b) => a + b, 0);
      let x = cx - tot / 2;
      items.forEach(([c, l], i) => {
        if (c === 'dash') { g.strokeStyle = '#e9d6a8'; g.setLineDash([3, 3]); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18, y); g.stroke(); g.setLineDash([]); }
        else { g.fillStyle = c; g.strokeStyle = '#2b1a10'; g.beginPath(); g.arc(x + 8, y, 6, 0, 7); g.fill(); g.stroke(); }
        g.fillStyle = '#e9d6a8'; g.fillText(l, x + 24, y + 1); x += ws[i];
      });
    }
  }
  // The parchment map is painted once into an offscreen canvas.
  bake() {
    this.layout();
    const c = document.createElement('canvas'); c.width = MW * 2; c.height = MH * 2;
    const g = c.getContext('2d'); g.scale(2, 2);
    // land
    const land = g.createLinearGradient(0, 0, 0, MH); land.addColorStop(0, '#d9c08a'); land.addColorStop(1, '#cfa86a');
    g.fillStyle = land; g.fillRect(0, 0, MW, MH);
    // texture
    for (let i = 0; i < 2600; i++) { const x = (i * 97.3) % MW, y = (i * 61.7 + (i % 13) * 37) % MH; g.fillStyle = `rgba(120,80,30,${0.03 + (i % 5) * 0.01})`; g.fillRect(x, y, 2 + (i % 3), 1); }
    const path = pts => { g.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); };
    const sea = g.createLinearGradient(0, 0, 0, MH); sea.addColorStop(0, '#7fa6a8'); sea.addColorStop(1, '#5e8d97');
    // coastal shallows then the sea
    for (const body of [MED, ATL, BLACK]) {
      path(body); g.save(); g.clip();
      g.fillStyle = sea; g.fillRect(0, 0, MW, MH);
      g.restore();
    }
    // islands back on top
    for (const isl of ISLANDS) { path(isl); g.fillStyle = land; g.fill(); }
    // deserts: a stipple of sand south of the Atlas and east of the Nile
    g.save(); g.fillStyle = 'rgba(170,120,60,0.18)';
    for (let i = 0; i < 1400; i++) { const lo = -10 + (i * 7.31) % 50, la = 27 + (i * 3.17) % 5.5; if (la > 31.2 - (lo > 28 && lo < 33 ? 2 : 0) || (lo > 30.6 && lo < 31.8)) continue; const [x, y] = proj(lo, la); g.fillRect(x, y, 1.5, 1.5); }
    g.restore();
    // rivers: a blue-grey ink that wanders
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const rv of RIVERS) {
      g.beginPath(); rv.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); if (!i) g.moveTo(x, y); else { const [px, py] = proj(...rv[i - 1]); g.quadraticCurveTo((px + x) / 2 + (y - py) * 0.18, (py + y) / 2 - (x - px) * 0.18, x, y); } });
      g.strokeStyle = 'rgba(70,110,120,0.75)'; g.lineWidth = 1.6; g.stroke();
    }
    // mountains: little painted peaks, lit from the west, along each chain
    for (const ch of MOUNTAINS) {
      for (let i = 1; i < ch.length; i++) {
        const [ax, ay] = proj(...ch[i - 1]), [bx, by] = proj(...ch[i]), L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 9));
        for (let j = 0; j < n; j++) {
          const f = (j + 0.5) / n, h = 6 + ((i * 7 + j * 3) % 4), w = h * 0.9, jy = ((j * 5 + i) % 3) - 1;
          const x = ax + (bx - ax) * f + ((j % 2) ? 2 : -2), y = ay + (by - ay) * f + jy * 2;
          g.fillStyle = '#9a7a4a'; g.beginPath(); g.moveTo(x - w, y + 2); g.lineTo(x, y - h); g.lineTo(x + w, y + 2); g.closePath(); g.fill(); // the shaded east face
          g.fillStyle = '#e8d3a0'; g.beginPath(); g.moveTo(x - w, y + 2); g.lineTo(x, y - h); g.lineTo(x - w * 0.15, y + 2); g.closePath(); g.fill(); // the lit west face
          if (h > 7) { g.fillStyle = 'rgba(250,250,245,0.85)'; g.beginPath(); g.moveTo(x - 2, y - h + 3); g.lineTo(x, y - h); g.lineTo(x + 2, y - h + 3); g.closePath(); g.fill(); } // snow
          g.strokeStyle = 'rgba(91,66,36,0.7)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x - w, y + 2); g.lineTo(x, y - h); g.lineTo(x + w, y + 2); g.stroke();
        }
      }
    }
    // coast lines: a wash and a dark ink line
    g.lineJoin = 'round';
    for (const body of [MED, ATL, BLACK, ...ISLANDS]) {
      path(body); g.strokeStyle = 'rgba(230,240,230,0.35)'; g.lineWidth = 7; g.stroke();
      path(body); g.strokeStyle = '#5b4224'; g.lineWidth = 1.3; g.stroke();
    }
    // sea hatching
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
    path(MED); g.save(); g.clip();
    for (let y = 6; y < MH; y += 9) { g.beginPath(); for (let x = 0; x < MW; x += 16) { g.moveTo(x + (y % 18), y); g.lineTo(x + 6 + (y % 18), y); } g.stroke(); }
    g.restore();
    // labels of the seas
    g.fillStyle = 'rgba(30,50,60,0.55)'; g.font = 'italic 20px Georgia, serif'; g.textAlign = 'center';
    g.fillText('MARE NOSTRUM', ...proj(18.5, 34.6));
    g.font = 'italic 13px Georgia, serif';
    g.textAlign = 'left'; g.fillText('Oceanus Atlanticus', ...proj(-9.6, 41.6)); g.textAlign = 'center'; g.fillText('Pontus Euxinus', ...proj(34.5, 43.4));
    g.fillText('Mare Tyrrhenum', ...proj(11.6, 39.9)); g.fillText('Mare Adriaticum', ...proj(15.4, 43.0));
    // border
    g.strokeStyle = '#5b4224'; g.lineWidth = 6; g.strokeRect(3, 3, MW - 6, MH - 6);
    g.strokeStyle = '#a8322a'; g.lineWidth = 1.5; g.strokeRect(10, 10, MW - 20, MH - 20);
    // compass rose
    const [cx, cy] = [MW - 70, MH - 70];
    g.fillStyle = '#5b4224'; g.beginPath(); g.moveTo(cx, cy - 34); g.lineTo(cx + 7, cy); g.lineTo(cx, cy + 34); g.lineTo(cx - 7, cy); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx - 34, cy); g.lineTo(cx, cy + 6); g.lineTo(cx + 34, cy); g.lineTo(cx, cy - 6); g.closePath(); g.fill();
    g.font = '12px Georgia, serif'; g.fillText('SEPTENTRIO', cx, cy - 40);
    this.base = c;
    // a land mask at half resolution, for the province borders
    const mk = document.createElement('canvas'); mk.width = MW / 2; mk.height = MH / 2;
    const mg = mk.getContext('2d'); mg.scale(0.5, 0.5); mg.fillStyle = '#fff'; mg.fillRect(0, 0, MW, MH);
    const mpath = pts => { mg.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = proj(lo, la); i ? mg.lineTo(x, y) : mg.moveTo(x, y); }); mg.closePath(); };
    mg.fillStyle = '#000'; for (const body of [MED, ATL, BLACK]) { mpath(body); mg.fill(); }
    mg.fillStyle = '#fff'; for (const isl of ISLANDS) { mpath(isl); mg.fill(); }
    this.mask = mg.getImageData(0, 0, MW / 2, MH / 2).data; this.terrKey = null;
  }

  // provinces as territories: every land pixel belongs to the nearest province within reach;
  // Roman ones wash red behind a crisp frontier, the rest are parted by faint borders
  territory(owned) {
    const key = owned.join(',');
    if (this.terrKey === key && this.terr) return this.terr;
    const w = MW / 2, h = MH / 2, c = this.terr || document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data, M = this.mask;
    const sec = (this.g.s && this.g.s.flags && this.g.s.flags.secession) || [], SECRGB = { gallia: REALMS.gauls.rgb, hispania: REALMS.gauls.rgb, britannia: REALMS.gauls.rgb, syria: [150, 80, 60], aegyptus: [150, 80, 60] }; // AD 260: the Gallic Empire and Palmyra in their own colours
    const C = REGIONS.map(R => { const [x, y] = proj(R.lon, R.lat), rl = realmOf(R.id); return [x / 2, y / 2, owned.includes(R.id), sec.includes(R.id) ? SECRGB[R.id] : rl && REALMS[rl].rgb]; });
    // a flood over land from every province's seat at once, so no realm leaps a sea; 8-way steps, a limited reach
    const own = new Int8Array(w * h).fill(-1), dist = new Uint8Array(w * h), REACH = 46;
    let q = [];
    C.forEach(([cx, cy], k) => { const i = Math.round(cy) * w + Math.round(cx); if (own[i] < 0) { own[i] = k; q.push(i); } });
    const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [-1, 1], [1, -1], [-1, -1]];
    const inReach = (k, x, y) => { const dx = x - C[k][0], dy = y - C[k][1], a = Math.atan2(dy, dx); return Math.hypot(dx, dy) < REACH * (0.82 + 0.1 * Math.sin(a * 5 + k * 1.7) + 0.05 * Math.sin(a * 13 + k)); };
    for (let step = 1; step <= REACH * 1.3 && q.length; step++) {
      const next = [];
      for (const i of q) { const x = i % w, y = (i / w) | 0;
        for (const [dx, dy] of (step % 3 ? N8 : N4)) { // mixed steps: octagons, not squares
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const j = ny * w + nx; if (own[j] >= 0 || M[j * 4] < 128 || !inReach(own[i], nx, ny)) continue;
          own[j] = own[i]; dist[j] = step; next.push(j);
        } }
      q = next;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, k = own[i]; if (k < 0) continue;
      const r = x + 1 < w ? own[i + 1] : k, b = y + 1 < h ? own[i + w] : k;
      const edge = (r !== k && r >= 0) || (b !== k && b >= 0), rom = C[k][2], nRom = (r >= 0 && C[r][2]) || (b >= 0 && C[b][2]);
      const wild = rom && ((x + 1 < w && r < 0 && M[(i + 1) * 4] > 127) || (y + 1 < h && b < 0 && M[(i + w) * 4] > 127) || (x > 0 && own[i - 1] < 0 && M[(i - 1) * 4] > 127) || (y > 0 && own[i - w] < 0 && M[(i - w) * 4] > 127));
      if ((edge && (rom || nRom) && rom !== nRom) || wild) { d.set([122, 31, 25, 200], i * 4); continue; }
      if (edge) { d.set([91, 66, 36, 90], i * 4); continue; }
      if (rom) d.set([168, 50, 42, 80], i * 4);
      else if (C[k][3]) { const c = C[k][3]; d.set([c[0], c[1], c[2], edge ? 120 : 58], i * 4); } // a realm not yet Roman, in its own colour
    }
    g.putImageData(img, 0, 0);
    this.terr = c; this.terrKey = key; return c;
  }
  toMap(e) {
    const r = this.cv.getBoundingClientRect();
    return [(e.clientX - r.left - this.ox) / this.scale, (e.clientY - r.top - this.oy) / this.scale];
  }
  pick(e) {
    const [x, y] = this.toMap(e);
    let best = null, bd = 30;
    for (const R of REGIONS) { const [px, py] = proj(R.lon, R.lat); const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = R; } }
    return best;
  }
  hover(e) { const R = this.pick(e); this.hov = R && R.id; this.cv.style.cursor = R ? 'pointer' : 'default'; }
  // a tag beside the hovered land: its odds with the legions at hand, or why it cannot be attacked yet
  tag(g, s, W) {
    if (!this.hov || this.hov === this.sel) return;
    const R = regionById(this.hov), [x, y] = proj(R.lon, R.lat); let txt;
    if (W.owned.includes(R.id)) txt = t('isRoman');
    else if (W.campaign && W.campaign.id === R.id) txt = t('marching');
    else { const ca = canAttack(s, R.id); txt = ca.ok ? `${t('odds')}: ${Math.round(odds(s, R.id, W.legions) * 100)}% · ${W.legions} ${t('legionsShort')}` : t('w.' + ca.why); }
    const rk = !W.owned.includes(R.id) && realmOf(R.id), hist = rk && REALMS[rk].hist ? L(REALMS[rk].hist) : ''; // a line of the realm's history, with its dates
    g.font = 'italic 12px Georgia, serif'; let w = g.measureText(txt).width + 14; g.font = '11px Georgia, serif'; if (hist) w = Math.max(w, g.measureText(hist).width + 14);
    const hh = hist ? 36 : 20, tx = Math.max(6, Math.min(MW - w - 6, x + 12)), ty = Math.min(MH - hh - 6, y + 6);
    g.fillStyle = 'rgba(245,232,200,0.95)'; g.strokeStyle = '#7a5a2a'; g.lineWidth = 1; g.beginPath(); g.rect(tx, ty, w, hh); g.fill(); g.stroke();
    g.fillStyle = '#3b2414'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = 'italic 12px Georgia, serif'; g.fillText(txt, tx + 7, ty + 10.5);
    if (hist) { g.font = '11px Georgia, serif'; g.fillStyle = '#6a4a2a'; g.fillText(hist, tx + 7, ty + 26); } g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  }
  click(e) { const R = this.pick(e); if (R) { this.sel = R.id; this.k = 99; this.g.audio.play('click'); this.panel(); } }

  panel() {
    const s = this.g.s, W = worldState(s), p = this.el.querySelector('.wpanel');
    const R = this.sel && regionById(this.sel);
    const inc = worldIncome(s);
    const army = W.legions + (W.campaign ? W.campaign.k : 0), up = { gold: 0.25 * army, food: 0.3 * army }; // the legions' pay and bread, shown apart from the tribute
    const incStr = Object.entries(inc).map(([k, v]) => [k, v + (up[k] || 0)]).filter(([, v]) => v > 0.05).map(([k, v]) => `+${v.toFixed(1)} ${t(k)}`).join(' · ') || '—';
    const upStr = army ? `<br>${t('upkeep')}: −${up.gold.toFixed(1)} ${t('gold')} · −${up.food.toFixed(1)} ${t('food')}` : '';
    const rc = canRecruit(s);
    let html = `<h2>${t('world')}${this.wide ? ` <small class="wyr">${fmtYear(Math.round(s.year))}</small>` : ''}</h2><div class="wstat">${t('legions')}: <b>${W.legions}</b> / ${legionCap(s)}${W.campaign ? ` · ${t('onCampaign')}: ${W.campaign.k}` : ''}<br>${t('provincesWon')}: <b>${conquests(W)}</b> <small>(${t('italyHome')})</small> · ${t('tribute')}: ${incStr}${upStr}</div>
      <button class="wb" data-a="recruit" ${rc.ok ? '' : 'disabled'}>${t('recruit')} <small>${legionCost(s).gold} ${t('gold')}, ${legionCost(s).food} ${t('food')}, ${LEGION_MEN} ${t('men')}</small></button>
      ${rc.ok ? '' : `<div class="why">${t('w.' + rc.why)}</div>`}`;
    if (R) {
      const owned = W.owned.includes(R.id), ca = canAttack(s, R.id);
      const y = Object.entries(R.yield).map(([k, v]) => `+${v} ${t(k)}${t('perSec')}`).join(' · ');
      html += `<div class="wreg"><h3>${L(R.name)}</h3><div class="date">${t('histDate')}: ${fmtYear(R.date)}</div><p>${L(R.hist)}</p>
        ${y ? `<div>${t('yields')}: <b>${y}</b>${R.sea ? ` <small>(${hasPort(s) ? t('bySeaOk') : t('bySea')})</small>` : ''}</div>` : ''}`;
      if (owned) html += `<div class="ok">✔ ${t('isRoman')}</div>`;
      else if (W.campaign && W.campaign.id === R.id) html += `<div class="ok">${t('marching')} · ${Math.max(0, Math.ceil(W.campaign.t1 - s.t))}s</div>`;
      else {
        html += `<div>${t('strength')}: <b>${'⚔'.repeat(Math.ceil(R.str / 2))}</b> (${R.str})</div>`;
        if (ca.ok) {
          this.k = Math.min(Math.max(1, this.k), W.legions);
          html += `<div class="send">${t('send')} <button data-a="minus">−</button> <b>${this.k}</b> <button data-a="plus">+</button> ${t('legionsShort')} · ${t('odds')}: <b>${Math.round(odds(s, R.id, this.k) * 100)}%</b></div>${odds(s, R.id, this.k) < 0.5 ? `<div class="why">${t(this.k < W.legions ? 'oddsLowSend' : W.legions < legionCap(s) ? 'oddsLowRaise' : 'oddsLowBarracks')}</div>` : ''}
            <button class="wb go2" data-a="attack">${t('march')}</button>`;
        } else html += `<div class="why">${t('w.' + ca.why)}</div>`;
      }
      html += '</div>';
    } else {
      html += `<p class="hintw">${t('worldHint')}</p>`;
      if (s.age >= 4 && !W.owned.includes('britannia') && W.owned.includes('gallia') && !W.campaign) html += `<button class="wb" data-a="brit">${t('w.toBrit')}</button>`; // the Empire's one land left to win, in its corner of the map
    }
    if (W.flash && s.t - W.flash.at < 45 && !W.campaign) { const F = W.flash, RF = regionById(F.id); html += `<div class="wnews ${F.won ? 'won' : 'lost'}">${F.won ? '🏛 ' + t('w.won', { p: L(RF.name) }) : '⚔ ' + t('w.lost', { p: L(RF.name) }) + ' ' + t('legionsLost')}</div>`; } // the news of the last campaign, where the player watched it
    if (!W.campaign && this.hastened) { this.hastened = false; this.g.speed = 1; this.g.updateHUD(true); } // the news has come: back to the city's pace
    if (W.campaign) { const fast = this.g.speed >= 4; html += `<button class="wb hasten${fast ? ' on' : ''}" data-a="hasten">${fast ? '▶ ' + t('marchNormal') : '▶▶▶ ' + t('hasten')} <small>${L(regionById(W.campaign.id).name)} · ${Math.max(0, Math.ceil(W.campaign.t1 - s.t))}s</small></button>`; } // the city's speed buttons are hidden behind the map
    html += `<button class="wb close" data-a="close">${t('backToCity')}</button>`;
    p.innerHTML = html;
    const on = (a, f) => { const b = p.querySelector(`[data-a=${a}]`); if (b) b.onclick = f; };
    on('brit', () => { this.sel = 'britannia'; this.k = 99; this.g.audio.play('click'); if (this.wide) { this.panX = 1e4; this.layout(true); } this.panel(); }); // on a phone, slide the map to Britain's corner
    on('recruit', () => { if (recruit(s).ok) { this.g.audio.play('build'); this.panel(); } });
    on('minus', () => { this.k = Math.max(1, this.k - 1); this.panel(); });
    on('plus', () => { this.k = Math.min(W.legions, this.k + 1); this.panel(); });
    on('attack', () => { if (attack(s, R.id, this.k).ok) this.panel(); }); // the march's own drums and horn sound when the legions set out
    on('hasten', () => { this.g.speed = this.g.speed >= 4 ? 1 : 4; this.hastened = this.g.speed >= 4; this.g.updateHUD(true); this.panel(); });
    on('close', () => this.close());
    this.panelKey = this.key();
  }
  key() { const s = this.g.s, W = worldState(s); return [W.legions, W.owned.length, !!W.campaign, W.campaign && Math.ceil(W.campaign.t1 - s.t), canRecruit(s).ok, Math.floor(s.res.gold / 10), hasPort(s), this.g.speed, this.wide && Math.round(s.year), W.flash && W.flash.at, W.flash && s.t - W.flash.at < 45].join('|'); } // on a phone the panel carries the year

  frame(dt) {
    if (!this.isOpen) return;
    this.time += dt;
    if (this.key() !== this.panelKey) this.panel();
    const g = this.ctx, s = this.g.s, W = worldState(s);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.table) this.paintTable();
    g.drawImage(this.table, 0, 0);
    this.drawFrame(g, s, W);
    g.setTransform(this.scale * this.dpr, 0, 0, this.scale * this.dpr, this.ox * this.dpr, this.oy * this.dpr);
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 24 * this.dpr; g.fillStyle = '#d9b98a'; g.fillRect(0, 0, MW, MH); g.shadowBlur = 0; g.shadowColor = 'transparent';
    g.drawImage(this.base, 0, 0, MW, MH);
    // provinces: territories with frontiers; Roman ones wash red
    if (this.mask) { g.imageSmoothingEnabled = true; g.drawImage(this.territory(W.owned), 0, 0, MW, MH); }
    // the realms' names, spaced capitals across their lands, while any of their land stands free
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const k in REALMS) {
      const RL0 = REALMS[k]; if (RL0.lands.every(id => W.owned.includes(id))) continue;
      const sec = (s.flags && s.flags.secession) || [], free = RL0.lands.filter(id => !W.owned.includes(id)), late = free.length && free.every(id => sec.includes(id)); // lands free only because they broke away in 260
      if (late && (k === 'carthage' || k === 'ptolemies')) continue; // no Carthage over Spain in the 260s: it is the Gallic Empire's, as Egypt is Palmyra's
      const RL = late && k === 'gauls' ? { at: [-0.5, 42.2], rgb: RL0.rgb, name: { en: 'IMPERIVM GALLIARVM', es: 'IMPERIO GALO' } } : late && k === 'seleucids' ? { at: RL0.at, rgb: [150, 80, 60], name: { en: 'PALMYRA', es: 'PALMIRA' } } : RL0;
      const [x, y] = proj(...RL.at), c = RL.rgb;
      const nm = L(RL.name); g.font = `italic 600 ${nm.length > 8 ? 13 : 15}px Georgia, serif`; if (g.letterSpacing !== undefined) g.letterSpacing = nm.length > 8 ? '2px' : '4px';
      g.fillStyle = `rgba(${c[0] * 0.7 | 0},${c[1] * 0.7 | 0},${c[2] * 0.7 | 0},0.7)`; g.fillText(L(RL.name), x, y);
      if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
    }
    // the great cities: towers while free, a smoking ruin where Carthage was razed
    for (const C of CITIES) {
      const [x, y] = proj(C.lon, C.lat), rom = W.owned.includes(C.land);
      if (C.n === 'Carthago' && rom && s.age < 4) { // 146 BC: Carthago deleta (Augustus refounds it as a Roman colony, 29 BC)
        g.fillStyle = '#5b4224'; for (const [dx, h] of [[-4, 3], [-1, 5], [2, 2], [5, 4]]) g.fillRect(x + dx, y - h, 2, h);
        for (let i = 0; i < 3; i++) { const ph = (this.time * 0.4 + i / 3) % 1; g.fillStyle = `rgba(80,70,60,${0.35 * (1 - ph)})`; g.beginPath(); g.arc(x + Math.sin(ph * 6 + i) * 3, y - 6 - ph * 16, 2.5 + ph * 4, 0, 7); g.fill(); }
        g.font = 'italic 10px Georgia, serif'; g.fillStyle = '#5b4224'; g.textAlign = 'left'; g.fillText('Carthago deleta', x + 9, y - 2); g.textAlign = 'center';
        continue;
      }
      g.fillStyle = rom ? '#a8322a' : '#5b4224';
      g.fillRect(x - 4, y - 3, 8, 4); g.fillRect(x - 4, y - 6, 2, 3); g.fillRect(x + 2, y - 6, 2, 3); g.fillRect(x - 1, y - 8, 2, 5);
      g.font = 'italic 10px Georgia, serif'; g.fillStyle = 'rgba(59,36,20,0.8)'; g.textAlign = C.left ? 'right' : 'left'; g.fillText(C.n, x + (C.left ? -7 : 7), y - 2); g.textAlign = 'center';
    }
    // the next conquests, linked to Rome's frontier by a dotted line
    g.setLineDash([3, 5]); g.strokeStyle = 'rgba(91,66,36,0.5)'; g.lineWidth = 1;
    for (const [a, b] of ADJ) { if (W.owned.includes(a) === W.owned.includes(b)) continue; const A = regionById(a), B = regionById(b); g.beginPath(); g.moveTo(...proj(A.lon, A.lat)); g.lineTo(...proj(B.lon, B.lat)); g.stroke(); }
    g.setLineDash([]);
    // trade routes with ships or carts
    const rome = proj(12.5, 41.9), port = hasPort(s);
    for (const id of W.owned) {
      if (id === 'latium') continue;
      const R = regionById(id); const active = !R.sea || port;
      const pts = [rome, ...(R.sea ? (LANE[id] || []).map(p => proj(...p)) : []), proj(R.lon, R.lat)];
      g.strokeStyle = active ? 'rgba(201,162,74,0.9)' : 'rgba(120,100,80,0.4)'; g.lineWidth = 2; g.setLineDash(active ? [] : [4, 4]);
      g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); g.setLineDash([]);
      if (!active) continue;
      const lens = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); tot += l; }
      for (let j = 0; j < 2; j++) {
        let d = ((this.time * 26 + j * tot / 2 + id.length * 40) % (2 * tot)); if (d > tot) d = 2 * tot - d; // there and back
        let i = 0; while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
        const f = d / lens[i], x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
        if (R.sea) { g.fillStyle = '#5b3a1a'; g.beginPath(); g.ellipse(x, y + 2, 6, 2.2, 0, 0, 7); g.fill(); g.fillStyle = '#f4ead0'; g.beginPath(); g.moveTo(x - 1, y + 1); g.lineTo(x - 1, y - 8); g.lineTo(x + 5, y); g.closePath(); g.fill(); }
        else { g.fillStyle = '#5b3a1a'; g.fillRect(x - 3, y - 2, 6, 4); }
      }
    }
    // Hannibal's march, 218–216 BC: from New Carthage over the Pyrenees, the Rhône and the Alps, to his three great victories
    const H = s.flags && s.flags.hannibal;
    if (H && s.age === 3 && s.year >= -225 && s.year <= -201 && !(s.ev && s.ev.seen && s.ev.seen.zama) && !W.owned.includes('africa')) { // only in his own years (an old save may carry the flag from before 218 BC)
      const route = HANNIBAL.map(p => proj(p[0], p[1])), f = clamp01((s.t - H.from) / 50);
      const lens = []; let tot = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); lens.push(l); tot += l; }
      let d = f * tot, i = 0; g.strokeStyle = 'rgba(106,58,122,0.85)'; g.lineWidth = 2.2; g.setLineDash([6, 4]); g.lineDashOffset = -this.time * 8;
      g.beginPath(); g.moveTo(...route[0]);
      for (i = 0; i < lens.length && d > lens[i]; i++) { g.lineTo(...route[i + 1]); d -= lens[i]; }
      let hx = route[route.length - 1][0], hy = route[route.length - 1][1];
      if (i < lens.length) { const k = d / lens[i]; hx = route[i][0] + (route[i + 1][0] - route[i][0]) * k; hy = route[i][1] + (route[i + 1][1] - route[i][1]) * k; g.lineTo(hx, hy); }
      g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
      g.font = 'italic 10px Georgia, serif'; g.textAlign = 'left';
      for (const B of HBATTLES) { // a battle is marked once the march has passed it
        const [bx, by] = proj(B.lon, B.lat); if (f * tot < B.at * tot) continue;
        g.strokeStyle = '#6a3a7a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(bx - 4, by - 4); g.lineTo(bx + 4, by + 4); g.moveTo(bx + 4, by - 4); g.lineTo(bx - 4, by + 4); g.stroke();
        g.lineWidth = 3; g.strokeStyle = 'rgba(240,225,190,0.85)'; g.strokeText(B.n, bx + 7, by + 3); g.fillStyle = '#4a2456'; g.fillText(B.n, bx + 7, by + 3);
      }
      g.textAlign = 'center';
      elephant(g, hx, hy - 3, this.time, f < 1);
    }
    // Caesar's Gallic War, 58–52 BC: when Gaul is won in the Expansion, his march from Geneva to Alesia is drawn over a minute and a half, his battles marked (Gergovia, his one defeat, in grey)
    if (W.flash && W.flash.won && W.flash.id === 'gallia' && s.age === 3 && s.year >= -100 && s.t >= W.flash.at && s.t - W.flash.at < 90) {
      const cz = la => 43.9 + (la - 45.7) * 0.6, route = CAESAR.map(p => proj(p[0], cz(p[1]))), /* (northern Gaul lies above the map's frame: its latitudes are drawn compressed, as Britain is drawn in its inset) */ f = clamp01((s.t - W.flash.at - 3) / 30), fade = clamp01((90 - (s.t - W.flash.at)) / 10);
      const lens = []; let tot = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); lens.push(l); tot += l; }
      g.globalAlpha = fade; let d = f * tot, i; g.strokeStyle = 'rgba(150,30,30,0.9)'; g.lineWidth = 2.2; g.setLineDash([6, 4]); g.lineDashOffset = -this.time * 8;
      g.beginPath(); g.moveTo(...route[0]);
      for (i = 0; i < lens.length && d > lens[i]; i++) { g.lineTo(...route[i + 1]); d -= lens[i]; }
      let hx = route[route.length - 1][0], hy = route[route.length - 1][1];
      if (i < lens.length) { const k = d / lens[i]; hx = route[i][0] + (route[i + 1][0] - route[i][0]) * k; hy = route[i][1] + (route[i + 1][1] - route[i][1]) * k; g.lineTo(hx, hy); }
      g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
      g.font = 'italic 10px Georgia, serif'; g.textAlign = 'left';
      for (const B of CBATTLES) {
        if (f < B.at) continue; const [bx, by] = proj(B.lon, cz(B.lat)), lost = B.n.startsWith('Gergovia');
        g.strokeStyle = lost ? '#6a6a6a' : '#8c1e1e'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(bx - 4, by - 4); g.lineTo(bx + 4, by + 4); g.moveTo(bx + 4, by - 4); g.lineTo(bx - 4, by + 4); g.stroke();
        g.textAlign = B.al || 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(240,225,190,0.85)'; g.strokeText(B.n, bx + B.dx, by + B.dy); g.fillStyle = lost ? '#4a4a4a' : '#5a1414'; g.fillText(B.n, bx + B.dx, by + B.dy);
      }
      g.textAlign = 'center';
      g.fillStyle = '#8c1e1e'; g.beginPath(); g.arc(hx, hy - 3, 3.2, 0, 7); g.fill(); g.fillStyle = '#e8c060'; g.fillRect(hx - 0.6, hy - 13, 1.2, 9); g.beginPath(); g.moveTo(hx, hy - 15); g.lineTo(hx - 3, hy - 11); g.lineTo(hx + 3, hy - 11); g.closePath(); g.fill(); // the eagle at the head of the column
      g.globalAlpha = 1;
    }
    // Scipio's crossing, 204–202 BC: from Sicily to Africa, the road ends at Zama where Hannibal was beaten
    const Sc = s.flags && s.flags.scipio;
    if (Sc && s.t - Sc.from < 120 && s.t >= Sc.from) {
      const route = SCIPIO.map(p => proj(p[0], p[1])), f = clamp01((s.t - Sc.from) / 25);
      const lens = []; let tot = 0; for (let i = 1; i < route.length; i++) { const l = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); lens.push(l); tot += l; }
      let d = f * tot, i; g.strokeStyle = 'rgba(168,50,42,0.9)'; g.lineWidth = 2.2; g.setLineDash([6, 4]); g.lineDashOffset = -this.time * 8;
      g.beginPath(); g.moveTo(...route[0]);
      for (i = 0; i < lens.length && d > lens[i]; i++) { g.lineTo(...route[i + 1]); d -= lens[i]; }
      let hx = route[route.length - 1][0], hy = route[route.length - 1][1];
      if (i < lens.length) { const k = d / lens[i]; hx = route[i][0] + (route[i + 1][0] - route[i][0]) * k; hy = route[i][1] + (route[i + 1][1] - route[i][1]) * k; g.lineTo(hx, hy); }
      g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
      g.fillStyle = '#a8322a'; g.beginPath(); g.moveTo(hx, hy - 12); g.lineTo(hx, hy); g.stroke(); g.fillRect(hx, hy - 12, 6, 4); // the legion's red vexillum
      g.strokeStyle = '#5a3a1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx, hy - 13); g.lineTo(hx, hy + 1); g.stroke();
      if (f >= 1) { g.font = 'italic 10px Georgia, serif'; g.textAlign = 'left'; const [bx, by] = route[route.length - 1];
        g.strokeStyle = '#a8322a'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(bx - 4, by - 4); g.lineTo(bx + 4, by + 4); g.moveTo(bx + 4, by - 4); g.lineTo(bx - 4, by + 4); g.stroke();
        g.lineWidth = 3; g.strokeStyle = 'rgba(240,225,190,0.85)'; g.textAlign = 'right'; g.strokeText('Zama 202', bx - 7, by + 3); g.fillStyle = '#7a1f19'; g.fillText('Zama 202', bx - 7, by + 3); g.textAlign = 'center'; }
    }
    // a campaign on the march
    if (W.campaign) {
      const R = regionById(W.campaign.id), f = Math.min(1, (s.t - W.campaign.t0) / (W.campaign.t1 - W.campaign.t0));
      // by sea the legions sail the trade lanes in a squadron of war galleys; by land the eagle marches
      const pts = [rome, ...(R.sea ? (LANE[R.id] || []).map(p => proj(...p)) : []), proj(R.lon, R.lat)];
      const at = q => { const lens = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); lens.push(l); tot += l; }
        let d = Math.max(0, Math.min(1, q)) * tot, i = 0; while (i < lens.length - 1 && d > lens[i]) { d -= lens[i]; i++; }
        const k = lens[i] ? d / lens[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, Math.sign(pts[i + 1][0] - pts[i][0]) || 1]; };
      const [x, y, dir] = at(f * 0.92);
      if (R.sea) for (const [dx, dy, lag] of [[0, 0, 0], [-14, 10, 0.04], [12, 12, 0.07]]) { const [gx, gy, gd] = at(f * 0.92 - lag); galley(g, gx + dx, gy + dy, gd, this.time + dx); }
      else eagle(g, x, y - 6, this.time);
      if (f > 0.78) { // the battle: flashes of bronze and the dust of the fight around the enemy's stronghold
        const [tx, ty] = proj(R.lon, R.lat), a = Math.min(1, (f - 0.78) / 0.08);
        if (R.str >= 6) { // a strong city is taken by siege: a tower rolled to the walls and a ballista loosing bolts
          g.save(); g.globalAlpha = a; const sx = tx - 20, sy = ty + 2;
          g.fillStyle = '#6a4a2a'; g.beginPath(); g.moveTo(sx - 5, sy); g.lineTo(sx - 3.5, sy - 16); g.lineTo(sx + 3.5, sy - 16); g.lineTo(sx + 5, sy); g.closePath(); g.fill();
          g.fillStyle = '#4a321c'; g.fillRect(sx - 4, sy - 18, 8, 2.5); g.fillStyle = '#c9a26a'; for (let k = 0; k < 3; k++) g.fillRect(sx - 3, sy - 13 + k * 4.5, 6, 0.8); // hides on its face
          g.fillStyle = '#2b1a10'; for (const wx of [-3.5, 3.5]) { g.beginPath(); g.arc(sx + wx, sy + 0.5, 1.6, 0, 7); g.fill(); }
          const bx = tx + 16, by = ty + 6; g.strokeStyle = '#4a321c'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(bx - 5, by); g.lineTo(bx + 5, by - 3); g.moveTo(bx - 2, by - 6); g.quadraticCurveTo(bx + 4, by - 3, bx - 2, by + 1); g.stroke();
          const q = (this.time * 1.4) % 1; g.strokeStyle = `rgba(60,40,20,${1 - q})`; g.lineWidth = 1; g.beginPath(); g.moveTo(bx - 2 - q * 12, by - 2 - q * 6); g.lineTo(bx - 6 - q * 12, by - 4 - q * 6); g.stroke(); // a bolt in flight
          g.restore();
        }
        for (let i = 0; i < 7; i++) {
          const ph = this.time * 3 + i * 1.7, rr = 8 + (i % 3) * 5;
          const bx = tx + Math.cos(i * 2.3 + this.time * 0.6) * rr, by = ty + Math.sin(i * 2.3 + this.time * 0.6) * rr * 0.6;
          g.fillStyle = `rgba(90,70,50,${0.4 * a})`; g.beginPath(); g.arc(bx, by, 7 + Math.sin(ph) * 2.5, 0, 7); g.fill();
          if (Math.sin(ph * 2.3) > 0.6) { g.strokeStyle = `rgba(255,220,120,${0.9 * a})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(bx - 3, by - 3); g.lineTo(bx + 3, by + 3); g.moveTo(bx + 3, by - 3); g.lineTo(bx - 3, by + 3); g.stroke(); }
        }
      }
    }
    // the news of a campaign: a ring widens over the land, a laurel for a victory, a broken spear for a defeat
    if (W.flash && s.t - W.flash.at < 6) {
      const R = regionById(W.flash.id), [x, y] = proj(R.lon, R.lat), f = (s.t - W.flash.at) / 6, won = W.flash.won;
      for (let i = 0; i < 2; i++) { const q = (f * 2 + i * 0.5) % 1; g.strokeStyle = won ? `rgba(168,50,42,${0.8 * (1 - q)})` : `rgba(60,50,40,${0.7 * (1 - q)})`; g.lineWidth = 3 * (1 - q) + 0.5; g.beginPath(); g.arc(x, y, 8 + q * 46, 0, 7); g.stroke(); }
      g.save(); g.translate(x, y - 24 - Math.min(1, f * 4) * 6); g.globalAlpha = Math.min(1, (1 - f) * 3);
      if (won) { g.strokeStyle = '#4a7a2a'; g.lineWidth = 2.4; for (const sd of [-1, 1]) { g.beginPath(); g.arc(0, 0, 9, Math.PI / 2 + sd * 0.25, Math.PI / 2 + sd * 2.7, sd < 0); g.stroke();
          for (let k = 0; k < 5; k++) { const a = Math.PI / 2 + sd * (0.5 + k * 0.45); g.fillStyle = '#5a8a32'; g.beginPath(); g.ellipse(Math.cos(a) * 9, Math.sin(a) * 9, 3.2, 1.4, a + sd * 0.9, 0, 7); g.fill(); } } }
      else { g.strokeStyle = '#3b2414'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 6); g.lineTo(-1, -2); g.moveTo(1, 0); g.lineTo(10, -8); g.stroke(); g.fillStyle = '#7a7a80'; g.beginPath(); g.moveTo(10, -8); g.lineTo(14, -12); g.lineTo(12, -6); g.closePath(); g.fill(); }
      g.restore();
    }
    this.britain(g, s, W); this.raid(g, s); // (after the inset: Britain's raiders cross it)
    // markers
    for (const R of REGIONS) {
      const [x, y] = proj(R.lon, R.lat), owned = W.owned.includes(R.id), sel = this.sel === R.id, hov = this.hov === R.id;
      const can = !owned && canAttack(s, R.id).ok;
      g.beginPath(); g.arc(x, y, sel ? 9 : 7, 0, 7);
      const home = owned && (R.id === 'latium' || ITALY.includes(R.id)); // Italy: Roman land before 264 BC, not a province
      g.fillStyle = home ? '#5e1c14' : owned ? '#a8322a' : '#f1e4c2'; g.fill();
      g.lineWidth = sel || hov ? 2.5 : 1.5; g.strokeStyle = can ? `rgba(240,200,90,${0.6 + 0.4 * Math.sin(this.time * 4)})` : '#5b4224'; g.stroke();
      if (R.id === 'latium') { g.fillStyle = '#f7e6b8'; g.font = 'bold 9px Georgia, serif'; g.textAlign = 'center'; g.fillText('R', x, y + 3); }
      g.font = `${sel ? 'bold ' : ''}13px Georgia, serif`; g.textAlign = 'center';
      g.lineWidth = 3; g.strokeStyle = 'rgba(240,225,190,0.85)'; g.strokeText(L(R.name), x, y - 13);
      g.fillStyle = owned ? '#7a1f19' : '#3b2414'; g.fillText(L(R.name), x, y - 13);
    }
    this.tag(g, s, W);
  }
}

// Britannia, beyond the map's northern edge, in a framed inset over the Atlantic as old maps did; its seat (pin) is the region's lon/lat
const BRIT = [[0, -30], [7, -27], [4, -19], [10, -12], [12, -4], [17, 4], [22, 13], [25, 21], [17, 24], [6, 25], [-8, 29], [-5, 22], [-11, 17], [-5, 10], [-9, 3], [-4, -5], [-9, -12], [-5, -21]];
const RAID_FROM = { carthago: [-1, 0.35], abritus: [0.3, 1] }; // the Vandals along the coast from Spain (429–439); the Goths by sea from the north (the Aegean raids of the 250s–260s)
WorldMap.prototype.raid = function (g, s) {
  const Hd = s.flags && s.flags.held; // a frontier held by the legion: a ring of gold over the province for half a minute
  if (Hd && s.t >= Hd.from && s.t - Hd.from < 30) { const R = regionById(Hd.id); if (R) { const [x, y] = proj(R.lon, R.lat), a = clamp01((30 - (s.t - Hd.from)) / 6), r = 11 + Math.sin(this.time * 3) * 1.5; g.save(); g.globalAlpha = a; g.strokeStyle = '#d8a830'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = 'rgba(80,120,40,0.9)'; g.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(t) * (r + 3), y + Math.sin(t) * (r + 3), 2.6, 1.2, t + 1.2, 0, 7); g.stroke(); } g.restore(); } }
    // a province lost in the telling (Mithridates, Boudica, the Marcomanni, the Goths): the enemy's thrust from beyond the frontier, for a minute
  const Rd = s.flags && s.flags.raid;
    if (Rd && s.t >= Rd.from && s.t - Rd.from < 60) {
      const f = clamp01((s.t - Rd.from) / 4), fade = clamp01((60 - (s.t - Rd.from)) / 8); g.save(); g.beginPath(); g.rect(10, 10, MW - 20, MH - 20); g.clip(); // (from beyond the frame's edge)
      for (const id of Rd.lands) {
        const R = regionById(id); if (!R) continue;
        const RF = RAID_FROM[Rd.by], dl = RF ? RF[0] : R.lon - 12.5, db = RF ? RF[1] : R.lat - 41.9, n = Math.hypot(dl, db) || 1, [x1, y1] = proj(R.lon, R.lat), [x0, y0] = proj(R.lon + dl / n * 7, R.lat + db / n * 7); // (from where the enemy truly came, or else away from Rome)
        const hx = x0 + (x1 - x0) * f, hy = y0 + (y1 - y0) * f, a = Math.atan2(y1 - y0, x1 - x0);
        g.globalAlpha = fade; g.strokeStyle = 'rgba(140,24,18,0.9)'; g.lineWidth = 4; g.setLineDash([9, 5]); g.lineDashOffset = -this.time * 14;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(hx - Math.cos(a) * 6, hy - Math.sin(a) * 6); g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
        g.fillStyle = '#8c1812'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - Math.cos(a - 0.5) * 13, hy - Math.sin(a - 0.5) * 13); g.lineTo(hx - Math.cos(a + 0.5) * 13, hy - Math.sin(a + 0.5) * 13); g.closePath(); g.fill();
        if (f >= 1) { const r = 10 + (this.time * 12) % 14; g.strokeStyle = `rgba(140,24,18,${0.8 * (1 - (r - 10) / 14)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(x1, y1, r, 0, 7); g.stroke(); }
        g.globalAlpha = 1;
      }
      g.restore();
    }
};

WorldMap.prototype.britain = function (g, s, W) {
  const R = regionById('britannia'); if (!R) return;
  const [px, py] = proj(R.lon, R.lat), x0 = 14, y0 = 13, w = 150, h = 88, owned = W.owned.includes('britannia'), cx = px - 6, cy = py - 6; // the island drawn round its seat
  g.save();
  g.fillStyle = '#7fa4ae'; g.fillRect(x0, y0, w, h); // its own little sea
  g.strokeStyle = '#5b4224'; g.lineWidth = 2; g.strokeRect(x0, y0, w, h); g.strokeStyle = '#a8322a'; g.lineWidth = 0.8; g.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
  g.beginPath(); g.rect(x0 + 3, y0 + 3, w - 6, h - 6); g.clip();
  const sh = (pts, ox, oy, k) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(ox + a * k, oy + b * k) : g.moveTo(ox + a * k, oy + b * k))); g.closePath(); };
  sh(BRIT, cx, cy, 1.4); g.fillStyle = owned ? '#c98a6a' : '#e8d6a8'; g.fill(); g.strokeStyle = '#5b4224'; g.lineWidth = 1.2; g.stroke();
  if (owned) { g.fillStyle = 'rgba(168,50,42,0.35)'; g.fill(); }
  const left = !owned && s.ev && s.ev.seen && s.ev.seen.alaric; // after 410 the legions are gone: the wall stands empty, its forts abandoned
  if ((owned || left) && s.flags && s.flags.keep && s.flags.keep.vallum) { // Hadrian's Wall, sea to sea across the north (AD 122), a fort at every mile
    const k = 1.4, ax = cx - 7 * k, ay = cy - 9 * k, bx = cx + 11 * k, by = cy - 8.5 * k;
    g.strokeStyle = left ? 'rgba(90,72,56,0.55)' : '#4a3020'; g.lineWidth = left ? 1.8 : 2.4; if (left) g.setLineDash([3, 3]); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, ay - 3, bx, by); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#4a3020'; if (!left) for (let i = 0; i <= 5; i++) { const t = i / 5, x = ax + (bx - ax) * t, y = ay + (by - ay) * t - 3 * 2 * t * (1 - t); g.fillRect(x - 1.5, y - 3, 3, 3); }
  }
  if (owned && s.flags && s.flags.keep && s.flags.keep.antonina) { // the Antonine Wall (142), turf between Forth and Clyde, shorter and further north
    const k = 1.4, ax = cx - 3 * k, ay = cy - 19 * k, bx = cx + 8 * k, by = cy - 19.5 * k;
    g.strokeStyle = '#5a6a30'; g.lineWidth = 2; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo((ax + bx) / 2, ay - 2, bx, by); g.stroke(); g.setLineDash([]);
  }
  g.beginPath(); g.ellipse(cx - 38, cy - 2, 12, 16, 0.3, 0, 7); g.fillStyle = '#e8d6a8'; g.fill(); g.stroke(); // Hibernia, never Roman
  g.beginPath(); g.moveTo(x0 + w - 3, cy + 34); g.lineTo(x0 + w - 22, cy + 38); g.lineTo(x0 + w - 30, y0 + h - 3); g.lineTo(x0 + w - 3, y0 + h - 3); g.fillStyle = '#e8d6a8'; g.fill(); // the coast of Gaul across the strait
  g.restore();
  g.fillStyle = '#3b2414'; g.font = 'italic 10px Georgia, serif'; g.textAlign = 'left'; g.fillText('Oceanus', x0 + 6, y0 + h - 6);
};

// a war galley: dark hull with a ram, a bank of oars that sweep, a red square sail
function galley(g, x, y, dir, tt) {
  g.save(); g.translate(x, y); g.scale(dir * 1.5, 1.5);
  g.fillStyle = 'rgba(240,245,240,0.5)'; g.beginPath(); g.ellipse(-12, 2, 6, 1.2, 0, 0, 7); g.fill(); // wake
  g.strokeStyle = '#3b2414'; g.lineWidth = 0.8;
  const sw = Math.sin(tt * 5) * 1.5;
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 2, 1); g.lineTo(i * 2 - 1 + sw, 5); g.stroke(); }
  g.fillStyle = '#4a2e18'; g.beginPath(); g.moveTo(-9, -1); g.lineTo(9, -1); g.lineTo(12, 1); g.lineTo(7, 2.5); g.lineTo(-8, 2.5); g.quadraticCurveTo(-11, 1, -10, -3); g.closePath(); g.fill();
  g.strokeStyle = '#3b2414'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -11); g.stroke();
  g.fillStyle = '#a8322a'; g.fillRect(-4, -10, 8, 6);
  g.restore();
}

function eagle(g, x, y, tt) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#7a1f19'; g.fillRect(-1, -2, 2, 18);
  g.fillStyle = '#e8b85a';
  const f = Math.sin(tt * 6) * 2;
  g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(-8, -10 - f, -14, -4); g.quadraticCurveTo(-7, -5, 0, 0); g.quadraticCurveTo(7, -5, 14, -4); g.quadraticCurveTo(8, -10 - f, 0, -4); g.fill();
  g.beginPath(); g.arc(0, -6, 2.5, 0, 7); g.fill();
  g.fillStyle = '#a8322a'; g.fillRect(-5, 2, 10, 7);
  g.fillStyle = '#e8b85a'; g.font = 'bold 5px serif'; g.textAlign = 'center'; g.fillText('SPQR', 0, 7.5);
  g.restore();
}

// Hannibal's elephant in black figure, with a rider: it sways as it walks
function elephant(g, x, y, tt, walking) {
  g.save(); g.translate(x, y + (walking ? Math.abs(Math.sin(tt * 5)) * -1 : 0)); g.scale(1.5, 1.5);
  g.fillStyle = '#3a2440';
  g.beginPath(); g.ellipse(0, 0, 9, 6, 0, 0, 7); g.fill(); // body
  g.beginPath(); g.arc(8, -3, 4.5, 0, 7); g.fill(); // head
  g.strokeStyle = '#3a2440'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(11, -1); g.quadraticCurveTo(14, 4, 12, 8); g.stroke(); // trunk
  const sw = walking ? Math.sin(tt * 5) * 1.5 : 0;
  for (const [lx, ph] of [[-6, 1], [-3, -1], [3, 1], [6, -1]]) g.fillRect(lx - 1 + sw * ph, 3, 2.4, 6);
  g.strokeStyle = '#f4ead0'; g.lineWidth = 1; g.beginPath(); g.moveTo(10, 0); g.lineTo(13, 1); g.stroke(); // tusk
  g.fillStyle = '#a8322a'; g.fillRect(-4, -9, 7, 3); // the howdah's cloth
  g.fillStyle = '#3a2440'; g.beginPath(); g.arc(0, -12, 1.8, 0, 7); g.fill(); g.fillRect(-1, -11, 2, 3); // the rider
  g.restore();
}
