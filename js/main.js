// Boot, main loop, input and saving.
import * as G from './game.js';
import { render, modal, pop, arm, invalidate, setExport } from './ui.js';
import { initNet, drawNet, themeChanged } from './net.js';
import { initBoss, toggleBoss, bossShown, setTabLook } from './boss.js';
import { HOW_TO } from './goals.js';

let store;
try { store = window.localStorage; store.getItem('x'); } catch { store = { getItem: () => null, setItem: () => { } }; }

const THEME_KEY = 'mycelium-theme';
function setTheme(t) {
  if (t === 'office') document.documentElement.dataset.theme = 'office';
  else delete document.documentElement.dataset.theme;
  try { store.setItem(THEME_KEY, t); } catch { }
  themeChanged();
}
try { if (store.getItem(THEME_KEY) === 'office') document.documentElement.dataset.theme = 'office'; } catch { }

const had = G.load(store);
const updateTitle = () => setTabLook(bossShown() || G.S.opt.title);
initNet(document.getElementById('net'));
initBoss(() => { updateTitle(); G.save(store); });
updateTitle();

// offline progress
if (had) {
  const away = (Date.now() - G.S.t) / 1000;
  const r = G.catchUp(away);
  if (r) {
    const parts = [['food', r.n], ['sugar', r.s], ['knowledge', r.i], ['spores', r.sp]].filter(x => x[1] >= 1).map(x => `<div class="kv"><span class="k">${x[0]}</span><span class="v">+${G.fmt(x[1])}</span></div>`).join('');
    modal(`<h2>While you were away</h2><p class="note">${G.fmtTime(r.away)} passed. You grew for ${G.fmtTime(r.sim)}.</p>${parts}<div class="kv"><span class="k">network</span><span class="v">+${G.fmtLen(Math.max(0, r.hy))}</span></div>`);
  }
} else {
  G.log('A single spore, warm and wet, splits its coat.', 'story');
  G.S.seen.start = 1;
  modal(HOW_TO);
}

// simulation: fixed real-time steps, robust to background-tab throttling
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  let dt = (now - last) / 1000; last = now;
  if (dt > 300) { G.catchUp(dt); return; }      // the machine slept: treat it as offline time
  while (dt > 0) { const d = Math.min(0.5, dt); G.tick(d); dt -= d; }
}, 100);

// drawing
let lastUi = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (bossShown() || document.hidden) return;
  if (t - lastUi > 90) { lastUi = t; render(); }
  drawNet(G.S, G.R);
}
G.tick(0.001);
requestAnimationFrame(frame);

// saving
setInterval(() => G.save(store), 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(store); });
window.addEventListener('pagehide', () => G.save(store));

// input
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v;
  if (el.tagName === 'LABEL') e.preventDefault();
  switch (a) {
    case 'hide': toggleBoss(true); return;
    case 'help': modal(HOW_TO); return;
    case 'tab': G.S.opt.tab = v; break;
    case 'closeModal': modal(null); return;
    case 'theme': setTheme(v); invalidate(); break;
    case 'title': G.S.opt.title = !G.S.opt.title; updateTitle(); break;
    case 'save': G.save(store); G.log('Saved.'); break;
    case 'export': setExport(G.exportSave()); break;
    case 'import': {
      const t = document.getElementById('saveText').value;
      try { G.importSave(t); invalidate(); setExport(''); G.log('Save imported.', 'story'); G.save(store); }
      catch { modal('<h2>That did not work</h2><p class="note">The save code could not be read. Copy the whole code, including MYC1: at the start.</p>'); }
      break;
    }
    case 'reset':
      if (arm('reset')) { G.setState(G.fresh()); G.log('A single spore, warm and wet, splits its coat.', 'story'); G.S.seen.start = 1; G.save(store); invalidate(); }
      break;
    case 'spor':
      if (arm('spor')) { G.act('sporulate'); G.save(store); invalidate(); }
      break;
    case 'dig': {
      const g = G.act('dig');
      pop(e.clientX - 10, e.clientY - 18, '+' + G.fmt(g));
      break;
    }
    default: G.act(a, v);
  }
  render();
});
document.addEventListener('input', e => {
  if (e.target.matches('input[data-a=take]')) G.act('take', e.target.value);
});
