/* ===== the family business screen ===== */
(function () {
  const U = L.U, UI = L.ui, h = UI.h, M = U.money, SH = U.short, btn = UI.btn, card = UI.card, kv = UI.kv, bar = UI.bar, row = UI.row, note = UI.note, pill = UI.pill, PT = L.paths;
  const btns = a => '<div class="btns">' + a.join('') + '</div>';
  const RC = ['#ff7a85', '#6cb6ff', '#7ee08f'];
  UI.xviews = UI.xviews || {};
  UI.xviews.mafia = S => {
    const MB = L.mob, m0 = PT.st(S, 'mafia');
    if (!m0.on) {
      const k = PT.check(S, 'mafia');
      return card('Crime family', '<p>Build a family like a business: seven rackets from protection to gun running, front companies to clean the money, capos to run crews, and a city split between you and three rival families. Take their districts, or wipe them out in a war.</p>' + kv('Founding cost', M(100000 * L.col(S))) + (k.ok ? btns([btn('Found a crime family', 'path.join', ['mafia'], { cls: 'primary' })]) : k.why.map(w => note(h(w), 'bad')).join('')));
    }
    const m = MB.get(S), l = m.last, w = m.war, wr = w && MB.rival(m, w.id), cut = MB.CUT[m.cut];
    const tile = (a, b) => '<div><b>' + a + '</b><span>' + b + '</span></div>';
    const rk = MB.rank(m), nx = MB.TIER_AT[rk + 1];
    let o = card(MB.tier(m), bar('Rank', Math.round((rk + 1) / MB.TIERS.length * 100), '#a78bfa', (rk + 1) + ' of ' + MB.TIERS.length) + kv('Demand from rank', '×' + MB.boost(m).toFixed(1)) + (nx ? note('Next rank, ' + MB.TIERS[rk + 1] + ', at ' + nx + ' respect.') : '') + '<div class="tiles">' + tile(Math.round(m.respect), 'Respect') + tile(Math.round(m.loyalty), 'Loyalty') + tile(MB.power(m), 'Power') + tile(MB.mine(m) + '/9', 'Districts') + '</div>' +
      kv('Dirty money', M(m.dirty)) + kv('Police heat', S.crime.heat.toFixed(1)) +
      (l ? '<h4>Last year</h4>' + kv('Rackets brought in', M(l.rev)) + kv('Crew pay', M(l.wages)) + kv('My cut (' + Math.round(cut[1] * 100) + '%)', '<span class="' + (l.mine < 0 ? 'neg' : 'pos') + '">' + M(l.mine) + '</span>') + (l.legit ? kv('Legit business income', M(l.legit)) : '') + (l.wash ? kv('Cleaned through fronts', M(l.wash)) : '') : note('Rackets pay out when you age up.')) +
      '<h4>My cut of the profit</h4>' + UI.chips('mob.cut', [], MB.CUT.map((c, i) => [i, c[0] + ' ' + Math.round(c[1] * 100) + '%']), m.cut) + note('A bigger cut means more money for me and less loyalty. Disloyal crews talk to the feds and walk out.'));
    if (w && wr) o += card('War with the ' + h(wr.name) + ' family', kv('Years at war', w.yrs) + kv('Their strength', Math.round(wr.str) + ' vs my power ' + MB.power(m)) + kv('War score', (w.score > 0 ? '+' : '') + w.score) + btns([btn('Order a hit · ' + SH(40000 * L.col(S)), 'mob.hit', [], { cls: 'sm danger', dis: !!S.used.mhit }), btn('Ask for a sit-down', 'mob.peace', [], { cls: 'sm', dis: !!S.used.mpeace })]) + note('Attack their districts on the map below. A winning war score makes peace cheaper. Bring a family\'s strength to zero, or take all their districts, and they are finished.'), 'warcard');
    // map
    o += card('The city', '<div class="city">' + m.owner.map((ow, i) => { const d = MB.DISTRICTS[i], r = ow === 'me' ? null : m.rivals.find(x => x.id === ow), c = ow === 'me' ? 'var(--gold)' : RC[ow] || '#888', atk = w && r && r.id === w.id; return '<div class="dist' + (ow === 'me' ? ' me' : '') + '" style="--c:' + c + '"><b>' + h(d[0]) + '</b><small>' + (ow === 'me' ? 'Mine' : h(r ? r.name : '')) + '</small><span>' + '●'.repeat(d[1]) + '</span>' + (atk ? btn('Attack', 'mob.raid', [i], { cls: 'sm danger', dis: !!S.used.mraid }) : '') + '</div>'; }).join('') + '</div><div class="legend-row"><i style="--c:var(--gold)"></i>Me' + m.rivals.filter(r => !r.dead).map(r => '<i style="--c:' + RC[r.id] + '"></i>' + h(r.name)).join('') + '</div>');
    // rivals
    o += card('Rival families', m.rivals.map(r => r.dead ? row('<s>' + h(r.name) + '</s>', 'Wiped out', pill('Gone')) : row('<span style="color:' + RC[r.id] + '">' + h(r.name) + ' family</span>', 'Strength ' + Math.round(r.str) + ' · ' + m.owner.filter(x => x === r.id).length + ' districts · ' + (r.rel >= 30 ? 'friendly' : r.rel <= -30 ? 'hostile' : 'wary'), (w ? '' : btn('Gift', 'mob.gift', [r.id], { cls: 'sm', dis: !!S.used['mgift' + r.id] }) + btn('Declare war', 'mob.war', [r.id], { cls: 'sm danger', confirm: 1 })))).join('') + note('Families that hate you, or that grow much stronger than you, will start a war themselves.'));
    // rackets
    o += card('Rackets', Object.keys(MB.RACKETS).map(k => { const r = MB.RACKETS[k], lv = m.biz[k], lock = m.respect < r.resp; return '<div class="rk"><div class="rk-h"><b>' + r.name + '</b>' + (lv ? pill('Level ' + lv, 'good') : '') + '</div><small class="mute">' + h(r.desc) + '</small>' + (lv ? kv('Made last year', M(l && l.by[k] || 0)) : '') + (lv < 5 ? btns([lock ? pill('Needs ' + r.resp + ' respect') : btn((lv ? 'Expand' : 'Start') + ' · ' + SH(MB.upCost(S, m, k)), 'mob.racket', [k], { cls: 'sm' + (lv ? '' : ' primary') })]) : '') + '</div>'; }).join(''));
    // crew
    const need = MB.menNeed(m), cneed = MB.caposNeed(m);
    o += card('The crew · ' + M(MB.wages(S, m)) + ' a year', bar('Running at', Math.round(MB.eff(m) * 100), '#7ee08f', Math.round(MB.eff(m) * 100) + '%') +
      row('Soldiers · ' + m.soldiers, 'Rackets need ' + need + ' · ' + SH(8000 * L.wage(S)) + ' a year each', btn('+1', 'mob.hire', ['soldiers', 1], { cls: 'sm' }) + btn('+5', 'mob.hire', ['soldiers', 5], { cls: 'sm' }) + btn('−', 'mob.fire', ['soldiers'], { cls: 'sm', dis: !m.soldiers })) +
      row('Capos · ' + m.capos, 'Each runs two rackets · you need ' + cneed, btn('Promote', 'mob.hire', ['capos', 1], { cls: 'sm' }) + btn('−', 'mob.fire', ['capos'], { cls: 'sm', dis: !m.capos })) +
      row('Consigliere · ' + (m.consig ? 'yes' : 'none'), 'Better peace talks, less heat, more loyalty', m.consig ? '' : btn('Hire', 'mob.hire', ['consig', 1], { cls: 'sm' })) +
      row('Lawyers · ' + m.lawyers, 'Each cuts the heat you draw by 10%', btn('Retain', 'mob.hire', ['lawyers', 1], { cls: 'sm', dis: m.lawyers >= 3 })) +
      btns([btn('Throw a family feast', 'mob.party', [], { cls: 'sm', dis: !!S.used.mparty })]));
    // fronts
    o += card('Front businesses', Object.keys(MB.FRONTS).map(k => { const f = MB.FRONTS[k]; return row(f.name + (m.fronts[k] ? ' ' + pill('Owned', 'good') : ''), 'Cleans ' + SH(f.wash * L.col(S)) + ' a year · earns ' + SH(f.legit * Math.sqrt(L.wage(S))) + ' legit', m.fronts[k] ? '' : btn('Buy · ' + SH(f.cost * L.col(S)), 'mob.front', [k], { cls: 'sm' })); }).join('') + '<div class="btns">' + UI.input('mwash', 'Amount to clean') + btn('Clean now', 'mob.launder', ['@n:mwash'], { cls: 'sm', dis: !m.dirty }) + '</div>' + note('Fronts clean dirty money automatically each year and cut the heat. Dirty money can be seized in a raid.'));
    o += card('Heat', btns([btn('Pay off officials · ' + SH(30000 * L.col(S) * (1 + m.respect / 40)), 'mob.bribe', [], { dis: !!S.used.mbr }), btn('Dissolve the family', 'path.quit', ['mafia'], { cls: 'danger', confirm: 1 })]) + note('High heat brings federal raids on rackets and racketeering charges. Lawyers, a consigliere and fronts all keep it down.'));
    return o;
  };
})();
