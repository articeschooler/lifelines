/* ===== politics: mayor → governor → president ===== */
(function () {
  const U = L.U;
  const PO = L.pol = {};
  // offices in order; you must have held the one before to run for the next
  PO.OFF = [null,
    { id: 1, name: 'Mayor', age: 25, fee: 5000, pay: 140000, base: 12, need: 0 },
    { id: 2, name: 'Governor', age: 30, fee: 60000, pay: 190000, base: -8, need: 1 },
    { id: 3, name: 'President', age: 35, fee: 500000, pay: 400000, base: -40, need: 2 }];
  PO.title = S => { const p = S.pol; if (!p || !p.office) return ''; const o = PO.OFF[p.office]; return o.id === 1 ? 'Mayor of ' + S.id.city : o.id === 2 ? 'Governor' : 'President of ' + S.id.country; };
  PO.get = S => S.pol || (S.pol = { on: false, office: 0, term: 0, approval: 50, held: [0, 0, 0, 0], camp: null, wins: 0, losses: 0, scandals: 0, ex: 0 });
  const degBonus = S => { const d = S.edu.degrees; return d.includes('law') ? 12 : d.includes('master') || d.includes('mba') ? 9 : d.includes('bach') ? 6 : d.includes('hs') ? 0 : -8; };
  const fameBonus = S => Math.min(22, Math.max(0, Math.log10(Math.max(1, S.fame.followers)) - 2) * 4.5);
  // chance of winning the election the campaign is aiming at
  PO.odds = S => {
    const p = PO.get(S), c = p.camp; if (!c) return 0; const o = PO.OFF[c.office], st = S.st;
    const prev = p.office ? (p.approval - 50) * .35 : 0, inc = c.office === p.office ? 8 : 0;
    const v = o.base + 20 + degBonus(S) + fameBonus(S) * (c.office === 3 ? 1.6 : c.office === 2 ? 1.2 : 1) + (st.charm - 50) * .3 + (st.smarts - 50) * .15 + Math.min(22, c.support) + prev + inc - p.scandals * 4 - (S.crime.record.some(r => r.convicted) ? 12 : 0) + (c.office === 3 && PO.record(S) ? 22 : 0);
    return Math.round(U.clamp(v, 2, 95));
  };
  // record: best approval I left each office with; strong mayor + governor records give a big presidential bump
  PO.rec = (S, office) => { const p = PO.get(S); p.rec = p.rec || {}; p.rec[office] = Math.max(p.rec[office] || 0, Math.round(p.approval)); };
  PO.record = S => { const p = PO.get(S), r = p.rec || {}; return (r[1] || 0) > 65 && (r[2] || 0) > 65; };
  PO.check = (S, office) => {
    const p = PO.get(S), o = PO.OFF[office], why = [];
    if (!o) return ['Unknown office.'];
    if (S.age < o.age) why.push('I must be ' + o.age + ' to run for ' + o.name.toLowerCase() + '.');
    if (o.need && !(p.held[o.need] || p.office >= o.need)) why.push('I need to serve as ' + PO.OFF[o.need].name.toLowerCase() + ' first.');
    if (office === 3 && p.held[3] >= 2 && p.office !== 3) why.push('Presidents are limited to two terms.');
    if (office === 3 && p.office === 3 && p.held[3] >= 2) why.push('I have already served two terms.');
    if (p.camp) why.push('I am already running a campaign.');
    if (p.wait && p.wait[office] > S.age) why.push('The next ' + o.name.toLowerCase() + ' election is in ' + U.plural(p.wait[office] - S.age, 'year') + '.');
    if (p.office && p.term > 1 && office <= p.office) why.push('My term has ' + U.plural(p.term, 'year') + ' left.');
    if (S.prison) why.push('Not from prison.'); if (S.wanted) why.push('Not while I am a fugitive.');
    return why;
  };
  L.def('pol.run', (S, office) => {
    const p = PO.get(S), o = PO.OFF[office], why = PO.check(S, office); if (why.length) return L.no(why[0]);
    const fee = Math.round(o.fee * L.col(S)); if (!L.pay(S, fee, 'Campaign')) return L.no('Filing and staff for this race cost ' + U.money(fee) + '.');
    p.on = true; p.camp = { office, support: 0, funds: 0, acts: 0 };
    L.mark(S, 'I announced my campaign for ' + (office === 1 ? 'mayor of ' + S.id.city : office === 2 ? 'governor' : 'president') + '. The election is next year.', 'good');
    return L.note('Campaign launched. Odds now ' + PO.odds(S) + '%.', 'good');
  });
  const camp = (S, f) => { const p = PO.get(S); if (!p.camp) return L.no('I am not running a campaign.'); return f(p, p.camp, PO.OFF[p.camp.office]); };
  L.def('pol.rally', S => camp(S, (p, c) => { if (L.used(S, 'prally')) return L.no('One rally tour a year.'); L.use(S, 'prally'); const g = Math.round(U.clamp(3 + (S.st.charm - 50) / 10 + U.gauss(0, 2), 0, 10)); c.support += g; L.stat(S, 'charm', 1); S.fame.followers += 2000 * c.office; return L.ok(S, 'I toured rallies across the ' + (c.office === 1 ? 'city' : 'country') + '. Support +' + g + '.', ''); }));
  L.def('pol.fund', S => camp(S, (p, c, o) => { if (L.used(S, 'pfund')) return L.no('I already held fundraisers this year.'); L.use(S, 'pfund'); const amt = Math.round(o.fee * (.6 + S.st.charm / 100 + fameBonus(S) / 30) * U.gauss(1, .2) * L.col(S)); c.funds += amt; return L.ok(S, 'Donors gave ' + U.short(amt) + ' to my campaign.', 'good'); }));
  L.def('pol.ads', S => camp(S, (p, c, o) => { if (L.used(S, 'pads')) return L.no('My ad buy is already running.'); const cost = Math.round(o.fee * 1.5 * L.col(S)), fromFund = Math.min(c.funds, cost), mine = cost - fromFund; if (mine > 0 && !L.pay(S, mine, 'Campaign')) return L.no('An ad blitz costs ' + U.money(cost) + ' (' + U.money(c.funds) + ' in campaign funds).'); L.use(S, 'pads'); c.funds -= fromFund; const g = U.int(5, 9); c.support += g; return L.ok(S, 'TV and online ads ran for weeks. Support +' + g + '.', ''); }));
  L.def('pol.debate', S => camp(S, c0 => { const c = c0.camp; if (L.used(S, 'pdeb')) return L.no('There is one debate a year.'); L.use(S, 'pdeb'); const sc = (S.st.smarts + S.st.charm) / 2 + U.gauss(0, 14); if (sc >= 58) { c.support += 7; return L.ok(S, 'I won the debate. The clips went everywhere.', 'good'); } if (sc >= 45) { c.support += 2; return L.ok(S, 'The debate was a draw.', ''); } c.support -= 5; return L.ok(S, 'I stumbled in the debate. My numbers dipped.', 'bad'); }));
  L.def('pol.drop', S => camp(S, p => { p.camp = null; if (!p.office) p.on = false; return L.ok(S, 'I dropped out of the race.', 'bad'); }));
  // in office
  const off = (S, f) => { const p = PO.get(S); if (!p.office) return L.no('I do not hold office.'); return f(p, PO.OFF[p.office]); };
  PO.POLICY = {
    schools: ['Fund schools', 'I put more money into schools.', 2, 6],
    taxes: ['Cut taxes', 'I cut taxes.', -2, 8],
    roads: ['Fix infrastructure', 'Roads, bridges and transit got real upgrades.', 1, 5],
    police: ['Fight crime', 'I made public safety my priority.', 0, 7],
    health: ['Expand healthcare', 'More people can see a doctor now.', 1, 7]
  };
  L.def('pol.policy', (S, k) => off(S, p => { const po = PO.POLICY[k]; if (!po) return L.no('Unknown.'); if (L.used(S, 'ppol')) return L.no('I already pushed a big policy this year.'); L.use(S, 'ppol'); const d = Math.round(U.gauss(po[2] + (S.st.smarts - 50) / 20, po[3] / 2)); p.approval = U.clamp(p.approval + d); return L.ok(S, po[1] + (d > 1 ? ' People loved it. Approval +' + d + '.' : d < -1 ? ' It went over badly. Approval ' + d + '.' : ' Reactions were mixed.'), d > 1 ? 'good' : d < -1 ? 'bad' : ''); }));
  L.def('pol.press', S => off(S, p => { if (L.used(S, 'ppress')) return L.no('Once a year is plenty.'); L.use(S, 'ppress'); const d = Math.round(U.gauss((S.st.charm - 50) / 12, 3)); p.approval = U.clamp(p.approval + d); S.fame.followers += 5000 * p.office; return L.ok(S, 'I held a press conference. ' + (d >= 0 ? 'It went well.' : 'A tough question rattled me.'), d >= 0 ? '' : 'bad'); }));
  L.def('pol.bribe', S => off(S, (p, o) => { if (L.used(S, 'pbribe')) return L.no('Even I have limits. Once a year.'); L.use(S, 'pbribe'); const amt = Math.round(o.pay * (.5 + Math.random() * 1.5) * L.col(S)); S.cash += amt; S.karma -= 6; if (U.chance(.22)) { p.scandals++; p.approval = U.clamp(p.approval - 22); L.mark(S, 'A reporter exposed the ' + U.short(amt) + ' I took from a donor. Scandal.', 'bad'); return L.note('Caught.', 'bad'); } return L.ok(S, 'A friendly donor slipped me ' + U.short(amt) + '. Nobody noticed. Yet.', ''); }));
  /* president only: launching a war costs a lot of approval; a long war keeps costing more */
  PO.FOES = ['Valdoria', 'the Kesh Federation', 'Ostrava', 'the Isles of Marrow', 'Teldrin', 'the Sundar Union', 'Quarresh'];
  L.def('pol.war', S => off(S, p => {
    if (p.office !== 3) return L.no('Only the president can take the country to war.'); if (p.war) return L.no('We are already at war with ' + p.war.foe + '.');
    const foe = U.pick(PO.FOES), hit = U.int(20, 32); p.war = { foe, yrs: 0 }; p.approval = U.clamp(p.approval - hit); S.karma -= 10; L.stat(S, 'stress', 15); S.fame.followers += 3000000;
    L.mark(S, 'I launched a war against ' + foe + '. Protests filled the streets. Approval -' + hit + '.', 'bad'); return L.note('The country is at war.', 'bad');
  }));
  L.def('pol.peace', S => off(S, p => {
    if (!p.war) return L.no('We are not at war.'); const w = p.war; p.war = null;
    const r = Math.random(), d = r < .35 ? U.int(6, 12) : r < .75 ? U.int(0, 4) : -U.int(6, 12); p.approval = U.clamp(p.approval + d); L.stat(S, 'stress', -8);
    L.mark(S, d >= 6 ? 'We won the war against ' + w.foe + '. A parade went down Main Street.' : d >= 0 ? 'I signed a peace deal with ' + w.foe + '. Nobody really won.' : 'I pulled out of the war with ' + w.foe + '. It looked like a defeat.', d >= 6 ? 'good' : d < 0 ? 'bad' : '');
    return L.note('The war is over. Approval ' + (d >= 0 ? '+' : '') + d + '.', d >= 0 ? 'good' : 'bad');
  }));
  /* more presidential powers: each once a year, each with a gamble on approval */
  PO.PRES = {
    address: { name: 'Address the nation', o: [[.55, 'My prime-time address calmed the country.', 5], [.3, 'My address was fine. Nobody remembers it.', 0], [.15, 'I fumbled a line on live TV. It became a meme.', -5]] },
    trade: { name: 'Sign a trade deal', o: [[.5, 'A new trade deal brought factories and jobs home.', 7], [.3, 'The trade deal passed with little fanfare.', 1], [.2, 'Critics said the trade deal sold out workers.', -6]] },
    summit: { name: 'Host a world summit', o: [[.5, 'World leaders came to my summit and praised my leadership.', 6], [.35, 'The summit produced a lot of photos and few results.', 0], [.15, 'The summit collapsed in a public shouting match.', -7]], fame: 400000 },
    stimulus: { name: 'Send out stimulus checks', o: [[.8, 'Every household got a check. People loved it.', 9], [.2, 'The checks went out, and so did warnings about the national debt.', 2]], once: 4 },
    court: { name: 'Appoint a high court judge', o: [[.4, 'My judge was confirmed after a brutal fight.', 2], [.35, 'Half the country cheered my judge. The other half marched.', -4], [.25, 'My pick withdrew after an old scandal surfaced.', -7]] },
    veto: { name: 'Veto a big bill', o: [[.45, 'My veto held, and my base loved it.', 4], [.55, 'Congress overrode my veto. I looked weak.', -6]] },
    space: { name: 'Fund a moon mission', o: [[.6, 'The moon mission captured the country\'s imagination.', 6], [.25, 'The space program blew its budget.', -3], [.15, 'A rocket exploded on the launch pad. Thankfully no one was aboard.', -8]], once: 8 },
    disaster: { name: 'Lead disaster relief', o: [[.7, 'I flew to the disaster zone and got aid moving fast.', 8], [.3, 'Relief was slow, and the cameras caught it.', -6]] },
    dinner: { name: 'Host a state dinner', o: [[.75, 'The state dinner was elegant. The photos were everywhere.', 3], [.25, 'I mispronounced a foreign leader\'s name in my toast.', -3]], charm: 1 },
    pardon: { name: 'Issue a controversial pardon', o: [[.35, 'Supporters called my pardon an act of mercy.', 1], [.65, 'The pardon caused a firestorm.', -9]] },
    selfpardon: { name: 'Pardon myself', need: S => S.crime.record.length > 0, o: [[1, 'I pardoned myself. My record is clean. The country is furious.', -18]], run: S => { S.crime.record = []; S.karma -= 8; } }
  };
  L.def('pol.pres', (S, k) => off(S, p => {
    const a = PO.PRES[k]; if (!a) return L.no('Unknown.'); if (p.office !== 3) return L.no('Only the president can do that.'); if (a.need && !a.need(S)) return L.no('There is nothing to pardon.');
    if (L.used(S, 'pr' + k)) return L.no('Already done this year.'); p.cool = p.cool || {}; if (a.once && p.cool[k] && S.age - p.cool[k] < a.once) return L.no('I can only do that every ' + a.once + ' years.');
    L.use(S, 'pr' + k); p.cool[k] = S.age; const o = U.wpick(a.o, x => x[0]), d = Math.round(o[2] + U.gauss((S.st.charm - 50) / 25, 1.5));
    p.approval = U.clamp(p.approval + d); if (a.fame) S.fame.followers += a.fame; if (a.charm) L.stat(S, 'charm', a.charm); if (a.run) a.run(S); L.stat(S, 'stress', 2);
    return L.ok(S, o[1] + ' Approval ' + (d >= 0 ? '+' : '') + d + '.', d >= 3 ? 'good' : d <= -3 ? 'bad' : '');
  }));
  L.def('pol.resign', S => off(S, p => { const t = PO.title(S); PO.rec(S, p.office); p.office = 0; p.term = 0; p.on = !!p.camp; L.mark(S, 'I resigned as ' + U.low(t) + '.', 'bad'); return L.note('I left office.'); }));
  // yearly: campaigns resolve, salaries pay, approval drifts, terms end
  PO.yearly = S => {
    const p = S.pol; if (!p) return;
    if (p.camp) {
      const c = p.camp, o = PO.OFF[c.office], odds = PO.odds(S), win = !S.prison && U.chance(odds / 100), what = c.office === 1 ? 'mayor of ' + S.id.city : c.office === 2 ? 'governor' : 'president of ' + S.id.country;
      p.camp = null;
      if (win) {
        const re = p.office === c.office; p.wins++; p.office = c.office; p.term = 4; p.held[c.office]++; p.approval = re ? U.clamp(p.approval + 5) : U.int(52, 64); p.on = true; p.ex = 0;
        if (S.job) L.job.leave(S); S.fame.followers += [0, 20000, 300000, 5000000][c.office]; L.stat(S, 'happy', 15);
        L.mark(S, (re ? 'I was re-elected as ' : 'I won the election. I am now ') + what + ' (' + odds + '% odds going in).', 'good');
      } else { p.losses++; p.wait = p.wait || {}; p.wait[c.office] = S.age + (c.office === 1 ? 2 : 4); L.stat(S, 'happy', -10); L.mark(S, 'I lost the race for ' + what + '.', 'bad'); if (!p.office) p.on = false; }
      return;
    }
    if (!p.office) return;
    const o = PO.OFF[p.office]; L.earn(S, Math.round(o.pay * L.wage(S)), 'Government salary', true);
    p.approval = U.clamp(p.approval + U.gauss((50 - p.approval) * .12, 5)); L.stat(S, 'stress', 3 + p.office * 2);
    if (p.war) { p.war.yrs++; const d = U.int(4, 9) + p.war.yrs; p.approval = U.clamp(p.approval - d); L.say(S, 'The war with ' + p.war.foe + ' dragged on for another year. Approval -' + d + '.', 'bad'); if (p.office !== 3) p.war = null; }
    if (U.chance(.06 + p.office * .02)) { const d = U.int(-12, 10); p.approval = U.clamp(p.approval + d); L.say(S, d >= 0 ? 'A crisis hit and I handled it well.' : 'A crisis hit and the public blamed me.', d >= 0 ? 'good' : 'bad'); }
    if (p.approval < 15 && U.chance(.4)) { const t = PO.title(S); p.office = 0; p.term = 0; p.on = false; L.mark(S, 'With approval at rock bottom, I was forced out as ' + U.low(t) + '.', 'bad'); return; }
    if (--p.term <= 0) S.pending.push({ id: 'polTerm', ctx: {} });
    else L.say(S, 'Approval rating: ' + Math.round(p.approval) + '%. ' + U.plural(p.term, 'year') + ' left in my term.');
  };
  // what the end-of-term pop-up does
  PO.after = (S, a) => {
    const p = S.pol, t = PO.title(S), cur = p.office; PO.rec(S, cur); if (a !== 'again') p.war = null;
    if (a === 'up') { p.office = 0; p.term = 0; p.ex = cur; const r = L.run(S, 'pol.run', [cur + 1]); if (!p.camp) { p.on = false; return 'I tried to run for higher office, but ' + ((r && r.msg) || 'it did not work out').toLowerCase(); } return 'My term as ' + U.low(t) + ' ended, and I launched a campaign for ' + PO.OFF[cur + 1].name.toLowerCase() + '.'; }
    if (a === 'again') { p.term = 1; const r = L.run(S, 'pol.run', [cur]); p.term = 0; if (!p.camp) { p.office = 0; p.on = false; return 'I could not run again: ' + ((r && r.msg) || '').toLowerCase(); } return 'I am running for re-election.'; }
    p.office = 0; p.term = 0; p.on = false; p.ex = cur; L.mark(S, 'I stepped down after my term as ' + U.low(t) + '.', ''); return '';
  };
})();

