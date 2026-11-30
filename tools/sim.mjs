// Plays a run with a simple sensible policy and prints when each milestone is reached.
// node tools/sim.mjs [hours=8] [clickMinutes=15] [seed=1] [mutationsJSON]
import * as G from '../js/game.js';
import { BUILD, PROJECTS, SITES } from '../js/data.js';

const hours = +(process.argv[2] || 8), clickMin = +(process.argv[3] || 15);
let seed = +(process.argv[4] || 1);
G.GH.rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
G.setState(G.fresh());
if (process.argv[5]) { G.S.gen.mut = JSON.parse(process.argv[5]); G.setState(G.fresh({ gen: G.S.gen, ach: {}, opt: G.S.opt, st: G.S.st, auto: {} })); }
let S = G.S;
const marks = [];
const mark = (k, cond) => { if (!marks.find(x => x.k === k) && cond) marks.push({ k, t: S.st.time }); };

function policy() {
  const m = G.mods();
  for (const k of Object.keys(m.autos)) S.auto[k] = true;
  S.take = Math.max(0.3, G.healPoint(m) - 0.03);
  if (S.health < 40) S.take = 0.2;
  // projects
  for (const p of PROJECTS) if (G.projVisible(p) && G.canPay(p.cost)) G.act('proj', p.id);
  // sites
  G.act('site');
  // spore towers
  while (BUILD[7].show(S) && S.sp >= G.buildCost('cap') && (S.sites >= SITES.length || G.buildCost('cap') < 0.2 * (SITES[S.sites]?.cost || 1e99))) G.act('buy', 'cap');
  // nutrients: cheapest of tip/gland/cord; sclerotium when the cheapest thing costs more than 80% of the cap
  for (let j = 0; j < 50; j++) {
    const opts = ['tip', 'gland', 'cord'].filter(id => BUILD.find(b => b.id === id).show(S)).map(id => ({ id, c: G.buildCost(id) * (id === 'cord' ? 1.3 : 1) }));
    const tc = S.trees < G.treeReach(m) ? G.treeCost() : 1e99;
    opts.push({ id: 'tree', c: tc * 0.8 });
    opts.sort((a, b) => a.c - b.c);
    const cap = G.nCap(m);
    const best = opts[0];
    if (BUILD[3].show(S) && (best.c > 0.7 * cap) && S.n >= G.buildCost('scl')) { G.act('buy', 'scl'); continue; }
    if (best.id === 'tree') { if (S.n >= G.treeCost()) { G.act('tree'); continue; } break; }
    if (S.n >= G.buildCost(best.id)) { G.act('buy', best.id); continue; }
    break;
  }
  if (S.litter < 5 && S.n >= G.extendCost() && S.b.cord < 3) G.act('ext');
  // sugar: keep some for visible sugar projects
  const needS = Math.max(0, ...PROJECTS.filter(p => G.projVisible(p) && p.cost.s).map(p => p.cost.s));
  for (let j = 0; j < 50; j++) {
    const opts = ['relay', 'mantle', 'mush'].filter(id => BUILD.find(b => b.id === id).show(S)).map(id => ({ id, c: G.buildCost(id) * (id === 'mush' ? 0.5 : 1) }));
    if (!opts.length) break;
    opts.sort((a, b) => a.c - b.c);
    const c = G.buildCost(opts[0].id);
    if (S.s - c >= needS * 0.5) G.act('buy', opts[0].id); else break;
  }
  if (S.attn > 85 && S.b.mush > 0) { /* a real player might stop fruiting; bot keeps going */ }
}

const step = 0.25, end = hours * 3600;
let clickAcc = 0, lastReport = 0;
while (S.st.time < end) {
  G.tick(step);
  S = G.S;
  if (S.st.time < clickMin * 60) { clickAcc += step * 3; while (clickAcc >= 1) { clickAcc--; G.act('dig'); } }
  if (Math.floor(S.st.time) !== Math.floor(S.st.time - step)) policy();
  mark('hy 30 (roots)', S.f.roots); mark('tree 1', S.trees >= 1); mark('relay 1', S.b.relay >= 1);
  mark('trees 10', S.trees >= 10); mark('fruit', S.p.p_fruit); mark('mush 1', S.b.mush >= 1);
  for (let i = 1; i <= SITES.length; i++) mark('site ' + i + ' ' + SITES[i - 1].id, S.sites >= i);
  mark('global', S.p.p_global); mark('terr 10%', S.terr >= 0.1 * 1.49e8); mark('terr 50%', S.terr >= 0.5 * 1.49e8);
  mark('terr 99%', S.terr >= 0.99 * 1.49e8); mark('quorum', S.p.p_quorum); mark('drift', S.won);
  if (S.won) break;
  if (S.st.time - lastReport >= 1800) {
    lastReport = S.st.time;
    const m = G.mods();
    console.log(`[${G.fmtTime(S.st.time)}] N ${G.fmt(S.n)}/${G.fmt(G.nCap(m))} hy ${G.fmtLen(S.hy)} tips ${S.b.tip} gl ${S.b.gland} cord ${S.b.cord} scl ${S.b.scl} trees ${S.trees}/${G.treeReach(m)} hp ${S.health.toFixed(0)} S ${G.fmt(S.s)} (${G.fmt(G.R.s)}/s) I ${G.fmt(S.i)} (${G.fmt(G.R.i)}/s) relay ${S.b.relay} mantle ${S.b.mantle} mush ${S.b.mush} sp ${G.fmt(S.sp)} (${G.fmt(G.R.sp)}/s) attn ${S.attn.toFixed(0)} sites ${S.sites} terr ${G.fmt(S.terr)} G x${G.fmt(m.G)} genome ${G.genomeGain(m)}`);
  }
}
for (const x of marks) console.log(G.fmtTime(x.t).padStart(9), x.k);
const m = G.mods();
console.log('end', G.fmtTime(S.st.time), 'genome on sporulation:', G.genomeGain(m), 'projects:', Object.keys(S.p).length, '/', PROJECTS.length, 'ach', Object.keys(S.ach).length, 'events', S.st.events, 'trees died', S.st.treesDied);
const notYet = PROJECTS.filter(p => !S.p[p.id]).map(p => p.id + (p.req(S) ? '(visible)' : ''));
console.log('not bought:', notYet.join(' '));
