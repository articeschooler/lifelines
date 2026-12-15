// fuzzer: node t-fuzz.js [lives] — every year, calls random registered actions with plausible and junk arguments,
// resolves events with random choices, and checks the whole state for corruption (NaN money, bad stats, broken text)
const fs = require('fs');
global.localStorage = { _d: {}, getItem(k) { return this._d[k] == null ? null : this._d[k]; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
global.window = {};
(0, eval)(fs.readdirSync(__dirname).filter(f => /^0\d[a-z]?-.*\.js$/.test(f)).sort().map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';globalThis.L=L');
const L = globalThis.L, U = L.U, D = L.D, N = +process.argv[2] || 60; const warned = {}; console.warn = (m, e) => { const k = m + ' → ' + (e && e.message); warned[k] = (warned[k] || 0) + 1; };
const errs = {}, corrupt = {}, badText = {}, calls = {};
const note = (o, k, e) => { o[k] = (o[k] || 0) + 1; if (o[k] === 1 && process.env.V && e) console.log(k, '\n', e.stack || e); };
const ACTS = Object.keys(L.A);
const argFor = (S, name) => {
  const ppl = S.people.filter(p => p.alive), person = (U.pick(ppl) || {}).id, bizU = (U.pick(S.biz) || {}).uid, asset = (U.pick(S.assets) || {}).uid;
  const mk = L.market && L.market.get(S), lot = U.pick(['low', 'mid', 'lux']), car = mk && U.pick(mk.cars[lot] || []), tier = U.pick(['low', 'mid', 'lux']), home = mk && U.pick(mk.homes[tier] || []);
  const junk = () => U.pick([0, -5, 1e12, NaN, '', 'zzz', null, undefined, 3, '@x']);
  const nums = () => U.pick([U.int(1, 10), U.int(100, 5000), U.int(1e4, 1e6), junk()]);
  if (U.chance(.08)) return [junk(), junk(), junk()];
  if (/^rel\.|^love\./.test(name)) return [person, U.pick([0, 1, 2, 'movein', 'date']), nums()];
  if (/^biz\./.test(name)) return name === 'biz.start' ? [U.pick(D.biz).id, 'Fuzz Co', U.pick(['cash', 'loan'])] : [bizU, U.pick([0, 1, 2, 'all', nums()])];
  if (/^prop\./.test(name)) return [U.pick([asset, U.pick(D.items).id, U.pick(D.rent).id]), U.pick(['cash', 'loan'])];
  if (name === 'mkt.car') return [lot, car && car.lid, U.pick(['cash', 'loan'])];
  if (name === 'mkt.home') return [tier, home && home.lid, U.pick(['cash', 'loan'])];
  if (/^deal\./.test(name)) return [U.pick(['weed', 'meth', 'coke', 0, 1, 2, U.int(0, 15)]), nums()];
  if (/^mob\./.test(name)) return [U.pick(['protection', 'gambling', 'loans', 'counterfeit', 'drugs', 'guns', 'smuggling', 'restaurant', 'club', 'casino', 'soldiers', 'capos', 'consig', 'lawyers', 0, 1, 2, U.int(0, 8)]), nums()];
  if (/^bj\./.test(name)) return [nums()];
  if (/^lux\./.test(name)) { const au = L.lux.auction(S), lot = U.pick(au.lots); return [U.pick([lot && lot.lid, U.pick(L.lux.TROPHIES).id, U.int(0, 8), U.pick(['sub', 'orbit', 'moon', 'butler', 'chef', 'guard', 'doctor'])]), U.pick([0, 1])]; }
  if (/^fin\./.test(name)) return [U.pick(['index', 'stocks', 'crypto', 'personal', 'card']), nums()];
  if (name === 'act.do') return [U.pick(D.activities.concat(D.lessons, D.thrills)).id];
  if (name === 'travel.go') return [U.pick(L.legend.TRIPS).id];
  if (name === 'path.join' || name === 'path.quit') return [U.pick(['dealer', 'mafia', 'ufc', 'music', 'biz'])];
  if (name === 'job.apply') return [U.pick(Object.keys(D.career)), U.int(0, 3)];
  if (name === 'edu.apply') return [U.pick(Object.keys(D.programs)), U.pick(D.majors)];
  if (name === 'crime.do') return [U.pick(Object.keys(D.crime))];
  return [U.pick([person, nums(), U.int(0, 4), 'navy', 'army', 0]), U.pick([0, 1, 'prep', 'improv', nums()])];
};
const checkState = (S, where) => {
  const bad = k => note(corrupt, where + ': ' + k);
  if (!Number.isFinite(S.cash)) bad('cash ' + S.cash);
  Object.keys(S.st).forEach(k => { if (!Number.isFinite(S.st[k])) bad('stat ' + k); });
  if (!Number.isFinite(S.crime.heat) || S.crime.heat < 0) bad('heat ' + S.crime.heat);
  if (!Number.isFinite(S.credit)) bad('credit');
  S.assets.forEach(a => { if (!Number.isFinite(a.value)) bad('asset value ' + a.name); });
  S.loans.forEach(l => { if (!Number.isFinite(l.bal)) bad('loan ' + l.name); });
  S.biz.forEach(b => { if (!Number.isFinite(b.value) || !Number.isFinite(b.profit)) bad('biz ' + b.type); });
  Object.keys(S.inv || {}).forEach(k => { if (!Number.isFinite(S.inv[k])) bad('inv ' + k); });
  S.people.forEach(p => { if (!p.first || !Number.isFinite(p.rel) || !Number.isFinite(p.age)) bad('person ' + p.role); });
  const d = S.paths.dealer; if (d && d.v2) { if (!Number.isFinite(d.dirty)) bad('dealer dirty'); Object.values(d.inv).forEach(v => { if (!Number.isFinite(v) || v < 0) bad('dealer inv'); }); }
  const m = S.paths.mafia; if (m && m.v2) { if (!Number.isFinite(m.dirty)) bad('mafia dirty'); if (!Number.isFinite(m.soldiers) || m.soldiers < 0) bad('mafia soldiers'); }
  if (S.bj && S.bj.phase === 'play' && !S.bj.hands.length) bad('blackjack no hands');
  try { JSON.stringify(S); } catch (e) { bad('not serializable'); }
};
for (let i = 0; i < N; i++) {
  const id = L.game.identity(); let S;
  try { S = L.game.newLife({ id, look: L.avatar.random(id.gender), traits: [U.pick(Object.keys(L.legend.TRAITS))] }); } catch (e) { note(errs, 'newLife', e); continue; }
  for (let y = 0; y < 100 && S.alive; y++) {
    if (U.chance(.3)) S.cash += U.pick([5e3, 1e5, 5e6, 2e8]);
    for (let k = 0; k < 40; k++) {
      const a = U.pick(ACTS), args = argFor(S, a); calls[a] = (calls[a] || 0) + 1;
      try { const r = L.run(S, a, args); if (r && r.msg && /undefined|NaN|\[object/.test(r.msg)) note(badText, a + ': ' + r.msg.slice(0, 90)); } catch (e) { note(errs, a + ' ' + JSON.stringify(args).slice(0, 60) + ' → ' + e.message, e); }
      if (!S.alive) break;
    }
    let g = 0; while (S.pending.length && g++ < 30) { let ev; try { ev = L.events.current(S); } catch (e) { note(errs, 'event ' + (S.pending[0] || {}).id + ' → ' + e.message, e); S.pending.shift(); continue; } if (!ev) break; if (/undefined|NaN|\[object/.test(ev.text + ev.choices.map(c => c.label).join())) note(badText, 'event ' + ev.id); const ok = ev.choices.filter(c => c.ok); const ch = U.pick(ok.length ? ok : ev.choices); try { L.events.choose(S, ch.i); } catch (e) { note(errs, 'choose ' + ev.id + ' → ' + e.message, e); S.pending.shift(); } }
    checkState(S, 'age ' + (S.age < 18 ? 'kid' : 'adult'));
    if (!S.alive) break;
    try { L.game.ageUp(S); } catch (e) { note(errs, 'ageUp → ' + e.message, e); break; }
    S.log.slice(-25).forEach(x => { if (/undefined|NaN|\[object/.test(x.t)) note(badText, 'log: ' + x.t.replace(/\d+/g, '#').slice(0, 90)); });
  }
  try { const code = L.save.code ? L.save.code(S) : null; if (code && L.save.decode) L.save.decode(code); } catch (e) { note(errs, 'save code → ' + e.message, e); }
}
const show = (t, o) => { const k = Object.keys(o); console.log(t + ':', k.length); k.sort((a, b) => o[b] - o[a]).slice(0, 25).forEach(x => console.log('  ' + o[x] + '× ' + x)); };
console.log('lives', N, 'actions', ACTS.length, 'calls', Object.values(calls).reduce((a, b) => a + b, 0));
show('ERRORS', errs); show('EVENT ERRORS (caught)', warned); show('CORRUPT STATE', corrupt); show('BAD TEXT', badText);
