/* ===== the late game: an auction house, trophy purchases, pro sports teams, space travel, philanthropy,
   household staff, a memoir, and the events that come with great wealth and old age ===== */
(function () {
  const U = L.U, P = L.people, PR = L.prop, lib = L.events.lib, Ev = o => { lib[o.id] = o; }, W = (...o) => o, LX = L.lux = {};
  const net = S => L.fin.net(S), fame = S => (S.fame && S.fame.followers) || 0, col = S => L.col(S);
  const buyAsset = (S, it) => PR.purchase(S, Object.assign({ keep: 1, cond: 100 }, it), 'cash');

  /* ---------- auction house ---------- */
  const ARTISTS = ['Mirela Voss', 'Tomas Halvorsen', 'Ines Okafor', 'Julien Mercier', 'Hana Takeda', 'Rafael Quintero', 'Elsa Brandt', 'Kofi Mensah', 'Lucia Ferrante', 'Anders Lund'];
  LX.KINDS = {
    art: { name: 'Painting', art: 'painting', vol: .18, appr: .06, lo: 40000, hi: 60e6, make: () => 'A ' + U.pick(['abstract', 'portrait', 'landscape', 'still life', 'triptych', 'cityscape', 'seascape']) + ' by ' + U.pick(ARTISTS) },
    sculpt: { name: 'Sculpture', art: 'sculpt', vol: .15, appr: .05, lo: 60000, hi: 25e6, make: () => 'A ' + U.pick(['bronze figure', 'marble bust', 'steel installation', 'glass form']) + ' by ' + U.pick(ARTISTS) },
    watch: { name: 'Watch', art: 'chrono', vol: .08, appr: .045, lo: 80000, hi: 30e6, make: () => U.pick(['Rolex Daytona "Paul Newman"', 'Patek Philippe Nautilus', 'Audemars Piguet Royal Oak', 'Patek Philippe Grandmaster Chime', 'Richard Mille tourbillon', 'Vacheron Constantin minute repeater']) },
    wine: { name: 'Wine', art: 'wine', vol: .07, appr: .07, lo: 15000, hi: 900000, make: () => U.pick(['A case of 1982 Bordeaux first growth', 'A case of 1945 Burgundy grand cru', 'A vertical of Napa cult cabernet', 'A magnum of 1961 Bordeaux', 'A case of 1990 Champagne prestige cuvée']) },
    memo: { name: 'Memorabilia', art: 'jersey', vol: .12, appr: .05, lo: 20000, hi: 12e6, make: () => U.pick(['A game-worn championship jersey', 'A signed rookie card', 'A record-breaking home-run ball', 'A championship ring from a legendary team', 'A signed guitar from a stadium tour', 'The original script of a classic film']) },
    coin: { name: 'Rare coin', art: 'coin', vol: .06, appr: .04, lo: 50000, hi: 15e6, make: () => U.pick(['An 1804 silver dollar', 'A double eagle gold coin', 'An ancient Roman gold aureus', 'A flowing hair silver dollar', 'A Byzantine gold solidus']) },
    fossil: { name: 'Fossil', art: 'fossil', vol: .1, appr: .05, lo: 200000, hi: 35e6, make: () => U.pick(['A complete raptor skeleton', 'A pair of mammoth tusks', 'A triceratops skull', 'A tyrannosaur tooth set', 'A fossilized sea monster']) },
    gem: { name: 'Gemstone', art: 'gem', vol: .08, appr: .04, lo: 120000, hi: 50e6, make: () => U.pick(['A 12-carat pink diamond', 'A Burmese ruby', 'A Colombian emerald', 'A blue sapphire necklace', 'A flawless 30-carat diamond']) }
  };
  LX.lot = S => { const k = U.pick(Object.keys(LX.KINDS)), K = LX.KINDS[k], est = Math.round(Math.exp(Math.log(K.lo) + Math.random() * (Math.log(K.hi) - Math.log(K.lo))) / 1000) * 1000; return { lid: U.uid(), k, name: K.make(), est }; };
  LX.auction = S => { if (!S.auction || S.auction.year !== S.year) S.auction = { year: S.year, lots: Array.from({ length: 9 }, () => LX.lot(S)).sort((a, b) => a.est - b.est) }; return S.auction; };
  L.def('lux.bid', (S, lid, max) => {
    if (S.age < 18) return L.no('Auction houses only take bids from adults.'); if (S.prison) return L.no('Not from prison.');
    const au = LX.auction(S), lot = au.lots.find(x => x.lid === lid); if (!lot) return L.no('That lot already sold.');
    const K = LX.KINDS[lot.k], war = U.chance(.35), hammer = Math.round(lot.est * (war ? U.gauss(1.45, .2) : U.gauss(1.03, .08)) / 1000) * 1000, cap = max ? Infinity : lot.est * 1.25;
    if (hammer > cap) { au.lots = au.lots.filter(x => x !== lot); return L.ok(S, 'A bidding war broke out for ' + lot.name.replace(/^A /, 'a ').replace(/^An /, 'an ') + '. It went for ' + U.short(hammer) + ', past my limit.', 'bad'); }
    if (S.cash < hammer) return L.no('The hammer fell at ' + U.money(hammer) + '. I do not have that much cash.');
    const r = buyAsset(S, { id: 'collect', type: 'collect', name: lot.name.replace(/^(A|An|The) /, ''), price: hammer, appr: K.appr, up: .004, art: K.art, meta: { kind: K.name } });
    if (r.ok !== false) { const a = S.assets[S.assets.length - 1]; a.vol = K.vol; a.meta = { kind: K.name }; au.lots = au.lots.filter(x => x !== lot); if (war) L.say(S, 'I won a bidding war at the auction.', ''); }
    return r;
  });
  LX.collection = S => U.sum(S.assets.filter(a => a.type === 'collect').map(a => a.value));

  /* ---------- trophy purchases ---------- */
  LX.TROPHIES = [
    { id: 'vineyard', name: 'Napa vineyard estate', type: 'estate', price: 12e6, appr: .035, up: .015, art: 'vineyard', inc: .045, desc: 'Rows of vines, a winery and your own label. Earns money every year.' },
    { id: 'cay', name: 'Private island in the Bahamas', type: 'island', price: 18e6, appr: .04, up: .02, art: 'island', desc: 'White sand, a villa and nobody else.' },
    { id: 'atoll', name: 'South Pacific atoll', type: 'island', price: 48e6, appr: .04, up: .022, art: 'island', desc: 'A ring of islands with a lagoon and an airstrip.' },
    { id: 'castle', name: 'Mediterranean island with a castle', type: 'island', price: 95e6, appr: .045, up: .02, art: 'island', desc: 'A medieval castle on its own island.' },
    { id: 'superyacht', name: 'Superyacht', type: 'boat', price: 180e6, appr: -.04, up: .08, art: 'yacht', desc: 'A helipad, a submarine and forty crew.' },
    { id: 'tower', name: 'Downtown skyscraper', type: 'tower', price: 650e6, appr: .035, up: .012, art: 'tower', inc: .055, desc: 'Sixty floors of offices. Tenants pay you rent every year.' }
  ];
  L.def('lux.trophy', (S, id) => {
    const t = LX.TROPHIES.find(x => x.id === id); if (!t) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be an adult.'); if (S.prison) return L.no('Not from prison.');
    if (S.assets.some(a => a.lux === id)) return L.no('I already own one.');
    const r = buyAsset(S, { id: 'lux', type: t.type, name: t.name, price: Math.round(t.price * (t.type === 'island' || t.type === 'estate' ? 1 : col(S))), appr: t.appr, up: t.up, art: t.art });
    if (r.ok !== false) { const a = S.assets[S.assets.length - 1]; a.lux = id; if (t.inc) a.inc = t.inc; L.stat(S, 'happy', 8); }
    return r;
  });

  /* ---------- pro sports teams ---------- */
  LX.TEAMS = [['Coastal FC', 'soccer', 8e8], ['Northside Wolves', 'hockey', 1.1e9], ['Bay City Mariners', 'baseball', 2.2e9], ['Desert Suns', 'basketball', 2.4e9], ['Harbor City Hawks', 'basketball', 2.9e9], ['Lakeshore Comets', 'basketball', 3.6e9], ['River Valley Rhinos', 'football', 4.5e9], ['Capital Kings', 'football', 6e9]];
  L.def('lux.team', (S, i) => {
    const t = LX.TEAMS[+i]; if (!t) return L.no('Unknown.'); if (S.assets.some(a => a.type === 'team')) return L.no('League rules allow one team per owner.'); if (S.age < 21) return L.no('The league will not approve an owner this young.');
    const r = buyAsset(S, { id: 'team', type: 'team', name: t[0] + ' (' + t[1] + ')', price: Math.round(t[2]), appr: .07, up: 0, art: 'stadium' });
    if (r.ok !== false) { const a = S.assets[S.assets.length - 1]; a.team = { league: t[1], titles: 0, spend: 0 }; S.fame.followers += 500000; L.mark(S, 'I bought the ' + t[0] + '. The league approved me as the new owner.', 'gold'); }
    return r;
  });
  L.def('lux.roster', S => { const a = S.assets.find(x => x.type === 'team'); if (!a) return L.no('I do not own a team.'); if (L.used(S, 'roster')) return L.no('The roster is set for this season.'); const c = Math.round(a.value * .03); if (!L.pay(S, c, 'Sports team')) return L.no('Signing stars costs about ' + U.money(c) + ' this season.'); L.use(S, 'roster'); a.team.spend = 1; return L.ok(S, 'I spent ' + U.short(c) + ' signing star players. The fans are buzzing.', 'good'); });

  /* ---------- space ---------- */
  LX.SPACE = [['sub', 'Suborbital flight', 450000, 'Four minutes of weightlessness at the edge of space.'], ['orbit', 'Orbital stay', 55e6, 'Ten days on a private space station.'], ['moon', 'Lunar flyby', 250e6, 'Around the Moon and home again.']];
  L.def('lux.space', (S, k) => {
    const t = LX.SPACE.find(x => x[0] === k); if (!t) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be an adult.'); if (S.prison) return L.no('Not from prison.');
    S.space = S.space || {}; if (S.space[k]) return L.no('I have already done that.'); if (S.st.health < 40 || S.age > 85) return L.no('The flight doctors would not clear me.');
    if (!L.pay(S, t[2], 'Space travel')) return L.no('A seat costs ' + U.money(t[2]) + '.');
    S.space[k] = S.year; L.stat(S, 'happy', 20); S.fame.followers += k === 'moon' ? 3e6 : k === 'orbit' ? 800000 : 150000;
    L.mark(S, { sub: 'I flew to the edge of space and floated for four minutes, looking down at the curve of the Earth.', orbit: 'I spent ten days in orbit, circling the Earth every ninety minutes.', moon: 'I flew around the Moon and saw the Earth rise over its horizon.' }[k], 'gold');
    return L.note('Life changing.', 'good');
  });

  /* ---------- philanthropy ---------- */
  LX.GIVE = [['Local food bank', 10000, 3], ['Children\'s hospital', 1e6, 8], ['Scholarship fund', 10e6, 12], ['A building at a university', 50e6, 18], ['A hospital wing', 120e6, 22], ['A foundation to cure a disease', 1e9, 35]];
  L.def('lux.give', (S, i) => {
    const g = LX.GIVE[+i]; if (!g) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be an adult.'); if (+i >= 3 && L.used(S, 'bigGift')) return L.no('One major gift a year.');
    const c = Math.round(g[1] * (+i < 3 ? col(S) : 1)); if (!L.pay(S, c, 'Charity')) return L.no('That gift is ' + U.money(c) + '.'); if (+i >= 3) L.use(S, 'bigGift');
    S.given = (S.given || 0) + c; S.karma += g[2]; S.fame.image = U.clamp((S.fame.image || 50) + g[2] / 4); L.stat(S, 'happy', Math.min(10, 2 + g[2] / 4));
    if (+i >= 3) { const nm = S.id.last + (+i === 3 ? ' Hall' : +i === 4 ? ' Wing' : ' Foundation'); (S.named = S.named || []).push(nm); S.fame.followers += 100000; L.mark(S, 'I gave ' + U.short(c) + '. Now there is a ' + nm + ' with my name on it.', 'gold'); }
    else L.mark(S, 'I donated ' + U.money(c) + ' to ' + g[0].toLowerCase().replace(/^a /, 'a ') + '.', 'good');
    return L.note('Generous.', 'good');
  });

  /* ---------- household staff ---------- */
  LX.STAFF = [['butler', 'Butler', 90000, 'Runs the house. Less stress every year.'], ['chef', 'Private chef', 120000, 'Healthy meals every day.'], ['trainer', 'Personal trainer', 80000, 'Better fitness and health.'], ['driver', 'Chauffeur', 70000, 'Never drive yourself again.'], ['doctor', 'Concierge doctor', 250000, 'Catches illness early. Helps you live longer.'], ['guard', 'Security team', 450000, 'Keeps kidnappers and stalkers away.']];
  L.def('lux.staff', (S, k) => { const t = LX.STAFF.find(x => x[0] === k); if (!t) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be an adult.'); S.staff = S.staff || {}; if (S.staff[k]) { delete S.staff[k]; return L.note('I let my ' + t[1].toLowerCase() + ' go.'); } S.staff[k] = 1; return L.ok(S, 'I hired a ' + t[1].toLowerCase() + ' for ' + U.money(Math.round(t[2] * L.wage(S))) + ' a year.', ''); });
  LX.staffCost = S => U.sum(Object.keys(S.staff || {}).map(k => (LX.STAFF.find(x => x[0] === k) || [0, 0, 0])[2] * L.wage(S)));

  /* ---------- memoir ---------- */
  LX.canMemoir = S => S.age >= 35 && !S.memoir && (fame(S) >= 50000 || net(S) >= 1e7 || (S.pol && S.pol.held && S.pol.held.some(x => x)));
  L.def('lux.memoir', S => {
    if (!LX.canMemoir(S)) return L.no(S.memoir ? 'I already wrote my memoir.' : 'Publishers only want memoirs from famous or very successful people over 35.');
    const adv = Math.round(Math.min(2.5e7, 60000 + fame(S) * .9 + Math.sqrt(Math.max(0, net(S))) * 40) * col(S) / 1000) * 1000, best = U.chance(U.clamp(.15 + Math.log10(fame(S) + 1) / 12 + (S.st.smarts - 50) / 200, .05, .85));
    S.memoir = { y: S.year, best }; L.earn(S, adv, 'Book deal', true); S.fame.followers += best ? 300000 : 40000;
    L.mark(S, 'I published my memoir for a ' + U.short(adv) + ' advance.' + (best ? ' It hit number one on the bestseller list.' : ''), best ? 'gold' : 'good');
    if (best) L.earn(S, Math.round(adv * .6), 'Book royalties', true); return L.note('My story is out there now.', 'good');
  });

  /* ---------- every year ---------- */
  const baseYear = PR.yearly;
  PR.yearly = S => {
    baseYear(S);
    S.assets.forEach(a => {
      if (a.vol) { a.cond = 100; a.value = Math.max(Math.round(a.price * .05), Math.round(a.value * Math.exp(U.gauss(0, a.vol)))); }
      if (a.inc) L.earn(S, Math.round(a.value * a.inc * U.gauss(1, .15)), a.type === 'tower' ? 'Rent from tenants' : 'Wine sales', true);
      if (a.type === 'island') L.stat(S, 'happy', 2);
      if (a.type === 'team') {
        a.cond = 100; a.value = Math.round(a.value * (1 + U.gauss(.02, .07))); L.earn(S, Math.round(a.value * U.gauss(.02, .015)), 'Team profits', true);
        const odds = (a.team.spend ? .14 : .045) * (a.team.league === 'soccer' ? .8 : 1); a.team.spend = 0;
        if (U.chance(odds)) { a.team.titles++; a.value = Math.round(a.value * 1.12); S.fame.followers += 1e6; L.stat(S, 'happy', 15); L.mark(S, 'My ' + a.name.replace(/ \(.*/, '') + ' won the championship! I lifted the trophy on the field.', 'gold'); }
      }
    });
    // staff
    const st = S.staff || {}, cost = LX.staffCost(S);
    if (cost > 0) { L.charge(S, Math.round(cost), 'Household staff'); if (st.butler) L.fx(S, { stress: -6, happy: 2 }); if (st.chef) L.stat(S, 'health', 2); if (st.trainer) { L.stat(S, 'health', 2); L.stat(S, 'fit', 2); } if (st.doctor) { L.stat(S, 'health', 3); if (S.health && S.health.conds && S.health.conds.length && U.chance(.25)) L.say(S, 'My concierge doctor caught a problem early.', 'good'); } }
    // late-game events
    if (S.age >= 21 && !S.prison) {
      const rich = net(S);
      if (rich > 5e7 && !st.guard && U.chance(.04)) S.pending.push({ id: 'kidnap', ctx: {} });
      else if (rich > 2e7 && !P.partner(S) && U.chance(.06)) S.pending.push({ id: 'goldDigger', ctx: {} });
      else if (rich > 1e7 && U.chance(.07)) S.pending.push({ id: 'gala', ctx: {} });
      else if (S.assets.some(a => a.type === 'collect' && a.value > 1e6) && U.chance(.06)) S.pending.push({ id: U.chance(.5) ? 'museumLoan' : 'forgery', ctx: { a: U.pick(S.assets.filter(a => a.type === 'collect' && a.value > 1e6)).uid } });
    }
    if (S.age >= 40 && S.age <= 70 && S.age % 10 === 0 && U.chance(.6)) S.pending.push({ id: 'reunion', ctx: {} });
    if (S.age >= 70 && P.kids(S).filter(k => k.alive && k.age >= 18).length >= 2 && net(S) > 1e6 && U.chance(.08)) S.pending.push({ id: 'heirFight', ctx: {} });
  };

  /* ---------- events ---------- */
  Ev({ id: 'kidnap', cat: 'Crime', title: 'Kidnapped', dyn: true, text: 'Masked men grabbed you outside a restaurant and are holding you for ransom. They want ' + '10 million.',
    choices: [
      { label: 'Pay the ransom', fx: { run: S => { const c = Math.min(Math.max(0, S.cash), 1e7); S.cash -= c; L.stat(S, 'happy', -10); L.stat(S, 'stress', 15); return 'My family paid ' + U.short(c) + '. I was released, shaken but alive. I need a security team.'; } } },
      { label: 'Try to escape', o: W([.55, 'I slipped my restraints and ran. I made it to a gas station and called the police.', { st: { happy: 5 }, fans: .05 }], [.45, 'They caught me trying to escape. I was badly beaten before the police raid freed me.', { st: { health: -30 }, cond: 'injury', tone: 'bad' }]) },
      { label: 'Wait for the police', o: W([.7, 'A police tactical team stormed the building and freed me.', {}], [.3, 'The rescue went wrong and I was shot.', { st: { health: -40 }, cond: 'injury', tone: 'bad' }]) }] });
  Ev({ id: 'goldDigger', cat: 'Love', title: 'A whirlwind romance', dyn: true, text: 'Someone stunning has been showering you with attention since they found out how rich you are.',
    choices: [
      { label: 'Fall for it', fx: { run: S => { const p = P.add(S, { age: U.int(Math.max(18, S.age - 30), Math.max(19, S.age - 8)), rel: 60, role: 'partner', looks: 90 }); p.since = S.age; p.digger = 1; return 'I started dating ' + P.full(p) + '. My friends have concerns.'; } } },
      { label: 'Ask for a prenup on date one', t: 'They left before dessert. Problem solved.', fx: {} },
      { label: 'Ignore them', t: 'I am not that easy to fool.', fx: {} }] });
  Ev({ id: 'gala', cat: 'Social', title: 'Charity gala', dyn: true, text: 'You are the guest of honor at a black-tie charity gala. The auctioneer looks your way.',
    choices: [
      { label: 'Bid big on the auction', fx: { run: S => { const c = Math.round(Math.min(Math.max(0, S.cash) * .02, 5e6)); S.cash -= c; S.given = (S.given || 0) + c; S.karma += 6; S.fame.image = U.clamp((S.fame.image || 50) + 4); return 'I won the auction with a ' + U.short(c) + ' bid. The room gave me a standing ovation.'; } } },
      { label: 'Give a speech', t: 'My speech raised millions from the other guests.', fx: { karma: 4, fans: .02 } },
      { label: 'Network with billionaires', o: W([.5, 'A conversation at the bar turned into a great investment tip.', { $: 250000, tone: 'good' }], [.5, 'I spent the night talking to bores.', {}]) }] });
  const AS = (S, c) => S.assets.find(a => a.uid === c.a) || { name: 'a piece', value: 0 };
  Ev({ id: 'museumLoan', cat: 'Social', title: 'A museum calls', dyn: true, text: (S, c) => 'A major museum wants to borrow ' + AS(S, c).name + ' for a big exhibition.',
    choices: [{ label: 'Lend it to them', t: 'My piece was the star of the exhibition. Its value went up.', fx: { run: (S, c) => { const a = AS(S, c); a.value = Math.round(a.value * 1.12); S.fame.image = U.clamp((S.fame.image || 50) + 4); } } }, { label: 'Keep it at home', t: 'Some things are not for sharing.', fx: {} }] });
  Ev({ id: 'forgery', cat: 'Money', title: 'A question of authenticity', dyn: true, text: (S, c) => 'An expert claims ' + AS(S, c).name + ' might be a forgery.',
    choices: [
      { label: 'Pay for a full authentication', o: W([.75, 'The experts confirmed it is genuine. The publicity even raised its value.', { $: -50000, run: (S, c) => { const a = AS(S, c); a.value = Math.round(a.value * 1.05); } }], [.25, 'It is a forgery. It is worth almost nothing now.', { $: -50000, tone: 'bad', run: (S, c) => { const a = AS(S, c); a.value = Math.round(a.value * .03); a.vol = .02; } }]) },
      { label: 'Sell it quickly before word spreads', fx: { run: (S, c) => { const a = AS(S, c); if (!a.uid) return 'It was already gone.'; const v = Math.round(a.value * .7); S.cash += v; S.assets = S.assets.filter(x => x !== a); return 'I sold it for ' + U.short(v) + ' before the rumor got out.'; } } }] });
  Ev({ id: 'reunion', cat: 'Social', title: 'Class reunion', dyn: true, text: S => 'Your ' + (S.age - 18) + '-year high school reunion is this weekend.',
    choices: [
      { label: 'Show up and show off', fx: { run: S => { const r = net(S); if (r > 5e6) { L.stat(S, 'happy', 8); return 'Everyone wanted to know my story. My old bully asked me for a job.'; } L.stat(S, 'happy', 3); return 'It was fun catching up, even if everyone looked older than me.'; } } },
      { label: 'Reconnect with an old crush', o: W([.5, 'We talked all night. We are going to stay in touch.', { run: S => { P.add(S, { age: S.age + U.int(-1, 1), rel: 62 }); } }], [.5, 'They did not remember me at all.', { st: { happy: -3 } }]) },
      { label: 'Skip it', t: 'Some things are better left in the past.', fx: {} }] });
  Ev({ id: 'heirFight', cat: 'Family', title: 'Family feud', dyn: true, text: 'Your grown children are arguing about who will inherit what. Dinners have become battlegrounds.',
    choices: [
      { label: 'Split everything equally', t: 'Equal shares. Nobody is thrilled, but nobody can complain.', fx: { run: S => { P.kids(S).forEach(k => P.bump(k, 4)); } } },
      { label: 'Favor the one who visits most', fx: { run: S => { const ks = P.kids(S).filter(k => k.alive).sort((a, b) => b.rel - a.rel); if (ks[0]) P.bump(ks[0], 12); ks.slice(1).forEach(k => P.bump(k, -12)); return (ks[0] ? ks[0].first : 'One of them') + ' is thrilled. The others stopped calling.'; } } },
      { label: 'Leave it all to charity', fx: { run: S => { S.karma += 10; P.kids(S).forEach(k => P.bump(k, -15)); S.willCharity = 1; return 'I told them it is going to charity. They were furious.'; } } }] });

  /* ---------- ribbons and goals ---------- */
  const LG = L.legend; if (LG) {
    const end = LG.RIBBONS.length - 1;
    LG.RIBBONS.splice(end, 0,
      { id: 'astronaut', name: 'The Astronaut', desc: 'Went to space.', test: S => !!(S.space && (S.space.orbit || S.space.moon)) },
      { id: 'owner', name: 'The Owner', desc: 'Owned a championship team.', test: S => S.assets.some(a => a.type === 'team' && a.team && a.team.titles > 0) },
      { id: 'giver', name: 'The Philanthropist', desc: 'Gave away over $100 million.', test: S => (S.given || 0) >= 1e8 },
      { id: 'collector', name: 'The Collector', desc: 'Built a $100 million collection.', test: S => LX.collection(S) >= 1e8 },
      { id: 'author', name: 'The Bestseller', desc: 'Wrote a bestselling memoir.', test: S => !!(S.memoir && S.memoir.best) });
    LG.GOALS.push({ id: 'space', text: 'Travel to space', test: S => !!(S.space && Object.keys(S.space).length), w: S => .6 },
      { id: 'team', text: 'Own a professional sports team', test: S => S.assets.some(a => a.type === 'team'), w: S => .4 },
      { id: 'give', text: 'Give $1 million to charity', test: S => (S.given || 0) >= 1e6, w: S => .6 },
      { id: 'island', text: 'Own a private island', test: S => S.assets.some(a => a.type === 'island'), w: S => .5 },
      { id: 'memoir', text: 'Write a bestselling memoir', test: S => !!(S.memoir && S.memoir.best), w: S => .4 });
  }
})();
