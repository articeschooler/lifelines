/* ===== crime, courts, prison, and fame ===== */
(function () {
  const U = L.U, D = L.D, P = L.people;
  const K = L.crime = {};
  K.skill = (S, id) => { const xp = S.crime.xp, tot = U.sum(Object.values(xp)); return U.clamp(((xp[id] || 0) + tot * .25) / 14, 0, 1); };
  K.rank = sk => D.crimeRanks[Math.min(5, Math.floor(sk * 5.999))];
  K.overall = S => U.clamp(U.sum(Object.values(S.crime.xp)) / 30, 0, 1);
  // the Hothead trait makes every crime skill and stat bump 50% bigger
  K.bump = (S, b) => b > 0 && S.traits && S.traits.includes('hothead') ? b * 1.5 : b;
  K.odds = (S, c) => {
    const st = S.st, sk = K.skill(S, c.id), h = S.crime.heat;
    return { sk, succ: U.clamp(c.succ + K.bump(S, (st[c.stat] - 50) / 250 + (st.luck - 50) / 500 + sk * .28) - h * .01, .08, .97), det: U.clamp((c.det - (st.smarts - 50) / 400 + h * .02 + (S.crime.record.length ? .04 : 0)) * (1 - sk * .6), .03, .9) };
  };
  K.learn = (S, id, n) => { const before = K.rank(K.skill(S, id)); S.crime.xp[id] = (S.crime.xp[id] || 0) + n; const after = K.rank(K.skill(S, id)); if (after !== before) L.say(S, 'I am getting better at ' + D.crime[id].name.toLowerCase() + '. I would call myself ' + after.toLowerCase() + ' now.', 'good'); };
  K.arrest = (S, cid, red) => { if (S.prison || S.pending.some(p => p.id === 'court')) return; const c = D.crime[cid]; L.mark(S, 'I was arrested for ' + c.name.toLowerCase() + '.', 'bad'); S.crime.heat *= .3; L.fx(S, { happy: -8, stress: 12 }); L.events.queue(S, 'court', { cid, red: red ? 1 : 0 }); };
  L.def('crime.do', (S, id) => {
    const c = D.crime[id]; if (!c || c.hidden) return L.no('Unknown.'); if (S.prison) return L.no('I am already locked up.'); if (S.age < c.min) return L.no('I am too young for that.');
    if (c.need && Object.keys(c.need).some(k => S.st[k] < c.need[k])) return L.no('I am not sharp enough to pull that off yet.');
    if (L.used(S, 'cr' + id)) return L.no('I already tried that this year. Too hot.'); L.use(S, 'cr' + id);
    const o = K.odds(S, c), win = U.chance(o.succ), seen = U.chance(win ? o.det * .55 : Math.min(.9, o.det + .3));
    K.learn(S, id, win ? 1 : .5); L.fx(S, { grit: -1, stress: 6 }); S.karma -= c.sev * 2; S.crime.last = id;
    if (win) {
      const gain = U.round(U.int(c.earn[0], c.earn[1]) * (1 + o.sk * .5) * Math.sqrt(L.wage(S)), 10); S.cash += gain; S.crime.loot += gain; S.crime.heat += c.sev * (seen ? 3 : .6); L.stat(S, 'happy', 2);
      return L.ok(S, seen ? c.name + ' paid ' + U.money(gain) + ', but someone saw my face.' : 'I got away with ' + c.name.toLowerCase() + ' and made ' + U.money(gain) + '.', seen ? 'bad' : '');
    }
    if (seen) { K.arrest(S, id, true); return L.note('Caught in the act.', 'bad'); }
    return L.ok(S, 'I tried ' + c.name.toLowerCase() + ' and it went wrong. I got away with nothing.', 'bad');
  });
  /* a top defense attorney: expensive, can be paid from dirty money too */
  K.eliteFee = (S, cid) => { const c = D.crime[cid] || { sev: 2 }; return Math.round(40000 * Math.pow(c.sev, 1.6) * L.col(S) / 1000) * 1000; };
  K.dirtyPots = S => [S.paths && S.paths.dealer, S.paths && S.paths.mafia].filter(p => p && p.dirty > 0);
  K.funds = S => Math.max(0, S.cash) + K.dirtyPots(S).reduce((t, p) => t + p.dirty, 0);
  K.payFunds = (S, amt) => { K.dirtyPots(S).forEach(p => { const d = Math.min(p.dirty, amt); p.dirty -= d; amt -= d; }); if (amt > 0) L.charge(S, amt, 'Legal fees'); };
  /* sentencing, used by the court event */
  K.judge = (S, cid, mode) => {
    const c = D.crime[cid], juv = S.age < 18, prior = S.crime.record.filter(r => r.convicted).length;
    let pGuilty = (mode.red ? .92 : .68) - (mode.lawyer ? .3 : 0) - (S.st.charm - 50) / 400 + prior * .04;
    if (mode.elite) pGuilty = U.clamp(.5 + (mode.red ? .08 : -.06) + prior * .03, .38, .68); // a top defense team gets a lot of cases thrown out
    if (mode.plea) pGuilty = 1;
    if (!U.chance(U.clamp(pGuilty, .08, 1))) { S.crime.record.push({ a: S.age, crime: c.name, sev: c.sev, convicted: false }); L.mark(S, 'I was found not guilty of ' + c.name.toLowerCase() + '.', 'good'); return 'Not guilty. I walked out of the courtroom a free person.'; }
    const r = D.sentence[c.sev]; let yrs = U.int(r[0], r[1]) + Math.min(3, prior); if (mode.plea) yrs = Math.floor(yrs * .55); if (juv) yrs = Math.min(3, Math.ceil(yrs / 3)); if (c.sev === 1 && U.chance(.6)) yrs = 0;
    if (mode.elite && yrs > 0) yrs = U.chance(.9) ? Math.min(yrs, U.int(1, 2)) : Math.max(1, Math.ceil(yrs * .6)); // and when they lose, they usually get it down to a year or two
    S.crime.record.push({ a: S.age, crime: c.name, sev: c.sev, convicted: true, juv, yrs });
    const fine = Math.round(c.sev * U.int(400, 1500) * L.col(S)); L.charge(S, juv ? 0 : fine, 'Fines');
    if (c.sev >= 3 && !juv && S.crime.loot > 0) { const f = Math.min(Math.max(0, S.cash), Math.round(S.crime.loot * .6)); if (f > 0) { S.cash -= f; S.crime.loot = Math.round(S.crime.loot * .4); L.mark(S, 'Prosecutors seized ' + U.short(f) + ' as proceeds of crime.', 'bad'); } }
    if (L.paths) L.paths.bust(S);
    if (yrs <= 0) { L.mark(S, 'I was convicted of ' + c.name.toLowerCase() + ' and got off with ' + (juv ? 'a warning.' : 'a ' + U.money(fine) + ' fine.'), 'bad'); return 'Guilty, but no jail time.'; }
    K.jail(S, yrs); return 'Guilty. The judge gave me ' + U.plural(yrs, 'year') + (juv ? ' in juvenile detention.' : ' in prison.');
  };
  K.jail = (S, yrs) => {
    const juv = S.age < 18; S.prison = { years: yrs, served: 0, juv, good: 0 }; S.wanted = 0;
    if (S.job) { L.job.leave(S); }
    if (S.nba && S.nba.on) { S.nba.on = false; S.nba.retired = true; }
    L.mark(S, 'I was sentenced to ' + U.plural(yrs, 'year') + (juv ? ' in juvenile detention.' : ' in prison.'), 'bad'); L.fx(S, { happy: -15 });
  };
  K.release = (S, how) => { S.prison = null; S.flags.served = 1; L.fx(S, { happy: 12 }); L.mark(S, how || 'I was released. The air smells different out here.', 'good'); if (S.home.type !== 'own' && S.age >= 18) S.home = P.of(S, ['mother', 'father']).length && S.age < 26 ? { type: 'family' } : { type: 'rent', tier: 'room' }; };
  const inside = (S, key, f) => { const p = S.prison; if (!p) return L.no('I am not in prison.'); if (L.used(S, 'pr' + key)) return L.no('I already did that this year.'); L.use(S, 'pr' + key); return f(p); };
  L.def('jail.workout', S => inside(S, 'w', () => { L.fx(S, { fit: 8, stress: -4 }); return L.ok(S, 'I worked out in the yard every single day.', ''); }));
  L.def('jail.study', S => inside(S, 's', p => { L.fx(S, { smarts: 3, grit: 1 }); p.good++; if (!L.edu.has(S, 'hs') && U.chance(.4)) { S.edu.degrees.push('hs'); return L.ok(S, 'I earned my diploma through the prison education program.'); } return L.ok(S, 'I read everything in the prison library.', ''); }));
  L.def('jail.behave', S => inside(S, 'b', p => { p.good += 2; return L.ok(S, 'I kept my head down and stayed out of trouble.', ''); }));
  L.def('jail.job', S => inside(S, 'j', p => { const pay = U.int(300, 900); S.cash += pay; p.good++; return L.ok(S, 'I worked in the prison ' + U.pick(['kitchen', 'laundry', 'library', 'workshop']) + ' and earned ' + U.money(pay) + '.', ''); }));
  L.def('jail.parole', S => inside(S, 'p', p => { if (p.juv) return L.no('There is no parole in juvenile detention.'); if (p.served < p.years / 2) return L.ok(S, 'I applied for parole too early. The board did not even meet with me.', 'bad'); if (U.chance(U.clamp(.15 + p.good * .08 + S.st.charm / 400, .05, .85))) { K.release(S, 'The parole board let me out early.'); return L.note('Parole granted!', 'good'); } return L.ok(S, 'The parole board denied my application.', 'bad'); }));
  L.def('jail.escape', S => inside(S, 'e', p => { if (U.chance(U.clamp(.08 + S.st.smarts / 600 + S.st.fit / 600, .05, .3))) { S.prison = null; S.flags.escaped = 1; S.wanted = Math.max(3, p.years - p.served); L.mark(S, 'I escaped from prison. I am a fugitive now.', 'bad'); return L.note('I am out. And wanted.', 'bad'); } p.years += 2; p.good = 0; return L.ok(S, 'My escape attempt failed. Two more years were added to my sentence.', 'bad'); }));
  K.yearly = S => {
    const c = S.crime; c.heat = Math.max(0, c.heat * .6 - .2);
    if (S.prison) {
      const p = S.prison; p.served++; L.fx(S, { happy: -4, health: -1, stress: 3 }); S.people.forEach(x => { if (x.alive && x.role !== 'cellmate') P.bump(x, -2); });
      if (p.served >= p.years - Math.floor(p.good / 4)) K.release(S, p.served < p.years ? 'I was released early for good behavior.' : null);
      else if (U.chance(.3)) L.events.queue(S, U.pick(['prisonFight', 'prisonGang', 'prisonLetter']), {});
      return;
    }
    if (S.wanted) { if (U.chance(.22)) { S.wanted = 0; L.mark(S, 'The police finally caught up with me.', 'bad'); K.jail(S, U.int(3, 7)); } else if (--S.wanted <= 0) { S.wanted = 0; L.say(S, 'My case went cold. I can stop looking over my shoulder.', 'good'); } return; }
    if (c.heat > 4 && c.last && U.chance(Math.min(.5, c.heat * .03) * (S.used.dlay ? .3 : 1))) K.arrest(S, c.last, false);
  };

  /* ================= FAME ================= */
  const FA = L.fame = {};
  FA.tier = n => { let t = D.fameTiers[0][1]; D.fameTiers.forEach(x => { if (n >= x[0]) t = x[1]; }); return t; };
  const fonce = (S, k, f) => { if (L.used(S, k)) return L.no('I already did that this year.'); if (S.prison) return L.no('Not from prison.'); const r = f(S.fame); if (r.ok) L.use(S, k); return r; };
  L.def('fame.start', S => { if (S.age < 13) return L.no('I must be 13.'); if (S.fame.acct) return L.no('I already have an account.'); S.fame.acct = true; S.fame.followers += U.int(20, 140); return L.ok(S, 'I started posting online. A few people followed me.'); });
  L.def('fame.post', S => fonce(S, 'post', f => { if (!f.acct) return L.no('I need an account first.'); const st = S.st, g = Math.round((40 + f.followers * U.gauss(.09, .1)) * (.6 + (st.charm + st.looks + st.art) / 300)); if (U.chance(.035 + st.luck / 1500)) { const v = Math.round(Math.min(Math.abs(g) * U.int(8, 30), f.followers * .8) + U.int(1000, 9000)); f.followers += v; return L.ok(S, 'One of my posts went viral. I gained ' + U.num(v) + ' followers.'); } f.followers = Math.max(0, f.followers + g); return L.ok(S, 'I posted all year and ' + (g >= 0 ? 'gained ' : 'lost ') + U.num(Math.abs(g)) + ' followers.', ''); }));
  L.def('fame.sponsor', S => fonce(S, 'spon', f => { if (f.followers < 5000) return L.no('Brands want at least 5,000 followers.'); if (f.deals.length >= 2) return L.no('I am fully booked with deals.'); if (!U.chance(U.clamp(.35 + f.image / 200, .2, .9))) return L.ok(S, 'I pitched a few brands. Nobody bit.', 'bad'); const val = U.round(Math.min(f.followers, 2e8) * Math.max(.004, U.gauss(.012, .004)) * Math.sqrt(L.wage(S)), 100), d = { name: U.pick(['a sneaker brand', 'an energy drink', 'a skincare line', 'a phone maker', 'a gaming chair company', 'a meal-kit service']), val, yrs: U.int(2, 3) }; f.deals.push(d); return L.ok(S, 'I signed a deal with ' + d.name + ' worth ' + U.money(val) + ' a year.'); }));
  L.def('fame.fans', S => fonce(S, 'fans', f => { if (f.followers < 1000) return L.no('I do not have fans to meet yet.'); f.image = U.clamp(f.image + U.int(3, 7)); L.stat(S, 'happy', 3); return L.ok(S, 'I held a meet-and-greet. People had made signs.'); }));
  L.def('fame.pr', S => fonce(S, 'pr', f => { if (f.followers < 2000) return L.no('I do not need a publicist yet.'); const c = Math.round(Math.max(3000, f.followers * .01)); if (!L.pay(S, c, 'Publicist')) return L.no('A publicist costs ' + U.money(c) + '.'); f.image = U.clamp(f.image + U.int(8, 14)); return L.ok(S, 'I hired a publicist to polish my image.', ''); }));
  FA.yearly = S => {
    const f = S.fame; f.followers = Math.min(4e8, Math.max(0, Math.round(f.followers || 0))); if (!f.followers) return;
    f.followers = Math.min(4e8, Math.round(f.followers * (L.used(S, 'post') || S.job && D.career[S.job.id].star || (S.nba && S.nba.on) ? 1.02 : .93) * (f.image < 30 ? .92 : 1)));
    f.deals = f.deals.filter(d => { L.earn(S, d.val, 'Sponsorships', true); return --d.yrs > 0; });
    f.peak = Math.max(f.peak, f.followers); f.image = U.clamp(f.image + (50 - f.image) * .08);
    if (f.followers > 250000) L.stat(S, 'happy', 1.5);
    if (f.followers > 1e6 && U.chance(.18)) L.events.queue(S, U.pick(['paparazzi', 'oldPost']), {});
  };
})();

