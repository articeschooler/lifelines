// headless life simulator: node t-bot.js [lives] — plays random lives through the engine and reports errors and outcomes
const fs = require('fs');
global.localStorage = { _d: {}, getItem(k) { return this._d[k] == null ? null : this._d[k]; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
global.window = {};
(0, eval)(fs.readdirSync(__dirname).filter(f => /^0\d[a-z]?-.*\.js$/.test(f)).sort().map(f => fs.readFileSync(__dirname + '/' + f, 'utf8')).join('\n') + ';globalThis.L=L');
const L = globalThis.L, U = L.U, D = L.D;
const N = +process.argv[2] || 200;
const errs = {}, bad = {}, stats = { ages: [], net: [], ribbons: {}, goals: 0, goalsAll: 0, chall: 0, events: {} };
const err = (k, e) => { const m = k + ': ' + (e && e.message || e); errs[m] = (errs[m] || 0) + 1; if (errs[m] === 1 && process.env.V) console.log(e && e.stack); };
const run = (S, a, args) => { try { return L.run(S, a, args || []) || {}; } catch (e) { err(a, e); return {}; } };
const scan = S => S.log.forEach(x => { if (/undefined|NaN|\[object|null\b/.test(x.t)) { const k = x.t.replace(/\d+/g, '#').slice(0, 100); bad[k] = (bad[k] || 0) + 1; } });
const traits = Object.keys(L.legend.TRAITS), chs = L.legend.CHALLENGES.map(c => c.id);
for (let i = 0; i < N; i++) {
  let S; const id = L.game.identity(); id.bg = U.pick(D.backgrounds).id;
  const ch = U.chance(.5) ? U.pick(chs) : null, c = ch && L.legend.challenge(ch); if (c && c.setup) c.setup(id);
  try { S = L.game.newLife({ id, look: L.avatar.random(id.gender), traits: [U.pick(traits), U.pick(traits)], challenge: ch }); } catch (e) { err('newLife', e); continue; }
  let gen = 0;
  for (let y = 0; y < 130; y++) {
    if (!S.alive) {
      if (gen < 1 && L.game.heirs(S).length) { try { S = L.game.continueAs(S, L.game.heirs(S)[0].id, { living: false }); gen++; continue; } catch (e) { err('continueAs', e); } }
      break;
    }
    let g = 0; while (S.pending.length && g++ < 30) { let ev; try { ev = L.events.current(S); } catch (e) { err('current ' + (S.pending[0] && S.pending[0].id), e); S.pending.shift(); continue; } if (!ev) break; stats.events[ev.id] = (stats.events[ev.id] || 0) + 1; const ok = ev.choices.filter(x => x.ok !== false); try { L.events.choose(S, U.pick(ok.length ? ok : ev.choices).i); } catch (e) { err('choose ' + ev.id, e); S.pending.shift(); } }
    if (!S.alive) continue;
    const a = S.age;
    if (a >= 18 && U.chance(.7)) { run(S, 'health.doctor'); S.cond.filter(x => x.dx).forEach(x => run(S, 'health.treat', [x.id])); if (U.chance(.4)) run(S, 'health.gym'); }
    if (U.chance(.5)) run(S, 'act.do', [U.pick(D.activities.concat(D.thrills)).id]);
    if (U.chance(.35)) run(S, 'travel.go', [U.pick(L.legend.TRIPS).id]);
    if (a >= 18 && U.chance(.2)) run(S, 'act.lottery');
    if (!S.pet && U.chance(.04)) run(S, 'pet.adopt', [U.pick(Object.keys(L.game.PETS))]);
    if (a >= 18 && !S.job && !S.edu.stage && U.chance(.6)) { const k = U.pick(Object.keys(D.career)); run(S, 'job.apply', [k]); }
    if (a >= 17 && !S.edu.stage && U.chance(.15)) run(S, 'edu.apply', [U.pick(Object.keys(D.programs)), U.pick(D.majors)]);
    if (S.job && U.chance(.5)) run(S, 'job.effort', [2]);
    if (a >= 30 && L.fin.net(S) > 5e6 && U.chance(.3)) { const LX = L.lux, au = LX.auction(S); if (au.lots[0]) run(S, 'lux.bid', [au.lots[0].lid, U.pick([0, 1])]); run(S, U.pick(['lux.trophy', 'lux.space', 'lux.give', 'lux.staff', 'lux.team', 'lux.memoir', 'lux.roster']), [U.pick([U.pick(LX.TROPHIES).id, 'sub', 'butler', 0, 1, 2])]); }
    if (a >= 22 && a <= 42 && L.people.partner(S) && U.chance(.35)) run(S, 'rel.baby');
    if (S.edu.stage && U.chance(.3)) run(S, 'edu.effort', [U.int(-1, 2)]);
    if (S.edu.stage && S.edu.stage !== 'elementary' && U.chance(.2)) run(S, 'edu.sport', [U.pick(D.sports)]);
    if (a >= 6 && U.chance(.2)) run(S, 'hoops.park');
    if (a >= 20 && !S.biz.length && U.chance(.05)) run(S, 'biz.start', [U.pick(D.biz.filter(t => t.cost < 5e5)).id, 'Bot Co', U.pick(['cash', 'loan'])]);
    S.biz.forEach(b => { ['biz.research', 'biz.scout', 'biz.staff', 'biz.market'].forEach(x => { if (U.chance(.5)) run(S, x, [b.uid]); }); if (b.offers && b.offers.length) run(S, 'biz.supplier', [b.uid, 0]); if (U.chance(.2)) run(S, 'biz.expand', [b.uid]); });
    if (a >= 14 && U.chance(.03)) run(S, 'path.join', ['music']);
    if (a >= 21 && U.chance(.3)) ['bar.drink', 'bar.flirt', 'bar.round', 'bar.pool', 'bar.karaoke'].forEach(x => { if (U.chance(.4)) run(S, x); });
    if (a >= 18 && L.people.partner(S) && U.chance(.15)) { const f = U.pick(S.people.filter(p => p.alive && ['friend', 'ex'].includes(p.role) && p.age >= 18)); if (f) run(S, 'rel.secret', [f.id]); }
    if (U.chance(.05)) { const sd = U.pick(L.people.sides(S)); if (sd) run(S, U.pick(['rel.endSide', 'rel.official']), [sd.id]); }
    if (a >= 21 && U.chance(.06) && S.cash > 200) { run(S, 'bj.sit'); for (let i = 0; i < U.int(1, 6); i++) { run(S, 'bj.deal', [U.int(10, Math.max(10, Math.min(5000, S.cash)))]); let g = 0; while (S.bj && S.bj.phase === 'play' && g++ < 12) run(S, 'bj.' + U.pick(['hit', 'stand', 'stand', 'double', 'split'])); } run(S, 'bj.leave'); }
    if (S.paths && S.paths.dealer && S.paths.dealer.on && U.chance(.2)) run(S, 'deal.auto');
    if (a >= 18 && U.chance(.08)) { const mk = L.market.get(S), lot = U.pick(['low', 'mid', 'lux']), c = U.pick(mk.cars[lot]); if (c) { S.flags.license = 1; run(S, 'mkt.car', [lot, c.lid, U.pick(['cash', 'loan'])]); } }
    if (a >= 20 && U.chance(.05)) { const mk = L.market.get(S), t = U.pick(['low', 'mid', 'lux']), x = U.pick(mk.homes[t]); if (x) run(S, 'mkt.home', [t, x.lid, U.pick(['cash', 'loan'])]); }
    if (a >= 18 && U.chance(.1)) run(S, 'rel.askOut', []);
    if (a >= 16 && U.chance(.1)) run(S, 'crime.do', [U.pick(Object.keys(D.crimes || {}))]);
    if (a >= 18 && U.chance(.05)) run(S, 'fin.invest', ['index', Math.round(Math.max(0, S.cash) * .3)]);
    if (a >= 25 && U.chance(.03)) { const po = L.pol.get(S); if (!po.camp) [3, 2, 1].some(o => !L.pol.check(S, o).length && run(S, 'pol.run', [o]).ok !== false); }
    if (a >= 8 && U.chance(.1)) run(S, 'actor.join');
    if (S.actor && S.actor.on) { const A = S.actor; A.offers.forEach(() => run(S, 'actor.offer', [0, U.chance(.8) ? 1 : 0])); A.auds.forEach((x, i) => { if (U.chance(.7)) run(S, 'actor.audition', [i, U.pick(['prep', 'improv', 'charm', 'method'])]); }); ['actor.coach', 'actor.workshop', 'actor.headshots', 'actor.press'].forEach(x => { if (U.chance(.5)) run(S, x); }); [3, 2, 1].forEach(t => run(S, 'actor.agent', [t])); }
    if (a >= 18 && a <= 35 && U.chance(.06)) run(S, 'mil.enlist', [U.pick(Object.keys(L.mil.BR)), U.chance(.3) ? 1 : 0]);
    if (a >= 21 && U.chance(.05) && S.cash > 120000) { S.crime.xp = S.crime.xp || {}; S.crime.xp.racket = Math.max(S.crime.xp.racket || 0, 40); run(S, 'path.join', ['mafia']); }
    if (S.paths && S.paths.mafia && S.paths.mafia.on && L.mob) { const m = L.mob.get(S); run(S, 'mob.racket', [U.pick(Object.keys(L.mob.RACKETS))]); run(S, 'mob.hire', [U.pick(['soldiers', 'capos', 'consig', 'lawyers']), U.int(1, 5)]); if (U.chance(.3)) run(S, 'mob.front', [U.pick(Object.keys(L.mob.FRONTS))]); run(S, 'mob.cut', [U.int(0, 2)]); ['mob.bribe', 'mob.party', 'mob.hit', 'mob.peace'].forEach(x => { if (U.chance(.4)) run(S, x); }); run(S, 'mob.launder', [U.int(1, 9e5)]); run(S, 'mob.gift', [U.int(0, 2)]); if (U.chance(.06)) run(S, 'mob.war', [U.int(0, 2)]); if (m.war) run(S, 'mob.raid', [U.int(0, 8)]); if (U.chance(.1)) run(S, 'mob.fire', ['soldiers']); }
    if (S.mil && S.mil.on) ['mil.pt', 'mil.course', 'mil.sf', 'mil.deploy'].forEach(x => { if (U.chance(.5)) run(S, x); });
    if (S.paths.dealer && S.paths.dealer.on) { const d = L.deal.get(S); run(S, 'deal.stash', [U.int(1, 5)]); run(S, 'deal.lab', [U.pick(['weed','meth','coke'])]); run(S, 'deal.hireN', ['runner', U.int(1, 10)]); run(S, 'deal.take', [U.int(0, 15)]); }
    if (a >= 16 && U.chance(.03)) run(S, 'path.join', ['dealer']);
    try { L.game.ageUp(S); } catch (e) { err('ageUp', e); S.pending = []; try { L.game.ageUp(S); } catch (e2) { break; } }
  }
  try { if (S.alive) L.health.die(S, 'old age'); L.game.finish(S); } catch (e) { err('die', e); }
  scan(S); stats.ages.push(S.age); if (S.age < 45) (stats.young = stats.young || {})[S.death ? S.death.cause : '?'] = ((stats.young || {})[S.death ? S.death.cause : '?'] || 0) + 1; stats.net.push(L.fin.net(S));
  if (S.ribbon) stats.ribbons[S.ribbon] = (stats.ribbons[S.ribbon] || 0) + 1; else err('ribbon', 'missing ribbon');
  const gd = L.legend.goalsDone(S); stats.goals += gd; if (gd === 3) stats.goalsAll++; if (S.challenge && S.challenge.done != null) stats.chall++;
}
const q = (a, f) => { a = a.slice().sort((x, y) => x - y); return a[Math.floor(a.length * f)]; };
console.log('lives', N, 'errs', Object.values(errs).reduce((x, y) => x + y, 0));
console.log('died young', JSON.stringify(stats.young));
Object.entries(errs).slice(0, 15).forEach(e => console.log('  ERR', e[1] + 'x', e[0]));
Object.entries(bad).slice(0, 10).forEach(e => console.log('  BADTEXT', e[1] + 'x', e[0]));
console.log('age p10/50/90', q(stats.ages, .1), q(stats.ages, .5), q(stats.ages, .9), '| net p10/50/90', U.short(q(stats.net, .1)), U.short(q(stats.net, .5)), U.short(q(stats.net, .9)));
console.log('avg goals', (stats.goals / N).toFixed(2), 'all three', stats.goalsAll, 'challenges beaten', stats.chall);
console.log('ribbons', JSON.stringify(Object.entries(stats.ribbons).sort((a, b) => b[1] - a[1])));
const newEv = Object.keys(L.events.lib).filter(k => !stats.events[k]); console.log('events never seen:', newEv.length, newEv.join(' '));
