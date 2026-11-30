// DOM rendering. Each panel is rebuilt only when its "signature" (what is
// visible) changes; numbers and button states are updated in place every frame
// through bindings, so buttons never get replaced under the mouse.
import * as G from './game.js';
import {
  BUILD, PROJECTS, SITES, MUTATIONS, ACHIEVEMENTS, SEASONS, SEASON_LEN, BUFFS, EVENTS,
  MILESTONES, MILESTONE_FX, EARTH_LAND,
} from './data.js';

const fmt = G.fmt;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RES_NAME = { n: 'N', s: 'sugar', i: 'insight', sp: 'spores' };
const rate = x => (x >= 0 ? '+' : '') + fmt(x) + '/s';
const pctTxt = x => (x * 100).toFixed(0) + '%';

// ---------------------------------------------------------------- binding machinery
const P = {};
let BF = null;
const V = fn => { const i = BF.length; BF.push(['t', fn]); return `<span data-bi="${i}"></span>`; };
const EN = fn => { const i = BF.length; BF.push(['e', fn]); return ` data-bi="${i}"`; };
const BAR = (fn, cls = '') => { const i = BF.length; BF.push(['w', fn]); return `<div class="bar ${cls}"><i data-bi="${i}"></i></div>`; };
const CL = (fn, cls) => { const i = BF.length; BF.push(['c', fn, cls]); return ` data-bi="${i}"`; };

function panel(id, sig, html) {
  const el = document.getElementById(id);
  let p = P[id] || (P[id] = { sig: null, b: [] });
  if (p.sig !== sig) {
    BF = [];
    el.innerHTML = html();
    p.sig = sig;
    p.b = [...el.querySelectorAll('[data-bi]')].map(e => [e, BF[+e.dataset.bi]]);
    BF = null;
  }
  for (const [e, [k, fn, x]] of p.b) {
    const v = fn();
    if (k === 't') { const s = String(v); if (e.textContent !== s) e.textContent = s; }
    else if (k === 'e') { const d = !v; if (e.disabled !== d) e.disabled = d; }
    else if (k === 'w') { const s = Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%'; if (e.style.width !== s) e.style.width = s; }
    else if (k === 'c') e.classList.toggle(x, !!v);
  }
}
export function invalidate() { for (const k in P) P[k].sig = null; logSig = ''; }

// two-click confirmations
export const armed = { k: null, t: 0 };
export function arm(k) { if (armed.k === k && performance.now() - armed.t < 4000) { armed.k = null; return true; } armed.k = k; armed.t = performance.now(); return false; }
const isArmed = k => armed.k === k && performance.now() - armed.t < 4000;

const costStr = cost => Object.entries(cost).map(([k, v]) => `${fmt(v)} ${RES_NAME[k]}`).join(' · ');

// ---------------------------------------------------------------- header
function header() {
  const S = G.S, m = G.R.m;
  panel('season', `${m && m.forecast}`, () => `${V(() => SEASONS[G.S.season].name)} <span>${V(() => 'year ' + (G.S.st.years + 1) + ' · ' + G.fmtTime(SEASON_LEN - G.S.clock) + ' left')}</span>` +
    (m && m.forecast ? ` <span>${V(() => '· next: ' + SEASONS[(G.S.season + 1) % 4].name)}</span>` : ''));
  void S;
}

// ---------------------------------------------------------------- resources
function resources() {
  const S = G.S;
  const show = { s: S.trees > 0 || S.s > 0, i: S.b.relay > 0 || S.i > 0, sp: !!S.p.p_fruit, a: S.b.mush > 0 || S.attn > 1, t: !!S.p.p_global };
  const sig = Object.values(show).map(Number).join('');
  panel('res', sig, () => {
    const row = (k, cls, v, r, title = '') => `<span class="k ${cls}" title="${esc(title)}">${k}</span><span class="v">${V(v)}</span><span class="rt"${r ? CL(() => r() < -1e-9, 'neg') : ''}>${r ? V(() => rate(r())) : ''}</span>`;
    let h = '<h3>Resources</h3><div class="res">';
    h += row('Nutrients', '', () => fmt(G.S.n) + ' / ' + fmt(G.R.cap || 100), () => G.R.n || 0, 'Spent on growth. Storage is limited; sclerotia hold more.');
    h += row('Litter', '', () => fmt(G.S.litter) + ' / ' + fmt(G.R.lc || 0), () => G.R.regen || 0, 'Dead leaves and wood. Your tips digest it into nutrients. Regrows faster with more reach.');
    h += row('Hyphae', '', () => G.fmtLen(G.S.hy), () => G.R.up > 0 && G.S.n > 0 ? G.R.grow : 0, 'Total length of your threads. More hyphae = more reach = more litter, and more trees in reach.');
    if (show.s) h += row('Sugar', 'sugar', () => fmt(G.S.s), () => G.R.s || 0, 'Traded from trees for nutrients.');
    if (show.i) h += row('Insight', 'ins', () => fmt(G.S.i), () => G.R.i || 0, 'What the network has learned. Pays for projects.');
    if (show.sp) h += row('Spores', 'spore', () => fmt(G.S.sp), () => G.R.sp || 0, 'Released by fruiting bodies. Colonise new places with them.');
    if (show.a) h += `<span class="k">Attention</span><span class="v">${V(() => fmt(G.S.attn))}</span><span class="rt">${V(() => G.S.attn > 100 ? 'trampled ×' + (100 / G.S.attn).toFixed(2) : '')}</span><div class="full">${BAR(() => G.S.attn / 100, 'attn')}</div>`;
    if (show.t) h += `<span class="k spore">Territory</span><span class="v">${V(() => G.fmtArea(G.S.terr))}</span><span class="rt">${V(() => (G.S.terr / EARTH_LAND * 100).toFixed(2) + '%')}</span><div class="full">${BAR(() => G.S.terr / EARTH_LAND, 'terr')}</div>`;
    return h + '</div>';
  });
}

// ---------------------------------------------------------------- actions
function hintText(S) {
  if (S.b.tip === 0) return 'Click Digest to eat the leaf litter around you. When you have 8 N, grow a hyphal tip: it digests on its own.';
  if (S.hy < 4) return 'Tips eat litter faster than it regrows. Extend your hyphae to reach more litter.';
  if (!S.f.roots) return 'Rhizomorphs grow hyphae on their own. Keep spreading: something is down here with you.';
  if (S.trees === 0) return 'A tree root is in reach. Open the Forest tab to connect it.';
  return '';
}
function actions() {
  const S = G.S, hint = hintText(S);
  panel('actions', 'a' + hint, () => `<h3>Actions</h3><div class="acts">
    <button class="big" data-a="dig">Digest ${V(() => '+' + fmt(digGain()) + ' N')}</button>
    <button class="big" data-a="ext"${EN(() => G.S.n >= G.extendCost())}>Extend ${V(() => '+' + fmt(G.R.m ? G.R.m.extend : 1) + ' m · ' + fmt(G.extendCost()) + ' N')}</button>
    </div>${hint ? `<div class="hint">${esc(hint)}</div>` : ''}`);
}
function digGain() {
  const m = G.R.m; if (!m) return 1;
  const amt = Math.min(G.S.litter, m.click);
  let g = (amt > 0 ? amt : 0.1) * G.yieldPer(m);
  if (m.clickSec && G.R.n > 0) g += G.R.n * m.clickSec;
  return g;
}

// ---------------------------------------------------------------- structures
function builds() {
  const S = G.S, m = G.R.m || {};
  const vis = BUILD.filter(b => b.show(S));
  const autos = vis.map(b => (m.autos && m.autos[b.id] ? (S.auto[b.id] ? 'A' : 'a') : '-')).join('');
  const sig = vis.map(b => b.id).join(',') + '|' + autos + '|' + S.opt.buy;
  panel('builds', sig, () => {
    let h = `<h3>Growth <span class="r qty">${[1, 10, 100, 'max'].map(q => `<button data-a="qty" data-v="${q}"${CL(() => G.S.opt.buy === q, 'on')}>${q === 'max' ? 'Max' : '×' + q}</button>`).join('')}</span></h3>`;
    for (const b of vis) {
      const ms = MILESTONE_FX[b.id];
      h += `<div class="bld"><div class="nm">${esc(b.name)}<span class="c">${V(() => G.S.b[b.id])}</span></div>
        <div class="buy"><button data-a="buy" data-v="${b.id}"${EN(() => { const c = G.buyCount(b.id); return G.S[b.res] >= c.cost; })}>${V(() => { const c = G.buyCount(b.id); return (c.n > 1 ? '×' + c.n + ' ' : '') + fmt(c.cost) + ' ' + RES_NAME[b.res]; })}</button>
        ${m.autos && m.autos[b.id] ? `<label class="au" data-a="auto" data-v="${b.id}"><input type="checkbox" ${S.auto[b.id] ? 'checked' : ''} tabindex="-1"> auto</label>` : ''}</div>
        <div class="d">${esc(b.desc)}${ms ? ` <span class="ms">${V(() => { const n = MILESTONES.find(x => x > G.S.b[b.id]); return n ? `Next ×2 at ${n}.` : ''; })}</span>` : ''}</div></div>`;
    }
    return h;
  });
}

// ---------------------------------------------------------------- tabs
function tabList(S) {
  const t = [['proj', 'Projects']];
  if (S.f.roots) t.push(['forest', 'Forest']);
  if (S.p.p_fruit) t.push(['spread', 'Spread']);
  if (S.sites >= 1 || S.gen.runs > 0) t.push(['genome', 'Genome']);
  t.push(['stats', 'Stats'], ['opt', 'Options']);
  return t;
}
function tabs() {
  const S = G.S, list = tabList(S);
  if (!list.find(t => t[0] === S.opt.tab)) S.opt.tab = 'proj';
  panel('tabs', list.map(t => t[0]).join(','), () => list.map(([id, l]) =>
    `<button data-a="tab" data-v="${id}"${CL(() => G.S.opt.tab === id, 'on')}>${l}${id === 'proj' ? `<span class="n">${V(() => { const n = PROJECTS.filter(p => G.projVisible(p) && G.canPay(p.cost)).length; return n ? n : ''; })}</span>` : ''}</button>`).join(''));
  const T = { proj: tabProj, forest: tabForest, spread: tabSpread, genome: tabGenome, stats: tabStats, opt: tabOpt }[S.opt.tab];
  T(S);
}

function tabProj(S) {
  const vis = PROJECTS.filter(p => G.projVisible(p));
  const owned = PROJECTS.filter(p => S.p[p.id]);
  panel('tab', 'proj|' + vis.map(p => p.id).join(',') + '|' + owned.length, () => {
    let h = '<h3>Projects</h3>';
    if (!vis.length) h += '<p class="note">Nothing new to learn right now. Keep growing.</p>';
    for (const p of vis) {
      h += `<div class="pj"><div class="nm">${esc(p.name)}</div><div class="d">${esc(p.desc)}</div><div class="cs">${esc(costStr(p.cost))}</div>
        <button data-a="proj" data-v="${p.id}"${EN(() => G.canPay(p.cost))}>Learn</button></div>`;
    }
    if (owned.length) h += `<details class="owned"><summary>Learned (${owned.length})</summary>${owned.map(p => `<div><b>${esc(p.name)}</b>: ${esc(p.desc)}</div>`).join('')}</details>`;
    return h;
  });
}

function tabForest(S) {
  const m = G.R.m || {};
  panel('tab', 'forest|' + (m.autos && m.autos.tree ? (S.auto.tree ? 'A' : 'a') : '-'), () => `<h3>Forest</h3>
    <div class="kv">
      <span class="k">Connected trees</span><span class="v">${V(() => G.S.trees + ' / ' + G.treeReach(G.R.m))}</span>
      <span class="k">Trees in the forest</span><span class="v">${V(() => G.forestSize(G.R.m) + (G.S.dead ? ` (${G.S.dead} regrowing)` : ''))}</span>
    </div>
    <p class="note">You can reach one tree per 15 m of hyphae. Each tree drops leaves on you (more litter) and trades sugar for your nutrients.</p>
    <div class="row"><button data-a="tree"${EN(() => G.S.trees < G.treeReach(G.R.m) && G.S.n >= G.treeCost())}>${V(() => 'Connect a tree · ' + fmt(G.treeCost()) + ' N')}</button>
    ${m.autos && m.autos.tree ? `<label class="au" data-a="auto" data-v="tree"><input type="checkbox" ${S.auto.tree ? 'checked' : ''} tabindex="-1"> auto-connect</label>` : ''}</div>
    <div class="sec"><h3>Trade <span class="r">${V(() => 'take ' + pctTxt(G.S.take))}</span></h3>
      <input type="range" min="0" max="1" step="0.01" value="${S.take}" data-a="take">
      <div class="scale"><span>Gentle</span><span>${V(() => 'safe up to ' + pctTxt(G.healPoint(G.R.m)))}</span><span>Greedy</span></div>
      <div class="kv" style="margin-top:8px">
        <span class="k">Sugar from trees</span><span class="v">${V(() => rate(G.R.s || 0))}</span>
        <span class="k">Nutrients sent to trees</span><span class="v">${V(() => rate(-(G.R.treeN || 0)))}</span>
        <span class="k">Tree health</span><span class="v">${V(() => G.S.health.toFixed(0) + '% ' + (G.R.dh > 0.01 ? '▲' : G.R.dh < -0.01 ? '▼' : ''))}</span>
      </div>${BAR(() => G.S.health / 100, 'hp')}
      <p class="note">Take more and you get more sugar for fewer nutrients, but past the safe point the trees sicken. A tree at 0% health dies within 15 s and rots into a feast of litter, and new trees take 90 s to grow. If you run out of nutrients the trees starve too.</p>
    </div>`);
  const r = document.querySelector('#tab input[data-a=take]');
  if (r && document.activeElement !== r && Math.abs(+r.value - S.take) > 0.005) r.value = S.take;
}

function tabSpread(S) {
  const m = G.R.m || {};
  panel('tab', `spread|${S.sites}|${!!m.farSites}|${!!S.p.p_global}`, () => {
    let h = `<h3>Attention <span class="r">${V(() => fmt(G.S.attn))}</span></h3>${BAR(() => G.S.attn / 100, 'attn')}
      <p class="note">Fruiting bodies are visible. Attention rises with every mushroom and decays by 1% a second. Above 25, foragers come; above 40, scientists; above 70, fungicide. Above 100, people trample your caps and spore output falls.</p>`;
    h += `<div class="sec"><h3>Colonies <span class="r">each colony: all production ×1.3</span></h3>`;
    SITES.forEach((s, i) => {
      const done = i < S.sites, next = i === S.sites, locked = s.far && !m.farSites;
      if (i > S.sites + 2) return;
      h += `<div class="site ${done ? 'done' : ''}"><span class="nm">${esc(s.name)}<small>${esc(s.desc)}${s.attn ? ' Attention +' + s.attn * 100 + '%.' : ''}</small></span>`;
      if (done) h += '<span class="ok">✓</span>';
      else if (next && locked) h += '<span class="note">needs Updraft timing</span>';
      else if (next) h += `<button data-a="site"${EN(() => G.S.sp >= s.cost)}>${fmt(s.cost)} spores</button>`;
      else h += `<span class="note">${fmt(s.cost)} spores</span>`;
      h += '</div>';
    });
    h += '</div>';
    if (S.p.p_global) h += `<div class="sec"><h3>The planet</h3><div class="kv">
      <span class="k">Territory</span><span class="v">${V(() => G.fmtArea(G.S.terr))}</span>
      <span class="k">Share of Earth's land</span><span class="v">${V(() => (G.S.terr / EARTH_LAND * 100).toFixed(3) + '%')}</span>
      <span class="k">Spreading</span><span class="v">${V(() => '+' + G.fmtArea(G.R.terr || 0) + '/s')}</span>
      </div>${BAR(() => G.S.terr / EARTH_LAND, 'terr')}<p class="note">Spread speeds up with more spores per second (on a log scale) and with weather projects. Territory boosts all production.</p></div>`;
    return h;
  });
}

function tabGenome(S) {
  const sig = 'genome|' + MUTATIONS.map(u => S.gen.mut[u.id] | 0).join(',') + '|' + isArmed('spor') + '|' + S.sites;
  panel('tab', sig, () => {
    let h = `<h3>Genome</h3><div class="kv">
      <span class="k">Unspent genome</span><span class="v">${V(() => fmt(G.S.gen.g))}</span>
      <span class="k">Bonus from unspent genome</span><span class="v">${V(() => '×' + (1 + 0.02 * G.S.gen.g).toFixed(2))}</span>
      <span class="k">Lives lived</span><span class="v">${V(() => G.S.gen.runs + 1)}</span>
    </div>
    <div class="sec"><h3>Sporulate</h3>
      <p class="note">Release everything you are as spores and start again as a single cell. You keep your genome, mutations, achievements and settings; everything else resets. Each unspent genome gives +2% production; spend it on mutations instead if they help more.</p>
      ${S.sites < 1 ? '<p class="note">Colonise at least one site first.</p>' : `<div class="row"><button data-a="spor"${EN(() => G.S.sites >= 1)}>${isArmed('spor') ? 'Click again to confirm' : V(() => 'Sporulate for ' + fmt(G.genomeGain(G.R.m)) + ' genome')}</button></div>`}
    </div><div class="sec"><h3>Mutations</h3>`;
    for (const u of MUTATIONS) {
      const l = S.gen.mut[u.id] | 0, max = l >= u.max;
      h += `<div class="pj"><div class="nm">${esc(u.name)} <span class="cs">${l}/${u.max}</span></div><div class="d">${esc(u.desc)}</div><div class="cs">${max ? 'maxed' : u.cost(l) + ' genome'}</div>
        ${max ? '' : `<button data-a="mut" data-v="${u.id}"${EN(() => G.S.gen.g >= u.cost(l))}>Mutate</button>`}</div>`;
    }
    return h + '</div>';
  });
}

function tabStats(S) {
  const n = Object.keys(S.ach).length;
  panel('tab', 'stats|' + n, () => {
    const st = (k, f) => `<span class="k">${k}</span><span class="v">${V(f)}</span>`;
    let h = `<h3>Stats</h3><div class="kv">
      ${st('Time this life', () => G.fmtTime(G.S.st.time))}
      ${st('Years this life', () => G.S.st.years)}
      ${st('Nutrients digested', () => fmt(G.S.st.totN))}
      ${st('Sugar earned', () => fmt(G.S.st.totS))}
      ${st('Insight earned', () => fmt(G.S.st.totI))}
      ${st('Spores released', () => fmt(G.S.st.totSp))}
      ${st('Trees that died', () => G.S.st.treesDied)}
      ${st('Events', () => G.S.st.events)}
      ${st('Clicks (all lives)', () => G.S.st.clicks)}
      ${st('Production multiplier', () => '×' + fmt(G.R.m ? G.R.m.G : 1))}
    </div><div class="sec"><h3>Achievements <span class="r">${n} / ${ACHIEVEMENTS.length} · +${n}% production</span></h3><div class="ach">`;
    for (const a of ACHIEVEMENTS) h += `<div class="${S.ach[a.id] ? 'got' : ''}" title="${esc(a.desc)}"><b>${esc(S.ach[a.id] ? a.name : '???')}</b>${esc(a.desc)}</div>`;
    return h + '</div></div>';
  });
}

let exportText = '';
export function setExport(t) { exportText = t; }
function tabOpt(S) {
  panel('tab', `opt|${document.documentElement.dataset.theme || ''}|${S.opt.title}|${isArmed('reset')}|${exportText.length}`, () => `<h3>Options</h3>
    <div class="sec"><div class="row">Theme:
      <button data-a="theme" data-v="loam" class="${document.documentElement.dataset.theme !== 'office' ? 'on' : ''}">Loam (dark)</button>
      <button data-a="theme" data-v="office" class="${document.documentElement.dataset.theme === 'office' ? 'on' : ''}">Office (light)</button></div>
      <p class="note">Office is a plain light look that blends in with work tools.</p>
      <label class="row" data-a="title"><input type="checkbox" ${S.opt.title ? 'checked' : ''} tabindex="-1"> Always disguise the browser tab as a spreadsheet</label>
      <p class="note">Boss key: press <kbd>Esc</kbd> or <kbd>\`</kbd> (or the Hide button) to cover the game with a budget spreadsheet. Press it again to come back. The game keeps growing underneath.</p>
    </div>
    <div class="sec"><h3>Save</h3>
      <p class="note">The game saves itself every 10 seconds in this browser. To carry it between computers, export it here and import it on the other one.</p>
      <div class="row"><button data-a="save">Save now</button><button data-a="export">Export save</button><button data-a="import">Import save</button></div>
      <textarea id="saveText" placeholder="Paste a save code here and press Import" spellcheck="false">${esc(exportText)}</textarea>
      <p class="note">While the tab is closed you keep growing at ${V(() => (G.R.m && G.R.m.offline >= 1 ? '100% speed for up to 24 h' : '50% speed for up to 8 h'))}.</p>
    </div>
    <div class="sec"><h3>Danger</h3><button data-a="reset" class="danger">${isArmed('reset') ? 'Click again: this deletes EVERYTHING' : 'Wipe save and start over'}</button></div>`);
}

// ---------------------------------------------------------------- middle column
function eventCard() {
  const S = G.S, e = S.ev && EVENTS.find(x => x.id === S.ev.id);
  panel('event', e ? 'ev|' + e.id : '', () => e ? `<div class="ev"><h4>${esc(e.title)}</h4><p>${esc(e.text)}</p>
    <div class="ch">${e.choices.map((c, i) => `<button data-a="ev" data-v="${i}">${esc(c.l)}</button>`).join('')}</div>
    <div class="t">${V(() => G.S.ev ? `If you do nothing, "${e.choices[e.def].l}" in ${Math.ceil(G.S.ev.t)} s.` : '')}</div></div>` : '');
}
function buffs() {
  const S = G.S;
  panel('buffs', S.buffs.map(b => b.id).join(','), () => S.buffs.map(b => {
    const d = BUFFS[b.id];
    return `<span class="chip ${d.good ? 'good' : 'bad'}">${esc(d.name)} ${V(() => { const x = G.S.buffs.find(y => y.id === b.id); return x ? (x.d > 0 ? 'in ' + Math.ceil(x.d) + 's' : Math.ceil(x.t) + 's') : ''; })}</span>`;
  }).join(''));
}
let logSig = '';
function logPanel() {
  const S = G.S, first = S.log[0];
  const sig = S.log.length + '|' + (first ? first.t + first.text : '');
  if (sig === logSig) return;
  logSig = sig;
  const el = document.getElementById('log');
  el.innerHTML = '<h3>Log</h3>' + S.log.map(l => `<p class="l-${esc(l.cls)}"><span class="tm">${esc(G.fmtTime(l.t))}</span>${esc(l.text)}</p>`).join('');
}

export function render() {
  header(); resources(); actions(); builds(); tabs(); eventCard(); buffs(); logPanel();
}

// ---------------------------------------------------------------- modal
export function modal(html) {
  const m = document.getElementById('modal');
  if (!html) { m.hidden = true; m.innerHTML = ''; return; }
  m.innerHTML = `<div class="box">${html}<div class="row" style="margin-top:12px;justify-content:flex-end"><button data-a="closeModal">OK</button></div></div>`;
  m.hidden = false;
}

export function pop(x, y, text) {
  const s = document.createElement('span');
  s.className = 'pop'; s.textContent = text;
  s.style.left = x + 'px'; s.style.top = y + 'px';
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 900);
}
