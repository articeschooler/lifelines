/* ===== screens for the acting and military careers ===== */
(function () {
  const U = L.U, UI = L.ui, h = UI.h, M = U.money, SH = U.short, btn = UI.btn, card = UI.card, kv = UI.kv, bar = UI.bar, row = UI.row, note = UI.note, empty = UI.empty, pill = UI.pill;
  const btns = a => '<div class="btns">' + a.join('') + '</div>';
  const F = n => SH(n).replace('$', '');
  UI.xviews = UI.xviews || {};

  /* ---------- acting ---------- */
  const APPR = [['prep', 'Prepare for weeks'], ['improv', 'Improvise'], ['charm', 'Charm the room'], ['method', 'Go method']];
  UI.xviews.acting = S => {
    const AC = L.actor, a = AC.get(S);
    if (!a.on) {
      const why = AC.can(S);
      return card('Actor', '<p>Audition for parts, survive callbacks, sign with bigger agents and get offers that grow with your fame. Win a Golden Reel if you are good enough.</p>' +
        kv('Acting classes taken', S.lessons.acting || 0) + note('Acting classes, creativity, charisma and looks all give you a head start.') + (a.credits.length ? kv('Past credits', a.credits.length) : '') +
        (why.length ? note(h(why[0]), 'bad') : btns([btn('Start acting', 'actor.join', [], { cls: 'primary' })])));
    }
    const ag = AC.AGENTS[a.agent], left = Math.max(0, ag.auds - (S.used.aud || 0));
    let o = card(a.wins ? 'Award-winning actor' : a.rep >= 70 ? 'Movie star' : 'Actor', '<div class="tiles"><div><b>' + Math.round(a.skill) + '</b><span>Skill</span></div><div><b>' + Math.round(a.rep) + '</b><span>Industry rep</span></div><div><b>' + F(S.fame.followers) + '</b><span>Followers</span></div><div><b>' + a.credits.length + '</b><span>Credits</span></div></div>' +
      kv('Agent', h(ag.name) + (ag.cut ? ' · takes ' + Math.round(ag.cut * 100) + '%' : '')) + kv('Pay multiplier from fame', '×' + AC.fameMult(S).toFixed(1)) + kv('Lifetime earnings', M(a.earned)) + (a.wins || a.noms ? kv('Golden Reel', a.wins + ' won · ' + a.noms + ' nominations') : '') + (a.series ? kv('Current series', h(a.series.t) + ' · season ' + a.series.seasons) : ''));
    if (a.offers.length) o += card('Offers · no audition needed', a.offers.map((x, i) => { const r = AC.role(x.id); return row(h(x.t), h(r.name) + ' · ' + M(AC.payFor(S, r)), btn('Accept', 'actor.offer', [i, 1], { cls: 'sm primary' }) + btn('Pass', 'actor.offer', [i, 0], { cls: 'sm' })); }).join(''), 'goalcard');
    const full = L.actor.full(S);
    o += card('Auditions this year · ' + (full ? 'schedule full' : left + ' left'), (a.auds.length ? a.auds.map((x, i) => {
      const r = AC.role(x.id), lk = AC.locked(S, r), pay = AC.payFor(S, r);
      const head = '<div class="aud-h"><b>' + h(x.t) + '</b>' + (x.done === 'yes' ? pill('Booked', 'good') : x.done === 'no' ? pill('Passed') : x.done === 'cb' ? pill('Callback') : '') + '</div><small class="mute">' + h(r.name) + ' · pays ' + M(pay) + (r.lead ? ' · lead' : '') + (r.series ? ' · series' : '') + (r.callback ? ' · has a callback round' : '') + '</small>';
      if (x.done) return '<div class="aud">' + head + '</div>';
      if (lk) return '<div class="aud">' + head + note(h(lk), 'bad') + '</div>';
      return '<div class="aud">' + head + '<div class="aud-c">' + APPR.map(ap => btn(h(ap[1]) + ' · ' + Math.round(AC.chance(S, r, ap[0]) * 100) + '%', 'actor.audition', [i, ap[0]], { cls: 'sm', dis: !left || full })).join('') + '</div></div>';
    }).join('') : empty('No auditions right now. New ones come every year.')) + note('Pick how you approach each audition. Leads and big roles add a callback round before you book them. Bookings pay right away, and the project comes out next year.'));
    o += card('Get better', btns([btn('Private acting coach · ' + SH(L.price(S, 1500 + a.skill * 60)), 'actor.coach', [], { cls: 'sm', dis: !!S.used.acoach }), btn('Free improv workshop', 'actor.workshop', [], { cls: 'sm', dis: !!S.used.awork }), btn('New headshots · ' + SH(L.price(S, 600)), 'actor.headshots', [], { cls: 'sm', dis: !!S.used.ahead }), btn('Publicity push · ' + SH(5000 + S.fame.followers * .01), 'actor.press', [], { cls: 'sm', dis: !!S.used.apress })]) +
      '<h4>Representation</h4>' + AC.AGENTS.slice(1).map((t, i) => row(h(t.name), (t.cut * 100) + '% cut · ' + t.auds + ' auditions a year · wants ' + t.rep + ' rep' + (t.fame ? ' and ' + F(t.fame) + ' followers' : ''), a.agent >= i + 1 ? pill('Signed', 'good') : btn('Pitch', 'actor.agent', [i + 1], { cls: 'sm' }))).join(''));
    if (a.credits.length) o += card('Filmography', a.credits.slice(-12).reverse().map(c => row(h(c.t) + ' <span class="mute">' + c.y + '</span>', h(c.role), '<b class="' + (c.q >= 70 ? 'pos' : c.q < 35 ? 'neg' : '') + '">' + c.q + '%</b>')).join(''));
    o += btns([btn('Quit acting', 'actor.quit', [], { cls: 'sm danger', confirm: 1 })]);
    return o;
  };

  /* ---------- military ---------- */
  UI.xviews.mil = S => {
    const MI = L.mil, m = MI.get(S);
    if (!m.on) {
      const e = MI.check(S, false), o = MI.check(S, true);
      return card(m.done ? 'Veteran' : 'Military', (m.done ? kv('Service', U.plural(m.yrs, 'year') + ' · ' + h(MI.rank(S)) + ' · ' + m.done + ' discharge') + (m.pension ? kv('Pension', M(m.pension) + ' a year') : '') : '<p>Serve your country. Climb the ranks, deploy, earn medals and try out for special forces. Veterans get a boost with voters.</p>') +
        (m.done === 'dishonorable' ? '' : '<h4>Enlist · ages 18 to 35, fitness 40+</h4>' + (e.length ? note(h(e[0]), 'bad') : '<div class="btns">' + Object.keys(MI.BR).map(k => btn(MI.BR[k].name, 'mil.enlist', [k, 0], { cls: 'sm primary' })).join('') + '</div>') +
          "<h4>Officer · needs a bachelor's degree</h4>" + (o.length ? note(h(o[o.length - 1]), 'bad') : '<div class="btns">' + Object.keys(MI.BR).map(k => btn(MI.BR[k].name + ' officer', 'mil.enlist', [k, 1], { cls: 'sm' })).join('') + '</div>')));
    }
    const b = MI.BR[m.branch], ranks = b[m.off ? 'of' : 'en'];
    return card(h(MI.title(S)), '<div class="tiles"><div><b>' + (m.rank + 1) + '/6</b><span>Rank</span></div><div><b>' + Math.round(m.perf) + '</b><span>Performance</span></div><div><b>' + m.yrs + '</b><span>Years in</span></div><div><b>' + m.deploys + '</b><span>Deployments</span></div></div>' +
      bar('Performance', m.perf, '#7ee08f') + kv('Pay', M(MI.pay(S)) + ' a year') + kv('Contract', m.term > 0 ? U.plural(m.term, 'year') + ' left' : 'Up this year') + kv('Next rank', m.rank < 5 ? h(ranks[m.rank + 1]) : 'Top of the ladder') + (m.yrs < 20 ? kv('Pension', 'After 20 years (' + (20 - m.yrs) + ' to go)') : kv('Pension', 'Earned')) +
      '<div class="ladder">' + ranks.map((r, i) => '<span class="' + (i < m.rank ? 'past' : i === m.rank ? 'now' : '') + '">' + h(r) + '</span>').join('') + '</div>') +
      card('Medals', m.medals.length ? '<div class="ach-row">' + Object.entries(m.medals.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {})).map(([k, n]) => pill(h(MI.MEDALS[k]) + (n > 1 ? ' ×' + n : ''), k === 'gallant' || k === 'valor' ? 'gold' : 'good')).join('') + '</div>' : empty('No medals yet.')) +
      card('This year', btns([btn('Extra PT', 'mil.pt', [], { cls: 'sm', dis: !!S.used.mpt }), btn('Advanced training school', 'mil.course', [], { cls: 'sm', dis: !!S.used.mcourse }), btn('Volunteer for deployment', 'mil.deploy', [], { cls: 'sm', dis: !!S.used.mdep }), m.sf ? '' : btn('Try out for special forces', 'mil.sf', [], { cls: 'sm primary', dis: !!S.used.msf || m.yrs < 2 || S.st.fit < 70 })]) +
        note('Promotions come from performance and time in rank. Special forces needs 2 years of service and 70 fitness, and pays 20% more. Deployments can earn medals, but they are dangerous.') +
        btns([btn(m.term > 0 && m.yrs < 20 ? 'Leave early (general discharge)' : 'Retire with honors', 'mil.leave', [], { cls: 'sm danger', confirm: 1 })]));
  };
})();
