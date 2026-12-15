/* ===== the street operation: a detailed drug dealer system =====
   Buy wholesale from suppliers, store it in stash houses, sell through runners across territories,
   set prices, manage crew, launder dirty money, fight rivals and dodge raids. Abstract game economy only. */
(function () {
  const U = L.U, PT = L.paths;
  const DL = L.deal = {};
  // per-unit ("bundle") economics before cost of living
  DL.P = {
    weed: { name: 'Weed', whole: 250, street: 1000, demand: 120, heat: .012, rank: 0 },
    meth: { name: 'Meth', whole: 1100, street: 2600, demand: 26, heat: .03, rank: 1 },
    coke: { name: 'Coke', whole: 2800, street: 7200, demand: 20, heat: .035, rank: 3 }
  };
  DL.PRICE = [['Cheap', .8, 1.35], ['Fair', 1, 1], ['Premium', 1.25, .68]]; // label, price mult, demand mult
  DL.CUT = [['Pure', 1, 0], ['Stretched', 1.3, -4], ['Heavily cut', 1.6, -10]]; // label, units mult, rep per year
  DL.CREW = {
    runner: { name: 'Runners', one: 'runner', wage: 10000, desc: 'Each sells about 30 bundles a year, many more at higher ranks.' },
    muscle: { name: 'Muscle', one: 'enforcer', wage: 20000, desc: 'Protects territory from rivals and stashes from robbery.' },
    lt: { name: 'Lieutenants', one: 'lieutenant', wage: 60000, desc: 'Each runs 3 territories and keeps heat off me.' }
  };
  DL.TURF = [
    ['Riverside', 1, 1], ['Eastside', 1.3, 1.2], ['Old Market', 1.1, 1], ['Harbor', 1.6, 1.4], ['University District', 1.8, 1.1],
    ['Westgate', 1.4, 1.3], ['Uptown', 2.2, 1.6], ['Industrial Park', 1.2, .8], ['Downtown', 2.6, 2], ['Hillcrest', 2, 1.5],
    ['Lakeport (out of town)', 2.6, 1.2], ['Northfield (out of town)', 2.3, 1], ['Bayview City', 3.2, 1.5], ['Port Royale', 3, 1.6], ['Sun Valley', 2.7, 1.3], ['Capital City', 3.8, 2.3]
  ];
  DL.turfRank = i => i >= 15 ? 7 : i >= 13 ? 6 : i >= 10 ? 4 : i >= 8 ? 2 : 0; // name, demand size, police presence
  DL.RANKS = [0, 25000, 100000, 400000, 1500000, 6000000, 25000000, 90000000];
  DL.SCALE = [1, 1.5, 2.3, 3.6, 6.5, 14, 38, 120]; DL.boost = r => DL.SCALE[U.clamp(r || 0, 0, 7)]; // demand multiplier by rank: x1 at the bottom, about x8.3 as a cartel boss // yearly profit to reach each rank
  DL.STASH = 150; DL.HOME = 60;
  const col = S => L.col(S), wage = S => Math.sqrt(L.wage(S));
  DL.get = S => {
    const p = PT.st(S, 'dealer');
    if (!p.v2) {
      const old = p.sup && p.prod ? { [p.prod]: Object.assign({ price: 1, cap: 200 }, p.sup) } : {};
      Object.assign(p, { v2: 1, sups: old, inv: { weed: 0, meth: 0, coke: 0 }, price: { weed: 1, meth: 1, coke: 1 }, cut: 0, crew: { runner: 0, muscle: 0, lt: 0 }, turf: [], stash: 0, dirty: 0, rep: 40, last: null, bought: {} });
      for (let i = 0; i < Math.max(1, p.terr || 1); i++) p.turf.push({ i, rival: 0 });
    }
    p.labs = p.labs || { weed: 0, meth: 0, coke: 0 }; Object.keys(p.labs).forEach(k => { if (p.labs[k] && p.sups[k]) p.sups[k] = null; });
    if (!p.r8) { p.r8 = 1; p.rank = [0, 1, 3, 4, 6][p.rank || 0] || 0; }
    return p;
  };
  DL.cap = p => Math.round(DL.HOME + p.stash * DL.STASH * DL.boost(p.rank));
  DL.held = p => p.inv.weed + p.inv.meth + p.inv.coke;
  DL.sellCap = p => Math.round(60 + (p.crew.runner * 30 + p.crew.lt * 10) * DL.boost(p.rank));
  DL.ltNeed = p => Math.ceil(p.turf.length / 3) - 0;
  DL.whole = (S, p, k) => Math.round(DL.P[k].whole * col(S) * (p.sups[k] ? p.sups[k].price : 1));
  DL.street = (S, p, k) => Math.round(DL.P[k].street * col(S) * DL.PRICE[p.price[k]][1]);
  DL.wages = (S, p) => Math.round(Object.keys(DL.CREW).reduce((t, k) => t + DL.CREW[k].wage * p.crew[k], 0) * col(S));
  DL.net = p => 1 + .1 * Math.max(0, p.turf.length - 1); // every territory feeds the others: word of mouth, more buyers, bigger network
  DL.demand = (S, p, k) => {
    if (p.rank < DL.P[k].rank) return 0;
    const size = p.turf.reduce((t, x) => t + DL.TURF[x.i][1] * (x.rival ? .6 : 1), 0), rep = .5 + p.rep / 100;
    const ltEff = p.crew.lt >= Math.ceil(p.turf.length / 3) - 1 ? 1 : .7;
    return Math.round(DL.P[k].demand * size * rep * DL.PRICE[p.price[k]][2] * ltEff * DL.boost(p.rank) * DL.net(p));
  };
  // money: spend dirty cash first, then clean
  const spend = (S, p, amt) => { if (p.dirty + S.cash < amt) return false; const d = Math.min(p.dirty, amt); p.dirty -= d; S.cash -= amt - d; return true; };
  const on = (S, f) => { const p = DL.get(S); if (!p.on) return L.no('I am not dealing.'); if (S.prison) return L.no('Not from prison.'); return f(p); };

  /* ---- suppliers ---- */
  L.def('deal.find', (S, k) => on(S, p => {
    const d = DL.P[k]; if (!d) return L.no('Unknown.'); if (p.labs && p.labs[k]) return L.no('I make my own ' + d.name.toLowerCase() + ' now. I do not need a connect.'); if (p.rank < d.rank) return L.no('Nobody moving ' + d.name.toLowerCase() + ' deals with a ' + PT.dealerRanks[p.rank].toLowerCase() + '. I need to move up first.');
    if (L.used(S, 'dfind' + k)) return L.no('I already looked for a ' + d.name.toLowerCase() + ' connect this year.'); L.use(S, 'dfind' + k);
    const fee = Math.round(d.whole * 5 * col(S)); if (!spend(S, p, fee)) return L.no('Meeting a new connect takes ' + U.money(fee) + ' to show I am serious.');
    S.crime.heat += .4; const sk = L.crime.overall(S);
    if (!U.chance(U.clamp(.55 + sk * .3 + (S.st.charm - 50) / 200 + p.rep / 400, .15, .95))) return L.ok(S, 'I asked around for a ' + d.name.toLowerCase() + ' connect and came up empty.', 'bad');
    const NM = ['Rico', 'Shade', 'Dutch', 'Mama Z', 'Tank', 'Lefty', 'Silk', 'Junior', 'Ghost', 'Vee', 'Bishop', 'Nines'];
    p.sups[k] = { name: U.pick(NM), price: Math.round(U.clamp(U.gauss(1, .14) - sk * .08 - p.rank * .02, .6, 1.4) * 100) / 100, rel: Math.round(U.clamp(U.gauss(.85, .08), .55, .98) * 100) / 100, cap: Math.round(U.clamp(U.gauss(1, .3), .4, 2) * [400, 160, 120][['weed', 'meth', 'coke'].indexOf(k)] * DL.boost(p.rank) * (1 + p.rank * .4)), sting: Math.round(U.clamp(U.gauss(.05, .04), .005, .15) * 1000) / 1000 };
    return L.ok(S, 'I found a ' + d.name.toLowerCase() + ' connect: ' + p.sups[k].name + '.', 'good');
  }));
  L.def('deal.buy', (S, k, qty) => on(S, p => {
    const d = DL.P[k], s = p.sups[k]; if (!d) return L.no('Unknown.'); if (p.labs && p.labs[k]) return L.no('My ' + DL.LABS[k].name.toLowerCase() + ' supplies all my ' + d.name.toLowerCase() + '.'); if (!s) return L.no('I need a ' + d.name.toLowerCase() + ' supplier first.');
    qty = Math.floor(+qty || 0); if (qty <= 0) return L.no('Enter how many bundles to buy.');
    const left = s.cap - (S.used['db' + k] || 0); if (left <= 0) return L.no(s.name + ' has nothing more for me this year.');
    const room = DL.cap(p) - DL.held(p); if (room <= 0) return L.no('My stash is full. I need another stash house.');
    qty = Math.min(qty, left, room); const unit = DL.whole(S, p, k), cost = unit * qty; let fronted = 0;
    if (!spend(S, p, cost)) { const can = Math.max(0, Math.floor(Math.max(0, p.dirty + S.cash) / unit)); fronted = p.owe > 0 ? 0 : Math.min(qty - can, Math.floor(s.cap * (.15 + p.rep / 300))); if (can <= 0 && fronted <= 0) return L.no(p.owe > 0 ? s.name + ' will not front me more until I pay what I owe.' : 'I cannot afford even one bundle at ' + U.money(unit) + '.'); if (can > 0) spend(S, p, unit * can); qty = can + fronted; if (fronted) { p.owe = Math.round(fronted * unit * 1.25); p.oweTo = s.name; } }
    if (!U.chance(s.rel)) { p.inv[k] += Math.floor(qty * .5); S.used['db' + k] = (S.used['db' + k] || 0) + qty; return L.ok(S, s.name + ' shorted me. I only got half of the ' + qty + ' bundles I paid for.', 'bad'); }
    p.inv[k] += qty; S.used['db' + k] = (S.used['db' + k] || 0) + qty; S.crime.heat += qty * d.heat * .2 / DL.boost(p.rank) / (1 + p.rank * .1);
    if (U.chance(s.sting * Math.min(1, qty / 50))) { S.crime.heat += 9; L.mark(S, 'My connect ' + s.name + ' was working with the police. Investigators are on me now.', 'bad'); p.sups[k] = null; }
    return L.ok(S, 'I bought ' + qty + ' bundles of ' + d.name.toLowerCase() + (fronted ? '. ' + s.name + ' fronted me ' + fronted + ' of them, and I owe ' + U.short(p.owe) + ' by next year.' : ' for ' + U.short(unit * qty) + '.'), fronted ? 'bad' : '');
  }));
  /* ---- labs: be your own connect ---- */
  DL.LABS = {
    weed: { name: 'Grow house', rank: 2, cost: 120000, out: 260, desc: 'Grow your own. No connect, no shortages.' },
    meth: { name: 'Meth lab', rank: 3, cost: 350000, out: 110, desc: 'Cook it yourself. Dangerous, very profitable.' },
    coke: { name: 'Cocaine processing lab', rank: 5, cost: 1200000, out: 75, desc: 'Process raw paste into product. The cartel tier.' }
  };
  DL.LAB_MAX = 4; DL.LAB_UNIT = .25; // a level makes `out` bundles a year at 25% of the wholesale price
  DL.labCost = (S, p, k) => Math.round(DL.LABS[k].cost * Math.pow((p.labs[k] || 0) + 1, 1.5) * col(S));
  DL.labOut = (p, k) => Math.round(DL.LABS[k].out * (p.labs[k] || 0) * (1 + (p.labs[k] || 0) * .1) * DL.boost(p.rank));
  L.def('deal.lab', (S, k) => on(S, p => {
    const b = DL.LABS[k]; if (!b) return L.no('Unknown.'); if (p.rank < b.rank) return L.no('A ' + b.name.toLowerCase() + ' is out of reach for a ' + PT.dealerRanks[p.rank].toLowerCase() + '. I need to be a ' + PT.dealerRanks[b.rank].toLowerCase() + '.');
    if ((p.labs[k] || 0) >= DL.LAB_MAX) return L.no('It is as big as it can get without the whole country noticing.');
    const c = DL.labCost(S, p, k); if (!spend(S, p, c)) return L.no('That costs ' + U.money(c) + '.');
    p.labs[k] = (p.labs[k] || 0) + 1; S.crime.heat += 1;
    if (p.labs[k] === 1) { const old = p.sups[k]; p.sups[k] = null; L.mark(S, 'I set up my own ' + b.name.toLowerCase() + '. I am the connect now' + (old ? ', so I cut ties with ' + old.name : '') + '.', 'good'); }
    return L.ok(S, 'My ' + b.name.toLowerCase() + ' is level ' + p.labs[k] + ' and makes about ' + DL.labOut(p, k) + ' bundles a year.', 'good');
  }));
  L.def('deal.auto', S => { const p = DL.get(S); if (!p.on) return L.no('I am not dealing.'); p.auto = !p.auto; return L.note(p.auto ? 'Auto-fill is on. Every year my people restock from my connects to meet demand before the street opens.' : 'Auto-fill is off. I will buy product myself.', p.auto ? 'good' : ''); });
  L.def('deal.price', (S, k, lv) => on(S, p => { if (!DL.P[k] || !DL.PRICE[lv]) return L.no('Unknown.'); p.price[k] = +lv; return L.note(DL.P[k].name + ' is now priced ' + DL.PRICE[lv][0].toLowerCase() + '.'); }));
  L.def('deal.cut', (S, lv) => on(S, p => { if (!DL.CUT[lv]) return L.no('Unknown.'); p.cut = +lv; return L.note(lv ? 'I will stretch the product. More to sell, but customers will notice.' : 'I am selling it pure.'); }));
  /* ---- crew ---- */
  L.def('deal.hire', (S, k) => on(S, p => { const c = DL.CREW[k]; if (!c) return L.no('Unknown.'); const max = k === 'lt' ? 15 : k === 'muscle' ? 80 : 200; if (p.crew[k] >= max) return L.no('That is as many ' + c.name.toLowerCase() + ' as I can manage.'); if (k === 'lt' && p.rank < 3) return L.no('Lieutenants only work for a supplier or higher.'); p.crew[k]++; return L.note('I brought on another ' + c.one + '. ' + c.name + ': ' + p.crew[k] + '.'); }));
  L.def('deal.fire', (S, k) => on(S, p => { const c = DL.CREW[k]; if (!c || p.crew[k] <= 0) return L.no('Nobody to let go.'); p.crew[k]--; if (U.chance(.08)) S.crime.heat += 2; return L.note('I let a ' + c.one + ' go.'); }));
  /* ---- territory ---- */
  DL.takeCost = (S, p, i) => Math.round(15000 * DL.TURF[i][1] * (1 + p.turf.length * .35) * col(S));
  L.def('deal.take', (S, i) => on(S, p => {
    i = +i; if (!DL.TURF[i]) return L.no('Unknown.'); if (p.turf.some(t => t.i === i)) return L.no('That is already mine.'); if (p.rank < DL.turfRank(i)) return L.no('That market only opens up to a ' + PT.dealerRanks[DL.turfRank(i)].toLowerCase() + '.'); if (p.turf.length >= DL.maxTurf(p)) return L.no('At my rank I can only hold ' + DL.maxTurf(p) + ' territories.');
    const moves = 1 + Math.floor(p.rank * .6); if ((S.used.dtake || 0) >= moves) return L.no('My people can only take over ' + U.plural(moves, 'new territory', 'new territories') + ' a year at my rank.');
    const c = DL.takeCost(S, p, i); if (!spend(S, p, c)) return L.no('Moving in takes ' + U.money(c) + '.'); S.used.dtake = (S.used.dtake || 0) + 1;
    S.crime.heat += 1.5 * DL.TURF[i][2]; const ok = U.chance(U.clamp(.5 + p.crew.muscle * .07 + p.rep / 300, .2, .95));
    if (!ok) { S.karma -= 3; return L.ok(S, 'I tried to move into ' + DL.TURF[i][0] + ' and got pushed out. The money is gone.', 'bad'); }
    p.turf.push({ i, rival: U.chance(.35) ? 1 : 0 }); S.karma -= 4; return L.ok(S, 'I took over corners in ' + DL.TURF[i][0] + '.' + (p.turf[p.turf.length - 1].rival ? ' A rival crew is still around.' : ''), 'good');
  }));
  L.def('deal.clear', (S, i) => on(S, p => { const t = p.turf.find(x => x.i === +i); if (!t || !t.rival) return L.no('No rivals there.'); if (L.used(S, 'dclear')) return L.no('One push a year.'); L.use(S, 'dclear'); S.crime.heat += 2; S.karma -= 5; if (U.chance(U.clamp(.35 + p.crew.muscle * .1, .1, .95))) { t.rival = 0; return L.ok(S, 'My people pushed the rival crew out of ' + DL.TURF[t.i][0] + '.', 'good'); } if (p.crew.muscle) p.crew.muscle--; return L.ok(S, 'The push in ' + DL.TURF[t.i][0] + ' went badly. I lost an enforcer.', 'bad'); }));
  L.def('deal.drop', (S, i) => on(S, p => { if (!DL.TURF[+i] || !p.turf.some(x => x.i === +i)) return L.no('That is not my territory.'); if (p.turf.length <= 1) return L.no('I need somewhere to sell.'); p.turf = p.turf.filter(x => x.i !== +i); return L.note('I gave up ' + DL.TURF[+i][0] + '.'); }));
  DL.loseTurf = S => { const p = S.paths.dealer; if (!p || !p.v2 || p.turf.length <= 1) return; const t = p.turf.splice(U.int(0, p.turf.length - 1), 1)[0]; L.say(S, 'I lost ' + DL.TURF[t.i][0] + ' to a rival crew.', 'bad'); };
  /* ---- stash houses and laundering ---- */
  DL.maxTurf = p => 3 + p.rank * 2;
  DL.MAXSTASH = 30;
  DL.stashCost = (S, p) => Math.round(15000 * (1 + p.stash * .35) * col(S));
  L.def('deal.stash', (S, n) => on(S, p => { if (p.stash >= DL.MAXSTASH) return L.no(DL.MAXSTASH + ' stash houses is the most one operation can run.'); n = Math.max(1, Math.min(+n || 1, DL.MAXSTASH - p.stash)); let got = 0; while (got < n) { const c = DL.stashCost(S, p); if (!spend(S, p, c)) break; p.stash++; got++; } if (!got) return L.no('A stash house costs ' + U.money(DL.stashCost(S, p)) + '.'); return L.ok(S, 'I set up ' + (got > 1 ? got + ' new stash houses' : 'stash house number ' + p.stash) + '. Storage is now ' + DL.cap(p) + ' bundles.', ''); }));
  L.def('deal.hireN', (S, k, n) => { let r; for (let i = 0; i < (+n || 1); i++) { r = L.run(S, 'deal.hire', [k]); if (!r || r.ok === false) break; } return r; });
  DL.laundry = S => { const p = S.paths.dealer || {}; return Math.round(250000 * col(S) * Math.pow(DL.boost(p.rank), 1.3) * (1 + (p.stash || 0) * .05) + U.sum(S.biz.map(b => b.value)) * .5); };
  DL.fee = S => S.biz.length ? 0 : .35; // my own business cleans it for free; the yearly cap still limits how much
  L.def('deal.launder', (S, amt) => on(S, p => {
    amt = Math.round(+amt || 0); if (amt <= 0) return L.no('Enter an amount to clean.'); amt = Math.min(amt, p.dirty); if (amt <= 0) return L.no('I have no dirty money.');
    const left = DL.laundry(S) - (S.used.dlaund || 0); if (left <= 0) return L.no('I cannot clean any more this year without drawing attention.'); amt = Math.min(amt, left);
    const fee = DL.fee(S), clean = Math.round(amt * (1 - fee)); p.dirty -= amt; S.used.dlaund = (S.used.dlaund || 0) + amt; S.cash += clean; L.ledger(S, 'inc', 'Laundered money', clean);
    return L.ok(S, (S.biz.length ? 'I ran ' + U.short(amt) + ' through my own business books. No fee, every dollar came out clean.' : 'I cleaned ' + U.short(amt) + ' through a launderer and kept ' + U.short(clean) + '.'), 'good');
  }));
  L.def('deal.laylow', S => on(S, p => { if (L.used(S, 'dlay')) return L.no('I am already laying low this year.'); L.use(S, 'dlay'); return L.ok(S, 'I decided to lay low for the rest of the year.', ''); }));
  L.def('deal.bribe', S => on(S, p => { if (L.used(S, 'dbr')) return L.no('I already paid someone off this year.'); L.use(S, 'dbr'); const c = Math.round(4000 * (p.rank + 1) * col(S)); if (!spend(S, p, c)) { S.used.dbr = 0; return L.no('That takes ' + U.money(c) + '.'); } S.crime.heat *= .55; return L.ok(S, 'I paid a cop to look the other way.', ''); }));

  /* ---- the year on the street ---- */
  DL.yearly = S => {
    const p = DL.get(S); if (!p.on || S.prison) return; p.yrs++;
    const lay = !!S.used.dlay, cut = DL.CUT[p.cut], cap = Math.round(DL.sellCap(p) * (lay ? .3 : 1)), out = { sold: {}, rev: 0, units: 0 };
    let capLeft = cap;
    // auto-fill: top every drug up to this year's demand from my connects, using only money I have (no fronting)
    if (p.auto && !lay) { out.auto = 0; let sell = DL.sellCap(p); ['coke', 'meth', 'weed'].forEach(k => { const s = p.sups[k]; if (!s) return; const dem = Math.min(DL.demand(S, p, k), sell); sell -= dem; const lab = p.labs[k] ? DL.labOut(p, k) : 0, want = Math.max(0, dem - p.inv[k] - lab), unit = DL.whole(S, p, k), afford = Math.floor(Math.max(0, p.dirty + S.cash) / Math.max(1, unit)), left = s.cap - (S.used['db' + k] || 0), room = Math.max(0, DL.cap(p) - DL.held(p)), n = Math.min(want, afford, left, room); if (n > 0) { const r = L.run(S, 'deal.buy', [k, n]); if (r && r.ok !== false) out.auto += n; } }); if (out.auto) L.say(S, 'My people restocked ' + out.auto + ' bundles from my connects to meet demand.'); }
    // labs produce first; what will not fit in the stash is sold wholesale to other crews
    out.lab = 0; out.whole = 0; out.labCost = 0;
    Object.keys(DL.LABS).forEach(k => { const lv = p.labs[k] || 0; if (!lv) return;
      const made = Math.round(DL.labOut(p, k) * (lay ? .5 : 1) * U.gauss(1, .1)), unit = Math.round(DL.P[k].whole * col(S) * DL.LAB_UNIT), room = Math.max(0, DL.cap(p) - DL.held(p)), keep = Math.min(made, room), extra = made - keep;
      p.inv[k] += keep; out.lab += made; out.labCost += made * unit;
      const ws = Math.round(extra * unit * 1.1); out.whole += ws; // overflow goes wholesale at a 10% markup on what it cost to make
      S.crime.heat += made * DL.P[k].heat * .12 / DL.boost(p.rank);
      if (U.chance(Math.min(.25, .025 * lv * (1 + S.crime.heat / 12) * Math.max(.5, 1 - p.crew.lt * .05)))) { p.labs[k] = Math.max(0, lv - 2); S.crime.heat += 5; L.mark(S, 'The DEA raided my ' + DL.LABS[k].name.toLowerCase() + ' and tore it apart.', 'bad'); }
    });
    ['coke', 'meth', 'weed'].forEach(k => {
      const have = Math.floor(p.inv[k] * cut[1]), dem = Math.round(DL.demand(S, p, k) * (lay ? .3 : 1)), n = Math.max(0, Math.min(have, dem, capLeft));
      capLeft -= n; const used = Math.ceil(n / cut[1]); p.inv[k] = Math.max(0, p.inv[k] - used);
      const r = Math.round(n * DL.street(S, p, k) * U.gauss(1, .08)); out.sold[k] = n; out.rev += r; out.units += n; S.crime.heat += n * DL.P[k].heat / DL.boost(p.rank) / (1 + p.rank * .1) * (lay ? .3 : 1) * Math.max(.4, 1 - p.crew.lt * .15) * (1 + p.turf.reduce((t, x) => t + DL.TURF[x.i][2] - 1, 0) / Math.max(1, p.turf.length));
    });
    out.rev += out.whole;
    let wages = DL.wages(S, p) + out.labCost; const pot = p.dirty + out.rev + Math.max(0, S.cash);
    if (wages > pot) { const lost = []; ['lt', 'muscle', 'runner'].forEach(k => { while (p.crew[k] > 0 && DL.wages(S, p) > pot) { p.crew[k]--; lost.push(k); } }); wages = DL.wages(S, p) + out.labCost; if (lost.length) L.say(S, 'I could not make payroll. ' + U.plural(lost.length, 'member', 'members') + ' of my crew walked.', 'bad'); }
    const cost = Math.min(wages, p.dirty + out.rev); p.dirty += out.rev - cost; if (wages > cost) S.cash -= wages - cost;
    out.wages = wages; out.profit = out.rev - wages; p.earned += Math.max(0, out.profit); S.crime.loot += Math.max(0, out.rev);
    p.rep = U.clamp(p.rep + (out.units > 0 ? 3 + Math.min(4, out.units / 60) : -3) + cut[2] + (p.price.coke === 0 || p.price.meth === 0 || p.price.weed === 0 ? 1 : 0) - (capLeft === 0 && out.units < Object.values(p.inv).reduce((a, b) => a + b, 0) ? 0 : 0));
    if (lay) S.crime.heat *= .5; else S.crime.last = 'dealing';
    L.crime.learn(S, 'dealing', lay ? .3 : 1 + Math.min(2, out.units / 150)); L.fx(S, { stress: lay ? 1 : 3 + p.turf.length }); S.karma -= lay ? 1 : 2 + Math.min(6, out.units / 60);
    if (p.dirty > 300000 * col(S) * DL.boost(p.rank)) S.crime.heat += .5;
    p.last = out;
    // fronted product gets paid back out of this year's money, with interest
    if (p.owe > 0) { const pay = Math.min(p.owe, Math.max(0, p.dirty) + Math.max(0, S.cash)), d0 = Math.min(p.dirty, pay); p.dirty -= d0; S.cash -= pay - d0; p.owe -= pay;
      if (p.owe > 0) { L.mark(S, (p.oweTo || 'My connect') + ' sent people to collect the ' + U.short(p.owe) + ' I still owed. It got ugly.', 'bad'); L.stat(S, 'health', -15); L.stat(S, 'happy', -10); p.rep = Math.max(0, p.rep - 15); p.inv = { weed: 0, meth: 0, coke: 0 }; p.owe = 0; Object.keys(p.sups).forEach(k => { if (p.sups[k] && p.sups[k].name === p.oweTo) p.sups[k] = null; }); }
      else L.say(S, 'I paid ' + (p.oweTo || 'my connect') + ' back in full.'); }
    L.say(S, out.units ? 'The street moved ' + out.units + ' bundles (' + ['coke', 'meth', 'weed'].filter(k => out.sold[k]).map(k => out.sold[k] + ' ' + k).join(', ') + ') for ' + U.short(out.rev) + ' in dirty money' + (out.whole ? ' (' + U.short(out.whole) + ' of it wholesale to other crews)' : '') + (wages ? ', minus ' + U.short(wages) + ' in crew pay and lab costs' : '') + '.' : 'I had nothing to sell this year.', out.units ? '' : 'bad');
    // rank follows the money
    const target = DL.RANKS.filter(v => out.profit >= v * col(S)).length - 1;
    if (!lay && target > p.rank) { const was = DL.boost(p.rank); p.rank++; Object.keys(p.sups).forEach(k => { if (p.sups[k]) p.sups[k].cap = Math.round(p.sups[k].cap * DL.boost(p.rank) / was * (1 + p.rank * .4) / (1 + (p.rank - 1) * .4)); }); L.mark(S, 'The money is talking. I am a ' + PT.dealerRanks[p.rank].toLowerCase() + ' now.', 'good'); }
    // stash raids: more stash houses spread the risk, muscle and lieutenants help
    if (!lay && DL.held(p) > 0 && U.chance(Math.min(.35, S.crime.heat * .018 * Math.max(.4, 1 - p.crew.lt * .12)))) {
      const share = p.stash ? 1 / (p.stash + 1) : 1; let lost = 0; ['weed', 'meth', 'coke'].forEach(k => { const n = Math.ceil(p.inv[k] * share); p.inv[k] -= n; lost += n; });
      const seized = Math.round(p.dirty * share * .5); p.dirty -= seized; S.crime.heat += 2; L.mark(S, 'Police raided ' + (p.stash ? 'one of my stash houses' : 'my place') + ' and seized ' + lost + ' bundles and ' + U.short(seized) + ' in cash.', 'bad');
    }
    // robbery by rivals if nobody is guarding
    if (!lay && DL.held(p) > 20 && U.chance(Math.max(0, .12 - p.crew.muscle * .025))) { const k = U.pick(['weed', 'meth', 'coke'].filter(x => p.inv[x] > 0)); const n = Math.ceil(p.inv[k] * .4); p.inv[k] -= n; L.say(S, 'Someone robbed my stash and walked off with ' + n + ' bundles of ' + k + '.', 'bad'); }
    // rivals creep into territory
    p.turf.forEach(t => { if (!t.rival && U.chance(Math.max(.02, .1 - p.crew.muscle * .015))) { t.rival = 1; L.say(S, 'A rival crew started selling in ' + DL.TURF[t.i][0] + '.', 'bad'); } });
    const contested = p.turf.filter(t => t.rival).length; if (contested && p.crew.muscle < contested && U.chance(.2)) DL.loseTurf(S);
    // street events
    if (!lay && out.units > 20) { if (U.chance(.12)) L.events.queue(S, 'dealBulk', { k: U.pick(['weed', 'meth', 'coke'].filter(x => p.inv[x] >= 10) .concat(['weed'])) }); else if (p.crew.runner && U.chance(.1)) L.events.queue(S, 'dealRunner', {}); else if (U.chance(.06 + p.rank * .02)) L.events.queue(S, 'rivalCrew', {}); }
  };
  // when convicted, the operation is seized
  // when convicted, police seize the product and some of the money, but the operation survives: my lieutenants keep it alive until I get out
  DL.seize = S => { const p = S.paths.dealer; if (!p || !p.v2) return; const keep = p.crew.lt ? .75 : .5; p.inv = { weed: 0, meth: 0, coke: 0 }; p.dirty = Math.round(p.dirty * .5); p.stash = Math.max(0, p.stash - Math.ceil(p.stash * .25)); Object.keys(p.crew).forEach(k => { p.crew[k] = Math.round(p.crew[k] * (k === 'lt' ? 1 : keep)); }); p.turf = p.turf.slice(0, Math.max(1, Math.ceil(p.turf.length * keep))); p.rep = Math.max(10, p.rep - 10); if (p.rank > 0) p.rank--; };
})();

