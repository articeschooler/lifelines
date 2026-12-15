/* ===== more special careers: acting (auditions, callbacks, agents, offers, releases, awards) and the military (ranks, deployments, medals, contracts) ===== */
(function () {
  const U = L.U, D = L.D, G = L.game, lib = L.events.lib, Ev = o => { lib[o.id] = o; }, W = (...o) => o;
  L.xpaths = L.xpaths || [];
  const fame = S => S.fame.followers || 0;

  /* ======================================================= ACTING ======================================================= */
  const AC = L.actor = {};
  // role templates: what the part is, what it takes to land it, and what it pays before fame
  const R = (id, name, kind, o) => Object.assign({ id, name, kind, skill: 0, fame: 0, agent: 0, rep: 0, pay: 1000, prest: 0, lead: false, kid: false, callback: false }, o);
  AC.ROLES = [
    R('extra', 'Background extra', 'film', { pay: 800, kid: true }),
    R('student', 'Student film', 'film', { pay: 300, prest: 1, kid: true }),
    R('localad', 'Local commercial', 'ad', { pay: 2500, kid: true }),
    R('kidtv', "Kids' TV show", 'tv', { skill: 15, pay: 18000, kid: true, callback: true, series: true, kidOnly: true }),
    R('stage', 'Theater production', 'stage', { skill: 25, pay: 9000, prest: 2 }),
    R('natad', 'National commercial', 'ad', { skill: 18, agent: 1, pay: 30000, callback: true }),
    R('guest', 'TV guest role', 'tv', { skill: 28, agent: 1, pay: 18000, prest: 1 }),
    R('indie', 'Indie film lead', 'film', { skill: 40, rep: 20, pay: 45000, prest: 3, lead: true, callback: true }),
    R('voice', 'Voice role in an animated film', 'voice', { skill: 35, fame: 50000, agent: 1, pay: 120000, prest: 1 }),
    R('series', 'TV series regular', 'tv', { skill: 45, agent: 1, rep: 30, pay: 160000, prest: 2, callback: true, series: true }),
    R('streaming', 'Streaming series lead', 'tv', { skill: 52, agent: 2, rep: 40, fame: 200000, pay: 450000, prest: 3, lead: true, callback: true, series: true }),
    R('studio', 'Studio film supporting role', 'film', { skill: 55, agent: 2, rep: 40, fame: 100000, pay: 400000, prest: 2, callback: true }),
    R('drama', 'Prestige drama lead', 'film', { skill: 66, agent: 2, rep: 55, pay: 1200000, prest: 5, lead: true, callback: true }),
    R('block', 'Blockbuster lead', 'film', { skill: 60, agent: 3, rep: 60, fame: 2000000, pay: 5000000, prest: 2, lead: true, callback: true, backend: true }),
    R('sequel', 'Franchise sequel lead', 'film', { skill: 60, agent: 3, rep: 65, fame: 5000000, pay: 10000000, prest: 1, lead: true, backend: true, needHit: true })
  ];
  AC.role = id => AC.ROLES.find(r => r.id === id);
  AC.AGENTS = [
    { name: 'No agent', cut: 0, rep: 0, fame: 0, auds: 2 },
    { name: 'Small local agency', cut: .1, rep: 15, fame: 0, auds: 3 },
    { name: 'Respected talent agency', cut: .12, rep: 45, fame: 100000, auds: 4 },
    { name: 'Top Hollywood agency', cut: .15, rep: 70, fame: 2000000, auds: 5 }
  ];
  // more fame, bigger checks: 10K followers pays base, 1M about 2.2x, 100M about 3.4x
  AC.fameMult = S => 1 + Math.min(1.8, Math.max(0, Math.log10(fame(S) + 1) - 4) * .45);
  AC.payFor = (S, r) => Math.round(Math.min(30000000, r.pay * AC.fameMult(S) * (1 + Math.max(0, (S.actor.rep - 50)) / 200)) / 100) * 100;
  AC.BOOK_MAX = 2;
  AC.full = S => (S.actor.proj || []).length >= AC.BOOK_MAX;
  AC.grow = (a, g) => { a.skill = Math.min(100, a.skill + g * (a.tal || 1) * Math.max(.1, 1 - a.skill / 110)); };
  AC.get = S => S.actor || (S.actor = { on: false, skill: 0, rep: 0, agent: 0, credits: [], proj: [], auds: [], offers: [], series: null, earned: 0, yrs: 0, noms: 0, wins: 0, hit: false });
  const TA = ['Last', 'Silent', 'Broken', 'Golden', 'Midnight', 'Crimson', 'Hidden', 'Lost', 'Burning', 'Northern', 'Wild', 'Distant', 'Velvet', 'Iron', 'Paper'];
  const TB = ['Harbor', 'Kingdom', 'Signal', 'Summer', 'Horizon', 'Promise', 'Echo', 'River', 'Crown', 'Avenue', 'Season', 'Garden', 'Frontier', 'Letters', 'Hour'];
  AC.title = () => 'The ' + U.pick(TA) + ' ' + U.pick(TB);
  AC.can = S => { const why = []; if (S.age < 8) why.push('I must be at least 8.'); if (S.prison) why.push('Not from prison.'); if (S.wanted) why.push('Not while I am on the run.'); return why; };
  AC.chance = (S, r, appr) => {
    const a = AC.get(S), st = S.st; let c = .17 + (a.skill - r.skill) / 100 * 1.1 + ((a.tal || 1) - 1) * .2 + (st.looks - 50) / 260 + (a.rep - r.rep) / 300 + (st.charm - 50) / 400;
    if (appr === 'prep') c += .07; else if (appr === 'improv') c += st.art >= 60 ? .12 : -.06; else if (appr === 'charm') c += (st.charm - 50) / 200; else if (appr === 'method') c += r.prest >= 3 ? .12 : -.04;
    if (a.type && a.type === r.kind && a.credits.length > 4) c += .04;
    if (r.lead && a.skill < r.skill) c -= .1;
    if (r.pay >= 1000000) c *= .45; // everyone in town wants these parts
    if (S.age > 55 && r.lead) c *= .7;
    return U.clamp(c, .03, .9);
  };
  AC.locked = (S, r) => { const a = AC.get(S); if (r.kidOnly && S.age >= 16) return 'Kids only'; if (!r.kid && S.age < 16) return 'Adults only'; if (a.agent < r.agent) return 'Needs a ' + AC.AGENTS[r.agent].name.toLowerCase(); if (fame(S) < r.fame) return 'Needs ' + U.short(r.fame).replace('$', '') + ' followers'; if (r.needHit && !a.hit) return 'Needs a blockbuster hit first'; return ''; };
  AC.rollAuds = S => {
    const a = AC.get(S), pool = AC.ROLES.filter(r => !(r.kidOnly && S.age >= 16) && !(!r.kid && S.age < 16) && r.skill <= a.skill + 25 && r.rep <= a.rep + 25 && (r.agent <= a.agent + 1) && fame(S) >= r.fame * .3 && !(r.needHit && !a.hit));
    const n = U.clamp(3 + a.agent, 3, 6), out = [];
    for (let i = 0; i < n && pool.length; i++) { const r = U.wpick(pool, x => (1 + x.skill / 30) * (x.pay >= 1000000 ? .35 : 1)); pool.splice(pool.indexOf(r), 1); out.push({ id: r.id, t: AC.title(S), done: null }); if (r.pay >= 1000000) { for (let j = pool.length - 1; j >= 0; j--) if (pool[j].pay >= 1000000) pool.splice(j, 1); } }
    a.auds = out;
  };
  L.def('actor.join', S => {
    const a = AC.get(S), why = AC.can(S); if (why.length) return L.no(why[0]); if (a.on) return L.no('I am already acting.');
    const base = 8 + (S.lessons.acting || 0) * 7 + Math.max(0, S.st.art - 40) / 3 + Math.max(0, S.st.charm - 45) / 4 + Math.max(0, S.st.looks - 50) / 6;
    if (!a.tal) a.tal = Math.round(U.clamp(U.gauss(1, .22) + (S.st.art - 50) / 300, .55, 1.5) * 100) / 100;
    Object.assign(a, { on: true, skill: Math.max(a.skill, Math.round(U.clamp(base, 6, 60))), rep: Math.max(a.rep, 5) }); AC.rollAuds(S);
    L.mark(S, 'I started chasing an acting career.', 'good'); return L.note((S.lessons.acting ? 'Those acting classes paid off. ' : '') + 'Auditions are waiting.', 'good');
  });
  L.def('actor.quit', S => { const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); a.on = false; a.series = null; a.auds = []; a.offers = []; return L.ok(S, 'I walked away from acting.', ''); });
  L.def('actor.audition', (S, i, appr) => {
    const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); const au = a.auds[i]; if (!au || au.done) return L.no('That audition is over.'); const r = AC.role(au.id), lk = AC.locked(S, r); if (lk) return L.no(lk + '.');
    const max = AC.AGENTS[a.agent].auds; if ((S.used.aud || 0) >= max) return L.no('That is all the auditions I can land this year. A better agent gets me more.');
    if (AC.full(S)) return L.no('My schedule is full this year. Two projects is the most I can shoot.');
    S.used.aud = (S.used.aud || 0) + 1; const c = AC.chance(S, r, appr); L.stat(S, 'stress', 2);
    if (appr === 'method') L.stat(S, 'stress', 4);
    if (!U.chance(c)) { au.done = 'no'; AC.grow(a, 1); return L.ok(S, U.pick(['I auditioned for ' + au.t + ' and never heard back.', 'The casting director for ' + au.t + ' said thank you, next.', 'I bombed my audition for ' + au.t + '.']), 'bad'); }
    if (r.callback) { au.done = 'cb'; S.pending.unshift({ id: 'actCallback', ctx: { i, c } }); return L.ok(S, 'I got a callback for ' + au.t + '!', 'good'); }
    au.done = 'yes'; return AC.book(S, au, r);
  });
  AC.book = (S, au, r) => {
    const a = AC.get(S), pay = AC.payFor(S, r), net = Math.round(pay * (1 - AC.AGENTS[a.agent].cut));
    L.earn(S, net, 'Acting', true); a.earned += net; a.proj.push({ id: r.id, t: au.t, pay });
    if (r.series) { a.series = { id: r.id, t: au.t, pay, seasons: 1 }; }
    L.mark(S, 'I was cast in ' + au.t + ' (' + r.name.toLowerCase() + ') for ' + U.short(pay) + '.', 'good');
    return L.note('Booked! ' + U.short(net) + ' after my agent\'s cut.', 'good');
  };
  L.def('actor.offer', (S, i, yes) => {
    const a = AC.get(S), o = a.offers[i]; if (!o) return L.no('That offer is gone.'); a.offers.splice(i, 1);
    if (!yes) { a.rep = Math.min(100, a.rep + 1); return L.ok(S, 'I passed on ' + o.t + '. Being picky has its own buzz.', ''); }
    if (AC.full(S)) { a.offers.splice(i, 0, o); return L.no('My schedule is full this year.'); }
    return AC.book(S, o, AC.role(o.id));
  });
  L.def('actor.coach', S => { const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); if (L.used(S, 'acoach')) return L.no('I already trained with a coach this year.'); const c = L.price(S, 1500 + a.skill * 60); if (!L.pay(S, c, 'Acting')) return L.no('A top acting coach costs ' + U.money(c) + '.'); L.use(S, 'acoach'); const g = U.int(3, 6); AC.grow(a, g); L.stat(S, 'art', 2); return L.ok(S, 'I trained with a private acting coach all year. Skill up.', 'good'); });
  L.def('actor.workshop', S => { const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); if (L.used(S, 'awork')) return L.no('Once a year.'); L.use(S, 'awork'); const g = U.int(1, 3); AC.grow(a, g); L.stat(S, 'charm', 1); return L.ok(S, 'I joined a free improv workshop. Skill up.', ''); });
  L.def('actor.headshots', S => { const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); if (L.used(S, 'ahead')) return L.no('Already updated them this year.'); const c = L.price(S, 600); if (!L.pay(S, c, 'Acting')) return L.no('New headshots cost ' + U.money(c) + '.'); L.use(S, 'ahead'); a.rep = Math.min(100, a.rep + 2); return L.ok(S, 'I got new headshots. Casting directors noticed.', ''); });
  L.def('actor.press', S => { const a = AC.get(S); if (!a.on) return L.no('I am not acting.'); if (L.used(S, 'apress')) return L.no('Once a year.'); const c = Math.round(5000 + fame(S) * .01); if (!L.pay(S, c, 'Acting')) return L.no('A publicity push costs ' + U.money(c) + '.'); L.use(S, 'apress'); const g = Math.round(2000 + Math.min(fame(S) * U.gauss(.03, .015), 400000)); S.fame.followers += Math.max(500, g); S.fame.acct = true; a.rep = Math.min(100, a.rep + 1); return L.ok(S, 'I hired a publicist for a press tour. +' + U.short(Math.max(500, g)).replace('$', '') + ' followers.', 'good'); });
  L.def('actor.agent', (S, tier) => {
    const a = AC.get(S), t = AC.AGENTS[tier]; if (!a.on || !t || tier < 1) return L.no('Unknown.'); if (a.agent >= tier) return L.no('I already have that level of representation.');
    if (a.rep < t.rep || fame(S) < t.fame) return L.no('They passed. They want ' + t.rep + ' industry rep' + (t.fame ? ' and ' + U.short(t.fame).replace('$', '') + ' followers' : '') + '.');
    a.agent = tier; L.mark(S, 'I signed with a ' + t.name.toLowerCase() + '.', 'good'); return L.note('New agent. More and bigger auditions.', 'good');
  });
  AC.yearly = S => {
    const a = S.actor; if (!a || !a.on) return; if (S.prison) { a.rep = Math.max(0, a.rep - 8); a.auds = []; a.offers = []; return; }
    a.yrs++;
    // projects come out: critics score, fame, reputation, experience, awards
    a.proj.forEach(pj => {
      const r = AC.role(pj.id), q = Math.round(U.clamp(a.skill * .5 + U.gauss(22, 16) + r.prest * 2 + ((a.tal || 1) - 1) * 25 + (S.st.looks - 50) / 12, 5, 100));
      const fg = Math.round((r.lead ? 3 : 1) * ({ ad: 1500, film: 8000, tv: 12000, voice: 5000, stage: 1500 }[r.kind]) * (1 + Math.sqrt(r.pay / 200000)) * (q / 60) * U.gauss(1, .3));
      S.fame.followers += Math.max(100, fg); S.fame.acct = true; a.rep = U.clamp(a.rep + (q - 55) / 9 + (r.lead ? 1 : 0) + (r.pay >= 1000000 ? 1 : 0)); AC.grow(a, U.int(1, 3) + (r.lead ? 1 : 0));
      a.credits.push({ y: S.year, t: pj.t, role: r.name, kind: r.kind, q, lead: r.lead }); a.type = r.kind;
      let line = pj.t + ' came out. Critics gave it ' + q + '%.';
      if (r.backend && q >= 65) { const bo = Math.round(pj.pay * (q - 50) / 60); L.earn(S, bo, 'Acting', true); a.earned += bo; a.hit = true; line += ' It was a box office smash, and my back-end deal paid ' + U.short(bo) + '.'; }
      else if (r.kind === 'film' && r.lead && q >= 80) a.hit = a.hit || r.id === 'block';
      if ((r.prest >= 3 || (r.lead && r.prest >= 2)) && q >= 84 && U.chance(.07 + r.prest * .03 + (q - 84) / 70)) {
        a.noms++; const win = U.chance(.12 + (q - 88) / 60 + ((a.tal || 1) - 1) * .3);
        if (win) { a.wins++; a.rep = Math.min(100, a.rep + 10); S.fame.followers += 500000; L.mark(S, 'I won the Golden Reel award for ' + pj.t + '!', 'gold'); } else L.mark(S, 'I was nominated for a Golden Reel award for ' + pj.t + '.', 'good');
      }
      L.say(S, line, q >= 70 ? 'good' : q < 35 ? 'bad' : '');
    });
    a.proj = [];
    // a running series pays every season and may be renewed or canceled
    if (a.series) {
      const s = a.series, last = a.credits.filter(c => c.t === s.t).slice(-1)[0], q = last ? last.q : 60;
      if (s.seasons > 1 || !last) { const pay = Math.round(s.pay * (1 + s.seasons * .15)), net = Math.round(pay * (1 - AC.AGENTS[a.agent].cut)); L.earn(S, net, 'Acting', true); a.earned += net; S.fame.followers += Math.round(Math.min(fame(S) * .03, 300000) + 20000); a.credits.push({ y: S.year, t: s.t, role: 'Season ' + s.seasons, kind: 'tv', q: Math.round(U.clamp(q + U.gauss(0, 8), 5, 100)), lead: true }); }
      if (U.chance(U.clamp(.35 + (q - 50) / 60, .1, .9))) { s.seasons++; L.say(S, s.t + ' was renewed for season ' + s.seasons + '.', 'good'); } else { L.mark(S, s.t + ' was canceled after ' + U.plural(s.seasons, 'season') + '.', 'bad'); a.series = null; }
    }
    // new auditions, and direct offers once I am known
    AC.rollAuds(S); a.offers = [];
    const offerOdds = (a.rep - 45) / 60 + Math.max(0, Math.log10(fame(S) + 1) - 5) * .3;
    if (S.age >= 16 && U.chance(U.clamp(offerOdds, 0, .95))) {
      const ok = AC.ROLES.filter(r => r.pay > 5000 && !r.kidOnly && r.skill <= a.skill + 5 && r.fame <= fame(S) * 1.5 && r.rep <= a.rep + 5 && !(r.needHit && !a.hit));
      for (let k = 0; k < (U.chance(.35) ? 2 : 1) && ok.length; k++) { const r = U.wpick(ok, x => x.pay >= 1000000 ? .5 : 1); ok.splice(ok.indexOf(r), 1); a.offers.push({ id: r.id, t: AC.title(S) }); }
      if (a.offers.length) L.say(S, 'My agent called: ' + U.plural(a.offers.length, 'studio wants', 'studios want') + ' me without an audition.', 'good');
    }
    a.rep = U.clamp(a.rep - 1.5 - (S.age > 60 ? 1.5 : 0));
  };
  // achievements-like extras for the legend system
  L.xpaths.push({ id: 'acting', tag: 'Fame', name: 'Actor', desc: 'Audition, land roles, get offers that grow with fame, win awards.', on: S => !!(S.actor && S.actor.on), status: S => { const a = S.actor; return a && a.on ? 'Active · skill ' + Math.round(a.skill) + ' · ' + a.credits.length + ' credits' : (a && a.credits.length ? 'Retired · ' + a.credits.length + ' credits' : 'Start auditioning at 8'); } });

  /* acting events */
  Ev({ id: 'actCallback', cat: 'Fame', dyn: true, title: 'Callback',
    text: (S, c) => { const au = S.actor.auds[c.i], r = AC.role(au.id); return 'You made it to the final round for ' + au.t + ' (' + r.name.toLowerCase() + '). The director wants to see one more read.' + (r.lead ? ' They are deciding between you and a famous name.' : ''); },
    choices: [
      { label: 'Do a chemistry read with the co-star', fx: { run: (S, c) => AC.callback(S, c, (S.st.charm - 50) / 150) } },
      { label: 'Play it exactly as rehearsed', fx: { run: (S, c) => AC.callback(S, c, .05) } },
      { label: 'Take a bold risk with the scene', fx: { run: (S, c) => AC.callback(S, c, S.actor.skill >= 55 ? .15 : -.12) } }] });
  AC.callback = (S, c, bonus) => {
    const a = S.actor, au = a.auds[c.i], r = AC.role(au.id);
    if (U.chance(U.clamp(.5 + bonus + (a.skill - r.skill) / 120, .1, .9))) { au.done = 'yes'; AC.book(S, au, r); return 'I nailed the callback. I booked ' + au.t + '!'; }
    au.done = 'no'; L.stat(S, 'happy', -4); return 'They went with someone else for ' + au.t + '. So close.';
  };
  Ev({ id: 'actTabloid', cat: 'Fame', ages: [16, 90], cool: 6, when: S => S.actor && S.actor.on && fame(S) > 200000, text: 'A tabloid prints a wild rumor about you and a co-star.', choices: [
    { label: 'Deny it publicly', o: W([.6, 'My statement killed the rumor.', { st: { stress: 4 } }], [.4, 'Denying it only made the story bigger.', { image: -8, fans: .05 }]) },
    { label: 'Lean into it for publicity', t: 'I played coy. The movie got a lot of free press.', fx: { fans: .12, image: -4, run: S => { S.actor.rep = Math.max(0, S.actor.rep - 2); } } },
    { label: 'Sue the tabloid', if: S => S.cash > 50000, o: W([.5, 'I sued and won a retraction plus damages.', { $: 80000, image: 6, tone: 'good' }], [.5, 'The lawsuit dragged on and cost me a fortune.', { $: -60000 }]) }] });
  Ev({ id: 'actMethod', cat: 'Fame', ages: [16, 80], cool: 7, when: S => S.actor && S.actor.on && S.actor.skill >= 40, text: 'A director wants you to gain 30 pounds and live as your character for months.', choices: [
    { label: 'Go full method', o: W([.6, 'I disappeared into the role. People are calling it the performance of my career.', { st: { health: -5, stress: 8 }, run: S => { S.actor.skill = Math.min(100, S.actor.skill + 5); S.actor.rep = Math.min(100, S.actor.rep + 5); } }], [.4, 'I went so deep into the role that I hurt myself.', { st: { health: -10 }, cond: 'injury', tone: 'bad' }]) },
    { label: 'Use prosthetics instead', t: 'I used prosthetics. The director grumbled, but it worked.', fx: { run: S => { S.actor.skill = Math.min(100, S.actor.skill + 1); } } },
    { label: 'Turn down the part', t: 'I said no. My health comes first.', fx: { st: { happy: 1 } } }] });
  Ev({ id: 'actDirector', cat: 'Fame', ages: [18, 80], cool: 6, when: S => S.actor && S.actor.on && S.actor.credits.length >= 2, text: 'A difficult director screams at you on set in front of the whole crew.', choices: [
    { label: 'Scream back', o: W([.4, 'The crew cheered. The director respected me after that.', { st: { grit: 2 } }], [.6, 'I got a reputation as difficult to work with.', { run: S => { S.actor.rep = Math.max(0, S.actor.rep - 8); } }]) },
    { label: 'Stay professional', t: 'I stayed calm and delivered. Word got around.', fx: { run: S => { S.actor.rep = Math.min(100, S.actor.rep + 4); } } },
    { label: 'Walk off the set', t: 'I walked off the set. The studio was furious.', fx: { image: -6, run: S => { S.actor.rep = Math.max(0, S.actor.rep - 12); } } }] });
  Ev({ id: 'actTypecast', cat: 'Fame', ages: [20, 80], cool: 8, when: S => S.actor && S.actor.on && S.actor.credits.length >= 5, text: 'You keep getting offered the same kind of role. Your agent says you are getting typecast.', choices: [
    { label: 'Take a risky role against type', o: W([.5, 'Critics raved about my range.', { run: S => { S.actor.rep = Math.min(100, S.actor.rep + 8); S.actor.type = null; } , tone: 'good' }], [.5, 'Audiences did not buy me in the new role.', { run: S => { S.actor.rep = Math.max(0, S.actor.rep - 5); } }]) },
    { label: 'Embrace it. It pays', t: 'I leaned into my type. Steady work is steady work.', fx: { $: 20000 } }] });

  /* ======================================================= MILITARY ======================================================= */
  const MI = L.mil = {};
  MI.BR = {
    army: { name: 'Army', en: ['Private', 'Specialist', 'Sergeant', 'Staff Sergeant', 'Master Sergeant', 'Sergeant Major'], of: ['Second Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'] },
    navy: { name: 'Navy', en: ['Seaman', 'Petty Officer Third Class', 'Petty Officer First Class', 'Chief Petty Officer', 'Senior Chief', 'Master Chief'], of: ['Ensign', 'Lieutenant', 'Lieutenant Commander', 'Commander', 'Captain', 'Admiral'] },
    air: { name: 'Air Force', en: ['Airman', 'Senior Airman', 'Staff Sergeant', 'Technical Sergeant', 'Master Sergeant', 'Chief Master Sergeant'], of: ['Second Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'] },
    marines: { name: 'Marines', en: ['Private', 'Lance Corporal', 'Sergeant', 'Staff Sergeant', 'Gunnery Sergeant', 'Sergeant Major'], of: ['Second Lieutenant', 'Captain', 'Major', 'Lieutenant Colonel', 'Colonel', 'General'] }
  };
  MI.PAY = { en: [32000, 40000, 52000, 64000, 82000, 105000], of: [58000, 85000, 110000, 135000, 165000, 220000] };
  MI.MEDALS = { service: 'Service Medal', valor: 'Valor Star', wound: 'Wounded in Action Medal', gallant: 'Medal of Gallantry', lead: 'Leadership Commendation', sf: 'Special Forces Tab' };
  MI.get = S => S.mil || (S.mil = { on: false, branch: null, off: false, rank: 0, yrs: 0, term: 0, perf: 60, medals: [], deploys: 0, sf: false, done: null, inRank: 0 });
  MI.rank = S => { const m = MI.get(S), b = MI.BR[m.branch]; return b ? b[m.off ? 'of' : 'en'][m.rank] : ''; };
  MI.title = S => { const m = MI.get(S); return MI.rank(S) + (m.sf ? ', Special Forces' : '') + ' · ' + (MI.BR[m.branch] || {}).name; };
  MI.pay = S => { const m = MI.get(S); return Math.round(MI.PAY[m.off ? 'of' : 'en'][m.rank] * L.wage(S) * (m.sf ? 1.2 : 1) * (1 + m.yrs * .02)); };
  MI.check = (S, off) => {
    const m = MI.get(S), why = [];
    if (m.on) why.push('I am already serving.'); if (S.age < 18) why.push('I must be 18 to enlist.'); if (S.age > 35) why.push('The cutoff to enlist is 35.');
    if (S.st.fit < 40) why.push('I need fitness 40+ to pass the physical (mine is ' + Math.round(S.st.fit) + ').');
    if ((S.crime.record || []).some(r => r.convicted)) why.push('A criminal conviction keeps me out.'); if (S.prison || S.wanted) why.push('Not right now.');
    if (S.edu.stage && S.edu.stage !== 'graduate' && ['high', 'middle', 'elementary'].includes(S.edu.stage)) why.push('I need to finish high school first.');
    if (off && !L.edu.has(S, 'bach')) why.push("Officers need a bachelor's degree.");
    if (m.done === 'dishonorable') why.push('A dishonorable discharge means no second chances.');
    return why;
  };
  L.def('mil.enlist', (S, branch, off) => {
    off = !!off; const b = MI.BR[branch]; if (!b) return L.no('Pick a branch.'); const why = MI.check(S, off); if (why.length) return L.no(why[0]);
    const m = MI.get(S); Object.assign(m, { on: true, branch, off, rank: 0, term: 4, perf: 60, inRank: 0, done: null });
    if (S.job) L.job.leave(S); if (L.edu.college(S)) { S.edu.stage = null; S.edu.sport = null; L.say(S, 'I left college to serve.'); }
    S.flags.veteran = 1; L.mark(S, 'I ' + (off ? 'was commissioned as a ' + MI.rank(S).toLowerCase() : 'enlisted') + ' in the ' + b.name + '.', 'good');
    S.pending.unshift({ id: 'milBoot', ctx: {} }); return L.note('Report to ' + (off ? 'officer school' : 'boot camp') + '.', 'good');
  });
  const on = (S, f) => { const m = MI.get(S); if (!m.on) return L.no('I am not in the military.'); if (S.prison) return L.no('Not from prison.'); return f(m); };
  L.def('mil.pt', S => on(S, m => { if (L.used(S, 'mpt')) return L.no('Already did extra PT this year.'); L.use(S, 'mpt'); L.fx(S, { fit: 4, grit: 2, health: 1 }); m.perf = U.clamp(m.perf + 4); return L.ok(S, 'I crushed extra PT every morning. Performance +4.', ''); }));
  L.def('mil.course', S => on(S, m => { if (L.used(S, 'mcourse')) return L.no('One school a year.'); L.use(S, 'mcourse'); const ok = U.chance(U.clamp(.45 + (S.st.smarts - 50) / 120 + (S.st.grit - 50) / 150, .15, .9)); if (!ok) { m.perf = U.clamp(m.perf - 2); return L.ok(S, 'I washed out of the advanced training course.', 'bad'); } m.perf = U.clamp(m.perf + 9); L.stat(S, 'smarts', 2); return L.ok(S, 'I graduated from ' + U.pick(['leadership school', 'advanced marksmanship', 'airborne school', 'an intelligence course', 'a combat medic course']) + ' at the top of my class. Performance +9.', 'good'); }));
  L.def('mil.sf', S => on(S, m => {
    if (m.sf) return L.no('I already earned my tab.'); if (L.used(S, 'msf')) return L.no('Selection only runs once a year for me.'); if (m.yrs < 2) return L.no('I need at least 2 years of service to try out.'); if (S.st.fit < 70) return L.no('I need fitness 70+ to try out.');
    if ((m.sfTries || 0) >= 3) return L.no('Three tries is the limit. Selection is closed to me now.');
    L.use(S, 'msf'); L.stat(S, 'stress', 10); m.sfTries = (m.sfTries || 0) + 1;
    if (!U.chance(U.clamp(.08 + (S.st.fit - 70) / 120 + (S.st.grit - 50) / 250, .04, .3))) { L.stat(S, 'happy', -5); return L.ok(S, 'I tried out for special forces. I made it to day 19 before they cut me.', 'bad'); }
    m.sf = true; m.perf = U.clamp(m.perf + 10); m.medals.push('sf'); L.mark(S, 'I passed special forces selection.', 'gold'); return L.note('Special forces! Pay +20%.', 'good');
  }));
  L.def('mil.deploy', S => on(S, m => { if (L.used(S, 'mdep')) return L.no('I already volunteered this year.'); L.use(S, 'mdep'); S.pending.unshift({ id: 'milDeploy', ctx: { vol: 1 } }); return L.note('I volunteered for deployment.'); }));
  L.def('mil.leave', S => on(S, m => {
    if (m.term > 0 && m.yrs < 20) { m.on = false; m.done = 'general'; L.stat(S, 'happy', -4); L.mark(S, 'I left the ' + MI.BR[m.branch].name + ' early with a general discharge.', 'bad'); return L.note('Discharged.'); }
    MI.discharge(S); return L.note('Honorable discharge.', 'good');
  }));
  MI.discharge = S => { const m = MI.get(S); m.on = false; m.done = 'honorable'; m.pension = m.yrs >= 20 ? Math.round(MI.pay(S) * Math.min(.75, .025 * m.yrs)) : 0; L.mark(S, 'I was honorably discharged from the ' + MI.BR[m.branch].name + ' after ' + U.plural(m.yrs, 'year') + ' as a ' + MI.rank(S).toLowerCase() + '.' + (m.pension ? ' My pension pays ' + U.short(m.pension) + ' a year.' : ''), 'good'); };
  MI.yearly = S => {
    const m = S.mil; if (!m) return;
    if (!m.on) { if (m.pension) L.earn(S, Math.round(m.pension * L.wage(S) / Math.max(.5, L.wage(S))), 'Military pension', true); return; }
    if (S.prison) { m.on = false; m.done = 'dishonorable'; L.mark(S, 'My conviction got me a dishonorable discharge.', 'bad'); return; }
    m.yrs++; m.inRank++; m.term--; L.earn(S, MI.pay(S), 'Military pay', true);
    m.perf = U.clamp(m.perf + U.gauss((S.st.fit - 55) / 12 + (S.st.grit - 50) / 15, 4)); L.stat(S, 'stress', 3);
    // promotion
    const top = 5, need = [1, 3, 4, 5, 6, 8][m.rank];
    if (m.rank < top && m.inRank >= need && U.chance(U.clamp(.12 + (m.perf - 55) / 140 + (m.off ? (S.st.smarts - 50) / 250 : 0) - [0, 0, .05, .12, .25, .4][m.rank], .02, .6))) {
      m.rank++; m.inRank = 0; L.stat(S, 'happy', 6); if (m.rank >= 3 && !m.medals.includes('lead')) m.medals.push('lead'); L.mark(S, 'I was promoted to ' + MI.rank(S).toLowerCase() + '.', 'good');
    }
    // deployments
    if (U.chance(.18 + (m.sf ? .12 : 0)) && !S.used.mdep) S.pending.push({ id: 'milDeploy', ctx: {} });
    if (m.term <= 0) S.pending.push({ id: 'milTerm', ctx: {} });
  };
  MI.medal = (S, k) => { const m = MI.get(S); m.medals.push(k); L.mark(S, 'I was awarded the ' + MI.MEDALS[k] + '.', k === 'gallant' ? 'gold' : 'good'); };
  L.xpaths.push({ id: 'mil', tag: 'Service', name: 'Military', desc: 'Enlist or go officer, earn rank and medals, deploy, try out for special forces.', on: S => !!(S.mil && S.mil.on), status: S => { const m = S.mil; return m && m.on ? 'Serving · ' + MI.rank(S) : m && m.done ? 'Veteran · ' + m.done + ' discharge' : 'Enlist at 18'; } });

  /* military events */
  Ev({ id: 'milBoot', cat: 'Service', dyn: true, title: 'Boot camp', text: S => 'Day one of ' + (S.mil.off ? 'officer candidate school' : 'boot camp') + '. A drill instructor is screaming an inch from your face.', choices: [
    { label: 'Give it everything', o: W([.7, 'I finished boot camp as the honor graduate of my platoon.', { st: { fit: 6, grit: 5 }, run: S => { S.mil.perf = U.clamp(S.mil.perf + 10); } , tone: 'good' }], [.3, 'I gave it everything and still barely made it through.', { st: { fit: 4, grit: 4, stress: 8 } }]) },
    { label: 'Keep your head down', t: 'I kept my head down and graduated with my unit.', fx: { st: { fit: 4, grit: 3 } } },
    { label: 'Help the recruit who is struggling', t: 'I helped a struggling recruit make it through. The instructors noticed.', fx: { st: { fit: 3, charm: 2 }, karma: 4, run: S => { S.mil.perf = U.clamp(S.mil.perf + 6); } } }] });
  Ev({ id: 'milDeploy', cat: 'Service', dyn: true, title: 'Deployment', text: S => 'Your unit is deploying overseas' + (S.mil.sf ? ' on a classified special forces mission' : '') + '. On day 40, your convoy comes under fire.', choices: [
    { label: 'Lead the charge', fx: { run: S => MI.fight(S, 'bold') } },
    { label: 'Hold your position and follow orders', fx: { run: S => MI.fight(S, 'steady') } },
    { label: 'Drag a wounded teammate to safety', fx: { run: S => MI.fight(S, 'save') } }] });
  MI.fight = (S, how) => {
    const m = MI.get(S); m.deploys++; if (!m.medals.includes('service')) m.medals.push('service'); L.stat(S, 'stress', 12);
    const risk = how === 'bold' ? .022 : how === 'save' ? .016 : .006, hurt = how === 'bold' ? .2 : how === 'save' ? .17 : .08;
    if (U.chance(risk * (m.sf ? 1.3 : 1) * (1.2 - S.st.fit / 200))) { L.health.die(S, 'wounds in combat'); return 'I did not come home.'; }
    let txt = '';
    if (U.chance(hurt)) { L.health.add(S, 'injury', true); L.stat(S, 'health', -12); MI.medal(S, 'wound'); txt = 'I was wounded and evacuated. '; }
    if (how === 'bold' && U.chance(.2)) { MI.medal(S, U.chance(.1) ? 'gallant' : 'valor'); m.perf = U.clamp(m.perf + 12); txt += 'My charge broke the ambush.'; }
    else if (how === 'save' && U.chance(.28)) { MI.medal(S, U.chance(.14) ? 'gallant' : 'valor'); m.perf = U.clamp(m.perf + 10); S.karma += 8; txt += 'My teammate lived because of me.'; }
    else { m.perf = U.clamp(m.perf + 4); txt += 'We held the line and made it back to base.'; }
    if (m.deploys >= 3 && U.chance(.2)) { L.health.add(S, 'anxiety', true); txt += ' The nightmares started after that.'; }
    return txt;
  };
  Ev({ id: 'milTerm', cat: 'Service', dyn: true, title: 'Your contract is up', text: S => 'Your ' + U.plural(4, 'year') + ' are done. You are a ' + MI.rank(S).toLowerCase() + ' with ' + U.plural(S.mil.yrs, 'year') + ' of service' + (S.mil.yrs >= 16 && S.mil.yrs < 20 ? '. Four more and you qualify for a pension.' : S.mil.yrs >= 20 ? ' and a pension waiting.' : '.'), choices: [
    { label: S => 'Re-enlist for 4 more years (bonus ' + U.short(MI.pay(S) * .25) + ')', fx: { tone: 'good', run: S => { const m = S.mil, b = Math.round(MI.pay(S) * .25); m.term = 4; L.earn(S, b, 'Military pay', true); return 'I re-enlisted and collected a ' + U.short(b) + ' bonus.'; } } },
    { label: 'Go to officer school', if: S => !S.mil.off && L.edu.has(S, 'bach'), fx: { tone: 'good', run: S => { const m = S.mil; m.off = true; m.rank = 0; m.inRank = 0; m.term = 4; return 'I went to officer school and came out a ' + MI.rank(S).toLowerCase() + '.'; } } },
    { label: 'Take an honorable discharge', fx: { run: S => { MI.discharge(S); return ''; } } }] });
  Ev({ id: 'milLetter', cat: 'Service', ages: [18, 60], cool: 4, when: S => S.mil && S.mil.on, text: 'Mail call. There is a letter from home.', choices: [
    { label: 'Read it right away', t: 'The letter made my whole week.', fx: { st: { happy: 5, stress: -5 } } },
    { label: 'Save it for a hard day', t: 'I saved the letter. On a bad day, it carried me.', fx: { st: { grit: 2, happy: 3 } } }] });
  Ev({ id: 'milCommand', cat: 'Service', ages: [20, 65], cool: 5, when: S => S.mil && S.mil.on && S.mil.rank >= 2, text: 'One of your soldiers is caught sleeping on watch.', choices: [
    { label: 'Write them up by the book', t: 'I wrote them up. Discipline matters.', fx: { run: S => { S.mil.perf = U.clamp(S.mil.perf + 3); } } },
    { label: 'Handle it quietly yourself', o: W([.7, 'I handled it myself. They never slipped again.', { st: { charm: 2 }, run: S => { S.mil.perf = U.clamp(S.mil.perf + 2); } }], [.3, 'Command found out I covered for them.', { run: S => { S.mil.perf = U.clamp(S.mil.perf - 8); } }]) }] });

  /* ======================================================= hooks ======================================================= */
  const basePaths = L.paths.yearly;
  L.paths.yearly = S => { basePaths(S); try { AC.yearly(S); } catch (e) { console.error(e); } try { MI.yearly(S); } catch (e) { console.error(e); } };
  const baseOcc = G.occupation;
  G.occupation = S => { if (S.mil && S.mil.on) return MI.title(S); if (S.actor && S.actor.on && (S.actor.credits.length || !S.job)) { const a = S.actor; return (a.wins ? 'Award-winning actor' : a.rep >= 70 ? 'Movie star' : 'Actor') + (a.series ? ' · ' + a.series.t : ''); } return baseOcc(S); };
  // veterans get a boost with voters
  if (L.pol && L.pol.odds) { const bo = L.pol.odds; L.pol.odds = S => Math.min(95, bo(S) + (S.flags.veteran && S.mil && S.mil.yrs >= 4 ? 6 : 0)); }
  // ribbons and bucket-list goals for the new careers
  const LG = L.legend;
  if (LG) {
    const i = LG.RIBBONS.findIndex(r => r.id === 'star');
    LG.RIBBONS.splice(i, 0, { id: 'icon', name: 'The Icon', desc: 'Won a Golden Reel award.', test: S => S.actor && S.actor.wins > 0 }, { id: 'hero', name: 'The Hero', desc: 'Decorated for valor in combat.', test: S => S.mil && S.mil.medals.some(k => k === 'valor' || k === 'gallant') }, { id: 'general', name: 'The General', desc: 'Reached the top military rank.', test: S => S.mil && S.mil.off && S.mil.rank >= 5 });
    LG.GOALS.push({ id: 'movie', text: 'Star in a movie', test: S => !!(S.actor && S.actor.credits.some(c => c.kind === 'film' && c.lead)), w: S => S.traits && S.traits.includes('charmer') ? 1.8 : .7 }, { id: 'serve', text: 'Serve in the military', test: S => !!(S.mil && S.mil.yrs >= 4), w: S => S.traits && S.traits.includes('athlete') ? 1.2 : .5 });
    LG.CHALLENGES.push({ id: 'oscar', name: 'Golden Reel', desc: 'Win a Golden Reel award for acting.', test: S => S.actor && S.actor.wins > 0 }, { id: 'warhero', name: 'War Hero to President', desc: 'Earn a medal for valor, then become president.', test: S => S.mil && S.mil.medals.some(k => k === 'valor' || k === 'gallant') && S.pol && S.pol.held[3] > 0 });
  }
})();
