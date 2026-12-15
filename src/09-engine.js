/* ===== engine: new lives, the yearly tick, achievements, death, legacy, saving ===== */
(function () {
  const U = L.U, D = L.D, P = L.people, F = L.fin;
  const G = L.game = {};
  G.identity = () => {
    const country = U.pick(Object.keys(D.countries)), pool = D.pools[D.countries[country].pool], g = U.chance(.04) ? 'n' : U.pick(['m', 'f']);
    return { first: U.pick(g === 'f' ? pool.f : g === 'm' ? pool.m : pool.m.concat(pool.f)), last: U.pick(pool.last), gender: g, country, city: U.pick(D.countries[country].cities), by: U.int(1985, 2012), month: U.int(1, 12), day: U.int(1, 28), bg: U.pick(['poor', 'working', 'working', 'middle', 'middle', 'middle', 'upper', 'rich']) };
  };
  const blank = id => ({
    v: 2, id, look: null, age: 0, year: id.by, alive: true, gen: 1, lineage: [], st: {}, karma: 0, addict: 0, hab: { diet: 1, smoke: 0, drink: 0 },
    cash: 0, credit: 650, loans: [], inv: { index: 0, stocks: 0, crypto: 0 }, life: 1, netHist: [], peak: 0, last: null, missed: 0, yr: { inc: {}, exp: {}, tax: 0 },
    edu: { stage: null, grades: 0, effort: 1, clubs: [], sport: null, degrees: [], major: null, schol: 0 }, job: null, jobHist: [], worked: 0, bestSal: 0, retired: false, pension: 0,
    people: [], home: { type: 'family' }, assets: [], biz: [], bizEq: 0, crime: { heat: 0, xp: {}, record: [], loot: 0, last: null }, prison: null, wanted: 0,
    fame: { followers: 0, acct: false, image: 50, peak: 0, deals: [] }, paths: {}, hoops: null, nba: null, cond: [], pet: null, lessons: {}, flags: {}, used: {}, seen: {}, log: [], story: [], ach: {}, pending: []
  });
  const rollStats = (S, bias) => { const w = L.wealth(S), g = (m, s) => Math.round(U.clamp(U.gauss(m, s), 5, 98)); bias = bias || {}; S.st = { happy: g(72, 10), health: g(90, 7), smarts: g(50 + w * 2 + (bias.smarts || 0), 16), looks: g(50 + (bias.looks || 0), 17), fit: g(50, 14), charm: g(50 + (bias.charm || 0), 16), grit: g(48 + (bias.grit || 0), 15), art: g(50 + (bias.art || 0), 16), luck: g(50, 20), stress: 15 }; };
  G.newLife = cfg => {
    const S = blank(cfg.id); S.look = cfg.look || null; rollStats(S);
    const fam = P.makeFamily(S), who = p => P.full(p) + ', ' + (/^[aeiou]/i.test(p.job) ? 'an ' : 'a ') + p.job.toLowerCase() + ' (age ' + p.age + ')';
    L.mark(S, 'I was born in ' + S.id.city + ', ' + S.id.country + '.');
    L.say(S, 'My mother is ' + who(fam.mom) + '.' + (fam.dad ? ' My father is ' + who(fam.dad) + '.' : ' My father is not in the picture.'));
    const sib = P.of(S, ['sibling']); if (sib.length) L.say(S, 'I have ' + U.list(sib.map(s => (s.g === 'f' ? 'a sister' : s.g === 'm' ? 'a brother' : 'a sibling') + ' named ' + s.first)) + '.');
    return S;
  };

  /* ---------- everyday activities ---------- */
  L.def('act.do', (S, id) => {
    const a = D.activities.concat(D.lessons, D.thrills).find(x => x.id === id); if (!a) return L.no('Unknown.'); if (S.age < a.min) return L.no('I am too young for that.'); if (S.prison) return L.no('Not from prison.'); if (a.need === 'license' && !S.flags.license) return L.no('I need a driver license.'); if (a.hurt && L.health.has(S, 'injury')) return L.no('I am still injured.');
    if (L.used(S, 'act' + id)) return L.no('I already did that this year.'); const c = L.price(S, a.cost); if (!L.pay(S, c, a.lesson ? 'Lessons' : 'Fun')) return L.no('That costs ' + U.money(c) + '.');
    L.use(S, 'act' + id); L.fx(S, a.fx); if (a.karma) S.karma += a.karma; if (a.meet) P.meet(S, 'social');
    if (a.lesson) { S.lessons[id] = (S.lessons[id] || 0) + 1; return L.ok(S, 'I took ' + a.name.toLowerCase() + (L.kid(S) ? '. My parents covered it.' : '.')); }
    if (a.die && U.chance(a.die)) { L.health.die(S, 'an accident while ' + (a.id === 'climb' ? 'mountain climbing' : a.name.toLowerCase())); return L.ok(S, 'Something went terribly wrong.', 'bad'); }
    if (a.hurt && U.chance(a.hurt)) { L.health.add(S, 'injury', true); L.stat(S, 'health', -8); return L.ok(S, a.name + ' went wrong. I got hurt and spent weeks recovering.', 'bad'); }
    if (a.o) { const o = U.wpick(a.o, x => x[0]); const fx = Object.assign({}, o[2]); delete fx.fans; L.fx(S, fx); if (o[2].fans) S.fame.followers += o[2].fans; return L.ok(S, o[1], o[2].happy < 0 ? 'bad' : ''); }
    return L.ok(S, a.say);
  });
  /* lottery: cheap, nearly hopeless, occasionally life-changing */
  L.def('act.lottery', S => {
    if (S.age < 18) return L.no('I must be 18.'); if (S.prison) return L.no('Not from prison.'); if ((S.used.lotto || 0) >= 5) return L.no('Five tickets a year is my limit.');
    if (!L.pay(S, 20, 'Fun')) return L.no('A ticket costs $20.'); S.used.lotto = (S.used.lotto || 0) + 1;
    const r = Math.random(), w = r < .00005 ? Math.round(U.int(20, 300) * 1e6) : r < .001 ? 50000 : r < .02 ? 500 : r < .12 ? 20 : 0;
    if (!w) return L.note('No luck this time.'); S.cash += w;
    if (w >= 1e6) { L.stat(S, 'happy', 30); S.flags.lotto = 1; L.mark(S, 'I won the lottery jackpot: ' + U.short(w) + '!', 'gold'); return L.note('JACKPOT!', 'gold'); }
    return L.ok(S, w >= 50000 ? 'I matched five numbers and won ' + U.money(w) + '!' : 'I won ' + U.money(w) + ' on a lottery ticket.', w >= 500 ? 'good' : '');
  });
  /* pets */
  G.PETS = { dog: ['Dog', 600], cat: ['Cat', 300], rabbit: ['Rabbit', 150], parrot: ['Parrot', 800], lizard: ['Lizard', 200], horse: ['Horse', 9000] };
  L.def('pet.adopt', (S, kind) => {
    const k = G.PETS[kind]; if (!k) return L.no('Unknown.'); if (S.pet) return L.no('I already have a pet.'); if (S.age < 8) return L.no('My parents said I am too young for a pet.'); if (S.prison) return L.no('Not from prison.');
    if (kind === 'horse' && S.age < 18) return L.no('A horse is a grown-up commitment.'); const c = L.price(S, k[1]); if (!L.pay(S, c, 'Pets')) return L.no('Adopting costs ' + U.money(c) + '.');
    S.pet = { name: U.pick(['Biscuit', 'Mango', 'Luna', 'Pepper', 'Ziggy', 'Waffles', 'Maple', 'Rocket', 'Nugget', 'Pickles', 'Bean', 'Shadow', 'Clover', 'Tango']), kind: k[0].toLowerCase(), age: kind === 'horse' ? 3 : 0, love: 60, hp: 90 };
    L.stat(S, 'happy', 8); L.mark(S, 'I adopted a ' + S.pet.kind + ' named ' + S.pet.name + '.', 'good'); return L.note('Meet ' + S.pet.name + '!', 'good');
  });
  L.def('pet.play', S => { const p = S.pet; if (!p) return L.no('I do not have a pet.'); if (L.used(S, 'petplay')) return L.no('Already did that this year.'); L.use(S, 'petplay'); p.love = U.clamp((p.love || 60) + U.int(6, 12)); L.fx(S, { happy: 3, stress: -5 }); return L.ok(S, U.pick(['I spent the afternoon playing with ' + p.name + '.', p.name + ' and I went on a long adventure together.', 'I taught ' + p.name + ' a new trick.'])); });
  L.def('pet.vet', S => { const p = S.pet; if (!p) return L.no('I do not have a pet.'); if (L.used(S, 'petvet')) return L.no('Already went this year.'); const c = L.price(S, p.kind === 'horse' ? 1500 : 250); if (!L.pay(S, c, 'Pets')) return L.no('A checkup costs ' + U.money(c) + '.'); L.use(S, 'petvet'); p.hp = U.clamp((p.hp || 80) + 15); return L.ok(S, 'The vet gave ' + p.name + ' a clean bill of health.', ''); });
  L.def('pet.rehome', S => { const p = S.pet; if (!p) return L.no('I do not have a pet.'); S.pet = null; L.stat(S, 'happy', -10); S.karma -= 3; return L.ok(S, 'I found ' + p.name + ' a new home. The house feels empty.', 'bad'); });
  L.def('act.license', S => { if (S.flags.license) return L.no('I already have a license.'); if (S.age < 16) return L.no('I must be 16.'); if (S.prison) return L.no('Not from prison.'); if (L.used(S, 'lic')) return L.no('I can retake the test next year.'); const c = L.price(S, 450); if (!L.pay(S, c, 'Licenses')) return L.no('The test costs ' + U.money(c) + '.'); L.use(S, 'lic'); if (U.chance(U.clamp(.5 + S.st.smarts / 200, .4, .95))) { S.flags.license = 1; L.mark(S, 'I passed my driving test.', 'good'); return L.note('Licensed!', 'good'); } return L.ok(S, 'I failed my driving test. I hit a cone. Several cones.', 'bad'); });
  L.def('act.pilot', S => { if (S.flags.pilot) return L.no('I already have a pilot license.'); if (S.age < 18) return L.no('I must be 18.'); if (S.prison) return L.no('Not from prison.'); const c = Math.round(15000 * L.col(S)); if (!L.pay(S, c, 'Licenses')) return L.no('Flight school costs ' + U.money(c) + '.'); S.flags.pilot = 1; L.mark(S, 'I earned my pilot license.', 'good'); return L.note('Cleared for takeoff.', 'good'); });
  L.def('act.casino', (S, stake) => { if (S.age < 21) return L.no('I must be 21.'); if (S.prison) return L.no('Not from prison.'); if ((S.used.casino || 0) >= 3) return L.no('Three nights at the casino is enough for one year.'); stake = Math.round(+stake || 0); if (stake < 10) return L.no('Enter a stake first.'); if (!L.pay(S, stake)) return L.no('I only have ' + U.money(S.cash) + '.'); L.use(S, 'casino'); S.addict += stake > 5000 ? 3 : 1; const r = Math.random(), lk = (S.st.luck - 50) / 800; if (r < .035 + lk) { S.cash += stake * 10; L.stat(S, 'happy', 8); return L.ok(S, 'I hit a jackpot at the casino and turned ' + U.money(stake) + ' into ' + U.money(stake * 10) + '.'); } if (r < .44 + lk) { S.cash += stake * 2; L.stat(S, 'happy', 3); return L.ok(S, 'I doubled my ' + U.money(stake) + ' at the casino.'); } L.stat(S, 'happy', -2); return L.ok(S, 'I lost ' + U.money(stake) + ' at the casino.', 'bad'); });

  /* ---------- the year ---------- */
  const MILE = { 13: 'I am a teenager now.', 16: 'I turned 16. I can learn to drive and get a part-time job.', 18: 'I turned 18. I am officially an adult.', 21: 'I turned 21.', 30: 'I turned 30. Where did my twenties go?', 40: 'I turned 40.', 50: 'I turned 50. Half a century.', 65: 'I turned 65.', 80: 'I turned 80. Everything creaks.', 100: 'I turned 100 years old.' };
  G.ageUp = S => {
    L.heal(S);
    if (!S.alive) return { dead: true }; if (S.pending.length) return { blocked: true };
    S.age++; S.year++;
    if (MILE[S.age]) L.say(S, MILE[S.age], S.age === 18 || S.age === 100 ? 'good' : '');
    L.edu.yearly(S); L.job.yearly(S); L.biz.yearly(S); L.paths.yearly(S); L.pol.yearly(S); L.fame.yearly(S); L.crime.yearly(S); P.yearly(S); L.prop.yearly(S); F.yearly(S); L.health.yearly(S);
    if (S.alive) L.events.roll(S);
    G.checkAch(S); S.used = {};
    if (!S.alive) G.finish(S);
    return {};
  };
  G.occupation = S => {
    if (S.prison) return S.prison.juv ? 'In juvenile detention' : 'Inmate'; if (S.wanted) return 'Fugitive';
    if (S.pol && S.pol.office) return L.pol.title(S); if (S.nba && S.nba.on) return 'NBA player · ' + S.nba.team; if (L.paths.on(S, 'mafia')) return 'Crime family boss'; if (L.paths.on(S, 'ufc')) return 'UFC fighter';
    if (S.job) return L.job.title(S) + (S.job.part ? ' (part-time)' : ''); if (L.paths.on(S, 'music')) return L.paths.musicRanks[S.paths.music.rank]; if (L.paths.on(S, 'dealer')) return L.paths.dealerRanks[S.paths.dealer.rank];
    if (S.biz.length) return L.biz.tier(S); if (S.edu.stage) return 'Student · ' + L.edu.name(S); if (S.retired) return 'Retired';
    return S.age < 2 ? 'Baby' : S.age < 5 ? 'Toddler' : S.age < 18 ? 'Not in school' : 'Unemployed';
  };

  /* ---------- achievements ---------- */
  const A = (id, name, desc, t) => ({ id, name, desc, t });
  G.ACH = [
    A('grad', 'Cap and Gown', 'Graduate from high school.', S => L.edu.has(S, 'hs')), A('degree', 'Scholar', "Earn a bachelor's degree.", S => L.edu.has(S, 'bach')), A('doctor', 'Top of the Class', 'Earn a law or medical degree.', S => L.edu.has(S, 'law') || L.edu.has(S, 'med')),
    A('job', 'First Paycheck', 'Get your first job.', S => !!S.job || S.jobHist.length > 0), A('boss', 'Corner Office', 'Reach the top of a career ladder.', S => S.job && S.job.lvl >= 4), A('star', 'Name in Lights', 'Reach the top of a star career.', S => S.job && S.job.lvl >= 4 && D.career[S.job.id].star),
    A('k100', 'Six Figures', 'Reach a net worth of $100,000.', S => F.net(S) >= 1e5), A('mil', 'Millionaire', 'Reach a net worth of $1 million.', S => F.net(S) >= 1e6), A('mil100', 'Nine Figures', 'Reach a net worth of $100 million.', S => F.net(S) >= 1e8), A('bil', 'Billionaire', 'Reach a net worth of $1 billion.', S => F.net(S) >= 1e9),
    A('credit', 'Perfect Credit', 'Reach a credit score of 820.', S => S.credit >= 820), A('home', 'Homeowner', 'Buy a house.', S => S.assets.some(a => a.type === 'house')), A('mansion', 'Lord of the Manor', 'Own a mansion.', S => S.assets.some(a => a.id === 'mansion')), A('jet', 'Wheels Up', 'Own a private jet.', S => S.assets.some(a => a.id === 'jet')),
    A('founder', 'Founder', 'Start a business.', S => S.flags.founder), A('tycoon', 'Tycoon', 'Own businesses worth $20 million.', S => U.sum(S.biz.map(b => b.value)) >= 2e7), A('broke', 'Rock Bottom', 'Declare bankruptcy.', S => S.flags.bankrupt),
    A('love', 'First Love', 'Start dating someone.', S => S.flags.dated), A('married', 'Tied the Knot', 'Get married.', S => S.flags.married), A('parent', 'Parent', 'Have a child.', S => S.flags.kids), A('bigfam', 'Full House', 'Have four children.', S => (S.flags.kids || 0) >= 4),
    A('throuple', "Three's Company", 'Convince your partner to bring in a third.', S => S.flags.throuple), A('romantic', 'Hopeless Romantic', 'Do 25 things with a partner.', S => (S.flags.romance || 0) >= 25), A('inked', 'Inked Together', 'Get matching tattoos.', S => S.flags.inked),
    A('crook', 'Sticky Fingers', 'Get away with $50,000 in crime.', S => S.crime.loot >= 50000), A('master', 'Criminal Mastermind', 'Reach Mastermind rank in any crime.', S => Object.keys(S.crime.xp).some(k => L.crime.skill(S, k) >= .84)), A('jail', 'Hard Time', 'Serve a prison sentence.', S => S.flags.served), A('escape', 'Great Escape', 'Break out of prison.', S => S.flags.escaped),
    A('kingpin', 'Kingpin', 'Reach the top of the drug trade.', S => S.paths.dealer && S.paths.dealer.rank >= 4), A('don', 'The Don', 'Run all three rackets at once.', S => S.paths.mafia && Object.values(S.paths.mafia.rackets).every(v => v > 0)), A('champ', 'UFC Champion', 'Win the UFC title.', S => S.paths.ufc && S.paths.ufc.belts > 0),
    A('hit', 'Hitmaker', 'Release a hit album.', S => S.paths.music && S.paths.music.hits > 0), A('virtuoso', 'Virtuoso', 'Reach 80 in every music skill.', S => S.paths.music && Object.values(S.paths.music.sk).every(v => v >= 80)),
    A('mayor', 'City Hall', 'Get elected mayor.', S => S.pol && S.pol.held[1] > 0), A('governor', 'The Governor', 'Get elected governor.', S => S.pol && S.pol.held[2] > 0), A('president', 'Commander in Chief', 'Get elected president.', S => S.pol && S.pol.held[3] > 0),
    A('nba', 'Made the League', 'Get drafted into the NBA.', S => S.nba && S.nba.yrs + (S.nba.on ? 1 : 0) > 0), A('ring', 'Champion', 'Win an NBA championship.', S => S.nba && S.nba.rings > 0), A('mvp', 'Most Valuable', 'Win NBA MVP.', S => S.nba && S.nba.mvp > 0),
    A('famous', 'Famous', 'Reach 2 million followers.', S => S.fame.followers >= 2e6), A('fit', 'Peak Condition', 'Reach 95 fitness.', S => S.st.fit >= 95), A('genius', 'Genius', 'Reach 98 smarts.', S => S.st.smarts >= 98),
    A('saint', 'Good Soul', 'Build great karma.', S => S.karma >= 60), A('old', 'Golden Years', 'Live to 90.', S => S.age >= 90), A('century', 'Centenarian', 'Live to 100.', S => S.age >= 100), A('dynasty', 'Dynasty', 'Reach the third generation of a family.', S => S.gen >= 3)
  ];
  G.checkAch = S => { G.ACH.forEach(a => { if (!S.ach[a.id]) { let ok = false; try { ok = !!a.t(S); } catch (e) { ok = false; } if (ok) { S.ach[a.id] = S.age; L.say(S, 'Achievement unlocked: ' + a.name + '.', 'gold'); if (L.hooks.toast) L.hooks.toast('Achievement: ' + a.name); const m = L.save.meta(); m.ach = m.ach || {}; m.ach[a.id] = 1; L.save.setMeta(m); } } }); };

  /* ---------- death ---------- */
  G.rating = S => { const kids = P.kids(S).length, close = S.people.filter(p => p.rel >= 60).length, net = F.net(S); return Math.round(U.clamp(8 + S.st.happy * .28 + Math.min(22, Math.log10(Math.max(1, net) + 10) * 3.2) + Math.min(10, close * 1.5) + Math.min(6, kids * 2) + Math.min(16, Object.keys(S.ach).length * 1.1) + U.clamp(S.karma / 8, -8, 8) + Math.min(10, S.age / 9))); };
  G.grade = r => r >= 90 ? 'S' : r >= 78 ? 'A' : r >= 64 ? 'B' : r >= 50 ? 'C' : r >= 36 ? 'D' : 'F';
  G.finish = S => { if (S.final) return; S.final = { rating: G.rating(S), net: F.net(S), peak: Math.max(S.peak || 0, F.net(S)) }; const m = L.save.meta(); m.lives = (m.lives || 0) + 1; m.oldest = Math.max(m.oldest || 0, S.age); m.richest = Math.max(m.richest || 0, S.final.net); L.save.setMeta(m); };

  /* ---------- legacy: carry on as a child ---------- */
  G.heirs = S => P.kids(S).filter(k => k.alive);
  G.estate = (S, living) => {
    const n = Math.max(1, G.heirs(S).length), w = L.wage(S);
    if (living) return { cash: Math.round(Math.max(0, S.cash) * .2), n };
    const gross = Math.max(0, S.cash) + F.invVal(S) - U.sum(S.loans.filter(l => !['mortgage', 'auto', 'business'].includes(l.type)).map(l => l.bal)), free = 1.5e6 * w, tax = gross > free ? Math.round((gross - free) * .3) : 0;
    return { cash: Math.max(0, Math.round((gross - tax) / n)), tax, n };
  };
  G.preview = (S, id, living) => { const hs = G.heirs(S), i = hs.findIndex(k => k.id === id), e = G.estate(S, living), k = hs[i]; return { cash: e.cash + (k && !living ? k.fund || 0 : 0), assets: living ? 0 : S.assets.filter((a, j) => j % e.n === i).length, biz: living ? 0 : S.biz.filter((b, j) => j % e.n === i).length, contacts: S.people.filter(p => p.alive && p.role === 'friend' && p.rel >= 35).slice(0, 8).length, mafia: !living && L.paths.on(S, 'mafia') }; };
  G.continueAs = (S, id, o) => {
    o = o || {}; const hs = G.heirs(S), i = hs.findIndex(k => k.id === id), kid = hs[i]; if (!kid) return null; const living = !!o.living, e = G.estate(S, living);
    const nid = { first: kid.first, last: kid.last, gender: kid.g, country: S.id.country, city: S.id.city, by: S.year - kid.age, month: U.int(1, 12), day: U.int(1, 28), bg: F.net(S) > 4e6 * L.wage(S) ? 'rich' : F.net(S) > 8e5 * L.wage(S) ? 'upper' : F.net(S) > 1e5 * L.wage(S) ? 'middle' : 'working' };
    const N = blank(nid); N.look = kid.look; N.age = kid.age; N.year = S.year; N.gen = S.gen + 1;
    N.lineage = S.lineage.concat([{ gen: S.gen, name: S.id.first + ' ' + S.id.last, age: S.age, net: F.net(S), job: G.occupation(S), alive: living }]);
    rollStats(N, { smarts: (S.st.smarts - 50) / 4, looks: (S.st.looks - 50) / 4, charm: (S.st.charm - 50) / 5, grit: (kid.raised || 0) * 2, art: (S.st.art - 50) / 5 }); N.st.happy = U.clamp(55 + kid.rel / 5 - (living ? 0 : 12));
    const a = N.age, ed = N.edu; ed.grades = Math.round(U.clamp(55 + N.st.smarts * .3)); if (a >= 5 && a < 18) ed.stage = a < 11 ? 'elementary' : a < 14 ? 'middle' : 'high'; if (a >= 18) ed.degrees.push('hs');
    const copy = (p, role, rel) => { const c = JSON.parse(JSON.stringify(p)); c.role = role; c.rel = Math.round(U.clamp(rel)); c.met = N.age; c.since = N.age; delete c.fund; delete c.wed; delete c.lives; delete c.thirdNo; N.people.push(c); return c; };
    const me = { id: U.uid(), first: S.id.first, last: S.id.last, g: S.id.gender, age: S.age, look: S.look, alive: living, died: living ? null : S.age, trait: 'Loyal', compat: 70, hp: Math.round(S.st.health), job: G.occupation(S), inc: Math.round(F.income(S)) };
    copy(me, S.id.gender === 'm' ? 'father' : 'mother', kid.rel);
    const other = S.people.find(p => p.id === kid.other) || P.partner(S); if (other && other.role !== 'child') copy(other, me.g === 'm' ? 'mother' : other.g === 'f' ? 'mother' : 'father', U.int(55, 90));
    P.kids(S).forEach(k => { if (k.id !== kid.id) copy(k, 'sibling', U.int(40, 85)); });
    S.people.forEach(p => { if (['mother', 'father'].includes(p.role)) copy(p, 'grandparent', U.int(50, 90)); else if (p.role === 'sibling') copy(p, 'relative', U.int(30, 70)); });
    S.people.filter(p => p.alive && p.role === 'friend' && p.rel >= 35).sort((x, y) => y.rel - x.rel).slice(0, 8).forEach(p => { copy(p, 'friend', p.rel * .7).inh = true; });
    S.people.filter(p => p.alive && p.role === 'enemy').slice(0, 2).forEach(p => copy(p, 'enemy', 8));
    N.cash = e.cash + (living ? 0 : kid.fund || 0); N.credit = a >= 18 ? 660 : 650;
    if (!living) {
      S.assets.forEach((x, j) => { if (j % e.n === i) { const c = JSON.parse(JSON.stringify(x)); c.home = false; N.assets.push(c); const l = S.loans.find(q => q.id === x.loan); if (l) N.loans.push(JSON.parse(JSON.stringify(l))); } });
      S.biz.forEach((b, j) => { if (j % e.n === i) N.biz.push(JSON.parse(JSON.stringify(b))); });
      N.legacy = { from: S.id.first, mafia: L.paths.on(S, 'mafia') ? JSON.parse(JSON.stringify(S.paths.mafia)) : null, royalties: S.paths.music && S.paths.music.hits ? Math.round(S.paths.music.hits * 4000 * (S.paths.music.rank + 1)) : 0 };
    } else N.legacy = { from: S.id.first };
    N.flags.refJob = S.job ? S.job.id : null; N.fame.followers = Math.round(S.fame.followers * .25); N.crime.heat = S.crime.heat * .25; N.ach = {};
    const house = N.assets.find(x => x.type === 'house'); if (a >= 18) { if (house) { house.home = true; N.home = { type: 'own', uid: house.uid }; } else if (!living) N.home = { type: 'rent', tier: 'room' }; }
    L.mark(N, living ? 'I am ' + kid.first + ' ' + kid.last + ', ' + S.id.first + "'s " + (kid.g === 'f' ? 'daughter' : kid.g === 'm' ? 'son' : 'child') + '. This is my story now.' : 'I am ' + kid.first + ' ' + kid.last + '. My ' + (me.g === 'm' ? 'father' : 'mother') + ' ' + S.id.first + ' is gone, and the family is mine to carry.', '');
    if (!living && (N.cash > 0 || N.assets.length || N.biz.length)) L.mark(N, 'I inherited ' + U.list([N.cash > 0 ? U.short(N.cash) : null, N.assets.length ? U.plural(N.assets.length, 'property', 'properties') : null, N.biz.length ? U.plural(N.biz.length, 'business', 'businesses') : null].filter(Boolean)) + (e.tax ? ', after ' + U.short(e.tax) + ' in estate tax.' : '.'), 'good');
    if (living && N.cash > 0) L.say(N, me.first + ' gave me ' + U.short(N.cash) + ' to get started.', 'good');
    G.checkAch(N); return N;
  };

  /* ---------- saving ---------- */
  const SV = L.save = { ok: true }, mem = {};
  const get = k => { try { const v = localStorage.getItem(k); return v == null ? (mem[k] || null) : v; } catch (e) { SV.ok = false; return mem[k] || null; } };
  const set = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { SV.ok = false; } };
  SV.read = slot => { try { const s = JSON.parse(get('lifelines2-' + (slot || 'auto')) || 'null'); return s && s.v === 2 && s.st ? s : null; } catch (e) { return null; } };
  SV.write = (S, slot) => { try { set('lifelines2-' + (slot || 'auto'), JSON.stringify(S)); } catch (e) { SV.ok = false; } };
  SV.clear = slot => { delete mem['lifelines2-' + (slot || 'auto')]; try { localStorage.removeItem('lifelines2-' + (slot || 'auto')); } catch (e) { SV.ok = false; } };
  SV.meta = () => { try { return JSON.parse(get('lifelines2-meta') || '{}') || {}; } catch (e) { return {}; } };
  /* transfer: pack every slot into one code that can be pasted into another copy of the game */
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
  const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const pipe = async (u8, Stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer());
  SV.exportCode = async () => {
    const pack = { auto: get('lifelines2-auto'), manual: get('lifelines2-manual'), meta: get('lifelines2-meta') }, raw = new TextEncoder().encode(JSON.stringify(pack));
    if (typeof CompressionStream === 'function') { try { return 'LL2Z.' + b64(await pipe(raw, CompressionStream)); } catch (e) {} }
    return 'LL2.' + b64(raw);
  };
  SV.importCode = async code => {
    code = String(code || '').replace(/\s+/g, ''); let raw;
    if (code.startsWith('LL2Z.')) { if (typeof DecompressionStream !== 'function') throw new Error('This browser cannot open compressed codes.'); raw = await pipe(unb64(code.slice(5)), DecompressionStream); }
    else if (code.startsWith('LL2.')) raw = unb64(code.slice(4)); else throw new Error('That is not a LifeLines save code.');
    const pack = JSON.parse(new TextDecoder().decode(raw)); if (!pack || (!pack.auto && !pack.manual && !pack.meta)) throw new Error('That code has no save in it.');
    ['auto', 'manual', 'meta'].forEach(k => { if (pack[k]) set('lifelines2-' + k, pack[k]); });
    return !!SV.read();
  };
  SV.setMeta = m => { try { set('lifelines2-meta', JSON.stringify(m)); } catch (e) { SV.ok = false; } };
})();

