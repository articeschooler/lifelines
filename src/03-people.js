/* ===== people: family, friends, romance, children ===== */
(function () {
  const U = L.U, D = L.D, P = L.people = {};
  const pool = S => D.pools[L.country(S).pool];
  // no one in the family shares a first name with me or with a living relative
  P.name = (S, g) => { const list = g === 'f' ? pool(S).f : g === 'm' ? pool(S).m : pool(S).m.concat(pool(S).f), taken = new Set([S.id && S.id.first].concat((S.people || []).filter(p => p.alive && ['mother', 'father', 'sibling', 'child', 'spouse'].includes(p.role)).map(p => p.first))); const free = list.filter(n => !taken.has(n)); return U.pick(free.length ? free : list); };
  P.last = S => U.pick(pool(S).last);
  P.full = p => p.first + ' ' + p.last;
  P.find = (S, id) => S.people.find(p => p.id === id) || null;
  P.of = (S, roles) => S.people.filter(p => p.alive && roles.includes(p.role));
  P.FAMILY = ['mother', 'father', 'sibling', 'grandparent', 'relative', 'guardian'];
  P.LOVE = ['partner', 'fiance', 'spouse', 'third'];
  P.partner = S => S.people.find(p => p.alive && ['spouse', 'fiance', 'partner'].includes(p.role)) || null;
  P.third = S => S.people.find(p => p.alive && p.role === 'third') || null;
  P.kids = S => S.people.filter(p => p.role === 'child');
  P.label = p => {
    const g = p.g, x = (f, m, n) => g === 'f' ? f : g === 'm' ? m : n;
    switch (p.role) {
      case 'mother': return 'Mother'; case 'father': return 'Father'; case 'guardian': return 'Guardian';
      case 'sibling': return x('Sister', 'Brother', 'Sibling'); case 'grandparent': return x('Grandmother', 'Grandfather', 'Grandparent');
      case 'relative': return x('Aunt', 'Uncle', 'Relative'); case 'child': return x('Daughter', 'Son', 'Child');
      case 'partner': return x('Girlfriend', 'Boyfriend', 'Partner'); case 'fiance': return x('Fiancée', 'Fiancé', 'Fiancé');
      case 'spouse': return x('Wife', 'Husband', 'Spouse'); case 'third': return 'Third partner'; case 'ex': return 'Ex'; case 'enemy': return 'Enemy'; case 'cellmate': return 'Cellmate';
      default: return p.inh ? 'Family friend' : p.rel >= 88 ? 'Best friend' : p.rel < 38 ? 'Acquaintance' : 'Friend';
    }
  };
  P.mood = r => r >= 88 ? 'Adores you' : r >= 68 ? 'Close' : r >= 45 ? 'Friendly' : r >= 22 ? 'Distant' : 'Hostile';
  P.bump = (p, d) => { if (p) p.rel = U.clamp(Math.round(p.rel + d)); };
  P.make = (S, o) => {
    o = o || {}; const g = o.g || U.pick(['m', 'f']), age = o.age == null ? 25 : o.age, w = L.wage(S);
    const p = { id: U.uid(), first: o.first || P.name(S, g), last: o.last || P.last(S), g, age, look: o.look || L.avatar.random(g), role: o.role || 'friend', rel: o.rel == null ? 40 : o.rel, alive: true, trait: U.pick(D.traits), compat: U.int(25, 98), met: S.age, since: S.age, hp: U.int(55, 98) };
    p.job = o.job || (age >= 66 ? 'Retired' : age >= 22 ? U.pick(D.jobNames) : age >= 5 ? 'Student' : 'Child');
    p.inc = o.inc != null ? o.inc : age >= 22 ? Math.max(Math.round(12000 * w), U.round(U.gauss(50000, 22000) * w, 100)) : 0;
    return p;
  };
  P.add = (S, o) => { const p = P.make(S, o); S.people.push(p); return p; };

  /* ---------- the family you are born into ---------- */
  P.makeFamily = S => {
    const bg = D.backgrounds.find(b => b.id === S.id.bg) || D.backgrounds[2], w = bg.w, pay = D.parentPay[w] * L.wage(S), last = S.id.last;
    const ma = U.int(20, 38), mom = P.add(S, { role: 'mother', g: 'f', age: ma, last, rel: U.int(62, 96), job: U.pick(D.parentJobs[w]), inc: U.round(pay * U.gauss(.9, .2), 100) });
    const single = U.chance(w <= 1 ? .22 : .1);
    const dad = single ? null : P.add(S, { role: 'father', g: 'm', age: ma + U.int(-2, 8), last, rel: U.int(55, 95), job: U.pick(D.parentJobs[w]), inc: U.round(pay * U.gauss(1.1, .25), 100) });
    const mix = () => L.avatar.child(mom.look, dad ? dad.look : mom.look);
    if (!S.look) S.look = mix();
    const n = U.pick([0, 0, 1, 1, 1, 2, 2, 3]);
    for (let i = 0; i < n; i++) { const a = U.int(1, Math.max(1, ma - 19)); if (a > 14) continue; P.add(S, { role: 'sibling', age: a, last, rel: U.int(35, 90), look: mix() }); }
    ['f', 'm', 'f', 'm'].forEach((g, i) => { const a = ma + U.int(22, 32) + (i > 1 ? 2 : 0); if (a < 90 && U.chance(.8)) P.add(S, { role: 'grandparent', g, age: a, last: i < 2 ? P.last(S) : last, rel: U.int(50, 95), job: a > 65 ? 'Retired' : U.pick(D.parentJobs[w]), inc: U.round(pay * .5, 100) }); });
    if (U.chance(.6)) P.add(S, { role: 'relative', age: ma + U.int(-6, 8), last: U.chance(.5) ? last : P.last(S), rel: U.int(30, 75) });
    return { mom, dad, single };
  };

  /* ---------- guards ---------- */
  const get = (S, id, key) => {
    const p = P.find(S, id); if (!p) return [null, L.no('I could not find them.')];
    if (!p.alive) return [null, L.no(p.first + ' has passed away.')];
    if (S.prison && !['mother', 'father', 'spouse', 'partner', 'fiance', 'child', 'sibling', 'cellmate'].includes(p.role)) return [null, L.no('I cannot see ' + p.first + ' from prison.')];
    if (key && L.used(S, key + id)) return [null, L.no('I already did that with ' + p.first + ' this year.')];
    return [p, null];
  };
  const adultPair = (S, p) => S.age >= 18 && p.age >= 18;

  /* ---------- meeting and everyday interactions ---------- */
  const PLACES = { school: ['at school', S => !!S.edu.stage], work: ['at work', S => !!S.job], online: ['online', S => S.age >= 13], social: ['at a party', S => S.age >= 16], neighbor: ['in the neighborhood', () => true], gym: ['at the gym', S => S.age >= 16] };
  P.places = PLACES;
  P.meet = (S, where, quiet) => {
    const a = S.age, lo = a < 18 ? Math.max(4, a - 2) : Math.max(18, a - 9), hi = a < 18 ? a + 2 : a + 9;
    const p = P.add(S, { age: U.int(lo, hi), rel: U.int(22, 44) + Math.round((S.st.charm - 50) / 6) });
    if (!quiet) L.say(S, 'I met ' + P.full(p) + ' ' + (PLACES[where] ? PLACES[where][0] : 'around town') + '.', 'good');
    return p;
  };
  L.def('rel.meet', (S, where) => {
    const pl = PLACES[where]; if (!pl || !pl[1](S)) return L.no('That is not an option right now.');
    if (S.prison) return L.no('Not from prison.');
    if (L.used(S, 'meet' + where)) return L.no('I already tried meeting people there this year.');
    L.use(S, 'meet' + where);
    if (!U.chance(.55 + S.st.charm / 250)) return L.note('I did not click with anyone ' + pl[0] + ' this time.');
    const p = P.meet(S, where, true); return L.ok(S, 'I met ' + P.full(p) + ' ' + pl[0] + '. We swapped numbers.');
  });
  L.def('rel.time', (S, id) => {
    const [p, e] = get(S, id, 'time'); if (e) return e; if (S.prison) return L.no('Visits only, and not this year.');
    L.pay(S, L.price(S, P.LOVE.includes(p.role) ? 80 : 40), 'Going out'); L.use(S, 'time' + id);
    P.bump(p, U.int(5, 10) + (p.compat > 60 ? 2 : 0)); L.fx(S, { happy: 3, stress: -4 });
    return L.ok(S, 'I spent time with ' + L.my(p) + '.');
  });
  L.def('rel.talk', (S, id) => {
    const [p, e] = get(S, id, 'talk'); if (e) return e; L.use(S, 'talk' + id);
    if (U.chance(.2 + S.st.charm / 130)) { P.bump(p, U.int(3, 7)); return L.ok(S, 'I had a long, easy talk with ' + L.my(p) + '.'); }
    P.bump(p, -1); return L.ok(S, 'I tried to chat with ' + L.my(p) + ', but it was awkward.', '');
  });
  L.def('rel.gift', (S, id, tier) => {
    tier = +tier; if (![0, 1, 2].includes(tier)) return L.no('Pick a gift.'); const [p, e] = get(S, id, 'gift'); if (e) return e; const c = Math.round([50, 500, 5000][tier] * L.col(S));
    if (!L.pay(S, c, 'Gifts')) return L.no('I cannot afford a ' + U.money(c) + ' gift.');
    L.use(S, 'gift' + id); P.bump(p, [4, 9, 16][tier] + U.int(0, 3)); L.stat(S, 'happy', 1);
    return L.ok(S, 'I gave ' + L.my(p) + ' a ' + ['small', 'thoughtful', 'lavish'][tier] + ' gift. ' + U.pick(['They loved it.', 'It went over well.', 'Big smile.']));
  });
  L.def('rel.insult', (S, id) => {
    const [p, e] = get(S, id, 'ins'); if (e) return e; L.use(S, 'ins' + id); P.bump(p, -U.int(10, 20)); L.fx(S, { stress: 4 });
    if (p.rel < 10 && p.role === 'friend') { p.role = 'enemy'; return L.ok(S, 'I said things I cannot take back. ' + p.first + ' is now my enemy.', 'bad'); }
    return L.ok(S, 'I got into it with ' + L.my(p) + '.', 'bad');
  });
  L.def('rel.sorry', (S, id) => {
    const [p, e] = get(S, id, 'sorry'); if (e) return e; L.use(S, 'sorry' + id);
    if (U.chance(.45 + S.st.charm / 200)) { P.bump(p, U.int(8, 15)); if (p.role === 'enemy' && p.rel >= 30) p.role = 'friend'; return L.ok(S, 'I apologized to ' + L.my(p) + '. They accepted.'); }
    return L.ok(S, 'I apologized to ' + L.my(p) + '. They were not ready to hear it.', '');
  });
  L.def('rel.askMoney', (S, id) => {
    const [p, e] = get(S, id, 'ask'); if (e) return e; if (!P.FAMILY.includes(p.role)) return L.no('I can only ask family for money.');
    L.use(S, 'ask' + id);
    if (!U.chance(U.clamp(p.rel / 100 - (S.age > 25 ? .25 : 0), .05, .9))) { P.bump(p, -4); return L.ok(S, 'I asked ' + L.my(p) + ' for money. The answer was no.', 'bad'); }
    const amt = U.round(Math.max(20, (p.inc || 20000) * (S.age < 18 ? .004 : .03) * U.gauss(1, .3)), 10); L.earn(S, amt, 'Family help'); P.bump(p, -3);
    return L.ok(S, L.My(p) + ' gave me ' + U.money(amt) + '.');
  });
  L.def('rel.favor', (S, id) => {
    const [p, e] = get(S, id); if (e) return e; if (!p.inh) return L.no('Only old family friends owe me favors.');
    if (S.age < 16) return L.no('I am too young to call in favors.');
    if (p.favor != null && S.age - p.favor < 3) return L.no(p.first + ' already helped me recently.');
    p.favor = S.age; P.bump(p, -6);
    const r = U.pick(['job', 'cash', 'intro']);
    if (r === 'job') { S.flags.ref = 1; return L.ok(S, p.first + ' promised to put in a word for me. My next job application has a much better chance.'); }
    if (r === 'cash') { const a = U.round((p.inc || 40000) * .08, 100); L.earn(S, a, 'Family help'); return L.ok(S, p.first + ' remembered my family fondly and sent me ' + U.money(a) + '.'); }
    const n = P.meet(S, 'social', true); n.rel = 50; return L.ok(S, p.first + ' introduced me to ' + P.full(n) + '.');
  });
  L.def('rel.cut', (S, id) => { const [p, e] = get(S, id); if (e) return e; if (P.FAMILY.includes(p.role) || p.role === 'child' || P.LOVE.includes(p.role)) return L.no('I cannot just delete ' + p.first + ' from my life.'); S.people = S.people.filter(x => x !== p); return L.ok(S, 'I stopped talking to ' + P.full(p) + '.', ''); });

  /* ---------- romance ---------- */
  const single = S => !P.partner(S);
  L.def('rel.askOut', (S, id) => {
    const [p, e] = get(S, id, 'out'); if (e) return e;
    if (S.age < 14) return L.no('I am too young to date.'); if (!single(S)) return L.no('I am already seeing someone.');
    if (!['friend', 'ex'].includes(p.role)) return L.no('That would be strange.');
    if ((S.age < 18) !== (p.age < 18) || Math.abs(S.age - p.age) > (S.age < 18 ? 2 : 30)) return L.no('The age gap makes that a bad idea.');
    L.use(S, 'out' + id);
    const ch = U.clamp(.3 + (p.rel - 40) / 110 + (S.st.looks - 50) / 300 + (S.st.charm - 50) / 300 + (p.compat - 50) / 250, .04, .92);
    if (!U.chance(ch)) { P.bump(p, -5); L.fx(S, { happy: -3 }); return L.ok(S, 'I asked ' + p.first + ' out. They said they see me as a friend.', 'bad'); }
    p.role = 'partner'; p.since = S.age; P.bump(p, 12); L.fx(S, { happy: 8 }); S.flags.dated = 1;
    L.mark(S, 'I started dating ' + P.full(p) + '.', 'good'); return L.note('We are dating!', 'good');
  });
  L.def('rel.breakup', (S, id) => {
    const [p, e] = get(S, id); if (e) return e; if (!['partner', 'fiance'].includes(p.role)) return L.no('We are not dating.');
    p.role = 'ex'; p.rel = Math.min(p.rel, 30); L.fx(S, { happy: -5 }); L.mark(S, 'I broke up with ' + P.full(p) + '.', 'bad'); return L.note('It is over.', 'bad');
  });
  L.def('rel.propose', (S, id) => {
    const [p, e] = get(S, id, 'prop'); if (e) return e; if (p.role !== 'partner') return L.no('We are not at that stage.');
    if (!adultPair(S, p)) return L.no('We are too young.');
    L.use(S, 'prop' + id);
    const ch = S.age - p.since < 1 ? .08 : U.clamp((p.rel - 55) / 45, .05, .95);
    if (!U.chance(ch)) { P.bump(p, -10); L.fx(S, { happy: -8 }); return L.ok(S, 'I proposed to ' + p.first + '. They said they were not ready.', 'bad'); }
    p.role = 'fiance'; P.bump(p, 8); L.fx(S, { happy: 10 }); L.mark(S, 'I proposed to ' + P.full(p) + '. They said yes!', 'good'); return L.note('Engaged!', 'good');
  });
  P.WEDDING = [['Courthouse wedding', 1500], ['Classic wedding', 18000], ['Dream wedding', 70000]];
  L.def('rel.marry', (S, id, size) => {
    size = +size; if (!P.WEDDING[size]) return L.no('Pick a wedding.');
    const [p, e] = get(S, id); if (e) return e; if (p.role !== 'fiance') return L.no('We are not engaged.');
    const c = Math.round(P.WEDDING[size][1] * L.col(S)); if (!L.pay(S, c, 'Wedding')) return L.no('That wedding costs ' + U.money(c) + '.');
    p.role = 'spouse'; p.wed = S.age; P.bump(p, 6 + size * 4); L.fx(S, { happy: 8 + size * 4 }); S.flags.married = (S.flags.married || 0) + 1;
    L.mark(S, 'I married ' + P.full(p) + ' in a ' + P.WEDDING[size][0].toLowerCase() + '.', 'good'); return L.note('Just married!', 'good');
  });
  P.divorce = (S, p, theirs) => {
    const cut = S.age - (p.wed || S.age) >= 2 && S.cash > 0 ? Math.round(S.cash * .4) : 0; if (cut) L.charge(S, cut, 'Divorce settlement');
    p.role = 'ex'; p.rel = Math.min(p.rel, 20); L.fx(S, { happy: -12, stress: 12 }); S.flags.divorced = (S.flags.divorced || 0) + 1;
    L.mark(S, (theirs ? P.full(p) + ' divorced me.' : 'I divorced ' + P.full(p) + '.') + (cut ? ' The settlement cost me ' + U.money(cut) + '.' : ''), 'bad');
  };
  L.def('rel.divorce', (S, id) => { const [p, e] = get(S, id); if (e) return e; if (p.role !== 'spouse') return L.no('We are not married.'); P.divorce(S, p); return L.note('Divorced.', 'bad'); });
  L.def('rel.cheat', S => {
    const p = P.partner(S); if (!p) return L.no('I am single.'); if (S.age < 18) return L.no('No.'); if (L.used(S, 'cheat')) return L.no('Once was risky enough this year.');
    L.use(S, 'cheat'); L.fx(S, { happy: 3, stress: 6 }); S.karma -= 8;
    if (!U.chance(.38)) return L.ok(S, 'I had a secret fling. Nobody found out.', '');
    P.bump(p, -45);
    if (p.rel < 25) { if (p.role === 'spouse') P.divorce(S, p, true); else { p.role = 'ex'; L.mark(S, p.first + ' found out I cheated and left me.', 'bad'); } return L.note('I got caught.', 'bad'); }
    return L.ok(S, p.first + ' found out I cheated. Things are very bad at home.', 'bad');
  });
  P.canConceive = (S, p) => p && adultPair(S, p) && S.id.gender !== 'n' && p.g !== 'n' && S.id.gender !== p.g && (S.id.gender === 'f' ? S.age : p.age) <= 46;
  P.addChild = (S, other, adopted) => {
    const g = U.pick(['m', 'f']), c = P.add(S, { role: 'child', g, age: adopted ? U.int(0, 6) : 0, last: S.id.last, rel: 85, look: adopted || !other ? L.avatar.random(g) : L.avatar.child(S.look, other.look) });
    c.other = other ? other.id : null; c.fund = 0; S.flags.kids = (S.flags.kids || 0) + 1; L.fx(S, { happy: 10, stress: 6 });
    L.mark(S, adopted ? 'I adopted ' + c.first + ', age ' + c.age + '.' : 'My ' + (g === 'f' ? 'daughter' : 'son') + ' ' + c.first + ' was born.', 'good'); return c;
  };
  L.def('rel.baby', S => {
    const p = P.partner(S); if (!p) return L.no('I need a partner first.'); if (!adultPair(S, p)) return L.no('We are too young.');
    if (S.flags.preg) return L.no('A baby is already on the way.'); if (L.used(S, 'baby')) return L.no('We already tried this year.');
    if (!P.canConceive(S, p)) return L.no('We cannot have a baby together. Adoption is an option.');
    L.use(S, 'baby'); if (p.rel < 45) return L.ok(S, p.first + ' does not want a baby with things the way they are.', 'bad');
    const a = S.id.gender === 'f' ? S.age : p.age;
    if (U.chance(a < 30 ? .7 : a < 36 ? .55 : a < 41 ? .3 : .1)) { S.flags.preg = p.id; return L.ok(S, S.id.gender === 'f' ? 'I am pregnant!' : p.first + ' is pregnant!'); }
    return L.ok(S, 'We tried for a baby. No luck yet.', '');
  });
  L.def('rel.adopt', S => {
    if (S.age < 21) return L.no('I must be 21 to adopt.'); if (S.prison) return L.no('Not from prison.'); if (S.crime.record.some(r => r.sev >= 3)) return L.no('My record disqualifies me.');
    const c = Math.round(9000 * L.col(S)); if (!L.pay(S, c, 'Adoption')) return L.no('Adoption fees are ' + U.money(c) + '.');
    P.addChild(S, P.partner(S), true); return L.note('Welcome home.', 'good');
  });
  const kid = (S, id, key) => { const [p, e] = get(S, id, key); if (e) return [null, e]; if (p.role !== 'child') return [null, L.no('Not my child.')]; return [p, null]; };
  L.def('kid.play', (S, id) => { const [p, e] = kid(S, id, 'kp'); if (e) return e; L.use(S, 'kp' + id); P.bump(p, 8); L.stat(S, 'happy', 3); return L.ok(S, p.age < 13 ? 'I spent a whole day playing with ' + p.first + '.' : 'I took ' + p.first + ' out, just the two of us.'); });
  L.def('kid.praise', (S, id) => { const [p, e] = kid(S, id, 'kr'); if (e) return e; L.use(S, 'kr' + id); P.bump(p, 5); return L.ok(S, 'I told ' + p.first + ' how proud I am.'); });
  L.def('kid.rules', (S, id) => { const [p, e] = kid(S, id, 'kd'); if (e) return e; L.use(S, 'kd' + id); P.bump(p, -4); p.hp = U.clamp(p.hp + 1); p.raised = (p.raised || 0) + 1; return L.ok(S, 'I set firm rules for ' + p.first + '. Eye roll received.', ''); });
  L.def('kid.fund', (S, id, amt) => { const [p, e] = kid(S, id); if (e) return e; amt = Math.round((+amt || 0) * L.col(S)); if (amt <= 0) return L.no('Enter an amount.'); if (!L.pay(S, amt, 'Children')) return L.no('I do not have ' + U.money(amt) + '.'); p.fund = (p.fund || 0) + amt; P.bump(p, 2); return L.ok(S, 'I put ' + U.money(amt) + ' into ' + p.first + "'s future fund (" + U.money(p.fund) + ' saved).'); });

  /* ---------- things to do with a partner ---------- */
  const LV = (id, name, cost, min, desc, o) => Object.assign({ id, name, cost, min, desc }, o || {});
  P.dates = [
    LV('date', 'Casual date', 60, 14, 'Coffee, a walk, somewhere easy'), LV('fancy', 'Fancy dinner', 400, 18, 'White tablecloths and a big bill'),
    LV('movie', 'Movie night in', 0, 14, 'Blankets, snacks, arguing over what to watch'), LV('cook', 'Cook together', 30, 14, 'Romantic or a disaster'),
    LV('letter', 'Write a love letter', 0, 14, 'Better if you are creative'), LV('surprise', 'Plan a surprise', 250, 16, 'Something they will remember'),
    LV('dance', 'Dance lessons', 500, 18, 'Two left feet optional'), LV('karaoke', 'Karaoke duet', 40, 18, 'Public humiliation, together'),
    LV('getaway', 'Weekend getaway', 2500, 18, 'Two days away from everything'), LV('abroad', 'Vacation abroad', 9000, 18, 'A week somewhere new'),
    LV('tattoo', 'Matching tattoos', 300, 18, 'Permanent. Very permanent.'), LV('prank', 'Prank them', 0, 14, 'Funny to you. Maybe to them.'),
    LV('therapy', 'Couples therapy', 900, 18, 'Works best when things are rocky'), LV('pet', 'Adopt a pet together', 400, 18, 'A dog to share'),
    LV('movein', 'Move in together', 0, 18, 'Share a place and the bills', { only: ['partner', 'fiance', 'third'] }), LV('vows', 'Renew your vows', 6000, 25, 'After five years of marriage', { only: ['spouse'] })
  ];
  P.datesFor = (S, p) => P.dates.filter(d => S.age >= d.min && (!d.only || d.only.includes(p.role)));
  L.def('love.do', (S, id, key) => {
    const [p, e] = get(S, id, 'lv' + key); if (e) return e; const d = P.dates.find(x => x.id === key);
    if (!d || !P.LOVE.includes(p.role) || S.age < d.min || (d.only && !d.only.includes(p.role))) return L.no('That is not available.');
    if (S.prison) return L.no('Not from prison.'); if (key === 'movein' && p.lives) return L.no('We already live together.'); if (key === 'pet' && S.pet) return L.no('I already have a pet.');
    if (key === 'vows' && S.age - (p.wed || S.age) < 5) return L.no('We need five years of marriage first.');
    const c = L.price(S, d.cost); if (!L.pay(S, c, 'Dates')) return L.no('I cannot afford that.');
    L.use(S, 'lv' + key + id); const n = S.used['lvn' + id] = (S.used['lvn' + id] || 0) + 1, taper = n <= 3 ? 1 : n <= 6 ? .4 : .15, nm = p.first, st = S.st;
    const out = (gain, text, tone, hap) => { P.bump(p, gain > 0 ? Math.max(1, Math.round(gain * taper)) : gain); if (hap) L.stat(S, 'happy', hap); S.flags.romance = (S.flags.romance || 0) + 1; return L.ok(S, text, tone); };
    switch (key) {
      case 'date': return out(U.int(4, 8), 'I went on a date with ' + nm + '. Easy and nice.', 'good', 3);
      case 'fancy': return U.chance(.85) ? out(U.int(8, 13), 'I took ' + nm + ' to a fancy dinner. They felt spoiled.', 'good', 4) : out(-4, 'The fancy dinner was a mess. Cold food, and ' + nm + ' found it pretentious.', 'bad', -2);
      case 'movie': return out(U.int(3, 6), 'Movie night in with ' + nm + '. I fell asleep halfway through.', 'good', 2);
      case 'cook': return U.chance(.75) ? out(U.int(5, 9), nm + ' and I cooked dinner together. It was actually good.', 'good', 3) : out(2, 'We set off the smoke alarm, ordered pizza and laughed about it.', '', 2);
      case 'letter': return (st.art + st.charm) / 2 >= 55 ? out(U.int(8, 14), nm + ' cried reading my love letter. In the good way.', 'good', 3) : out(U.int(1, 4), 'My love letter was sweet, if clumsy. ' + nm + ' kept it anyway.', '', 1);
      case 'surprise': return U.chance(.8) ? out(U.int(8, 12), 'My surprise for ' + nm + ' landed perfectly.', 'good', 3) : out(-3, nm + ' does not like surprises. Now I know.', 'bad', -1);
      case 'dance': L.stat(S, 'fit', 1); return out(U.int(6, 10), nm + ' and I took dance lessons and stepped on each other a lot.', 'good', 3);
      case 'karaoke': return U.chance(.6) ? out(U.int(5, 9), 'Our karaoke duet brought the house down.', 'good', 4) : out(3, 'Our duet was so bad the bar went quiet. We laughed all night.', '', 3);
      case 'getaway': L.stat(S, 'stress', -10); return U.chance(.88) ? out(U.int(11, 16), 'A weekend away with ' + nm + ' brought us closer than ever.', 'good', 6) : out(-6, 'The getaway turned into one long argument.', 'bad', -3);
      case 'abroad': L.fx(S, { stress: -14, smarts: 1 }); return out(U.int(14, 20), nm + ' and I spent a week abroad. We will tell these stories for years.', 'good', 8);
      case 'tattoo': S.look.tattoo = S.look.tattoo || 3; S.flags.inked = 1; S.story.push({ a: S.age, t: 'Got matching tattoos with ' + P.full(p) + '.' }); return out(U.int(10, 15), nm + ' and I got matching tattoos. No going back now.', 'good', 4);
      case 'prank': return U.chance(.5) ? out(4, 'My prank made ' + nm + ' laugh until they cried.', 'good', 3) : out(-9, nm + ' did not find my prank funny at all.', 'bad', -2);
      case 'therapy': L.stat(S, 'stress', -6); return out(p.rel < 60 ? U.int(10, 18) : U.int(3, 6), 'Couples therapy helped ' + nm + ' and me understand each other.', 'good', 2);
      case 'pet': S.pet = { name: U.pick(['Biscuit', 'Mango', 'Luna', 'Pepper', 'Ziggy', 'Waffles', 'Maple', 'Rocket']), kind: 'dog', age: 0 }; return out(U.int(8, 12), nm + ' and I adopted a dog named ' + S.pet.name + '.', 'good', 6);
      case 'movein': p.lives = true; return out(U.int(6, 10), 'I moved in with ' + nm + '.', 'good', 4);
      case 'vows': return out(U.int(12, 18), nm + ' and I renewed our vows in front of everyone we love.', 'good', 7);
    }
  });
  P.THIRD_MIN = 95; P.THIRD_YEARS = 3;
  P.thirdChance = (S, p) => p.rel < P.THIRD_MIN || S.age - p.since < P.THIRD_YEARS ? .02 : U.clamp((p.rel - 93) * .05 + (p.compat - 60) / 300 + (S.st.charm - 50) / 600, .04, .3);
  L.def('love.third', (S, id) => {
    const [p, e] = get(S, id, 'third'); if (e) return e; if (!['partner', 'fiance', 'spouse'].includes(p.role)) return L.no('That is not an option.');
    if (!adultPair(S, p)) return L.no('We both need to be adults.'); if (P.third(S)) return L.no('I already have a third partner.');
    if (p.thirdNo != null && S.age - p.thirdNo < 5) return L.no(p.first + ' does not want to talk about that again yet.');
    L.use(S, 'third' + id); const ready = p.rel >= P.THIRD_MIN && S.age - p.since >= P.THIRD_YEARS;
    if (U.chance(P.thirdChance(S, p))) {
      const t = P.add(S, { role: 'third', age: U.int(Math.max(18, S.age - 6), S.age + 6), rel: U.int(62, 75) }); t.compat = U.int(55, 90);
      P.bump(p, 4); L.stat(S, 'happy', 10); S.flags.throuple = 1; L.mark(S, p.first + ' said yes. We both started seeing ' + P.full(t) + '.', 'good'); return L.note(p.first + ' said yes. Meet ' + t.first + '.', 'good');
    }
    p.thirdNo = S.age; P.bump(p, -(ready ? U.int(8, 14) : U.int(20, 32))); L.fx(S, { happy: -6, stress: 8 });
    if (p.rel < 35 && U.chance(.5)) { if (p.role === 'spouse') P.divorce(S, p, true); else { p.role = 'ex'; L.mark(S, p.first + ' was so hurt by the question that they left me.', 'bad'); } return L.note('That ended us.', 'bad'); }
    return L.ok(S, p.rel >= 60 ? 'I asked ' + p.first + ' about a third partner. They said no, but appreciated the honesty.' : p.first + ' was shocked and hurt that I asked about a third partner.', 'bad');
  });
  L.def('love.endThird', (S, id) => { const [p, e] = get(S, id); if (e) return e; if (p.role !== 'third') return L.no('Not my third partner.'); p.role = 'ex'; L.stat(S, 'happy', -4); return L.ok(S, 'I ended things with ' + p.first + '. It is just the two of us again.', ''); });

  /* ---------- the yearly tick for everyone I know ---------- */
  P.yearly = S => {
    const a = S.age, bgw = (D.backgrounds.find(b => b.id === S.id.bg) || { w: 2 }).w;
    S.people.forEach(p => {
      if (!p.alive) return; p.age++;
      p.hp = U.clamp(p.hp + U.gauss(p.age > 55 ? -1.4 : .2, 2.5));
      if (p.age === 66 && p.job !== 'Retired') { p.job = 'Retired'; p.inc = Math.round(p.inc * .45); }
      if (p.role === 'child' || p.role === 'sibling') { if (p.age === 5) p.job = 'Student'; if (p.age === 22) { p.job = U.pick(D.jobNames); p.inc = U.round(U.gauss(38000, 9000) * L.wage(S), 100); } else if (p.age > 22 && p.inc) p.inc = Math.round(p.inc * 1.02); }
      if (p.role === 'child' && p.age === 18) L.say(S, 'My ' + P.label(p).toLowerCase() + ' ' + p.first + ' turned 18 and moved out.');
      if (U.chance(L.health.deathChance(p.age, p.hp))) {
        p.alive = false; p.died = p.age; const near = ['mother', 'father', 'spouse', 'child', 'sibling', 'fiance', 'partner', 'third'].includes(p.role);
        L.mark(S, L.My(p) + ' died at ' + p.age + '.', 'bad'); L.fx(S, { happy: near ? -14 : p.role === 'enemy' ? 2 : -5, stress: near ? 10 : 2 });
        let inh = 0;
        if (p.role === 'mother' || p.role === 'father') inh = D.parentPay[bgw] * L.wage(S) * U.gauss(1.6, .5) / Math.max(1, P.of(S, ['sibling']).length + 1);
        else if (p.role === 'grandparent') inh = D.parentPay[bgw] * L.wage(S) * Math.max(0, U.gauss(.11, .05)); // most of a grandparent's estate goes to their own kids, not the grandkids
        else if (p.role === 'spouse') inh = (p.inc || 0) * U.gauss(1.5, .4);
        if (inh > 500 && p.rel >= 20) { inh = U.round(inh, 100); L.earn(S, inh, 'Inheritance'); L.mark(S, 'I inherited ' + U.money(inh) + ' from ' + p.first + '.', 'good'); }
        if (p.role === 'spouse') S.flags.widowed = 1;
        return;
      }
      if (['friend', 'ex', 'enemy'].includes(p.role)) P.bump(p, -U.int(1, 5) + (p.compat > 70 ? 1 : 0) + (p.inh ? 2 : 0));
      else if (P.LOVE.includes(p.role)) P.bump(p, (p.compat - 55) / 14 + U.int(-7, 2) - (p.rel > 85 ? 3 : 0) + (S.cash < 0 ? -3 : 0) + (p.lives ? 1 : 0));
      else if (p.role === 'child') P.bump(p, -2 + (p.age < 18 ? 0 : 1));
      else P.bump(p, -U.int(0, 2));
    });
    S.people = S.people.filter(p => !(p.alive && p.role === 'friend' && !p.inh && p.rel < 6));
    /* a new sibling */
    if (a < 10 && U.chance(.07)) { const m = P.of(S, ['mother'])[0], f = P.of(S, ['father'])[0]; if (m && f && m.age < 43) { const sb = P.add(S, { role: 'sibling', age: 0, last: S.id.last, rel: 60, look: L.avatar.child(m.look, f.look) }); L.mark(S, 'My ' + P.label(sb).toLowerCase() + ' ' + sb.first + ' was born.', 'good'); } }
    /* orphaned minors get a guardian */
    if (a < 18 && !P.of(S, ['mother', 'father', 'guardian']).length) { const g = P.of(S, ['grandparent', 'relative'])[0]; if (g) { g.role = 'guardian'; L.mark(S, L.My(g) + ' took me in.', ''); } else { const n = P.add(S, { role: 'guardian', age: U.int(35, 55), rel: 45 }); L.mark(S, 'I was placed with a foster parent, ' + P.full(n) + '.', 'bad'); } }
    /* pregnancy comes to term */
    if (S.flags.preg) { const o = P.find(S, S.flags.preg); S.flags.preg = null; if (U.chance(.96)) P.addChild(S, o, false); else { L.mark(S, 'We lost the pregnancy.', 'bad'); L.stat(S, 'happy', -12); } }
    /* partners leave when things are bad */
    const pt = P.partner(S);
    if (pt && pt.rel < 14 && U.chance(.5)) { if (pt.role === 'spouse') P.divorce(S, pt, true); else { pt.role = 'ex'; L.mark(S, pt.first + ' broke up with me.', 'bad'); L.stat(S, 'happy', -8); } }
    const t = P.third(S);
    if (t) {
      const m = P.partner(S);
      if (!m) { t.role = 'partner'; L.say(S, t.first + ' is now my only partner.'); }
      else { L.stat(S, 'happy', 2); if (m.rel < 55 && U.chance(.35)) { P.bump(m, -6); L.say(S, m.first + ' is getting jealous of ' + t.first + '.', 'bad'); } if ((m.rel < 40 || t.rel < 25) && U.chance(.5)) { t.role = 'ex'; L.mark(S, 'The throuple fell apart. ' + t.first + ' moved on.', 'bad'); L.stat(S, 'happy', -6); } }
    }
    /* company keeps me happy */
    const close = S.people.filter(p => p.alive && p.rel >= 55 && (p.role === 'friend' || P.LOVE.includes(p.role))).length;
    if (a >= 12) L.stat(S, 'happy', close === 0 ? -2.5 : close > 2 ? 2 : .5);
    if (a >= 13 && a < 85 && close === 0 && (S.flags.lonely == null || a - S.flags.lonely >= 4)) { S.flags.lonely = a; L.say(S, 'I have been feeling lonely. I should get out and meet people.', 'bad'); }
    if (S.pet) { const pt = S.pet, life = { dog: 12, cat: 15, rabbit: 9, parrot: 40, lizard: 15, horse: 28 }[pt.kind] || 12; pt.age++; pt.love = U.clamp((pt.love == null ? 60 : pt.love) - 6); pt.hp = U.clamp((pt.hp == null ? 85 : pt.hp) - (pt.age > life * .6 ? 8 : 3)); L.stat(S, 'happy', pt.love >= 50 ? 3 : 1); if (pt.hp < 25 && U.chance(.35)) { L.mark(S, 'My ' + pt.kind + ' ' + pt.name + ' got sick and passed away.', 'bad'); L.stat(S, 'happy', -10); S.pet = null; } else if (S.pet.age > life && U.chance(.3)) { L.mark(S, 'My ' + S.pet.kind + ' ' + S.pet.name + ' died of old age.', 'bad'); L.stat(S, 'happy', -8); S.pet = null; } }
  };
})();

