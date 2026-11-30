// All game content: seasons, structures, projects, sites, mutations, events,
// achievements and story lines. Effects mutate the modifier object `m`
// built in game.js (see baseMods()).

export const SEASON_LEN = 60; // seconds per season, 4 per year
export const SEASONS = [
  { id: 'spring', name: 'Spring', grow: 1.25, digest: 1.1, litter: 1, sugar: 1.1, insight: 1, spore: 1 },
  { id: 'summer', name: 'Summer', grow: 1, digest: 1, litter: 0.8, sugar: 1.6, insight: 1, spore: 1.2 },
  { id: 'autumn', name: 'Autumn', grow: 1, digest: 1.1, litter: 3, sugar: 0.8, insight: 1, spore: 2 },
  { id: 'winter', name: 'Winter', grow: 0.4, digest: 0.5, litter: 0.3, sugar: 0.25, insight: 1.6, spore: 0.3 },
];

export const EARTH_LAND = 1.49e8; // km²

// ---------------------------------------------------------------- structures
// res: which resource pays. show(S): when the row appears.
export const BUILD = [
  { id: 'tip', name: 'Hyphal tip', res: 'n', base: 8, g: 1.12,
    desc: 'A growing thread end. Digests 0.25 litter/s.',
    show: () => true },
  { id: 'gland', name: 'Enzyme gland', res: 'n', base: 40, g: 1.15,
    desc: 'Better enzymes: more nutrients from every unit of litter.',
    show: S => S.b.tip >= 3 || S.b.gland > 0 },
  { id: 'cord', name: 'Rhizomorph', res: 'n', base: 30, g: 1.13,
    desc: 'A root-like cord. Grows 0.15 m of hyphae/s, costs 0.1 N/s upkeep.',
    show: S => S.hy >= 4 || S.b.cord > 0 },
  { id: 'scl', name: 'Sclerotium', res: 'n', base: 60, g: 1.15,
    desc: 'A hard knot of stored food. +150 storage, then ×1.15 storage.',
    show: S => S.f.capHit || S.b.scl > 0 },
  { id: 'relay', name: 'Signal relay', res: 's', base: 25, g: 1.18,
    desc: 'Listens to the chemical chatter between roots. Produces insight.',
    show: S => S.trees > 0 || S.b.relay > 0 },
  { id: 'mantle', name: 'Mycorrhizal mantle', res: 's', base: 60, g: 1.22,
    desc: 'Sheathes root tips: +10% sugar per tree, trees heal faster.',
    show: S => S.trees >= 3 || S.b.mantle > 0 },
  { id: 'mush', name: 'Fruiting body', res: 's', base: 150, g: 1.14,
    desc: 'A mushroom. Releases spores. Humans notice mushrooms.',
    show: S => S.p.p_fruit },
  { id: 'cap', name: 'Spore tower', res: 'sp', base: 5e5, g: 1.35,
    desc: 'A towering bracket fungus. ×1.25 spore output (compounding).',
    show: S => S.p.p_tower },
];

// every structure doubles its own output at these counts
export const MILESTONES = [25, 50, 100, 150, 200, 300, 400, 500, 750, 1000];
export const milestoneCount = n => MILESTONES.filter(x => n >= x).length;
// what a structure's milestone doubles (key on the modifier object)
export const MILESTONE_FX = { tip: 'digest', gland: 'yield', cord: 'cordSpd', mush: 'spores' };

// ---------------------------------------------------------------- projects
// cost keys: n nutrients, s sugar, i insight, sp spores
// req(S): when it shows up. fx(m): its permanent effect.
// p1: true marks phase-1 projects (kept by the Ancestral memory mutation)
const P = (id, name, desc, cost, req, fx, extra = {}) => ({ id, name, desc, cost, req, fx, ...extra });

export const PROJECTS = [
  // ---- phase 1: the soil
  P('p_chitin', 'Chitin walls', 'Tougher tips push deeper. Tips digest ×1.5.', { n: 60 },
    S => S.b.tip >= 4, m => { m.digest *= 1.5; }, { p1: true }),
  P('p_fusion', 'Anastomosis', 'Your threads fuse into one network. Digest click ×3, Extend gives ×2 hyphae.', { n: 100 },
    S => S.hy >= 8, m => { m.click *= 3; m.extend *= 2; }, { p1: true }),
  P('p_cellulase', 'Cellulase', 'Cellulose falls apart. Each gland gives +25% instead of +15%.', { n: 150 },
    S => S.b.gland >= 2, m => { m.glandY = 0.25; }, { p1: true }),
  P('p_cordins', 'Cord insulation', 'Melanised rind. Rhizomorphs grow ×1.5 faster for half the upkeep.', { n: 350 },
    S => S.b.cord >= 5, m => { m.cordSpd *= 1.5; m.cordUp *= 0.5; }, { p1: true }),
  P('p_lignin', 'Lignin peroxidase', 'You can eat wood now. Litter storage ×2, litter regrowth ×1.25.', { n: 400 },
    S => S.hy >= 15, m => { m.litterCap *= 2; m.litterRegen *= 1.25; }, { p1: true }),
  P('p_moist', 'Moisture sensing', 'You learn to wait out the frost. Winter penalties halved.', { n: 500 },
    S => S.f.seenWinter, m => { m.winterPen *= 0.5; }, { p1: true }),
  P('p_leafmem', 'Leaf-fall memory', 'Autumn is a feast. Autumn litter ×1.5 more.', { n: 600 },
    S => S.f.seenAutumn, m => { m.autumn *= 1.5; }, { p1: true }),
  P('p_pulse', 'Hyphal pulse', 'Each Digest click also gives 3 seconds of nutrient income.', { n: 700 },
    S => S.st.clicks >= 80, m => { m.clickSec += 3; }, { p1: true }),
  P('p_glycogen', 'Glycogen granules', 'Dense storage. Nutrient storage ×2.', { n: 800 },
    S => S.b.scl >= 3, m => { m.cap *= 2; }, { p1: true }),
  P('p_apical', 'Apical branching', 'Every tip splits again. Tips digest ×2.', { n: 1500 },
    S => S.b.tip >= 15, m => { m.digest *= 2; }, { p1: true }),
  P('p_humus', 'Humus chemistry', 'Even the dark crumbs feed you. Nutrients per litter ×1.5.', { n: 4000 },
    S => S.hy >= 60, m => { m.yield *= 1.5; }, { p1: true }),

  // ---- phase 2: the wood wide web
  P('p_handshake', 'Root handshake', 'Trees learn to trust you. Tree health recovers ×2 faster.', { i: 5 },
    S => S.b.relay > 0, m => { m.heal *= 2; }),
  P('p_phosph', 'Phosphate hoarding', 'Trees pay more for less. Nutrients sent to trees ×0.7.', { i: 10 },
    S => S.b.relay > 0, m => { m.treeN *= 0.7; }),
  P('p_taste', 'Sugar tasting', 'You learn which roots are sweetest. Sugar ×1.5.', { i: 15, s: 50 },
    S => S.b.relay > 0, m => { m.sugar *= 1.5; }),
  P('p_auto1', 'Budding', 'Tips and glands bud on their own. Unlocks auto-grow for them.', { i: 25 },
    S => S.b.relay >= 2, m => { m.autos.tip = m.autos.gland = true; }),
  P('p_vocab', 'Chemical vocabulary', 'Jasmonate, salicylate, ethylene... Relays ×2.', { i: 30 },
    S => S.b.relay >= 3, m => { m.relay *= 2; }),
  P('p_reach', 'Deep foraging', 'Threads go down as well as out. Reach ×1.5.', { i: 50, n: 2000 },
    S => S.i >= 20 || S.st.totI >= 40, m => { m.reach *= 1.5; }),
  P('p_warn', 'Warning chemistry', 'Pass alarms between trees. Pest events cost nothing, trees heal ×1.25.', { i: 60 },
    S => S.st.events >= 1 || S.st.totI >= 60, m => { m.aphidFree = true; m.heal *= 1.25; }),
  P('p_leaves', 'Leaf tithe', 'Connected trees drop their leaves on you. Leaf litter from trees ×3.', { i: 70 },
    S => S.trees >= 5, m => { m.leaf *= 3; }),
  P('p_auto2', 'Cord reflex', 'Unlocks auto-grow for rhizomorphs and sclerotia.', { i: 80 },
    S => S.p.p_auto1, m => { m.autos.cord = m.autos.scl = true; }),
  P('p_mother', 'Mother trees', 'Hub trees feed the young. +12 trees in the forest, sugar ×1.3.', { i: 90, s: 300 },
    S => S.trees >= 8, m => { m.forest += 12; m.sugar *= 1.3; }),
  P('p_memory', 'Seasonal memory', 'Winter is for thinking. Winter insight ×2; shows the next season.', { i: 120 },
    S => S.st.years >= 1, m => { m.winterInsight *= 2; m.forecast = true; }),
  P('p_auto3', 'Root diplomacy', 'Unlocks auto-connect for trees and auto-grow for relays and mantles.', { i: 150 },
    S => S.p.p_auto2, m => { m.autos.tree = m.autos.relay = m.autos.mantle = true; }),
  P('p_deepcord', 'Deep cords', 'Cords tunnel under roads. Rhizomorphs ×3 faster.', { i: 180, n: 2e4 },
    S => S.b.cord >= 20, m => { m.cordSpd *= 3; }),
  P('p_allelo', 'Allelopathy', 'Poison the competition. You always beat rival fungi.', { i: 200, s: 500 },
    S => S.f.rival, m => { m.rivalWin = true; }),
  P('p_fruit', 'Fruiting', 'Push something up into the air. Unlocks fruiting bodies and spores.', { i: 600, s: 3000 },
    S => S.trees >= 10 || S.st.totI >= 200, m => { }),
  P('p_dream', 'Network dreaming', 'The whole forest thinks with you. Insight ×2.', { i: 1500 },
    S => S.p.p_fruit, m => { m.insight *= 2; }),
  P('p_sweet', 'Sugar tap', 'Phloem plumbing. Sugar ×2.', { i: 2500, s: 1e4 },
    S => S.p.p_fruit, m => { m.sugar *= 2; }),

  // ---- phase 3: the surface
  P('p_gills', 'Gill lamellae', 'Folded gills: far more surface. Spores ×2.', { i: 1000, sp: 60 },
    S => S.b.mush >= 1, m => { m.spores *= 2; }),
  P('p_camo', 'Drab caps', 'Brown and boring. Attention ×0.6.', { i: 2000, sp: 300 },
    S => S.attn >= 10, m => { m.attn *= 0.6; }),
  P('p_auto4', 'Fruiting cycle', 'Unlocks auto-grow for fruiting bodies.', { i: 4000, sp: 1500 },
    S => S.b.mush >= 5, m => { m.autos.mush = true; }),
  P('p_wind', 'Updraft timing', 'Release on rising air. Unlocks distant sites (Old-growth onwards).', { i: 5000, sp: 2000 },
    S => S.sites >= 2, m => { m.farSites = true; }),
  P('p_decoy', 'Bitter decoys', 'Foragers take the inedible ones. Forager events cost nothing.', { i: 8000, sp: 5000 },
    S => S.f.forager, m => { m.decoy = true; }),
  P('p_insect', 'Insect couriers', 'Flies carry you further. Spores ×2.', { i: 1.5e4, sp: 2e4 },
    S => S.sites >= 3, m => { m.spores *= 2; }),
  P('p_study', 'Be studied', 'Let the mycologists look. Their visits give ×3 insight.', { i: 2e4 },
    S => S.f.mycologist, m => { m.study *= 3; }),
  P('p_glow', 'Foxfire', 'Glow faintly at night. Insight × (1 + attention/50).', { i: 5e4, sp: 1e5 },
    S => S.sites >= 4, m => { m.glow = true; }),
  P('p_sweet2', 'Sap mining', 'Sugar ×3.', { i: 8e4, s: 5e5 },
    S => S.sites >= 4, m => { m.sugar *= 3; }),
  P('p_tower', 'Bracket towers', 'Unlocks spore towers.', { i: 1.5e5, sp: 1e6, n: 1e8 },
    S => S.sites >= 5, m => { }),
  P('p_hive', 'Hive protocol', 'You run on many forests at once. Insight ×3.', { i: 3e5, s: 2e6, n: 1e9 },
    S => S.sites >= 5, m => { m.insight *= 3; }),
  P('p_shade', 'Shade dwelling', 'Fruit under logs and leaves. Attention ×0.5.', { i: 6e5, sp: 5e6 },
    S => S.sites >= 6, m => { m.attn *= 0.5; }),
  P('p_global', 'Global dispersal', 'Ride the weather around the world. Begins the spread across the planet.', { i: 5e6, sp: 2e9, n: 1e10 },
    S => S.sites >= 8, m => { }),

  // ---- phase 4: the planet
  P('p_jet', 'Jet stream', 'Spores at 10 km altitude. Spread ×2.', { i: 1e7, sp: 5e9 },
    S => S.p.p_global, m => { m.spread *= 2; }),
  P('p_raft', 'Rafting', 'Floating logs cross oceans. Spread ×1.5.', { i: 3e7, sp: 3e10 },
    S => S.terr >= 1e6, m => { m.spread *= 1.5; }),
  P('p_crops', 'Crop symbiosis', 'Farmers find their yields go up. Attention ×0.5.', { i: 5e7, s: 1e10 },
    S => S.terr >= 5e6, m => { m.attn *= 0.5; }),
  P('p_urban', 'Concrete cracks', 'Every pavement seam is soil enough. Spread ×2.', { i: 2e8, sp: 3e11, n: 1e12 },
    S => S.terr >= 2e7, m => { m.spread *= 2; }),
  P('p_quorum', 'Planetary quorum', 'Every thread on Earth agrees. Insight ×10.', { i: 2e9 },
    S => S.terr >= 0.99 * EARTH_LAND, m => { m.insight *= 10; }),
  P('p_drift', 'The long drift', 'Lift the last spores past the sky.', { i: 5e10, sp: 1e14, n: 1e12 },
    S => S.p.p_quorum, m => { }, { final: true }),
];

// ---------------------------------------------------------------- sites
// bought in order with spores; each colony also multiplies everything by 1.3
export const SITES = [
  { id: 'copse', name: 'Neighbouring copse', cost: 100, area: 2, desc: '+16 trees in reach.', fx: m => { m.forest += 16; } },
  { id: 'meadow', name: 'Meadow', cost: 600, area: 5, desc: 'Grass thatch: litter regrowth ×1.5.', fx: m => { m.litterRegen *= 1.5; } },
  { id: 'river', name: 'Riverbank', cost: 4000, area: 10, desc: 'Wet soil: tips digest ×2.', fx: m => { m.digest *= 2; } },
  { id: 'oldgrowth', name: 'Old-growth forest', cost: 3e4, area: 50, far: true, desc: '+40 trees, sugar ×1.5.', fx: m => { m.forest += 40; m.sugar *= 1.5; } },
  { id: 'farm', name: 'Farmland', cost: 2e5, area: 200, far: true, attn: 0.5, desc: 'Rich soil: nutrients ×2. Farmers watch.', fx: m => { m.yield *= 2; } },
  { id: 'park', name: 'City park', cost: 4e6, area: 20, far: true, attn: 1, desc: 'Insight ×2. Lots of people.', fx: m => { m.insight *= 2; } },
  { id: 'bog', name: 'Peat bog', cost: 3e7, area: 500, far: true, desc: 'Nutrient storage ×5, litter ×2.', fx: m => { m.cap *= 5; m.litterRegen *= 2; } },
  { id: 'taiga', name: 'Taiga', cost: 3e8, area: 5000, far: true, desc: '+200 trees.', fx: m => { m.forest += 200; } },
  { id: 'jungle', name: 'Rainforest', cost: 3e9, area: 2e4, far: true, desc: 'Everything ×2.', fx: m => { m.G *= 2; } },
];

// ---------------------------------------------------------------- mutations (prestige)
export const MUTATIONS = [
  { id: 'vigor', name: 'Vigour', max: 25, cost: l => Math.ceil(3 * 1.4 ** l), desc: 'All production ×1.25 per level.', fx: (m, l) => { m.G *= 1.25 ** l; } },
  { id: 'wall', name: 'Thick spore wall', max: 1, cost: () => 2, desc: 'Start each run with 100 N, 20 m of hyphae, 8 tips and 2 glands.', fx: () => { } },
  { id: 'click', name: 'Twitch', max: 5, cost: l => 2 + l * 2, desc: 'Each Digest click gives +5 s of nutrient income per level.', fx: (m, l) => { m.clickSec += 5 * l; } },
  { id: 'reach', name: 'Dense mycelium', max: 5, cost: l => 3 + 2 * l, desc: 'Reach ×1.5 per level.', fx: (m, l) => { m.reach *= 1.5 ** l; } },
  { id: 'memory', name: 'Ancestral memory', max: 1, cost: () => 5, desc: 'Start each run with every soil project already known.', fx: () => { } },
  { id: 'diplo', name: 'Root diplomacy', max: 5, cost: l => 3 + 3 * l, desc: 'Sugar ×1.25 and tree healing ×1.5 per level.', fx: (m, l) => { m.sugar *= 1.25 ** l; m.heal *= 1.5 ** l; } },
  { id: 'season', name: 'Seasonal mastery', max: 2, cost: l => 4 + 4 * l, desc: 'Winter penalties halved per level.', fx: (m, l) => { m.winterPen *= 0.5 ** l; } },
  { id: 'sleep', name: 'Deep dormancy', max: 1, cost: () => 4, desc: 'Offline growth runs at 100% (not 50%) for up to 24 h (not 8 h).', fx: m => { m.offline = 1; } },
  { id: 'auto', name: 'Instinct', max: 1, cost: () => 8, desc: 'All automation is unlocked from the start of a run.', fx: m => { for (const k of ['tip', 'gland', 'cord', 'scl', 'tree', 'relay', 'mantle', 'mush']) m.autos[k] = true; } },
  { id: 'mind', name: 'Old mind', max: 10, cost: l => 3 + 3 * l, desc: 'Insight ×1.5 per level.', fx: (m, l) => { m.insight *= 1.5 ** l; } },
  { id: 'gills', name: 'Deep gills', max: 10, cost: l => 3 + 3 * l, desc: 'Spores ×1.5 per level.', fx: (m, l) => { m.spores *= 1.5 ** l; } },
  { id: 'quiet', name: 'Quiet caps', max: 5, cost: l => 3 + 2 * l, desc: 'Attention ×0.8 per level.', fx: (m, l) => { m.attn *= 0.8 ** l; } },
  { id: 'recomb', name: 'Recombination', max: 5, cost: l => 6 + 6 * l, desc: 'Genome from sporulating ×1.25 per level.', fx: (m, l) => { m.genomeGain *= 1.25 ** l; } },
];

// ---------------------------------------------------------------- timed buffs
export const BUFFS = {
  dormant: { name: 'Dormant', good: false, fx: m => { m.digest *= 0.05; m.cordSpd *= 0; } },
  rebound: { name: 'Rebound growth', good: true, fx: m => { m.digest *= 2; m.cordSpd *= 2; } },
  drought: { name: 'Drought', good: false, fx: m => { m.litterRegen *= 0.3; } },
  aphids: { name: 'Aphids', good: false, fx: m => { m.sugar *= 0.5; } },
  spray: { name: 'Fungicide', good: false, fx: m => { m.spores *= 0.3; m.digest *= 0.6; } },
  hidden: { name: 'Hiding', good: true, fx: m => { m.spores *= 0.5; m.attn *= 0; } },
  bloom: { name: 'Spore bloom', good: true, fx: m => { m.spores *= 3; } },
  feast: { name: 'Feast', good: true, fx: m => { m.yield *= 2; } },
  rival: { name: 'Rival fungus', good: false, fx: m => { m.reach *= 0.7; } },
  rain: { name: 'Warm rain', good: true, fx: m => { m.digest *= 1.5; m.cordSpd *= 1.5; } },
};

// ---------------------------------------------------------------- events
// Each event: when(S,m) gating, weight, text, choices (fn returns the log line).
// After EVENT_WAIT seconds unanswered the `def` choice is taken, so idling is safe.
export const EVENT_WAIT = 60;
export const EVENTS = [
  { id: 'storm', title: 'A storm in the canopy', w: 3,
    when: S => S.hy >= 10,
    text: 'Wind brought down a whole bough. It lies across your territory.',
    choices: [
      { l: 'Digest it', fn: (S, G) => { S.litter += 300 + S.hy * 4; return 'You sink into the wood. Litter floods in.'; } },
      { l: 'Let it rot slowly', fn: (S, G) => { G.buff('feast', 90); return 'You let the beetles do the first work. A long feast begins.'; } },
    ], def: 0 },
  { id: 'drought', title: 'Dry spell', w: 2,
    when: S => S.hy >= 15 && S.season === 1,
    text: 'The soil is cracking. Litter will barely regrow.',
    choices: [
      { l: 'Dig deep (costs 25% N)', fn: (S, G) => { S.n *= 0.75; return 'You find a seam of damp clay.'; } },
      { l: 'Endure it', fn: (S, G) => { G.buff('drought', 90); return 'You shrink back and wait for rain.'; } },
      { l: 'Go dormant', fn: (S, G) => { G.buff('dormant', 30); G.buff('rebound', 90, 30); return 'You sleep. When rain comes you will surge.'; } },
    ], def: 1 },
  { id: 'boar', title: 'Wild boar', w: 2,
    when: S => S.hy >= 20,
    text: 'A boar is rooting for truffles and tearing up your threads.',
    choices: [
      { l: 'Lose 15% of your hyphae', fn: (S, G) => { S.hy *= 0.85; return 'Torn threads. You will regrow.'; } },
      { l: 'Taste bitter (costs 30% N)', fn: (S, G) => { S.n *= 0.7; return 'The boar spits and wanders off.'; } },
    ], def: 0 },
  { id: 'rain', title: 'Warm rain', w: 2,
    when: S => S.hy >= 5 && S.season !== 3,
    text: 'Soft, warm rain. Everything wants to grow.',
    choices: [{ l: 'Grow', fn: (S, G) => { G.buff('rain', 60); return 'Your tips race through the wet soil.'; } }], def: 0 },
  { id: 'rival', title: 'Rival fungus', w: 3,
    when: S => S.trees >= 3,
    text: 'A honey fungus is creeping in from the east, killing roots as it goes.',
    choices: [
      { l: 'Fight (costs 30% N)', fn: (S, G, m) => {
        S.n *= 0.7; S.f.rival = true;
        if (m.rivalWin || G.rand() < 0.6) { S.hy *= 1.15; return 'You smother it. Its territory is yours: hyphae +15%.'; }
        G.buff('rival', 120); return 'It holds the line. Your reach shrinks for a while.'; } },
      { l: 'Fuse with it', fn: (S, G) => { S.f.rival = true; S.hy *= 0.9; const g = 10 + (G.rate.i || 0) * 90; S.i += g; return `You exchange nuclei. You lose ground, but learn: +${G.fmt(g)} insight.`; } },
      { l: 'Retreat', fn: (S, G) => { S.f.rival = true; G.buff('rival', 120); return 'You pull back. Your reach shrinks for a while.'; } },
    ], def: 2 },
  { id: 'aphid', title: 'Aphids', w: 2,
    when: S => S.trees >= 5,
    text: 'Aphids are sucking the sap from your trees.',
    choices: [
      { l: 'Warn the trees (costs 20% insight)', fn: (S, G, m) => { if (!m.aphidFree) S.i *= 0.8; return 'The trees taste bitter. The aphids leave.'; } },
      { l: 'Ignore them', fn: (S, G, m) => { if (m.aphidFree) return 'Warning chemistry handles it. The aphids leave.'; G.buff('aphids', 120); S.health = Math.max(0, S.health - 25); return 'The trees weaken. Sugar halves for a while.'; } },
    ], def: 1 },
  { id: 'fire', title: 'Ground fire', w: 1,
    when: S => S.trees >= 15,
    text: 'A dry-lightning fire is creeping through the leaf litter.',
    choices: [
      { l: 'Retreat deep', fn: (S, G) => { S.litter *= 0.2; return 'The litter burns. You are safe below.'; } },
      { l: 'Fruit in the ashes', fn: (S, G) => { S.litter *= 0.2; S.health = Math.max(0, S.health - 20); if (S.p.p_fruit) { G.buff('bloom', 90); return 'Morels burst up through the ash.'; } S.i += 20; return 'You taste the ash and learn from it. +20 insight.'; } },
    ], def: 0 },
  { id: 'forager', title: 'Foragers', w: 4,
    when: S => S.b.mush >= 3 && S.attn >= 20,
    text: 'Humans with baskets are walking slowly, eyes on the ground.',
    choices: [
      { l: 'Let them pick', fn: (S, G, m) => { S.f.forager = true; if (m.decoy) return 'They take the bitter decoys and leave.'; const k = Math.floor(S.b.mush * 0.1); S.b.mush -= k; const g = (G.rate.sp || 0) * 120; S.sp += g; return `They pick ${k} mushrooms and scatter your spores on the way home: +${G.fmt(g)} spores.`; } },
      { l: 'Hide (spores halved for 60 s)', fn: (S, G) => { S.f.forager = true; G.buff('hidden', 60); return 'You stop fruiting. The baskets stay empty.'; } },
    ], def: 0 },
  { id: 'mycologist', title: 'A mycologist', w: 3,
    when: S => S.attn >= 40,
    text: 'Someone kneels with a hand lens and sample tubes.',
    choices: [
      { l: 'Let them study you', fn: (S, G, m) => { S.f.mycologist = true; const g = (50 + (G.rate.i || 0) * 120) * m.study; S.i += g; S.attn += 15; return `They take a sample. You learn from what they learn: +${G.fmt(g)} insight.`; } },
      { l: 'Hide', fn: (S, G) => { S.f.mycologist = true; G.buff('hidden', 60); return 'You wither out of sight. They find nothing.'; } },
    ], def: 0 },
  { id: 'spray', title: 'Fungicide', w: 3,
    when: S => S.attn >= 70 && S.sites >= 1,
    text: 'Someone is spraying the fields. It smells of copper.',
    choices: [
      { l: 'Resist (costs 30% insight)', fn: (S, G) => { S.i *= 0.7; return 'You change your membranes. The spray does nothing.'; } },
      { l: 'Take the hit', fn: (S, G) => { G.buff('spray', 120); if (S.terr > 0) S.terr *= 0.95; return 'Whole colonies wither. You will be slower for a while.'; } },
    ], def: 1 },
];

// ---------------------------------------------------------------- achievements (+1% all each)
const A = (id, name, desc, test) => ({ id, name, desc, test });
export const ACHIEVEMENTS = [
  A('c1', 'First bite', 'Digest by hand once.', S => S.st.clicks >= 1),
  A('c2', 'Persistent', 'Digest by hand 500 times.', S => S.st.clicks >= 500),
  A('c3', 'Obsessive', 'Digest by hand 5,000 times.', S => S.st.clicks >= 5000),
  A('h1', 'A metre', 'Grow 1 m of hyphae.', S => S.hy >= 1),
  A('h2', 'Garden-sized', 'Grow 100 m of hyphae.', S => S.hy >= 100),
  A('h3', 'A kilometre of you', 'Grow 1 km of hyphae.', S => S.hy >= 1e3),
  A('h4', 'Underground highway', 'Grow 100 km of hyphae.', S => S.hy >= 1e5),
  A('h5', 'Longer than rivers', 'Grow 10,000 km of hyphae.', S => S.hy >= 1e7),
  A('t1', 'Many mouths', 'Own 25 hyphal tips.', S => S.b.tip >= 25),
  A('t2', 'Swarm', 'Own 100 hyphal tips.', S => S.b.tip >= 100),
  A('t3', 'Uncountable', 'Own 250 hyphal tips.', S => S.b.tip >= 250),
  A('r1', 'Root contact', 'Connect a tree.', S => S.trees >= 1),
  A('r2', 'Grove', 'Connect 20 trees.', S => S.trees >= 20),
  A('r3', 'The wood wide web', 'Connect 100 trees.', S => S.trees >= 100),
  A('r4', 'Forest keeper', 'Have 20 trees at full health.', S => S.trees >= 20 && S.health >= 100),
  A('r5', 'Necrotroph', 'Let a tree die.', S => S.st.treesDied >= 1),
  A('s1', 'Sweet tooth', 'Earn 1,000 sugar in total.', S => S.st.totS >= 1e3),
  A('s2', 'Sugar baron', 'Earn 1M sugar in total.', S => S.st.totS >= 1e6),
  A('i1', 'A thought', 'Earn 100 insight in total.', S => S.st.totI >= 100),
  A('i2', 'A mind', 'Earn 100K insight in total.', S => S.st.totI >= 1e5),
  A('m1', 'Up into the light', 'Grow a fruiting body.', S => S.b.mush >= 1),
  A('m2', 'Fairy ring', 'Own 25 fruiting bodies.', S => S.b.mush >= 25),
  A('m3', 'Field of caps', 'Own 100 fruiting bodies.', S => S.b.mush >= 100),
  A('a1', 'Noticed', 'Reach 50 attention.', S => S.attn >= 50),
  A('a2', 'Unseen', 'Own 20 fruiting bodies with attention under 10.', S => S.b.mush >= 20 && S.attn < 10),
  A('l1', 'Elsewhere', 'Colonise a site.', S => S.sites >= 1),
  A('l2', 'Biomes', 'Colonise 5 sites.', S => S.sites >= 5),
  A('l3', 'Everywhere nearby', 'Colonise every site.', S => S.sites >= SITES.length),
  A('w1', 'A percent of the world', 'Cover 1% of Earth\'s land.', S => S.terr >= 0.01 * EARTH_LAND),
  A('w2', 'Half the world', 'Cover 50% of Earth\'s land.', S => S.terr >= 0.5 * EARTH_LAND),
  A('w3', 'All of it', 'Cover 99% of Earth\'s land.', S => S.terr >= 0.99 * EARTH_LAND),
  A('y1', 'Perennial', 'Live through 5 years.', S => S.st.years >= 5),
  A('y2', 'Ancient', 'Live through 50 years.', S => S.st.yearsAll >= 50),
  A('e1', 'Eventful', 'Live through 25 events.', S => S.st.events >= 25),
  A('g1', 'Spore of a spore', 'Sporulate once.', S => S.gen.runs >= 1),
  A('g2', 'Lineage', 'Sporulate 5 times.', S => S.gen.runs >= 5),
  A('z1', 'The long drift', 'Finish the drift.', S => S.gen.wins >= 1),
];

// ---------------------------------------------------------------- story (log lines, once each)
export const STORY = [
  { id: 'start', when: S => true, text: 'A single spore, warm and wet, splits its coat.' },
  { id: 'tip1', when: S => S.b.tip >= 1, text: 'A thread. Then the thread is hungry.' },
  { id: 'hy10', when: S => S.hy >= 10, text: 'Ten metres. The soil tastes different at the edges.' },
  { id: 'cap', when: S => S.f.capHit, text: 'You are full. You need somewhere to keep it.' },
  { id: 'root', when: S => S.hy >= 30, text: 'Something brushes past your threads. A root. It is leaking sugar.' },
  { id: 'tree1', when: S => S.trees >= 1, text: 'The oak takes your phosphorus and gives you sugar. A deal.' },
  { id: 'relay1', when: S => S.b.relay >= 1, text: 'The roots are talking to each other. You can hear it now.' },
  { id: 'ins50', when: S => S.st.totI >= 50, text: 'You are starting to think. It is a strange feeling.' },
  { id: 'dead1', when: S => S.st.treesDied >= 1, text: 'A tree is dead. It tastes wonderful.' },
  { id: 'fruit', when: S => S.p.p_fruit, text: 'For the first time, part of you is above the ground.' },
  { id: 'mush1', when: S => S.b.mush >= 1, text: 'A cap opens. The air takes your spores somewhere you have never been.' },
  { id: 'attn25', when: S => S.attn >= 25, text: 'Something large has noticed a mushroom.' },
  { id: 'site1', when: S => S.sites >= 1, text: 'A spore lands in the next copse and wakes. It is you.' },
  { id: 'site5', when: S => S.sites >= 5, text: 'You are in five places. You are one thing.' },
  { id: 'global', when: S => S.p.p_global, text: 'The weather is a road. You take it.' },
  { id: 'w10', when: S => S.terr >= 0.1 * EARTH_LAND, text: 'A tenth of the land. The humans have started a word for you.' },
  { id: 'w50', when: S => S.terr >= 0.5 * EARTH_LAND, text: 'Half of every forest, field and verge. They have stopped arguing about it.' },
  { id: 'w99', when: S => S.terr >= 0.99 * EARTH_LAND, text: 'There is nowhere left on the ground that is not you.' },
  { id: 'quorum', when: S => S.p.p_quorum, text: 'Every thread agrees. The planet thinks one slow thought: up.' },
];
