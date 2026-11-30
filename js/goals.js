// The guided goal list and the "what's holding you back" advisor.
// Both only read the state. Goals are checked in order; the first unfinished one is shown.
import { SITES, EARTH_LAND } from './data.js';
import * as G from './game.js';

// prog(S) returns [current, target]; the goal is done when current >= target
const goal = (text, why, prog) => ({ text, why, prog });
export const GOALS = [
  goal('Click "Eat leaves" until you have 8 food',
    'You are a fungus under a forest floor. You live on the dead leaves around you. Food pays for everything.',
    S => [S.b.tip > 0 ? 8 : S.n, 8]),
  goal('Buy a Feeding tip',
    'Feeding tips eat leaves for you every second, so you do not have to click.',
    S => [S.b.tip, 1]),
  goal('Own 5 Feeding tips',
    'More tips = more leaves eaten = more food.',
    S => [S.b.tip, 5]),
  goal('Grow your network to 5 m',
    'Leaves only fall within reach of your network. Tips quickly eat everything in reach, so grow the network to reach more leaves. Use the "Grow network" button.',
    S => [S.hy, 5]),
  goal('Buy a Runner',
    'Runners grow your network by themselves, much cheaper than clicking "Grow network".',
    S => [S.b.cord, 1]),
  goal('Grow your network to 30 m',
    'Keep spreading. There is something else down here in the soil.',
    S => [S.hy, 30]),
  goal('Connect a tree (Forest tab)',
    'Tree roots are in reach. Trees give you sugar in exchange for some of your food, and drop extra leaves on you.',
    S => [S.trees, 1]),
  goal('Buy a Root listener (costs sugar)',
    'Listeners earn knowledge by eavesdropping on the trees. Knowledge buys the big upgrades in the Upgrades tab.',
    S => [S.b.relay, 1]),
  goal('Connect 10 trees',
    'Every tree is more sugar. You can reach one tree for every 15 m of network.',
    S => [S.trees, 10]),
  goal('Buy the "Mushrooms" upgrade',
    'Mushrooms grow above ground and release spores. Spores let you take over new places.',
    S => [S.p.p_fruit ? 1 : 0, 1]),
  goal('Grow a mushroom',
    'Mushrooms are bought with sugar and make spores every second. People notice them, though (see Attention).',
    S => [S.b.mush, 1]),
  goal('Colonise a new place (Spread tab)',
    'Every place you colonise makes EVERYTHING ×1.3, and has its own bonus.',
    S => [S.sites, 1]),
  goal('Colonise 3 places', 'Each place multiplies everything again.', S => [S.sites, 3]),
  goal('Buy "Ride the wind" and colonise 5 places', 'Far-away places need the "Ride the wind" upgrade first.', S => [S.sites, 5]),
  goal(`Colonise all ${SITES.length} places`, 'The bigger places cost a lot of spores. Automate with the auto boxes and let it run.', S => [S.sites, SITES.length]),
  goal('Buy "Global spread"', 'Time to take over the whole planet.', S => [S.p.p_global ? 1 : 0, 1]),
  goal('Cover half of Earth\'s land', 'You spread faster the more spores you make each second. Weather upgrades help a lot.', S => [S.terr / EARTH_LAND * 100, 50]),
  goal('Cover all of Earth\'s land', 'Almost there.', S => [S.terr / EARTH_LAND * 100, 99]),
  goal('Buy "One mind", then "Into space"', 'The last two upgrades. "Into space" wins the game.', S => [(S.p.p_quorum ? 1 : 0) + (S.p.p_drift ? 1 : 0), 2]),
];

export function currentGoal(S) {
  for (let i = 0; i < GOALS.length; i++) {
    const [c, t] = GOALS[i].prog(S);
    if (c < t) return { i, g: GOALS[i], c, t };
  }
  return null;
}

// one or two short tips about what is limiting progress right now
export function advice(S, R) {
  const m = R.m;
  if (!m) return [];
  const out = [];
  if (S.b.tip === 0) return out;
  if (S.n >= R.cap * 0.98) out.push('Your food storage is full, so new food is wasted. Buy a Food store or spend some.');
  if (S.litter < 1 && R.dcap > R.regen * 1.05) out.push('Your tips eat leaves faster than leaves fall. Grow your network (or buy Runners) to reach more leaves.');
  else if (S.litter > R.lc * 0.9 && R.dcap < R.regen) out.push('Leaves are piling up uneaten. Buy more Feeding tips.');
  if (S.b.cord > 0 && S.n < R.up && (R.n || 0) <= 0) out.push('You have no food to run your Runners, so your network has stopped growing.');
  if (S.trees > 0) {
    if (R.dh < -0.01) out.push(S.n <= 0.01 ? 'Your trees are starving: you have no food to send them. They will start dying.' : 'Your trees are getting sick. Lower your "take" in the Forest tab, or they will die.');
    if (S.health <= 0) out.push('A tree will die in a few seconds.');
  }
  if (S.f.roots && S.trees < G.treeReach(m) && S.n >= G.treeCost() && S.trees < 5) out.push('A tree is in reach and you can afford it: connect it in the Forest tab.');
  if (S.attn > 100) out.push(`Too many people are noticing your mushrooms and trampling them: spores ×${(100 / S.attn).toFixed(2)}. Attention upgrades help.`);
  return out.slice(0, 2);
}

// what each season does, in words
export const SEASON_TEXT = [
  'Spring: everything grows a little faster.',
  'Summer: trees give ×1.6 sugar.',
  'Autumn: ×3 leaves fall, ×2 spores.',
  'Winter: slow. Few leaves, little sugar; but ×1.6 knowledge.',
];

export const HOW_TO = `<h2>How to play</h2>
<p class="note">You are a fungus living under a forest floor. Grow until you cover the planet.</p>
<div class="how">
<p><b>Leaves → food.</b> Dead leaves fall around you. You eat them (click, or buy Feeding tips) and get <b>food</b>. Food buys almost everything early on.</p>
<p><b>Network.</b> Your network is how much ground you cover. Leaves only fall within reach of it, so a bigger network means more leaves. Grow it with the button or with Runners.</p>
<p><b>Trees → sugar.</b> At 30 m you reach tree roots. Connect trees in the Forest tab: they send you sugar and you send them some food. Take too much sugar and the trees get sick and die.</p>
<p><b>Sugar → knowledge.</b> Root listeners (bought with sugar) earn knowledge. Knowledge buys upgrades.</p>
<p><b>Mushrooms → spores → new places.</b> Mushrooms make spores. Spend spores to colonise new places; each one makes everything ×1.3. Mushrooms attract people, which causes trouble.</p>
<p><b>The planet.</b> Then spread across the world and off it.</p>
<p><b>Starting over.</b> Later you can restart (DNA tab) to earn DNA, which buys permanent bonuses for every future life.</p>
<p><b>Follow the Goal box</b> at the top left; it always says what to do next. Press <kbd>Esc</kbd> to hide the game behind a spreadsheet.</p>
</div>`;
