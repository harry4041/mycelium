// The forest cross-section: sky, trees, mushrooms, spores, and the mycelium
// growing through the soil. Purely decorative; reads the state, never changes it.
import { SEASON_LEN, EARTH_LAND } from './data.js';
import { forestSize } from './game.js';

const H = 230, SURF = 52, MAX_SEGS = 2600;
let cv, g, buf, bg, W = 600, dpr = 1;
let segs = [], tips = [], pts = [], parts = [], leaves = [];
let lastRuns = -1, seedv = 1, col = {};

const rnd = () => { seedv = (seedv * 16807) % 2147483647; return seedv / 2147483647; };

function readColours() {
  const cs = getComputedStyle(document.documentElement);
  const office = document.documentElement.dataset.theme === 'office';
  col = {
    sky1: office ? '#dfe9f3' : '#1b2026', sky2: office ? '#f4f7fa' : '#231f1a',
    soil1: office ? '#d9cfc2' : '#241d16', soil2: office ? '#c9bcab' : '#17120d',
    litter: office ? '#a88b63' : '#5a4027',
    thread: office ? 'rgba(90,70,45,' : 'rgba(236,224,200,',
    trunk: office ? '#7a5c3e' : '#4a3a2a',
    ink: cs.getPropertyValue('--ink').trim(), dim: cs.getPropertyValue('--faint').trim(),
    spore: cs.getPropertyValue('--spore').trim(), accent: cs.getPropertyValue('--accent').trim(),
  };
}

export function initNet(canvas) {
  cv = canvas; g = cv.getContext('2d');
  buf = document.createElement('canvas'); bg = buf.getContext('2d');
  readColours();
  resize();
  window.addEventListener('resize', resize);
}

export function themeChanged() { readColours(); redrawBuffer(); }

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(200, cv.clientWidth || 600);
  cv.width = W * dpr; cv.height = H * dpr;
  buf.width = W * dpr; buf.height = H * dpr;
  redrawBuffer();
}

function redrawBuffer() {
  bg.setTransform(dpr, 0, 0, dpr, 0, 0);
  bg.clearRect(0, 0, W, H);
  for (const s of segs) drawSeg(s);
}

function drawSeg(s) {
  const cx = W / 2;
  bg.strokeStyle = col.thread + s[4] + ')';
  bg.lineWidth = s[5];
  bg.beginPath(); bg.moveTo(cx + s[0], s[1]); bg.lineTo(cx + s[2], s[3]); bg.stroke();
}

function reset() {
  segs = []; tips = []; pts = []; parts = []; leaves = [];
  seedv = 12345;
  const y0 = 140;
  for (let i = 0; i < 3; i++) tips.push({ x: 0, y: y0, a: i * 2.1 + rnd(), d: 0 });
  pts.push([0, y0]);
  if (bg) { bg.setTransform(dpr, 0, 0, dpr, 0, 0); bg.clearRect(0, 0, W, H); }
}

function grow(n) {
  const half = W / 2 - 4;
  for (let k = 0; k < n && segs.length < MAX_SEGS; k++) {
    if (!tips.length) {
      const p = pts[Math.floor(rnd() * pts.length)];
      tips.push({ x: p[0], y: p[1], a: rnd() * Math.PI * 2, d: 1 });
    }
    const i = Math.max(0, tips.length - 1 - Math.floor(rnd() * Math.min(tips.length, 12)));
    const t = tips[i];
    t.a += (rnd() - 0.5) * 0.7;
    const len = 3 + rnd() * 5;
    let nx = t.x + Math.cos(t.a) * len, ny = t.y + Math.sin(t.a) * len;
    if (ny < SURF + 8) { t.a = Math.abs(t.a) % Math.PI; ny = SURF + 8; }
    if (ny > H - 4 || nx < -half || nx > half) { tips.splice(i, 1); continue; }
    const alpha = Math.max(0.18, 0.6 - t.d * 0.04).toFixed(2), w = Math.max(0.5, 1.3 - t.d * 0.08);
    const s = [t.x, t.y, nx, ny, alpha, w];
    segs.push(s); drawSeg(s);
    t.x = nx; t.y = ny;
    if (segs.length % 3 === 0) pts.push([nx, ny]);
    if (rnd() < 0.09) tips.push({ x: nx, y: ny, a: t.a + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.6), d: t.d + 1 });
    if (tips.length > 40 && rnd() < 0.05) tips.splice(i, 1);
  }
}

// deterministic tree and mushroom slots
const TREE_SLOTS = 16, MUSH_SLOTS = 40;
function slotX(i, n, jit) { const s = Math.sin(i * 91.7 + jit) * 0.5 + 0.5; return (i + 0.25 + s * 0.5) / n; }

function drawTree(x, conn, season, size) {
  const h = 26 * size, tw = 3 * size;
  g.fillStyle = col.trunk;
  g.fillRect(x - tw / 2, SURF - h, tw, h);
  const leaf = [['#7fae5a', '#4f7e3a'], ['#4f8a3a', '#2f5f28'], ['#d1873a', '#a65a28'], null][season];
  if (leaf) {
    g.fillStyle = conn ? leaf[0] : leaf[1];
    g.globalAlpha = conn ? 1 : 0.55;
    g.beginPath(); g.arc(x, SURF - h - 6 * size, 11 * size, 0, 7); g.fill();
    g.beginPath(); g.arc(x - 7 * size, SURF - h + 1, 7 * size, 0, 7); g.arc(x + 7 * size, SURF - h + 1, 7 * size, 0, 7); g.fill();
    g.globalAlpha = 1;
  } else {
    g.strokeStyle = col.trunk; g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, SURF - h); g.lineTo(x - 8 * size, SURF - h - 12 * size);
    g.moveTo(x, SURF - h * 0.8); g.lineTo(x + 9 * size, SURF - h - 9 * size);
    g.moveTo(x, SURF - h); g.lineTo(x + 2, SURF - h - 15 * size);
    g.stroke();
  }
  if (conn) {
    g.strokeStyle = col.accent; g.globalAlpha = 0.5; g.lineWidth = 1;
    g.beginPath();
    for (let r = -1; r <= 1; r++) { g.moveTo(x, SURF); g.quadraticCurveTo(x + r * 8, SURF + 10, x + r * 14, SURF + 22); }
    g.stroke(); g.globalAlpha = 1;
  }
}

function drawMush(x, k) {
  const s = 0.8 + (Math.sin(k * 12.9) * 0.5 + 0.5) * 0.6;
  g.fillStyle = '#e9dcc4';
  g.fillRect(x - 1 * s, SURF - 6 * s, 2 * s, 6 * s);
  g.fillStyle = k % 5 === 0 ? '#b5523a' : '#b8875a';
  g.beginPath(); g.ellipse(x, SURF - 6 * s, 5 * s, 3.4 * s, 0, Math.PI, 0); g.fill();
}

let lastT = 0;
export function drawNet(S, R) {
  if (!cv) return;
  const now = performance.now(), dt = Math.min(0.1, (now - lastT) / 1000 || 0.016); lastT = now;
  if (S.gen.runs !== lastRuns || (segs.length > 20 && S.hy < 1)) { lastRuns = S.gen.runs; reset(); }
  const target = Math.min(MAX_SEGS, Math.floor(12 * Math.max(0, S.hy) ** 0.55 + 10));
  if (segs.length < target) grow(Math.min(6, target - segs.length));

  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // sky
  let gr = g.createLinearGradient(0, 0, 0, SURF);
  gr.addColorStop(0, col.sky1); gr.addColorStop(1, col.sky2);
  g.fillStyle = gr; g.fillRect(0, 0, W, SURF);
  // soil
  gr = g.createLinearGradient(0, SURF, 0, H);
  gr.addColorStop(0, col.soil1); gr.addColorStop(1, col.soil2);
  g.fillStyle = gr; g.fillRect(0, SURF, W, H - SURF);
  // litter band
  const lf = R.lc ? Math.min(1, S.litter / R.lc) : 0.5;
  g.fillStyle = col.litter; g.fillRect(0, SURF, W, 2 + 6 * lf);
  if (S.season === 3) { g.fillStyle = 'rgba(235,240,245,.85)'; g.fillRect(0, SURF - 2, W, 2); }
  // mycelium
  g.drawImage(buf, 0, 0, W * dpr, H * dpr, 0, 0, W, H);
  // live tips glow
  g.fillStyle = col.accent;
  for (let i = Math.max(0, tips.length - 14); i < tips.length; i++) {
    const t = tips[i]; g.globalAlpha = 0.5 + 0.5 * Math.sin(now / 300 + i);
    g.fillRect(W / 2 + t.x - 1, t.y - 1, 2, 2);
  }
  g.globalAlpha = 1;

  // trees
  const fs = R.m ? forestSize(R.m) : 20;
  const shown = Math.min(TREE_SLOTS, Math.max(4, Math.round(fs / 4)));
  const conn = fs ? Math.round(shown * Math.min(1, S.trees / fs)) : 0;
  const treeX = [];
  for (let i = 0; i < shown; i++) {
    const x = slotX(i, shown, 3) * W; treeX.push(x);
    drawTree(x, i < conn && S.trees > 0, S.season, 0.8 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 0.5);
  }
  // mushrooms
  const nm = Math.min(MUSH_SLOTS, S.b.mush);
  const mushX = [];
  for (let i = 0; i < nm; i++) { const x = slotX(i, MUSH_SLOTS, 11) * W; mushX.push(x); drawMush(x, i); }

  // particles: spores up, leaves down in autumn
  if (nm && R.sp > 0 && parts.length < 70 && Math.random() < 0.25 + Math.min(0.6, nm / 50)) {
    const x = mushX[Math.floor(Math.random() * nm)];
    parts.push({ x, y: SURF - 8, vx: (Math.random() - 0.5) * 8, vy: -10 - Math.random() * 14, life: 3 });
  }
  if (S.season === 2 && leaves.length < 30 && Math.random() < 0.2 && treeX.length) {
    const x = treeX[Math.floor(Math.random() * treeX.length)] + (Math.random() - 0.5) * 18;
    leaves.push({ x, y: SURF - 30, vx: (Math.random() - 0.5) * 6, vy: 6 + Math.random() * 6, life: 4 });
  }
  g.fillStyle = col.spore;
  parts = parts.filter(p => (p.life -= dt) > 0 && p.y > -4);
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life); g.fillRect(p.x, p.y, 1.5, 1.5); }
  g.fillStyle = '#c9772f';
  leaves = leaves.filter(p => (p.life -= dt) > 0 && p.y < SURF);
  for (const p of leaves) { p.x += p.vx * dt + Math.sin(now / 400 + p.y) * 0.2; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.life); g.fillRect(p.x, p.y, 2.5, 1.5); }
  g.globalAlpha = 1;

  // planet gauge in phase 4
  if (S.p.p_global) {
    const f = S.terr / EARTH_LAND, x = W - 26, y = 24;
    g.fillStyle = '#2b4a6b'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
    g.fillStyle = col.spore; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.closePath(); g.fill();
    g.fillStyle = col.ink; g.font = '10px ui-monospace, monospace'; g.textAlign = 'right';
    g.fillText((f * 100).toFixed(f < 0.1 ? 2 : 1) + '%', x - 20, y + 4);
  }
  // season progress
  g.fillStyle = col.dim; g.globalAlpha = 0.5;
  g.fillRect(0, H - 2, W * (S.clock / SEASON_LEN), 2);
  g.globalAlpha = 1;
}
