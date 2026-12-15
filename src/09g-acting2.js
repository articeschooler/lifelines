/* ===== acting, the full Hollywood career: star tiers and quotes, box office, franchises, negotiation,
   awards nights, brand deals, a production company, directing, the Walk of Fame and more set-life events ===== */
(function () {
  const U = L.U, AC = L.actor, lib = L.events.lib, Ev = o => { lib[o.id] = o; }, W = (...o) => o;
  if (!AC) return;
  // far more titles, and never one I have already made
  const T1 = ['Last', 'Silent', 'Broken', 'Golden', 'Midnight', 'Crimson', 'Hidden', 'Lost', 'Burning', 'Northern', 'Wild', 'Distant', 'Velvet', 'Iron', 'Paper', 'Hollow', 'Bright', 'Savage', 'Quiet', 'Electric', 'Final', 'Endless', 'Bitter', 'Sacred', 'Neon', 'Frozen', 'Restless', 'Scarlet', 'Copper', 'Glass'];
  const T2 = ['Harbor', 'Kingdom', 'Signal', 'Summer', 'Horizon', 'Promise', 'Echo', 'River', 'Crown', 'Avenue', 'Season', 'Garden', 'Frontier', 'Letters', 'Hour', 'Empire', 'Witness', 'Highway', 'Orchard', 'Tide', 'Ritual', 'Station', 'Masquerade', 'Inheritance', 'Coast', 'Dynasty', 'Covenant', 'Getaway', 'Reckoning', 'Lullaby'];
  AC.title = S => { const used = new Set(((S && S.actor && S.actor.credits) || []).map(c => c.t)); for (let i = 0; i < 40; i++) { const t = (U.chance(.15) ? U.pick(T1) + ' ' + U.pick(T2) : 'The ' + U.pick(T1) + ' ' + U.pick(T2)); if (!used.has(t)) return t; } return 'The ' + U.pick(T1) + ' ' + U.pick(T2) + ' ' + U.int(2, 9); };
  const fame = S => (S.fame && S.fame.followers) || 0;
  const A = S => { const a = AC.get(S); a.quote = a.quote || 1; a.hits = a.hits || 0; a.tvWins = a.tvWins || 0; a.tvNoms = a.tvNoms || 0; a.prods = a.prods || []; a.dir = a.dir || 0; a.dirCredits = a.dirCredits || 0; a.brands = a.brands || 0; a.bp = a.bp || 0; return a; };

  /* ---------- star power and tiers ---------- */
  AC.TIERS = [['Unknown', 0], ['Working actor', 14], ['Rising star', 30], ['Leading actor', 48], ['Movie star', 62], ['A-lister', 74], ['Hollywood legend', 86]];
  AC.QUOTE = [1, 1, 1.15, 1.45, 2, 2.8, 3.6];
  AC.power = S => { const a = A(S), fs = U.clamp((Math.log10(fame(S) + 1) - 3) * 15, 0, 100); return Math.round(U.clamp(a.rep * .4 + fs * .25 + Math.min(8, a.credits.length * .25) + Math.min(15, (a.wins + a.tvWins) * 3) + Math.min(12, a.hits * 1.5) + (a.walk ? 3 : 0), 0, 100)); };
  AC.tier = S => { const p = AC.power(S); let i = 0; AC.TIERS.forEach((t, k) => { if (p >= t[1]) i = k; }); return i; };
  AC.tierName = S => AC.TIERS[AC.tier(S)][0];
  const baseGet = AC.get;
  AC.payFor = (S, r) => { const a = A(S); return Math.round(Math.min(80000000, r.pay * AC.fameMult(S) * (1 + Math.max(0, a.rep - 50) / 200) * AC.QUOTE[AC.tier(S)] * Math.min(2.2, a.quote) * (a._m || 1)) / 100) * 100; };
  AC.offerPay = (S, o) => { const a = A(S); a._m = (o.mult || 1) * (o.fran ? 1 + .35 * (o.fran - 1) : 1); const p = AC.payFor(S, AC.role(o.id)); a._m = 1; return p; };
  // bookings honour a negotiated or franchise multiplier
  const baseBook = AC.book;
  AC.book = (S, au, r) => { const a = A(S); a._m = (au.mult || 1) * (au.fran ? 1 + .35 * (au.fran - 1) : 1); try { const res = baseBook(S, au, r); const pj = a.proj[a.proj.length - 1]; if (pj) { pj.fran = au.fran || 0; pj.base = au.base || null; } return res; } finally { a._m = 1; } };

  /* ---------- negotiation on direct offers ---------- */
  L.def('actor.haggle', (S, i) => {
    const a = A(S), o = a.offers[i]; if (!o) return L.no('That offer is gone.'); if (o.haggled) return L.no('They already gave me their final number.');
    o.haggled = true; const t = AC.tier(S), ch = U.clamp(.32 + t * .08 + (a.rep - 50) / 220 + (S.st.charm - 50) / 300, .12, .88);
    if (U.chance(ch)) { const up = U.int(20, 45) / 100; o.mult = (o.mult || 1) * (1 + up); return L.ok(S, 'My agent pushed and the studio came up ' + Math.round(up * 100) + '% on ' + o.t + '.', 'good'); }
    if (U.chance(.45)) { a.offers.splice(i, 1); return L.ok(S, 'The studio said take it or leave it, then went with someone else for ' + o.t + '.', 'bad'); }
    return L.ok(S, 'The studio would not budge on ' + o.t + '. The offer still stands.', '');
  });
  // offers carry their own multiplier into the booking
  const baseOffer = L.A['actor.offer'];
  L.def('actor.offer', (S, i, yes) => baseOffer(S, i, yes));

  /* ---------- brand deals ---------- */
  AC.brandPay = S => Math.round(40000 * Math.pow(AC.QUOTE[AC.tier(S)], 2.2) * AC.fameMult(S) / 1000) * 1000;
  AC.BRANDS = ['a luxury watchmaker', 'a sports car company', 'a fragrance house', 'a fashion label', 'a phone maker', 'a whiskey brand', 'a sportswear giant', 'a cosmetics line'];
  L.def('actor.endorse', S => {
    const a = A(S); if (!a.on) return L.no('I am not acting.'); if (AC.tier(S) < 2) return L.no('Brands only want rising stars and up.'); if (L.used(S, 'aendorse')) return L.no('One big campaign a year keeps me valuable.');
    L.use(S, 'aendorse'); const pay = AC.brandPay(S), b = U.pick(AC.BRANDS); L.earn(S, pay, 'Endorsements', true); a.earned += pay; a.brands++; S.fame.followers += Math.round(fame(S) * .02 + 5000);
    if (U.chance(.06)) { S.fame.image = U.clamp((S.fame.image || 50) - 10); return L.ok(S, 'I signed a ' + U.short(pay) + ' campaign with ' + b + '. Then the brand got caught in a scandal and dragged me in.', 'bad'); }
    return L.ok(S, 'I became the face of ' + b + ' for ' + U.short(pay) + '.', 'good');
  });

  /* ---------- production company ---------- */
  AC.PROD = [['Indie film', 4000000, 'A small, personal film. Cheap, and critics love these.'], ['Studio film', 35000000, 'A mid-budget movie with real marketing.'], ['Tentpole blockbuster', 160000000, 'Huge budget, huge risk, huge upside.']];
  AC.prodName = S => (S.id.last || 'Star') + ' ' + U.pick(['Pictures', 'Films', 'Entertainment', 'Studios', 'Productions']);
  L.def('actor.prodco', S => {
    const a = A(S); if (!a.on) return L.no('I am not acting.'); if (a.co) return L.no('I already run ' + a.co + '.'); if (AC.tier(S) < 3) return L.no('Studios only bankroll leading actors and up.');
    const c = Math.round(1000000 * L.col(S)); if (!L.pay(S, c, 'Acting')) return L.no('Setting up a production company costs ' + U.money(c) + '.');
    a.co = AC.prodName(S); L.mark(S, 'I founded my own production company, ' + a.co + '.', 'good'); return L.note('Now I can make my own movies.', 'good');
  });
  L.def('actor.produce', (S, size, star) => {
    const a = A(S); size = +size; const P = AC.PROD[size]; if (!a.co) return L.no('I need a production company first.'); if (!P) return L.no('Pick a film size.');
    if (L.used(S, 'aprod')) return L.no(a.co + ' can only greenlight one film a year.'); if (star && AC.full(S)) return L.no('My schedule is full. I can produce without starring in it.');
    const budget = Math.round(P[1] * L.col(S)); if (!L.pay(S, budget, 'Acting')) return L.no('Financing ' + P[0].toLowerCase() + ' takes ' + U.money(budget) + '.');
    L.use(S, 'aprod'); const t = AC.title(S); a.prods.push({ t, size, budget, star: !!star });
    if (star) a.proj.push({ id: size === 2 ? 'block' : size === 1 ? 'studio' : 'drama', t, pay: 0, own: 1 });
    L.mark(S, a.co + ' greenlit ' + t + ' (' + P[0].toLowerCase() + ', ' + U.short(budget) + ')' + (star ? ', with me starring.' : '.'), 'good'); return L.note('It comes out next year.', 'good');
  });

  /* ---------- directing ---------- */
  // a first-time director gets paid like one; the fee only climbs with more films and a reputation for good ones
  // fame helps too: a famous name behind the camera sells tickets, up to 2.5x the pay
  AC.dirFame = S => 1 + Math.min(1.5, Math.max(0, Math.log10(fame(S) + 1) - 4) * .4);
  AC.dirFee = S => { const a = A(S); if (a.dirRep == null) a.dirRep = 10; return Math.round(60000 * Math.pow(1.35, Math.min(a.dirCredits, 15)) * (.6 + a.dirRep / 60) * AC.dirFame(S) * L.col(S) / 1000) * 1000; };
  L.def('actor.direct', S => {
    const a = A(S); if (!a.on) return L.no('I am not acting.'); if (a.credits.length < 8 || a.skill < 60) return L.no('Studios want 8 credits and 60 skill before they hand me the director\'s chair.');
    if (L.used(S, 'adirect')) return L.no('Directing one film a year is plenty.'); if (AC.full(S)) return L.no('My schedule is full this year.');
    L.use(S, 'adirect'); if (!a.dir) a.dir = Math.round(20 + a.skill / 3 + (S.st.smarts - 50) / 5 + (S.st.art - 50) / 5);
    const fee = AC.dirFee(S), t = AC.title(S); L.earn(S, fee, 'Acting', true); a.earned += fee; a.proj.push({ id: 'drama', t, pay: fee, dir: 1 });
    L.mark(S, 'I signed on to direct ' + t + ' for ' + U.short(fee) + '.', 'good'); return L.note('Behind the camera for once.', 'good');
  });

  /* ---------- releases: box office, viewers, franchises, awards nights ---------- */
  const baseYearly = AC.yearly;
  AC.yearly = S => {
    const a = S.actor; if (!a || !a.on || S.prison) return baseYearly(S);
    A(S); const projs = a.proj.slice(), before = a.credits.length, noms = a.noms, wins = a.wins, tierBefore = AC.tier(S);
    baseYearly(S);
    const fresh = a.credits.slice(before), sp = AC.power(S); let night = null;
    fresh.forEach((c, k) => {
      const pj = projs[k] || {}, r = AC.role(pj.id) || {};
      if (pj.dir) { a.dirCredits++; c.role = 'Director'; a.dir = Math.min(100, a.dir + U.int(2, 5)); c.q = Math.round(U.clamp(a.dir * .7 + U.gauss(25, 14), 5, 100)); if (c.bo == null) c.famous = AC.dirFame(S); a.dirRep = U.clamp((a.dirRep == null ? 10 : a.dirRep) + (c.q - 55) / 6 + 2); L.say(S, 'As a director, ' + c.t + ' earned ' + c.q + '% from critics. ' + (c.q >= 70 ? 'Studios are taking me more seriously behind the camera.' : c.q < 40 ? 'Studios are not rushing to hire me again.' : 'A solid outing.'), c.q >= 70 ? 'good' : c.q < 40 ? 'bad' : ''); if (c.q >= 88 && U.chance(.2)) { a.noms++; if (U.chance(.35)) { a.wins++; c.award = 'Best Director'; L.mark(S, 'I won the Golden Reel for Best Director for ' + c.t + '!', 'gold'); night = { t: c.t, won: 1, cat: 'Best Director' }; } else night = night || { t: c.t, won: 0, cat: 'Best Director' }; } }
      if (c.kind === 'film' || pj.own || pj.dir) {
        const budget = pj.own ? (a.prods.find(p => p.t === c.t) || {}).budget || 0 : Math.max(2e6, (pj.pay || r.pay || 1e5) * U.int(8, 18));
        const gross = Math.round(budget * Math.max(.05, (.15 + c.q / 55) * (.6 + sp / 160) * Math.exp(U.gauss(0, .5))));
        c.bo = gross; c.budget = budget; if (gross > budget * 3 && c.lead) { a.hits++; a.quote = Math.min(2.2, a.quote * 1.1); c.hit = 1; L.say(S, c.t + ' grossed ' + U.short(gross) + ' worldwide. My quote just went up.', 'good'); }
        else if (c.lead) L.say(S, c.t + ' made ' + U.short(gross) + ' at the box office' + (gross < budget ? ', less than it cost.' : '.'), gross < budget ? 'bad' : '');
        if ((pj.id === 'block' || pj.id === 'sequel') && c.hit) { a.fran = { t: (pj.base || c.t).replace(/ \d+$/, ''), n: (pj.fran || 1), last: S.year }; a.hit = true; }
      } else if (c.kind === 'tv') { c.views = Math.round((c.q / 10) * (1 + sp / 40) * U.gauss(1, .3) * 10) / 10; if (c.lead && c.q >= 82 && U.chance(.25)) { a.tvNoms++; if (U.chance(.3)) { a.tvWins++; c.award = 'Golden Screen'; L.mark(S, 'I won a Golden Screen award for ' + c.t + '!', 'gold'); S.fame.followers += 300000; } else L.mark(S, 'I was nominated for a Golden Screen award for ' + c.t + '.', 'good'); } }
    });
    // my own productions settle: theaters keep half of the gross
    a.prods = a.prods.filter(p => { const c = fresh.find(x => x.t === p.t && Number.isFinite(x.bo)); let q, gross;
      if (c) { q = c.q; gross = c.bo; } else { q = Math.round(U.clamp(U.gauss(55, 18) + sp / 10, 5, 100)); gross = Math.round(p.budget * Math.max(.05, (.15 + q / 55) * (.6 + sp / 160) * Math.exp(U.gauss(0, .5)))); a.credits.push({ y: S.year, t: p.t, role: 'Producer', kind: 'film', q, lead: false, bo: gross, budget: p.budget }); }
      const back = Math.round(gross * .5), net = back - p.budget; if (back > 0) L.earn(S, back, 'Film profits', true); a.earned += Math.max(0, net);
      L.say(S, a.co + '\'s ' + p.t + ' grossed ' + U.short(gross) + '. After the theaters\' cut, the film ' + (net >= 0 ? 'made me ' + U.short(net) + ' profit.' : 'lost ' + U.short(-net) + '.'), net >= 0 ? 'good' : 'bad');
      if (q >= 86 && p.size < 2 && U.chance(.08)) { a.bp++; L.mark(S, p.t + ' won the Golden Reel for Best Picture. I produced it.', 'gold'); night = night || { t: p.t, won: 1, cat: 'Best Picture' }; }
      return false; });
    // franchise sequels come calling
    if (a.fran && S.year - a.fran.last >= 1 && a.fran.n < 6 && U.chance(.55)) { const n = a.fran.n + 1; a.offers.push({ id: 'sequel', t: a.fran.t + ' ' + n, fran: n, base: a.fran.t }); L.say(S, 'The studio wants me back for ' + a.fran.t + ' ' + n + '.', 'good'); }
    // awards night when I was nominated this year
    if (a.noms > noms && !night) night = { t: (fresh.find(c => c.q >= 84) || fresh[0] || { t: 'my film' }).t, won: a.wins > wins ? 1 : 0, cat: 'Best Performance' };
    if (night) S.pending.push({ id: 'actAwards', ctx: night });
    // milestones
    const tier = AC.tier(S); if (tier > tierBefore) L.mark(S, 'Hollywood sees me as a ' + AC.TIERS[tier][0].toLowerCase() + ' now.', 'good');
    if (!a.walk && tier >= 4 && a.credits.length >= 12) { a.walk = S.year; S.pending.push({ id: 'actWalk', ctx: {} }); }
    AC.upgrade(S);
  };
  // nobody sends a movie star a local commercial: scripts match my level
  AC.FLOOR = [0, 0, 8000, 40000, 150000, 400000, 1000000];
  AC.upgrade = S => { const a = A(S), fl = AC.FLOOR[AC.tier(S)]; if (!fl) return; const better = AC.ROLES.filter(r => r.pay >= fl && !(r.needHit && !a.hit) && !(r.kidOnly && S.age >= 16) && !(!r.kid && S.age < 16));
    a.auds.forEach(x => { if (!x.done && AC.role(x.id).pay < fl && better.length) x.id = U.pick(better).id; }); a.offers = a.offers.filter(o => o.fran || AC.role(o.id).pay >= fl); };
  const baseJoin = L.A['actor.join']; L.def('actor.join', S => { const r = baseJoin(S); if (S.actor && S.actor.on) AC.upgrade(S); return r; });

  /* ---------- events ---------- */
  Ev({ id: 'actAwards', cat: 'Fame', title: 'Awards night', dyn: true,
    text: (S, c) => 'The Golden Reel ceremony. You are nominated for ' + c.cat + ' for ' + c.t + '. The presenter opens the envelope...' + (c.won ? ' and reads your name!' : ' and reads someone else\'s name.'),
    choices: [
      { label: (S, c) => c.won ? 'Give a heartfelt speech' : 'Clap and smile for the cameras', fx: { run: (S, c) => { if (c.won) { S.fame.followers += 400000; S.fame.image = U.clamp((S.fame.image || 50) + 6); return 'My speech made the whole room cry. It went everywhere.'; } S.fame.image = U.clamp((S.fame.image || 50) + 3); return 'I lost gracefully. People noticed.'; } } },
      { label: (S, c) => c.won ? 'Make a political statement' : 'Head straight to the after-party', fx: { run: (S, c) => { if (c.won) { S.fame.followers += 250000; S.fame.image = U.clamp((S.fame.image || 50) + U.pick([-10, 8])); return 'Half the internet loved my speech. The other half did not.'; } L.fx(S, { happy: 6, health: -2 }); return 'The after-party was legendary. I barely remember it.'; } } },
      { label: (S, c) => c.won ? 'Thank my agent and walk off' : 'Make a scene', fx: { run: (S, c) => { if (c.won) return 'Short and sweet. The trophy is on my shelf.'; S.fame.followers += 150000; S.fame.image = U.clamp((S.fame.image || 50) - 12); A(S).rep = Math.max(0, A(S).rep - 6); return 'My reaction became a meme. Not a flattering one.'; } } }] });
  Ev({ id: 'actWalk', cat: 'Fame', title: 'A star on the Walk of Fame', dyn: true, text: 'Hollywood is giving you a star on the Walk of Fame. Fans are lining the street.',
    choices: [{ label: 'Thank the fans', t: 'I knelt by my star while the crowd cheered. I will never forget it.', fx: { st: { happy: 15 }, fans: .05 } }, { label: 'Bring my family up on stage', t: 'My family stood beside me as they unveiled my star.', fx: { st: { happy: 18 }, fans: .03 } }] });
  const acting = S => S.actor && S.actor.on && !S.prison;
  Ev({ id: 'actCostar', cat: 'Love', ages: [18, 70], cool: 6, when: S => acting(S) && S.actor.credits.length >= 2, text: 'You have real chemistry with your co-star, on camera and off.',
    choices: [
      { label: 'Start dating them', if: S => !L.people.partner(S), fx: { run: S => { const P = L.people, p = P.add(S, { age: U.int(Math.max(18, S.age - 6), S.age + 6), rel: 68, role: 'partner', job: 'Actor', inc: Math.round(800000 * L.wage(S)) }); p.since = S.age; S.fame.followers += 200000; return 'I started dating my co-star, ' + P.full(p) + '. The tabloids went wild.'; } } },
      { label: 'Keep it secret', if: S => !!L.people.partner(S), fx: { run: S => { const P = L.people, p = P.add(S, { age: U.int(Math.max(18, S.age - 6), S.age + 6), rel: 60, job: 'Actor', inc: Math.round(800000 * L.wage(S)) }); const r = L.run(S, 'rel.secret', [p.id]); return r.ok === false ? 'We kept it professional. Barely.' : 'I started secretly seeing my co-star, ' + P.full(p) + '.'; } } },
      { label: 'Keep it professional', t: 'I kept it professional. The chemistry stayed on screen, where it sold tickets.', fx: { run: S => { A(S).rep = Math.min(100, A(S).rep + 2); } } }] });
  Ev({ id: 'actStunt', cat: 'Fame', ages: [16, 70], cool: 5, when: S => acting(S) && S.actor.credits.some(c => c.kind === 'film'), text: 'The stunt coordinator asks if you want to do your own car-flip stunt.',
    choices: [{ label: 'Do it myself', o: W([.7, 'I nailed the stunt. The clip went viral.', { fans: .08, run: S => { A(S).rep = Math.min(100, A(S).rep + 3); } }], [.3, 'The stunt went wrong and I ended up in the hospital.', { st: { health: -20 }, cond: 'injury', tone: 'bad' }]) }, { label: 'Let the stunt double do it', t: 'My stunt double made me look like a hero.', fx: {} }] });
  Ev({ id: 'actTalk', cat: 'Fame', ages: [16, 90], cool: 4, when: S => acting(S) && fame(S) > 300000, text: 'A late-night talk show wants you on to promote your new project.',
    choices: [{ label: 'Tell a wild story', o: W([.6, 'My story killed. The clip got millions of views.', { fans: .1, tone: 'good' }], [.4, 'The story fell flat and the host had to rescue me.', { image: -3 }]) }, { label: 'Play a game with the host', t: 'The game segment was a hit.', fx: { fans: .05 } }, { label: 'Stick to the talking points', t: 'Professional and forgettable.', fx: { fans: .01 } }] });
  Ev({ id: 'actLeak', cat: 'Fame', ages: [16, 90], cool: 8, when: S => acting(S) && !!S.actor.fran, text: 'The script for your next franchise movie leaked online. The studio suspects someone close to you.',
    choices: [{ label: 'Help find the leaker', o: W([.6, 'We found the leak. It was an intern. The studio thanked me.', { run: S => { A(S).rep = Math.min(100, A(S).rep + 3); } }], [.4, 'The search went nowhere and the studio is still suspicious.', { run: S => { A(S).rep = Math.max(0, A(S).rep - 4); } }]) }, { label: 'Joke about it online', t: 'Fans loved my joke. The studio did not.', fx: { fans: .04, run: S => { A(S).rep = Math.max(0, A(S).rep - 3); } } }] });
  Ev({ id: 'actFan', cat: 'Fame', ages: [12, 90], cool: 5, when: S => acting(S) && fame(S) > 1000000, text: 'A crowd of fans recognizes you at the airport and swarms you.',
    choices: [{ label: 'Sign autographs for everyone', t: 'I missed my flight, but made a few hundred people very happy.', fx: { image: 4, fans: .02 } }, { label: 'Put on sunglasses and keep walking', t: 'Somebody filmed me walking past them. People were not happy.', fx: { image: -4 } }] });

  /* ---------- legend hooks ---------- */
  const LG = L.legend; if (LG) {
    LG.RIBBONS.splice(LG.RIBBONS.length - 1, 0, { id: 'walk', name: 'Walk of Fame', desc: 'Got a star on the Walk of Fame.', test: S => !!(S.actor && S.actor.walk) }, { id: 'mogul', name: 'Movie Mogul', desc: 'Produced a Best Picture winner.', test: S => !!(S.actor && S.actor.bp) });
    LG.GOALS.push({ id: 'alist', text: 'Become an A-list movie star', test: S => !!(S.actor && S.actor.on && AC.tier(S) >= 5), w: S => .7 });
  }
})();
