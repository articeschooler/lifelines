/* ===== school, careers, health ===== */
(function () {
  const U = L.U, D = L.D, P = L.people;
  const wealth = S => (D.backgrounds.find(b => b.id === S.id.bg) || { w: 2 }).w;
  L.wealth = wealth;

  /* ================= SCHOOL ================= */
  const E = L.edu = {};
  E.name = S => D.stages[S.edu.stage] || (D.programs[S.edu.stage] || {}).name || '';
  E.college = S => !!D.programs[S.edu.stage];
  E.has = (S, d) => { const g = S.edu.degrees; if (['law', 'med', 'mba', 'trade'].includes(d)) return g.includes(d) || (d === 'trade' && g.includes('assoc')); return g.some(x => D.degTier[x] >= D.degTier[d]); };
  E.letter = g => g >= 93 ? 'A' : g >= 85 ? 'B+' : g >= 78 ? 'B' : g >= 70 ? 'C+' : g >= 62 ? 'C' : g >= 50 ? 'D' : 'F';
  E.best = S => { const g = S.edu.degrees; return g.length ? g.slice().sort((a, b) => D.degTier[b] - D.degTier[a])[0] : null; };
  const begin = (S, stage) => { const e = S.edu; e.stage = stage; e.clubs = []; e.sport = null; e.effort = 1; e.grades = Math.round(U.clamp(U.gauss(e.grades || 55 + S.st.smarts * .3, 6), 35, 96)); };
  E.chance = (S, k) => {
    const p = D.programs[k], e = S.edu, st = S.st; if (!p || !E.has(S, p.need)) return 0; if (e.schol && (k === 'university' || k === 'community')) return 100; if (p.smarts && st.smarts < p.smarts - 12) return 0;
    const g = e.grades, base = { community: 96, trade: 92, university: 22 + (g - 50) * 1.6 + (st.smarts - 50) * .5, master: 40 + (g - 62) * 1.5 + (st.smarts - 55) * .6, mba: 32 + (g - 62) * 1.4 + (st.charm - 50) * .5 + Math.min(15, S.worked * 3), law: 14 + (g - 64) * 1.8 + (st.smarts - 58) * 1.2, med: 8 + (g - 68) * 1.9 + (st.smarts - 62) * 1.3 }[k];
    return Math.round(U.clamp(base, 3, 97));
  };
  L.def('edu.effort', (S, n) => { n = +n; if (![-1, 0, 1, 2].includes(n)) return L.no('Pick an effort level.'); if (!S.edu.stage) return L.no('I am not in school.'); S.edu.effort = n; return L.note(['I am skipping class.', 'I am coasting.', 'I am keeping a healthy balance.', 'I am hitting the books hard.'][n + 1]); });
  L.def('edu.club', (S, name) => { const e = S.edu; if (!D.clubs[name]) return L.no('Unknown club.'); if (!e.stage) return L.no('I am not in school.'); if (e.clubs.includes(name)) { e.clubs = e.clubs.filter(c => c !== name); return L.note('I left ' + name + '.'); } if (e.clubs.length >= 2) return L.no('Two clubs is the limit.'); e.clubs.push(name); return L.ok(S, 'I joined ' + name + '.'); });
  L.def('edu.sport', (S, name) => {
    const e = S.edu; if (!D.sports.includes(name)) return L.no('Unknown sport.'); if (!e.stage) return L.no('I am not in school.'); if (e.stage === 'elementary') return L.no('Teams start in middle school.');
    const locked = e.scholSport && E.college(S) && (e.scholType === 'hoops' || e.scholType === 'athletic');
    if (locked && name !== e.scholSport) return L.no('My scholarship is for ' + e.scholSport.toLowerCase() + '. I have to stay on that team.');
    if (e.sport === name) { if (locked) return L.no('Quitting the team would cost me my scholarship.'); e.sport = null; return L.ok(S, 'I quit the ' + name.toLowerCase() + ' team.', ''); }
    if (L.used(S, 'tryout')) return L.no('Tryouts are over for this year.'); L.use(S, 'tryout');
    if (S.st.fit < 28 && !U.chance(.4)) return L.ok(S, 'I tried out for ' + name.toLowerCase() + ' and got cut.', 'bad');
    e.sport = name; return L.ok(S, 'I made the ' + name.toLowerCase() + ' team.');
  });
  L.def('edu.drop', S => { const e = S.edu; if (!e.stage) return L.no('I am not in school.'); if (S.age < 16) return L.no('I cannot drop out before 16.'); const n = E.name(S).toLowerCase(); e.stage = null; e.dropped = !E.has(S, 'hs'); e.clubs = []; e.sport = null; L.fx(S, { happy: -3 }); L.mark(S, 'I dropped out of ' + n + '.', 'bad'); return L.note('I am out.', 'bad'); });
  L.def('edu.major', (S, m) => { if (!D.majors.includes(m)) return L.no('Pick a major.'); if (S.edu.stage !== 'university') return L.no('Only at university.'); S.edu.major = m; return L.note('My major is now ' + m + '.'); });
  L.def('edu.ged', S => { if (E.has(S, 'hs')) return L.no('I already have a diploma.'); if (S.age < 17 || S.edu.stage) return L.no('Not available right now.'); if (L.used(S, 'ged')) return L.no('I already sat the exam this year.'); const c = L.price(S, 300); if (!L.pay(S, c, 'Education')) return L.no('The exam costs ' + U.money(c) + '.'); L.use(S, 'ged'); if (U.chance(U.clamp(.3 + S.st.smarts / 110, .2, .95))) { S.edu.degrees.push('hs'); S.edu.dropped = false; L.mark(S, 'I passed the GED exam and earned my diploma.', 'good'); return L.note('Passed!', 'good'); } return L.ok(S, 'I failed the GED exam. I can try again next year.', 'bad'); });
  L.def('edu.apply', (S, k, major) => {
    const p = D.programs[k], e = S.edu; if (!p) return L.no('Unknown program.'); if (e.stage) return L.no('I am already in school.'); if (S.prison) return L.no('Not from prison.');
    if (S.age < 17) return L.no('I am too young.'); if (!E.has(S, p.need)) return L.no('I need a ' + D.degName[p.need].toLowerCase() + ' first.'); if (e.degrees.includes(p.deg)) return L.no('I already have that degree.');
    if (L.used(S, 'app' + k)) return L.no('I already applied there this year.'); L.use(S, 'app' + k);
    const ch = E.chance(S, k); if (!ch) return L.no('I do not meet the requirements.');
    if (!U.chance(ch / 100)) { L.stat(S, 'happy', -3); return L.ok(S, p.name + ' rejected my application.', 'bad'); }
    begin(S, k); e.left = p.years; e.major = p.major ? (D.majors.includes(major) ? major : 'Business') : null; const picking = major === '__pick';
    if (S.job && !S.job.part) { S.job.part = true; L.say(S, 'I cut back to part-time at work to make room for classes.'); }
    L.mark(S, 'I was accepted to ' + p.name.toLowerCase() + (e.major && !picking ? ' to study ' + e.major : '') + '.', 'good');
    if (e.scholSport && (k === 'university' || k === 'community')) { e.sport = e.scholSport; if (e.sport === 'Basketball' && L.hoops) L.hoops.get(S); L.mark(S, 'My ' + e.scholSport.toLowerCase() + ' scholarship put me straight onto the college ' + e.scholSport.toLowerCase() + ' team. Keeping the scholarship means I have to play.', 'good'); }
  });
  E.yearly = S => {
    const e = S.edu, a = S.age, st = S.st;
    if (a === 5) { begin(S, 'elementary'); L.mark(S, 'I started elementary school.'); }
    else if (a === 11 && e.stage === 'elementary') { begin(S, 'middle'); L.mark(S, 'I started middle school.'); }
    else if (a === 14 && e.stage === 'middle') { const hoop = e.sport === 'Basketball'; begin(S, 'high'); L.mark(S, 'I started high school.'); if (L.hoops) L.hoops.newSchool(S, hoop); }
    else if (a === 18 && e.stage === 'high') {
      const hoop = e.sport === 'Basketball';
      if (e.grades >= 32) {
        e.degrees.push('hs'); L.mark(S, 'I graduated from high school' + (e.grades >= 90 ? ' with honors.' : '.'), 'good');
        const ac = e.grades >= 92 ? .8 : e.grades >= 84 ? .45 : 0, ath = e.sport && st.fit >= 70 ? .5 : 0, hp = hoop && S.hoops && S.hoops.skill >= 55 ? .9 : 0, need = wealth(S) <= 1 && e.grades >= 70 ? .3 : 0;
        e.schol = Math.max(ac, ath, hp, need); e.scholType = !e.schol ? null : e.schol === hp ? 'hoops' : e.schol === ath ? 'athletic' : e.schol === ac ? 'academic' : 'need'; if (e.scholType === 'hoops') e.schol = 1; e.scholSport = e.scholType === 'hoops' ? 'Basketball' : e.scholType === 'athletic' ? e.sport : null;
        if (e.schol) L.mark(S, 'I was offered a ' + Math.round(e.schol * 100) + '% ' + ({ hoops: 'basketball', athletic: 'athletic', academic: 'academic', need: 'need-based' }[e.scholType]) + ' scholarship.', 'good');
        if (!S.prison && L.events) L.events.queue(S, 'gradCollege', {});
      } else { e.dropped = true; L.mark(S, 'I did not earn enough credits to graduate.', 'bad'); }
      e.stage = null; e.clubs = []; e.sport = null; e.wasHoop = hoop; return;
    }
    if (!e.stage) return;
    const prog = D.programs[e.stage];
    if (prog) {
      const full = Math.round(prog.cost * L.col(S) * (1 - (e.stage === 'university' || e.stage === 'community' ? e.schol || 0 : 0)));
      const folks = P.of(S, ['mother', 'father']).length && a < 26 && !S.gen2rich ? [0, .1, .35, .7, 1][wealth(S)] : 0, own = Math.round(full * (1 - folks));
      if (own > 0 && !L.pay(S, own, 'Tuition')) { const have = Math.max(0, S.cash); L.pay(S, have, 'Tuition'); L.fin.addLoan(S, { type: 'student', name: 'Student loans', bal: own - have, rate: .055, pm: .1 }); L.say(S, 'I borrowed ' + U.money(own - have) + ' in student loans for tuition.'); }
    }
    const hard = ['Engineering', 'Computer Science'].includes(e.major) || ['law', 'med'].includes(e.stage) ? -6 : 0;
    const target = 20 + st.smarts * .46 + st.grit * .26 + ({ '-1': -26, 0: -12, 1: 0, 2: 13 })[e.effort] + hard - (S.job ? 4 : 0) - (st.stress > 72 ? 5 : 0);
    e.grades = Math.round(U.clamp(e.grades + (target - e.grades) * .5 + U.gauss(0, 4)));
    if (e.effort === 2) L.fx(S, { stress: 6, smarts: 1.1, grit: 1 }); else if (e.effort === 1) L.fx(S, { smarts: .6 }); else if (e.effort === 0) L.fx(S, { happy: 2, smarts: .3 }); else L.fx(S, { happy: 3, grit: -2 });
    e.clubs.forEach(c => L.fx(S, D.clubs[c]));
    if (e.sport) { L.fx(S, { fit: 3, charm: .6 }); if (e.sport === 'Basketball' && L.hoops) L.hoops.season(S); else if (U.chance(.04)) { L.health.add(S, 'injury'); } }
    L.say(S, 'I finished the school year with ' + e.grades + '% (' + E.letter(e.grades) + ').', e.grades >= 85 ? 'good' : e.grades < 50 ? 'bad' : '');
    if ((e.effort === -1 && e.grades < 30) || (e.grades < 14 && U.chance(.5))) { L.mark(S, 'I was expelled from ' + E.name(S).toLowerCase() + '.', 'bad'); e.stage = null; e.dropped = !E.has(S, 'hs'); e.clubs = []; e.sport = null; L.stat(S, 'happy', -10); return; }
    if (prog) {
      e.left--;
      if (e.left <= 0) { e.degrees.push(prog.deg); if (prog.deg === 'bach') e.bachMajor = e.major; L.mark(S, 'I graduated with ' + (/^[aeiou]/i.test(D.degName[prog.deg]) ? 'an ' : 'a ') + D.degName[prog.deg].toLowerCase().replace("bachelor's", "bachelor's").replace('mba', 'MBA') + (e.major && prog.deg === 'bach' ? ' in ' + e.major : '') + (e.grades >= 90 ? ', with honors.' : '.'), 'good'); e.stage = null; e.clubs = []; e.sport = null; if (S.job && S.job.part) S.job.part = false; L.stat(S, 'happy', 6); }
    }
  };

  /* ================= WORK ================= */
  const J = L.job = {};
  J.ladder = c => c.star ? (c.flat ? D.flatLadder : D.starLadder) : D.ladder;
  J.title = S => S.job ? D.career[S.job.id].titles[S.job.lvl] : '';
  J.pay = S => S.job ? Math.round(S.job.sal * (S.job.part ? .5 : 1)) : 0;
  J.felon = (S, sev) => S.crime.record.some(r => r.convicted && !r.juv && r.sev >= sev);
  J.check = (S, c) => {
    const why = [], st = S.st;
    if (S.prison) why.push('I am in prison.'); if (S.age < c.min) why.push('Must be ' + c.min + ' or older.'); if (c.max && S.age > c.max) why.push('Too old to start.'); if (S.age > 68) why.push('I am past working age.');
    if (S.job && S.job.id === c.id) why.push('This is my current job.'); if (S.nba && S.nba.on) why.push('I play in the NBA.');
    if (c.ed !== 'none' && !L.edu.has(S, c.ed)) why.push('Needs ' + (/^[aeiou]/i.test(D.degName[c.ed]) ? 'an ' : 'a ') + D.degName[c.ed].toLowerCase() + '.');
    if (c.license && !S.flags.license) why.push('Needs a driver license.'); if (c.pilot && !S.flags.pilot) why.push('Needs a pilot license.');
    if (c.clean === 2 && S.crime.record.some(r => r.convicted)) why.push('My criminal record blocks this.'); if (c.clean === 1 && J.felon(S, 3)) why.push('My felony record blocks this.');
    if (S.edu.stage && !D.programs[S.edu.stage] && !c.teen && S.age < 18) why.push('Not while I am in school.');
    let gap = 0; Object.keys(c.req).forEach(k => { const d = st[k] - c.req[k]; gap += d; if (d < (c.star ? -30 : -12)) why.push('Needs ' + L.STAT_NAME[k].toLowerCase() + ' ' + c.req[k] + '+.'); });
    const n = Object.keys(c.req).length || 1; let ch;
    if (c.star) { ch = 8 + Math.max(0, gap / n) * 2.2 + (st.luck - 50) * .15; const ls = S.lessons || {}; if (c.id === 'actor') ch += Math.min(32, (ls.acting || 0) * 7) + Math.min(8, (ls.dance || 0) * 2); if (c.id === 'model') ch += Math.min(15, (ls.dance || 0) * 3); if (c.id === 'politician') ch += Math.min(20, S.fame.followers / 50000) + (L.edu.has(S, 'law') ? 15 : 0); }
    else { ch = (c.cat === 'entry' ? 76 : c.cat === 'pro' ? 54 : 40) + U.clamp(gap / n * .7, -18, 18) + (st.luck - 50) * .1; if (c.majors && c.majors.includes(S.edu.bachMajor)) ch += 14; }
    if (S.flags.ref) ch += 22; if (S.flags.refJob === c.id) ch += 15; if (S.crime.record.some(r => r.convicted && !r.juv)) ch -= 14;
    return { ok: !why.length, why, chance: Math.round(U.clamp(ch, 2, 95)) };
  };
  J.hire = (S, c, lvl) => { if (S.job) J.leave(S); const sal = U.round(c.base * L.wage(S) * J.ladder(c)[lvl || 0] * U.gauss(1, .06), 100); S.job = { id: c.id, lvl: lvl || 0, sal, perf: 60, sat: 62, yrs: 0, effort: 1, co: U.pick(D.companies), boss: P.name(S, U.pick(['m', 'f'])) + ' ' + P.last(S), part: !!S.edu.stage }; };
  J.leave = S => { const j = S.job; if (!j) return; S.jobHist.push({ t: J.title(S), y: j.yrs, co: j.co }); S.job = null; };
  L.def('job.apply', (S, id) => {
    const c = D.career[id]; if (!c) return L.no('Unknown job.'); const k = J.check(S, c); if (!k.ok) return L.no(k.why[0]);
    if (L.used(S, 'job' + id)) return L.no('I already applied there this year.'); L.use(S, 'job' + id);
    if (!U.chance(k.chance / 100)) return L.ok(S, 'I applied for a job as ' + (/^[aeiou]/i.test(c.titles[0]) ? 'an ' : 'a ') + c.titles[0].toLowerCase() + ' and never heard back.', 'bad');
    S.flags.ref = 0; J.hire(S, c); L.stat(S, 'happy', 4);
    L.mark(S, 'I was hired as ' + (/^[aeiou]/i.test(c.titles[0]) ? 'an ' : 'a ') + c.titles[0].toLowerCase() + ' at ' + S.job.co + ' for ' + U.money(J.pay(S)) + ' a year' + (S.job.part ? ', part-time.' : '.'), 'good'); return L.note('Hired!', 'good');
  });
  L.def('job.effort', (S, n) => { if (!S.job) return L.no('I do not have a job.'); S.job.effort = n; return L.note(['I am coasting at work.', 'I am doing solid work.', 'I am putting in overtime.'][n]); });
  L.def('job.raise', S => {
    const j = S.job; if (!j) return L.no('I do not have a job.'); if (D.career[j.id].star) return L.no('That is not how this career works.'); if (L.used(S, 'raise')) return L.no('I already asked this year.'); L.use(S, 'raise');
    if (U.chance(U.clamp((j.perf - 45) / 110 + (S.st.charm - 50) / 300, .03, .75))) { const pc = U.int(4, 11); j.sal = U.round(j.sal * (1 + pc / 100), 100); j.sat = U.clamp(j.sat + 5); return L.ok(S, 'I asked ' + j.boss + ' for a raise and got ' + pc + '%.'); }
    j.sat = U.clamp(j.sat - 6); if (j.perf < 40 && U.chance(.3)) { J.fire(S, 'I pushed for a raise I had not earned'); return L.note('That backfired.', 'bad'); }
    return L.ok(S, 'I asked for a raise. ' + j.boss + ' said the budget is tight.', 'bad');
  });
  L.def('job.quit', S => { if (!S.job) return L.no('I do not have a job.'); const t = J.title(S).toLowerCase(); J.leave(S); L.mark(S, 'I quit my job as ' + (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t + '.', ''); return L.note('I quit.'); });
  J.fire = (S, why) => { const t = J.title(S).toLowerCase(); J.leave(S); L.fx(S, { happy: -8, stress: 8 }); L.mark(S, 'I was fired from my job as ' + (/^[aeiou]/i.test(t) ? 'an ' : 'a ') + t + (why ? ' after ' + why : '') + '.', 'bad'); };
  J.retire = S => { const best = Math.max(S.bestSal || 0, S.job ? S.job.sal : 0); if (S.job) J.leave(S); S.retired = true; S.pension = U.round(best * (S.worked >= 20 ? .35 : S.worked >= 10 ? .22 : .1), 100); L.stat(S, 'happy', 6); L.mark(S, 'I retired' + (S.pension ? ' on a pension of ' + U.money(S.pension) + ' a year.' : '.'), 'good'); };
  L.def('job.retire', S => { if (S.age < 55) return L.no('I can retire at 55.'); if (S.retired) return L.no('I am already retired.'); J.retire(S); return L.note('Retired.', 'good'); });
  J.yearly = S => {
    const j = S.job; if (!j) return; if (S.prison) { J.leave(S); return; }
    const c = D.career[j.id], st = S.st, lad = J.ladder(c);
    j.yrs++; S.worked++;
    const target = 30 + st.smarts * .2 + st.grit * .24 + [-10, 0, 12][j.effort] + (st.health - 60) * .1 - (st.stress - 40) * .1 - (S.addict > 50 ? 9 : 0);
    j.perf = Math.round(U.clamp(j.perf + (target - j.perf) * .55 + U.gauss(0, 5) + 2));
    j.sat = Math.round(U.clamp(j.sat + (st.happy - 55) * .08 + (j.perf - 60) * .05 + U.gauss(0, 4) + [2, 0, -3][j.effort]));
    if (j.effort === 2) L.fx(S, { stress: 8 }); else if (j.effort === 0) L.fx(S, { stress: -3 });
    if (c.star) {
      const talent = U.avg(Object.keys(c.req).map(k => st[k] / c.req[k])) + (c.id === 'actor' ? Math.min(.25, ((S.lessons || {}).acting || 0) * .04) : 0);
      if (j.lvl < 4 && U.chance(U.clamp((talent - .85) / 3 + st.luck / 500 + (j.perf - 50) / 300 + .05, .04, .42))) { j.lvl++; L.mark(S, c.id === 'politician' ? 'I won my election and became ' + J.title(S).toLowerCase() + '.' : 'My career took off. I am now ' + (/^[aeiou]/i.test(J.title(S)) ? 'an ' : 'a ') + J.title(S).toLowerCase() + '.', 'good'); S.fame.followers += Math.round(2000 * Math.pow(9, j.lvl)); }
      else if (j.lvl > 0 && U.chance(.08)) { j.lvl--; L.mark(S, c.id === 'politician' ? 'I lost my re-election.' : 'My career hit a slump.', 'bad'); }
      j.sal = U.round(c.base * L.wage(S) * lad[j.lvl] * Math.max(.4, U.gauss(1, c.flat ? .05 : .3)), 100);
      if (c.max && S.age > c.max + 8 && U.chance(.4)) { L.mark(S, 'The ' + c.name.toLowerCase() + ' work dried up.', 'bad'); J.leave(S); return; }
    } else {
      if (j.perf >= 50) j.sal = U.round(j.sal * (1 + U.gauss(.04, .01)), 100);
      if (j.lvl < 4 && j.perf >= 60 && U.chance(U.clamp(.24 + (j.perf - 60) / 90 + (j.effort === 2 ? .1 : 0) + Math.min(.12, j.yrs * .02), .08, .65))) {
        j.sal = U.round(j.sal * lad[j.lvl + 1] / lad[j.lvl], 100); j.lvl++; j.sat = U.clamp(j.sat + 8); L.stat(S, 'happy', 5);
        L.mark(S, 'I was promoted to ' + J.title(S).toLowerCase() + ', earning ' + U.short(j.sal) + ' a year.', 'good');
      }
      if (j.perf < 28 && U.chance(.4)) { J.fire(S, 'a string of poor reviews'); return; }
      if (U.chance(.012)) { J.leave(S); L.mark(S, j.co + ' cut my whole department. I was laid off.', 'bad'); L.fx(S, { happy: -6, stress: 8 }); return; }
    }
    S.bestSal = Math.max(S.bestSal || 0, j.sal);
    if (S.age >= 68 && !c.star) J.retire(S);
  };

  /* ================= HEALTH ================= */
  const H = L.health = {};
  H.deathChance = (age, hp) => (age < 1 ? .003 : .000034 * Math.exp(.096 * age)) * (hp < 20 ? 4 : hp < 40 ? 2.2 : hp < 60 ? 1.35 : hp > 85 ? .7 : 1);
  H.cover = S => S.age < 18 ? 1 : S.job && !D.career[S.job.id].star ? .7 : (S.nba && S.nba.on) ? .9 : S.job ? .4 : S.retired ? .5 : .15;
  H.has = (S, id) => S.cond.find(c => c.id === id);
  H.add = (S, id, quiet) => { if (H.has(S, id)) return; const d = D.cond[id]; S.cond.push({ id, since: S.age, dx: !!d.temp || id === 'injury' }); if (!quiet) L.say(S, d.temp ? 'I came down with ' + d.name.toLowerCase() + '.' : id === 'injury' ? 'I got hurt.' : 'I have not been feeling right lately.', 'bad'); };
  H.bill = (S, id) => Math.round(D.cond[id].cost * L.col(S) * (1 - H.cover(S)));
  L.def('health.doctor', S => {
    if (L.used(S, 'doc')) return L.no('I already had a checkup this year.'); const c = L.kid(S) ? 0 : Math.round(180 * L.col(S) * (1 - H.cover(S) * .8)); if (!L.pay(S, c, 'Medical')) return L.no('A checkup costs ' + U.money(c) + '.');
    L.use(S, 'doc'); const found = S.cond.filter(x => !x.dx); found.forEach(x => { x.dx = true; }); L.stat(S, 'health', 1);
    return L.ok(S, found.length ? 'My checkup found a problem: ' + U.list(found.map(x => D.cond[x.id].name.toLowerCase())) + '.' : 'My checkup came back clean.', found.length ? 'bad' : 'good');
  });
  L.def('health.treat', (S, id) => {
    const c = S.cond.find(x => x.id === id && x.dx); if (!c) return L.no('Nothing to treat.'); if (c.treated === S.age) return L.no('I am already being treated this year.');
    const d = D.cond[id], cost = H.bill(S, id); if (!L.pay(S, cost, 'Medical')) return L.no('Treatment costs ' + U.money(cost) + '.');
    c.treated = S.age;
    if (U.chance(d.cure)) { S.cond = S.cond.filter(x => x !== c); L.stat(S, 'health', 6); return L.ok(S, 'Treatment worked. I am over ' + d.name.toLowerCase() + '.'); }
    L.stat(S, 'health', 3); return L.ok(S, d.chronic ? 'I am managing my ' + d.name.toLowerCase() + ' with treatment.' : 'Treatment for ' + d.name.toLowerCase() + ' helped, but I am not clear yet.', '');
  });
  const once = (S, k, f) => { if (L.used(S, k)) return L.no('I already did that this year.'); const r = f(); if (r.ok) L.use(S, k); return r; };
  L.def('health.gym', S => once(S, 'gym', () => { if (S.prison) return L.no('Use the prison yard.'); const c = L.price(S, 600); if (!L.pay(S, c, 'Fitness')) return L.no('A membership costs ' + U.money(c) + '.'); L.fx(S, { fit: 9, looks: 1, stress: -4 }); return L.ok(S, 'I joined a gym and actually went.'); }));
  L.def('health.run', S => once(S, 'run', () => { L.fx(S, { fit: 5, stress: -5, happy: 1 }); return L.ok(S, 'I took up running. My lungs hated it, then they did not.'); }));
  L.def('health.therapy', S => once(S, 'ther', () => { const c = L.kid(S) ? 0 : Math.round(1200 * L.col(S) * (1 - H.cover(S) * .6)); if (!L.pay(S, c, 'Medical')) return L.no('Therapy costs ' + U.money(c) + '.'); L.fx(S, { stress: -25, happy: 5 }); ['depression', 'anxiety'].forEach(id => { const x = H.has(S, id); if (x && U.chance(.5)) S.cond = S.cond.filter(y => y !== x); }); return L.ok(S, 'I started seeing a therapist. It helps to say things out loud.'); }));
  L.def('health.rehab', S => once(S, 'rehab', () => { if (S.addict < 15 && !S.hab.smoke && !S.hab.drink) return L.no('I do not need rehab.'); const c = L.price(S, 8000); if (!L.pay(S, c, 'Medical')) return L.no('Rehab costs ' + U.money(c) + '.'); S.addict = Math.max(0, S.addict - 45); S.hab.smoke = 0; S.hab.drink = Math.min(S.hab.drink, 1); L.fx(S, { health: 4, grit: 3 }); return L.ok(S, 'I checked into rehab and came out clear-headed.'); }));
  L.def('health.surgery', S => once(S, 'surg', () => { if (S.age < 18) return L.no('Adults only.'); const c = Math.round(16000 * L.col(S)); if (!L.pay(S, c, 'Medical')) return L.no('Cosmetic surgery costs ' + U.money(c) + '.'); if (U.chance(.12)) { L.fx(S, { looks: -8, happy: -8 }); return L.ok(S, 'My cosmetic surgery was botched. I look worse.', 'bad'); } L.fx(S, { looks: 9, happy: 4 }); return L.ok(S, 'I had cosmetic surgery. I look refreshed.'); }));
  L.def('health.diet', (S, n) => { S.hab.diet = n; return L.note(['I am living on fast food.', 'I am eating normally.', 'I am eating clean.'][n]); });
  L.def('health.habit', (S, k, n) => { if (S.age < 16 && n > 0) return L.no('I am too young for that.'); if (n < S.hab[k] && S.addict > 45 && !U.chance(.4)) return L.ok(S, 'I tried to cut back on ' + (k === 'smoke' ? 'smoking' : 'drinking') + ' and could not. I may need rehab.', 'bad'); S.hab[k] = n; return L.note(k === 'smoke' ? ['I do not smoke.', 'I smoke now and then.', 'I smoke a pack a day.'][n] : ['I do not drink.', 'I drink socially.', 'I drink heavily.'][n]); });
  H.cause = S => { const sev = S.cond.filter(c => D.cond[c.id].severe); if (sev.length) return D.cond[U.pick(sev).id].name.toLowerCase(); if (S.age >= 78) return U.pick(['old age', 'natural causes', 'heart failure in my sleep']); if (S.st.health < 25) return 'a sudden collapse'; if (S.age < 3) return 'a childhood illness'; return U.pick(['a car accident', 'a sudden illness', 'a fall', 'a freak accident']); };
  H.die = (S, cause) => { if (!S.alive) return; S.alive = false; S.death = { age: S.age, year: S.year, cause: cause || H.cause(S) }; S.pending = []; L.mark(S, 'I died at ' + S.age + ' of ' + S.death.cause + '.', 'bad'); };
  H.yearly = S => {
    const st = S.st, a = S.age, hb = S.hab;
    const ageHit = a < 30 ? 1 : a < 50 ? 0 : a < 65 ? -1.1 : a < 80 ? -2.4 : -4.2;
    L.stat(S, 'health', ageHit + (st.fit - 50) / 26 + [-1.2, 0, 1][hb.diet] - hb.smoke * 1.4 - (hb.drink === 2 ? 1.5 : 0) - (st.stress > 72 ? 2 : 0) + U.gauss(0, 1.4));
    L.stat(S, 'fit', (a > 30 ? -1.6 : -.6) - (st.fit > 70 ? 1.5 : 0) + [-1, 0, .8][hb.diet] + (a < 13 ? 1.2 : 0));
    L.stat(S, 'stress', -5 + (st.stress < 25 ? 3 : 0)); L.stat(S, 'happy', (55 - st.happy) * .13 - (st.stress > 70 ? 2 : 0)); ['smarts', 'charm', 'grit', 'art'].forEach(k => { if (st[k] > 75) L.stat(S, k, -.5); });
    if (a > 35) L.stat(S, 'looks', -.45 + (st.fit > 60 ? .2 : 0)); if (a > 70) L.stat(S, 'smarts', -.4);
    S.addict = U.clamp(S.addict + hb.smoke * 5 + (hb.drink === 2 ? 6 : hb.drink ? 1 : 0) - 2);
    const r = (id, p) => { if (!H.has(S, id) && U.chance(p)) H.add(S, id, id !== 'flu' && id !== 'injury' ? true : false); };
    r('flu', .07); r('depression', st.happy < 30 ? .14 : .012); r('anxiety', st.stress > 70 ? .1 : .01); if (a < 14) r('asthma', .004);
    if (a > 35) { r('hypertension', .012 + (st.fit < 35 ? .02 : 0) + (st.stress > 65 ? .015 : 0)); r('diabetes', .006 + (hb.diet === 0 ? .018 : 0) + (st.fit < 30 ? .012 : 0)); }
    if (a > 45) { r('heart', .006 + (H.has(S, 'hypertension') ? .014 : 0) + hb.smoke * .008 + (a > 65 ? .012 : 0)); r('cancer', .004 + hb.smoke * .007 + (a > 60 ? .008 : 0)); r('lung', hb.smoke * .012); r('liver', hb.drink === 2 ? .02 : .001); }
    S.cond = S.cond.filter(c => {
      const d = D.cond[c.id]; let hit = d.hit; if (c.treated === a || c.treated === a - 1) hit *= .35;
      if (d.temp && a > c.since) { return false; }
      if (!d.temp && !c.dx && U.chance(d.severe ? .35 : .2)) { c.dx = true; L.say(S, 'I was diagnosed with ' + d.name.toLowerCase() + '.', 'bad'); }
      if (c.dx && d.chronic && H.cover(S) >= .7 && c.treated !== a) { c.treated = a; hit *= .35; }
      L.stat(S, 'health', -hit); if (d.mood) L.stat(S, 'happy', d.mood * .5); return true;
    });
    if (st.health <= 0 || U.chance(H.deathChance(a, st.health))) H.die(S);
  };
})();

