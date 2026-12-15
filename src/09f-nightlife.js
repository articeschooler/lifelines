/* ===== nightlife: the bar, and secretly seeing more than one person at a time ===== */
(function () {
  const U = L.U, P = L.people, lib = L.events.lib, Ev = o => { lib[o.id] = o; }, W = (...o) => o;
  /* ---------- secret partners ---------- */
  const baseLabel = P.label;
  P.label = p => p.role === 'side' ? (p.g === 'f' ? 'Secret girlfriend' : p.g === 'm' ? 'Secret boyfriend' : 'Secret partner') : baseLabel(p);
  if (!P.LOVE.includes('side')) P.LOVE.push('side');
  P.sides = S => S.people.filter(p => p.alive && p.role === 'side');
  P.lovers = S => S.people.filter(p => p.alive && ['partner', 'fiance', 'spouse', 'third', 'side'].includes(p.role));
  const dump = (S, p, msg) => { if (!p || !p.alive) return; if (p.role === 'spouse') P.divorce(S, p, true); else { p.role = 'ex'; if (msg) L.mark(S, msg, 'bad'); } };
  L.def('rel.secret', (S, id) => {
    const p = P.find(S, id); if (!p || !p.alive) return L.no('Not found.'); const main = P.partner(S);
    if (!main) return L.no('I am single. I can just ask them out.'); if (S.age < 18 || p.age < 18) return L.no('We both need to be adults.');
    if (!['friend', 'ex'].includes(p.role)) return L.no('That is not an option.'); if (L.used(S, 'out' + id)) return L.no('I already made a move this year.');
    if (P.sides(S).length >= 8) return L.no('I cannot keep track of any more of them.');
    if (L.used(S, 'secretnew')) return L.no('Starting one secret relationship a year is already pushing my luck.');
    L.use(S, 'out' + id);
    const ch = U.clamp(.26 + (p.rel - 40) / 120 + (S.st.looks - 50) / 260 + (S.st.charm - 50) / 260 + (S.fame && S.fame.followers > 1e5 ? .1 : 0), .04, .85);
    if (!U.chance(ch)) {
      P.bump(p, -8);
      if (U.chance(.25)) { P.bump(main, -20); return L.ok(S, p.first + ' turned me down and told ' + main.first + ' I made a pass at them.', 'bad'); }
      return L.ok(S, p.first + ' turned me down. They know I am seeing someone.', 'bad');
    }
    L.use(S, 'secretnew'); p.role = 'side'; p.since = S.age; P.bump(p, 10); S.karma -= 6; L.fx(S, { happy: 5, stress: 5 }); S.flags.cheated = 1;
    L.mark(S, 'I started secretly seeing ' + P.full(p) + ' behind ' + main.first + '\'s back.', ''); return L.note('It is a secret. For now.', '');
  });
  L.def('rel.endSide', (S, id) => { const p = P.find(S, id); if (!p || p.role !== 'side') return L.no('Not my secret partner.'); p.role = 'ex'; P.bump(p, -20); if (U.chance(.15) && P.partner(S)) { P.bump(P.partner(S), -25); return L.ok(S, 'I ended things with ' + p.first + '. They did not take it well and told ' + P.partner(S).first + ' everything.', 'bad'); } return L.ok(S, 'I quietly ended things with ' + p.first + '.', ''); });
  L.def('rel.official', (S, id) => {
    const p = P.find(S, id); if (!p || p.role !== 'side') return L.no('Not my secret partner.'); const main = P.partner(S);
    if (main) dump(S, main, 'I left ' + main.first + ' for ' + p.first + '.');
    p.role = 'partner'; p.since = S.age; P.bump(p, 15); L.fx(S, { happy: 4, stress: 6 }); return L.ok(S, p.first + ' and I are official now.', '');
  });
  // every year the lies get harder to keep straight
  const baseYear = P.yearly;
  P.yearly = S => {
    baseYear(S); if (!S.alive) return; const sides = P.sides(S); if (!sides.length) return;
    sides.forEach(p => P.bump(p, U.int(-6, 2)));
    const main = P.partner(S);
    if (!main) { const top = sides.slice().sort((a, b) => b.rel - a.rel)[0]; top.role = 'partner'; top.since = S.age; L.say(S, top.first + ' is my official partner now. No more sneaking around.'); return; }
    const n = sides.length, risk = U.clamp(.06 + .09 * n + .025 * n * n - (S.st.charm - 50) / 400 - (S.st.smarts - 50) / 500, .03, .75);
    if (U.chance(risk)) S.pending.push({ id: 'busted', ctx: { side: U.pick(sides).id, all: n >= 2 && U.chance(.75) } });
    else { const needy = sides.find(p => p.rel >= 60 && S.age - p.since >= 2 && U.chance(.2)); if (needy) S.pending.push({ id: 'sideUltimatum', ctx: { side: needy.id } }); }
  };
  const SP = (S, c) => P.find(S, c.side) || { first: 'someone', role: 'ex' }, MN = S => P.partner(S) || { first: 'your partner' };
  Ev({ id: 'busted', cat: 'Love', title: 'Busted', dyn: true,
    text: (S, c) => MN(S).first + ' found the messages between you and ' + SP(S, c).first + '.' + (c.all ? ' Worse, your secret partners found out about each other.' : '') + ' Everyone is waiting to hear what you have to say.',
    choices: [
      { label: S => 'Beg ' + MN(S).first + ' for forgiveness', fx: { run: (S, c) => { const m = P.partner(S), sd = SP(S, c); if (c.all) P.sides(S).forEach(p => { if (U.chance(.85)) dump(S, p); }); else dump(S, sd); S.flags.busted = (S.flags.busted || 0) + 1; if (!m) return 'It was too late for apologies.'; P.bump(m, -38); if (m.rel < 28) { dump(S, m, m.first + ' found out I was cheating and left me.'); return m.first + ' did not forgive me. It is over.'; } return m.first + ' is devastated, but gave me one more chance.'; } } },
      { label: 'Deny everything', fx: { run: (S, c) => { const m = P.partner(S), sd = SP(S, c); if (c.all) P.sides(S).forEach(p => { if (U.chance(.6)) dump(S, p); }); if (m && U.chance(U.clamp(.3 + (S.st.charm - 50) / 120, .08, .6))) { P.bump(m, -10); P.bump(sd, -15); return 'Somehow ' + m.first + ' believed me. ' + sd.first + ' did not appreciate being called a liar.'; } if (sd.role === 'side') dump(S, sd); if (m) dump(S, m, m.first + ' caught me lying about cheating and left.'); S.flags.busted = (S.flags.busted || 0) + 1; return 'The lie fell apart. I lost both of them.'; } } },
      { label: (S, c) => 'Leave ' + MN(S).first + ' for ' + SP(S, c).first, if: (S, c) => SP(S, c).role === 'side', fx: { run: (S, c) => { const m = P.partner(S), sd = SP(S, c); if (m) dump(S, m, 'I left ' + m.first + ' for ' + sd.first + ' after the affair came out.'); if (c.all) P.sides(S).forEach(p => { if (p !== sd && U.chance(.8)) dump(S, p); }); sd.role = 'partner'; sd.since = S.age; P.bump(sd, 8); return 'I chose ' + sd.first + '. ' + (m ? m.first + ' is gone.' : ''); } } }
    ] });
  Ev({ id: 'sideUltimatum', cat: 'Love', title: 'An ultimatum', dyn: true,
    text: (S, c) => SP(S, c).first + ' is tired of being a secret. "Leave ' + MN(S).first + ', or I am done."',
    choices: [
      { label: (S, c) => 'Leave ' + MN(S).first + ' for ' + SP(S, c).first, fx: { run: (S, c) => { const r = L.run(S, 'rel.official', [c.side]); return r.msg; } } },
      { label: 'End it with them', fx: { run: (S, c) => { const r = L.run(S, 'rel.endSide', [c.side]); return r.msg; } } },
      { label: 'Keep stringing them along', o: W([.6, 'I made promises I do not plan to keep. They are waiting, for now.', { run: (S, c) => P.bump(SP(S, c), -10) }], [.4, '', { tone: 'bad', run: (S, c) => { const sd = SP(S, c), m = P.partner(S); if (m) { P.bump(m, -40); if (m.rel < 28) dump(S, m, sd.first + ' told ' + m.first + ' about us, and ' + m.first + ' left me.'); } dump(S, sd); return sd.first + ' got tired of waiting and told ' + (m ? m.first : 'everyone') + ' everything.'; } }]) }
    ] });

  /* ---------- the bar ---------- */
  L.bar = {};
  L.bar.age = S => S.id && S.id.country === 'United States' ? 21 : 18;
  const atBar = (S, key, f) => { if (S.age < L.bar.age(S)) return L.no('I am not old enough to get in.'); if (S.prison) return L.no('Not from prison.'); if (L.used(S, key)) return L.no('Once a year is plenty.'); L.use(S, key); return f(); };
  L.def('bar.drink', S => atBar(S, 'bardrink', () => {
    L.pay(S, L.price(S, 45), 'Going out'); L.fx(S, { happy: 4, stress: -6 }); L.stat(S, 'health', -1); S.addict = (S.addict || 0) + .4;
    if (U.chance(.08) && lib.barFight) { S.pending.push({ id: 'barFight', ctx: {} }); return L.ok(S, 'I had a few drinks at the bar. Then someone spilled theirs on me.', ''); }
    return L.ok(S, U.pick(['I had a few drinks at the bar and forgot about my week.', 'I closed out the bar with a group of strangers who felt like old friends.', 'The bartender knows my order now.']), '');
  }));
  L.def('bar.flirt', S => atBar(S, 'barflirt', () => {
    const ch = U.clamp(.35 + (S.st.looks - 50) / 160 + (S.st.charm - 50) / 160, .08, .9);
    if (!U.chance(ch)) { L.fx(S, { happy: -2 }); return L.ok(S, U.pick(['I tried my best line at the bar. It did not land.', 'I bought someone a drink. They took it back to their friends.']), 'bad'); }
    const a = S.age, p = P.add(S, { age: U.int(Math.max(L.bar.age(S), a - 8), a + 8), rel: U.int(48, 66) }); p.met = S.age; p.barMet = 1;
    return L.ok(S, 'I hit it off with ' + P.full(p) + ' at the bar. We swapped numbers.' + (P.partner(S) ? ' I did not mention ' + P.partner(S).first + '.' : ''), 'good');
  }));
  L.def('bar.round', S => atBar(S, 'barround', () => {
    const c = L.price(S, S.cash > 5e5 ? 2500 : 350); if (!L.pay(S, c, 'Going out')) return L.no('A round for the house costs ' + U.money(c) + '.');
    L.fx(S, { happy: 6 }); const n = U.int(1, 2); for (let i = 0; i < n; i++) P.meet(S, 'social', true);
    if (S.fame) S.fame.followers = Math.round((S.fame.followers || 0) * 1.01 + 20);
    return L.ok(S, 'I bought a round for the whole bar. The place erupted, and I left with ' + U.plural(n, 'new friend') + '.', 'good');
  }));
  L.def('bar.pool', (S, bet) => atBar(S, 'barpool', () => {
    bet = Math.round(+bet || L.price(S, 100)); if (!L.pay(S, bet, 'Going out')) { S.used.barpool = 0; return L.no('I do not have ' + U.money(bet) + ' to put on the table.'); }
    const win = U.chance(U.clamp(.45 + (S.st.smarts - 50) / 300 + (S.st.luck - 50) / 400, .2, .7));
    if (win) { S.cash += bet * 2; L.stat(S, 'happy', 3); return L.ok(S, 'I ran the table and won ' + U.money(bet) + ' at pool.', 'good'); }
    return L.ok(S, 'I scratched on the eight ball and lost ' + U.money(bet) + '.', 'bad');
  }));
  L.def('bar.karaoke', S => atBar(S, 'barkaraoke', () => {
    const good = U.chance(U.clamp(.3 + (S.st.art || 50) / 200 + (S.st.charm - 50) / 300, .1, .85)); L.fx(S, { happy: good ? 6 : 2, stress: -3 });
    if (good && U.chance(.15) && S.fame) { S.fame.followers = Math.round((S.fame.followers || 0) + U.int(200, 5000)); return L.ok(S, 'My karaoke performance went viral. Strangers were filming it.', 'good'); }
    return L.ok(S, good ? 'I crushed karaoke night. The whole bar sang along.' : 'I sang karaoke badly and loudly. Nobody will forget it.', '');
  }));

  /* ---------- life goal: be a player ---------- */
  const LG = L.legend; if (LG) {
    const n5 = S => P.lovers(S).length >= 5;
    LG.GOALS.push({ id: 'player', text: 'Be a player with 5 girlfriends at once', test: n5, w: S => S.id && S.id.gender === 'm' ? .9 : 0 },
      { id: 'playerf', text: 'Be a player with 5 boyfriends at once', test: n5, w: S => S.id && S.id.gender === 'f' ? .9 : 0 },
      { id: 'playernb', text: 'Be a player with 5 partners at once', test: n5, w: S => S.id && S.id.gender !== 'm' && S.id.gender !== 'f' ? .9 : 0 });
    LG.RIBBONS.splice(LG.RIBBONS.length - 1, 0, { id: 'player', name: 'The Player', desc: 'Juggled five partners at once.', test: S => S.flags && S.flags.maxLovers >= 5 });
    const baseCheck = LG.checkGoals; LG.checkGoals = S => { S.flags = S.flags || {}; S.flags.maxLovers = Math.max(S.flags.maxLovers || 0, P.lovers(S).length); return baseCheck(S); };
  }
})();
/* ===== the Hothead trait: police have a harder time pinning drug and mob work on them ===== */
(function () {
  const U = L.U, K = L.crime;
  K.tough = S => !!(S.traits && S.traits.includes('hothead'));
  // nobody talks: they see 40% less of the heat the operation creates, and raids key off that lower heat
  const shield = name => { const obj = name === 'deal' ? L.deal : L.mob; if (!obj || !obj.yearly) return; const base = obj.yearly; obj.yearly = S => { if (!K.tough(S)) return base(S); const real = S.crime.heat; S.crime.heat = real * .6; base(S); const added = S.crime.heat - real * .6; S.crime.heat = Math.max(0, real + added * .6); }; };
  shield('deal'); shield('mob');
  // and when the heat does come, they are harder to arrest for it
  const baseYear = K.yearly;
  K.yearly = S => { if (!K.tough(S) || !['dealing', 'racket'].includes(S.crime.last) || S.prison || S.wanted) return baseYear(S); const h = S.crime.heat, courts = S.pending.filter(x => x.id === 'court').length; S.crime.heat = h * .55; baseYear(S); if (S.pending.filter(x => x.id === 'court').length === courts) S.crime.heat = Math.max(0, h * .6 - .2); };
  const T = L.legend && L.legend.TRAITS.hothead; if (T) T.desc = 'Tough and fearless. Crime skill pays off 50% more, and police struggle to pin drug or mob work on them. Trouble still finds them.';
})();
