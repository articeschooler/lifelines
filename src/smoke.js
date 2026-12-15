// browser smoke test: node smoke.js — walks menu, challenges, creator, game, every sheet and tab, death and the hall
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
fs.writeFileSync(__dirname + '/host.html', '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + fs.readFileSync(__dirname + '/../public/index.html', 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.route('**/fonts.g*/**', r => r.abort());
  await p.goto('file://' + __dirname + '/host.html');
  const shot = n => p.screenshot({ path: __dirname + '/z-' + n + '.png' });
  const badText = async where => { const t = await p.evaluate(() => document.body.innerText); if (/undefined|NaN|\[object/.test(t)) errs.push('bad text in ' + where + ': ' + (t.match(/.{0,40}(undefined|NaN|\[object).{0,40}/) || [''])[0]); };
  await shot('menu');
  await p.click('[data-ui=screen][data-a=challenges]'); await shot('challenges'); await badText('challenges');
  await p.click('[data-ui=challenge][data-a=rags]'); await p.waitForTimeout(100);
  await p.click('[data-ui=rname]'); await p.click('[data-ui=trait][data-a=bookworm]');
  await p.fill('[data-bind=first]', 'Rosa'); await shot('create1'); await badText('create1');
  console.log('traits picked:', await p.$$eval('[data-ui=trait].on', e => e.map(x => x.dataset.a).join(',')), 'bg:', await p.$eval('.fam-c.on b', e => e.textContent));
  await p.click('.cbtn.next'); await p.click('.cbtn.next'); await p.waitForTimeout(150);
  const S0 = await p.evaluate(() => ({ t: L.ui.S.traits, g: L.ui.S.goals.length, ch: L.ui.S.challenge && L.ui.S.challenge.id, bg: L.ui.S.id.bg }));
  console.log('new life', JSON.stringify(S0));
  // age to 26 resolving events through the UI
  for (let i = 0; i < 26; i++) {
    let g = 0; while (await p.$('#modal:not([hidden])') && g++ < 12) { const ch = await p.$('#modal .m-choice:not([disabled])'); if (ch) await ch.click(); else { const n = await p.$('#modal [data-ui=next]'); if (n) await n.click(); else break; } await p.waitForTimeout(30); }
    if (!(await p.evaluate(() => L.ui.S.alive))) break;
    await p.click('.age-go'); await p.waitForTimeout(30);
  }
  let g = 0; while (await p.$('#modal:not([hidden])') && g++ < 12) { const ch = await p.$('#modal .m-choice:not([disabled])'); if (ch) await ch.click(); else { const n = await p.$('#modal [data-ui=next]'); if (n) await n.click(); else break; } await p.waitForTimeout(30); }
  await p.evaluate(() => { const S = L.ui.S; S.cash = 2e5; S.pending = []; L.ui.modal = null; L.ui.render(); });
  await shot('game'); await badText('game');
  // every sheet, every tab, click every enabled action
  const sheets = { job: ['special/acting', 'special/mil', 'special/dealer'], hub: [null], fun: [null], story: ['history', 'goals', 'ach', 'line', 'menu'], job: ['work', 'college', 'special', 'special/acting', 'special/mil', 'special/dealer', 'special/mafia'], people: ['social', 'family'], money: [null], assets: ['owned', 'cars', 'cars/low', 'cars/lux', 'home', 'home/mid', 'market'], health: [null], crime: [null], fame: [null] };
  let clicks = 0;
  for (const sh of Object.keys(sheets)) for (const tab of sheets[sh]) {
    await p.evaluate(([sh, tab]) => { const S = L.ui.S; S.used = {}; L.ui.modal = null; L.ui.sheet = sh; if (tab) { const [a, b] = tab.split('/'); L.ui.tab[sh] = a; if (sh === 'assets') { S.flags.license = 1; S.cash += 3e5; L.ui.inp.lot = a === 'cars' ? (b || '') : ''; L.ui.inp.realty = a === 'home' ? (b || '') : ''; } else if (b) { L.ui.tab.special = b; if (b === 'acting') L.run(S, 'actor.join', []); if (b === 'mil') { S.st.fit = 80; L.run(S, 'mil.enlist', ['navy', 0]); S.pending = []; } if (b === 'dealer') { L.run(S, 'path.join', ['dealer']); S.pending = []; } if (b === 'mafia') { S.cash += 5e6; S.crime.xp = S.crime.xp || {}; S.crime.xp.racket = 60; L.run(S, 'path.join', ['mafia']); const m = L.mob.get(S); m.respect = 70; L.run(S, 'mob.racket', ['guns']); L.run(S, 'mob.front', ['club']); L.run(S, 'mob.war', [0]); S.pending = []; } } } L.ui.person = null; L.ui.render(); }, [sh, tab]);
    await p.waitForTimeout(40); await badText(sh + '/' + tab);
    if (sh === 'hub' || sh === 'fun') await shot('sheet-' + sh);
    if (sh === 'story' && tab === 'goals') await shot('sheet-goals'); if (tab && tab.indexOf('/') > 0) await shot('x-' + tab.split('/')[1]);
    const n = await p.$$eval('#sheet [data-do]:not([disabled])', e => e.length);
    for (let i = 0; i < Math.min(n, 40); i++) {
      const el = (await p.$$('#sheet [data-do]:not([disabled])'))[i]; if (!el) break; const nm = await el.getAttribute('data-do'); if (/quit|retire|resign|suicide|emigrate|biz\.sell|sell/.test(nm)) continue;
      try { await el.click({ timeout: 800 }); clicks++; } catch (e) {}
      if (await p.$('#modal:not([hidden])')) await p.evaluate(() => { L.ui.S.pending = []; L.ui.modal = null; L.ui.render(); });
      if (!(await p.evaluate(() => L.ui.S.alive))) break;
      await p.evaluate(([sh, tab]) => { if (L.ui.sheet !== sh) { L.ui.sheet = sh; if (tab) L.ui.tab[sh] = tab; L.ui.render(); } }, [sh, tab]);
    }
    if (!(await p.evaluate(() => L.ui.S.alive))) break;
  }
  console.log('clicks', clicks);
  // death screen and hall
  await p.evaluate(() => { const S = L.ui.S; L.ui.sheet = null; L.ui.modal = null; S.pending = []; if (S.alive) { S.visited = { paris: 1, tokyo: 1 }; L.health.die(S, 'a test'); } L.game.finish(S); L.ui.screen = 'death'; L.ui.render(); });
  await p.waitForTimeout(100); await shot('death'); await badText('death');
  console.log('ribbon', await p.evaluate(() => L.ui.S.ribbon), 'hall', await p.evaluate(() => (L.save.meta().hall || []).length));
  await p.click('[data-ui=menu]'); await p.click('[data-ui=screen][data-a=hall]'); await p.waitForTimeout(80); await shot('hall'); await badText('hall');
  console.log('ERRS', JSON.stringify(errs.slice(0, 12)));
  await b.close();
})();
