// Game state and simulation. No DOM access here, so tools/sim.mjs can run it in Node.
import {
  SEASON_LEN, SEASONS, EARTH_LAND, BUILD, PROJECTS, SITES, MUTATIONS, BUFFS,
  EVENTS, EVENT_WAIT, ACHIEVEMENTS, STORY, MILESTONE_FX, milestoneCount,
} from './data.js';

export const SAVE_KEY = 'mycelium-save-1';
export let S = null;
export function setState(x) { S = x; }

// ---------------------------------------------------------------- formatting
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(x) {
  if (x === undefined || x === null || Number.isNaN(x)) return '0';
  if (!Number.isFinite(x)) return '∞';
  const a = Math.abs(x);
  if (a < 10) return Number.isInteger(x) ? String(x) : x.toFixed(2);
  if (a < 1000) return Number.isInteger(x) || a >= 100 ? x.toFixed(0) : x.toFixed(1);
  const e = Math.floor(Math.log10(a) / 3);
  if (e >= SUF.length) return x.toExponential(2).replace('e+', 'e');
  const v = x / 1000 ** e;
  return (Math.abs(v) < 10 ? v.toFixed(2) : Math.abs(v) < 100 ? v.toFixed(1) : v.toFixed(0)) + SUF[e];
}
export const fmtLen = m => m < 1000 ? fmt(m) + ' m' : fmt(m / 1000) + ' km';
export const fmtArea = k => fmt(k) + ' km²';
export function fmtTime(s) {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600), mi = Math.floor(s / 60) % 60, se = s % 60;
  return h ? `${h}h ${mi}m` : mi ? `${mi}m ${se}s` : `${se}s`;
}

// ---------------------------------------------------------------- fresh state
export function fresh(carry) {
  const st = { clicks: 0, totN: 0, totS: 0, totI: 0, totSp: 0, runSp: 0, time: 0, treesDied: 0, events: 0, years: 0, yearsAll: 0 };
  const x = {
    v: 1, t: Date.now(),
    n: 0, litter: 100, hy: 0.2, s: 0, i: 0, sp: 0, attn: 0, terr: 0,
    b: Object.fromEntries(BUILD.map(b => [b.id, 0])),
    trees: 0, dead: 0, health: 80, take: 0.3, deathT: 0, sapT: 0,
    p: {}, sites: 0, auto: {}, buffs: [], ev: null, evT: 45,
    clock: 0, season: 0,
    f: {}, seen: {}, ach: {}, log: [],
    st,
    gen: { g: 0, total: 0, runs: 0, wins: 0, mut: {} },
    opt: { buy: 1, title: false, tab: 'proj' },
    won: false,
  };
  if (carry) {
    x.gen = carry.gen; x.ach = carry.ach; x.opt = carry.opt;
    st.clicks = carry.st.clicks; st.yearsAll = carry.st.yearsAll;
    x.auto = carry.auto;
  }
  const mu = x.gen.mut;
  if (mu.wall) { x.n = 100; x.hy = 20; x.b.tip = 8; x.b.gland = 2; }
  if (mu.memory) for (const p of PROJECTS) if (p.p1) x.p[p.id] = true;
  return x;
}

// ---------------------------------------------------------------- modifiers
function baseMods() {
  return {
    digest: 1, yield: 1, glandY: 0.15, click: 1, clickSec: 0, extend: 1,
    cordSpd: 1, cordUp: 1, cap: 1, litterRegen: 1, litterCap: 1, autumn: 1, winterPen: 1,
    reach: 1, treeN: 1, sugar: 1, heal: 1, relay: 1, insight: 1, forest: 0, leaf: 1,
    winterInsight: 1, forecast: false, mantle: 0.1,
    spores: 1, attn: 1, spread: 1, study: 1, glow: false, decoy: false, aphidFree: false,
    rivalWin: false, farSites: false, genomeGain: 1, offline: 0.5,
    G: 1, autos: {},
  };
}

export function mods() {
  const m = baseMods();
  for (const p of PROJECTS) if (S.p[p.id]) p.fx(m);
  for (const [id, k] of Object.entries(MILESTONE_FX)) m[k] *= 2 ** milestoneCount(S.b[id]);
  for (let i = 0; i < S.sites; i++) { SITES[i].fx(m); m.G *= 1.3; }
  for (const u of MUTATIONS) { const l = S.gen.mut[u.id] | 0; if (l) u.fx(m, l); }
  for (const b of S.buffs) if (!(b.d > 0) && BUFFS[b.id]) BUFFS[b.id].fx(m);
  m.G *= 1 + 0.01 * Object.keys(S.ach).length;
  m.G *= 1 + 0.02 * S.gen.g;
  if (S.p.p_global) m.G *= 1 + 0.5 * Math.log10(1 + S.terr / 1e4);
  return m;
}

export function seasonMods(m) {
  const s = SEASONS[S.season], o = { ...s };
  if (s.id === 'winter') {
    for (const k of ['grow', 'digest', 'litter', 'sugar', 'spore']) o[k] = 1 - (1 - s[k]) * m.winterPen;
    o.insight *= m.winterInsight;
  }
  if (s.id === 'autumn') o.litter *= m.autumn;
  return o;
}

// ---------------------------------------------------------------- derived numbers
export const reach = m => (1 + S.hy / 5) * m.reach;
export const litterCap = (m, R) => 150 * R * m.litterCap;
export const nCap = m => (100 + 150 * S.b.scl) * 1.15 ** S.b.scl * m.cap;
export const yieldPer = m => (1 + m.glandY * S.b.gland) * m.yield * m.G;
export const forestSize = m => Math.max(0, 20 + m.forest - S.dead);
export const treeReach = m => Math.max(0, Math.min(forestSize(m), Math.floor(S.hy * m.reach / 15)));
export const treeCost = () => 40 * 1.11 ** S.trees;
export const extendCost = () => 3 + S.hy * 0.1;
export const siteAttn = () => SITES.slice(0, S.sites).reduce((a, s) => a + (s.attn || 0), 0);
export const healPoint = m => Math.min(0.9, 0.45 + 0.1 * Math.log2(m.heal * (1 + 0.05 * S.b.mantle)));
export function buildCost(id, k = S.b[id]) { const b = BUILD.find(x => x.id === id); return b.base * b.g ** k; }
export function genomeGain(m) {
  if (S.sites < 1) return 0;
  const x = Math.max(0, Math.log10(Math.max(1, S.st.runSp)) - 6);
  return Math.floor(4 * x ** 1.5 * m.genomeGain * (S.won ? 2 : 1));
}
export function phase() {
  if (S.p.p_global) return 4;
  if (S.p.p_fruit) return 3;
  if (S.f.roots) return 2;
  return 1;
}

// rates for the UI, refreshed every tick
export const R = {};

// ---------------------------------------------------------------- helpers for events
export const GH = {
  rand: () => Math.random(),
  fmt,
  rate: {},
  buff(id, t, d = 0) {
    const b = S.buffs.find(x => x.id === id);
    if (b) { b.t = Math.max(b.t, t); b.d = Math.min(b.d || 0, d); } else S.buffs.push({ id, t, d });
  },
  log,
};

export function log(text, cls = '') {
  S.log.unshift({ t: S.st.time, text, cls });
  if (S.log.length > 80) S.log.length = 80;
  if (GH.onLog) GH.onLog();
}

function addN(x, m) {
  S.n += x; S.st.totN += x;
  const c = nCap(m);
  if (S.n > c) { S.n = c; S.f.capHit = true; }
}

// ---------------------------------------------------------------- the tick
let slow = 0, autoT = 0;
export function tick(dt) {
  const m = mods(), se = seasonMods(m);
  S.st.time += dt;

  // seasons
  S.clock += dt;
  while (S.clock >= SEASON_LEN) {
    S.clock -= SEASON_LEN;
    S.season = (S.season + 1) % 4;
    if (S.season === 0) { S.st.years++; S.st.yearsAll++; }
    if (S.season === 2) S.f.seenAutumn = true;
    if (S.season === 3) S.f.seenWinter = true;
  }

  // litter and digestion
  const Rr = reach(m), lc = litterCap(m, Rr);
  const regen = (0.6 * Rr + 0.3 * S.trees * m.leaf) * m.litterRegen * se.litter;
  if (S.litter < lc) S.litter = Math.min(lc, S.litter + regen * dt);
  const dcap = S.b.tip * 0.25 * m.digest * se.digest;
  const dig = Math.min(S.litter, dcap * dt);
  S.litter -= dig;
  const y = yieldPer(m);
  addN(dig * y, m);

  // rhizomorphs
  const up = S.b.cord * 0.1 * m.cordUp;
  const grow = S.b.cord * 0.15 * m.cordSpd * se.grow;
  if (up > 0 && S.n >= up * dt) { S.n -= up * dt; S.hy += grow * dt; }
  if (S.hy >= 30 && !S.f.roots) S.f.roots = true;

  // trees
  const fs = forestSize(m);
  if (S.trees > fs) S.trees = fs;
  let sugarRate = 0, treeNRate = 0, dh = 0;
  if (S.trees > 0) {
    const r = S.take;
    treeNRate = S.trees * 0.12 * (1.3 - r) * m.treeN;
    const need = treeNRate * dt;
    let fed = 1;
    if (S.n >= need) S.n -= need; else { fed = need > 0 ? S.n / need : 1; S.n = 0; }
    const hf = S.health < 30 ? 0.3 + 0.7 * S.health / 30 : 1;
    sugarRate = S.trees * 0.12 * (0.4 + 1.6 * r) * m.sugar * (1 + m.mantle * S.b.mantle) * se.sugar * m.G * hf * fed;
    S.s += sugarRate * dt; S.st.totS += sugarRate * dt;
    const r0 = healPoint(m);
    dh = fed < 0.999 ? -3 : 4 * (r0 - r);
    if (dh > 0) dh *= m.heal * (1 + 0.05 * S.b.mantle);
    S.health = Math.max(0, Math.min(100, S.health + dh * dt));
    if (S.health <= 0) {
      S.deathT += dt;
      if (S.deathT >= 15) {
        S.deathT = 0; S.trees--; S.dead++; S.st.treesDied++;
        const burst = 400 + lc * 0.5;
        S.litter += burst;
        log(`A tree has died. Its wood rots into ${fmt(burst)} leaves for you to eat.`, 'bad');
      }
    } else S.deathT = 0;
  } else if (S.health < 80) S.health = Math.min(80, S.health + dt);
  if (S.dead > 0) { S.sapT += dt; if (S.sapT >= 90) { S.sapT = 0; S.dead--; } }

  // insight
  let insightRate = S.b.relay * 0.03 * (1 + S.trees / 8) * m.relay * m.insight * se.insight * m.G;
  if (m.glow) insightRate *= 1 + S.attn / 50;
  S.i += insightRate * dt; S.st.totI += insightRate * dt;

  // spores and attention
  const trample = S.attn > 100 ? 100 / S.attn : 1;
  const sporeRate = S.b.mush * 0.4 * m.spores * se.spore * m.G * 1.25 ** S.b.cap * trample;
  S.sp += sporeRate * dt; S.st.totSp += sporeRate * dt; S.st.runSp += sporeRate * dt;
  const attnGain = S.b.mush * 0.03 * m.attn * (1 + siteAttn());
  S.attn = Math.max(0, S.attn + (attnGain - S.attn * 0.01) * dt);

  // territory
  let terrRate = 0;
  if (S.p.p_global) {
    if (S.terr <= 0) S.terr = SITES.reduce((a, s) => a + s.area, 0);
    const k = 0.00004 * Math.log10(1 + sporeRate) * m.spread;
    terrRate = k * S.terr * Math.sqrt(Math.max(0, 1 - S.terr / EARTH_LAND));
    S.terr = Math.min(EARTH_LAND, S.terr + terrRate * dt);
  }

  // buffs
  for (const b of S.buffs) { if (b.d > 0) b.d -= dt; else b.t -= dt; }
  S.buffs = S.buffs.filter(b => b.t > 0);

  // events
  if (S.ev) {
    S.ev.t -= dt;
    if (S.ev.t <= 0) { const e = EVENTS.find(x => x.id === S.ev.id); answer(e ? e.def : 0, true); }
  } else if (S.hy >= 5) {
    S.evT -= dt;
    if (S.evT <= 0) {
      S.evT = 50 + GH.rand() * 50;
      const ok = EVENTS.filter(e => e.when(S, m));
      if (ok.length && GH.rand() < 0.6) {
        let w = ok.reduce((a, e) => a + e.w, 0) * GH.rand();
        const e = ok.find(e => (w -= e.w) < 0) || ok[0];
        S.ev = { id: e.id, t: EVENT_WAIT };
      }
    }
  }

  // automation, twice a second
  autoT += dt;
  if (autoT >= 0.5) { autoT = 0; autoBuy(m); }

  // story and achievements, once a second
  slow += dt;
  if (slow >= 1) { slow = 0; checks(); }

  Object.assign(R, {
    regen, lc, dcap, y, up, grow, digest: Math.min(dcap, S.litter > 1 ? dcap : regen),
    n: Math.min(dcap, S.litter > 1 ? dcap : regen) * y - (up > 0 && S.n > 0 ? up : 0) - treeNRate,
    treeN: treeNRate, s: sugarRate, i: insightRate, sp: sporeRate, attn: attnGain, terr: terrRate,
    dh, cap: nCap(m), reach: Rr, m, se, trample,
  });
  GH.rate = R;
}

function checks() {
  for (const s of STORY) if (!S.seen[s.id] && s.when(S)) { S.seen[s.id] = 1; log(s.text, 'story'); }
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = 1; log(`Achievement: ${a.name} (everything +1%)`, 'ach'); }
}

// ---------------------------------------------------------------- spending
const RES = { n: 'n', s: 's', i: 'i', sp: 'sp' };
export function canPay(cost) { for (const k in cost) if ((S[RES[k]] || 0) < cost[k]) return false; return true; }
function pay(cost) { for (const k in cost) S[RES[k]] -= cost[k]; }

export function buildVisible(b) { return b.show(S); }
export function buyCount(id) {
  // how many the current buy amount would buy, and their total cost
  const b = BUILD.find(x => x.id === id), have = S[b.res];
  const want = S.opt.buy;
  let k = S.b[id], tot = 0, n = 0;
  while (n < (want === 'max' ? 1000 : want)) {
    const c = b.base * b.g ** k;
    if (want === 'max' && tot + c > have) break;
    tot += c; k++; n++;
  }
  if (want === 'max' && n === 0) { tot = b.base * b.g ** S.b[id]; n = 1; }
  return { n, cost: tot };
}
function buy(id, n) {
  const b = BUILD.find(x => x.id === id);
  if (!b || !b.show(S)) return 0;
  let got = 0;
  for (let j = 0; j < n; j++) {
    const c = buildCost(id);
    if (S[b.res] < c) break;
    S[b.res] -= c; S.b[id]++; got++;
  }
  return got;
}

function autoBuy(m) {
  for (const b of BUILD) {
    if (!m.autos[b.id] || !S.auto[b.id] || !b.show(S)) continue;
    for (let j = 0; j < 25; j++) {
      const c = buildCost(b.id);
      if (c > S[b.res] * 0.5) break;
      S[b.res] -= c; S.b[b.id]++;
    }
  }
  if (m.autos.tree && S.auto.tree) {
    for (let j = 0; j < 10 && S.trees < treeReach(m); j++) {
      const c = treeCost();
      if (c > S.n * 0.5) break;
      S.n -= c; S.trees++;
    }
  }
}

export function projVisible(p) { return !S.p[p.id] && p.req(S); }

// ---------------------------------------------------------------- player actions
export function answer(idx, auto = false) {
  if (!S.ev) return;
  const e = EVENTS.find(x => x.id === S.ev.id);
  S.ev = null;
  if (!e) return;
  const c = e.choices[idx] || e.choices[e.def];
  const msg = c.fn(S, GH, mods());
  S.st.events++;
  log(`${e.title}: ${msg}${auto ? ' (chosen for you)' : ''}`, 'event');
}

export function act(a, v) {
  const m = mods();
  switch (a) {
    case 'dig': {
      S.st.clicks++;
      const amt = Math.min(S.litter, m.click);
      S.litter -= amt;
      let g = (amt > 0 ? amt : 0.1) * yieldPer(m);
      if (m.clickSec && R.n > 0) g += R.n * m.clickSec;
      addN(g, m);
      return g;
    }
    case 'ext':
      if (S.n >= extendCost()) { S.n -= extendCost(); S.hy += m.extend; }
      return;
    case 'buy': {
      const n = S.opt.buy === 'max' ? 1000 : S.opt.buy;
      return buy(v, n);
    }
    case 'qty': S.opt.buy = v === 'max' ? 'max' : +v; return;
    case 'tree': {
      const n = S.opt.buy === 'max' ? 1000 : S.opt.buy;
      for (let j = 0; j < n && S.trees < treeReach(m) && S.n >= treeCost(); j++) { S.n -= treeCost(); S.trees++; }
      return;
    }
    case 'take': S.take = Math.max(0, Math.min(1, +v || 0)); return;
    case 'proj': {
      const p = PROJECTS.find(x => x.id === v);
      if (!p || !projVisible(p) || !canPay(p.cost)) return;
      pay(p.cost); S.p[p.id] = true;
      log(`Upgrade: ${p.name}.`, 'proj');
      if (p.final) { S.won = true; S.gen.wins++; log('The last spores rise past the clouds, past the blue, into the dark. Somewhere, a long way off, is another wet world.', 'story'); }
      return;
    }
    case 'site': {
      const s = SITES[S.sites];
      if (!s || (s.far && !m.farSites) || S.sp < s.cost) return;
      S.sp -= s.cost; S.sites++;
      log(`Colonised: ${s.name}.`, 'proj');
      return;
    }
    case 'ev': return answer(+v);
    case 'auto': S.auto[v] = !S.auto[v]; return;
    case 'mut': {
      const u = MUTATIONS.find(x => x.id === v);
      if (!u) return;
      const l = S.gen.mut[u.id] | 0;
      if (l >= u.max || S.gen.g < u.cost(l)) return;
      S.gen.g -= u.cost(l); S.gen.mut[u.id] = l + 1;
      return;
    }
    case 'sporulate': {
      const g = genomeGain(m);
      if (S.sites < 1) return;
      const carry = { gen: S.gen, ach: S.ach, opt: S.opt, st: S.st, auto: S.auto };
      carry.gen.g += g; carry.gen.total += g; carry.gen.runs++;
      S = fresh(carry);
      log(`You release your spores and start a new life with +${g} DNA.`, 'story');
      return g;
    }
  }
}

// ---------------------------------------------------------------- save / load
function merge(def, x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return def;
  for (const k of Object.keys(def)) {
    if (!(k in x)) continue;
    const d = def[k], v = x[k];
    if (typeof d === 'number') { if (typeof v === 'number' && Number.isFinite(v)) def[k] = v; }
    else if (typeof d === 'boolean') { if (typeof v === 'boolean') def[k] = v; }
    else if (typeof d === 'string') { if (typeof v === 'string') def[k] = v; }
    else if (Array.isArray(d)) { if (Array.isArray(v)) def[k] = v; }
    else if (d && typeof d === 'object') {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        // open maps (projects, flags...) keep any safe key; fixed shapes are merged
        if (Object.keys(d).length === 0) {
          for (const [kk, vv] of Object.entries(v)) if (!['__proto__', 'constructor', 'prototype'].includes(kk) && ['number', 'boolean'].includes(typeof vv)) d[kk] = vv;
        } else merge(d, v);
      }
    } else if (d === null) def[k] = v && typeof v === 'object' ? v : null;
  }
  return def;
}

export function sanitize(x) {
  const s = merge(fresh(), x);
  if (!s.gen.mut || typeof s.gen.mut !== 'object') s.gen.mut = {};
  if (s.ev && !EVENTS.find(e => e.id === s.ev.id)) s.ev = null;
  if (s.ev) s.ev = { id: String(s.ev.id), t: Number.isFinite(s.ev.t) ? s.ev.t : EVENT_WAIT };
  s.buffs = s.buffs.filter(b => b && BUFFS[b.id] && Number.isFinite(b.t)).map(b => ({ id: b.id, t: b.t, d: Number.isFinite(b.d) ? b.d : 0 }));
  s.log = s.log.filter(l => l && typeof l.text === 'string').slice(0, 80).map(l => ({ t: +l.t || 0, text: l.text, cls: typeof l.cls === 'string' ? l.cls : '' }));
  s.sites = Math.max(0, Math.min(SITES.length, Math.floor(s.sites)));
  s.season = Math.max(0, Math.min(3, Math.floor(s.season)));
  if (![1, 10, 100, 'max'].includes(s.opt.buy)) s.opt.buy = 1;
  for (const k of Object.keys(s.b)) s.b[k] = Math.max(0, Math.floor(s.b[k]));
  return s;
}

export function save(store) {
  S.t = Date.now();
  try { store.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch { return false; }
}
export function load(store) {
  try { const raw = store.getItem(SAVE_KEY); if (raw) { S = sanitize(JSON.parse(raw)); return true; } } catch { }
  S = fresh(); return false;
}
export function exportSave() {
  S.t = Date.now();
  return 'MYC1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
}
export function importSave(str) {
  str = String(str).trim();
  if (str.startsWith('MYC1:')) str = str.slice(5);
  const x = JSON.parse(decodeURIComponent(escape(atob(str))));
  S = sanitize(x);
}

// run time passed while away (offline progress); returns a summary
export function catchUp(seconds) {
  const m = mods();
  const capS = m.offline >= 1 ? 86400 : 28800;
  const sim = Math.min(seconds, capS) * m.offline;
  if (sim < 5) return null;
  const before = { n: S.st.totN, s: S.st.totS, i: S.st.totI, sp: S.st.totSp, hy: S.hy };
  let left = sim;
  while (left > 0) { const d = Math.min(1, left); tick(d); left -= d; }
  return { away: seconds, sim, n: S.st.totN - before.n, s: S.st.totS - before.s, i: S.st.totI - before.i, sp: S.st.totSp - before.sp, hy: S.hy - before.hy };
}
