/* ===== event engine and library ===== */
(function () {
  const U = L.U, D = L.D, P = L.people;
  const E = L.events = {}, lib = E.lib = {};
  const T = o => { lib[o.id] = o; };
  const fmt = (s, c) => String(s).replace(/\{(\w+)\}/g, (m, k) => c && c[k] != null ? c[k] : m);
  const can = (S, x) => S.cash >= Math.round(x * L.col(S));
  const office = S => S.job && !D.career[S.job.id].star && !S.prison;
  const free = S => !S.prison;
  function apply(S, fx, ctx) {
    if (!fx) return;
    if (fx.st) L.fx(S, fx.st);
    if (fx.$) { const v = Math.round(fx.$ * L.col(S)); if (v > 0) L.earn(S, v, 'Windfalls'); else L.charge(S, -v, 'Surprises'); }
    if (fx.rel) (Array.isArray(fx.rel[0]) ? fx.rel : [fx.rel]).forEach(r => { if (r[0] === 'parents') P.of(S, ['mother', 'father']).forEach(p => P.bump(p, r[1])); else P.bump(P.find(S, ctx[r[0] + 'Id']), r[1]); });
    if (fx.grades && S.edu.stage) S.edu.grades = U.clamp(S.edu.grades + fx.grades);
    if (fx.job && S.job) { const j = S.job; if (fx.job.perf) j.perf = U.clamp(j.perf + fx.job.perf); if (fx.job.sat) j.sat = U.clamp(j.sat + fx.job.sat); if (fx.job.pay) j.sal = U.round(j.sal * (1 + fx.job.pay), 100); }
    if (fx.fire && S.job) L.job.fire(S, fx.fire);
    if (fx.fans) { S.fame.followers = Math.max(0, Math.round(S.fame.followers * (1 + fx.fans))); }
    if (fx.image) S.fame.image = U.clamp(S.fame.image + fx.image);
    if (fx.cond) L.health.add(S, fx.cond, true);
    if (fx.heat) S.crime.heat += fx.heat;
    if (fx.karma) S.karma += fx.karma;
    if (fx.flag) S.flags[fx.flag] = 1;
    if (fx.mark) S.story.push({ a: S.age, t: fmt(fx.mark, ctx) });
    if (fx.add && ctx.np) { ctx.np.role = fx.add; ctx.np.since = S.age; if (!S.people.includes(ctx.np)) S.people.push(ctx.np); if (fx.add === 'partner') S.flags.dated = 1; }
    if (fx.run) return fx.run(S, ctx);
  }
  function context(S, t) {
    const c = {}, need = t.need || [], set = (k, p) => { if (!p) return false; c[k] = p.first; c[k + 'Id'] = p.id; c[k + 'Full'] = P.full(p); c[k + 'Role'] = P.label(p).toLowerCase(); return true; };
    for (const n of need) {
      if (n === 'friend') { if (!set('friend', U.pick(P.of(S, ['friend']).concat([null]).filter(Boolean)) || null)) return null; }
      else if (n === 'partner') { if (!set('partner', P.partner(S))) return null; }
      else if (n === 'parent') { if (!set('parent', U.pick(P.of(S, ['mother', 'father', 'guardian'])) || null)) return null; }
      else if (n === 'sibling') { if (!set('sibling', U.pick(P.of(S, ['sibling'])) || null)) return null; }
      else if (n === 'elder') { if (!set('elder', U.pick(S.people.filter(p => p.alive && p.age >= 58 && P.FAMILY.includes(p.role))) || null)) return null; }
      else if (n === 'kid') { if (!set('kid', U.pick(P.kids(S).filter(k => k.alive && (!t.kidAge || (k.age >= t.kidAge[0] && k.age <= t.kidAge[1])))) || null)) return null; }
      else if (n === 'np') { const a = S.age, p = P.make(S, { age: a < 18 ? Math.max(5, a + U.int(-1, 1)) : U.int(Math.max(18, a - 7), a + 8), rel: 35 }); c.np = p; c.npFirst = p.first; c.npFull = P.full(p); }
    }
    c.co = P.name(S, U.pick(['m', 'f'])); if (S.job) { c.boss = S.job.boss.split(' ')[0]; c.company = S.job.co; }
    c.city = S.id.city; return c;
  }
  E.queue = (S, id, ctx) => { if (lib[id]) S.pending.push({ id, ctx: ctx || {} }); };
  E.current = S => {
    const pe = S.pending[0]; if (!pe) return null; const t = lib[pe.id]; if (!t) { S.pending.shift(); return E.current(S); }
    const c = pe.ctx;
    // an event can go stale before it is shown (the audition list rolled over, the office was lost): drop it quietly
    try { return { id: t.id, cat: t.cat || 'Life', title: (typeof t.title === 'function' ? t.title(S, c) : t.title) || '', text: fmt(typeof t.text === 'function' ? t.text(S, c) : t.text, c), choices: t.choices.map((ch, i) => ({ i, label: fmt(typeof ch.label === 'function' ? ch.label(S, c) : ch.label, c), ok: ch.if ? !!ch.if(S, c) : true })) }; } catch (e) { S.pending.shift(); return E.current(S); }
  };
  E.choose = (S, i) => {
    const pe = S.pending[0]; if (!pe) return null; const t = lib[pe.id], c = pe.ctx, ch = t.choices[i];
    if (!ch || (ch.if && !ch.if(S, c))) return { text: 'That is not possible right now.', tone: 'bad', stay: true };
    S.pending.shift();
    const o = ch.o ? U.wpick(ch.o, x => x[0]) : null, res = o ? { t: o[1], fx: o[2] } : { t: ch.t, fx: ch.fx };
    let txt = res.t || ''; let r; try { r = apply(S, res.fx, c); } catch (e) { r = 'Things did not go the way I expected.'; if (typeof console !== 'undefined') console.warn('event ' + pe.id, e); } if (typeof r === 'string') txt = r;
    txt = fmt(txt, c); const tone = (res.fx && res.fx.tone) || ''; if (txt) L.say(S, txt, tone);
    return { text: txt, tone };
  };
  E.eligible = (S, t) => { if (t.dyn) return false; if (t.ages && (S.age < t.ages[0] || S.age > t.ages[1])) return false; const seen = S.seen[t.id]; if (seen != null && (t.once || S.age - seen < (t.cool || 3))) return false; return !t.when || !!t.when(S); };
  E.roll = S => {
    if (!S.alive) return; const pool = Object.values(lib).filter(t => E.eligible(S, t) && (!S.prison || t.jail));
    let n = S.age < 4 ? (U.chance(.3) ? 1 : 0) : (U.chance(.85) ? 1 : 0) + (U.chance(.3) ? 1 : 0);
    const used = {};
    for (let k = 0; k < 6 && n > 0; k++) {
      const t = U.wpick(pool.filter(x => !used[x.id]), x => typeof x.w === 'function' ? x.w(S) : (x.w || 1)); if (!t) break; used[t.id] = 1;
      const c = context(S, t); if (!c) continue; S.seen[t.id] = S.age; E.queue(S, t.id, c); n--;
    }
  };
  const W = (...o) => o;

  /* ====================== CHILDHOOD ====================== */
  T({ id: 'firstWord', cat: 'Family', ages: [1, 2], once: true, w: 5, need: ['parent'], text: 'Your family is gathered around, waiting for your first word.', choices: [
    { label: 'Say "{parent}"', t: 'My first word was "{parent}". There were happy tears.', fx: { rel: ['parent', 8], tone: 'good' } },
    { label: 'Say "No!"', t: 'My first word was "No!" Everyone agreed that tracked.', fx: { st: { grit: 2 } } },
    { label: 'Say "Cookie"', t: 'My first word was "cookie". I got one.', fx: { st: { happy: 3 } } }] });
  T({ id: 'imaginary', cat: 'Life', ages: [3, 6], once: true, text: 'You have an imaginary friend named Mr. Buttons. Your parents think it is time to say goodbye.', choices: [
    { label: 'Keep Mr. Buttons', t: 'I refused to give up Mr. Buttons. We had many more adventures.', fx: { st: { art: 3, happy: 2 } } },
    { label: 'Say goodbye', t: 'I waved goodbye to Mr. Buttons. Growing up is strange.', fx: { st: { grit: 2 } } }] });
  T({ id: 'bully', cat: 'School', ages: [6, 14], cool: 4, when: S => !!S.edu.stage, text: 'A bigger kid shoves you in the hallway and takes your lunch.', choices: [
    { label: 'Fight back', o: W([.45, 'I swung first. The bully left me alone after that.', { st: { grit: 3, happy: 2 }, tone: 'good' }], [.55, 'I swung and missed. I ate my lunch in the nurse\'s office.', { st: { health: -3, happy: -4 }, tone: 'bad' }]) },
    { label: 'Tell a teacher', t: 'I told a teacher. The bully got detention, and I got called a snitch.', fx: { st: { happy: -1, smarts: 1 } } },
    { label: 'Make them laugh', o: W([.5, 'I cracked a joke. The bully laughed so hard they forgot to be mean.', { st: { charm: 4, happy: 2 }, tone: 'good' }], [.5, 'My joke did not land.', { st: { happy: -3 } }]) }] });
  T({ id: 'strayDog', cat: 'Life', ages: [5, 15], cool: 9, need: ['parent'], when: S => !S.pet, text: 'A scruffy dog follows you home and will not leave.', choices: [
    { label: 'Beg {parent} to keep it', o: W([.6, '{parent} sighed and said yes. I have a dog now.', { st: { happy: 9 }, tone: 'good', mark: 'I adopted a stray dog.', run: S => { S.pet = { name: U.pick(['Biscuit', 'Scout', 'Pepper', 'Moose', 'Ziggy', 'Bandit']), kind: 'dog', age: 2 }; } }], [.4, '{parent} said no. I cried for a week.', { st: { happy: -4 }, rel: ['parent', -4] }]) },
    { label: 'Find its owner', t: 'I put up posters and found the owner. They gave me $20 and a hug.', fx: { $: 20, st: { happy: 3 }, karma: 4, tone: 'good' } },
    { label: 'Shoo it away', t: 'I chased the dog off. It looked back twice.', fx: { st: { happy: -2 }, karma: -2 } }] });
  T({ id: 'lostWallet', cat: 'Life', ages: [8, 85], cool: 9, text: 'You find a wallet on the sidewalk with $240 and an ID inside.', choices: [
    { label: 'Return it with the cash', o: W([.5, 'I returned the wallet. The owner insisted I take $50.', { $: 50, st: { happy: 4 }, karma: 6, tone: 'good' }], [.5, 'I returned the wallet. It felt good.', { st: { happy: 4 }, karma: 6, tone: 'good' }]) },
    { label: 'Return it, keep the cash', t: 'I mailed back the wallet. The cash stayed with me.', fx: { $: 240, karma: -4 } },
    { label: 'Keep everything', t: 'I kept the wallet. Finders keepers.', fx: { $: 240, st: { grit: -1 }, karma: -8 } }] });
  T({ id: 'scienceFair', cat: 'School', ages: [8, 14], cool: 4, when: S => !!S.edu.stage, text: 'The science fair is next week and you have nothing.', choices: [
    { label: 'Build a volcano, a classic', t: 'My volcano erupted on cue. Third place.', fx: { st: { smarts: 1, happy: 2 }, grades: 2 } },
    { label: 'Attempt something ambitious', o: W([1, '', { run: S => S.st.smarts + U.int(-20, 20) > 62 ? (L.fx(S, { smarts: 3, happy: 5 }), S.edu.grades = U.clamp(S.edu.grades + 5), 'My homemade weather station won first place.') : (L.fx(S, { happy: -2, smarts: 1 }), 'My project caught fire. Briefly. I learned a lot.') }]) },
    { label: 'Copy a project from the internet', o: W([.6, 'Nobody noticed. I got a B.', { grades: 2, st: { grit: -2 } }], [.4, 'The teacher had seen that exact project before.', { grades: -6, st: { happy: -3 }, tone: 'bad' }]) }] });
  T({ id: 'divorce', cat: 'Family', ages: [4, 16], once: true, w: .5, when: S => P.of(S, ['mother']).length && P.of(S, ['father']).length, text: 'Your parents sit you down. They are getting a divorce.', choices: [
    { label: 'Ask to live with Mom', t: 'My parents divorced. I stayed with my mother.', fx: { st: { happy: -8, stress: 8 }, tone: 'bad', mark: 'My parents divorced.', run: S => { P.bump(P.of(S, ['father'])[0], -12); } } },
    { label: 'Ask to live with Dad', t: 'My parents divorced. I stayed with my father.', fx: { st: { happy: -8, stress: 8 }, tone: 'bad', mark: 'My parents divorced.', run: S => { P.bump(P.of(S, ['mother'])[0], -12); } } },
    { label: 'Say nothing and go to your room', t: 'My parents divorced. I split my time between two homes.', fx: { st: { happy: -10, stress: 10, grit: 2 }, tone: 'bad', mark: 'My parents divorced.' } }] });
  T({ id: 'moving', cat: 'Family', ages: [4, 16], cool: 9, w: .6, need: ['parent'], text: '{parent} got a new job. Your family is moving across town, and you are changing schools.', choices: [
    { label: 'Treat it as an adventure', t: 'We moved. I made a point of talking to everyone on the first day.', fx: { st: { charm: 3, happy: 1 } } },
    { label: 'Sulk about it', t: 'We moved. I did not speak at dinner for a month.', fx: { st: { happy: -5 }, rel: ['parent', -5] } }] });
  T({ id: 'window', cat: 'Family', ages: [6, 12], cool: 5, need: ['parent'], text: 'You were playing ball in the house and broke a window. {parent} is on the way.', choices: [
    { label: 'Confess', t: 'I told the truth. {parent} was annoyed, but said they respected it.', fx: { rel: ['parent', 4], st: { grit: 2 }, karma: 3 } },
    { label: 'Blame the wind', o: W([.3, '{parent} somehow believed me.', { st: { charm: 2 } }], [.7, '{parent} did not believe me for one second. No screens for a month.', { rel: ['parent', -6], st: { happy: -3 }, tone: 'bad' }]) },
    { label: 'Hide', t: 'I hid in the closet for two hours. It did not help.', fx: { rel: ['parent', -3] } }] });
  T({ id: 'spelling', cat: 'School', ages: [7, 12], cool: 5, when: S => !!S.edu.stage, text: 'You made it to the final round of the spelling bee. Your word is "necessary".', choices: [
    { label: 'N-E-C-E-S-S-A-R-Y', t: 'I spelled it right and won the spelling bee.', fx: { st: { smarts: 2, happy: 5 }, grades: 3, tone: 'good' } },
    { label: 'N-E-C-C-E-S-A-R-Y', t: 'One C too many. Second place.', fx: { st: { happy: -1, smarts: 1 } } },
    { label: 'Ask for it in a sentence, to stall', t: 'I stalled, then panicked. Second place.', fx: { st: { happy: -1 } } }] });
  T({ id: 'chores', cat: 'Family', ages: [7, 13], cool: 4, need: ['parent'], text: '{parent} offers you $10 a week to do the dishes every night.', choices: [
    { label: 'Take the deal', t: 'I did the dishes all year and saved up $400.', fx: { $: 400, st: { grit: 3 } } },
    { label: 'Negotiate for $20', o: W([.4, '{parent} laughed, then agreed. I made $800.', { $: 800, st: { charm: 3, grit: 2 }, tone: 'good' }], [.6, '{parent} withdrew the offer. I still had to do the dishes.', { st: { happy: -2 } }]) },
    { label: 'Decline', t: 'I kept my evenings free.', fx: { st: { happy: 1 } } }] });
  T({ id: 'elderStory', cat: 'Family', ages: [6, 16], cool: 6, need: ['elder'], text: 'Your {elderRole} {elder} wants to tell you about growing up. The whole long story.', choices: [
    { label: 'Sit and listen', t: 'I listened to {elder} for hours and learned things about my family I never knew.', fx: { rel: ['elder', 10], st: { smarts: 2, happy: 2 }, tone: 'good' } },
    { label: 'Listen while playing a game', t: 'I caught about half of {elder}\'s story. They noticed.', fx: { rel: ['elder', -3] } },
    { label: 'Say you are busy', t: 'I told {elder} I was busy. They went quiet.', fx: { rel: ['elder', -8] } }] });
  T({ id: 'talentShow', cat: 'School', ages: [8, 17], cool: 4, when: S => !!S.edu.stage, text: 'Your school is holding a talent show, and sign-ups close today.', choices: [
    { label: 'Sing', o: W([1, '', { run: S => (S.st.art + S.st.charm) / 2 + U.int(-15, 15) > 52 ? (L.fx(S, { charm: 3, happy: 5 }), 'I sang at the talent show and the whole gym stood up.') : (L.fx(S, { happy: -2, grit: 1 }), 'My voice cracked on the high note at the talent show. People were kind about it, mostly.') }]) },
    { label: 'Do a comedy bit', o: W([.55, 'My jokes landed. Kids quoted me in the hallway for weeks.', { st: { charm: 4, happy: 4 }, tone: 'good' }], [.45, 'Silence. One cough. I finished the set anyway.', { st: { grit: 2, happy: -2 } }]) },
    { label: 'Watch from the audience', t: 'I clapped for everyone else at the talent show.', fx: { st: { happy: 1 } } }] });

  /* ====================== TEENS ====================== */
  T({ id: 'firstCrush', cat: 'Love', ages: [12, 15], once: true, need: ['np'], text: 'You cannot stop thinking about {npFirst} from your class.', choices: [
    { label: 'Pass them a note', o: W([.5, '{npFirst} wrote back. We held hands at lunch for two whole weeks.', { st: { happy: 7, charm: 2 }, add: 'friend', tone: 'good' }], [.5, '{npFirst} showed my note to everyone.', { st: { happy: -6 }, tone: 'bad' }]) },
    { label: 'Say nothing', t: 'I never told {npFirst} how I felt.', fx: { st: { happy: -1 } } }] });
  T({ id: 'partyDrink', cat: 'Life', ages: [14, 17], cool: 3, need: ['parent'], when: free, text: 'At a party, someone hands you a red cup and says "Just try it."', choices: [
    { label: 'Say no thanks', t: 'I kept a soda in my hand all night. Nobody really cared.', fx: { st: { grit: 2 } } },
    { label: 'Drink it', o: W([.6, 'I had a couple of drinks and a good time.', { st: { happy: 3 }, run: S => { S.addict += 3; } }], [.4, 'I drank way too much and got sick in the yard. {parent} found out.', { st: { happy: -4, health: -2 }, rel: ['parent', -8], tone: 'bad', run: S => { S.addict += 5; } }]) },
    { label: 'Call {parent} for a ride', t: 'The ride home was quiet, but {parent} said they were proud I called.', fx: { rel: ['parent', 6], tone: 'good' } }] });
  T({ id: 'dareSteal', cat: 'Crime', ages: [11, 17], cool: 4, need: ['friend'], when: free, text: '{friend} dares you to steal a candy bar from the corner store.', choices: [
    { label: 'Do it', o: W([.7, 'I pocketed the candy bar and walked out with my heart pounding.', { st: { grit: -1 }, karma: -3, rel: ['friend', 4], run: S => { L.crime.learn(S, 'shoplift', 1); } }], [.3, 'The owner grabbed my arm at the door and called my parents.', { st: { happy: -5 }, rel: ['parents', -8], tone: 'bad' }]) },
    { label: 'Refuse', t: 'I told {friend} to steal their own candy.', fx: { rel: ['friend', -3], st: { grit: 2 } } },
    { label: 'Buy two and share', t: 'I bought two candy bars. {friend} called me boring, with a full mouth.', fx: { $: -3, rel: ['friend', 2] } }] });
  T({ id: 'cheatTest', cat: 'School', ages: [12, 24], cool: 3, when: S => !!S.edu.stage, text: 'A classmate offers you the answers to tomorrow\'s big exam.', choices: [
    { label: 'Take the answers', o: W([.65, 'I aced the exam. I also learned nothing.', { grades: 9, st: { grit: -2 }, karma: -3 }], [.35, 'I got caught with the answers and failed the exam.', { grades: -12, st: { happy: -5 }, tone: 'bad' }]) },
    { label: 'Study all night instead', t: 'I studied until 3 AM and earned every point.', fx: { grades: 5, st: { smarts: 2, stress: 5 } } },
    { label: 'Wing it', o: W([.4, 'I guessed well.', { grades: 2 }], [.6, 'I guessed badly.', { grades: -5 }]) }] });
  T({ id: 'prom', cat: 'Love', ages: [16, 18], once: true, need: ['np'], when: S => S.edu.stage === 'high', text: 'Prom is three weeks away. {npFirst} does not have a date yet.', choices: [
    { label: 'Ask {npFirst} with a big gesture', o: W([.6, '{npFirst} said yes in front of the whole cafeteria. Prom was perfect.', { st: { happy: 10, charm: 2 }, add: 'friend', tone: 'good', mark: 'Went to prom with {npFull}.' }], [.4, '{npFirst} said no in front of the whole cafeteria.', { st: { happy: -8 }, tone: 'bad' }]) },
    { label: 'Go with friends', t: 'I went to prom with my friends and danced badly all night.', fx: { st: { happy: 5 } } },
    { label: 'Skip prom', t: 'I skipped prom and played video games.', fx: { st: { happy: -1 } } }] });
  T({ id: 'lawnJob', cat: 'Money', ages: [12, 16], cool: 3, when: S => !S.job && free(S), text: 'A neighbor offers you $30 a week to mow their lawn all summer.', choices: [
    { label: 'Take the job', t: 'I mowed lawns all summer and made $360.', fx: { $: 360, st: { fit: 2, grit: 2 } } },
    { label: 'Recruit the whole street', o: W([.5, 'I signed up five houses and made $1,500.', { $: 1500, st: { charm: 2, grit: 3 }, tone: 'good' }], [.5, 'I overpromised, missed half the lawns and made $200.', { $: 200, st: { stress: 4 } }]) },
    { label: 'Too hot. Decline.', t: 'I spent the summer indoors.', fx: {} }] });
  T({ id: 'crash', cat: 'Life', ages: [16, 20], once: true, need: ['parent'], when: S => S.flags.license, text: 'You were texting at a red light and rolled into the car ahead. The damage is $1,800.', choices: [
    { label: 'Tell {parent}', t: 'I told {parent}. They paid for it and took my phone for a month.', fx: { rel: ['parent', -4], st: { grit: 2 } } },
    { label: 'Pay it yourself', if: S => can(S, 1800), t: 'I emptied my savings to pay for the damage.', fx: { $: -1800, st: { grit: 3 } } },
    { label: 'Drive away', o: W([.5, 'I drove off. Nobody got my plate.', { karma: -8, st: { stress: 6 } }], [.5, 'Someone got my plate. The police came to my house.', { heat: 3, $: -2500, rel: ['parent', -10], tone: 'bad', karma: -8 }]) }] });
  T({ id: 'vape', cat: 'Health', ages: [13, 17], cool: 4, need: ['friend'], when: free, text: '{friend} offers you a hit of their vape behind the gym.', choices: [
    { label: 'Try it', t: 'I tried it and coughed for five minutes.', fx: { st: { health: -1 }, rel: ['friend', 2], run: S => { S.addict += 6; } } },
    { label: 'Pass', t: 'I passed. {friend} shrugged.', fx: { st: { grit: 1 } } }] });
  T({ id: 'drama', cat: 'Life', ages: [13, 19], cool: 4, when: S => S.fame.acct, text: 'Someone posted a rumor about you and it is spreading at school.', choices: [
    { label: 'Post your side of the story', o: W([.5, 'My post cleared things up. People apologized.', { st: { charm: 2, happy: 2 }, fans: .1 }], [.5, 'My post made it worse.', { st: { happy: -5, stress: 6 }, tone: 'bad' }]) },
    { label: 'Ignore it', t: 'I ignored the rumor. It died in a week.', fx: { st: { grit: 2 } } },
    { label: 'Confront them in person', t: 'I confronted them face to face. They backed down.', fx: { st: { charm: 1, stress: 3 } } }] });
  T({ id: 'detention', cat: 'School', ages: [11, 17], cool: 3, when: S => !!S.edu.stage && S.edu.effort < 1, text: 'A teacher catches you sleeping in class and hands you a detention slip.', choices: [
    { label: 'Apologize and serve it', t: 'I served my detention and did my homework there.', fx: { grades: 1 } },
    { label: 'Mouth off', t: 'I mouthed off and earned a week of detention.', fx: { grades: -3, st: { happy: -2 }, rel: ['parents', -4], tone: 'bad' } },
    { label: 'Skip detention', o: W([.4, 'I skipped it and nobody followed up.', {}], [.6, 'I skipped it. The school called home.', { rel: ['parents', -7], grades: -2, tone: 'bad' }]) }] });

  /* ====================== WORK AND MONEY ====================== */
  T({ id: 'headhunter', cat: 'Work', ages: [23, 58], cool: 5, when: S => office(S) && S.job.perf >= 62, text: 'A recruiter from a rival company calls. They want you, and they are offering 20% more.', choices: [
    { label: 'Take the offer', fx: { tone: 'good', run: S => { const j = S.job; if (!j) return 'By the time I called back, the job was gone.'; j.sal = U.round(j.sal * 1.2, 100); j.co = U.pick(D.companies.filter(c => c !== j.co)); j.yrs = 0; j.sat = U.clamp(j.sat + 8); return 'I jumped ship to ' + j.co + ' for ' + U.money(j.sal) + ' a year.'; } } },
    { label: 'Use it to ask for a raise', o: W([.6, '{boss} matched half of it to keep me. A 10% raise.', { job: { pay: .1, sat: 5 }, tone: 'good' }], [.4, '{boss} told me to take the other job if I wanted it. Things are frosty now.', { job: { sat: -10, perf: -4 }, tone: 'bad' }]) },
    { label: 'Stay loyal', t: 'I turned the recruiter down. It was nice to be wanted.', fx: { job: { sat: 3 } } }] });
  T({ id: 'credit', cat: 'Work', ages: [20, 62], cool: 6, when: office, text: '{co} just presented your idea in a meeting as their own. {boss} loved it.', choices: [
    { label: 'Speak up right there', o: W([.55, 'I calmly explained where the idea came from. {boss} took note.', { job: { perf: 7 }, tone: 'good' }], [.45, 'It turned into an awkward argument in front of everyone.', { job: { perf: -3, sat: -5 } }]) },
    { label: 'Talk to {co} privately', t: '{co} apologized and corrected the record by email.', fx: { job: { perf: 3, sat: 2 } } },
    { label: 'Let it go', t: 'I said nothing about my stolen idea. It ate at me for weeks.', fx: { job: { sat: -8 }, st: { stress: 6 } } }] });
  T({ id: 'officeRomance', cat: 'Love', ages: [22, 55], cool: 6, need: ['np'], when: S => office(S) && !P.partner(S), text: '{npFirst} from accounting keeps finding reasons to stop by your desk.', choices: [
    { label: 'Ask them to dinner', o: W([.6, 'Dinner with {npFirst} went well. We are dating now.', { add: 'partner', st: { happy: 7 }, tone: 'good', mark: 'I started dating {npFull}.' }], [.4, '{npFirst} was just being friendly. Awkward.', { st: { happy: -3 }, job: { sat: -3 } }]) },
    { label: 'Keep it professional', t: 'I kept things professional with {npFirst}.', fx: { job: { perf: 2 } } }] });
  T({ id: 'weekend', cat: 'Work', ages: [19, 64], cool: 3, when: office, text: '{boss} needs someone to work the whole weekend on an urgent project.', choices: [
    { label: 'Volunteer', t: 'I gave up my weekend. {boss} noticed.', fx: { job: { perf: 6 }, st: { stress: 6, happy: -2 } } },
    { label: 'Say you have plans', t: 'I kept my weekend. Someone else got the credit.', fx: { job: { perf: -2 }, st: { happy: 2 } } },
    { label: 'Agree, then do the minimum', o: W([.5, 'Nobody noticed I coasted.', { job: { perf: 2 } }], [.5, '{boss} noticed I coasted.', { job: { perf: -6 }, tone: 'bad' }]) }] });
  T({ id: 'mistake', cat: 'Work', ages: [19, 64], cool: 5, when: office, text: 'You made a mistake at work that cost {company} a client. Nobody knows it was you. Yet.', choices: [
    { label: 'Own up to it', o: W([.7, 'I told {boss} myself. They were frustrated, but said honesty counts.', { job: { perf: -2, sat: 2 }, karma: 4 }], [.3, 'I told {boss} myself. They wrote me up anyway.', { job: { perf: -8 }, tone: 'bad' }]) },
    { label: 'Quietly fix it', o: W([.5, 'I won the client back before anyone noticed.', { job: { perf: 4 }, st: { stress: 5 }, tone: 'good' }], [.5, 'My fix failed and now it looks like a cover-up.', { job: { perf: -12 }, tone: 'bad' }]) },
    { label: 'Let {co} take the blame', t: '{co} got blamed for my mistake. I said nothing.', fx: { karma: -10, st: { stress: 4 } } }] });
  T({ id: 'skim', cat: 'Crime', ages: [22, 60], cool: 8, w: .5, when: S => office(S) && S.job.lvl >= 1, text: 'You notice a gap in {company}\'s books. You could move $20,000 and nobody would ever see it.', choices: [
    { label: 'Take the money', o: W([.6, 'I moved the money. Nobody noticed.', { $: 20000, karma: -12, st: { stress: 8 }, run: S => { S.crime.loot += 20000; L.crime.learn(S, 'scam', 2); } }], [.4, 'An auditor noticed within the month.', { fire: 'I was caught embezzling', tone: 'bad', karma: -12, run: S => { L.crime.arrest(S, 'scam', false); } }]) },
    { label: 'Report the gap', t: 'I reported the gap in the books. {boss} was impressed.', fx: { job: { perf: 8 }, karma: 6, tone: 'good' } },
    { label: 'Pretend you saw nothing', t: 'I closed the spreadsheet and went to lunch.', fx: {} }] });
  T({ id: 'lottery', cat: 'Money', ages: [18, 90], cool: 5, w: .7, when: free, text: 'The jackpot is enormous this week. The line at the corner store is out the door.', choices: [
    { label: 'Buy one ticket', if: S => can(S, 5), o: W([.92, 'I bought a lottery ticket. Not a single number matched.', { $: -5 }], [.075, 'I matched four numbers and won $2,500!', { $: 2495, st: { happy: 6 }, tone: 'good' }], [.005, 'I stared at the ticket for a full minute. I won $400,000.', { $: 399995, st: { happy: 20 }, mark: 'I won $400,000 in the lottery.', tone: 'good' }]) },
    { label: 'Buy fifty tickets', if: S => can(S, 250), o: W([.7, 'Fifty tickets, fifty losers.', { $: -250, st: { happy: -2 } }], [.27, 'A few small winners. I got $180 back.', { $: -70 }], [.03, 'One of my fifty tickets hit for $25,000!', { $: 24750, st: { happy: 10 }, tone: 'good' }]) },
    { label: 'Keep your money', t: 'I skipped the lottery. Someone else won.', fx: {} }] });
  T({ id: 'foundPhone', cat: 'Life', ages: [10, 80], cool: 9, when: free, text: 'You find an expensive phone on a park bench. It is unlocked.', choices: [
    { label: 'Call the owner', t: 'I called the last number dialed and returned the phone. The owner nearly cried.', fx: { st: { happy: 4 }, karma: 6, tone: 'good' } },
    { label: 'Sell it', o: W([.7, 'I sold the phone for $350.', { $: 350, karma: -6 }], [.3, 'The phone was tracked. The police knocked on my door.', { heat: 2, st: { happy: -5 }, karma: -6, tone: 'bad' }]) }] });
  T({ id: 'carTrouble', cat: 'Money', ages: [18, 85], cool: 4, when: S => S.assets.some(a => a.type === 'car'), text: S => 'Your ' + L.prop.nm(S.assets.find(a => a.type === 'car')) + ' is making a grinding noise and the dashboard is lit up.', choices: [
    { label: 'Pay a mechanic', if: S => can(S, 1400), t: 'The mechanic fixed my car. It drives like new.', fx: { $: -1400, run: S => { const c = S.assets.find(a => a.type === 'car'); if (c) c.cond = U.clamp(c.cond + 15); } } },
    { label: 'Fix it yourself', o: W([1, '', { run: S => { const c = S.assets.find(a => a.type === 'car'); if (S.st.smarts + U.int(-20, 20) > 60) { if (c) c.cond = U.clamp(c.cond + 8); return 'Two videos and a borrowed wrench later, I fixed my car myself.'; } if (c) c.cond = U.clamp(c.cond - 20); return 'I tried to fix my car and made it much worse.'; } }]) },
    { label: 'Ignore it', t: 'I turned the radio up. The noise is still there.', fx: { run: S => { const c = S.assets.find(a => a.type === 'car'); if (c) c.cond = U.clamp(c.cond - 14); } } }] });
  T({ id: 'audit', cat: 'Money', ages: [28, 80], cool: 9, w: .6, when: S => S.last && S.last.gross > 60000 * L.wage(S), text: 'A letter arrives from the tax office. You are being audited.', choices: [
    { label: 'Hire an accountant', if: S => can(S, 2500), t: 'My accountant handled the audit. Clean result.', fx: { $: -2500, st: { stress: -4 } } },
    { label: 'Handle it yourself', o: W([.55, 'I spent three weekends in a pile of receipts and came out clean.', { st: { stress: 8, grit: 2 } }], [.45, 'The audit found mistakes. I owe $9,000.', { $: -9000, st: { stress: 12 }, tone: 'bad' }]) },
    { label: 'Ignore the letter', t: 'The second letter was less polite. With penalties, the audit cost me $15,000.', fx: { $: -15000, st: { stress: 15 }, tone: 'bad' } }] });
  T({ id: 'friendLoan', cat: 'Money', ages: [20, 85], cool: 5, need: ['friend'], when: S => S.cash > 4000, text: '{friend} asks to borrow $2,000 until next month.', choices: [
    { label: 'Lend it', o: W([.6, '{friend} paid me back on time, with a thank-you card.', { rel: ['friend', 10], tone: 'good' }], [.4, '{friend} never paid me back and stopped answering my calls.', { $: -2000, rel: ['friend', -25], tone: 'bad' }]) },
    { label: 'Give $500 as a gift', t: 'I gave {friend} $500 and told them not to worry about it.', fx: { $: -500, rel: ['friend', 12], karma: 4 } },
    { label: 'Say no', t: 'I told {friend} I could not lend the money.', fx: { rel: ['friend', -8] } }] });
  T({ id: 'wedding', cat: 'Social', ages: [22, 70], cool: 5, need: ['friend'], when: free, text: '{friend} invited you to their wedding. Travel and a gift will run about $900.', choices: [
    { label: 'Go and celebrate', if: S => can(S, 900), t: 'I danced at {friend}\'s wedding until my feet gave out.', fx: { $: -900, rel: ['friend', 12], st: { happy: 5 } } },
    { label: 'Send a gift and regrets', if: S => can(S, 150), t: 'I sent {friend} a gift and my apologies.', fx: { $: -150, rel: ['friend', -2] } },
    { label: 'Do not reply', t: 'I never replied to {friend}\'s wedding invitation.', fx: { rel: ['friend', -14] } }] });
  T({ id: 'stockTip', cat: 'Money', ages: [20, 80], cool: 5, need: ['friend'], when: S => S.cash > 6000, text: '{friend} swears a tiny company is about to explode. "Put in five grand. Trust me."', choices: [
    { label: 'Put in $5,000', o: W([.35, '{friend}\'s tip paid off. My $5,000 became $21,000.', { $: 16000, st: { happy: 8 }, tone: 'good' }], [.65, '{friend}\'s sure thing went to zero.', { $: -5000, rel: ['friend', -8], tone: 'bad' }]) },
    { label: 'Put in $500', o: W([.35, 'The tip paid off. My $500 became $2,100.', { $: 1600, tone: 'good' }], [.65, 'The stock went to zero. At least it was only $500.', { $: -500 }]) },
    { label: 'Pass', t: 'I passed on {friend}\'s stock tip.', fx: {} }] });
  T({ id: 'scamCall', cat: 'Money', ages: [18, 95], cool: 7, w: S => S.age > 60 ? 1.5 : .6, text: 'A caller says they are from your bank. There is "suspicious activity" and they need your account details right now.', choices: [
    { label: 'Give them the details', t: 'It was a scam. They drained $3,000 before I froze the account.', fx: { $: -3000, st: { happy: -5, stress: 8 }, tone: 'bad' } },
    { label: 'Hang up and call the bank yourself', t: 'I hung up and called my bank. It was a scam, and I dodged it.', fx: { st: { smarts: 1 } } },
    { label: 'Keep them talking to waste their time', t: 'I kept the scammer on the phone for forty minutes describing my imaginary yacht.', fx: { st: { happy: 3 } } }] });
  T({ id: 'neighbor', cat: 'Life', ages: [19, 85], cool: 7, when: S => S.home.type !== 'family' && free(S), text: 'Your new neighbor plays loud music until 3 AM. Every night.', choices: [
    { label: 'Knock and ask nicely', o: W([.65, 'My neighbor apologized and turned it down. We ended up chatting for an hour.', { st: { happy: 3, charm: 1 }, tone: 'good' }], [.35, 'My neighbor laughed and turned it up.', { st: { stress: 8, happy: -3 }, tone: 'bad' }]) },
    { label: 'Call the police', t: 'The music stopped. The dirty looks in the hallway did not.', fx: { st: { stress: 3 } } },
    { label: 'Buy earplugs', t: 'I bought earplugs. Sleep is sleep.', fx: { st: { grit: 1 } } }] });
  T({ id: 'jury', cat: 'Life', ages: [21, 70], cool: 12, w: .6, when: free, text: 'You have been summoned for jury duty on a week you really cannot spare.', choices: [
    { label: 'Serve', t: 'I served on a jury. It was more interesting than I expected.', fx: { st: { smarts: 1 }, karma: 4 } },
    { label: 'Invent an excuse', o: W([.6, 'My excuse worked.', {}], [.4, 'The judge did not buy my excuse and fined me $500.', { $: -500, tone: 'bad' }]) }] });
  T({ id: 'marathon', cat: 'Health', ages: [18, 62], cool: 7, when: free, text: 'Your city is hosting a marathon in six months. A friend dares you to sign up.', choices: [
    { label: 'Train properly and run it', o: W([1, '', { run: S => { L.fx(S, { fit: 10, grit: 3 }); if (S.st.fit >= 45) { L.fx(S, { happy: 7 }); S.flags.marathon = 1; return 'I ran a marathon. Slow, sore and grinning at the finish line.'; } L.health.add(S, 'injury', true); return 'I pushed too hard training for the marathon and got hurt before race day.'; } }]) },
    { label: 'Run it without training', o: W([.25, 'Somehow I finished the marathon. I could not walk for a week.', { st: { health: -3, grit: 3 }, flag: 'marathon' }], [.75, 'I dropped out at mile nine and took a taxi home.', { st: { happy: -2, health: -2 } }]) },
    { label: 'Cheer from the sidewalk', t: 'I held a funny sign and handed out water at the marathon.', fx: { st: { happy: 2 } } }] });
  T({ id: 'reunion', cat: 'Social', ages: [28, 68], cool: 10, when: S => L.edu.has(S, 'hs') && free(S), text: 'An invitation arrives for your high school reunion.', choices: [
    { label: 'Go', o: W([.6, 'I laughed until it hurt at my reunion and reconnected with an old friend.', { st: { happy: 6 }, tone: 'good', run: S => { P.meet(S, 'social', true).rel = 50; } }], [.4, 'Everyone at the reunion seemed to be doing better than me. I left early.', { st: { happy: -4 } }]) },
    { label: 'Go and exaggerate', o: W([.5, 'My stories went over great at the reunion.', { st: { charm: 2, happy: 2 } }], [.5, 'Someone looked me up mid-story at the reunion. Awkward.', { st: { happy: -5 }, tone: 'bad' }]) },
    { label: 'Skip it', t: 'I skipped my reunion and looked at old photos instead.', fx: {} }] });
  T({ id: 'midlife', cat: 'Life', ages: [41, 54], once: true, text: 'You catch your reflection in a shop window and barely recognize the person looking back. Is this it?', choices: [
    { label: 'Buy something ridiculous', if: S => can(S, 12000), t: 'I bought something loud and impractical and loved it for about four months.', fx: { $: -12000, st: { happy: 7 } } },
    { label: 'Start therapy', t: 'I started therapy. Talking it through helped more than I expected.', fx: { $: -900, st: { happy: 6, stress: -12 }, tone: 'good' } },
    { label: 'Pick up a new hobby', t: 'I picked up a new hobby. I am terrible at it and it is the best part of my week.', fx: { st: { art: 4, happy: 5 } } },
    { label: 'Push the feeling down', t: 'I went back to work. The feeling waited.', fx: { st: { stress: 8, happy: -4 } } }] });
  T({ id: 'bucket', cat: 'Life', ages: [66, 95], once: true, when: free, text: 'You find an old notebook with a list titled "Before I die". Only one line is not crossed out.', choices: [
    { label: 'Go skydiving', o: W([.9, 'I went skydiving and screamed with joy the whole way down.', { st: { happy: 12 }, tone: 'good' }], [.1, 'I went skydiving. Hard landing. Worth it, I told the doctor.', { st: { happy: 6 }, cond: 'injury' }]) },
    { label: 'Write your memoir', t: 'I wrote my memoir. My family read every page.', fx: { st: { happy: 9, art: 4 }, mark: 'I wrote a memoir.', tone: 'good' } },
    { label: 'Call someone you fell out with', o: W([.7, 'I called an old friend I had fallen out with. We talked for three hours.', { st: { happy: 10, stress: -8 }, tone: 'good' }], [.3, 'I called an old friend. The number was disconnected.', { st: { happy: -3 } }]) }] });
  T({ id: 'strayCat', cat: 'Life', ages: [16, 85], cool: 12, w: .6, when: S => !S.pet && free(S) && S.home.type !== 'family', text: 'A skinny cat has slept on your doorstep three nights in a row.', choices: [
    { label: 'Take it in', t: 'I took in a stray cat. It owns my home now.', fx: { st: { happy: 7 }, tone: 'good', mark: 'I adopted a stray cat.', run: S => { S.pet = { name: U.pick(['Miso', 'Shadow', 'Olive', 'Pickles', 'Smokey', 'Nacho']), kind: 'cat', age: 1 }; } } },
    { label: 'Leave food out', t: 'I leave food out for the cat. We have an arrangement.', fx: { st: { happy: 3 } } },
    { label: 'Shoo it away', t: 'I shooed the cat away. It did not come back.', fx: { karma: -2 } }] });
  T({ id: 'lump', cat: 'Health', ages: [30, 85], cool: 10, w: .6, text: 'You notice a lump that was not there before.', choices: [
    { label: 'See a doctor right away', o: W([.85, 'The doctor checked the lump. Benign. I slept well for the first time in weeks.', { $: -300, st: { stress: -6 }, tone: 'good' }], [.15, 'The doctor caught it early. Treatment starts now.', { $: -300, run: S => { L.health.add(S, 'cancer', true); const c = L.health.has(S, 'cancer'); c.dx = true; return 'The doctor found cancer, but caught it early.'; } }]) },
    { label: 'Wait and see', o: W([.85, 'The lump went away on its own.', {}], [.15, 'I ignored the lump. That was a mistake.', { tone: 'bad', run: S => { L.health.add(S, 'cancer', true); } }]) }] });
  T({ id: 'inheritLetter', cat: 'Money', ages: [25, 80], cool: 15, w: .4, text: 'A law firm emails you. A distant relative you never met has left you money. They need a $400 processing fee first.', choices: [
    { label: 'Pay the fee', if: S => can(S, 400), o: W([.3, 'It was real. A great-uncle I never met left me $18,000.', { $: 17600, st: { happy: 8 }, tone: 'good' }], [.7, 'It was a scam. The law firm does not exist.', { $: -400, st: { happy: -3 }, tone: 'bad' }]) },
    { label: 'Call the firm to verify', o: W([.3, 'I verified it by phone. It was real, and there was no fee. I inherited $18,000.', { $: 18000, st: { happy: 8 }, tone: 'good' }], [.7, 'The phone number was fake. A scam.', { st: { smarts: 1 } }]) },
    { label: 'Delete the email', t: 'I deleted the inheritance email.', fx: {} }] });

  /* ====================== LOVE AND FAMILY ====================== */
  T({ id: 'crush', cat: 'Love', ages: [18, 70], cool: 3, w: 1.2, need: ['np'], when: S => !P.partner(S) && free(S), text: '{npFull} has been flirting with you at the coffee shop for weeks. Today they wrote their number on your cup.', choices: [
    { label: 'Call them', o: W([.7, 'I called {npFirst}. Our first date lasted six hours.', { add: 'partner', st: { happy: 7 }, tone: 'good', mark: 'I started dating {npFull}.' }], [.3, 'I called {npFirst}. The date was a dud, but we stayed friendly.', { add: 'friend' }]) },
    { label: 'Throw the cup away', t: 'I threw the cup away. I am not looking for anything right now.', fx: {} }] });
  T({ id: 'jealous', cat: 'Love', ages: [16, 80], cool: 4, need: ['partner'], text: '{partner} is upset about how much time you spend with your friends.', choices: [
    { label: 'Reassure them', t: 'I talked it through with {partner}. They felt better.', fx: { rel: ['partner', 6] } },
    { label: 'Argue back', t: 'The argument with {partner} got heated.', fx: { rel: ['partner', -10], st: { happy: -3 } } },
    { label: 'Plan more time together', t: 'I made more time for {partner}.', fx: { rel: ['partner', 8], st: { happy: 2 } } }] });
  T({ id: 'moneyFight', cat: 'Love', ages: [18, 85], cool: 4, need: ['partner'], text: 'You and {partner} are fighting about money again.', choices: [
    { label: 'Make a budget together', t: '{partner} and I made a budget together.', fx: { rel: ['partner', 7], st: { grit: 1 } } },
    { label: 'Stand your ground', t: 'Neither of us backed down.', fx: { rel: ['partner', -8], st: { stress: 6 } } },
    { label: 'Book a counselor', if: S => can(S, 800), t: 'A counselor helped {partner} and me actually hear each other.', fx: { $: -800, rel: ['partner', 12] } }] });
  T({ id: 'cheated', cat: 'Love', ages: [18, 80], cool: 9, need: ['partner'], w: S => P.partner(S) && P.partner(S).compat < 55 ? .7 : .12, text: 'You find messages on {partner}\'s phone. They have been seeing someone else.', choices: [
    { label: 'Forgive them', t: 'I decided to forgive {partner}. Trust will take time.', fx: { rel: ['partner', -12], st: { happy: -8 }, tone: 'bad' } },
    { label: 'End it', fx: { tone: 'bad', run: (S, c) => { const p = P.find(S, c.partnerId); if (!p) return 'It is over.'; if (p.role === 'spouse') P.divorce(S, p); else { p.role = 'ex'; p.rel = 10; L.stat(S, 'happy', -8); S.story.push({ a: S.age, t: 'I left ' + P.full(p) + ' after they cheated.' }); } return 'I ended things with ' + p.first + '.'; } } },
    { label: 'Confront them', o: W([.5, '{partner} broke down and begged for another chance.', { rel: ['partner', 4], st: { happy: -5 } }], [.5, '{partner} blamed me. It got ugly.', { rel: ['partner', -20], st: { happy: -8 }, tone: 'bad' }]) }] });
  T({ id: 'theyPropose', cat: 'Love', ages: [21, 70], once: true, need: ['partner'], w: 2, when: S => { const p = P.partner(S); return p && p.role === 'partner' && p.rel >= 72 && S.age - p.since >= 2 && p.age >= 18; }, text: '{partner} gets down on one knee. "Will you marry me?"', choices: [
    { label: 'Say yes', t: '{partner} proposed and I said yes!', fx: { st: { happy: 12 }, rel: ['partner', 8], tone: 'good', mark: '{partnerFull} proposed. I said yes.', run: (S, c) => { const p = P.find(S, c.partnerId); if (p) p.role = 'fiance'; } } },
    { label: 'Say you are not ready', t: '{partner} proposed. I said I was not ready. They were hurt, but said they would wait.', fx: { rel: ['partner', -12] } }] });
  T({ id: 'forgot', cat: 'Love', ages: [20, 85], cool: 6, need: ['partner'], text: 'It is your anniversary with {partner}. You completely forgot.', choices: [
    { label: 'Scramble for a last-minute gift', if: S => can(S, 200), o: W([.6, 'My panic gift for {partner} somehow worked.', { $: -200, rel: ['partner', 3] }], [.4, '{partner} could tell I forgot our anniversary.', { $: -200, rel: ['partner', -8] }]) },
    { label: 'Admit you forgot', t: 'I admitted I forgot our anniversary. {partner} appreciated the honesty, eventually.', fx: { rel: ['partner', -4] } },
    { label: 'Pretend it is next week', t: 'I insisted our anniversary was next week. {partner} has a calendar.', fx: { rel: ['partner', -14], tone: 'bad' } }] });
  T({ id: 'kidTrouble', cat: 'Family', ages: [26, 70], cool: 3, need: ['kid'], kidAge: [8, 17], text: 'The school calls. {kid} was caught skipping class.', choices: [
    { label: 'Sit down and really talk', t: 'I had a long talk with {kid}. Something was bothering them, and now I know what.', fx: { rel: ['kid', 8] } },
    { label: 'Ground them', t: 'I grounded {kid} for a month.', fx: { rel: ['kid', -6] } },
    { label: 'Let the school handle it', t: 'I let the school deal with {kid}.', fx: { rel: ['kid', -3] } }] });
  T({ id: 'kidMoney', cat: 'Family', ages: [45, 90], cool: 5, need: ['kid'], kidAge: [19, 60], when: S => S.cash > 12000, text: '{kid} is short on rent and asks if you can help with $3,000.', choices: [
    { label: 'Send the money', t: 'I sent {kid} the money. That is what parents are for.', fx: { $: -3000, rel: ['kid', 10] } },
    { label: 'Offer a loan with a payment plan', t: 'I lent {kid} the money with a payment plan. They rolled their eyes and signed.', fx: { $: -1500, rel: ['kid', 2] } },
    { label: 'Say no', t: 'I told {kid} they needed to figure it out.', fx: { rel: ['kid', -10] } }] });
  T({ id: 'parentCare', cat: 'Family', ages: [35, 70], cool: 8, need: ['elder'], text: 'Your {elderRole} {elder} can no longer manage alone at home.', choices: [
    { label: 'Pay for good care', if: S => can(S, 15000), t: 'I paid for excellent care for {elder}.', fx: { $: -15000, rel: ['elder', 12], karma: 6 } },
    { label: 'Move them in with you', t: 'I moved {elder} in with me. It is hard and I do not regret it.', fx: { rel: ['elder', 15], st: { stress: 10 }, karma: 8 } },
    { label: 'Leave it to the rest of the family', t: 'I left {elder}\'s care to the rest of the family.', fx: { rel: ['elder', -15], karma: -6 } }] });

  /* ====================== CRIME AND PRISON ====================== */
  T({ id: 'court', cat: 'Crime', title: 'Your day in court', dyn: true, text: (S, c) => 'You are charged with ' + D.crime[c.cid].name.toLowerCase() + (c.red ? ', and they caught you in the act.' : '. The evidence is thin.') + ' How do you plead your case?', choices: [
    { label: (S, c) => 'Hire a top defense attorney (' + U.money(L.crime.eliteFee(S, c.cid)) + ')', if: (S, c) => L.crime.funds(S) >= L.crime.eliteFee(S, c.cid), fx: { run: (S, c) => { L.crime.payFunds(S, L.crime.eliteFee(S, c.cid)); return 'My attorney billed ' + U.money(L.crime.eliteFee(S, c.cid)) + '. ' + L.crime.judge(S, c.cid, { red: c.red, elite: true }); } } },
    { label: S => 'Hire a good lawyer (' + U.money(Math.round(6000 * L.col(S))) + ')', if: S => can(S, 6000), fx: { run: (S, c) => { L.charge(S, Math.round(6000 * L.col(S)), 'Legal fees'); return L.crime.judge(S, c.cid, { red: c.red, lawyer: true }); } } },
    { label: 'Use the public defender', fx: { run: (S, c) => L.crime.judge(S, c.cid, { red: c.red }) } },
    { label: 'Plead guilty for a lighter sentence', fx: { run: (S, c) => L.crime.judge(S, c.cid, { red: c.red, plea: true }) } }] });
  T({ id: 'policeStop', cat: 'Crime', ages: [16, 80], cool: 3, w: S => S.crime.heat > 3 ? 2 : 0, when: free, text: 'A police car pulls up beside you. "Mind if we ask you a few questions?"', choices: [
    { label: 'Stay calm and answer', o: W([.7, 'I answered their questions and they let me go.', { heat: -1 }], [.3, 'My answers did not add up.', { tone: 'bad', run: S => { L.crime.arrest(S, S.crime.last || 'shoplift', false); } }]) },
    { label: 'Run', o: W([.4, 'I ran and lost them in the back streets.', { heat: 2, st: { fit: 1 } }], [.6, 'I ran. They were faster.', { tone: 'bad', run: S => { L.crime.arrest(S, S.crime.last || 'shoplift', true); } }]) },
    { label: 'Ask for a lawyer', t: 'I said I wanted a lawyer. They had nothing to hold me on.', fx: { heat: -.5 } }] });
  T({ id: 'prisonFight', cat: 'Prison', dyn: true, jail: true, text: 'A huge inmate blocks your path in the yard. "That is my bench."', choices: [
    { label: 'Fight', o: W([1, '', { run: S => { if (!S.prison) return ''; if (S.st.fit + U.int(-20, 20) > 55) { L.fx(S, { grit: 2 }); return 'I won the fight in the yard. People leave me alone now.'; } L.fx(S, { health: -8 }); S.prison.good = Math.max(0, S.prison.good - 2); return 'I lost the fight in the yard and spent a week in the infirmary.'; } }]) },
    { label: 'Walk away', t: 'I found another bench.', fx: { st: { happy: -2 } } },
    { label: 'Talk your way out', o: W([.5, 'I made the big guy laugh. We play cards now.', { st: { charm: 2 } }], [.5, 'Talking did not work. I took a punch and walked away.', { st: { health: -3 } }]) }] });
  T({ id: 'prisonGang', cat: 'Prison', dyn: true, jail: true, text: 'A gang offers you protection. All they want is a few favors.', choices: [
    { label: 'Join them', t: 'I joined a prison gang. Nobody touches me, and I do what I am told.', fx: { karma: -6, run: S => { if (S.prison) S.prison.good = Math.max(0, S.prison.good - 3); L.crime.learn(S, 'scam', 1); } } },
    { label: 'Decline politely', o: W([.6, 'I turned the gang down. They respected it.', {}], [.4, 'I turned the gang down. They did not take it well.', { st: { health: -6 }, tone: 'bad' }]) }] });
  T({ id: 'prisonLetter', cat: 'Prison', dyn: true, jail: true, text: 'A letter arrives from home. It is the first one in months.', choices: [
    { label: 'Write back right away', t: 'I wrote a long letter home. It helped to put it into words.', fx: { st: { happy: 5 }, rel: ['parents', 5] } },
    { label: 'Leave it unopened', t: 'I could not bring myself to open the letter.', fx: { st: { happy: -3 } } }] });
  T({ id: 'rivalCrew', cat: 'Crime', dyn: true, text: 'A rival crew is moving in on your territory. They sent a message through one of your people.', choices: [
    { label: 'Hit back hard', o: W([.5, 'We pushed the rival crew out. The streets are mine.', { heat: 3, karma: -8, run: S => { const m = S.paths.mafia; if (m && m.on) m.respect = U.clamp(m.respect + 6); } }], [.5, 'The war with the rival crew cost me money and people.', { $: -15000, heat: 4, karma: -8, tone: 'bad', run: S => { const m = S.paths.mafia; if (m && m.on) m.crew = Math.max(2, m.crew - 2); } }]) },
    { label: 'Negotiate a split', t: 'I gave up a few corners to the rival crew to keep the peace.', fx: { run: S => { const d = S.paths.dealer; if (d && d.on && L.deal) L.deal.loseTurf(S); const m = S.paths.mafia; if (m && m.on) m.respect = U.clamp(m.respect - 4); } } },
    { label: 'Pay them off', if: S => can(S, 10000), t: 'I paid the rival crew to go away. For now.', fx: { $: -10000 } }] });
  const DP = S => L.deal.get(S), bulkN = (S, c) => Math.max(5, Math.min(DP(S).inv[c.k] || 0, c.n || (c.n = U.int(15, 60))));
  T({ id: 'dealBulk', cat: 'Crime', title: 'A bulk buyer', dyn: true,
    text: (S, c) => 'A buyer from out of town wants ' + bulkN(S, c) + ' bundles of ' + c.k + ' all at once, at a discount. It is fast money, but you do not know them.',
    choices: [
      { label: (S, c) => 'Sell at 85% · ' + U.short(bulkN(S, c) * L.deal.street(S, DP(S), c.k) * .85), if: (S, c) => (DP(S).inv[c.k] || 0) >= 5, fx: { run: (S, c) => { const p = DP(S), n = Math.min(p.inv[c.k], bulkN(S, c)); if (U.chance(.12)) { p.inv[c.k] -= n; S.crime.heat += 8; return 'The buyer was undercover. They took the product and now the police are building a case.'; } const m = Math.round(n * L.deal.street(S, p, c.k) * .85); p.inv[c.k] -= n; p.dirty += m; return 'The deal went smooth. ' + U.short(m) + ' in dirty money.'; } } },
      { label: 'Haggle for full price', if: (S, c) => (DP(S).inv[c.k] || 0) >= 5, fx: { run: (S, c) => { const p = DP(S), n = Math.min(p.inv[c.k], bulkN(S, c)), r = Math.random(); if (r < .45) { const m = Math.round(n * L.deal.street(S, p, c.k)); p.inv[c.k] -= n; p.dirty += m; return 'They paid full price. ' + U.short(m) + ' in dirty money.'; } if (r < .85) return 'The buyer walked.'; p.inv[c.k] -= n; S.crime.heat += 8; return 'It was a setup. The buyer was a cop.'; } } },
      { label: 'Pass. Something feels off', t: 'I passed on the bulk deal. Better safe.', fx: {} }] });
  T({ id: 'dealRunner', cat: 'Crime', title: 'A runner got picked up', dyn: true,
    text: S => 'One of your runners was arrested with product on them. The police are pushing them to talk.',
    choices: [
      { label: S => 'Pay for a good lawyer · ' + U.short(25000 * L.col(S)), if: S => S.cash + DP(S).dirty >= 25000 * L.col(S), fx: { run: S => { const p = DP(S), c = Math.round(25000 * L.col(S)), d = Math.min(p.dirty, c); p.dirty -= d; S.cash -= c - d; p.rep = U.clamp(p.rep + 4); return 'The lawyer got my runner out. Word got around that I take care of my people.'; } } },
      { label: 'Cut them loose', o: W([.6, 'My runner kept quiet anyway.', { run: S => { const p = DP(S); if (p.crew.runner) p.crew.runner--; } }], [.4, 'My runner talked.', { heat: 6, tone: 'bad', run: S => { const p = DP(S); if (p.crew.runner) p.crew.runner--; p.rep = U.clamp(p.rep - 6); } }]) }] });
  T({ id: 'informant', cat: 'Crime', dyn: true, text: 'Word reaches you that one of your own people has been talking to the police.', choices: [
    { label: 'Cut them out quietly', t: 'I cut the informant out of everything and changed how we operate.', fx: { heat: -2, run: S => { const m = S.paths.mafia; if (m && m.on) m.crew = Math.max(2, m.crew - 1); } } },
    { label: 'Feed them false information', o: W([.6, 'I fed the informant garbage. The police raided an empty warehouse.', { heat: -4, tone: 'good' }], [.4, 'The informant saw through it. The police have more than I thought.', { heat: 5, tone: 'bad' }]) },
    { label: 'Ignore the rumor', o: W([.5, 'The rumor about an informant was just a rumor.', {}], [.5, 'The rumor was true.', { heat: 6, tone: 'bad' }]) }] });

  /* ====================== FAME AND BUSINESS ====================== */
  T({ id: 'paparazzi', cat: 'Fame', dyn: true, text: 'Photographers have you cornered outside a restaurant, shouting questions.', choices: [
    { label: 'Smile and wave', t: 'I smiled for the photographers. The photos were flattering.', fx: { image: 4, fans: .03 } },
    { label: 'Shove a camera away', o: W([.5, 'The shove made every front page.', { image: -10, fans: .05, tone: 'bad' }], [.5, 'The photographer is suing me.', { image: -8, $: -20000, tone: 'bad' }]) },
    { label: 'Duck out the back', t: 'I slipped out through the kitchen.', fx: {} }] });
  T({ id: 'oldPost', cat: 'Fame', dyn: true, text: 'Someone dug up an embarrassing post you wrote years ago. It is trending.', choices: [
    { label: 'Apologize sincerely', t: 'I apologized. Most people moved on.', fx: { image: -3 } },
    { label: 'Joke about it', o: W([.5, 'My joke about the old post landed. People liked the honesty.', { image: 4, fans: .05, tone: 'good' }], [.5, 'My joke made it worse.', { image: -12, fans: -.08, tone: 'bad' }]) },
    { label: 'Say nothing', t: 'I stayed quiet until the story died.', fx: { image: -6 } }] });
  T({ id: 'viral', cat: 'Fame', ages: [13, 70], cool: 6, when: S => S.fame.acct, text: 'A clip of you tripping over a curb is going viral.', choices: [
    { label: 'Lean into it', t: 'I reposted my own fall with a joke. People loved it.', fx: { fans: .4, image: 4, tone: 'good', run: S => { S.fame.followers += 1500; } } },
    { label: 'Ask them to take it down', o: W([.4, 'They took the clip down.', {}], [.6, 'Asking made the clip spread faster.', { fans: .15, image: -3 }]) },
    { label: 'Log off for a month', t: 'I deleted the apps and read three books.', fx: { st: { happy: 2, smarts: 1, stress: -6 } } }] });
  T({ id: 'bizLawsuit', cat: 'Business', ages: [18, 90], cool: 6, when: S => S.biz.length > 0, text: 'A customer slipped at your business and is threatening to sue.', choices: [
    { label: 'Settle quietly', if: S => can(S, 12000), t: 'I settled the claim quietly.', fx: { $: -12000 } },
    { label: 'Fight it in court', o: W([.55, 'The case against my business was thrown out.', { $: -3000, tone: 'good' }], [.45, 'I lost the case. It cost me $40,000 and some bad press.', { $: -40000, tone: 'bad', run: S => { S.biz.forEach(b => { b.rep = U.clamp(b.rep - 6); }); } }]) },
    { label: 'Apologize and comp them for life', t: 'I apologized in person. They dropped it and became a regular.', fx: { st: { charm: 1 }, run: S => { S.biz.forEach(b => { b.rep = U.clamp(b.rep + 3); }); } } }] });
  T({ id: 'collab', cat: 'Fame', ages: [14, 70], cool: 4, when: S => L.paths.on(S, 'music') && S.paths.music.rank >= 1, text: 'A bigger artist wants you on a track. They keep most of the money, but the exposure is huge.', choices: [
    { label: 'Do the feature', t: 'I did the feature. My name is everywhere.', fx: { fans: .25, tone: 'good', run: S => { S.fame.followers += 20000; S.paths.music.act++; } } },
    { label: 'Ask for an even split', o: W([.35, 'They agreed to an even split. The track charted.', { $: 60000, fans: .2, tone: 'good' }], [.65, 'They found someone cheaper.', {}]) },
    { label: 'Decline', t: 'I passed on the feature to protect my own sound.', fx: { st: { grit: 1 } } }] });

  /* ====================== BASKETBALL ====================== */
  const HB = S => L.hoops.onTeam(S), VAR = S => HB(S) && S.edu.stage !== 'middle', b = (text, sk, fm, tone) => ({ tone: tone || (sk + fm >= 0 ? 'good' : 'bad'), run: S => text + ' ' + L.hoops.bump(S, sk, fm) });
  const H = o => { o.cat = 'Basketball'; T(o); };
  /* NBA draft and contracts */
  const OF = S => S.nba && S.nba.offer, KIND = { rookie: 'Rookie contract', renew: 'Contract extension', fa: 'Free agent offer' };
  H({ id: 'nbaDeclare', title: 'Declare for the NBA draft?', dyn: true,
    text: S => 'Scouts have been at every game. Your basketball skill is ' + S.hoops.skill + ' and your best season was ' + S.hoops.best + ' points a game. Your chance of being drafted is about ' + L.nba.draft(S).chance + '%.',
    choices: [
      { label: 'Declare for the draft', fx: { run: S => { const r = L.run(S, 'nba.declare', []); return S.nba ? '' : (r && r.msg) || ''; } } },
      { label: 'Wait another year and keep improving', t: 'I decided to wait a year and keep working on my game.', fx: { run: S => { L.hoops.get(S).skill += 1; return 'I decided to wait a year. Extra work in the gym paid off a little.'; } } },
      { label: 'Stop asking me, I am done with basketball', t: 'I told the scouts I am not going pro.', fx: { flag: 'noDraft' } }] });
  H({ id: 'nbaOffer', title: S => KIND[OF(S).kind] || 'Contract offer', dyn: true,
    text: S => { const n = S.nba, o = OF(S), l = n.last; return o.kind === 'rookie' ? 'The ' + o.team + ' drafted you with pick #' + n.pick + '. They are offering ' + o.yrs + ' years at ' + U.money(o.sal) + ' a year.' + (S.id.country !== 'United States' ? ' Signing means leaving ' + S.id.country + ' and relocating to ' + L.nba.city(o.team) + ' in the United States.' : '') : 'The ' + o.team + ' are offering ' + o.yrs + ' years at ' + U.money(o.sal) + ' a year.' + (o.team !== S.nba.team || S.id.country !== 'United States' ? ' Signing means moving to ' + L.nba.city(o.team) + '.' : '') + (l ? ' Last season you averaged ' + l.ppg + ' points with an overall rating of ' + L.nba.ovr(S) + '.' : '') + (o.asked ? ' You already asked for more once.' : ''); },
    choices: [
      { label: S => 'Accept · ' + U.short(OF(S).sal) + ' a year for ' + OF(S).yrs + ' years', fx: { tone: 'good', run: S => L.nba.answer(S, 'accept') } },
      { label: 'Ask for more money', if: S => !OF(S).asked, fx: { run: S => L.nba.answer(S, 'more') } },
      { label: S => OF(S).kind === 'rookie' ? 'Decline and re-enter the draft next year' : !S.nba.on ? 'Decline and try again next year' : OF(S).kind === 'renew' ? 'Decline and test free agency' : 'Decline and sit out the season', fx: { run: S => L.nba.answer(S, 'decline') } }] });
  /* politics: end of a term */
  T({ id: 'polTerm', cat: 'Politics', title: 'Your term is ending', dyn: true,
    text: S => { const p = S.pol; return 'Your four years as ' + U.low(L.pol.title(S)) + ' are up. Your approval rating is ' + Math.round(p.approval) + '%. What now?'; },
    choices: [
      { label: S => 'Run for re-election as ' + L.pol.OFF[S.pol.office].name.toLowerCase(), if: S => !(S.pol.office === 3 && S.pol.held[3] >= 2), fx: { run: S => L.pol.after(S, 'again') } },
      { label: S => S.pol.office < 3 ? 'Run for ' + L.pol.OFF[S.pol.office + 1].name.toLowerCase() + (S.age < L.pol.OFF[S.pol.office + 1].age ? ' (need age ' + L.pol.OFF[S.pol.office + 1].age + ')' : '') : 'There is no higher office', if: S => S.pol.office < 3 && S.age >= L.pol.OFF[S.pol.office + 1].age, fx: { run: S => L.pol.after(S, 'up') } },
      { label: 'Step down and leave politics', fx: { run: S => L.pol.after(S, 'down') } }] });
  /* graduation: would you like to go to college? */
  const collegeApply = (S, k) => { const r = L.run(S, 'edu.apply', [k, k === 'university' ? '__pick' : 'Business']); if (S.edu.stage === 'university') S.pending.unshift({ id: 'pickMajor', ctx: {} }); return r && r.ok === false ? r.msg : S.edu.stage ? '' : (r && r.msg) || ''; };
  const chanceOf = (S, k) => L.edu && L.edu.chance ? L.edu.chance(S, k) : 0;
  T({ id: 'gradCollege', cat: 'School', title: 'Would you like to go to college?', dyn: true,
    text: S => 'You just graduated from high school with ' + Math.round(S.edu.grades) + '% grades. ' + (S.edu.schol ? 'You have a ' + Math.round(S.edu.schol * 100) + '% ' + (S.edu.scholSport ? S.edu.scholSport.toLowerCase() + ' ' : '') + 'scholarship, so university and community college are guaranteed to accept you' + (S.edu.scholSport ? ' and you go straight onto the ' + S.edu.scholSport.toLowerCase() + ' team (you have to play to keep it)' : '') + '. ' : '') + 'What comes next?',
    choices: [
      { label: S => 'Apply to university (4 years) · ' + chanceOf(S, 'university') + '% chance', if: S => chanceOf(S, 'university') > 0, fx: { run: S => collegeApply(S, 'university') } },
      { label: S => 'Community college (2 years) · ' + chanceOf(S, 'community') + '% chance', fx: { run: S => collegeApply(S, 'community') } },
      { label: S => 'Trade school (2 years) · ' + chanceOf(S, 'trade') + '% chance', fx: { run: S => collegeApply(S, 'trade') } },
      { label: 'Skip college and start working', t: 'I decided to skip college and go straight into the working world.', fx: { st: { happy: 2 } } },
      { label: 'Take some time to figure it out', t: 'I am taking time to figure out what I want. I can still apply from the School screen.', fx: {} }] });
  T({ id: 'pickMajor', cat: 'School', title: 'Pick your major', dyn: true, text: 'You are heading to university. What will you study? You can switch later from the School screen.',
    choices: D.majors.map(m => ({ label: m, fx: { tone: 'good', run: S => { S.edu.major = m; return 'I declared ' + m + ' as my major.'; } } })) });
  H({ id: 'coachRecruit', title: 'The coach noticed you', dyn: true, text: (S, c) => 'Coach ' + c.coach + ' watched you play in middle school last year (' + c.ppg + ' points a game) and wants you on the high school team. "I have seen a lot of kids. You have something."', choices: [
    { label: 'Join the team', fx: { tone: 'good', run: S => { S.edu.sport = 'Basketball'; return 'I joined the high school team. Coach gave me extra reps from day one. ' + L.hoops.bump(S, U.int(4, 7), 3); } } },
    { label: 'Ask to start as a freshman', fx: { run: S => { S.edu.sport = 'Basketball'; return L.hoops.get(S).skill >= 38 || U.chance(.35) ? 'Coach liked my confidence and put me in the starting lineup. ' + L.hoops.bump(S, U.int(6, 9), 5) : 'Coach admired my nerve but brought me off the bench. ' + L.hoops.bump(S, U.int(2, 4), -1); } } },
    { label: 'Say no and focus on school', t: 'I told the coach thanks, but no.', fx: { grades: 5 } }] });
  H({ id: 'hbParty', ages: [12, 22], cool: 3, w: 2, when: HB, text: 'There is a big game tomorrow night, and your friends are throwing a party tonight.', choices: [
    { label: 'Stay home and rest', fx: b('I slept nine hours and felt sharp on the court.', 1, 3) },
    { label: 'Go for an hour', o: W([.6, '', b('I left the party early and still played well.', 0, 1)], [.4, '', b('One hour turned into four. I was sluggish all game.', 0, -3)]) },
    { label: 'Go all night', fx: b('Great party. Terrible game. Coach noticed.', -1, -5) }] });
  H({ id: 'hbBenched', ages: [12, 22], cool: 3, w: 1.8, when: HB, text: 'After a bad game, Coach benched you for the next one.', choices: [
    { label: 'Work harder in practice', fx: b('I was first in and last out all week and won my spot back.', 3, 2) },
    { label: 'Argue with the coach', o: W([.3, '', b('Coach respected me for standing up for myself.', 0, 2)], [.7, '', b('Coach did not appreciate it. I sat three more games.', -1, -5)]) },
    { label: 'Sulk and wait it out', fx: b('I stewed on the bench and lost my rhythm.', 0, -2) }] });
  H({ id: 'hbHog', ages: [12, 22], cool: 3, w: 1.5, when: HB, text: 'A teammate keeps hogging the ball and freezing you out.', choices: [
    { label: 'Talk to them privately', o: W([.65, '', b('We cleared the air and the ball started moving.', 1, 3)], [.35, '', b('They brushed me off. Nothing changed.', 0, -1)]) },
    { label: 'Take your own shots anyway', o: W([.45, '', b('I caught fire and dropped 25.', 2, 4)], [.55, '', b('I forced bad shots and Coach pulled me.', 0, -4)]) },
    { label: 'Tell the coach', fx: b('Coach adjusted the offense. More looks came my way.', 0, 2) }] });
  H({ id: 'hbAnkle', ages: [12, 22], cool: 3, w: 1.4, when: HB, text: 'You tweaked your ankle in practice right before the playoffs.', choices: [
    { label: 'Rest it properly', fx: b('I missed two games and came back healthy.', 0, -1, '') },
    { label: 'Play through the pain', o: W([.5, '', b('I gutted it out and played some of my best ball.', 2, 4)], [.5, '', { tone: 'bad', cond: 'injury', run: S => 'I made the ankle worse. I am out for weeks. ' + L.hoops.bump(S, -3, -5) }]) }] });
  H({ id: 'hbMentor', ages: [12, 22], cool: 4, w: 1.2, when: HB, text: 'An older player who went pro overseas offers to train with you at 6 AM all summer.', choices: [
    { label: 'Say yes', o: W([.8, '', b('Brutal mornings, real results. My game leveled up.', 5, 2)], [.2, '', b('I burned out halfway through the summer.', 1, -2)]) },
    { label: 'Say no, it is summer', t: 'I enjoyed my summer.', fx: {} }] });
  H({ id: 'hbTrash', ages: [12, 22], cool: 3, w: 1.3, when: HB, text: 'A player from your rival school has been trash-talking you online all week.', choices: [
    { label: 'Let your game do the talking', o: W([.6, '', b('I dropped 30 on them. The comments went quiet.', 2, 4)], [.4, '', b('I pressed too hard and had an off night.', 0, -2)]) },
    { label: 'Fire back online', o: W([.5, '', b('My reply went viral at school. I played with swagger.', 0, 2)], [.5, '', b('It got ugly. Coach sat me for the first half.', 0, -3)]) },
    { label: 'Confront them after the game', fx: b('It turned into a shoving match. I was suspended for two games.', 0, -6) }] });
  H({ id: 'hbScout', ages: [15, 23], cool: 2, w: S => L.hoops.get(S).skill >= 45 ? 2.2 : .4, when: VAR, text: 'A college scout is in the stands tonight, and everyone knows who they came to see.', choices: [
    { label: 'Play your normal game', fx: { run: S => U.chance(.35 + L.hoops.get(S).skill / 200) ? 'I stayed calm and played my game. The scout took notes. ' + L.hoops.bump(S, 2, 3) : 'Solid but quiet night. The scout left at halftime. ' + L.hoops.bump(S, 0, -1) } },
    { label: 'Put on a show', o: W([.4, '', b('Highlight dunk, deep threes, the works. The gym went crazy.', 3, 6)], [.6, '', b('I forced it and turned the ball over six times.', 0, -5)]) },
    { label: 'Let nerves win and sit out', fx: b('I told Coach I was sick. The scout never saw me.', -1, -3) }] });
  H({ id: 'hbGrades', ages: [12, 22], cool: 3, w: S => S.edu.grades < 70 ? 2.4 : .5, when: HB, text: 'Your grades are slipping. Coach says you will be benched if they do not come up.', choices: [
    { label: 'Get a tutor and study', fx: { grades: 8, tone: 'good', run: S => 'My grades came back up and I stayed on the court. ' + L.hoops.bump(S, 0, 1) } },
    { label: 'Spend more time in the gym', fx: { grades: -4, tone: 'bad', run: S => 'I got better, but the school benched me for grades. ' + L.hoops.bump(S, 2, -5) } },
    { label: 'Copy a friend\'s homework', o: W([.6, 'It worked, this time.', { grades: 4 }], [.4, '', { grades: -6, tone: 'bad', run: S => 'We both got caught. Coach suspended me. ' + L.hoops.bump(S, 0, -6) }]) }] });
  H({ id: 'hbSupp', ages: [15, 22], cool: 5, w: .9, when: VAR, text: 'A guy at the gym offers you a "supplement" that he swears will add inches to your vertical.', choices: [
    { label: 'Refuse', fx: b('I stuck to real training.', 0, 1) },
    { label: 'Take it', o: W([.55, '', { tone: 'good', st: { health: -3 }, run: S => 'I felt incredible on the court. ' + L.hoops.bump(S, 3, 4) }], [.45, '', { tone: 'bad', st: { health: -5 }, run: S => 'I failed a drug test and was suspended for the season. ' + L.hoops.bump(S, -2, -8) }]) }] });
  H({ id: 'hbClutch', ages: [12, 22], cool: 2, w: 1.6, when: HB, text: 'Down one with three seconds left in a playoff game. Coach draws up the last play for you.', choices: [
    { label: 'Take the shot', fx: { run: S => U.chance(.3 + L.hoops.get(S).skill / 220 + S.st.grit / 500) ? 'Bang. Game winner. My teammates mobbed me. ' + L.hoops.bump(S, 2, 6) : 'It rimmed out. I will think about that one for a while. ' + L.hoops.bump(S, 1, -2) } },
    { label: 'Drive and kick to a teammate', o: W([.55, '', b('My pass set up the winning shot. Coach loved it.', 1, 3)], [.45, '', b('The defense read it. Turnover. Season over.', 0, -2)]) },
    { label: 'Ask Coach to run it for someone else', fx: b('My teammate took the shot. Coach wondered why I did not want the ball.', 0, -3) }] });
  H({ id: 'hbTravel', ages: [13, 18], cool: 4, w: S => L.hoops.get(S).skill >= 35 ? 1.3 : .3, when: HB, text: 'A travel team invites you to play summer league against the best players in the region.', choices: [
    { label: 'Join the travel team', o: W([.75, '', b('Playing top competition all summer sharpened my game.', 4, 3)], [.25, '', b('I barely got minutes against older players.', 1, -2)]) },
    { label: 'Work on your own', fx: b('I put in solo work at the local court.', 2, 0) },
    { label: 'Take the summer off', t: 'I recharged over the summer.', fx: { st: { happy: 3 } } }] });
})();

