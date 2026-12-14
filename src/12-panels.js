/* ===== interface: one panel per section ===== */
(function () {
  const U = L.U, D = L.D, P = L.people, F = L.fin, G = L.game, PT = L.paths, HP = L.hoops, NB = L.nba, UI = L.ui, h = UI.h;
  const M = U.money, SH = U.short, btn = UI.btn, card = UI.card, kv = UI.kv, bar = UI.bar, row = UI.row, note = UI.note, empty = UI.empty, pill = UI.pill, icon = L.art.icon;
  const T = (id, title, fn) => { UI.titles[id] = title; UI.panels[id] = fn; };
  const tabOf = (id, def) => UI.tab[id] || def;
  const LG2 = () => L.legend;
  const cost = c => c ? M(c) : 'Free';
  const pct = r => (r * 100).toFixed(1) + '%';
  const FXN = { happy: 'Happiness', health: 'Health', smarts: 'Smarts', looks: 'Looks', fit: 'Fitness', charm: 'Charisma', grit: 'Discipline', art: 'Creativity', stress: 'Stress' };
  const fxText = fx => Object.keys(fx || {}).map(k => FXN[k] + ' ' + (fx[k] > 0 ? '+' : '') + fx[k]).join(' · ');
  const btns = a => '<div class="btns">' + a.join('') + '</div>';

  /* ================= HUB ================= */
  T('hub', 'Activities', S => goalsCard(S) + '<div class="hub">' + [['fun', 'fun', 'Things to do'], ['school', 'school', 'School'], ['health', 'health', 'Health'], ['people', 'family', 'Family', 'family'], ['money', 'money', 'Finances'], ['crime', 'crime', 'Crime'], ['fame', 'fame', 'Fame'], ['job', 'special', 'Special careers', 'special', 'hot'], ['story', 'story', 'Life story']].map(t => '<button class="tile ' + (t[4] || '') + '" data-ui="open" data-a="' + t[0] + '"' + (t[3] ? ' data-b="' + t[3] + '"' : '') + '><span class="bn-i">' + icon(t[1]) + '</span><span>' + t[2] + '</span></button>').join('') + '</div>');

  function goalsCard(S) {
    if (!S.goals) return ''; const ch = S.challenge && L.legend.challenge(S.challenge.id), tr = (S.traits || []).map(t => L.legend.TRAITS[t] && L.legend.TRAITS[t].name).filter(Boolean);
    return card('Bucket list · ' + L.legend.goalsDone(S) + ' of ' + S.goals.length, UI.goals(S) + (ch ? '<div class="chal-now"><b>' + icon('trophy') + h(ch.name) + '</b><span>' + (S.challenge.done != null ? 'Beaten at age ' + S.challenge.done + '!' : h(ch.desc)) + '</span></div>' : '') + (tr.length ? '<p class="mute small sp">Personality: ' + h(tr.join(' · ')) + '</p>' : ''), 'goalcard');
  }
  function travelCard(S) {
    if (S.age < 4) return ''; const v = S.visited || {}, LG = L.legend, n = LG.visited(S);
    return card('Travel the world · ' + n + ' of ' + LG.TRIPS.length + ' visited', (S.age < 18 ? '<p class="mute small">Under 18, my family decides if we can afford it.</p>' : '') + LG.TRIPS.map(t => row(t.name + (v[t.id] ? ' ' + pill('Visited', 'good') : ''), fxText(t.fx), '<span class="mute">' + cost(S.age < 18 ? 0 : Math.round(t.cost * L.col(S))) + '</span>' + btn(S.used.trip ? 'Done' : 'Go', 'travel.go', [t.id], { cls: 'sm', dis: !!S.used.trip }))).join('') + note('One big trip a year. The first visit to each place counts toward your passport.'));
  }

  /* ================= THINGS TO DO ================= */
  T('fun', 'Things to do', S => {
    if (S.prison) return card('', empty('None of this is possible from a cell. Prison activities are on the Crime screen.'));
    const line = a => { const used = S.used['act' + a.id], c = L.price(S, a.cost); return row(a.name, fxText(a.fx), '<span class="mute">' + cost(c) + '</span>' + btn(used ? 'Done' : 'Do it', 'act.do', [a.id], { cls: 'sm', dis: !!used })); };
    const acts = D.activities.filter(a => S.age >= a.min), les = D.lessons.filter(a => S.age >= a.min), lic = [];
    if (S.age >= 16) lic.push(row('Driver license', 'Needed to buy a car and for delivery jobs', S.flags.license ? pill('Licensed', 'good') : '<span class="mute">' + cost(L.price(S, 450)) + '</span>' + btn('Take the test', 'act.license', [], { cls: 'sm', dis: !!S.used.lic })));
    if (S.age >= 18) lic.push(row('Pilot license', 'Needed to fly, and to become a pilot', S.flags.pilot ? pill('Licensed', 'good') : '<span class="mute">' + M(15000 * L.col(S)) + '</span>' + btn('Enroll', 'act.pilot', [], { cls: 'sm' })));
    return (L.kid(S) ? '<div class="free"><b>Free until I turn 18.</b> My parents cover activities, lessons and checkups.</div>' : '') +
      card('This year', (acts.length ? acts.map(line).join('') : empty('I am too little for most things. Give it a few years.')) + (S.age >= 6 ? row('Play basketball at the park', 'Basketball skill +1 to 3 · fitness · happiness', '<span class="mute">Free</span>' + btn(S.used.park ? 'Done' : 'Do it', 'hoops.park', [], { cls: 'sm', dis: !!S.used.park })) : '')) +
      (les.length ? card('Lessons', '<p class="mute small">Acting and dance lessons help with an acting career. Music lessons give a head start as an artist. Martial arts helps in the cage.</p>' + les.map(line).join('')) : '') +
      (lic.length ? card('Licenses', lic.join('')) : '') +
      (S.age >= 21 ? card('Casino', UI.input('stake', 'Stake, e.g. 500 or 2k') + btns([btn('Play a night', 'act.casino', ['@n:stake'], { dis: (S.used.casino || 0) >= 3 })]) + note('About a 40% chance to double, a small chance at ten times, and otherwise the house keeps it.')) : '') +
      (S.age >= 18 ? card('Lottery', row('Buy a ticket', 'Tiny chance at a jackpot worth millions · up to 5 a year · ' + (5 - (S.used.lotto || 0)) + ' left', '<span class="mute">$20</span>' + btn('Buy', 'act.lottery', [], { cls: 'sm', dis: (S.used.lotto || 0) >= 5 }))) : '') +
      travelCard(S) + (D.thrills.some(a => S.age >= a.min) ? card('Adventures', '<p class="mute small">Big thrills with a real chance of getting hurt.</p>' + D.thrills.filter(a => S.age >= a.min).map(a => { const used = S.used['act' + a.id], c = L.price(S, a.cost); return row(a.name, fxText(a.fx) + (a.hurt ? ' · <span class="neg">' + Math.round(a.hurt * 100) + '% injury risk</span>' : '') + (a.need === 'license' ? ' · needs license' : ''), '<span class="mute">' + cost(c) + '</span>' + btn(used ? 'Done' : 'Go', 'act.do', [a.id], { cls: 'sm', dis: !!used || (a.need === 'license' && !S.flags.license) })); }).join('')) : '') +
      (S.pet ? card('My ' + S.pet.kind + ' · ' + h(S.pet.name), kv('Age', S.pet.age) + bar('Bond', S.pet.love == null ? 60 : S.pet.love, '#ff8fb8') + bar('Health', S.pet.hp == null ? 85 : S.pet.hp, '#5ee6a0') + btns([btn('Play together', 'pet.play', [], { cls: 'sm', dis: !!S.used.petplay }), btn('Vet checkup · ' + cost(L.price(S, S.pet.kind === 'horse' ? 1500 : 250)), 'pet.vet', [], { cls: 'sm', dis: !!S.used.petvet }), btn('Rehome', 'pet.rehome', [], { cls: 'sm danger', confirm: 1 })]) + note('Costs about ' + M(700 * L.col(S)) + ' a year. A strong bond makes me happier, and vet visits keep them healthy longer.'))
        : S.age >= 8 ? card('Adopt a pet', Object.keys(G.PETS).filter(k => k !== 'horse' || S.age >= 18).map(k => row(G.PETS[k][0], k === 'horse' ? 'Expensive, but unforgettable' : 'A friend for life', '<span class="mute">' + cost(L.price(S, G.PETS[k][1])) + '</span>' + btn('Adopt', 'pet.adopt', [k], { cls: 'sm' }))).join('')) : '');
  });

  /* ================= PEOPLE ================= */
  const pcard = p => '<button class="person" data-ui="person" data-a="' + p.id + '">' + UI.face(p, 'sm') + '<span class="p-main"><b>' + h(P.full(p)) + '</b><small>' + P.label(p) + ' · ' + (p.alive ? 'age ' + p.age : 'died at ' + p.died) + (p.alive && p.age >= 22 && p.job ? ' · ' + h(p.job) : '') + '</small>' + (p.alive ? '<span class="mini"><i style="width:' + p.rel + '%"></i></span>' : '') + '</span>' + (p.alive ? '<span class="p-mood">' + P.mood(p.rel) + '</span>' : '') + '</button>';
  const plist = (l, none) => l.length ? '<div class="plist">' + l.map(pcard).join('') + '</div>' : empty(none);
  function detail(S, p) {
    const id = p.id, c = L.col(S), love = P.LOVE.includes(p.role), fam = P.FAMILY.includes(p.role);
    let out = '<div class="p-head">' + UI.face(p, 'lg') + '<div><h3>' + h(P.full(p)) + '</h3><p class="mute">' + P.label(p) + (p.alive ? ' · age ' + p.age : ' · died at ' + p.died) + '</p>' + (p.alive ? bar('Relationship · ' + P.mood(p.rel), p.rel, '#f472b6') : '') + '</div></div>';
    out += card('About', kv('Occupation', h(p.job || '—')) + (p.inc ? kv('Income', M(p.inc) + ' a year') : '') + kv('Personality', p.trait) + (love || p.role === 'friend' ? kv('Compatibility', p.compat + '%') : '') + kv('Known since', 'age ' + p.met) + (p.fund ? kv('Future fund', M(p.fund)) : ''));
    if (!p.alive) return out;
    const a = [btn('Spend time', 'rel.time', [id], { dis: !!S.used['time' + id] }), btn('Have a talk', 'rel.talk', [id], { dis: !!S.used['talk' + id] })];
    [0, 1, 2].forEach(t => a.push(btn('Gift ' + M([50, 500, 5000][t] * c), 'rel.gift', [id, t], { dis: !!S.used['gift' + id] })));
    a.push(btn('Pick a fight', 'rel.insult', [id], { dis: !!S.used['ins' + id] }), btn('Apologize', 'rel.sorry', [id], { dis: !!S.used['sorry' + id] }));
    if (fam) a.push(btn('Ask for money', 'rel.askMoney', [id], { dis: !!S.used['ask' + id] }));
    if (p.inh) a.push(btn('Call in a favor', 'rel.favor', [id], { cls: 'primary', dis: S.age < 16 || (p.favor != null && S.age - p.favor < 3) }));
    if (['friend', 'enemy', 'ex'].includes(p.role)) a.push(btn('Cut contact', 'rel.cut', [id], { confirm: 1, cls: 'danger' }));
    out += card('Interact', btns(a));
    const r = [];
    if (['friend', 'ex'].includes(p.role) && S.age >= 14 && !P.partner(S)) r.push(btn('Ask out', 'rel.askOut', [id], { cls: 'primary', dis: !!S.used['out' + id] }));
    if (p.role === 'partner') r.push(btn('Propose', 'rel.propose', [id], { cls: 'primary', dis: S.age < 18 || !!S.used['prop' + id] }), btn('Break up', 'rel.breakup', [id], { confirm: 1, cls: 'danger' }));
    if (p.role === 'fiance') { P.WEDDING.forEach((w, i) => r.push(btn(w[0] + ' · ' + M(w[1] * c), 'rel.marry', [id, i], { cls: i === 1 ? 'primary' : '' }))); r.push(btn('Call it off', 'rel.breakup', [id], { confirm: 1, cls: 'danger' })); }
    if (['partner', 'fiance', 'spouse'].includes(p.role) && S.age >= 18) r.push(btn('Try for a baby', 'rel.baby', [], { dis: !!S.used.baby || !!S.flags.preg }), btn('Cheat', 'rel.cheat', [], { confirm: 1, dis: !!S.used.cheat }));
    if (p.role === 'spouse') r.push(btn('Divorce', 'rel.divorce', [id], { confirm: 1, cls: 'danger' }));
    if (p.role === 'third') r.push(btn('End things', 'love.endThird', [id], { confirm: 1, cls: 'danger' }));
    if (r.length) out += card('Romance', btns(r));
    if (love) {
      let d = P.datesFor(S, p).map(x => row(x.name, h(x.desc) + ' · ' + cost(L.price(S, x.cost)), btn(S.used['lv' + x.id + id] ? 'Done' : 'Do it', 'love.do', [id, x.id], { cls: 'sm', dis: !!S.used['lv' + x.id + id] || (x.id === 'movein' && p.lives) || (x.id === 'pet' && !!S.pet) }))).join('');
      if (p.role !== 'third' && S.age >= 18 && p.age >= 18) {
        const t = P.third(S), yrs = S.age - p.since, ready = p.rel >= P.THIRD_MIN && yrs >= P.THIRD_YEARS, cool = p.thirdNo != null && S.age - p.thirdNo < 5;
        d += '<div class="third"><b>Ask for a third partner</b><p class="small">' + (t ? 'We are already a throuple with ' + h(t.first) + '.' : 'Only a near-perfect relationship survives this question. It takes a relationship of ' + P.THIRD_MIN + '+ (ours is ' + p.rel + ') and ' + P.THIRD_YEARS + ' years together (we have ' + yrs + '). ' + (cool ? h(p.first) + ' will not discuss it again yet.' : ready ? 'Chance of a yes: about ' + Math.round(P.thirdChance(S, p) * 100) + '%.' : 'Asking now would almost certainly blow up.')) + '</p>' + bar('How close we are to ready', Math.min(100, p.rel / P.THIRD_MIN * 100), ready ? '#4ade80' : '#f87171', p.rel + ' / ' + P.THIRD_MIN) + btns([btn('Ask ' + h(p.first), 'love.third', [id], { cls: ready ? 'primary' : 'danger', confirm: 1, dis: !!t || cool || !!S.used['third' + id] })]) + '</div>';
      }
      out += card('Things to do together', '<p class="mute small">The first three each year count fully. After that, each one helps a little less.</p>' + d);
    }
    if (p.role === 'child') out += card('Parenting', btns([btn(p.age < 13 ? 'Play together' : 'One-on-one day', 'kid.play', [id], { dis: !!S.used['kp' + id] }), btn('Praise', 'kid.praise', [id], { dis: !!S.used['kr' + id] }), btn('Set rules', 'kid.rules', [id], { dis: !!S.used['kd' + id] }), btn('Fund ' + M(1000 * c), 'kid.fund', [id, 1000]), btn('Fund ' + M(10000 * c), 'kid.fund', [id, 10000])]) + '<div class="switch"><b>Live as ' + h(p.first) + '</b><p class="small">Step into ' + h(p.first) + "'s shoes while I stay in the family as their parent. They get a gift of 20% of my cash, plus my friends, relatives and grudges. There is no switching back.</p>" + '<button class="btn primary" data-ui="heir" data-a="' + id + '" data-b="live" data-confirm="1">Play as ' + h(p.first) + '</button></div>');
    return out;
  }
  T('people', 'People', S => {
    if (UI.person) { const p = P.find(S, UI.person); if (p) return detail(S, p); UI.person = null; }
    const tab = tabOf('people', 'social'), tabs = UI.tabs('people', [['social', 'Love and friends'], ['family', 'Family']], tab), by = roles => S.people.filter(p => roles.includes(p.role));
    if (tab === 'family') {
      const dead = by(P.FAMILY.concat(['child'])).filter(p => !p.alive);
      return tabs + card('Parents', plist(by(['mother', 'father', 'guardian']).filter(p => p.alive), 'No living parents.')) + (by(['sibling']).filter(p => p.alive).length ? card('Siblings', plist(by(['sibling']).filter(p => p.alive))) : '') + (by(['grandparent', 'relative']).filter(p => p.alive).length ? card('Relatives', plist(by(['grandparent', 'relative']).filter(p => p.alive))) : '') +
        card('My children', plist(by(['child']).filter(p => p.alive), 'No children.') + (S.age >= 21 ? btns([btn('Adopt a child · ' + M(9000 * L.col(S)), 'rel.adopt', [], { confirm: 1 })]) : '') + (by(['child']).some(p => p.alive) ? note('Open a child to spend time with them, or to carry on the story as them.') : '')) + (dead.length ? card('Gone but not forgotten', plist(dead)) : '');
    }
    const places = Object.keys(P.places).map(k => btn(U.cap(P.places[k][0]), 'rel.meet', [k], { dis: !P.places[k][1](S) || !!S.used['meet' + k] || !!S.prison }));
    return tabs + card(UI.status(S), '<p class="mute small">Meet new people</p>' + btns(places)) + card('Partner', plist(by(P.LOVE).filter(p => p.alive), 'I am not seeing anyone.')) + card('Friends', plist(by(['friend']).filter(p => p.alive).sort((a, b) => b.rel - a.rel), 'No friends yet. Meet some people above.')) + (by(['ex', 'enemy']).filter(p => p.alive).length ? card('Exes and enemies', plist(by(['ex', 'enemy']).filter(p => p.alive))) : '');
  });

  /* ================= SCHOOL ================= */
  function classCard(S) {
    const c = HP.cls(S), rk = HP.rank(S); if (!c || !rk) return '';
    const me = { name: S.id.first + ' ' + S.id.last + ' (me)', pos: '—', home: S.id.city, rtg: rk.me, me: 1 };
    const all = c.list.concat([me]).sort((a, b) => b.rtg - a.rtg), top = all.slice(0, 10), show = top.includes(me) ? top : top.concat([me]);
    return card('Draft class of ' + c.year, kv('My rank', '#' + rk.rank) + kv('Projection', rk.proj) + '<div class="dclass">' + show.map(p => { const i = p.me ? rk.rank : all.indexOf(p) + 1; return '<div class="dc' + (p.me ? ' me' : '') + '"><b>' + i + '</b><span>' + h(p.name) + '<small>' + p.pos + ' · ' + h(p.home) + '</small></span><em>' + p.rtg + '</em></div>'; }).join('') + '</div>' + note('Rankings update after every season. A top 14 ranking means a lottery pick and a much better shot at being drafted.'));
  }
  function hoopsBox(S) {
    if (S.edu.sport !== 'Basketball') return ''; const hp = HP.get(S), k = NB.draft(S), left = HP.left(S), cap = HP.cap(S);
    return '<div class="hoops"><b>Basketball team</b>' + bar('Basketball skill', hp.skill, '#fb923c') + kv('Seasons played', hp.seasons) + kv('Points per game', hp.ppg || '—') + kv('Best season', hp.best ? hp.best + ' ppg' : '—') + (hp.form ? kv('Form', hp.form > 0 ? '<span class="pos">Hot streak</span>' : '<span class="neg">Rough patch</span>') : '') +
      '<h4>Train this year</h4>' + row('Pickup at the local park', 'Free · +1 to 3 skill · does not use training', btn(S.used.park ? 'Done' : 'Play', 'hoops.park', [], { cls: 'sm', dis: !!S.used.park })) + bar('Training left', cap ? left / cap * 100 : 0, '#fdba74', left + ' of ' + cap + ' skill') + HP.DRILLS.map(d => { const done = S.used['hd' + d.id]; return row(d.name, h(d.desc) + ' · +' + d.lo + ' to ' + d.hi + ' · ' + cost(L.price(S, d.cost)), btn(done ? 'Done' : left <= 0 ? 'Rest' : 'Train', 'hoops.drill', [d.id], { cls: 'sm', dis: !!done || left <= 0 })); }).join('') +
      '<p class="mute small">Each extra session helps a little less. Natural talent sets the yearly limit and how high skill can go. ' + (hp.skill >= 60 ? (k.ok ? 'I can enter the NBA draft: ' + k.chance + '% chance.' : 'NBA scouts are watching. The draft opens at 18.') : 'Skill 60 with two seasons makes me draft-eligible at 18.') + '</p></div>';
  }
  function schoolCard(S, full) {
    const e = S.edu; if (!e.stage) return ''; const prog = D.programs[e.stage];
    let s = bar('Grades · ' + L.edu.letter(e.grades), e.grades, '#60a5fa', e.grades + '%') + (prog ? kv('Years left', e.left) + (e.major ? kv('Major', h(e.major)) : '') + kv('Tuition', M(prog.cost * L.col(S)) + ' a year') : '') + (e.sport || e.clubs.length ? kv('Activities', h(e.clubs.concat(e.sport ? [e.sport] : []).join(', '))) : '') +
      '<p class="mute small sp">How hard do I try?</p>' + UI.chips('edu.effort', [], [[-1, 'Skip class'], [0, 'Slack off'], [1, 'Balanced'], [2, 'Study hard']], e.effort);
    if (full) {
      s += '<p class="mute small sp">Clubs (up to two)</p><div class="chips">' + Object.keys(D.clubs).map(c => btn(h(c), 'edu.club', [c], { cls: 'chip' + (e.clubs.includes(c) ? ' on' : '') })).join('') + '</div>';
      if (e.stage !== 'elementary') s += '<p class="mute small sp">Team</p><div class="chips">' + D.sports.map(c => btn(h(c), 'edu.sport', [c], { cls: 'chip' + (e.sport === c ? ' on' : '') })).join('') + '</div>';
      if (e.stage === 'university') s += '<p class="mute small sp">Major</p>' + UI.chips('edu.major', [], D.majors.map(m => [m, m]), e.major);
    } else s += btns([UI.go('Clubs, teams and more', 'school', { cls: 'primary' })]);
    return card(L.edu.name(S), s + hoopsBox(S) + (full && S.age >= 16 ? btns([btn('Drop out', 'edu.drop', [], { confirm: 1, cls: 'danger' })]) : '')) + (S.edu.sport === 'Basketball' ? classCard(S) : '');
  }
  T('school', 'School', S => {
    const e = S.edu; if (S.age < 5) return card('', empty('School starts at 5. For now, life is naps and snacks.'));
    let s = schoolCard(S, true);
    if (!e.stage && S.age >= 17) {
      const major = UI.inp.major || 'Business';
      s += card('Apply', '<p class="mute small">University major</p>' + UI.pick('major', D.majors.map(m => [m, m]), major) + Object.keys(D.programs).map(k => { const p = D.programs[k], ch = L.edu.chance(S, k), done = e.degrees.includes(p.deg); return row(p.name, U.plural(p.years, 'year') + ' · ' + M(p.cost * L.col(S)) + ' a year · ' + (done ? 'Completed' : ch ? ch + '% chance' : 'Requirements not met'), btn(S.used['app' + k] ? 'Applied' : 'Apply', 'edu.apply', [k, major], { cls: 'sm', dis: !ch || done || !!S.used['app' + k] })); }).join('') + (e.schol ? note('I hold a ' + Math.round(e.schol * 100) + '% scholarship for college or university.', 'good') : '') + (L.edu.has(S, 'hs') ? '' : row('GED exam', cost(L.price(S, 300)) + ' · earn a diploma without school', btn('Sit the exam', 'edu.ged', [], { cls: 'sm', dis: !!S.used.ged }))));
    } else if (!e.stage) s += card('', empty(e.dropped ? 'I am out of school. More options open at 17.' : 'No school right now.'));
    const loan = S.loans.find(l => l.type === 'student');
    return s + card('Qualifications', (e.degrees.length ? '<ul class="plain">' + e.degrees.map(d => '<li>' + D.degName[d] + (d === 'bach' && e.bachMajor ? ' in ' + h(e.bachMajor) : '') + '</li>').join('') + '</ul>' : empty('None yet.')) + (loan ? kv('Student loans', M(loan.bal)) : ''));
  });

  /* ================= JOB ================= */
  function nbaCard(S) {
    const n = S.nba;
    if (n && n.on) {
      const o = NB.ovr(S), l = n.last;
      return card('NBA · ' + h(n.team || 'Free agent'), '<div class="nba-top"><div class="ovr"><b>' + o + '</b><span>OVR</span></div><div>' + kv('Season', n.yrs + 1) + kv('Salary', SH(n.sal) + ' a year') + kv('Contract', n.free ? 'Unsigned, sitting out' : n.offer ? 'Offer on the table' : U.plural(n.cyrs, 'year') + ' left') + (n.shoe ? kv('Shoe deal', SH(n.shoe) + ' a year') : '') + '</div></div>' + (l ? '<div class="line4"><span><b>' + l.ppg + '</b>PTS</span><span><b>' + l.rpg + '</b>REB</span><span><b>' + l.apg + '</b>AST</span><span><b>' + l.wins + '-' + (82 - l.wins) + '</b>TEAM</span></div>' : note('My rookie season starts when I age up.')) + kv('Drafted', 'Pick #' + n.pick) + kv('Rings', n.rings) + kv('MVP awards', n.mvp) + kv('All-Star selections', n.allstar) + kv('Career points', U.num(n.total)) + kv('Career earnings', SH(n.earned))) +
        card('Skill tree', '<div class="bank"><b>' + n.pts + '</b> skill ' + (n.pts === 1 ? 'point' : 'points') + ' to spend</div>' + Object.keys(NB.TREE).map(k => { const b = NB.TREE[k], lv = n.tree[k], c = NB.cost(lv); return '<div class="branch"><div class="branch-h"><i style="background:' + b.color + '"></i><b>' + b.name + '</b><small>' + lv + '/5</small></div><div class="nodes">' + b.nodes.map((nm, i) => '<span class="node' + (i < lv ? ' on' : i === lv ? ' next' : '') + '" style="--c:' + b.color + '">' + h(nm) + '</span>').join('') + '</div>' + (lv < 5 ? btn('Unlock ' + h(b.nodes[lv]) + ' · ' + U.plural(c, 'pt'), 'nba.unlock', [k], { cls: 'sm' + (n.pts >= c ? ' primary' : ''), dis: n.pts < c }) : pill('Mastered', 'good')) + '</div>'; }).join('') + note('Two points a season, plus bonuses for scoring 20 or more, awards and titles. Ratings slip after 30. A strong athleticism branch slows the decline.')) +
        card('Front office', btns([btn('Offseason training · +1 point', 'nba.train', [], { dis: !!S.used.ntr }), btn('Request a trade', 'nba.trade', [], { dis: !!S.used.ntd }), btn('Sign a shoe deal', 'nba.shoe', [], { dis: !!n.shoe || !n.allstar }), btn('Retire', 'nba.retire', [], { confirm: 1, cls: 'danger' })]));
    }
    if (n && n.retired && n.yrs) return card('NBA career', '<p>Retired after ' + U.plural(n.yrs, 'season') + ': ' + U.plural(n.rings, 'ring') + ', ' + n.allstar + ' All-Star selections, ' + n.mvp + ' MVP awards.</p>');
    if (n && n.offer && !n.on) return card('NBA draft', '<p>The ' + h(n.offer.team) + ' drafted me at pick #' + n.pick + '. Their rookie offer is waiting.</p>' + btns(['<button class="btn primary" data-ui="event">See the offer</button>']));
    const fk = NB.faCheck(S), fa = card('Free agent tryout', '<p>Skip the draft and work out for NBA teams. Needs basketball skill 60+ and fitness 55+, ages 18 to 34.</p>' + (fk.ok ? kv('Chance of an offer', fk.chance + '%') : fk.why.map(w => note(h(w), 'bad')).join('')) + btns([btn('Work out for teams', 'nba.freeagent', [], { cls: 'primary', dis: !fk.ok || !!S.used.nbafa })]));
    if (!S.hoops || S.age < 17 || S.age > 24) return S.hoops && S.age >= 18 && S.age <= 34 && !(n && n.retired) ? fa : ''; const k = NB.draft(S), cc = S.edu.sport === 'Basketball' ? '' : classCard(S);
    return card('NBA draft', bar('Basketball skill', S.hoops.skill, '#fb923c') + (k.ok ? kv('Chance of being drafted', k.chance + '%') : k.why.map(w => note(h(w), 'bad')).join('')) + btns([btn('Declare for the draft', 'nba.declare', [], { cls: 'primary', dis: !k.ok || !!S.used.draft })])) + cc + (S.age >= 18 ? fa : '');
  }
  const CATN = { entry: 'No degree needed', pro: 'Professional', elite: 'High earners', star: 'Star careers' };
  T('job', 'Career', S => {
    const jt = tabOf('job', 'work'), top = UI.tabs('job', [['work', 'Jobs'], ['college', S.age >= 17 ? 'College' : 'School'], ['special', 'Special careers']], jt);
    if (jt === 'special') return top + specialHTML(S);
    if (jt === 'college') return top + UI.panels.school(S);
    return top + jobsHTML(S);
  });
  function jobsHTML(S) {
    let s = activePaths(S) + nbaCard(S); const sc = schoolCard(S, false); if (sc) s += '<h3 class="sec">School</h3>' + sc + (S.age >= 14 ? '<h3 class="sec">Work</h3>' : '');
    if (S.age < 14) return s || card('', empty('Jobs open up at 14. Until then, my job is being a kid.'));
    if (S.job) { const j = S.job; s += card(h(L.job.title(S)), kv('Employer', h(j.co)) + kv('Boss', h(j.boss)) + kv('Pay', M(L.job.pay(S)) + ' a year' + (j.part ? ' (part-time)' : '')) + kv('Years here', j.yrs) + bar('Performance', j.perf, '#4ade80') + bar('Satisfaction', j.sat, '#fbbf24') + kv('Level', (j.lvl + 1) + ' of 5') + '<p class="mute small sp">Effort</p>' + UI.chips('job.effort', [], [[0, 'Coast'], [1, 'Solid work'], [2, 'Overtime']], j.effort) + btns([btn('Ask for a raise', 'job.raise', [], { dis: !!S.used.raise || !!D.career[j.id].star }), btn('Quit', 'job.quit', [], { confirm: 1 }), btn('Retire', 'job.retire', [], { confirm: 1, dis: S.age < 55 })])); }
    else if (!(S.nba && S.nba.on)) s += card('', empty(S.retired ? 'I am retired on ' + M(S.pension || 0) + ' a year.' : S.prison ? 'No jobs in here, apart from prison work.' : 'I am not working. The job board is below.') + (S.retired || S.age < 55 ? '' : btns([btn('Retire', 'job.retire', [], { confirm: 1 })])));
    const ED = { hs: 'Diploma', trade: 'Trade or associate', assoc: 'Associate', bach: "Bachelor's", master: "Master's", mba: 'MBA', law: 'Law degree', med: 'Medical degree' };
    s += card('Job board', Object.keys(CATN).map((cat, ci) => '<details class="fold"' + (ci === 0 ? ' open' : '') + '><summary>' + CATN[cat] + '</summary>' + D.careers.filter(c => c.cat === cat).map(c => { const k = L.job.check(S, c), done = S.used['job' + c.id]; return row(c.titles[0], M(c.base * L.wage(S)) + ' to start' + (c.ed !== 'none' ? ' · ' + ED[c.ed] : '') + '<br>' + (k.ok ? '<span class="pos">' + k.chance + '% chance</span>' : '<span class="neg">' + h(k.why[0]) + '</span>'), btn(done ? 'Applied' : 'Apply', 'job.apply', [c.id], { cls: 'sm', dis: !k.ok || !!done }), k.ok ? '' : 'dim'); }).join('') + '</details>').join('') + note('Dealing, the mafia, UFC, music and business are in the Special careers tab.') + (S.flags.ref ? note('A family friend put in a word for me. My next application has a better chance.', 'good') : ''));
    if (S.jobHist.some(j => j.y > 0)) s += card('Work history', '<ul class="plain">' + S.jobHist.filter(j => j.y > 0).slice(-8).reverse().map(j => '<li>' + h(j.t) + ' at ' + h(j.co) + ' <span class="mute">' + U.plural(j.y, 'yr') + '</span></li>').join('') + '</ul>');
    return s;
  }
  /* active special careers, shown at the top of the Jobs tab with a shortcut into each one */
  function activePaths(S) {
    const ids = Object.keys(PT.DEFS).filter(id => PT.on(S, id) || (id === 'biz' && S.biz.length));
    const nbOn = S.nba && S.nba.on, po = S.pol, poOn = po && (po.office || po.camp), xs = (L.xpaths || []).filter(x => x.on(S)); if (!ids.length && !nbOn && !poOn && !xs.length) return '';
    return card('My special careers', xs.map(x => row(x.name, h(x.status(S)), '<button class="btn sm" data-ui="spath" data-a="' + x.id + '">Manage</button>')).join('') + (poOn ? row('Politician', h(po.office ? L.pol.title(S) : 'Campaigning'), '<button class="btn sm" data-ui="spath" data-a="pol">Manage</button>') : '') + (nbOn ? row('Pro basketball', h((S.nba.team || 'Free agent') + ' · OVR ' + NB.ovr(S)), '<button class="btn sm" data-ui="spath" data-a="nba">Manage</button>') : '') + ids.map(id => row(PT.DEFS[id].name, h(status(S, id)), '<button class="btn sm" data-ui="spath" data-a="' + id + '">Manage</button>')).join(''));
  }

  /* ================= MONEY ================= */
  function creditCard(S) {
    const t = F.tier(S), pos = (S.credit - 300) / 5.5;
    return card('Credit score', '<div class="cr-top"><b class="num" style="color:' + t[2] + '">' + S.credit + '</b>' + pill(t[1]) + '</div><div class="cr-scale"><i style="left:' + pos.toFixed(1) + '%"></i></div><div class="cr-lab">' + [300, 580, 670, 740, 850].map((v, i) => '<span style="left:' + ((v - 300) / 5.5).toFixed(1) + '%;transform:translateX(' + (i === 0 ? '0' : i === 4 ? '-100%' : '-50%') + ')">' + v + '</span>').join('') + '</div><h4>My interest rates</h4>' + Object.keys(F.BASE).map(k => { const ok = k === 'card' || F.can(S, k); return kv(F.NAME[k], ok ? pct(F.rate(S, k)) : '<span class="neg">Denied, needs ' + F.MIN[k] + '</span>'); }).join('') + kv('Borrowing power', Math.round(F.power(S) * 100) + '% of normal') + kv('Down payment on a home', Math.round(F.down(S, 'mortgage') * 100) + '%') + kv('Down payment on a business', Math.round(F.down(S, 'business') * 100) + '%') + note('Paying every loan on time raises the score. A missed payment costs 35 points. Bankruptcy drops it to 300.'));
  }
  T('money', 'Finances', S => {
    const tab = tabOf('money', 'overview'), tabs = UI.tabs('money', [['overview', 'Overview'], ['bank', 'Bank'], ['invest', 'Invest']], tab), net = F.net(S);
    if (tab === 'overview') {
      const l = S.last, lines = o => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => kv(k, M(o[k]))).join('');
      return tabs + card('Net worth', '<b class="num ' + (net < 0 ? 'neg' : '') + '">' + M(net) + '</b>' + UI.spark(S.netHist) + '<div class="tiles four">' + [['Cash', S.cash], ['Investments', F.invVal(S)], ['Property', F.assetVal(S)], ['Debt', -F.debt(S)]].map(x => '<div><b class="' + (x[1] < 0 ? 'neg' : '') + '">' + SH(x[1]) + '</b><span>' + x[0] + '</span></div>').join('') + '</div>' + (S.biz.length ? kv('Businesses', SH(F.bizVal(S))) : '') + kv('Credit score', S.credit + ' · ' + F.tier(S)[1])) +
        (l ? card('Last year', '<h4>Money in</h4>' + (lines(l.inc) || empty('Nothing came in.')) + '<h4>Money out</h4>' + (lines(l.exp) || empty('Nothing went out.')) + kv('Left over', '<span class="' + (l.net < 0 ? 'neg' : 'pos') + '">' + M(l.net) + '</span>')) : '') +
        (S.age >= 18 ? card('Lifestyle', UI.chips('fin.life', [], [[0, 'Frugal'], [1, 'Comfortable'], [2, 'Lavish']], S.life) + note('Lavish living makes me happier and costs real money every year.')) : '');
    }
    if (tab === 'bank') {
      const loans = S.loans.map(l => row(h(l.name), M(l.bal) + ' owed · ' + pct(l.rate) + ' interest', btn('Pay', 'fin.repay', [l.id, '@n:amt'], { cls: 'sm' }))).join('');
      return tabs + creditCard(S) + card('Loans', (loans || empty('I owe nothing.')) + '<hr>' + UI.input('amt', 'Amount, e.g. 5000 or 20k') + kv('The bank will lend up to', M(F.maxLoan(S))) + btns([btn('Take a personal loan', 'fin.loan', ['@n:amt'], { dis: S.age < 18 })]) + note('Type an amount, then take a loan or pay one down. Leave it blank and Pay clears as much as I can afford.')) +
        card('Bankruptcy', '<p class="mute small">Wipes most debts, takes most of what I own and sets my credit score to 300.</p>' + btns([btn('Declare bankruptcy', 'fin.bankrupt', [], { confirm: 1, cls: 'danger', dis: F.debt(S) < 1000 })]));
    }
    return tabs + (S.age < 16 ? card('', empty('Investing opens at 16.')) : card('Amount', UI.input('amt', 'Amount, e.g. 5000 or 20k') + kv('Cash available', M(S.cash))) + Object.keys(F.KINDS).map(k => { const m = F.KINDS[k]; return card(m[0], kv('Holding', M(S.inv[k])) + (S.invLast && S.invLast[k] != null ? kv('Market last year', '<span class="' + (S.invLast[k] >= 0 ? 'pos' : 'neg') + '">' + (S.invLast[k] >= 0 ? '+' : '') + S.invLast[k] + '%</span>' + (k === 'crypto' && S.mkt ? ' · ' + (S.mkt.bull ? 'bull market' : 'bear market') : '')) : '') + '<p class="mute small">' + m[1] + ' · about ' + Math.round(m[2] * 100) + '% a year on average</p>' + btns([btn('Buy', 'fin.invest', [k, '@n:amt'], { cls: 'primary' }), btn('Sell', 'fin.sell', [k, '@n:amt']), btn('Sell all', 'fin.sell', [k, 0], { dis: !S.inv[k] })])); }).join(''));
  });

  /* ================= ASSETS ================= */
  const TYPES = [['all', 'All'], ['house', 'Homes'], ['vacation', 'Getaways'], ['car', 'Vehicles'], ['jewelry', 'Jewelry'], ['boat', 'Boats'], ['aircraft', 'Aircraft']];
  T('assets', 'Assets', S => {
    const tab = tabOf('assets', 'owned'), tabs = UI.tabs('assets', [['owned', 'Owned'], ['market', 'Marketplace'], ['home', 'Housing'], ['biz', 'Businesses']], tab);
    if (tab === 'owned') return tabs + (S.assets.length ? '<div class="items">' + S.assets.map(a => { const l = S.loans.find(x => x.id === a.loan); return '<article class="item"><div class="art">' + L.art.item(a.art) + '</div><div class="it"><h4>' + h(a.name) + (a.home ? ' ' + pill('Home', 'good') : '') + '</h4>' + kv('Value', M(a.value)) + (a.up ? kv('Upkeep', M(a.price * a.up) + ' a year') : '') + (l ? kv('Loan', M(l.bal)) : '') + (a.type === 'jewelry' ? '' : bar('Condition', a.cond, a.cond < 40 ? '#f87171' : '#4ade80')) + btns([a.cond < 96 && a.type !== 'jewelry' ? btn('Repair · ' + M(L.prop.fixCost(a)), 'prop.repair', [a.uid], { cls: 'sm' }) : '', a.type === 'house' && !a.home ? btn('Move in', 'prop.home', [a.uid], { cls: 'sm' }) : '', btn('Sell', 'prop.sell', [a.uid], { cls: 'sm danger', confirm: 1 })]) + '</div></article>'; }).join('') + '</div>' : card('', empty('I do not own anything yet. The marketplace is one tab over.')));
    if (tab === 'market') {
      const f = UI.inp.mkt || 'all';
      return tabs + UI.pick('mkt', TYPES, f) + (S.age < 18 ? note('Buying opens at 18.') : '') + '<div class="items">' + D.items.filter(i => f === 'all' || i.type === f).map(i => { const t = L.prop.terms(S, i); return '<article class="item"><div class="art">' + L.art.item(i.art) + '</div><div class="it"><h4>' + h(i.name) + '</h4><p class="mute small">' + h(i.blurb) + '</p>' + kv('Price', M(i.price)) + (i.up ? kv('Upkeep', M(i.price * i.up) + ' a year') : '') + kv('Value trend', (i.appr >= 0 ? '+' : '') + (i.appr * 100).toFixed(1) + '% a year') + btns([btn('Buy', 'prop.buy', [i.id, 'cash'], { cls: 'sm primary', dis: S.age < 18 }), i.price >= 15000 ? btn(t.ok ? 'Finance · ' + Math.round(t.down * 100) + '% down · ' + pct(t.rate) : 'Finance denied', 'prop.buy', [i.id, 'loan'], { cls: 'sm', dis: !t.ok }) : '']) + '</div></article>'; }).join('') + '</div>';
    }
    if (tab === 'home') {
      const cur = S.home.type === 'own' ? 'I own my home.' : S.home.type === 'rent' ? 'I rent a ' + (D.rent.find(r => r.id === S.home.tier) || D.rent[0]).name.toLowerCase() + '.' : 'I live with my family.';
      return tabs + card('Where I live', '<p><b>' + cur + '</b></p>') + card('Rent a place', D.rent.map(r => row(r.name, M(r.cost * L.col(S)) + ' a year', btn(S.home.tier === r.id && S.home.type === 'rent' ? 'Living here' : 'Rent', 'prop.rent', [r.id], { cls: 'sm', dis: S.age < 18 || (S.home.type === 'rent' && S.home.tier === r.id) }))).join('') + btns([btn('Move back in with family', 'prop.family', [], { dis: S.home.type === 'family' || S.age < 18 })]));
    }
    const sel = L.biz.type(UI.inp.btype) || D.biz[0], c = Math.round(sel.cost * L.col(S)), can = F.can(S, 'business');
    return tabs + (S.biz.length ? S.biz.map(b => bizCard(S, b)).join('') : card('', empty('I do not own a business yet.'))) +
      card('Start a business', UI.pick('btype', D.biz.map(t => [t.id, t.name]), sel.id) + kv('Startup cost', M(c)) + kv('Typical revenue', M(sel.rev * L.wage(S)) + ' a year') + kv('Typical margin', Math.round(sel.margin * 100) + '%') + UI.input('bname', 'Business name', true) + btns([btn('Launch with cash', 'biz.start', [sel.id, '@s:bname', 'cash'], { cls: 'primary', dis: S.age < 18 }), btn(can ? 'Launch with a loan · ' + Math.round(F.down(S, 'business') * 100) + '% down · ' + pct(F.rate(S, 'business')) : 'Loan denied · credit ' + S.credit, 'biz.start', [sel.id, '@s:bname', 'loan'], { dis: S.age < 18 || !can })]) + (S.age >= 18 ? note('At my credit score the bank will lend up to ' + M(F.bizCap(S)) + ' for a business.') : ''));
  });

  /* ================= CRIME ================= */
  T('crime', 'Crime', S => {
    const c = S.crime, pr = S.prison; let s = '';
    if (pr) {
      const j = (label, k, o) => btn(label, 'jail.' + k, [], Object.assign({ dis: !!S.used['pr' + k.charAt(0)] }, o || {}));
      s += card(pr.juv ? 'Juvenile detention' : 'Prison', kv('Sentence', U.plural(pr.years, 'year')) + kv('Served', U.plural(pr.served, 'year')) + bar('Time served', pr.served / Math.max(1, pr.years) * 100, '#f87171', pr.served + ' of ' + pr.years) + kv('Good behavior', pr.good)) + card('This year inside', btns([j('Work out', 'workout'), j('Study', 'study'), j('Keep my head down', 'behave'), j('Prison job', 'job'), j('Apply for parole', 'parole', { dis: pr.juv || !!S.used.prp }), j('Attempt escape', 'escape', { confirm: 1, cls: 'danger' })]) + note('Good behavior shortens the sentence. A failed escape adds two years.'));
    } else {
      const heat = c.heat < 2 ? 'Cold' : c.heat < 6 ? 'Warm' : c.heat < 12 ? 'Hot' : 'Burning', ov = L.crime.overall(S);
      s += card('Status', bar('Police heat · ' + heat, Math.min(100, c.heat * 6), '#f87171', c.heat.toFixed(1)) + bar('Street skill · ' + L.crime.rank(ov), ov * 100, '#a78bfa') + kv('Convictions', c.record.filter(r => r.convicted).length) + kv('Total take', M(c.loot)) + note('Practice makes a crime safer: better odds, and less chance of being seen.'));
      s += S.age < 10 ? card('', empty('I am far too young for any of this.')) : card('Crimes', D.crimes.filter(k => !k.hidden).map(k => { const o = L.crime.odds(S, k), ok = S.age >= k.min && !(k.need && Object.keys(k.need).some(x => S.st[x] < k.need[x])), done = S.used['cr' + k.id], r = D.sentence[k.sev]; return row(k.name + ' ' + pill(L.crime.rank(o.sk)), '<span class="mini wide"><i style="width:' + Math.round(o.sk * 100) + '%"></i></span>' + (ok ? Math.round(o.succ * 100) + '% success · ' + Math.round(o.det * 100) + '% seen · ' + SH(k.earn[0]) + ' to ' + SH(k.earn[1]) + ' · ' + (r[1] ? r[0] + ' to ' + r[1] + ' yrs' : 'fine') : S.age < k.min ? 'Age ' + k.min + '+' : 'Needs smarts ' + k.need.smarts + '+'), btn(done ? 'Tried' : 'Attempt', 'crime.do', [k.id], { cls: 'sm danger', dis: !ok || !!done, confirm: 1 })); }).join(''));
    }
    return s + card('Record', c.record.length ? '<ul class="plain">' + c.record.slice().reverse().map(r => '<li>Age ' + r.a + ': ' + h(r.crime) + ' <span class="mute">' + (r.convicted ? (r.yrs ? U.plural(r.yrs, 'year') : 'convicted') : 'acquitted') + '</span></li>').join('') + '</ul>' : empty('A clean record.'));
  });

  /* ================= HEALTH ================= */
  T('health', 'Health', S => {
    const st = S.st, cv = L.health.cover(S);
    const conds = S.cond.filter(c => c.dx).map(c => { const d = D.cond[c.id]; return row(d.name, 'Since age ' + c.since + (c.treated === S.age ? ' · being treated' : ''), d.temp && c.id !== 'injury' ? '' : btn('Treat · ' + cost(L.health.bill(S, c.id)), 'health.treat', [c.id], { cls: 'sm', dis: c.treated === S.age })); }).join('');
    const act = (label, sub, name, key) => row(label, sub, btn(S.used[key] ? 'Done' : 'Do it', name, [], { cls: 'sm', dis: !!S.used[key] }));
    return card('Condition', bar('Health', st.health, '#4ade80') + bar('Fitness', st.fit, '#60a5fa') + bar('Stress', st.stress, '#f87171') + bar('Dependence', S.addict, '#fb923c')) + card('Conditions', conds || empty('Nothing diagnosed.')) +
      card('Care', act('Doctor checkup', 'Finds hidden problems early · insurance covers ' + Math.round(cv * 100) + '%', 'health.doctor', 'doc') + act('Therapy', 'Cuts stress, helps with depression and anxiety', 'health.therapy', 'ther') + act('Rehab', cost(L.price(S, 8000)) + ' · breaks dependence', 'health.rehab', 'rehab') + (S.age >= 18 ? act('Cosmetic surgery', M(16000 * L.col(S)) + ' · looks up, small risk it goes wrong', 'health.surgery', 'surg') : '')) +
      card('Exercise', act('Join a gym', cost(L.price(S, 600)) + ' · fitness and looks', 'health.gym', 'gym') + act('Go running', 'Free · fitness, less stress', 'health.run', 'run')) +
      card('Habits', '<p class="mute small">Diet</p>' + UI.chips('health.diet', [], [[0, 'Fast food'], [1, 'Normal'], [2, 'Healthy']], S.hab.diet) + '<p class="mute small sp">Smoking</p>' + UI.chips('health.habit', ['smoke'], [[0, 'None'], [1, 'Some'], [2, 'A lot']], S.hab.smoke) + '<p class="mute small sp">Drinking</p>' + UI.chips('health.habit', ['drink'], [[0, 'None'], [1, 'Social'], [2, 'Heavy']], S.hab.drink));
  });

  /* ================= FAME ================= */
  T('fame', 'Fame', S => {
    const f = S.fame; if (S.age < 13 && !f.followers) return card('', empty('I can start building a following at 13.'));
    return card('My profile', '<b class="num">' + U.num(f.followers) + '</b><p class="mute">followers · ' + L.fame.tier(f.followers) + '</p>' + bar('Public image', f.image, '#f472b6') + kv('Peak followers', U.num(f.peak))) +
      card('Grow', btns([f.acct ? btn('Post all year', 'fame.post', [], { dis: !!S.used.post }) : btn('Start an account', 'fame.start', []), btn('Meet fans', 'fame.fans', [], { dis: !!S.used.fans }), btn('Pitch sponsors', 'fame.sponsor', [], { dis: !!S.used.spon }), btn('Hire a publicist', 'fame.pr', [], { dis: !!S.used.pr })]) + note('Sponsors want 5,000 followers. Acting, modeling, politics, music, fighting and the NBA all build a following too.')) +
      card('Brand deals', f.deals.length ? f.deals.map(d => kv(U.cap(d.name), M(d.val) + ' a year · ' + U.plural(d.yrs, 'yr') + ' left')).join('') : empty('No deals right now.'));
  });

  /* one business: the three building blocks (product, supplier, factories) and day-to-day running */
  function bizCard(S, b) {
    const B = L.biz, t = B.type(b.type); B.fix(b); const q = B.qual(b), cap = B.cap(b), stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
    const step = (done, label) => '<span class="pill' + (done ? ' good' : '') + '">' + (done ? '✓ ' : '') + label + '</span>';
    const sup = b.sup ? kv('Supplier', h(b.sup.name)) + kv('Supplier price', Math.round(b.sup.cost * 100) + '% of market') + kv('Supplier reliability', Math.round(b.sup.rel * 100) + '%' + (b.fac ? ' · factories cover me' : '')) : note('No supplier yet. Without one the shelves are half empty and revenue is cut in half.', 'bad');
    const offers = (b.offers || []).length ? '<h4>Supplier offers</h4>' + b.offers.map((o, i) => row(h(o.name), 'Price ' + Math.round(o.cost * 100) + '% · quality ' + (o.qual >= 0 ? '+' : '') + o.qual + ' · reliability ' + Math.round(o.rel * 100) + '%', btn('Sign', 'biz.supplier', [b.uid, i], { cls: 'sm primary' }))).join('') : '';
    return card(h(b.name), '<div class="btns">' + step(b.res > 0, 'Product') + step(!!b.sup, 'Supplier') + step(b.fac > 0, 'Factory') + '</div>' +
      kv('Type', t.name) + kv('Revenue last year', M(b.rev)) + kv('Profit last year', '<span class="' + (b.profit < 0 ? 'neg' : 'pos') + '">' + M(b.profit) + '</span>') + kv('Value', M(b.value)) + bar('Product quality', q, '#5fd4c4') + bar('Reputation', b.rep, '#a78bfa') +
      '<h4>Product research</h4>' + kv('Product level', stars(b.res)) + (b.res < 5 ? btns([btn(S.used['rs' + b.uid] ? 'Researched this year' : 'Research · ' + SH(B.resCost(S, b)) + ' · ' + B.resChance(S, b) + '% success', 'biz.research', [b.uid], { cls: 'sm' + (b.res ? '' : ' primary'), dis: !!S.used['rs' + b.uid] })]) : '') +
      '<h4>Supply chain</h4>' + sup + btns([btn(S.used['sc' + b.uid] ? 'Searched this year' : 'Find suppliers · ' + SH(B.scoutCost(S, b)), 'biz.scout', [b.uid], { cls: 'sm' + (b.sup ? '' : ' primary'), dis: !!S.used['sc' + b.uid] })]) + offers +
      '<h4>Factories</h4>' + kv('Factories', b.fac + ' of 5') + kv('Capacity', b.locs + ' of ' + cap + ' locations' + (b.locs > cap ? ' · over capacity' : '')) + (b.fac < 5 ? btns([btn('Buy a factory · ' + SH(B.facCost(S, b)), 'biz.factory', [b.uid], { cls: 'sm', dis: b.res < 1 })]) : '') +
      '<h4>My pay</h4>' + kv('Pay plan', b.draw == null ? 'Take all profit' : M(b.draw) + ' a year') + (b.draw != null ? kv('Company bank', M(b.bank || 0)) + (b.paid != null ? kv('Paid me last year', M(b.paid)) : '') : '') + UI.input('bpay' + b.uid, 'Yearly salary, e.g. 80k') + btns([btn('Set my salary', 'biz.pay', [b.uid, '@n:bpay' + b.uid], { cls: 'sm primary' }), btn('Take all profit', 'biz.pay', [b.uid, 'all'], { cls: 'sm', dis: b.draw == null })]) + note('Money I leave in the company builds its bank, adds to its value and slowly lifts its reputation. Losses come out of the bank first. Switching back to all profit pays the bank out to me.') +
      '<h4>Running it</h4>' + kv('Locations', b.locs) + kv('Staff', b.emp + ' (needs ' + t.emp * b.locs + ')') + btns([btn('Hire', 'biz.hire', [b.uid], { cls: 'sm' }), btn('Cut staff', 'biz.cut', [b.uid], { cls: 'sm' }), btn('Marketing', 'biz.market', [b.uid], { cls: 'sm', dis: !!S.used['mk' + b.uid] }), btn('New location · ' + SH(L.biz.expandCost(S, b)), 'biz.expand', [b.uid], { cls: 'sm' }), btn('Sell', 'biz.sell', [b.uid], { cls: 'sm danger', confirm: 1 })]) +
      note('Better research and suppliers raise quality and margins. Factories make my own goods: bigger margins, no missed deliveries, and room for 4 more locations each.'));
  }

  /* ================= SPECIAL CAREERS ================= */
  const status = (S, id) => { const p = S.paths[id], k = PT.check(S, id); if (id === 'biz') return S.biz.length ? L.biz.tier(S) : 'Start a business to begin'; if (p && p.on) return 'Active · ' + (id === 'dealer' ? PT.dealerRanks[p.rank] : id === 'mafia' ? PT.mafiaTier(p) : id === 'ufc' ? PT.ufcRanks[p.rank] + ' · ' + p.w + '-' + p.l : PT.musicRanks[p.rank]); return k.ok ? 'Available' : 'Locked · ' + k.why[0]; };
  const VIEW = {
    dealer(S) {
      const p = PT.st(S, 'dealer'), k = PT.check(S, 'dealer');
      if (!p.on) return card('Drug dealer', '<p>Move product on the street. The money is fast and the heat is constant. An arrest means court, seized cash and prison.</p>' + kv('Chance a crew trusts me', k.chance + '%') + (k.ok ? '' : note(h(k.why[0]), 'bad')) + btns([btn('Start dealing', 'path.join', ['dealer'], { cls: 'danger', dis: !k.ok || !!S.used.joindealer, confirm: 1 })]));
      const DL = L.deal; DL.get(S); const last = p.last, K = ['weed', 'meth', 'coke'], held = DL.held(p), cap = DL.cap(p), lay = !!S.used.dlay;
      const tile = (a, b) => '<div><b>' + a + '</b><span>' + b + '</span></div>';
      let o = card(PT.dealerRanks[p.rank], '<div class="tiles">' + tile(SH(p.dirty), 'Dirty money') + tile(Math.round(p.rep), 'Street rep') + tile(S.crime.heat.toFixed(1), 'Police heat') + tile(p.turf.length, 'Territories') + '</div>' +
        bar('Rank', (p.rank + 1) * 20, '#a78bfa', (p.rank + 1) + ' of 5') + (p.rank < 4 ? note('Next rank at about ' + SH(DL.RANKS[p.rank + 1] * L.col(S)) + ' profit in a year.') : '') +
        (last ? '<h4>Last year</h4>' + kv('Bundles sold', last.units) + kv('Street sales', M(last.rev)) + kv('Crew pay', M(last.wages)) + kv('Profit', '<span class="' + (last.profit < 0 ? 'neg' : 'pos') + '">' + M(last.profit) + '</span>') : note('Buy product, then age up to sell it.')) + kv('Lifetime profit', M(p.earned)) + (p.owe ? kv('Owed to ' + h(p.oweTo || 'my connect'), '<span class="neg">' + M(p.owe) + ' due next year</span>') : ''));
      // product table
      o += card('Product', kv('Stash', held + ' of ' + cap + ' bundles') + kv('I can sell', DL.sellCap(p) + ' bundles a year') + K.map(k => {
        const d = DL.P[k], su = p.sups[k], lock = p.rank < d.rank, dem = DL.demand(S, p, k), left = su ? su.cap - (S.used['db' + k] || 0) : 0;
        return '<div class="prod"><div class="prod-h"><b>' + d.name + '</b>' + (lock ? '<span class="pill">Unlocks at ' + PT.dealerRanks[d.rank] + '</span>' : '<span class="pill' + (p.inv[k] ? ' good' : '') + '">' + p.inv[k] + ' in stash</span>') + '</div>' +
          (lock ? '' : (su ? kv('Connect', h(su.name) + ' · ' + Math.round(su.rel * 100) + '% reliable · ' + (su.sting < .04 ? 'solid' : su.sting < .08 ? 'uneasy' : '<span class="neg">feels off</span>')) + kv('Buy at', M(DL.whole(S, p, k)) + ' · ' + left + ' left this year') : note('No ' + d.name.toLowerCase() + ' connect.', 'bad')) +
            kv('Sell at', M(DL.street(S, p, k)) + ' · demand ' + dem + ' a year') + UI.chips('deal.price', [k], DL.PRICE.map((x, i) => [i, x[0]]), p.price[k]) +
            '<div class="btns">' + (su ? UI.input('dq' + k, 'Bundles') + btn('Buy', 'deal.buy', [k, '@n:dq' + k], { cls: 'sm primary', dis: left <= 0 }) + btn('Fill to demand', 'deal.buy', [k, Math.max(0, dem - p.inv[k])], { cls: 'sm', dis: left <= 0 || dem <= p.inv[k] }) : '') + btn(su ? 'New connect' : 'Find a connect · ' + SH(d.whole * 5 * L.col(S)), 'deal.find', [k], { cls: 'sm' + (su ? '' : ' primary'), dis: !!S.used['dfind' + k] }) + '</div>') + '</div>';
      }).join('') + '<h4>Cutting the product</h4>' + UI.chips('deal.cut', [], DL.CUT.map((x, i) => [i, x[0]]), p.cut) + note('Stretching it turns each bundle into more to sell, but street rep drops every year. Cheap prices pull more customers. Premium pays more per bundle but fewer people buy.'));
      // crew
      o += card('Crew · ' + M(DL.wages(S, p)) + ' a year', Object.keys(DL.CREW).map(k => { const c = DL.CREW[k]; return row(c.name + ' · ' + p.crew[k], h(c.desc) + ' · ' + SH(c.wage * L.col(S)) + ' a year each', btn('Hire', 'deal.hire', [k], { cls: 'sm', dis: k === 'lt' && p.rank < 2 }) + (k !== 'lt' ? btn('Hire 10', 'deal.hireN', [k, 10], { cls: 'sm' }) : '') + btn('Let go', 'deal.fire', [k], { cls: 'sm', dis: !p.crew[k] })); }).join('') +
        (p.turf.length > 3 && p.crew.lt < Math.ceil(p.turf.length / 3) - 1 ? note('Too few lieutenants for this much territory. Sales are slipping.', 'bad') : '') + note('Crew is paid from dirty money first.'));
      // territory
      const maxT = DL.maxTurf(p);
      o += card('Territory · ' + p.turf.length + ' of ' + maxT, DL.TURF.map((t, i) => { const mine = p.turf.find(x => x.i === i); return row(t[0], 'Demand ' + t[1] + '× · police ' + t[2] + '×' + (mine && mine.rival ? ' · <span class="neg">rival crew here</span>' : ''), mine ? (mine.rival ? btn('Push them out', 'deal.clear', [i], { cls: 'sm', dis: !!S.used.dclear }) : '') + btn('Give up', 'deal.drop', [i], { cls: 'sm', confirm: 1, dis: p.turf.length <= 1 }) : p.rank < DL.turfRank(i) ? '<span class="pill">' + PT.dealerRanks[DL.turfRank(i)] + '</span>' : btn('Move in · ' + SH(DL.takeCost(S, p, i)), 'deal.take', [i], { cls: 'sm', dis: (S.used.dtake || 0) >= 1 + p.rank || p.turf.length >= maxT }), mine ? '' : 'dim'); }).join('') + note('Bigger areas sell more but have more police. Muscle wins turf fights and keeps rivals out.'));
      // stash and money
      o += card('Stash houses and money', kv('Stash houses', p.stash + ' of ' + DL.MAXSTASH) + kv('Storage', cap + ' bundles') + btns([btn('Buy a stash house · ' + SH(DL.stashCost(S, p)), 'deal.stash', [1], { cls: 'sm', dis: p.stash >= DL.MAXSTASH }), btn('Buy 5', 'deal.stash', [5], { cls: 'sm', dis: p.stash >= DL.MAXSTASH })]) + note('A raid only hits one stash house, so spreading product out protects it.') +
        '<h4>Launder dirty money</h4>' + kv('Dirty money', M(p.dirty)) + kv('Fee', Math.round(DL.fee(S) * 100) + '%' + (S.biz.length ? ' (through my businesses)' : ' (owning a business drops it to 12%)')) + kv('Can clean this year', M(Math.max(0, DL.laundry(S) - (S.used.dlaund || 0)))) + '<div class="btns">' + UI.input('dlaund', 'Amount, e.g. 50k') + btn('Clean it', 'deal.launder', ['@n:dlaund'], { cls: 'sm primary', dis: !p.dirty }) + '</div>' + note('Dirty money can be seized in a raid. Holding a lot of it draws attention.'));
      // heat
      o += card('Heat', '<p>' + (lay ? 'I am laying low this year.' : 'Keep my head down until the year is over.') + '</p>' + btns([btn(lay ? 'Laying low' : 'Lay low this year', 'deal.laylow', [], { cls: 'primary', dis: lay }), btn('Bribe a cop · ' + SH(4000 * (p.rank + 1) * L.col(S)), 'deal.bribe', [], { dis: !!S.used.dbr }), btn('Get out of the game', 'path.quit', ['dealer'], { confirm: 1 })]) + note('Laying low sells only a third as much, halves heat and cuts my arrest risk by about two thirds. Lieutenants keep heat off me too.'));
      return o;
    },
    mafia(S) {
      const p = PT.st(S, 'mafia'), k = PT.check(S, 'mafia'), lg = S.legacy && S.legacy.mafia;
      if (!p.on) return (lg ? card('The family business', '<p>' + h(S.legacy.from) + ' left behind a crime family: ' + lg.crew + ' soldiers and ' + Math.round(lg.respect) + ' respect. I can take the chair at 21.</p>') : '') + card('Mafia owner', '<p>Found a crime family and run crooked businesses: a cannabis operation, a cocaine network and black-market arms. Big money, constant heat, raids and seizures.</p>' + (k.ok ? '' : note(h(k.why[0]), 'bad')) + kv('Seed money', lg ? 'None, it is inherited' : M(100000 * L.col(S))) + btns([btn(lg ? 'Take over the family' : 'Found a crime family', 'path.join', ['mafia'], { cls: 'danger', dis: !k.ok, confirm: 1 })]));
      return card(PT.mafiaTier(p), bar('Respect', p.respect, '#a78bfa') + kv('Soldiers', p.crew) + kv('Turf taken', p.turf) + kv('Crew wages', M(PT.wages(S)) + ' a year') + kv('Police heat', S.crime.heat.toFixed(1)) + kv('Legit fronts', PT.fronts(S) + ' · heat cut ' + Math.round((1 - PT.heatCut(S)) * 100) + '%') + kv('Lifetime profit', M(p.earned))) + '<h3 class="sec">Crooked businesses</h3>' +
        Object.keys(PT.rackets).map(id => { const r = PT.rackets[id], lv = p.rackets[id], need = r.need(p); return card(r.name, bar('Size', lv * 20, '#fb923c', lv + ' of 5') + kv('Revenue', lv ? M(PT.racketRev(S, id)) + ' a year' : '—') + kv('Raid risk', lv ? Math.round(Math.min(.55, r.raid * lv) * PT.heatCut(S) * 100) + '% a year' : '—') + (need ? note(h(need), 'bad') : '') + btns([btn((lv ? 'Expand' : 'Set up') + ' · ' + SH(PT.upCost(S, id)), 'path.do', ['mafia', 'racket', id], { cls: 'primary', dis: lv >= 5 || !!need || !!S.prison })])); }).join('') +
        card('Running the family', btns([btn('Recruit soldiers · ' + M(4000 * L.col(S)), 'path.do', ['mafia', 'recruit']), btn('Bribe officials', 'path.do', ['mafia', 'bribe'], { dis: !!S.used.mbr }), btn('Hold a sit-down', 'path.do', ['mafia', 'sitdown'], { dis: !!S.used.msd }), btn('Move on a rival crew', 'path.do', ['mafia', 'rival'], { cls: 'danger', dis: !!S.used.mhit, confirm: 1 }), btn('Dissolve the family', 'path.quit', ['mafia'], { confirm: 1 })]) + note('Every racket needs about two and a half soldiers per level. Legitimate businesses I own work as fronts and cut the heat.'));
    },
    ufc(S) {
      const p = PT.st(S, 'ufc'), k = PT.check(S, 'ufc');
      if (!p.on) return card('UFC fighter', (p.retired ? '<p>I retired at ' + p.w + '-' + p.l + '.</p>' : '<p>Turn pro, train in camps and fight toward a title. Knockouts wear down the chin, and injuries are part of the job.</p>' + kv('Chance a gym signs me', k.chance + '%')) + k.why.map(w => note(h(w), 'bad')).join('') + (p.retired ? '' : btns([btn('Turn pro', 'path.join', ['ufc'], { cls: 'primary', dis: !k.ok || !!S.used.joinufc })])));
      const title = p.rank === 3 && p.streak >= 2, pw = PT.ufcPower(S, p), win = U.clamp(.5 + (pw - PT.ufcOpp(p) - (title ? 6 : 0)) / 70, .08, .92);
      return card(PT.ufcRanks[p.rank], kv('Record', p.w + '-' + p.l + ' · ' + U.plural(p.ko, 'knockout')) + kv('Titles', p.belts) + kv('Win streak', p.streak) + bar('Skill', p.skill, '#60a5fa') + bar('Chin', p.chin, '#f87171') + kv('Career purses', M(p.earned))) + card(title ? 'Title fight' : 'Next fight', kv('My chance', Math.round(win * 100) + '%') + kv('Typical purse', M(PT.ufcPurse[p.rank] * (title ? 1.6 : 1) * Math.sqrt(L.wage(S)))) + btns([btn('Training camp · ' + M(2500 * (p.rank + 1) * L.col(S)), 'path.do', ['ufc', 'camp'], { dis: !!S.used.ucamp }), btn('Take a fight · ' + (2 - (S.used.ufights || 0)) + ' left', 'path.do', ['ufc', 'fight'], { cls: 'primary', dis: (S.used.ufights || 0) >= 2 }), btn('Retire', 'path.quit', ['ufc'], { confirm: 1 })]) + note('Three wins in a row moves me up a division. A camp before a fight gives a small edge.'));
    },
    music(S) {
      const p = PT.st(S, 'music'), k = PT.check(S, 'music'), genre = UI.inp.genre || 'Pop';
      if (!p.on) return card('Music artist', '<p>Write songs, play shows, record albums and tour. One hit can change everything.</p>' + k.why.map(w => note(h(w), 'bad')).join('') + '<p class="mute small">Genre</p>' + UI.pick('genre', PT.genres.map(g => [g, g]), genre) + btns([btn('Start making music', 'path.join', ['music', genre], { cls: 'primary', dis: !k.ok })])) + (S.legacy && S.legacy.royalties ? card('Family royalties', '<p>My family catalog pays about ' + M(S.legacy.royalties) + ' a year, fading over time.</p>') : '');
      const COL = { write: '#f59e0b', vocals: '#f472b6', prod: '#38bdf8', stage: '#a78bfa' }, tc = PT.trainCost(S, p);
      return card(PT.musicRanks[p.rank], kv('Genre', h(p.genre)) + kv('Songs in the vault', p.songs) + kv('Albums', p.albums) + kv('Hits', p.hits) + kv('Record deal', p.label ? 'Signed' : 'Independent') + kv('Followers', U.num(S.fame.followers)) + kv('Career earnings', M(p.earned))) +
        card('Skills · song quality ' + PT.musicQ(p), Object.keys(PT.musicSkills).map(s => '<div class="skill">' + bar(PT.musicSkills[s][0], p.sk[s], COL[s]) + btn(S.used['mtr' + s] ? 'Done' : PT.musicSkills[s][1] + ' · ' + cost(tc), 'path.do', ['music', 'train', s], { cls: 'sm', dis: !!S.used['mtr' + s] }) + '</div>').join('') + note('Song quality drives hit albums. Songwriting adds songs per session. Stage presence pays at shows and on tour.')) +
        card('Career moves', btns([btn('Write songs', 'path.do', ['music', 'write'], { dis: !!S.used.mwr }), btn('Play shows', 'path.do', ['music', 'gig'], { dis: !!S.used.mgig }), btn('Record an album · 8 songs', 'path.do', ['music', 'album'], { cls: 'primary', dis: !!S.used.malb || p.songs < 8 }), btn('Go on tour', 'path.do', ['music', 'tour'], { dis: !!S.used.mtour || p.rank < 1 }), btn('Sign with a label', 'path.do', ['music', 'label'], { dis: p.label || p.rank < 1 }), btn('Step away', 'path.quit', ['music'], { confirm: 1 })])) + card('Genre', UI.chips('path.do', ['music', 'genre'], PT.genres.map(g => [g, g]), p.genre));
    },
    biz(S) {
      if (!S.biz.length) return card('Business owner', '<p>Own companies, hire staff, open new locations and raise money from investors.</p>' + btns([UI.go('Start one in Assets', 'assets', { cls: 'primary', tab: 'biz' })]));
      const profit = U.sum(S.biz.map(b => b.profit));
      return card(L.biz.tier(S), kv('Companies', S.biz.length) + kv('Combined value', M(U.sum(S.biz.map(b => b.value)))) + kv('Profit last year', '<span class="' + (profit < 0 ? 'neg' : 'pos') + '">' + M(profit) + '</span>') + kv('Staff', U.sum(S.biz.map(b => b.emp))) + kv('Investors hold', Math.round((S.bizEq || 0) * 100) + '%') + kv('Raised so far', M(S.bizRaised || 0))) + card('Grow', btns([btn('Industry summit · ' + cost(L.price(S, 5000)), 'biz.summit', [], { dis: !!S.used.summit }), btn('Pitch investors', 'biz.pitch', [], { cls: 'primary', dis: !!S.used.pitch || (S.bizEq || 0) >= .5 }), btn('Buy out investors', 'biz.buyback', [], { dis: !(S.bizEq > 0) }), UI.go('Start another company', 'assets', { tab: 'biz' })]) + note('Investors pay a quarter of the combined value for 10% of future profits, up to half the company.')) + S.biz.map(b => bizCard(S, b)).join('');
    },
    pol(S) {
      const PO = L.pol, p = PO.get(S), c = p.camp, o = p.office ? PO.OFF[p.office] : null;
      let out = '';
      if (o) out += card(h(PO.title(S)), bar('Approval rating', p.approval, p.approval >= 50 ? '#5ee6a0' : p.approval >= 30 ? '#ffc857' : '#ff7a85', Math.round(p.approval) + '%') + kv('Years left in term', p.term || 'Final year') + kv('Salary', M(o.pay * L.wage(S)) + ' a year') + kv('Scandals', p.scandals) +
        '<h4>Big policy push · once a year</h4><div class="btns">' + Object.keys(PO.POLICY).map(k => btn(PO.POLICY[k][0], 'pol.policy', [k], { cls: 'sm', dis: !!S.used.ppol })).join('') + '</div>' +
        (p.office === 3 ? '<h4>Presidential powers · each once a year</h4><div class="btns">' + Object.keys(PO.PRES).filter(k => !PO.PRES[k].need || PO.PRES[k].need(S)).map(k => { const a = PO.PRES[k], cd = a.once && p.cool && p.cool[k] && S.age - p.cool[k] < a.once; return btn(a.name + (cd ? ' · in ' + (a.once - (S.age - p.cool[k])) + ' yrs' : ''), 'pol.pres', [k], { cls: 'sm' + (k === 'pardon' || k === 'selfpardon' ? ' danger' : ''), dis: !!S.used['pr' + k] || !!cd, confirm: k === 'selfpardon' ? 1 : 0 }); }).join('') + '</div>' : '') +
        '<h4>Office</h4>' + btns([btn('Press conference', 'pol.press', [], { cls: 'sm', dis: !!S.used.ppress }), (p.office === 3 ? (p.war ? btn('End the war with ' + h(p.war.foe), 'pol.peace', [], { cls: 'sm primary', confirm: 1 }) : btn('Launch a war', 'pol.war', [], { cls: 'sm danger', confirm: 1 })) : '') + btn('Take a donor bribe', 'pol.bribe', [], { cls: 'sm danger', dis: !!S.used.pbribe, confirm: 1 }), btn('Resign', 'pol.resign', [], { cls: 'sm', confirm: 1 })]) + (p.war ? note('At war with ' + h(p.war.foe) + ' for ' + U.plural(p.war.yrs, 'year') + '. Every year it lasts costs more approval.', 'bad') : '') + note('Approval decides re-election and how far I can climb. Below 15% I can be forced out.' + (p.office === 3 ? ' Launching a war costs 20 to 32 approval right away, and more every year it drags on.' : '')));
      if (c) { const co = PO.OFF[c.office]; out += card('Campaign for ' + co.name.toLowerCase(), kv('Chance of winning', '<b class="' + (PO.odds(S) >= 50 ? 'pos' : 'neg') + '">' + PO.odds(S) + '%</b>') + (c.office === 3 ? kv('Track record bonus', PO.record(S) ? '<span class="pos">+22% · strong mayor and governor approval</span>' : '<span class="mute">Needs over 65% approval as mayor and as governor</span>') : '') + kv('Campaign funds', M(c.funds)) + kv('Election', 'When I age up') + btns([btn('Rally tour', 'pol.rally', [], { cls: 'sm', dis: !!S.used.prally }), btn('Fundraise', 'pol.fund', [], { cls: 'sm', dis: !!S.used.pfund }), btn('Ad blitz · ' + SH(co.fee * 1.5 * L.col(S)), 'pol.ads', [], { cls: 'sm', dis: !!S.used.pads }), btn('Debate', 'pol.debate', [], { cls: 'sm', dis: !!S.used.pdeb }), btn('Drop out', 'pol.drop', [], { cls: 'sm', confirm: 1 })]) + note('Fame, a degree (law is best), charm and smarts all help. Ads spend campaign funds first. A criminal conviction hurts.')); }
      if (!c) out += card(o ? 'Next race' : 'Politician', (o ? '' : '<p>Start as mayor of ' + h(S.id.city) + ', move up to governor, then run for president. Each win needs the office below it first.</p>') + [1, 2, 3].map(i => { const of = PO.OFF[i], why = PO.check(S, i); return row(of.name, 'Age ' + of.age + '+ · filing ' + SH(of.fee * L.col(S)) + ' · pays ' + SH(of.pay * L.wage(S)) + ' a year' + (p.held[i] ? ' · served ' + U.plural(p.held[i], 'term') : '') + (why.length ? '<br><span class="neg">' + h(why[0]) + '</span>' : ''), btn('Run', 'pol.run', [i], { cls: 'sm primary', dis: !!why.length })); }).join('') + (p.rec ? kv('Approval when I left office', [1, 2, 3].filter(i => p.rec[i]).map(i => PO.OFF[i].name + ' ' + p.rec[i] + '%').join(' · ')) : '') + kv('Elections won', p.wins) + kv('Elections lost', p.losses));
      return out;
    },
    nba(S) {
      const n = S.nba, nc = nbaCard(S); if (nc) return nc + (S.edu.sport === 'Basketball' ? '' : '');
      return card('Pro basketball', '<p>Play basketball in middle school, high school or college, build your skill, then enter the NBA draft. Teams make contract offers you can accept, decline or push for more.</p>' + (S.edu.stage && S.edu.stage !== 'elementary' ? btns([UI.go('Join the team in School', 'school', { cls: 'primary' })]) : note(S.age < 11 ? 'School basketball starts in middle school.' : 'I need to be on a school team to get noticed.', 'bad')));
    }
  };
  T('special', 'Special careers', S => specialHTML(S));
  function specialHTML(S) {
    const cur = tabOf('special', '');
    if (UI.xviews && UI.xviews[cur]) return '<button class="link back" data-ui="tab" data-a="special" data-b="">All special careers</button>' + UI.xviews[cur](S);
    if (VIEW[cur]) return '<button class="link back" data-ui="tab" data-a="special" data-b="">All special careers</button>' + VIEW[cur](S);
    const nb = S.nba, nbOn = !!(nb && (nb.on || nb.offer)), nbS = nb && nb.on ? 'Active · ' + (nb.team || 'Free agent') + ' · OVR ' + NB.ovr(S) : nb && nb.retired ? 'Retired' : S.hoops ? 'Skill ' + S.hoops.skill + ' · draft needs 60+' : 'Join a school basketball team to begin';
    const po = S.pol, poOn = !!(po && (po.office || po.camp)), poS = po && po.office ? 'In office · ' + L.pol.title(S) : po && po.camp ? 'Campaigning for ' + L.pol.OFF[po.camp.office].name.toLowerCase() : 'Run for mayor at 25';
    return '<div class="paths">' + (L.xpaths || []).map(x => '<button class="path' + (x.on(S) ? ' on' : '') + '" data-ui="tab" data-a="special" data-b="' + x.id + '"><em>' + x.tag + '</em><b>' + x.name + '</b><small>' + h(x.desc) + '</small><span>' + h(x.status(S)) + '</span></button>').join('') + '<button class="path' + (poOn ? ' on' : '') + '" data-ui="tab" data-a="special" data-b="pol"><em>Power</em><b>Politician</b><small>Mayor, then governor, then president. Fame and a degree help.</small><span>' + h(poS) + '</span></button><button class="path' + (nbOn ? ' on' : '') + '" data-ui="tab" data-a="special" data-b="nba"><em>Sport</em><b>Pro basketball</b><small>Get drafted, negotiate contracts and chase rings.</small><span>' + h(nbS) + '</span></button>' + Object.keys(PT.DEFS).map(id => { const d = PT.DEFS[id], on = PT.on(S, id) || (id === 'biz' && S.biz.length); return '<button class="path' + (on ? ' on' : '') + '" data-ui="tab" data-a="special" data-b="' + id + '"><em>' + d.tag + '</em><b>' + d.name + '</b><small>' + d.blurb + '</small><span>' + h(status(S, id)) + '</span></button>'; }).join('') + '</div>' + note('These run alongside the rest of my life and any regular job. The crime paths raise police heat, and a conviction can take everything.');
  }

  /* ================= LIFE STORY ================= */
  T('story', 'Life story', S => {
    const tab = tabOf('story', 'history'), tabs = UI.tabs('story', [['history', 'Milestones'], ['goals', 'Goals'], ['ach', 'Achievements'], ['line', 'Family line'], ['menu', 'Menu']], tab);
    if (tab === 'history') return tabs + card('', '<div class="me">' + UI.me(S, 'lg') + '<div><h3>' + h(S.id.first + ' ' + S.id.last) + '</h3><p class="mute">Born ' + S.id.by + ' in ' + h(S.id.city) + ' · ' + h(UI.status(S)) + '</p></div></div>' + L.STATS.map(k => bar(L.STAT_NAME[k], S.st[k], 'var(--accent2)')).join('')) + card('Milestones', '<ol class="timeline">' + S.story.slice().reverse().map(e => '<li><b>' + e.a + '</b><span>' + h(e.t) + '</span></li>').join('') + '</ol>');
    if (tab === 'goals') return tabs + goalsCard(S) + card('Passport', LG2().visited(S) ? '<div class="ach-row">' + LG2().TRIPS.filter(t => (S.visited || {})[t.id]).map(t => pill(h(t.name), 'good')).join('') + '</div>' : empty('No trips yet. Travel from Things to do.'));
    if (tab === 'ach') { const m = L.save.meta().ach || {}; return tabs + '<p class="mute small">' + Object.keys(S.ach).length + ' of ' + G.ACH.length + ' this life</p><div class="achs">' + G.ACH.map(a => '<div class="ach' + (S.ach[a.id] != null ? ' on' : m[a.id] ? ' past' : '') + '"><b>' + h(a.name) + '</b><small>' + h(a.desc) + '</small>' + (S.ach[a.id] != null ? '<em>Unlocked at ' + S.ach[a.id] + '</em>' : m[a.id] ? '<em>Unlocked in another life</em>' : '') + '</div>').join('') + '</div>'; }
    if (tab === 'line') return tabs + card('Generations', S.lineage.length ? '<ol class="timeline">' + S.lineage.map(l => '<li><b>' + l.gen + '</b><span>' + h(l.name) + ' · ' + (l.alive ? 'age ' + l.age : 'died at ' + l.age) + ' · ' + SH(l.net) + ' · ' + h(l.job) + '</span></li>').join('') + '<li class="now"><b>' + S.gen + '</b><span>' + h(S.id.first + ' ' + S.id.last) + ' (me, age ' + S.age + ')</span></li></ol>' : empty('I am the first of my line. My children can carry it on.'));
    return tabs + card('Save and load', btns(['<button class="btn" data-ui="saveslot">Save a copy</button>', '<button class="btn" data-ui="loadslot" data-confirm="1">Load the copy</button>']) + note('The game also saves itself after everything I do.')) + card('Start over', btns(['<button class="btn danger" data-ui="restart" data-confirm="1">Abandon this life</button>', '<button class="btn" data-ui="menu">Main menu</button>']));
  });
})();

