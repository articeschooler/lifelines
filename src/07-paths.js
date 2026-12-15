/* ===== special careers: dealer, mafia, UFC, music, and the road to the NBA ===== */
(function () {
  const U = L.U, D = L.D, F = L.fin;
  const PT = L.paths = {};
  PT.DEFS = {
    dealer: { name: 'Drug dealer', tag: 'Crime', blurb: 'Fast money on the street. The heat never lets up.' },
    mafia: { name: 'Mafia owner', tag: 'Crime', blurb: 'Run a crime family with crooked businesses: weed, coke and black-market arms.' },
    ufc: { name: 'UFC fighter', tag: 'Sport', blurb: 'Train, fight and climb to a title shot. Your chin will not last forever.' },
    music: { name: 'Music artist', tag: 'Fame', blurb: 'Write songs, play shows, record albums and tour.' },
    biz: { name: 'Business owner', tag: 'Money', blurb: 'Build companies, raise money from investors and grow an empire.' }
  };
  PT.fresh = id => ({
    dealer: { on: false, rank: 0, terr: 1, mode: 1, yrs: 0, earned: 0, prod: null, sup: null },
    mafia: { on: false, respect: 10, crew: 4, turf: 0, rackets: { weed: 0, coke: 0, arms: 0 }, yrs: 0, earned: 0 },
    ufc: { on: false, rank: 0, w: 0, l: 0, ko: 0, belts: 0, skill: 40, chin: 72, streak: 0, retired: false, earned: 0 },
    music: { on: false, rank: 0, genre: 'Pop', songs: 0, albums: 0, hits: 0, label: false, idle: 0, act: 0, earned: 0, sk: { write: 10, vocals: 10, prod: 10, stage: 10 } }
  })[id];
  PT.st = (S, id) => S.paths[id] || (S.paths[id] = PT.fresh(id));
  PT.on = (S, id) => !!(S.paths[id] && S.paths[id].on);
  /* product tiers: more risk, more reward. Coke costs the most to get into and pays the most */
  PT.DRUGS = {
    weed: { name: 'Weed', pay: 1, heat: .6, buy: 2000, find: .75, sting: .04, minRank: 0, desc: 'Lowest risk. Steady, small money.' },
    meth: { name: 'Meth', pay: 2.1, heat: 1.5, buy: 15000, find: .55, sting: .08, minRank: 1, desc: 'Big money, big heat. Dangerous crowd.' },
    coke: { name: 'Coke', pay: 3.2, heat: 1.9, buy: 45000, find: .4, sting: .1, minRank: 2, desc: 'Most expensive to get into. Pays the most, draws the most attention.' }
  };
  PT.dfix = p => { if (p.prod === undefined) { p.prod = 'weed'; p.sup = p.on ? { name: 'An old connect', cut: 1, rel: .85, sting: .03 } : null; } return p; };
  PT.dealerRanks = ['Corner runner', 'Street dealer', 'Plug', 'Supplier', 'Distributor', 'Trafficker', 'Kingpin', 'Cartel boss']; PT.dealerPay = [9000, 28000, 60000, 90000, 300000, 600000, 1100000, 2500000];
  PT.ufcRanks = ['Amateur', 'Prospect', 'Contender', 'Top five', 'Champion']; PT.ufcPurse = [3000, 25000, 120000, 600000, 2500000];
  PT.musicRanks = ['Bedroom artist', 'Local act', 'Signed artist', 'Chart topper', 'Global superstar']; PT.genres = ['Pop', 'Hip-hop', 'Rock', 'EDM', 'Country', 'Indie', 'R&B'];
  PT.musicSkills = { write: ['Songwriting', 'Songwriting workshop'], vocals: ['Vocals', 'Vocal coach'], prod: ['Production', 'Production course'], stage: ['Stage presence', 'Stage rehearsals'] };
  PT.rackets = {
    weed: { name: 'Cannabis grow operation', cost: 40000, rev: 60000, heat: .5, raid: .03, need: () => null },
    coke: { name: 'Cocaine distribution network', cost: 150000, rev: 190000, heat: 1.2, raid: .05, need: m => m.respect < 25 ? 'Needs 25 respect.' : m.crew < 6 ? 'Needs 6 soldiers.' : null },
    arms: { name: 'Black-market arms dealing', cost: 400000, rev: 480000, heat: 2, raid: .07, need: m => m.respect < 50 ? 'Needs 50 respect.' : m.crew < 12 ? 'Needs 12 soldiers.' : null }
  };
  PT.mafiaTier = m => m.respect < 25 ? 'Small crew' : m.respect < 50 ? 'Neighborhood outfit' : m.respect < 75 ? 'Crime family' : 'Syndicate';
  PT.fronts = S => Math.min(4, S.biz.length); PT.heatCut = S => 1 - PT.fronts(S) * .12;
  PT.upCost = (S, id) => Math.round(PT.rackets[id].cost * Math.pow(PT.st(S, 'mafia').rackets[id] + 1, 1.6) * L.col(S));
  PT.racketRev = (S, id) => { const m = PT.st(S, 'mafia'), n = U.sum(Object.values(m.rackets)); return Math.round(PT.rackets[id].rev * m.rackets[id] * Math.sqrt(L.wage(S)) * Math.min(1, m.crew / Math.max(1, n * 2.5)) * (.8 + m.respect / 250)); };
  PT.wages = S => Math.round(PT.st(S, 'mafia').crew * 9000 * L.wage(S));
  PT.musicQ = m => Math.round(m.sk.write * .35 + m.sk.vocals * .25 + m.sk.prod * .3 + m.sk.stage * .1);
  PT.trainCost = (S, m) => L.price(S, [150, 1200, 7000, 35000, 120000][m.rank]);
  const grow = (m, k, n) => { m.sk[k] = Math.round(U.clamp(m.sk[k] + n * (1 - m.sk[k] / 130))); };
  PT.ufcPower = (S, u) => Math.round(u.skill * .6 + S.st.fit * .25 + u.chin * .15); PT.ufcOpp = u => 44 + u.rank * 9 + u.streak * 1.5;
  PT.check = (S, id) => {
    const why = [], st = S.st, ls = S.lessons || {}; let chance = 100;
    if (S.prison) why.push('I am in prison.');
    if (id === 'dealer') { if (S.age < 16) why.push('Must be 16 or older.'); chance = Math.round(U.clamp(45 + (st.charm - 50) * .6 + L.crime.overall(S) * 40, 20, 95)); }
    else if (id === 'mafia') { if (S.age < 21) why.push('Must be 21 or older.'); const d = S.paths.dealer; if (!(S.legacy && S.legacy.mafia) && !(d && d.rank >= 2) && L.crime.overall(S) < .35) why.push('Nobody will follow me yet. I need a street reputation: reach Supplier as a dealer, or build serious crime skill.'); }
    else if (id === 'ufc') { if (S.age < 18) why.push('Must be 18 or older.'); if (S.age > 34) why.push('Too old to start fighting.'); if (st.fit < 55) why.push('Needs fitness 55+.'); if (st.health < 55) why.push('Needs health 55+.'); if (L.health.has(S, 'injury')) why.push('I am injured.'); if (S.paths.ufc && S.paths.ufc.retired) why.push('I retired from fighting.'); chance = Math.round(U.clamp(40 + (st.fit - 55) * 1.1 + st.grit / 5 + (ls.martial || 0) * 5, 15, 95)); }
    else if (id === 'music') { const lo = (ls.music || 0) >= 2 ? 10 : 12, cr = Math.max(15, 30 - (ls.music || 0) * 4); if (S.age < lo) why.push('Must be ' + lo + ' or older.'); if (st.art < cr) why.push('Needs creativity ' + cr + '+.'); }
    else if (id === 'biz') { if (S.age < 18) why.push('Must be 18 or older.'); }
    if (PT.on(S, id)) why.push('Already doing this.');
    return { ok: !why.length, why, chance };
  };
  L.def('path.join', (S, id, arg) => {
    const k = PT.check(S, id); if (!k.ok) return L.no(k.why[0]); if (L.used(S, 'join' + id)) return L.no('I already tried this year.');
    if (k.chance < 100) { L.use(S, 'join' + id); if (!U.chance(k.chance / 100)) return L.ok(S, id === 'ufc' ? 'I tried out at a fight gym. They told me to come back when I am ready.' : 'I tried to get in with a local crew. They did not trust me.', 'bad'); }
    const p = PT.st(S, id), ls = S.lessons || {}, st = S.st;
    if (id === 'dealer') { Object.assign(p, PT.fresh('dealer'), { on: true }); L.mark(S, 'I started dealing drugs. First I need a supplier.', 'bad'); }
    if (id === 'mafia') {
      const lg = S.legacy && S.legacy.mafia;
      if (lg) { Object.assign(p, PT.fresh('mafia'), { on: true, respect: Math.round(lg.respect * .6), crew: Math.max(4, Math.round(lg.crew * .6)), turf: lg.turf || 0 }); p.rackets = Object.assign({ weed: 0, coke: 0, arms: 0 }, lg.rackets); S.legacy.mafia = null; L.mark(S, 'I took over the family business. The old soldiers kissed my ring.', 'bad'); }
      else { const c = Math.round(100000 * L.col(S)); if (!L.pay(S, c, 'Crime family')) return L.no('Founding a family takes ' + U.money(c) + ' in seed money.'); Object.assign(p, PT.fresh('mafia'), { on: true }); L.mark(S, 'I founded my own crime family.', 'bad'); }
    }
    if (id === 'ufc') { Object.assign(p, PT.fresh('ufc'), { on: true, skill: Math.round(U.clamp(36 + (ls.martial || 0) * 4 + st.grit / 10, 30, 70)) }); L.mark(S, 'I turned pro as a mixed martial artist.', 'good'); }
    if (id === 'music') { const c = v => Math.round(U.clamp(v, 5, 60)); Object.assign(p, PT.fresh('music'), { on: true, genre: PT.genres.includes(arg) ? arg : 'Pop', sk: { write: c(8 + st.art / 5 + (ls.music || 0) * 4), vocals: c(8 + st.charm / 8 + (ls.music || 0) * 5), prod: c(5 + st.smarts / 10 + (ls.music || 0) * 2 + (ls.coding || 0) * 3), stage: c(6 + st.charm / 7 + (ls.acting || 0) * 4 + (ls.dance || 0) * 3) } }); L.mark(S, 'I started making ' + p.genre + ' music.', 'good'); }
    return L.note(id === 'music' ? 'I am an artist now.' : id === 'ufc' ? 'Welcome to the cage.' : 'I am in.', 'good');
  });
  L.def('path.quit', (S, id) => { const p = S.paths[id]; if (!p || !p.on) return L.no('Not active.'); p.on = false; if (id === 'ufc') p.retired = true; L.mark(S, { dealer: 'I got out of the drug game.', mafia: 'I dissolved my crime family.', ufc: 'I retired from fighting with a record of ' + p.w + '-' + p.l + '.', music: 'I stepped away from music.' }[id], ''); return L.note('Done.'); });
  const once = (S, k) => { if (L.used(S, k)) return false; L.use(S, k); return true; };
  L.def('path.do', (S, id, a, arg) => {
    const p = S.paths[id]; if (!p || !p.on) return L.no('Not active.'); if (S.prison) return L.no('Not from prison.');
    if (id === 'dealer') {
      PT.dfix(p);
      if (a === 'find') {
        const d = PT.DRUGS[arg]; if (!d) return L.no('Unknown.'); if (p.rank < d.minRank) return L.no('Nobody moving ' + d.name.toLowerCase() + ' will deal with a ' + PT.dealerRanks[p.rank].toLowerCase() + '. I need to move up first.');
        if (!once(S, 'dfind')) return L.no('I already went looking for a connect this year.'); const c = Math.round(d.buy * L.col(S)); if (!L.pay(S, c)) { S.used.dfind = 0; return L.no('Getting in with a ' + d.name.toLowerCase() + ' supplier takes ' + U.money(c) + ' up front.'); }
        S.crime.heat += d.heat; const sk = L.crime.overall(S);
        if (!U.chance(U.clamp(d.find + sk * .3 + (S.st.charm - 50) / 200, .1, .95))) return L.ok(S, 'I asked around for a ' + d.name.toLowerCase() + ' connect and came up empty. The money is gone.', 'bad');
        const NM = ['Rico', 'Shade', 'Dutch', 'Mama Z', 'Tank', 'Lefty', 'Silk', 'Junior', 'Ghost', 'Vee'];
        p.prod = arg; p.sup = { name: U.pick(NM), cut: Math.round(U.clamp(U.gauss(1, .15) + sk * .1, .7, 1.35) * 100) / 100, rel: Math.round(U.clamp(U.gauss(.82, .1), .5, .97) * 100) / 100, sting: Math.round(d.sting * U.clamp(U.gauss(1, .5), .2, 2.5) * 1000) / 1000 };
        return L.ok(S, 'I found a ' + d.name.toLowerCase() + ' supplier who goes by ' + p.sup.name + '.', '');
      }
      if (a === 'laylow') { if (!once(S, 'dlay')) return L.no('I am already laying low this year.'); return L.ok(S, 'I decided to lay low for the rest of the year.', ''); }
      if (a === 'mode') { p.mode = arg; return L.note(['I am laying low.', 'I am moving steady weight.', 'I am hustling hard.'][arg]); }
      if (a === 'bribe') { if (!once(S, 'dbr')) return L.no('I already paid someone off this year.'); const c = Math.round(3000 * (p.rank + 1) * L.col(S)); if (!L.pay(S, c)) { S.used.dbr = 0; return L.no('That takes ' + U.money(c) + '.'); } S.crime.heat *= .5; return L.ok(S, 'I paid an officer to look the other way.', ''); }
      if (a === 'expand') { if (p.terr >= 5) return L.no('My territory is as big as it gets.'); if (!once(S, 'dex')) return L.no('I already pushed into new blocks this year.'); const c = Math.round(8000 * p.terr * p.terr * L.col(S)); if (!L.pay(S, c)) { S.used.dex = 0; return L.no('Expanding takes ' + U.money(c) + '.'); } p.terr++; S.crime.heat += 1.5; if (U.chance(.3)) L.events.queue(S, 'rivalCrew', {}); return L.ok(S, 'I took over new corners. Territory ' + p.terr + ' of 5.', ''); }
    }
    if (id === 'mafia') {
      if (a === 'racket') { const r = PT.rackets[arg]; if (!r) return L.no('Unknown.'); if (p.rackets[arg] >= 5) return L.no('That operation is maxed out.'); const n = r.need(p); if (n) return L.no(n); const c = PT.upCost(S, arg); if (!L.pay(S, c)) return L.no('That costs ' + U.money(c) + '.'); p.rackets[arg]++; p.respect = U.clamp(p.respect + 3); return L.ok(S, (p.rackets[arg] === 1 ? 'I set up a ' : 'I expanded my ') + r.name.toLowerCase() + ' (level ' + p.rackets[arg] + ').', ''); }
      if (a === 'recruit') { if (p.crew >= 60) return L.no('My crew is big enough.'); const c = Math.round(4000 * L.col(S)); if (!L.pay(S, c)) return L.no('Recruiting costs ' + U.money(c) + '.'); p.crew += 2; return L.ok(S, 'I brought two new soldiers into the family.', ''); }
      if (a === 'bribe') { if (!once(S, 'mbr')) return L.no('I already paid officials this year.'); const c = Math.round(25000 * L.col(S) * (1 + p.respect / 50)); if (!L.pay(S, c)) { S.used.mbr = 0; return L.no('The right people cost ' + U.money(c) + '.'); } S.crime.heat *= .4; return L.ok(S, 'Envelopes went out to a judge and two captains.', ''); }
      if (a === 'sitdown') { if (!once(S, 'msd')) return L.no('I already held a sit-down this year.'); const c = Math.round(6000 * L.col(S)); if (!L.pay(S, c)) { S.used.msd = 0; return L.no('A proper sit-down costs ' + U.money(c) + '.'); } p.respect = U.clamp(p.respect + U.int(4, 8)); return L.ok(S, 'I hosted a sit-down with the other families. Respect was paid.', ''); }
      if (a === 'rival') { if (!once(S, 'mhit')) return L.no('One war a year is plenty.'); S.karma -= 15; if (U.chance(U.clamp(.35 + p.crew / 60 + p.respect / 300, .2, .85))) { p.turf++; p.respect = U.clamp(p.respect + U.int(6, 12)); S.crime.heat += 3; return L.ok(S, 'My crew moved on a rival outfit and took their turf.', ''); } p.crew = Math.max(2, p.crew - U.int(2, 5)); p.respect = U.clamp(p.respect - 6); S.crime.heat += 4; return L.ok(S, 'The move on a rival crew went badly. I lost good people.', 'bad'); }
    }
    if (id === 'ufc') {
      if (a === 'camp') { if (!once(S, 'ucamp')) return L.no('One camp a year.'); const c = Math.round(2500 * (p.rank + 1) * L.col(S)); if (!L.pay(S, c, 'Training')) { S.used.ucamp = 0; return L.no('Camp costs ' + U.money(c) + '.'); } p.skill = U.clamp(p.skill + U.int(4, 7)); L.fx(S, { fit: 5 }); return L.ok(S, 'I finished a brutal training camp. Skill ' + p.skill + '.', ''); }
      if (a === 'fight') {
        if ((S.used.ufights || 0) >= 2) return L.no('Two fights a year is the limit.'); if (L.health.has(S, 'injury')) return L.no('I cannot fight injured.'); S.used.ufights = (S.used.ufights || 0) + 1;
        const title = p.rank === 3 && p.streak >= 2, pw = PT.ufcPower(S, p) + (L.used(S, 'ucamp') ? 4 : 0), win = U.chance(U.clamp(.5 + (pw - PT.ufcOpp(p) - (title ? 6 : 0)) / 70, .08, .92));
        const purse = U.round(PT.ufcPurse[p.rank] * (title ? 1.6 : 1) * (win ? 1.5 : 1) * U.gauss(1, .15) * Math.sqrt(L.wage(S)), 50); L.earn(S, Math.round(purse * .85), 'Fight purses', true); p.earned += purse; S.fame.followers += Math.round(Math.min(400000, purse * .2));
        if (win) { p.w++; p.streak++; const ko = U.chance(.45); if (ko) p.ko++; p.skill = U.clamp(p.skill + 1); let m = 'I won by ' + (ko ? 'knockout' : U.pick(['decision', 'submission'])) + (title ? ' and took the title' : '') + '. Purse: ' + U.money(purse) + '.'; if (title) { p.belts++; p.rank = 4; p.streak = 0; L.mark(S, 'I became UFC champion.', 'good'); } else if (p.rank < 3 && p.streak >= 3) { p.rank++; p.streak = 0; m += ' I moved up to ' + PT.ufcRanks[p.rank].toLowerCase() + '.'; } L.stat(S, 'happy', 6); return L.ok(S, m); }
        p.l++; p.streak = 0; const ko = U.chance(.4); if (ko) { p.chin = U.clamp(p.chin - U.int(5, 10)); L.stat(S, 'health', -5); } if (U.chance(.2)) L.health.add(S, 'injury'); if (p.rank === 4) { p.rank = 3; L.mark(S, 'I lost my title.', 'bad'); } L.stat(S, 'happy', -5);
        return L.ok(S, 'I lost' + (ko ? ' by knockout' : ' on the scorecards') + '. Purse: ' + U.money(purse) + '.', 'bad');
      }
    }
    if (id === 'music') {
      const sk = p.sk, cr = S.st.art;
      if (a === 'genre') { p.genre = arg; return L.note('I switched to ' + arg + '.'); }
      if (a === 'train') { if (!PT.musicSkills[arg]) return L.no('Unknown.'); if (!once(S, 'mtr' + arg)) return L.no('I already worked on that this year.'); const c = PT.trainCost(S, p); if (!L.pay(S, c, 'Music')) { S.used['mtr' + arg] = 0; return L.no('That costs ' + U.money(c) + '.'); } const b = sk[arg]; grow(p, arg, U.int(7, 11) + (S.st.grit > 65 ? 2 : 0)); p.act++; return L.ok(S, 'I worked on my ' + PT.musicSkills[arg][0].toLowerCase() + ': ' + b + ' to ' + sk[arg] + '.', ''); }
      if (a === 'write') { if (!once(S, 'mwr')) return L.no('I already wrote this year.'); const n = U.int(3, 6) + (cr > 70 ? 1 : 0) + Math.floor(sk.write / 35); p.songs += n; p.act++; grow(p, 'write', U.int(2, 4)); L.fx(S, { happy: 2, stress: -4 }); return L.ok(S, 'I wrote ' + n + ' new songs. ' + p.songs + ' in the vault.', ''); }
      if (a === 'gig') { if (!once(S, 'mgig')) return L.no('I already played my shows this year.'); const pay = Math.round([300, 1500, 7000, 40000, 220000][p.rank] * U.gauss(1, .3) * Math.sqrt(L.wage(S)) * (.7 + sk.stage / 150 + sk.vocals / 400)); L.earn(S, pay, 'Shows', true); const f = Math.round((80 + Math.min(S.fame.followers, 5e6) * .03) * U.gauss(1, .4)); S.fame.followers += Math.max(0, f); p.earned += pay; p.act++; grow(p, 'stage', U.int(2, 4)); grow(p, 'vocals', U.int(1, 2)); return L.ok(S, 'I played a run of shows: ' + U.money(pay) + ' and ' + U.num(Math.max(0, f)) + ' new followers.'); }
      if (a === 'album') {
        if (p.songs < 8) return L.no('I need 8 songs for an album.'); if (!once(S, 'malb')) return L.no('One album a year.'); const c = Math.round([500, 3000, 40000, 250000, 1200000][p.rank] * L.col(S)); if (!L.pay(S, c, 'Music')) { S.used.malb = 0; return L.no('Recording costs ' + U.money(c) + '.'); }
        p.songs -= 8; p.albums++; p.act += 2; grow(p, 'prod', U.int(2, 3));
        if (U.chance(U.clamp(.1 + (PT.musicQ(p) - 35) / 150 + (cr - 50) / 400 + (S.st.luck - 50) / 450 + p.rank * .05 + (p.label ? .12 : 0), .04, .75))) { p.hits++; const boost = Math.round(Math.min(8e6, S.fame.followers * .15 + 2500 * Math.pow(3, p.rank))); S.fame.followers += boost; const nr = p.hits >= 10 ? 4 : p.hits >= 6 ? 3 : p.hits >= 3 ? 2 : 1; if (nr > p.rank) { p.rank = nr; L.mark(S, 'My album blew up. I am now a ' + PT.musicRanks[nr].toLowerCase() + '.', 'good'); return L.note('A hit! +' + U.num(boost) + ' followers.', 'good'); } return L.ok(S, 'My album was a hit. +' + U.num(boost) + ' followers.'); }
        return L.ok(S, 'I released an album. Critics shrugged.', 'bad');
      }
      if (a === 'tour') { if (p.rank < 1) return L.no('I need a hit before anyone books a tour.'); if (!once(S, 'mtour')) return L.no('One tour a year.'); const c = Math.round([0, 4000, 40000, 300000, 1500000][p.rank] * L.col(S)); if (!L.pay(S, c, 'Music')) { S.used.mtour = 0; return L.no('Touring costs ' + U.money(c) + ' up front.'); } const rev = Math.round((c * Math.max(.5, U.gauss(1.35 + p.rank * .1, .4)) + Math.min(S.fame.followers, 3e8) * .004) * (.8 + sk.stage / 200)); L.earn(S, rev, 'Touring', true); p.earned += rev; p.act += 2; S.fame.followers += Math.round(S.fame.followers * .05); grow(p, 'stage', U.int(2, 4)); L.fx(S, { stress: 10, health: -2 }); return L.ok(S, 'My tour grossed ' + U.money(rev) + ' against ' + U.money(c) + ' in costs.'); }
      if (a === 'label') { if (p.label) return L.no('I am already signed.'); if (p.rank < 1) return L.no('No label will talk to me until I have a hit.'); const adv = [0, 20000, 150000, 1000000, 8000000][p.rank]; p.label = true; L.earn(S, adv, 'Record advance', true); return L.ok(S, 'I signed a record deal with a ' + U.money(adv) + ' advance. The label keeps 40% of royalties.'); }
    }
    return L.no('That is not available.');
  });
  PT.bust = S => { const r = S.crime.record[S.crime.record.length - 1]; if (!r || !r.convicted) return; const d = S.paths.dealer, m = S.paths.mafia; if (d && d.on && r.crime === 'Drug dealing') { if (L.deal && d.v2) { L.deal.seize(S); L.say(S, 'Police seized my product, half my cash and some of my territory. My people will hold the rest until I get out.', 'bad'); } else { d.on = false; L.say(S, 'My dealing operation is finished.', 'bad'); } } if (m && m.on && r.crime === 'Racketeering') { m.crew = Math.max(2, Math.round(m.crew * .5)); Object.keys(m.rackets).forEach(k => { m.rackets[k] = Math.max(0, m.rackets[k] - 1); }); m.respect = U.clamp(m.respect - 15); L.say(S, 'The indictment gutted my organization.', 'bad'); } };
  PT.yearly = S => {
    const jail = !!S.prison, w = Math.sqrt(L.wage(S)); let p = S.paths.dealer;
    if (p && p.on && !jail) L.deal.yearly(S);
    p = S.paths.mafia;
    if (p && p.on) {
      p.yrs++; const k = jail ? .35 : 1; let rev = 0, heat = 0, ops = 0;
      Object.keys(PT.rackets).forEach(id => { const r = PT.rackets[id], lv = p.rackets[id]; if (!lv) return; ops++; rev += PT.racketRev(S, id) * U.gauss(1, .18) * k; heat += r.heat * lv * .5 * PT.heatCut(S); if (U.chance(Math.min(.55, r.raid * lv) * PT.heatCut(S))) { p.rackets[id]--; const lost = Math.min(Math.max(0, S.cash), Math.round(r.rev * lv * .4)); S.cash -= lost; S.crime.heat += 2; L.mark(S, 'Police raided my ' + r.name.toLowerCase() + ' and seized ' + U.short(lost) + '.', 'bad'); } });
      const net = Math.round(rev - PT.wages(S)); if (net >= 0) { S.cash += net; L.ledger(S, 'inc', 'Rackets', net); } else L.charge(S, -net, 'Crew wages'); S.crime.loot += Math.max(0, net); p.earned += net; S.crime.heat += heat; if (ops) { S.crime.last = 'racket'; L.crime.learn(S, 'racket', 1); }
      p.respect = U.clamp(p.respect + (ops ? 1.5 : -1) + p.turf * .3); S.karma -= 6; L.fx(S, { stress: ops ? 7 : 2 });
      L.say(S, net >= 0 ? 'The family cleared ' + U.short(net) + ' after wages.' : 'The family lost ' + U.short(-net) + '. The crew still expects to be paid.', net >= 0 ? '' : 'bad');
      if (ops && !jail) { if (U.chance(.1 + ops * .03)) L.events.queue(S, 'rivalCrew', {}); else if (U.chance(.08)) L.events.queue(S, 'informant', {}); }
    }
    p = S.paths.ufc;
    if (p && p.on) { if (jail) p.skill = Math.max(10, p.skill - 4); else { if (S.age > 33) p.skill = Math.max(10, p.skill - 2); if (p.chin < 25 || S.age >= 42 || S.st.health < 30) { p.on = false; p.retired = true; L.mark(S, 'My body is done. I retired from fighting at ' + p.w + '-' + p.l + '.', 'bad'); } else if (!S.used.ufights && p.rank > 0 && U.chance(.3)) { p.rank--; L.say(S, 'I did not fight all year and slid down the rankings.', 'bad'); } } }
    p = S.paths.music;
    if (p && p.on && !jail) {
      const h = Math.min(p.hits, 12) + Math.max(0, p.hits - 12) * .15, roy = Math.round((h * [0, 3000, 20000, 120000, 600000][p.rank] * .25 + Math.min(p.albums, 15) * [0, 300, 2000, 15000, 120000][p.rank]) * (p.label ? .6 : 1) * U.gauss(1, .2) * w);
      if (roy > 0) { L.earn(S, roy, 'Royalties', true); p.earned += roy; }
      if (!p.act) { Object.keys(p.sk).forEach(k => { p.sk[k] = Math.max(5, p.sk[k] - 2); }); if (++p.idle >= 4 && p.rank > 0) { p.rank--; p.idle = 2; L.mark(S, 'My music career cooled off after years of silence.', 'bad'); } } else p.idle = 0; p.act = 0;
    }
    if (S.legacy && S.legacy.royalties && S.age >= 18) { L.earn(S, Math.round(S.legacy.royalties * U.gauss(1, .1)), 'Family royalties', true); S.legacy.royalties = Math.round(S.legacy.royalties * .93); if (S.legacy.royalties < 500) S.legacy.royalties = 0; }
    if (S.nba && S.nba.on) NB.season(S);
    else if (S.hoops && !S.nba && S.age >= 18 && S.age <= 23 && !S.flags.noDraft && NB.draft(S).ok) { const rk = HP.rank(S), c = S.hoops.cls; if (rk && rk.rank <= 60 && c && S.year >= c.year) { S.used = S.used || {}; const r0 = L.run(S, 'nba.declare', []); if (!S.nba) L.say(S, (r0 && r0.msg) || '', ''); } else S.pending.push({ id: 'nbaDeclare', ctx: {} }); }
    if (S.hoops && S.hoops.sched && S.edu.stage === 'high') { S.hoops.sched = 0; }
  };

  /* ================= SCHOOL BASKETBALL ================= */
  const HP = L.hoops = {};
  HP.get = S => S.hoops || (S.hoops = { skill: 18 + Math.round(S.st.fit / 8), seasons: 0, ppg: 0, best: 0, form: 0, talent: Math.round(U.clamp(U.gauss(1, .28), .45, 1.6) * 100) / 100 });
  HP.ceil = h => 52 + 32 * h.talent; HP.room = h => Math.max(0, 1 - h.skill / HP.ceil(h));
  HP.cap = S => Math.round((2 + 4 * HP.get(S).talent) * (S.edu.stage === 'middle' ? .5 : 1)); HP.left = S => Math.max(0, HP.cap(S) - (S.used.hpG || 0));
  HP.onTeam = S => !!(S.edu.stage && S.edu.sport === 'Basketball' && !S.prison);
  HP.season = S => {
    const h = HP.get(S), st = S.st, mid = S.edu.stage === 'middle', col = L.edu.college(S), f = h.form || 0; h.seasons++;
    h.skill = Math.round(U.clamp(h.skill + (1.3 + st.fit / 45 + st.grit / 90 + U.gauss(0, 1.8)) * h.talent * (mid ? .45 : .85) * Math.max(.4, HP.room(h))));
    h.ppg = Math.max(0, Math.round((h.skill * .32 + st.fit * .08 - (col ? 6 : 0) + f * .9 + U.gauss(0, 3)) * 10) / 10); h.best = Math.max(h.best, h.ppg); h.form = Math.round(f * .25);
    L.say(S, 'I averaged ' + h.ppg + ' points a game this season' + (f >= 3 ? ', riding a hot streak.' : f <= -3 ? ' through a rough patch.' : '.'), h.ppg >= 20 ? 'good' : '');
    if (h.ppg >= 22 && !mid) L.say(S, 'Scouts have started showing up to my games.', 'good');
    if (!mid) HP.classSeason(S);
  };
  /* draft class: the other top prospects graduating the same year, ranked against me */
  const POS = ['PG', 'SG', 'SF', 'PF', 'C'], HOMES = ['Chicago', 'Houston', 'Atlanta', 'Seattle', 'Phoenix', 'Denver', 'Miami', 'Dallas', 'Detroit', 'Memphis', 'Baltimore', 'Oakland', 'Toronto', 'Lagos', 'Madrid', 'Belgrade', 'Paris', 'Sydney'];
  HP.cls = S => {
    const h = S.hoops; if (!h || !S.edu.stage || S.edu.stage === 'elementary' || S.edu.stage === 'middle') return h && h.cls || null;
    const yr = S.edu.stage === 'high' ? S.year + Math.max(0, 18 - S.age) : S.year + Math.max(0, 19 - S.age);
    if (!h.cls) {
      const pool = L.D.pools.en, g = S.id.gender, names = g === 'f' ? pool.f : g === 'm' ? pool.m : pool.m.concat(pool.f), base = S.edu.stage === 'high' ? 44 + (S.age - 14) * 3 : 58;
      const fn = U.shuffle ? U.shuffle(names.slice()) : names.slice().sort(() => Math.random() - .5), ln = pool.last.slice().sort(() => Math.random() - .5);
      h.cls = { year: yr, list: Array.from({ length: 14 }, (_, i) => ({ name: fn[i % fn.length] + ' ' + ln[i % ln.length], pos: U.pick(POS), home: U.pick(HOMES), rtg: Math.round(U.clamp(base + 16 - i * 1.4 + U.gauss(0, 4), 30, 95)), grow: Math.round(U.clamp(U.gauss(2.6, 1), .5, 5) * 10) / 10 })) };
    }
    return h.cls;
  };
  HP.rank = S => {
    const c = HP.cls(S), h = S.hoops; if (!c || !h) return null; const me = h.skill + Math.min(6, (h.best || 0) / 5);
    const above = c.list.filter(p => p.rtg > me).length, rank = above + 1, low = Math.min.apply(null, c.list.map(p => p.rtg));
    const est = rank <= c.list.length ? rank : Math.round(c.list.length + 1 + (low - me) * 2.2);
    return { rank: est, me: Math.round(me), proj: est <= 3 ? 'Top 3 pick' : est <= 14 ? 'Lottery pick' : est <= 30 ? 'First round' : est <= 60 ? 'Second round' : 'Undrafted', listed: rank <= c.list.length };
  };
  HP.classSeason = S => { const c = HP.cls(S); if (!c) return; c.list.forEach(p => { p.rtg = Math.round(U.clamp(p.rtg + U.gauss(p.grow, 1.6), 30, 97)); }); const r = HP.rank(S); if (r) L.say(S, 'Scouts rank me #' + r.rank + ' in the draft class of ' + c.year + ' (' + r.proj.toLowerCase() + ').', r.rank <= 14 ? 'good' : ''); };
  HP.newSchool = (S, played) => { const h = S.hoops; if (!h || !played || h.asked) return; h.asked = 1; if (h.best >= 13 || h.skill >= 34) L.events.queue(S, 'coachRecruit', { coach: L.people.last(S), ppg: h.best }); };
  HP.DRILLS = [['practice', 'Extra practice', 'Stay after practice every day', 2, 4, 0], ['shoot', 'Shooting drills', '500 shots a day all summer', 2, 4, 0, { grit: 1 }], ['weights', 'Weight room', 'Get stronger and more explosive', 1, 3, 0, { fit: 3 }], ['film', 'Study game film', 'Learn to read the defense', 1, 3, 0, { smarts: 1 }], ['pickup', 'Pickup games', 'Play the best players in town', 1, 4, 0, { charm: 1 }], ['camp', 'Summer basketball camp', 'A week with college coaches', 4, 7, 1500], ['trainer', 'Private skills trainer', 'One-on-one work on weaknesses', 5, 8, 4000]].map(d => ({ id: d[0], name: d[1], desc: d[2], lo: d[3], hi: d[4], cost: d[5], fx: d[6] }));
  HP.bump = (S, skill, form) => { const h = HP.get(S), b = h.skill; if (skill) h.skill = Math.round(U.clamp(h.skill + skill * (skill > 0 ? Math.max(.3, HP.room(h)) : 1))); if (form) h.form = U.clamp((h.form || 0) + form, -8, 8); const bits = []; if (h.skill !== b) bits.push('Basketball skill ' + (h.skill > b ? '+' : '') + (h.skill - b) + '.'); if (form) bits.push(form > 0 ? 'My game is trending up.' : 'My game took a hit.'); return bits.join(' '); };
  /* anyone can shoot around at the local park: free, once a year, a small skill bump */
  L.def('hoops.park', S => {
    if (S.age < 6) return L.no('I am too little to play at the park.'); if (S.prison) return L.no('Not from prison.'); if (L.health.has(S, 'injury')) return L.no('I am injured.'); if (L.used(S, 'park')) return L.no('I already spent this year at the park.'); L.use(S, 'park');
    const h = HP.get(S), team = HP.onTeam(S), g = Math.max(1, Math.round(U.int(1, 3) * h.talent * HP.room(h) * (!team && h.skill >= 40 ? .5 : 1))); h.skill = Math.min(100, h.skill + g); L.fx(S, { fit: 2, happy: 2 });
    if (U.chance(.04)) { L.health.add(S, 'injury', true); return L.ok(S, 'I hurt my knee in a pickup game at the park.', 'bad'); }
    return L.ok(S, U.pick(['I spent the summer playing pickup at the park.', 'I shot around at the park every evening.', 'I ran games with the regulars at the park until dark.']) + ' Basketball skill +' + g + '.', '');
  });
  L.def('hoops.drill', (S, id) => {
    const d = HP.DRILLS.find(x => x.id === id); if (!d) return L.no('Unknown.'); if (!HP.onTeam(S)) return L.no('I need to be on the basketball team.');
    if (L.health.has(S, 'injury') && id !== 'film') return L.no('I am injured. Film study only.'); if (L.used(S, 'hd' + id)) return L.no('I already did that this year.'); if (HP.left(S) <= 0) return L.no('My body needs rest. I have trained all I can this year.');
    const c = L.price(S, d.cost); if (!L.pay(S, c, 'Training')) return L.no(d.name + ' costs ' + U.money(c) + '.');
    L.use(S, 'hd' + id); const h = HP.get(S), n = S.used.hpN = (S.used.hpN || 0) + 1, b = h.skill;
    let g = Math.round(U.int(d.lo, d.hi) * h.talent * [1, .85, .7, .55, .45, .4, .35][Math.min(6, n - 1)] * HP.room(h)); g = Math.max(0, Math.min(g, HP.left(S))); S.used.hpG = (S.used.hpG || 0) + g; h.skill = Math.min(100, h.skill + g); L.fx(S, d.fx); L.stat(S, 'stress', 2);
    if (id === 'pickup' && U.chance(.05)) { L.health.add(S, 'injury', true); return L.ok(S, 'I rolled my ankle in a pickup game.', 'bad'); }
    return L.ok(S, d.name + ': my basketball skill went from ' + b + ' to ' + h.skill + '.', '');
  });

  /* ================= NBA ================= */
  const NB = L.nba = {};
  NB.TEAMS = ['Chicago Gales', 'Boston Harbors', 'Los Angeles Comets', 'New York Knights', 'Miami Heatwave', 'Dallas Outlaws', 'Golden Bay Tides', 'Denver Peaks', 'Phoenix Flares', 'Atlanta Embers', 'Orlando Suns', 'Seattle Rain', 'Memphis Blues', 'Portland Pines', 'Milwaukee Stags', 'Detroit Motors'];
  NB.TREE = {
    shoot: { name: 'Shooting', color: '#f59e0b', nodes: ['Catch and shoot', 'Mid-range', 'Deep three', 'Off-dribble threes', 'Logo range'] },
    play: { name: 'Playmaking', color: '#38bdf8', nodes: ['Ball handling', 'Court vision', 'Pick and roll', 'No-look passes', 'Floor general'] },
    def: { name: 'Defense', color: '#a78bfa', nodes: ['On-ball defense', 'Help defense', 'Steals', 'Lockdown', 'Defensive anchor'] },
    inside: { name: 'Inside game', color: '#f87171', nodes: ['Post moves', 'Rebounding', 'Finishing', 'Posterizer', 'Paint beast'] },
    ath: { name: 'Athleticism', color: '#4ade80', nodes: ['Explosive first step', 'Endurance', 'Vertical leap', 'Durability', 'Freak athlete'] }
  };
  NB.cost = lvl => lvl + 1;
  NB.fresh = () => ({ on: false, retired: false, team: null, yrs: 0, base: 0, tree: { shoot: 0, play: 0, def: 0, inside: 0, ath: 0 }, pts: 2, sal: 0, cyrs: 0, pick: 0, rings: 0, mvp: 0, allstar: 0, roy: 0, total: 0, last: null, earned: 0, shoe: 0 });
  NB.ovr = S => { const n = S.nba, t = n.tree, sum = U.sum(Object.values(t)), a = S.age, dec = a > 30 ? (a - 30) * (t.ath >= 4 ? 1.2 : 2.2) : 0; return Math.round(U.clamp(n.base + sum * 1.4 + Object.values(t).filter(v => v >= 5).length - dec + (S.st.fit - 70) * .1, 35, 99)); };
  NB.draft = S => {
    const h = S.hoops, n = S.nba, why = [];
    if (n && n.on) why.push('I am already in the league.'); if (n && n.offer && !n.on) why.push('I have a rookie offer waiting.'); if (n && n.retired) why.push('I retired from basketball.'); if (S.age < 18) why.push('I must be 18 to enter the draft.'); if (S.age > 24) why.push('I am too old for the draft.');
    if (!h || h.seasons < 2) why.push('I need at least 2 seasons of school basketball.'); else if (h.skill < 60) why.push('I need basketball skill 60+ (mine is ' + h.skill + ').');
    if (S.st.fit < 55) why.push('I need fitness 55+.'); if (S.prison) why.push('I am in prison.'); if (L.health.has(S, 'injury')) why.push('I am injured.');
    const rk = h && h.cls ? HP.rank(S) : null, bonus = rk ? (rk.rank <= 5 ? 25 : rk.rank <= 14 ? 14 : rk.rank <= 30 ? 6 : 0) : 0;
    return { ok: !why.length, why, rank: rk, chance: h ? Math.round(U.clamp((h.skill - 64) * 2.6 + (S.st.fit - 65) * .8 + (h.best - 20) * 1.2 + 8 + bonus, 3, 92)) : 0 };
  };
  NB.market = o => U.round(o < 62 ? 1200000 : o < 70 ? 2500000 + (o - 62) * 450000 : o < 80 ? 6000000 + (o - 70) * 1200000 : o < 90 ? 18000000 + (o - 80) * 2200000 : 40000000 + (o - 90) * 1600000, 1000);
  /* contract value: overall rating sets the market, last season's scoring pushes it up or down */
  NB.value = S => { const n = S.nba, ppg = n.last ? n.last.ppg : 10, f = U.clamp(.7 + ppg / 30, .7, 1.75); return U.round(NB.market(NB.ovr(S)) * f, 1000); };
  NB.terms = S => { const o = NB.ovr(S); return o >= 85 ? 5 : o >= 72 ? 4 : o >= 62 ? 3 : 2; };
  NB.offer = (S, kind, team) => { const n = S.nba; n.offer = { kind, team: team || n.team, sal: kind === 'rookie' ? n.sal : U.round(NB.value(S) * (kind === 'fa' ? U.clamp(U.gauss(.95, .12), .7, 1.2) : 1), 1000), yrs: kind === 'rookie' ? 4 : NB.terms(S), asked: false }; return n.offer; };
  NB.sign = S => {
    const n = S.nba, o = n.offer; if (!o) return '';
    n.team = o.team; n.sal = o.sal; n.cyrs = o.yrs; n.offer = null; n.free = false; NB.move(S);
    if (o.kind === 'rookie') {
      n.on = true; if (S.job) L.job.leave(S); if (L.edu.college(S)) { S.edu.stage = null; S.edu.sport = null; S.edu.clubs = []; L.say(S, 'I left college to turn pro.'); }
      S.fame.followers += n.pick <= 5 ? 400000 : n.pick <= 30 ? 90000 : 20000; L.stat(S, 'happy', 15);
      L.mark(S, 'I signed my rookie deal with the ' + n.team + ': ' + o.yrs + ' years at ' + U.short(o.sal) + ' a year.', 'good');
      // head start for high picks: higher starting rating, extra skill points, a signing bonus, a starting role and early endorsements
      const pk = n.pick, tier = pk <= 3 ? 4 : pk <= 10 ? 3 : pk <= 14 ? 2 : pk <= 30 ? 1 : 0;
      if (tier) {
        const boost = [0, 2, 4, 6, 9][tier], pts = [0, 1, 2, 3, 5][tier], bonus = U.round(o.sal * [0, .15, .3, .5, 1][tier], 1000);
        n.base += boost; n.pts += pts; n.starter = tier >= 2; S.cash += bonus; S.fame.followers += [0, 50000, 200000, 600000, 1500000][tier];
        if (tier >= 3) n.shoe = U.round(tier === 4 ? 4000000 : 1500000, 1000);
        L.mark(S, (tier === 4 ? 'As a top 3 pick' : tier === 3 ? 'As a top 10 pick' : tier === 2 ? 'As a lottery pick' : 'As a first-rounder') + ' I got a head start: ' + U.short(bonus) + ' signing bonus, +' + boost + ' overall, ' + U.plural(pts, 'extra skill point') + (n.starter ? ', a starting spot' : '') + (n.shoe ? ' and a ' + U.short(n.shoe) + ' a year shoe deal' : '') + '.', 'good');
      }
      return '';
    }
    if (!n.on) { n.on = true; if (S.job) L.job.leave(S); if (L.edu.college(S)) { S.edu.stage = null; S.edu.sport = null; S.edu.clubs = []; L.say(S, 'I left college to turn pro.'); } }
    L.stat(S, 'happy', 6); L.mark(S, 'I signed a ' + o.yrs + '-year deal with the ' + n.team + ' worth ' + U.short(o.sal) + ' a year.', 'good'); return '';
  };
  /* playing in the league means living in the team's city, in the United States */
  NB.city = team => String(team || '').split(' ').slice(0, -1).join(' ');
  NB.move = S => { const c = NB.city(S.nba.team); if (!c) return; const abroad = S.id.country !== 'United States'; if (!abroad && S.id.city === c) return; const from = S.id.city + (abroad ? ', ' + S.id.country : ''); S.id.country = 'United States'; S.id.city = c; L.mark(S, abroad ? 'I left ' + from + ' and relocated to ' + c + ' in the United States to play in the NBA.' : 'I moved from ' + from + ' to ' + c + ' to play for the ' + S.nba.team + '.', ''); };
  NB.queue = S => S.pending.unshift({ id: 'nbaOffer', ctx: {} });
  L.def('nba.declare', S => {
    const k = NB.draft(S); if (!k.ok) return L.no(k.why[0]); if (L.used(S, 'draft')) return L.no('I already entered this year.'); L.use(S, 'draft');
    if (!(k.rank && k.rank.rank <= 60) && !U.chance(k.chance / 100)) { L.stat(S, 'happy', -5); return L.ok(S, 'I entered the NBA draft. Sixty names were called. Mine was not one of them.', 'bad'); }
    const h = S.hoops, rk = k.rank, pick = rk && rk.rank <= 30 ? U.clamp(Math.round(rk.rank + U.gauss(0, 2.5)), 1, 60) : U.clamp(Math.round(62 - (h.skill - 55) * 1.35 - (S.st.fit - 60) * .4 + U.gauss(0, 6)), 1, 60), n = S.nba = NB.fresh();
    Object.assign(n, { on: false, team: U.pick(NB.TEAMS), pick, base: Math.round(U.clamp(48 + (h.skill - 60) * .55 + (S.st.fit - 60) * .2, 45, 66)), pts: 2 + (pick <= 10 ? 1 : 0), cyrs: 0, sal: U.round(pick <= 30 ? 15000000 * Math.pow(.935, pick - 1) : 1800000 - (pick - 31) * 20000, 1000) });
    NB.offer(S, 'rookie'); L.mark(S, 'Draft night: the ' + n.team + ' took me with pick number ' + pick + '.', 'good'); NB.queue(S);
    return L.note('Pick #' + pick + ': the ' + n.team + '!', 'good');
  });
  /* skip the draft: anyone with skill 60+ can work out for teams as an undrafted free agent */
  NB.faCheck = S => { const h = S.hoops, n = S.nba, why = []; if (n && (n.on || n.offer)) why.push('I am already in the league or have an offer.'); if (n && n.retired) why.push('I retired from basketball.'); if (S.age < 18) why.push('I must be 18.'); if (S.age > 34) why.push('Teams will not sign a rookie over 34.'); if (!h || h.skill < 60) why.push('I need basketball skill 60+ (mine is ' + (h ? h.skill : 0) + ').'); if (S.st.fit < 55) why.push('I need fitness 55+.'); if (S.prison) why.push('I am in prison.'); if (L.health.has(S, 'injury')) why.push('I am injured.'); return { ok: !why.length, why, chance: h ? Math.round(U.clamp(30 + (h.skill - 60) * 4 + (S.st.fit - 60) * .6 - Math.max(0, S.age - 26) * 3, 8, 90)) : 0 }; };
  L.def('nba.freeagent', S => {
    const k = NB.faCheck(S); if (!k.ok) return L.no(k.why[0]); if (L.used(S, 'nbafa')) return L.no('I already worked out for teams this year.'); L.use(S, 'nbafa');
    if (!U.chance(k.chance / 100)) { L.stat(S, 'happy', -4); return L.ok(S, 'I worked out for a few NBA teams as a free agent. Nobody offered a contract.', 'bad'); }
    const h = S.hoops, n = S.nba = NB.fresh(); Object.assign(n, { on: false, team: U.pick(NB.TEAMS), pick: 0, base: Math.round(U.clamp(46 + (h.skill - 60) * .5 + (S.st.fit - 60) * .2, 44, 64)), pts: 2, cyrs: 0, sal: 0 });
    n.offer = { kind: 'fa', team: n.team, sal: U.round(Math.max(1100000, 1100000 + (h.skill - 60) * 60000), 1000), yrs: 2, asked: false };
    L.mark(S, 'After a free agent workout, the ' + n.team + ' made me an offer.', 'good'); NB.queue(S); return L.note('The ' + n.team + ' want to sign me!', 'good');
  });
  /* the three answers to any contract offer */
  NB.answer = (S, a) => {
    const n = S.nba, o = n && n.offer; if (!o) return '';
    if (a === 'accept') return NB.sign(S);
    if (a === 'more') {
      o.asked = true; const lv = o.kind === 'rookie' ? .4 : U.clamp(.35 + (NB.ovr(S) - 70) * .02 + ((n.last ? n.last.ppg : 8) - 15) * .015, .15, .85);
      if (U.chance(lv)) { const up = U.int(8, 25); o.sal = U.round(o.sal * (1 + up / 100), 1000); NB.queue(S); return 'My agent pushed, and the ' + o.team + ' raised the offer ' + up + '% to ' + U.short(o.sal) + ' a year.'; }
      if (o.kind !== 'rookie' && U.chance(.25)) { const t = U.pick(NB.TEAMS.filter(x => x !== o.team)), was = o.team; NB.offer(S, 'fa', t); NB.queue(S); return 'The ' + was + ' walked away from the table. The ' + t + ' stepped in with an offer.'; }
      NB.queue(S); return o.kind === 'rookie' ? 'The ' + o.team + ' said rookie pay is set by the draft slot. The offer stands.' : 'The ' + o.team + ' would not budge. The offer stands.';
    }
    // decline
    if (o.kind === 'rookie' || !n.on) { S.nba = null; L.stat(S, 'happy', -4); return 'I turned down the ' + o.team + '. ' + (o.kind === 'rookie' ? 'I can enter the draft again next year.' : 'I can work out for teams again next year.'); }
    if (NB.ovr(S) < 60 && U.chance(.5)) { n.offer = null; n.free = true; n.team = null; return 'I tested free agency. Nobody called. I will sit out the season unless a team comes calling next year.'; }
    if (o.kind === 'renew') { const t = U.pick(NB.TEAMS.filter(x => x !== o.team)); NB.offer(S, 'fa', t); NB.queue(S); return 'I turned down the ' + o.team + ' and hit free agency. The ' + t + ' made an offer.'; }
    n.offer = null; n.free = true; n.team = null; return 'I turned it down. I will sit out the season as a free agent and wait for a better offer.';
  };
  const pro = (S, f) => { const n = S.nba; if (!n || !n.on) return L.no('I am not in the league.'); return f(n); };
  L.def('nba.unlock', (S, br) => pro(S, n => { const b = NB.TREE[br]; if (!b) return L.no('Unknown.'); const lv = n.tree[br]; if (lv >= 5) return L.no(b.name + ' is maxed out.'); const c = NB.cost(lv); if (n.pts < c) return L.no('I need ' + U.plural(c, 'skill point') + '.'); n.pts -= c; n.tree[br]++; if (lv === 4) L.mark(S, 'I mastered ' + b.name.toLowerCase() + ': ' + b.nodes[4] + '.', 'good'); return L.note('Unlocked ' + b.nodes[lv] + '. Overall ' + NB.ovr(S) + '.', 'good'); }));
  L.def('nba.train', S => pro(S, n => { if (L.used(S, 'ntr')) return L.no('I already did an offseason program.'); const c = Math.round(Math.max(25000, n.sal * .02)); if (!L.pay(S, c, 'Training')) return L.no('Elite trainers cost ' + U.money(c) + '.'); L.use(S, 'ntr'); n.pts++; L.fx(S, { fit: 3 }); return L.ok(S, 'I spent the summer with elite trainers and earned a skill point.', ''); }));
  L.def('nba.trade', S => pro(S, n => { if (n.free || !n.team) return L.no('I am a free agent. There is no team to be traded from.'); if (L.used(S, 'ntd')) return L.no('I already asked this year.'); L.use(S, 'ntd'); if (NB.ovr(S) < 70 && U.chance(.5)) { S.fame.image = U.clamp(S.fame.image - 4); return L.ok(S, 'I asked for a trade. No team wanted me, and the request leaked.', 'bad'); } const o = n.team; n.team = U.pick(NB.TEAMS.filter(t => t !== o)); L.mark(S, 'I was traded from the ' + o + ' to the ' + n.team + '.', ''); NB.move(S); return L.note('New team: ' + n.team + '.'); }));
  L.def('nba.shoe', S => pro(S, n => { if (n.shoe) return L.no('I already have a shoe deal.'); if (!n.allstar) return L.no('Shoe brands only sign All-Stars.'); n.shoe = U.round(3000000 + n.allstar * 1500000 + n.mvp * 6000000, 1000); L.mark(S, 'I signed a signature shoe deal worth ' + U.short(n.shoe) + ' a year.', 'good'); return L.note('My own shoe!', 'good'); }));
  NB.retire = S => { const n = S.nba; n.on = false; n.retired = true; L.mark(S, 'I retired from the NBA after ' + U.plural(n.yrs, 'season') + ', ' + U.plural(n.rings, 'ring') + ' and ' + n.allstar + ' All-Star selections.', ''); };
  L.def('nba.retire', S => pro(S, () => { NB.retire(S); return L.note('I hung up my sneakers.'); }));
  NB.season = S => {
    const n = S.nba, t = n.tree;
    if (n.free) { if (S.age >= 37) return NB.retire(S); NB.offer(S, 'fa', U.pick(NB.TEAMS)); NB.queue(S); L.say(S, 'I sat out the season as a free agent.'); return; }
    n.yrs++; let o = NB.ovr(S);
    const hurt = U.chance(Math.max(.03, .14 - t.ath * .025 + (S.age > 32 ? .05 : 0))), games = hurt ? U.int(20, 55) : U.int(68, 82); if (hurt) L.health.add(S, 'injury', true);
    const r1 = x => Math.round(x * 10) / 10, ppg = Math.max(1, r1((o - 50) * .62 + t.shoot * 1.3 + t.inside * .9 + (n.starter && n.yrs <= 3 ? 3 : 0) + U.gauss(0, 2.5))), rpg = Math.max(.5, r1(2 + t.inside * 1.4 + t.ath * .4 + (o - 60) * .06 + U.gauss(0, 1))), apg = Math.max(.3, r1(1 + t.play * 1.5 + (o - 60) * .05 + U.gauss(0, .8))), wins = Math.round(82 * U.clamp(.5 + (o - 75) * .012 + U.gauss(0, .1), .15, .85));
    n.last = { ppg, rpg, apg, games, wins }; n.total += Math.round(ppg * games);
    L.earn(S, Math.round(n.sal * .9), 'NBA salary', true); n.earned += n.sal; if (n.shoe) { L.earn(S, n.shoe, 'Shoe deal', true); n.earned += n.shoe; }
    L.say(S, 'Season ' + n.yrs + ' with the ' + n.team + ': ' + ppg + ' points, ' + rpg + ' rebounds, ' + apg + ' assists' + (hurt ? ' in ' + games + ' games around an injury' : '') + '. We went ' + wins + '-' + (82 - wins) + '.', '');
    let pts = 2 + (ppg >= 20 ? 1 : 0);
    if (n.yrs === 1 && ppg >= 14 && U.chance(.55)) { n.roy++; pts++; L.mark(S, 'I won Rookie of the Year.', 'good'); }
    if (!hurt && o >= 84 && U.chance((o - 80) / 16)) { n.allstar++; pts++; S.fame.followers += 250000; L.mark(S, 'I was named an All-Star.', 'good'); }
    if (!hurt && o >= 92 && U.chance((o - 89) / 16)) { n.mvp++; pts += 2; S.fame.followers += 1500000; L.mark(S, 'I won the MVP award.', 'good'); }
    if (wins >= 50 && U.chance((wins - 46) / 40)) { n.rings++; pts++; S.fame.followers += 800000; L.stat(S, 'happy', 10); L.mark(S, 'We won the championship. Ring number ' + n.rings + '.', 'good'); }
    n.pts += pts; S.fame.followers += Math.round(ppg * 8000);
    if (--n.cyrs <= 0) { o = NB.ovr(S); if (o < 58 && U.chance(.6)) { n.on = false; n.retired = true; L.mark(S, 'No team offered me a new contract. My NBA career is over.', 'bad'); return; } n.cyrs = 0; if (S.age < 40) { NB.offer(S, 'renew'); NB.queue(S); } }
    if (S.age >= 40 || (S.age >= 34 && o < 62 && U.chance(.5))) NB.retire(S);
  };
})();

