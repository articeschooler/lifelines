/* ===== the family business: rackets, fronts, crew, loyalty, a city of districts, rival families and wars ===== */
(function () {
  const U = L.U, PT = L.paths, lib = L.events.lib, Ev = o => { lib[o.id] = o; }, W = (...o) => o;
  const MB = L.mob = {};
  const col = S => L.col(S), wg = S => Math.sqrt(L.wage(S));
  // rackets: base yearly revenue per level, heat per level, soldiers needed per level, respect needed to start
  MB.RACKETS = {
    protection: { name: 'Protection', desc: 'Shopkeepers pay to stay safe. Grows with every district you hold.', rev: 45000, heat: .5, men: 2, resp: 0, cost: 40000 },
    gambling: { name: 'Gambling dens', desc: 'Back-room card games and a numbers book. Steady and quiet.', rev: 70000, heat: .4, men: 2, resp: 0, cost: 60000 },
    loans: { name: 'Loan sharking', desc: 'Lend at brutal rates. Needs muscle to collect.', rev: 60000, heat: .5, men: 3, resp: 10, cost: 50000 },
    counterfeit: { name: 'Counterfeit goods', desc: 'Knockoff watches, bags and cigarettes by the truckload.', rev: 80000, heat: .6, men: 2, resp: 20, cost: 90000 },
    drugs: { name: 'Drug wholesale', desc: 'Move weight to street crews across the city. Big money, big heat.', rev: 160000, heat: 1.3, men: 3, resp: 25, cost: 150000 },
    guns: { name: 'Gun running', desc: 'Black-market weapons. Very profitable, and your own crew gets armed.', rev: 190000, heat: 1.6, men: 3, resp: 40, cost: 220000 },
    smuggling: { name: 'Port smuggling', desc: 'Run contraband through the docks. Needs a big, trusted family.', rev: 260000, heat: 1.1, men: 4, resp: 60, cost: 400000 }
  };
  MB.FRONTS = {
    restaurant: { name: 'Italian restaurant', cost: 250000, wash: 300000, heat: .08, legit: 40000 },
    club: { name: 'Nightclub', cost: 600000, wash: 800000, heat: .08, legit: 90000 },
    waste: { name: 'Waste management company', cost: 1200000, wash: 2000000, heat: .1, legit: 180000 },
    construction: { name: 'Construction company', cost: 2500000, wash: 4000000, heat: .12, legit: 350000 },
    casino: { name: 'Casino', cost: 8000000, wash: 12000000, heat: .12, legit: 900000 }
  };
  MB.CUT = [['Generous', .45, 6], ['Fair', .6, 1], ['Greedy', .8, -7]]; // my share of profit, loyalty change per year
  MB.DISTRICTS = [['Little Italy', 2], ['The Docks', 3], ['Downtown', 3], ['Chinatown', 2], ['Southside', 1], ['The Heights', 2], ['Riverfront', 1], ['Uptown', 3], ['Old Port', 2]];
  MB.NAMES = ['Moretti', 'Calderone', 'Ventresca', 'Kovac', 'Ortega', 'Delacroix', 'Sorrentino', 'Mancuso', 'Volkonsky', 'Reyes'];
  MB.TIERS = ['Street crew', 'Small crew', 'Neighborhood outfit', 'Borough outfit', 'Crime family', 'Major family', 'Syndicate', 'The Commission'];
  MB.TIER_AT = [0, 10, 20, 32, 45, 60, 75, 90];
  MB.rank = m => MB.TIER_AT.filter(v => m.respect >= v).length - 1;
  MB.tier = m => MB.TIERS[MB.rank(m)];
  MB.SCALE = [1, 1.4, 2, 3, 4.5, 7, 11, 40]; MB.boost = m => MB.SCALE[MB.rank(m)]; // demand for the family's rackets: x1 for a street crew, x40 for the Commission

  MB.get = S => {
    const m = PT.st(S, 'mafia');
    if (!m.v2) {
      const old = m.rackets || {}, lv = k => Math.min(5, old[k] || 0);
      const names = U.shuffle ? U.shuffle(MB.NAMES.slice()) : MB.NAMES.slice().sort(() => Math.random() - .5);
      const rivals = [0, 1, 2].map(i => ({ id: i, name: names[i], str: U.int(30, 60), rel: U.int(-10, 20), dead: false }));
      const owner = MB.DISTRICTS.map((d, i) => i === 0 ? 'me' : (i % 3));
      for (let i = 0; i < (m.turf || 0) && i < 4; i++) owner[i + 1] = 'me';
      Object.assign(m, { v2: 1, respect: m.respect || 10, loyalty: 70, cut: 1, soldiers: Math.max(4, m.crew || 4), capos: 0, consig: 0, lawyers: 0,
        biz: { protection: 1, gambling: 1, loans: 0, counterfeit: 0, drugs: Math.max(lv('weed'), lv('coke')), guns: lv('arms'), smuggling: 0 }, fronts: {}, dirty: 0, owner, rivals, war: null, last: null, wars: 0, wins: 0 });
    }
    return m;
  };
  const on = (S, f) => { const m = MB.get(S); if (!m.on) return L.no('I do not run a family.'); if (S.prison && !f.jail) return L.no('Not from prison. My people are running things.'); return f(m); };
  const spend = (S, m, amt) => { if (m.dirty + S.cash < amt) return false; const d = Math.min(m.dirty, amt); m.dirty -= d; S.cash -= amt - d; return true; };
  MB.mine = m => m.owner.filter(o => o === 'me').length;
  MB.turfValue = m => m.owner.reduce((t, o, i) => t + (o === 'me' ? MB.DISTRICTS[i][1] : 0), 0);
  MB.levels = m => U.sum(Object.values(m.biz));
  MB.menNeed = m => Object.keys(m.biz).reduce((t, k) => t + m.biz[k] * MB.RACKETS[k].men, 0);
  MB.caposNeed = m => Math.ceil(Object.keys(m.biz).filter(k => m.biz[k] > 0).length / 2);
  MB.eff = m => U.clamp(Math.min(1, m.soldiers / Math.max(1, MB.menNeed(m))) * (m.capos >= MB.caposNeed(m) ? 1 : .65 + .35 * m.capos / Math.max(1, MB.caposNeed(m))), .15, 1);
  MB.rev = (S, m, k) => { const r = MB.RACKETS[k], lv = m.biz[k]; if (!lv) return 0; const turf = .7 + .08 * MB.turfValue(m) * (k === 'protection' ? 1.6 : 1); return Math.round(r.rev * lv * wg(S) * turf * MB.eff(m) * MB.boost(m)); };
  MB.wages = (S, m) => Math.round((m.soldiers * 8000 + m.capos * 50000 + m.consig * 90000 + m.lawyers * 45000) * L.wage(S));
  MB.wash = m => Object.keys(m.fronts).reduce((t, k) => t + (m.fronts[k] ? MB.FRONTS[k].wash : 0), 0) * MB.boost(m);
  MB.heatCut = m => Math.max(.25, 1 - Object.keys(m.fronts).reduce((t, k) => t + (m.fronts[k] ? MB.FRONTS[k].heat : 0), 0) - m.lawyers * .1 - m.consig * .08);
  MB.power = m => Math.round(m.soldiers + m.capos * 4 + m.biz.guns * 6 + m.respect / 3 + m.loyalty / 6 + m.consig * 6);
  MB.upCost = (S, m, k) => Math.round(MB.RACKETS[k].cost * Math.pow(m.biz[k] + 1, 1.55) * col(S));
  MB.liveRivals = m => m.rivals.filter(r => !r.dead);

  /* ---------- running the business ---------- */
  L.def('mob.racket', (S, k) => on(S, m => {
    const r = MB.RACKETS[k]; if (!r) return L.no('Unknown.'); if (m.biz[k] >= 5) return L.no('That racket is as big as it gets.');
    if (m.respect < r.resp) return L.no('The other families would not allow it. I need ' + r.resp + ' respect.');
    const c = MB.upCost(S, m, k); if (!spend(S, m, c)) return L.no('That costs ' + U.money(c) + '.');
    m.biz[k]++; m.respect = U.clamp(m.respect + 1); return L.ok(S, (m.biz[k] === 1 ? 'I started ' : 'I expanded ') + r.name.toLowerCase() + ' (level ' + m.biz[k] + ').', '');
  }));
  L.def('mob.front', (S, k) => on(S, m => { const f = MB.FRONTS[k]; if (!f) return L.no('Unknown.'); if (m.fronts[k]) return L.no('I already own one.'); const c = Math.round(f.cost * col(S)); if (!spend(S, m, c)) return L.no('That costs ' + U.money(c) + '.'); m.fronts[k] = 1; L.mark(S, 'I bought a ' + f.name.toLowerCase() + ' as a front for the family.', 'good'); return L.note('Cleaner money and less heat.', 'good'); }));
  L.def('mob.hire', (S, k, n) => on(S, m => {
    n = Math.max(1, +n || 1); const C = { soldiers: [8000, 200], capos: [40000, 12], consig: [100000, 1], lawyers: [60000, 3] }[k]; if (!C) return L.no('Unknown.');
    if (k === 'capos' && m.respect < 15) return L.no('Nobody wants to be a capo in a family this small.'); if (k === 'lawyers' && m.respect < 20) return L.no('Good mob lawyers only take serious clients. I need 20 respect.'); if (k === 'consig' && m.respect < 35) return L.no('A real consigliere only advises a real family.');
    let got = 0; while (got < n && m[k] < C[1]) { const c = Math.round(C[0] * col(S)); if (!spend(S, m, c)) break; m[k]++; got++; }
    if (!got) return L.no(m[k] >= C[1] ? 'That is as many as I can use.' : 'That costs ' + U.money(Math.round(C[0] * col(S))) + '.');
    return L.ok(S, { soldiers: 'I made ' + U.plural(got, 'new soldier'), capos: 'I promoted ' + U.plural(got, 'capo') + ' to run crews', consig: 'I brought in a consigliere to advise me', lawyers: 'I put ' + U.plural(got, 'lawyer') + ' on retainer' }[k] + '.', '');
  }));
  L.def('mob.fire', (S, k) => on(S, m => { if (!m[k]) return L.no('Nobody to let go.'); m[k]--; m.loyalty = U.clamp(m.loyalty - 2); return L.note('Let go.'); }));
  L.def('mob.cut', (S, lv) => on(S, m => { if (!MB.CUT[lv]) return L.no('Unknown.'); m.cut = +lv; return L.note('I will take a ' + MB.CUT[lv][0].toLowerCase() + ' cut: ' + Math.round(MB.CUT[lv][1] * 100) + '% of the profit.'); }));
  L.def('mob.bribe', S => on(S, m => { if (L.used(S, 'mbr')) return L.no('I already paid people off this year.'); const c = Math.round(30000 * col(S) * (1 + m.respect / 40)); if (!spend(S, m, c)) return L.no('The right people cost ' + U.money(c) + '.'); L.use(S, 'mbr'); S.crime.heat *= .45; return L.ok(S, 'Envelopes went to a judge, a police captain and a city councilman.', ''); }));
  L.def('mob.launder', (S, amt) => on(S, m => { amt = Math.min(Math.round(+amt || m.dirty), m.dirty); if (amt <= 0) return L.no('There is no dirty money to clean.'); const left = MB.wash(m) * col(S) - (S.used.mwash || 0); if (left <= 0) return L.no(MB.wash(m) ? 'My fronts cannot clean any more this year.' : 'I need a front business to clean money.'); amt = Math.min(amt, left); m.dirty -= amt; S.used.mwash = (S.used.mwash || 0) + amt; S.cash += amt; L.ledger(S, 'inc', 'Laundered money', amt); return L.ok(S, 'My fronts cleaned ' + U.short(amt) + '.', 'good'); }));
  L.def('mob.party', S => on(S, m => { if (L.used(S, 'mparty')) return L.no('Once a year.'); const c = Math.round(20000 * col(S) + m.soldiers * 1500); if (!spend(S, m, c)) return L.no('A proper feast costs ' + U.money(c) + '.'); L.use(S, 'mparty'); m.loyalty = U.clamp(m.loyalty + U.int(6, 12)); return L.ok(S, 'I threw a feast for the whole family. Loyalty is up.', 'good'); }));

  /* ---------- the other families ---------- */
  MB.rival = (m, id) => m.rivals.find(r => r.id === +id && !r.dead);
  L.def('mob.gift', (S, id) => on(S, m => { const r = MB.rival(m, id); if (!r) return L.no('Unknown.'); if (L.used(S, 'mgift' + id)) return L.no('Once a year.'); const c = Math.round(25000 * col(S)); if (!spend(S, m, c)) return L.no('A respectful gift costs ' + U.money(c) + '.'); L.use(S, 'mgift' + id); r.rel = U.clamp(r.rel + U.int(8, 16), -100, 100); return L.ok(S, 'I sent the ' + r.name + ' family a generous gift.', ''); }));
  L.def('mob.war', (S, id) => on(S, m => {
    const r = MB.rival(m, id); if (!r) return L.no('Unknown.'); if (m.war) return L.no('I am already at war.'); if (MB.mine(m) < 1) return L.no('I need territory to fight from.');
    m.war = { id: r.id, yrs: 0, score: 0 }; m.wars++; r.rel = -100; m.respect = U.clamp(m.respect + 3); S.karma -= 10; S.crime.heat += 2;
    L.mark(S, 'I declared war on the ' + r.name + ' family.', 'bad'); return L.note('The family goes to war.', 'bad');
  }));
  MB.battle = (S, m, r, bonus) => { const me = MB.power(m) * (bonus || 1), them = r.str; return U.chance(U.clamp(me / (me + them), .08, .92)); };
  MB.lose = (S, m, sev) => { const s = Math.min(m.soldiers, U.int(1, 3) * sev), c = m.capos && U.chance(.25 * sev) ? 1 : 0; m.soldiers -= s; m.capos -= c; return s + c; };
  L.def('mob.raid', (S, i) => on(S, m => {
    const w = m.war; if (!w) return L.no('I am not at war.'); i = +i; const r = MB.rival(m, w.id); if (!r || m.owner[i] !== r.id) return L.no('That district is not theirs.'); if (L.used(S, 'mraid')) return L.no('My people need time before the next big move.'); L.use(S, 'mraid');
    S.crime.heat += 2; S.karma -= 5;
    if (MB.battle(S, m, r, 1 + (m.biz.guns * .04))) { m.owner[i] = 'me'; r.str = Math.max(0, r.str - U.int(6, 12)); w.score += 2; m.respect = U.clamp(m.respect + 5); const lost = MB.lose(S, m, 1); MB.check(S, m); return L.ok(S, 'We hit the ' + r.name + ' family in ' + MB.DISTRICTS[i][0] + ' and took it.' + (lost ? ' I lost ' + U.plural(lost, 'man', 'men') + '.' : ''), 'good'); }
    const lost = MB.lose(S, m, 2); w.score -= 1; m.loyalty = U.clamp(m.loyalty - 4); return L.ok(S, 'Our move on ' + MB.DISTRICTS[i][0] + ' was a bloodbath. I lost ' + U.plural(lost, 'man', 'men') + '.', 'bad');
  }));
  L.def('mob.hit', S => on(S, m => {
    const w = m.war; if (!w) return L.no('I am not at war.'); const r = MB.rival(m, w.id); if (L.used(S, 'mhit')) return L.no('One hit a year. Any more and the whole city goes up in flames.'); L.use(S, 'mhit');
    const c = Math.round(40000 * col(S)); if (!spend(S, m, c)) { S.used.mhit = 0; return L.no('A professional hit costs ' + U.money(c) + '.'); } S.crime.heat += 3; S.karma -= 12;
    if (U.chance(U.clamp(.4 + m.soldiers / 200 + m.capos * .03, .2, .8))) { r.str = Math.max(0, r.str - U.int(10, 18)); w.score += 2; m.respect = U.clamp(m.respect + 4); MB.check(S, m); return L.ok(S, 'One of the ' + r.name + ' family\'s top capos did not make it home.', 'good'); }
    if (U.chance(.35)) { m.capos = Math.max(0, m.capos - 1); return L.ok(S, 'The hit failed and they traced it back to my capo. He was found in the river.', 'bad'); }
    return L.ok(S, 'The hit failed. They know it was us.', 'bad');
  }));
  L.def('mob.peace', S => on(S, m => {
    const w = m.war; if (!w) return L.no('I am not at war.'); const r = MB.rival(m, w.id); if (L.used(S, 'mpeace')) return L.no('They will not meet again this year.'); L.use(S, 'mpeace');
    const price = Math.round(Math.max(0, 200000 - w.score * 60000) * col(S));
    if (U.chance(U.clamp(.35 + w.score * .1 + m.consig * .2 + (m.respect - 50) / 200, .1, .9))) { if (price && !spend(S, m, price)) return L.ok(S, 'They wanted ' + U.money(price) + ' to make peace. I did not have it.', 'bad'); m.war = null; r.rel = -20; L.mark(S, 'I made peace with the ' + r.name + ' family' + (price ? ' and paid ' + U.short(price) + ' in tribute.' : ' on my terms.'), price ? '' : 'good'); return L.note('The war is over.', 'good'); }
    return L.ok(S, 'The sit-down with the ' + r.name + ' family fell apart. The war goes on.', 'bad');
  }));
  MB.check = (S, m) => { m.rivals.forEach(r => { if (r.dead) return; const held = m.owner.filter(o => o === r.id).length; if (r.str <= 4 || held === 0) { r.dead = true; m.owner = m.owner.map(o => o === r.id ? 'me' : o); if (m.war && m.war.id === r.id) { m.war = null; m.wins++; } m.respect = U.clamp(m.respect + 15); S.crime.heat += 3; L.mark(S, 'The ' + r.name + ' family is finished. Their territory and rackets are mine now.', 'gold'); } }); if (!MB.liveRivals(m).length) L.mark(S, 'I control every district in the city.', 'gold'); };

  /* ---------- the year ---------- */
  MB.yearly = S => {
    const m = MB.get(S); if (!m.on) return; m.yrs++; const jail = !!S.prison, k = jail ? .4 : 1, hc = MB.heatCut(m);
    let rev = 0, heat = 0; const by = {};
    Object.keys(m.biz).forEach(id => { if (!m.biz[id]) return; const v = Math.round(MB.rev(S, m, id) * U.gauss(1, .15) * k); by[id] = v; rev += v; heat += MB.RACKETS[id].heat * m.biz[id] * .45 * hc;
      if (U.chance(Math.min(.3, .025 * m.biz[id] * MB.RACKETS[id].heat * hc * (1 + S.crime.heat / 15)))) { if (m.biz[id] > 1) m.biz[id]--; const lost = Math.round(MB.RACKETS[id].rev * .5 * col(S)); m.dirty = Math.max(0, m.dirty - lost); L.mark(S, 'Federal agents raided my ' + MB.RACKETS[id].name.toLowerCase() + ' operation.', 'bad'); S.crime.heat += 1.5; } });
    const legit = Object.keys(m.fronts).reduce((t, f) => t + (m.fronts[f] ? MB.FRONTS[f].legit : 0), 0) * wg(S);
    const wages = MB.wages(S, m), profit = rev - wages, mine = profit > 0 ? Math.round(profit * MB.CUT[m.cut][1]) : profit;
    if (mine >= 0) m.dirty += mine; else { const d = Math.min(m.dirty, -mine); m.dirty -= d; if (-mine > d) L.charge(S, -mine - d, 'Family expenses'); }
    if (legit) L.earn(S, Math.round(legit), 'Family businesses', true);
    // fronts clean what they can automatically
    const wash = Math.min(m.dirty, MB.wash(m) * col(S) - (S.used.mwash || 0)); if (wash > 0) { m.dirty -= wash; S.cash += wash; L.ledger(S, 'inc', 'Laundered money', wash); }
    m.earned += Math.max(0, mine); S.crime.loot += Math.max(0, mine); S.crime.heat += heat; if (rev) { S.crime.last = 'racket'; L.crime.learn(S, 'racket', 1); }
    m.last = { rev, wages, profit, mine, legit: Math.round(legit), by, wash: Math.max(0, wash) };
    // loyalty: the cut I take, how big the family is, whether we are winning
    m.loyalty = U.clamp(m.loyalty + MB.CUT[m.cut][2] - (profit < 0 ? 6 : 0) - (m.war ? 2 : 0) + (m.consig ? 2 : 0) - Math.max(0, MB.menNeed(m) - m.soldiers) / 10);
    { const g = (rev ? 1 : -1) + MB.mine(m) * .3; m.respect = U.clamp(m.respect + (g > 0 && m.respect >= 75 ? g * .4 : g) - (m.loyalty < 30 ? 2 : 0)); }
    S.karma -= 4; L.fx(S, { stress: 4 + (m.war ? 8 : 0) });
    L.say(S, 'The family brought in ' + U.short(rev) + '. After paying the crew, my cut was ' + U.short(Math.max(0, mine)) + '.', mine >= 0 ? '' : 'bad');
    // rivals grow, and may come for me
    MB.liveRivals(m).forEach(r => { r.str = Math.min(120, r.str + U.int(0, 4) + m.owner.filter(o => o === r.id).length * .5); r.rel = U.clamp(r.rel + (r.rel < 0 ? 2 : -1), -100, 100); });
    if (m.war) {
      const w = m.war, r = MB.rival(m, w.id); w.yrs++;
      if (r) {
        if (!MB.battle(S, m, r, .9)) { const lost = MB.lose(S, m, 1 + (w.yrs > 3 ? 1 : 0)); const mineD = m.owner.map((o, i) => o === 'me' ? i : -1).filter(i => i >= 0); if (mineD.length > 1 && U.chance(.5)) { const i = U.pick(mineD); m.owner[i] = r.id; L.mark(S, 'The ' + r.name + ' family took ' + MB.DISTRICTS[i][0] + ' from me.', 'bad'); } w.score -= 1; L.say(S, 'The war cost me ' + U.plural(lost, 'man', 'men') + ' this year.', 'bad'); }
        else { r.str = Math.max(0, r.str - U.int(3, 8)); w.score += 1; L.say(S, 'My crews held the line against the ' + r.name + ' family.', 'good'); }
        if (w.score <= -4 && MB.mine(m) <= 1) { const pay = Math.round(Math.max(0, m.dirty + S.cash) * .25); spend(S, m, pay); m.war = null; r.rel = -10; m.respect = U.clamp(m.respect - 10); L.mark(S, 'I lost the war with the ' + r.name + ' family. They let me keep my last corner, for ' + U.short(pay) + '.', 'bad'); return; }
        if (U.chance(.12 + w.yrs * .02)) S.pending.push({ id: 'mobHitOnMe', ctx: { r: r.id } });
        MB.check(S, m);
      } else m.war = null;
    } else if (!jail) {
      const angry = MB.liveRivals(m).filter(r => r.rel < -30 || (r.str > MB.power(m) * 1.5 && MB.mine(m) >= 2 && U.chance(.3)));
      if (m.yrs > 3 && angry.length && U.chance(.13)) S.pending.push({ id: 'mobWarOnMe', ctx: { r: U.pick(angry).id } });
      else if (U.chance(.12) && m.loyalty < 55) S.pending.push({ id: 'mobRat', ctx: {} });
      else if (U.chance(.1) && m.capos) S.pending.push({ id: 'mobCapo', ctx: {} });
      else if (U.chance(.08) && (m.biz.drugs || m.biz.guns || m.biz.smuggling)) S.pending.push({ id: 'mobShipment', ctx: {} });
      else if (U.chance(.07) && MB.liveRivals(m).length >= 2) S.pending.push({ id: 'mobAlliance', ctx: {} });
    }
    // a family that hates its boss falls apart
    if (m.loyalty <= 5) { m.soldiers = Math.round(m.soldiers * .6); m.capos = Math.max(0, m.capos - 1); m.loyalty = 25; L.mark(S, 'Half my crew walked out on me. Loyalty had hit rock bottom.', 'bad'); }
  };
  // a conviction hurts, but the family survives: capos run things until I get out
  MB.seize = S => { const m = MB.get(S); m.dirty = Math.round(m.dirty * .5); m.soldiers = Math.max(2, Math.round(m.soldiers * (m.capos ? .85 : .7))); const top = Object.keys(m.biz).filter(k => m.biz[k] > 1).sort((a, b) => m.biz[b] - m.biz[a])[0]; if (top) m.biz[top]--; m.respect = U.clamp(m.respect - 6); m.war = null; };

  PT.mafiaTier = m => m.v2 ? MB.tier(m) : MB.TIERS[MB.TIER_AT.filter(v => (m.respect || 0) >= v).length - 1];
  // take over the old mafia handling
  const baseYearly = PT.yearly;
  PT.yearly = S => { const m = S.paths.mafia, was = !!(m && m.on); if (was) m.on = false; try { baseYearly(S); } finally { if (was) m.on = true; } if (was) MB.yearly(S); };
  const baseBust = PT.bust;
  PT.bust = S => { const m = S.paths.mafia, r = S.crime.record[S.crime.record.length - 1], was = !!(m && m.on); if (was) m.on = false; baseBust(S); if (was) { m.on = true; if (r && r.convicted && r.crime === 'Racketeering') { MB.seize(S); L.say(S, 'The indictment gutted my organization.', 'bad'); } } };
  const lgO = L.legend; if (lgO) { const i = lgO.RIBBONS.findIndex(r => r.id === 'don'); lgO.RIBBONS.splice(i, 0, { id: 'godfather', name: 'The Godfather', desc: 'Wiped out every rival family.', test: S => S.paths.mafia && S.paths.mafia.v2 && S.paths.mafia.rivals.every(r => r.dead) }); lgO.CHALLENGES.push({ id: 'godfather', name: 'Boss of Bosses', desc: 'Destroy all three rival crime families.', test: S => S.paths.mafia && S.paths.mafia.v2 && S.paths.mafia.rivals.every(r => r.dead) }); }

  /* ---------- family events ---------- */
  const RV = (S, c) => MB.get(S).rivals.find(r => r.id === c.r) || { name: 'rival' };
  Ev({ id: 'mobWarOnMe', cat: 'Crime', dyn: true, title: 'They want a war', text: (S, c) => 'The ' + RV(S, c).name + ' family shot up one of your gambling dens. Their message is clear: they want your territory.', choices: [
    { label: 'Go to war', fx: { run: (S, c) => { const m = MB.get(S); if (!m.war) { m.war = { id: c.r, yrs: 0, score: 0 }; m.wars++; } return 'We are at war with the ' + RV(S, c).name + ' family.'; } } },
    { label: S => 'Pay them off · ' + U.short(150000 * L.col(S)), fx: { run: (S, c) => { const m = MB.get(S), p = Math.round(150000 * L.col(S)); if (!spend(S, m, p)) { m.war = { id: c.r, yrs: 0, score: 0 }; m.wars++; return 'I could not pay. It is war.'; } m.respect = U.clamp(m.respect - 8); m.loyalty = U.clamp(m.loyalty - 4); return 'I paid the ' + RV(S, c).name + ' family to back off. My crew thinks I am soft.'; } } },
    { label: 'Give up a district', if: S => MB.mine(MB.get(S)) > 1, fx: { run: (S, c) => { const m = MB.get(S), mine = m.owner.map((o, i) => o === 'me' ? i : -1).filter(i => i > 0); const i = U.pick(mine.length ? mine : [m.owner.indexOf('me')]); m.owner[i] = c.r; m.respect = U.clamp(m.respect - 5); return 'I handed ' + MB.DISTRICTS[i][0] + ' to the ' + RV(S, c).name + ' family to keep the peace.'; } } }] });
  Ev({ id: 'mobHitOnMe', cat: 'Crime', dyn: true, title: 'Ambush', text: (S, c) => 'Two cars pull up beside yours at a red light. It is a ' + RV(S, c).name + ' family hit squad.', choices: [
    { label: 'Floor it', fx: { run: S => { const m = MB.get(S); if (U.chance(Math.max(.015, .05 - m.soldiers / 600))) { L.health.die(S, 'a mob hit'); return 'They did not miss.'; } if (U.chance(.3)) { L.health.add(S, 'injury', true); L.stat(S, 'health', -18); return 'I made it out with a bullet in my shoulder.'; } return 'I got away. My hands did not stop shaking for a week.'; } } },
    { label: 'Trust your bodyguards', fx: { run: S => { const m = MB.get(S); if (m.soldiers < 6 && U.chance(.06)) { L.health.die(S, 'a mob hit'); return 'There were not enough of them.'; } m.soldiers = Math.max(0, m.soldiers - U.int(0, 2)); return 'My bodyguards held them off. Not all of them made it.'; } } }] });
  Ev({ id: 'mobRat', cat: 'Crime', dyn: true, title: 'A rat in the family', text: 'Your consigliere thinks one of your soldiers has been talking to the feds.', choices: [
    { label: 'Make him disappear', o: W([.7, 'The rat is gone. The family got the message.', { karma: -15, run: S => { const m = MB.get(S); m.soldiers = Math.max(0, m.soldiers - 1); m.loyalty = U.clamp(m.loyalty + 8); } }], [.3, 'It was the wrong man. The real rat is still out there.', { heat: 4, karma: -20, run: S => { MB.get(S).loyalty = U.clamp(MB.get(S).loyalty - 10); } }]) },
    { label: 'Feed him false information', o: W([.6, 'The feds raided an empty warehouse. The rat was exposed.', { run: S => { S.crime.heat = Math.max(0, S.crime.heat - 3); } }], [.4, 'He saw through it. The feds learned more than I wanted.', { heat: 5 }]) },
    { label: 'Ignore it', t: 'I ignored the rumors.', fx: { heat: 3 } }] });
  Ev({ id: 'mobCapo', cat: 'Crime', dyn: true, title: 'A capo wants more', text: 'Your best capo says his crew earns the most and he wants a bigger share.', choices: [
    { label: 'Give him a raise', t: 'I gave him a bigger share. He is loyal for life.', fx: { $: -40000, run: S => { MB.get(S).loyalty = U.clamp(MB.get(S).loyalty + 6); } } },
    { label: 'Remind him who the boss is', o: W([.6, 'He backed down.', { run: S => { MB.get(S).respect = U.clamp(MB.get(S).respect + 3); } }], [.4, 'He walked, and took his crew with him.', { run: S => { const m = MB.get(S); m.capos = Math.max(0, m.capos - 1); m.soldiers = Math.max(0, m.soldiers - U.int(2, 5)); } }]) }] });
  Ev({ id: 'mobShipment', cat: 'Crime', dyn: true, title: 'A shipment is hot', text: 'A big shipment is coming through the port tonight, but a dock worker says the feds are watching.', choices: [
    { label: 'Bring it in anyway', o: W([.55, 'The shipment came through clean. Biggest payday of the year.', { run: S => { const m = MB.get(S); m.dirty += Math.round(300000 * L.col(S)); } , tone: 'good' }], [.45, 'The feds seized everything and arrested three of my men.', { heat: 6, run: S => { const m = MB.get(S); m.soldiers = Math.max(0, m.soldiers - 3); } , tone: 'bad' }]) },
    { label: 'Reroute it through another port', t: 'I rerouted the shipment. It cost more, but it was safe.', fx: { run: S => { MB.get(S).dirty += Math.round(120000 * L.col(S)); } } },
    { label: 'Dump it in the ocean', t: 'I dumped the shipment. Expensive, but nobody went to prison.', fx: { run: S => { MB.get(S).loyalty = U.clamp(MB.get(S).loyalty - 3); } } }] });
  Ev({ id: 'mobAlliance', cat: 'Crime', dyn: true, title: 'An offer of alliance', text: S => { const r = MB.liveRivals(MB.get(S)); return r.length < 2 ? 'A rival family sends a bottle of wine and its regards.' : 'The ' + r[0].name + ' family proposes an alliance against the ' + r[1].name + ' family.'; }, choices: [
    { label: 'Join forces', if: S => MB.liveRivals(MB.get(S)).length >= 2, fx: { run: S => { const m = MB.get(S), r = MB.liveRivals(m); r[0].rel = 60; r[1].str = Math.max(5, r[1].str - 15); r[1].rel = -60; m.respect = U.clamp(m.respect + 4); MB.check(S, m); return 'Together we hit the ' + r[1].name + ' family hard. They are weaker now and they hate me.'; } } },
    { label: 'Stay out of it', t: 'I stayed neutral. Nobody trusts a neutral man completely.', fx: {} },
    { label: 'Warn the other family', if: S => MB.liveRivals(MB.get(S)).length >= 2, fx: { run: S => { const m = MB.get(S), r = MB.liveRivals(m); r[1].rel = 50; r[0].rel = -50; return 'I warned the ' + r[1].name + ' family. They owe me now, and the ' + r[0].name + ' family knows it.'; } } }] });
})();
