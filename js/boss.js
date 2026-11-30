// The boss screen: a plain, generic budget spreadsheet that covers the game.
// Toggle with Esc or ` (backtick). The game keeps running underneath.

const GAME_ICON = document.getElementById('favicon').href;
const SHEET_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect x='2' y='1' width='12' height='14' rx='1.5' fill='%231e8e3e'/%3E%3Cpath d='M4.5 5h7M4.5 8h7M4.5 11h7M8 5v6' stroke='%23fff' stroke-width='1.2'/%3E%3C/svg%3E";
export const SHEET_TITLE = 'Q3 Budget Forecast - Operations';

const COLS = 'ABCDEFGHIJKLMN'.split('');
const ROWS = 45;
let grid = null, sel = [3, 1], built = false, onChange = null;

function rnd(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
const money = v => (v < 0 ? '-' : '') + '£' + Math.abs(Math.round(v)).toLocaleString('en-GB');
const pct = v => (v * 100).toFixed(1) + '%';

function buildData() {
  const r = rnd(4041);
  const lines = ['Salaries', 'Contractors', 'Software licences', 'Cloud hosting', 'Travel', 'Training', 'Facilities', 'Equipment', 'Marketing', 'Professional fees', 'Utilities', 'Insurance', 'Recruitment', 'Subscriptions', 'Office supplies'];
  const g = Array.from({ length: ROWS }, () => Array(COLS.length).fill(null));
  const set = (row, col, v, cls = '', f = '') => { g[row][col] = { v, cls, f }; };
  set(0, 0, 'Q3 Budget Forecast - Operations', 'b');
  set(1, 0, 'All figures in GBP. Draft v3, do not circulate.', '');
  ['Cost centre', 'Jul', 'Aug', 'Sep', 'Q3 actual', 'Q3 budget', 'Variance', 'Var %', 'Owner', 'Notes'].forEach((h, c) => set(3, c, h, 'h'));
  const owners = ['JM', 'RK', 'AP', 'SL', 'TW'];
  const notes = ['', '', 'Renewal in Oct', '', 'Conference in Sep', '', '', 'Laptop refresh', '', 'Audit fees', '', '', '', '', ''];
  const tot = [0, 0, 0, 0, 0];
  lines.forEach((name, i) => {
    const row = 4 + i, base = 2000 + r() * 40000;
    const m = [0, 1, 2].map(() => base * (0.85 + r() * 0.3));
    const act = m[0] + m[1] + m[2], bud = base * 3 * (0.95 + r() * 0.12), varc = bud - act;
    set(row, 0, name);
    m.forEach((v, c) => set(row, c + 1, money(v), 'n'));
    set(row, 4, money(act), 'n', `=SUM(B${row + 1}:D${row + 1})`);
    set(row, 5, money(bud), 'n');
    set(row, 6, money(varc), 'n' + (varc < 0 ? ' neg' : ''), `=F${row + 1}-E${row + 1}`);
    set(row, 7, pct(varc / bud), 'n' + (varc < 0 ? ' neg' : ''), `=G${row + 1}/F${row + 1}`);
    set(row, 8, owners[i % owners.length]);
    set(row, 9, notes[i]);
    [m[0], m[1], m[2], act, bud].forEach((v, c) => { tot[c] += v; });
  });
  const tr = 4 + lines.length + 1;
  set(tr, 0, 'Total', 'b');
  tot.forEach((v, c) => set(tr, c + 1, money(v), 'n b', `=SUM(${COLS[c + 1]}5:${COLS[c + 1]}${tr - 1})`));
  set(tr, 6, money(tot[4] - tot[3]), 'n b', `=F${tr + 1}-E${tr + 1}`);
  set(tr, 7, pct((tot[4] - tot[3]) / tot[4]), 'n b');
  set(tr + 2, 0, 'Contingency (5%)');
  set(tr + 2, 5, money(tot[4] * 0.05), 'n', `=F${tr + 1}*0.05`);
  set(tr + 3, 0, 'Forecast incl. contingency', 'b');
  set(tr + 3, 5, money(tot[4] * 1.05), 'n b', `=F${tr + 1}+F${tr + 3}`);
  set(tr + 5, 0, 'Assumptions: headcount flat, FX at budget rate, no new hires before Q4.');
  return g;
}

function cellRef(r, c) { return COLS[c] + (r + 1); }

function render(el) {
  const g = grid;
  let h = `<div class="bt"><div class="ic"></div><span class="fn">${SHEET_TITLE}</span><span class="sv">All changes saved · Last edit was 4 minutes ago</span></div>
  <div class="mn"><span>File</span><span>Edit</span><span>View</span><span>Insert</span><span>Format</span><span>Data</span><span>Tools</span><span>Help</span></div>
  <div class="tb"><span>↶</span><span>↷</span><span>🖶</span><span class="sep"></span><span>100% ▾</span><span class="sep"></span><span>£</span><span>%</span><span>.0</span><span>.00</span><span>123 ▾</span><span class="sep"></span><span>Arial ▾</span><span>10 ▾</span><span class="sep"></span><span><b>B</b></span><span><i>I</i></span><span><s>S</s></span><span>A</span></div>
  <div class="fx"><span class="nb" id="bossRef"></span><span class="fl">fx</span><span class="fv" id="bossF"></span></div>
  <div class="gw"><table><colgroup><col style="width:46px"><col style="width:190px">${COLS.slice(1).map(() => '<col style="width:100px">').join('')}</colgroup>
  <thead><tr><th></th>${COLS.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>`;
  for (let r = 0; r < ROWS; r++) {
    h += `<tr><td class="rn">${r + 1}</td>`;
    for (let c = 0; c < COLS.length; c++) {
      const x = g[r][c];
      h += `<td data-r="${r}" data-c="${c}" class="${x ? x.cls : ''}">${x ? x.v : ''}</td>`;
    }
    h += '</tr>';
  }
  h += `</tbody></table></div><div class="sh"><span>+</span><span>≡</span><span class="on">Summary</span><span>Q3 detail</span><span>Headcount</span><span>Assumptions</span><span class="st" id="bossSum"></span></div>`;
  el.innerHTML = h;
  el.addEventListener('click', e => {
    const td = e.target.closest('td[data-r]');
    if (td) { sel = [+td.dataset.r, +td.dataset.c]; select(el); }
  });
}

function select(el) {
  el.querySelectorAll('td.sel').forEach(t => t.classList.remove('sel'));
  const td = el.querySelector(`td[data-r="${sel[0]}"][data-c="${sel[1]}"]`);
  if (td) { td.classList.add('sel'); td.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  const x = grid[sel[0]][sel[1]];
  el.querySelector('#bossRef').textContent = cellRef(sel[0], sel[1]);
  el.querySelector('#bossF').textContent = x ? (x.f || x.v) : '';
  el.querySelector('#bossSum').textContent = x && /£/.test(x.v) ? 'Sum: ' + x.v : '';
}

export function bossShown() { return !document.getElementById('boss').hidden; }

export function setTabLook(disguise) {
  document.title = disguise ? SHEET_TITLE : 'Mycelium';
  document.getElementById('favicon').href = disguise ? SHEET_ICON : GAME_ICON;
}

export function toggleBoss(force) {
  const el = document.getElementById('boss');
  if (!built) { grid = buildData(); render(el); built = true; }
  const show = force === undefined ? el.hidden : force;
  el.hidden = !show;
  if (show) select(el);
  if (onChange) onChange(show);
}

export function initBoss(changed) {
  onChange = changed;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' || e.key === '`') {
      if (e.target.matches && e.target.matches('textarea, input[type=text]') && e.key === '`') return;
      e.preventDefault();
      toggleBoss();
      return;
    }
    if (!bossShown()) return;
    const mv = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], Enter: [1, 0], Tab: [0, 1] }[e.key];
    if (mv) {
      e.preventDefault();
      sel = [Math.max(0, Math.min(ROWS - 1, sel[0] + mv[0])), Math.max(0, Math.min(COLS.length - 1, sel[1] + mv[1]))];
      select(document.getElementById('boss'));
    }
  });
}
