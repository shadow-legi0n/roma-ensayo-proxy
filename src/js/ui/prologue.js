// The founding legend in four panels, drawn like black-figure pottery on terracotta. Skippable.
import { getLang } from './i18n.js';

const SCENES = [
  { en: 'The twins of Rhea Silvia are set adrift on the Tiber in a basket…', es: 'Los gemelos de Rea Silvia son abandonados en el Tíber, en una cesta…' },
  { en: '…and a she-wolf finds them by the Lupercal, and nurses them.', es: '…y una loba los encuentra junto al Lupercal, y los amamanta.' },
  { en: 'Grown, they seek a sign: Romulus sees twelve vultures over the Palatine.', es: 'Ya adultos, buscan una señal: Rómulo ve doce buitres sobre el Palatino.' },
  { en: '21 April 753 BC. Romulus ploughs the sacred furrow. Rome is born.', es: '21 de abril del 753 a. C. Rómulo traza el surco sagrado. Nace Roma.' },
];
const DUR = 4.2;

export function playPrologue(onDone, audio) {
  const wrap = document.createElement('div');
  wrap.id = 'prologue';
  wrap.innerHTML = `<canvas></canvas><div class="cap"></div><button class="skip">${getLang() === 'es' ? 'Saltar ›' : 'Skip ›'}</button>`;
  document.body.appendChild(wrap);
  const cv = wrap.querySelector('canvas'), g = cv.getContext('2d'), cap = wrap.querySelector('.cap');
  let t0 = performance.now(), done = false, shown = -1;
  const finish = () => { if (done) return; done = true; wrap.classList.add('out'); setTimeout(() => wrap.remove(), 600); onDone(); };
  wrap.querySelector('.skip').onclick = finish;
  wrap.addEventListener('pointerdown', e => { if (e.target.tagName !== 'BUTTON') finish(); });
  const key = e => { if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') { finish(); window.removeEventListener('keydown', key); } };
  window.addEventListener('keydown', key);
  if (audio) audio.play('event');
  const frame = now => {
    if (done) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.floor(W * dpr)) { cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = Math.max(0, (now - t0) / 1000), i = Math.floor(t / DUR), f = (t % DUR) / DUR;
    if (i >= SCENES.length) { finish(); return; }
    if (i !== shown) { shown = i; cap.textContent = SCENES[i][getLang()] || SCENES[i].en; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in'); if (audio && i) audio.play('click'); }
    drawVase(g, W, H);
    const S = Math.min(W / 900, (H * 0.72 - 26) / 420); // fits between the two meander bands (the fig tree stays clear of the top one on short screens)
    g.save(); g.translate(W / 2, H * 0.47); g.scale(S, S);
    const a = Math.min(1, f * 4, (1 - f) * 5);
    g.globalAlpha = a;
    [river, wolf, vultures, furrow][i](g, f, t);
    g.restore(); g.globalAlpha = 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const INK = '#1d120b', CLAY = '#c8743c', LINE = '#e6a86c';

function drawVase(g, W, H) {
  const gr = g.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H / 2, Math.max(W, H) * 0.7);
  gr.addColorStop(0, '#d9874a'); gr.addColorStop(0.7, '#b8622e'); gr.addColorStop(1, '#5a2a12');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // meander (Greek key) bands
  const band = (y) => {
    g.fillStyle = INK; g.fillRect(0, y, W, 26);
    g.strokeStyle = CLAY; g.lineWidth = 3;
    for (let x = -20; x < W + 40; x += 36) {
      g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x, y + 6); g.lineTo(x + 24, y + 6); g.lineTo(x + 24, y + 16); g.lineTo(x + 10, y + 16); g.lineTo(x + 10, y + 11); g.stroke();
    }
  };
  band(H * 0.08); band(H * 0.8);
}

function river(g, f, t) {
  g.strokeStyle = INK; g.lineWidth = 6;
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    for (let x = -420; x <= 420; x += 10) { const y = 60 + k * 34 + Math.sin(x / 40 + t * 2 + k) * 8; x === -420 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.stroke();
  }
  const bx = -300 + f * 520, by = 40 + Math.sin(t * 2) * 6;
  g.save(); g.translate(bx, by); g.rotate(Math.sin(t * 1.7) * 0.06);
  g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, 70, 24, 0, 0, Math.PI); g.fill();
  g.strokeStyle = LINE; g.lineWidth = 2; for (let k = -50; k <= 50; k += 14) { g.beginPath(); g.moveTo(k, 2); g.lineTo(k * 0.85, 20); g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(-18, -12, 13, 0, 7); g.arc(18, -10, 13, 0, 7); g.fill();
  g.restore();
  // fig tree on the bank
  g.fillStyle = INK; g.fillRect(300, -100, 12, 150);
  for (const [x, y, r] of [[306, -130, 46], [266, -104, 32], [346, -102, 34], [306, -168, 28]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.strokeStyle = CLAY; g.lineWidth = 2; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(270 + k * 12, -140 + (k % 3) * 18, 6, 0.5, 2.6); g.stroke(); }
}

function wolf(g, f, t) {
  g.fillStyle = INK;
  // cave arch
  g.beginPath(); g.moveTo(-430, 150); g.quadraticCurveTo(-430, -200, 0, -200); g.quadraticCurveTo(430, -200, 430, 150); g.lineTo(380, 150); g.quadraticCurveTo(380, -160, 0, -160); g.quadraticCurveTo(-380, -160, -380, 150); g.fill();
  g.save(); g.translate(-20, 30);
  // body
  g.beginPath(); g.ellipse(0, 0, 170, 62, 0, 0, 7); g.fill();
  // neck & head (turned back toward the twins)
  g.beginPath(); g.moveTo(130, -20); g.quadraticCurveTo(190, -90, 230, -100); g.lineTo(290, -86); g.lineTo(300, -70); g.lineTo(240, -58); g.quadraticCurveTo(200, -20, 160, 30); g.fill();
  g.beginPath(); g.moveTo(225, -100); g.lineTo(232, -140); g.lineTo(250, -98); g.fill();
  // legs
  for (const x of [-130, -90, 90, 130]) { g.beginPath(); g.moveTo(x - 14, 20); g.lineTo(x - 8, 130); g.lineTo(x + 10, 130); g.lineTo(x + 14, 20); g.fill(); }
  // tail
  g.lineWidth = 16; g.strokeStyle = INK; g.lineCap = 'round'; g.beginPath(); g.moveTo(-160, -10); g.quadraticCurveTo(-240, -20, -250, 60); g.stroke();
  // incised details
  g.strokeStyle = LINE; g.lineWidth = 2.5;
  g.beginPath(); g.arc(258, -84, 4, 0, 7); g.stroke();
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-60 + k * 30, -40); g.quadraticCurveTo(-50 + k * 30, -10, -60 + k * 30, 20); g.stroke(); }
  g.beginPath(); g.moveTo(100, -40); g.quadraticCurveTo(150, -30, 175, -60); g.stroke();
  // the twins beneath, suckling
  const bob = Math.sin(t * 3) * 3;
  g.fillStyle = INK;
  for (const x of [-40, 40]) { g.beginPath(); g.arc(x, 92 + bob, 22, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + (x < 0 ? -40 : 40), 110 + bob, 42, 20, 0, 0, 7); g.fill(); }
  g.strokeStyle = LINE; for (const x of [-40, 40]) { g.beginPath(); g.arc(x, 92 + bob, 22, 3.6, 5.8); g.stroke(); }
  g.restore();
  void f;
}

function vultures(g, f, t) {
  g.fillStyle = INK;
  // Palatine hill and the augur Romulus with his lituus
  g.beginPath(); g.moveTo(-450, 170); g.quadraticCurveTo(-200, 10, 50, 60); g.quadraticCurveTo(250, 100, 450, 170); g.fill();
  g.save(); g.translate(-120, 40);
  g.beginPath(); g.arc(0, -120, 18, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-22, -100); g.lineTo(22, -100); g.lineTo(34, 0); g.lineTo(-34, 0); g.fill();
  g.lineWidth = 7; g.strokeStyle = INK; g.lineCap = 'round';
  g.beginPath(); g.moveTo(12, -90); g.lineTo(70, -150); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(70, -150); g.lineTo(80, -200); g.arc(92, -200, 12, Math.PI, 0); g.stroke();
  g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(-18, -60); g.lineTo(18, -60); g.moveTo(-26, -30); g.lineTo(26, -30); g.stroke();
  g.restore();
  // twelve vultures, appearing one by one
  const n = Math.min(12, Math.floor(f * 16) + 1);
  for (let k = 0; k < n; k++) {
    const x = -220 + (k % 6) * 100 + Math.sin(t + k) * 12, y = -150 + Math.floor(k / 6) * 62 + Math.cos(t * 1.3 + k) * 8 + (k % 2) * 14;
    const w = 26 + Math.sin(t * 5 + k) * 6;
    g.lineWidth = 6; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(x - 36, y - w * 0.4); g.quadraticCurveTo(x - 14, y - w, x, y); g.quadraticCurveTo(x + 14, y - w, x + 36, y - w * 0.4); g.stroke();
  }
  g.fillStyle = INK; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'right';
  g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][n - 1], 430, -120);
}

function furrow(g, f, t) {
  const x = -380 + f * 700;
  // the furrow behind the plough
  g.strokeStyle = INK; g.lineWidth = 10; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-400, 120); g.lineTo(x - 90, 120); g.stroke();
  g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(-400, 114); g.lineTo(x - 90, 114); g.stroke();
  g.save(); g.translate(x, 0);
  g.fillStyle = INK;
  // ox (white bull and cow pulled it, Plutarch says; here in black-figure)
  g.beginPath(); g.ellipse(90, 30, 90, 45, 0, 0, 7); g.fill();
  g.beginPath(); g.ellipse(190, 10, 34, 26, -0.3, 0, 7); g.fill();
  g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(190, -12); g.quadraticCurveTo(210, -40, 230, -30); g.moveTo(180, -14); g.quadraticCurveTo(170, -44, 150, -40); g.stroke();
  const step = Math.sin(t * 6) * 10;
  for (const [lx, s] of [[30, 1], [60, -1], [130, 1], [160, -1]]) { g.beginPath(); g.moveTo(lx - 8, 50); g.lineTo(lx - 6 + s * step, 120); g.lineTo(lx + 8 + s * step, 120); g.lineTo(lx + 10, 50); g.fill(); }
  // plough and Romulus
  g.lineWidth = 7; g.beginPath(); g.moveTo(10, 30); g.lineTo(-70, 70); g.lineTo(-90, 118); g.stroke();
  g.beginPath(); g.arc(-120, -70, 17, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-140, -50); g.lineTo(-100, -50); g.lineTo(-86, 40); g.lineTo(-150, 40); g.fill();
  g.beginPath(); g.moveTo(-145, 40); g.lineTo(-150 - step * 0.5, 120); g.lineTo(-136, 120); g.lineTo(-128, 40); g.moveTo(-108, 40); g.lineTo(-104 + step * 0.5, 120); g.lineTo(-92, 120); g.lineTo(-96, 40); g.fill();
  g.lineWidth = 6; g.beginPath(); g.moveTo(-100, -30); g.lineTo(-70, 60); g.stroke();
  g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(60, 10); g.quadraticCurveTo(90, 0, 120, 12); g.stroke();
  g.restore();
}
