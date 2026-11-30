// Functional browser test. Serve the repo first: python3 -m http.server 8765, then: node tools/browser-test.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  let p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? 'ok   ' : 'FAIL ') + name);
  await p.goto('http://localhost:8765/');
  await p.waitForTimeout(300);
  ok('first visit shows How to play', (await p.textContent('#modal')).includes('How to play'));
  await p.click('button[data-a=closeModal]');
  for (let i = 0; i < 12; i++) await p.click('button[data-a=dig]');
  await p.click('button[data-a=buy][data-v=tip]');
  const st = () => p.evaluate(async () => { const G = await import('/js/game.js'); return { n: G.S.n, tip: G.S.b.tip, runs: G.S.gen.runs, g: G.S.gen.g, clicks: G.S.st.clicks, t: G.S.st.time, hy: G.S.hy }; });
  let s = await st();
  ok('digging and buying a tip', s.tip === 1 && s.clicks === 12);
  // auto toggle via label should flip exactly once
  await p.evaluate(async () => { const G = await import('/js/game.js'); G.S.p.p_auto1 = true; G.S.b.tip = 3; });
  await p.waitForTimeout(300);
  await p.click('label[data-a=auto][data-v=tip]');
  await p.waitForTimeout(200);
  ok('auto toggle flips once', await p.evaluate(async () => (await import('/js/game.js')).S.auto.tip === true));
  // export, wipe, import
  await p.click('button[data-a=tab][data-v=opt]');
  await p.click('button[data-a=export]');
  await p.waitForTimeout(200);
  const code = await p.inputValue('#saveText');
  ok('export gives a code', code.startsWith('MYC1:'));
  await p.click('button[data-a=reset]'); await p.click('button[data-a=reset]');
  s = await st(); ok('reset wipes', s.tip === 0 && s.clicks === 0);
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', code); await p.click('button[data-a=import]');
  s = await st(); ok('import restores', s.tip === 3 && s.clicks === 12);
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', 'garbage'); await p.click('button[data-a=import]');
  ok('bad import shows a message', await p.isVisible('#modal .box'));
  await p.click('button[data-a=closeModal]');
  // sporulate
  await p.evaluate(async () => { const G = await import('/js/game.js'); G.S.sites = 2; G.S.st.runSp = 1e9; G.S.p.p_fruit = true; });
  await p.waitForTimeout(300);
  await p.click('button[data-a=tab][data-v=genome]');
  ok('DNA tab wording', (await p.textContent('#tab')).includes('Restart for 20 DNA'));
  await p.click('button[data-a=spor]'); await p.waitForTimeout(150); await p.click('button[data-a=spor]');
  s = await st(); ok('sporulate gives genome and a new life (' + s.g + ')', s.runs === 1 && s.g === 20 && s.tip === 0 && s.clicks === 12);
  await p.click('button[data-a=mut][data-v=vigor]');
  ok('buy mutation', await p.evaluate(async () => (await import('/js/game.js')).S.gen.mut.vigor === 1));
  // offline: pretend we left 2 hours ago (fresh context, so no save-on-unload overwrites it)
  const saved = await p.evaluate(async () => { const G = await import('/js/game.js'); G.S.b.tip = 10; G.S.n = 50; G.save(localStorage); const x = JSON.parse(localStorage.getItem(G.SAVE_KEY)); x.t -= 7200e3; return JSON.stringify(x); });
  await ctx.close();
  const ctx2 = await b.newContext({ viewport: { width: 1300, height: 900 }, storageState: { cookies: [], origins: [{ origin: 'http://localhost:8765', localStorage: [{ name: 'mycelium-save-1', value: saved }] }] } });
  p = await ctx2.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(600);
  ok('offline modal after reload', (await p.textContent('#modal')).includes('While you were away'));
  s = await st(); ok('offline simulated ~1h (' + Math.round(s.t) + 's)', s.t > 3500);
  await p.click('button[data-a=closeModal]');
  // boss key and tab disguise
  await p.keyboard.press('`'); ok('backtick shows boss', await p.isVisible('#boss'));
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  ok('cell navigation', (await p.textContent('#bossRef')) === 'B6');
  await p.keyboard.press('`'); ok('backtick hides boss', !(await p.isVisible('#boss')));
  await p.click('button[data-a=hide]'); ok('Hide button', await p.isVisible('#boss'));
  await p.keyboard.press('Escape');
  await p.click('button[data-a=tab][data-v=opt]'); await p.click('label[data-a=title]');
  ok('always-disguise title', (await p.title()).startsWith('Q3'));
  // corrupt save does not crash
  const r = await p.evaluate(async () => { const G = await import('/js/game.js');
    const x = G.sanitize(JSON.parse('{"n":"lots","litter":1e400,"b":{"tip":-5,"gland":2.7},"p":{"__proto__":{"x":1},"p_fruit":true,"evil":"str"},"sites":99,"buffs":[{"id":"nope","t":5},{"id":"rain","t":9}],"ev":{"id":"zzz"},"opt":{"buy":7},"gen":{"mut":{"vigor":2}}}'));
    return { n: x.n, tip: x.b.tip, gl: x.b.gland, fruit: x.p.p_fruit, evil: 'evil' in x.p, polluted: ({}).x, sites: x.sites, buffs: x.buffs.length, ev: x.ev, buy: x.opt.buy, vig: x.gen.mut.vigor, litter: x.litter }; });
  ok('corrupt save repaired ' + JSON.stringify(r), r.n === 0 && r.tip === 0 && r.gl === 2 && r.fruit === true && !r.evil && r.polluted === undefined && r.sites === 9 && r.buffs === 1 && r.ev === null && r.buy === 1 && r.vig === 2 && r.litter === 100);
  console.log(errs.join('\n') || 'no page errors');
  await b.close();
})();
