/* ===== legend: personality traits, life goals, world travel, ribbons, the Hall of Lives, and challenges ===== */
(function () {
  const U = L.U, D = L.D, P = L.people, F = L.fin, G = L.game;
  const LG = L.legend = {};
  const has = (S, d) => L.edu.has(S, d);
  const kidsN = S => P.kids(S).length;
  const crimeFree = S => !Object.keys(S.crime.xp || {}).length && !(S.crime.record || []).length && !(S.paths.dealer && S.paths.dealer.yrs) && !(S.paths.mafia && S.paths.mafia.yrs);

  /* ---------------- traits ---------------- */
  LG.TRAITS = {
    bookworm: { name: 'Bookworm', desc: 'Learns fast. Smarts grow 40% quicker.', start: { smarts: 10 }, boost: { smarts: 1.4 } },
    athlete: { name: 'Natural athlete', desc: 'Fitness grows 40% quicker. Born with game.', start: { fit: 10, health: 4 }, boost: { fit: 1.4 } },
    charmer: { name: 'Charmer', desc: 'Charisma grows 40% quicker. People warm up fast.', start: { charm: 10, looks: 4 }, boost: { charm: 1.4 } },
    creative: { name: 'Creative', desc: 'Creativity grows 40% quicker. Music and art come easy.', start: { art: 12 }, boost: { art: 1.4 } },
    ambitious: { name: 'Ambitious', desc: 'Works harder at every job. Promotions come sooner.', start: { grit: 8 }, boost: { grit: 1.3 } },
    lucky: { name: 'Lucky', desc: 'Better lottery odds and the occasional lucky break.', start: { happy: 4 } },
    kind: { name: 'Big-hearted', desc: 'Starts with good karma. Doing good feels even better.', start: { happy: 3 }, karma: 15 },
    frugal: { name: 'Frugal', desc: 'Budgets well. Gets back 8% of yearly spending.', start: { grit: 4 } },
    hothead: { name: 'Hothead', desc: 'Tough and fearless. Crime skill pays off 50% more, but trouble finds them.', start: { grit: 6, charm: -6 } },
    wild: { name: 'Free spirit', desc: 'Happier and braver, less disciplined. Life is an adventure.', start: { happy: 8, grit: -6 }, boost: { happy: 1.2 } }
  };
  LG.has = (S, t) => !!(S.traits && S.traits.includes(t));
  const baseStat = L.stat;
  L.stat = (S, k, d) => {
    if (d > 0 && S.traits) S.traits.forEach(t => { const b = LG.TRAITS[t] && LG.TRAITS[t].boost; if (b && b[k]) d *= b[k]; });
    if (d > 0 && k === 'happy' && LG.has(S, 'kind') && S.karma > 30) d *= 1.1;
    return baseStat(S, k, d);
  };
  LG.applyTraits = S => {
    (S.traits || []).forEach(t => { const T = LG.TRAITS[t]; if (!T) return; Object.keys(T.start || {}).forEach(k => { S.st[k] = U.clamp((S.st[k] || 50) + T.start[k]); }); if (T.karma) S.karma += T.karma; });
  };
  // lottery: lucky people win more often
  const baseLotto = L.A['act.lottery'];
  L.def('act.lottery', S => {
    if (!LG.has(S, 'lucky')) return baseLotto(S);
    const r0 = Math.random; let first = true; Math.random = () => { const v = r0(); if (first) { first = false; return v / 3; } return v; };
    try { return baseLotto(S); } finally { Math.random = r0; }
  });

  /* ---------------- world travel ---------------- */
  const T = (id, name, where, cost, fx, say) => ({ id, name, where, cost, fx, say });
  LG.TRIPS = [
    T('paris', 'Paris', 'France', 2600, { happy: 7, art: 2, charm: 1 }, 'I ate croissants under the Eiffel Tower and pretended to understand French.'),
    T('tokyo', 'Tokyo', 'Japan', 3800, { happy: 8, smarts: 1, art: 1 }, 'I got lost in Tokyo for a week and loved every minute.'),
    T('rome', 'Rome', 'Italy', 2400, { happy: 7, smarts: 2 }, 'I tossed a coin in the Trevi Fountain and ate pasta twice a day.'),
    T('bali', 'Bali', 'Indonesia', 2900, { happy: 9, stress: -14, health: 2 }, 'I did yoga at sunrise in Bali. I came home a new person.'),
    T('safari', 'Safari in Kenya', 'Kenya', 6500, { happy: 10, grit: 2 }, 'I watched a lion walk past our jeep on safari.'),
    T('nyc', 'New York City', 'United States', 1800, { happy: 6, charm: 1 }, 'I saw a Broadway show and walked until my feet gave out in New York.'),
    T('iceland', 'Iceland', 'Iceland', 3400, { happy: 8, fit: 2 }, 'I saw the northern lights dance over Iceland.'),
    T('rio', 'Rio de Janeiro', 'Brazil', 2700, { happy: 9, fit: 1 }, 'I danced at Carnival in Rio until the sun came up.'),
    T('cairo', 'Cairo', 'Egypt', 2300, { happy: 6, smarts: 3 }, 'I stood in front of the pyramids and felt very small.'),
    T('sydney', 'Sydney', 'Australia', 4200, { happy: 8, fit: 2 }, 'I surfed Bondi Beach and saw the Opera House in Sydney.'),
    T('swiss', 'Swiss Alps', 'Switzerland', 4800, { happy: 8, fit: 3, stress: -10 }, 'I skied the Swiss Alps and drank hot chocolate by a fire.'),
    T('maldives', 'The Maldives', 'Maldives', 9000, { happy: 12, stress: -20 }, 'I stayed in a hut over the water in the Maldives. Pure paradise.')
  ];
  L.def('travel.go', (S, id) => {
    const t = LG.TRIPS.find(x => x.id === id); if (!t) return L.no('Unknown.'); if (S.prison) return L.no('Not from prison.'); if (S.wanted) return L.no('Not while I am on the run.');
    if (S.age < 4) return L.no('I am too little to remember a trip.'); if (L.used(S, 'trip')) return L.no('One big trip a year.');
    const kid = S.age < 18, c = kid ? 0 : Math.round(t.cost * L.col(S)); if (kid && L.wealth(S) < 2 && !U.chance(.6)) { L.use(S, 'trip'); return L.ok(S, 'I begged my parents for a trip to ' + t.name + '. We could not afford it this year.', 'bad'); }
    if (!L.pay(S, c, 'Travel')) return L.no('This trip costs ' + U.money(c) + '.'); L.use(S, 'trip');
    S.visited = S.visited || {}; const first = !S.visited[id]; S.visited[id] = (S.visited[id] || 0) + 1; L.fx(S, first ? t.fx : { happy: Math.round((t.fx.happy || 4) / 2), stress: -6 });
    if (U.chance(.08)) { const bad = U.pick(['The airline lost my luggage for the whole trip.', 'I got food poisoning on the second day.', 'It rained every single day.']); L.stat(S, 'happy', -4); return L.ok(S, (kid ? 'My family took me to ' : 'I traveled to ') + t.name + '. ' + bad, 'bad'); }
    if (U.chance(.1) && S.age >= 18 && !P.partner(S)) { P.meet(S, 'social'); return L.ok(S, t.say + ' I also met someone special on the trip.', 'good'); }
    if (first) S.story.push({ a: S.age, t: 'I visited ' + t.name + '.' });
    return L.ok(S, kid ? 'My family took me to ' + t.name + '. ' + t.say.replace(/^I /, 'I ') : t.say, first ? 'good' : '');
  });
  LG.visited = S => Object.keys(S.visited || {}).length;

  /* ---------------- life goals (a personal bucket list, three per life) ---------------- */
  const Gl = (id, text, test, w) => ({ id, text, test, w: w || (() => 1) });
  LG.GOALS = [
    Gl('rich', 'Become a millionaire', S => F.net(S) >= 1e6),
    Gl('richer', 'Reach a net worth of $25 million', S => F.net(S) >= 2.5e7, S => S.traits && S.traits.includes('ambitious') ? 2 : .6),
    Gl('home', 'Own a home', S => S.assets.some(a => a.type === 'house')),
    Gl('mansion', 'Live in a mansion', S => S.assets.some(a => a.id === 'mansion' || a.id === 'villa'), () => .5),
    Gl('marry', 'Get married', S => !!S.flags.married),
    Gl('kids3', 'Raise three kids', S => kidsN(S) >= 3),
    Gl('parent', 'Become a parent', S => kidsN(S) >= 1),
    Gl('degree', "Earn a bachelor's degree", S => has(S, 'bach'), S => S.traits && S.traits.includes('bookworm') ? 2 : 1),
    Gl('doctorate', 'Become a doctor or lawyer', S => has(S, 'med') || has(S, 'law'), S => S.traits && S.traits.includes('bookworm') ? 2 : .6),
    Gl('ceo', 'Reach the top of a career', S => !!(S.job && S.job.lvl >= 4) || !!S.ach.boss),
    Gl('founder', 'Start your own business', S => !!S.flags.founder),
    Gl('famous', 'Get one million followers', S => S.fame.followers >= 1e6, S => S.traits && S.traits.includes('charmer') ? 2 : .7),
    Gl('album', 'Release a hit album', S => !!(S.paths.music && S.paths.music.hits), S => S.traits && S.traits.includes('creative') ? 2.5 : .4),
    Gl('nba', 'Play in the NBA', S => !!(S.nba && (S.nba.on || S.nba.yrs)), S => S.traits && S.traits.includes('athlete') ? 2.5 : .3),
    Gl('elected', 'Win an election', S => !!(S.pol && S.pol.wins), () => .6),
    Gl('travel5', 'Visit five places around the world', S => LG.visited(S) >= 5, S => S.traits && S.traits.includes('wild') ? 2.5 : 1.2),
    Gl('skydive', 'Go skydiving', S => !!(S.flags.did_skydive), S => S.traits && S.traits.includes('wild') ? 2.5 : 1),
    Gl('marathon', 'Run a marathon', S => !!S.flags.marathon, S => S.traits && S.traits.includes('athlete') ? 2 : .8),
    Gl('old90', 'Live to 90', S => S.age >= 90),
    Gl('fit90', 'Reach 90 fitness', S => S.st.fit >= 90, S => S.traits && S.traits.includes('athlete') ? 2 : .6),
    Gl('genius', 'Reach 90 smarts', S => S.st.smarts >= 90, S => S.traits && S.traits.includes('bookworm') ? 2 : .6),
    Gl('pet', 'Adopt a pet', S => !!S.pet || !!S.flags.hadPet),
    Gl('sports', 'Own a sports car', S => S.assets.some(a => ['sport', 'super', 'classic'].includes(a.id)), () => .7),
    Gl('saint', 'Earn great karma', S => S.karma >= 60, S => S.traits && S.traits.includes('kind') ? 2.5 : .7),
    Gl('retire50', 'Retire comfortably by 50', S => S.age <= 50 && S.retired && F.net(S) >= 1e6, () => .5),
    Gl('friends', 'Have five close friends', S => S.people.filter(p => p.alive && p.role === 'friend' && p.rel >= 70).length >= 5)
  ];
  LG.goal = id => LG.GOALS.find(g => g.id === id);
  const CLASH = [['rich', 'richer', 'retire50'], ['parent', 'kids3'], ['home', 'mansion'], ['degree', 'doctorate'], ['fit90', 'marathon']];
  LG.rollGoals = S => {
    let pool = LG.GOALS.slice(); const out = [];
    while (out.length < 3 && pool.length) { const g = U.wpick(pool, x => x.w(S)); if (!g) break; out.push({ id: g.id, done: null }); const grp = CLASH.find(c => c.includes(g.id)) || [g.id]; pool = pool.filter(x => !grp.includes(x.id)); }
    S.goals = out;
  };
  LG.checkGoals = S => {
    if (!S.goals) return; S.goals.forEach(x => {
      if (x.done != null) return; const g = LG.goal(x.id); let ok = false; try { ok = !!g.test(S); } catch (e) { ok = false; }
      if (ok) { x.done = S.age; L.stat(S, 'happy', 10); L.mark(S, 'Life goal complete: ' + g.text.toLowerCase() + '.', 'gold'); if (S.goals.every(y => y.done != null)) L.mark(S, 'I checked off every goal on my bucket list.', 'gold'); }
    });
  };
  LG.goalsDone = S => (S.goals || []).filter(x => x.done != null).length;

  /* ---------------- challenges (chosen from the menu, tracked across all lives) ---------------- */
  const C = (id, name, desc, test, o) => Object.assign({ id, name, desc, test }, o || {});
  LG.CHALLENGES = [
    C('rags', 'Rags to Riches', 'Born into a struggling family, reach a $10 million net worth.', S => F.net(S) >= 1e7, { setup: id => { id.bg = 'poor'; } }),
    C('dropout', 'President Dropout', "Become president without a bachelor's degree.", S => S.pol && S.pol.held[3] > 0 && !has(S, 'bach')),
    C('kingpin30', 'Kingpin by 30', 'Reach the top of the drug trade before turning 31.', S => S.age <= 30 && S.paths.dealer && S.paths.dealer.rank >= 4),
    C('bigfam', 'Full Table', 'Have six children.', S => kidsN(S) >= 6),
    C('clean100', 'Clean Century', 'Live to 100 without ever committing a crime.', S => S.age >= 100 && crimeFree(S)),
    C('renaissance', 'Renaissance', 'Earn a degree, release a hit album and win an election in one life.', S => has(S, 'bach') && S.paths.music && S.paths.music.hits > 0 && S.pol && S.pol.wins > 0),
    C('romantic', 'Serial Romantic', 'Get married three times.', S => (S.flags.married || 0) >= 3),
    C('selfmade', 'Self-Made by 25', 'Reach a $1 million net worth by age 25, starting from a working-class family.', S => S.age <= 25 && F.net(S) >= 1e6, { setup: id => { id.bg = 'working'; } }),
    C('globe', 'Globetrotter', 'Visit every destination in the world travel list.', S => LG.visited(S) >= LG.TRIPS.length),
    C('saint', 'Living Saint', 'Reach 80 karma without ever committing a crime.', S => S.karma >= 80 && crimeFree(S)),
    C('redemption', 'Redemption', 'Serve time in prison, then get elected mayor.', S => !!S.flags.served && S.pol && S.pol.held[1] > 0),
    C('champion', 'Dynasty', 'Win three NBA championships.', S => S.nba && S.nba.rings >= 3),
    C('mogul', 'Mogul', 'Own three businesses, each worth at least $5 million.', S => S.biz.filter(b => b.value >= 5e6).length >= 3)
  ];
  LG.challenge = id => LG.CHALLENGES.find(c => c.id === id);
  LG.checkChallenge = S => {
    const ch = S.challenge; if (!ch || ch.done != null) return; const c = LG.challenge(ch.id); if (!c) return; let ok = false; try { ok = !!c.test(S); } catch (e) { ok = false; }
    if (ok) { ch.done = S.age; L.mark(S, 'Challenge complete: ' + c.name + '!', 'gold'); const m = L.save.meta(); m.challenges = m.challenges || {}; m.challenges[c.id] = (m.challenges[c.id] || 0) + 1; L.save.setMeta(m); if (L.hooks.toast) L.hooks.toast('Challenge complete: ' + c.name + '!', 'gold'); }
  };

  /* ---------------- ribbons: what this life will be remembered for ---------------- */
  const R = (id, name, desc, test) => ({ id, name, desc, test });
  LG.RIBBONS = [
    R('president', 'The Commander', 'Led the nation as president.', S => S.pol && S.pol.held[3] > 0),
    R('champion', 'The Champion', 'Won an NBA championship.', S => S.nba && S.nba.rings > 0),
    R('kingpin', 'The Kingpin', 'Ran the drug trade.', S => S.paths.dealer && S.paths.dealer.rank >= 4),
    R('don', 'The Don', 'Ran a crime family.', S => S.paths.mafia && S.paths.mafia.yrs >= 5),
    R('mogul', 'The Mogul', 'Built a fortune of $100 million or more.', S => (S.final ? S.final.peak : F.net(S)) >= 1e8),
    R('star', 'The Star', 'Became truly famous.', S => (S.fame.peak || S.fame.followers) >= 5e6),
    R('legend', 'The Legend', 'Released hit after hit.', S => S.paths.music && S.paths.music.hits >= 3),
    R('fighter', 'The Fighter', 'Won a UFC title.', S => S.paths.ufc && S.paths.ufc.belts > 0),
    R('convict', 'The Convict', 'Spent much of life behind bars.', S => (S.flags.jailYrs || 0) >= 12 || (S.crime.record || []).length >= 4),
    R('dreamer', 'The Dreamer', 'Completed every life goal.', S => S.goals && S.goals.length && S.goals.every(g => g.done != null)),
    R('genius', 'The Genius', 'Brilliant and highly educated.', S => S.st.smarts >= 90 && (has(S, 'med') || has(S, 'law') || has(S, 'master'))),
    R('family', 'The Matriarch', 'Raised a big family.', S => kidsN(S) >= 5),
    R('heartbreaker', 'The Heartbreaker', 'Married three or more times.', S => (S.flags.married || 0) >= 3),
    R('saint', 'The Saint', 'Lived a life of kindness.', S => S.karma >= 75),
    R('villain', 'The Villain', 'Left a trail of damage.', S => S.karma <= -60),
    R('survivor', 'The Survivor', 'Lived past 100.', S => S.age >= 100),
    R('shooting', 'The Shooting Star', 'Gone far too soon.', S => S.age < 30),
    R('rich', 'The Millionaire', 'Comfortably wealthy.', S => (S.final ? S.final.net : F.net(S)) >= 2e6),
    R('explorer', 'The Explorer', 'Saw the world.', S => LG.visited(S) >= 10),
    R('debtor', 'The Debtor', 'Died owing more than they owned.', S => (S.final ? S.final.net : F.net(S)) < -10000),
    R('joyful', 'The Joyful', 'Happy to the very end.', S => S.st.happy >= 85),
    R('worker', 'The Worker', 'Spent decades on the job.', S => (S.worked || 0) >= 35),
    R('ordinary', 'The Everyday Hero', 'Lived an ordinary, honest life.', () => true)
  ];
  LG.ribbonName = (S, r) => r.id === 'family' && S.id.gender === 'm' ? 'The Patriarch' : r.name;
  LG.ribbon = S => { const r = LG.RIBBONS.find(x => { try { return !!x.test(S); } catch (e) { return false; } }); return r; };
  LG.seal = S => {
    if (S.sealed) return; S.sealed = true; LG.checkGoals(S); LG.checkChallenge(S);
    const r = LG.ribbon(S); S.ribbon = r.id;
    const m = L.save.meta(); m.ribbons = m.ribbons || {}; m.ribbons[r.id] = (m.ribbons[r.id] || 0) + 1;
    m.hall = m.hall || []; const f = S.final || {};
    m.hall.unshift({ name: S.id.first + ' ' + S.id.last, by: S.id.by, died: S.death ? S.death.year : S.year, age: S.age, cause: S.death ? S.death.cause : '', ribbon: r.id, rname: LG.ribbonName(S, r), grade: G.grade(f.rating || G.rating(S)), net: f.net != null ? f.net : F.net(S), gen: S.gen, goals: LG.goalsDone(S), chall: S.challenge && S.challenge.done != null ? S.challenge.id : null, look: S.look });
    m.hall = m.hall.slice(0, 40); L.save.setMeta(m);
  };

  /* ---------------- hooks into the yearly tick and the end of life ---------------- */
  const baseAge = G.ageUp;
  G.ageUp = S => {
    const wasJail = !!S.prison, r = baseAge(S);
    if (r && (r.blocked)) return r;
    if (wasJail) S.flags.jailYrs = (S.flags.jailYrs || 0) + 1;
    if (S.pet) S.flags.hadPet = 1;
    if (S.alive) {
      if (LG.has(S, 'ambitious') && S.job && S.job.perf != null) S.job.perf = U.clamp(S.job.perf + 3);
      if (LG.has(S, 'kind')) S.karma += 1;
      if (LG.has(S, 'frugal') && S.age >= 18) { const spent = U.sum(Object.values((S.last && S.last.exp) || {})); if (spent > 0) L.earn(S, Math.round(spent * .08), 'Smart budgeting'); }
      if (LG.has(S, 'athlete') && S.hoops && !S.hoops.tb) { S.hoops.tb = 1; S.hoops.talent = (S.hoops.talent || 1) + .15; }
      if (LG.has(S, 'lucky') && S.age >= 6 && U.chance(.06)) L.events.queue(S, 'luckyBreak', {});
    }
    LG.checkGoals(S); LG.checkChallenge(S);
    return r;
  };
  const baseFinish = G.finish;
  G.finish = S => { const first = !S.final; baseFinish(S); if (first || !S.sealed) LG.seal(S); };
  // skydiving counts for the bucket list
  const baseAct = L.A['act.do'];
  L.def('act.do', (S, id) => { const r = baseAct(S, id); if (r && r.ok && S.used['act' + id]) { S.flags['did_' + id] = 1; LG.checkGoals(S); } return r; });

  /* ---------------- new lives and heirs ---------------- */
  const baseNew = G.newLife;
  G.newLife = cfg => {
    const S = baseNew(cfg); S.traits = (cfg.traits || []).filter(t => LG.TRAITS[t]).slice(0, 2); LG.applyTraits(S); LG.rollGoals(S);
    if (cfg.challenge && LG.challenge(cfg.challenge)) { S.challenge = { id: cfg.challenge, done: null }; L.mark(S, 'Challenge accepted: ' + LG.challenge(cfg.challenge).name + '.'); }
    if (S.traits.length) L.say(S, 'People say I am ' + U.list(S.traits.map(t => LG.TRAITS[t].name.toLowerCase())) + '.');
    return S;
  };
  const baseCont = G.continueAs;
  G.continueAs = (S, id, o) => {
    const N = baseCont(S, id, o); if (!N) return N;
    const pool = Object.keys(LG.TRAITS), inh = (S.traits || []).filter(() => U.chance(.5)); N.traits = inh.slice(0, 1);
    while (N.traits.length < 2) { const t = U.pick(pool); if (!N.traits.includes(t)) N.traits.push(t); }
    LG.applyTraits(N); LG.rollGoals(N); N.visited = {};
    if (inh.length) L.say(N, 'Like ' + S.id.first + ', I am ' + LG.TRAITS[inh[0]].name.toLowerCase() + '.');
    return N;
  };
  LG.randomTraits = () => { const k = Object.keys(LG.TRAITS), a = U.pick(k); let b = U.pick(k); while (b === a) b = U.pick(k); return [a, b]; };
  // older saves get traits, goals and an empty passport the first time they load
  LG.upgrade = S => { if (!S) return S; if (!S.traits) S.traits = []; if (!S.goals) LG.rollGoals(S); if (!S.visited) S.visited = {}; return S; };
})();
