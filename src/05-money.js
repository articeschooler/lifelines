/* ===== money: credit, loans, investing, property, business ===== */
(function () {
  const U = L.U, D = L.D, P = L.people;
  const F = L.fin = {};
  F.invVal = S => S.inv.index + S.inv.stocks + S.inv.crypto;
  F.assetVal = S => U.sum(S.assets.map(a => a.value));
  F.bizVal = S => Math.round(U.sum(S.biz.map(b => b.value)) * (1 - (S.bizEq || 0)));
  F.debt = S => U.sum(S.loans.map(l => l.bal));
  F.net = S => Math.round(S.cash + F.invVal(S) + F.assetVal(S) + F.bizVal(S) - F.debt(S));
  F.income = S => Math.max(L.job.pay(S), S.pension || 0, S.last ? S.last.gross : 0, (S.nba && S.nba.on ? S.nba.sal : 0));

  /* ---------- credit ---------- */
  F.TIERS = [[800, 'Excellent', '#4ade80'], [740, 'Very good', '#86efac'], [670, 'Good', '#a3e635'], [580, 'Fair', '#fbbf24'], [300, 'Poor', '#f87171']];
  F.tier = S => F.TIERS.find(t => S.credit >= t[0]);
  F.BASE = { personal: .07, auto: .055, mortgage: .045, business: .065, card: .16 };
  F.MIN = { personal: 560, auto: 560, mortgage: 600, business: 620 };
  F.NAME = { personal: 'Personal loan', auto: 'Car loan', mortgage: 'Mortgage', business: 'Business loan', card: 'Credit card', student: 'Student loans' };
  F.rate = (S, type) => { const b = F.BASE[type] || .07, d = 760 - S.credit, sp = Math.max(-.015, d * .0002 + (d > 0 ? d * d * .0000012 : 0)); return Math.round(Math.max(b * .6, b + sp * (type === 'card' ? .8 : 1)) * 1000) / 1000; };
  F.power = S => U.lerp(S.credit, [[540, 0], [580, .3], [620, .55], [670, 1], [740, 1.5], [800, 2], [850, 2.4]]);
  F.down = (S, type) => { const c = S.credit; if (type === 'business') return Math.round(U.lerp(c, [[620, .6], [670, .45], [740, .3], [800, .2], [850, .15]]) * 100) / 100; const h = U.lerp(c, [[600, .35], [640, .3], [680, .2], [740, .12], [800, .08], [850, .05]]); return Math.round((type === 'auto' ? Math.max(0, h - .05) : h) * 100) / 100; };
  F.can = (S, type) => S.age >= 18 && S.credit >= (F.MIN[type] || 560);
  F.maxLoan = S => S.age < 18 ? 0 : Math.max(0, U.round(Math.max(F.income(S), 9000 * L.wage(S)) * 1.6 * F.power(S) - U.sum(S.loans.filter(l => l.type === 'personal').map(l => l.bal)), 500));
  F.bizCap = S => U.round((F.income(S) * 2.5 + Math.max(0, F.net(S)) * .3 + 20000 * L.wage(S)) * F.power(S), 1000);
  F.addLoan = (S, l) => { const ex = l.type === 'card' || l.type === 'student' ? S.loans.find(x => x.type === l.type) : null; if (ex) { ex.bal += l.bal; if (l.type === 'card') ex.rate = l.rate; return ex; } l.id = U.uid(); l.orig = l.bal; S.loans.push(l); return l; };
  F.credit = (S, d) => { S.credit = Math.round(U.clamp(S.credit + d, 300, 850)); };
  L.def('fin.loan', (S, amt) => {
    amt = Math.round(+amt || 0); if (!F.can(S, 'personal')) return L.no(S.age < 18 ? 'I must be 18 to borrow.' : 'My credit score (' + S.credit + ') is too low. Banks want ' + F.MIN.personal + '.');
    const mx = F.maxLoan(S); if (amt <= 0 || amt > mx) return L.no('The bank will lend me up to ' + U.money(mx) + '.');
    const r = F.rate(S, 'personal'); F.addLoan(S, { type: 'personal', name: 'Personal loan', bal: amt, rate: r, pm: .2 }); S.cash += amt;
    return L.ok(S, 'I took out a ' + U.money(amt) + ' personal loan at ' + (r * 100).toFixed(1) + '% interest.', '');
  });
  L.def('fin.repay', (S, id, amt) => { const l = S.loans.find(x => x.id === id); if (!l) return L.no('No such loan.'); amt = Math.min(Math.round(amt || 0) || l.bal, l.bal, Math.max(0, S.cash)); if (amt <= 0) return L.no('I have nothing to pay with.'); S.cash -= amt; l.bal -= amt; if (l.bal <= 0) { F.closeLoan(S, l); F.credit(S, 6); return L.ok(S, 'I paid off my ' + l.name.toLowerCase() + ' in full.'); } return L.ok(S, 'I paid ' + U.money(amt) + ' toward my ' + l.name.toLowerCase() + '.', ''); });
  F.closeLoan = (S, l) => { S.loans = S.loans.filter(x => x !== l); const a = S.assets.find(x => x.loan === l.id); if (a) a.loan = null; };
  F.KINDS = { index: ['Index fund', 'Steady growth, mild swings', .07, .13], stocks: ['Stocks', 'Higher returns, real risk', .09, .26], crypto: ['Crypto', 'Wild swings in both directions', .12, .62] };
  L.def('fin.invest', (S, k, amt) => { if (S.age < 16) return L.no('I must be 16 to invest.'); if (!F.KINDS[k]) return L.no('Unknown.'); amt = Math.round(+amt || 0); if (amt <= 0) return L.no('Enter an amount first.'); if (!L.pay(S, amt)) return L.no('I only have ' + U.money(S.cash) + '.'); S.inv[k] += amt; return L.ok(S, 'I invested ' + U.money(amt) + ' in ' + F.KINDS[k][0].toLowerCase() + '.', ''); });
  L.def('fin.sell', (S, k, amt) => { if (!F.KINDS[k]) return L.no('Unknown.'); amt = Math.min(Math.round(+amt || 0) || S.inv[k], S.inv[k]); if (amt <= 0) return L.no('I have nothing there to sell.'); S.inv[k] -= amt; S.cash += amt; return L.ok(S, 'I sold ' + U.money(amt) + ' of my ' + F.KINDS[k][0].toLowerCase() + '.', ''); });
  L.def('fin.life', (S, n) => { S.life = n; return L.note(['I am living frugally.', 'I am living comfortably.', 'I am living lavishly.'][n]); });
  F.bankrupt = (S, forced) => {
    S.assets.slice().forEach(a => { if (!a.home) { S.assets = S.assets.filter(x => x !== a); } });
    S.loans = S.loans.filter(l => l.type === 'mortgage' && S.assets.some(a => a.loan === l.id) || l.type === 'student');
    S.inv = { index: 0, stocks: 0, crypto: 0 }; S.cash = Math.min(Math.max(S.cash, 0), 1500); S.credit = 300; S.missed = 0; S.flags.bankrupt = (S.flags.bankrupt || 0) + 1; L.fx(S, { happy: -12, stress: 10 });
    L.mark(S, forced ? 'The courts forced me into bankruptcy. My debts are gone, and so is almost everything else.' : 'I declared bankruptcy. My debts are gone, and so is almost everything else.', 'bad');
  };
  L.def('fin.bankrupt', S => { if (F.debt(S) < 1000) return L.no('I do not have enough debt for that.'); F.bankrupt(S); return L.note('Bankrupt.', 'bad'); });
  F.tax = (S, g) => { const w = L.wage(S), br = [[14000, 0], [52000, .14], [130000, .24], [320000, .32], [1e15, .39]]; let t = 0, lo = 0; br.forEach(b => { const hi = b[0] * w; if (g > lo) t += (Math.min(g, hi) - lo) * b[1]; lo = hi; }); return Math.round(t); };
  F.yearly = S => {
    const a = S.age, c = L.col(S), y = S.yr, inc = y.inc, exp = y.exp, add = (o, k, v) => { v = Math.round(v); if (v > 0) o[k] = (o[k] || 0) + v; };
    const sal = L.job.pay(S); let cashIn = 0, cashOut = 0;
    if (sal) { add(inc, 'Salary', sal); cashIn += sal; }
    if (S.retired && S.pension) { add(inc, 'Pension', S.pension); cashIn += S.pension; }
    const sp = P.partner(S); if (sp && a >= 18 && (sp.role === 'spouse' || sp.lives)) { const v = Math.round((sp.inc || 0) * .25); add(inc, "Partner's share", v); cashIn += v; }
    if (a >= 8 && a < 18 && P.of(S, ['mother', 'father', 'guardian']).length) { const v = Math.round([60, 240, 700, 1800, 7000][L.wealth(S)] * c * (a >= 13 ? 1.6 : 1)); add(inc, 'Allowance', v); cashIn += v; }
    const taxable = sal + (S.retired ? S.pension || 0 : 0) + y.tax, tax = a >= 16 ? F.tax(S, taxable) : 0;
    const out = (k, v) => { v = Math.round(v); if (v > 0) { add(exp, k, v); cashOut += v; } };
    if (a >= 18) {
      const home = S.home.type === 'family';
      if (S.home.type === 'rent') out('Rent', (D.rent.find(r => r.id === S.home.tier) || D.rent[1]).cost * c * (sp && sp.lives ? .6 : 1));
      if (home) { if (cashIn > 12000 * c) out('Chipping in at home', 2400 * c); }
      else out('Food and basics', [4200, 7800, 16000][S.life] * c);
      out('Insurance', (S.job ? 600 : 1900) * c * (home && a < 22 ? 0 : 1));
      if (!S.assets.some(x => x.type === 'car') && !home) out('Getting around', 900 * c);
      out('Fun', Math.max([600, 2800, 11000][S.life] * c, S.life === 2 ? cashIn * .12 : 0) * (home && a < 22 ? .3 : 1));
      const minors = P.kids(S).filter(k => k.alive && k.age < 18).length; if (minors) out('Children', minors * [3200, 6500, 15000][S.life] * c);
    }
    S.assets.forEach(x => out('Upkeep', x.price * x.up));
    if (S.pet) out('Pet', 700 * c);
    if (tax) out('Taxes', tax);
    S.cash += cashIn - cashOut;
    if (a >= 18) L.stat(S, 'happy', [-2, 0, 3][S.life]);
    /* loans */
    let missed = false, paid = 0;
    S.loans.slice().forEach(l => {
      if (l.type === 'student' && S.edu.stage) return;
      l.bal = Math.round(l.bal * (1 + l.rate));
      const due = Math.min(l.bal, Math.max(300 * c, Math.round((l.orig || l.bal) * (l.pm || .1)), l.type === 'card' ? Math.round(l.bal * .08) : 0));
      if (S.cash >= due) { S.cash -= due; l.bal -= due; paid += due; if (l.bal <= 0) { F.closeLoan(S, l); if (l.type === 'mortgage') L.mark(S, 'I paid off my mortgage. The house is mine.', 'good'); else L.say(S, 'I finished paying off my ' + l.name.toLowerCase() + '.', 'good'); } }
      else if (l.type !== 'card') { missed = true; l.bal = Math.round(l.bal * 1.04); }
      // runaway debt gets charged off instead of compounding forever
      const lim = l.type === 'card' ? Math.max(30000 * c, F.income(S) * 1.5) : (l.orig || l.bal) * 3;
      if (l.bal > lim) { const off = l.bal; l.bal = 0; F.credit(S, l.type === 'card' ? -120 : -80); if (l.bal <= 0) F.closeLoan(S, l); L.say(S, 'Collectors wrote off ' + U.short(off) + ' of my ' + l.name.toLowerCase() + ' debt. My credit is wrecked.', 'bad'); }
    });
    if (paid) add(exp, 'Loan payments', paid);
    if (a < 18) { S.cash = Math.max(0, S.cash); S.loans = S.loans.filter(l => l.type !== 'card'); }
    else if (S.cash < 0) {
      const dd = S.paths && S.paths.dealer; if (dd && dd.dirty > 0) { const u = Math.min(dd.dirty, -S.cash); dd.dirty -= u; S.cash += u; if (S.cash >= 0) L.say(S, 'I covered my bills with ' + U.short(u) + ' in cash from the street.'); }
    }
    if (a >= 18 && S.cash < 0) {
      if (S.home.type === 'family' && a < 22) { S.cash = 0; if (!S.flags.homeHelp) { S.flags.homeHelp = 1; L.say(S, 'My family is covering my basics while I live at home. That lasts until I am 22.'); } }
      else { F.addLoan(S, { type: 'card', name: 'Credit card', bal: -S.cash, rate: F.rate(S, 'card'), pm: .08 }); S.cash = 0; if (!L.used(S, 'debtNote')) L.say(S, 'I spent more than I earned this year. The difference went on my credit card.', 'bad'); }
    }
    if (missed) { S.missed = (S.missed || 0) + 1; F.credit(S, -35); L.say(S, 'I missed a loan payment. My credit score dropped to ' + S.credit + '.', 'bad'); if (S.missed >= 4) F.bankrupt(S, true); }
    else if (a >= 18) { S.missed = Math.max(0, (S.missed || 0) - 1); F.credit(S, (S.loans.length ? 8 : 3) - (S.loans.some(l => l.type === 'card') ? 9 : 0)); }
    /* markets */
    // markets move every year whether or not I own anything; crypto runs in bull and bear cycles that lean upward
    const mk = S.mkt = S.mkt || { bull: true };
    mk.run = (mk.run || 0) + 1; if (mk.bull ? U.chance(.3) : (mk.run >= 2 || U.chance(.55))) { mk.bull = !mk.bull; mk.run = 0; } // a crash never lasts more than two years
    const ret = { index: Math.exp(U.gauss(Math.log(1.07), .12)) - 1, stocks: Math.exp(U.gauss(Math.log(1.09), .22)) - 1, crypto: mk.bull ? U.clamp(U.gauss(.36, .3), .03, 2) : U.clamp(U.gauss(-.32, .15), -.7, .05) };
    S.invLast = {};
    Object.keys(F.KINDS).forEach(k => { const r = ret[k]; S.invLast[k] = Math.round(r * 1000) / 10; if (S.inv[k] > 0) { const big = S.inv[k] > 5e8 ? .4 : 1; S.inv[k] = Math.max(0, Math.round(S.inv[k] * (1 + (r > 0 ? r * big : r)))); } });
    const gross = U.sum(Object.values(inc)), spent = U.sum(Object.values(exp));
    S.last = { inc: Object.assign({}, inc), exp: Object.assign({}, exp), gross, spent, net: gross - spent };
    S.netHist.push(F.net(S)); if (S.netHist.length > 90) S.netHist.shift(); S.peak = Math.max(S.peak || 0, F.net(S));
    S.yr = { inc: {}, exp: {}, tax: 0 };
  };

  /* ================= PROPERTY ================= */
  const PR = L.prop = {};
  PR.nm = a => !a ? 'car' : a.keep ? (a.type === 'house' ? a.name[0].toLowerCase() + a.name.slice(1) : a.name) : a.name.toLowerCase();
  PR.own = (S, it) => Object.assign({ uid: U.uid(), id: it.id, name: it.name, type: it.type, price: it.price, value: it.price, up: it.up, appr: it.appr, art: it.art, cond: it.cond || 100, loan: null, got: S.age }, it.keep ? { keep: 1, meta: it.meta } : {});
  PR.terms = (S, it) => { const lt = it.type === 'house' || it.type === 'vacation' ? 'mortgage' : 'auto'; return { lt, ok: F.can(S, lt) && it.price >= 15000, down: F.down(S, lt), rate: F.rate(S, lt) }; };
  L.def('prop.buy', (S, id, mode) => {
    const it = D.item[id]; if (!it) return L.no('Unknown.'); return PR.purchase(S, it, mode);
  });
  PR.purchase = (S, it, mode) => { const id = it.id;
    if (S.age < 18) return L.no('I must be 18 to buy that.'); if (S.prison) return L.no('Not from prison.');
    if (it.type === 'car' && !S.flags.license) return L.no('I need a driver license first. That is in Activities.'); if (id === 'prop' && !S.flags.pilot) return L.no('I need a pilot license first.');
    let down = it.price, loan = 0; const t = PR.terms(S, it);
    if (mode === 'loan') {
      if (it.price < 15000) return L.no('That is too small to finance.'); if (!t.ok) return L.no('My credit score (' + S.credit + ') is too low. Lenders want ' + F.MIN[t.lt] + '.');
      down = Math.round(it.price * t.down); loan = it.price - down;
      if (loan * ((t.lt === 'mortgage' ? .05 : .18) + t.rate) > (Math.max(F.income(S), 1) * .45 + Math.max(0, S.cash) * .1) * U.clamp(F.power(S), .4, 1.3)) return L.no('The bank says the payments are too high for my income and credit.');
    }
    if (S.cash < down) return L.no('I need ' + U.money(down) + (loan ? ' for the down payment.' : '.'));
    S.cash -= down; const a = PR.own(S, it);
    if (loan) a.loan = F.addLoan(S, { type: t.lt, name: (t.lt === 'mortgage' ? 'Mortgage: ' : 'Loan: ') + it.name, bal: loan, rate: t.rate, pm: t.lt === 'mortgage' ? .055 : .2 }).id;
    S.assets.push(a); L.stat(S, 'happy', it.price > 500000 ? 8 : 4);
    if (it.type === 'house' && S.home.type !== 'own') { a.home = true; S.home = { type: 'own', uid: a.uid }; }
    L.mark(S, 'I bought a ' + PR.nm(it) + ' for ' + U.short(it.price) + (loan ? ' with ' + Math.round(t.down * 100) + '% down.' : '.'), 'good'); const r = L.note('It is mine.', 'good'); r.asset = a; return r;
  };
  L.def('prop.sell', (S, uid) => {
    const a = S.assets.find(x => x.uid === uid); if (!a) return L.no('Not found.'); const l = S.loans.find(x => x.id === a.loan), net = Math.round(a.value * .95) - (l ? l.bal : 0);
    if (l) S.loans = S.loans.filter(x => x !== l); S.cash += net; S.assets = S.assets.filter(x => x !== a);
    if (a.home) { const other = S.assets.find(x => x.type === 'house'); if (other) { other.home = true; S.home = { type: 'own', uid: other.uid }; } else { S.home = { type: 'rent', tier: 'studio' }; L.say(S, 'With the house sold, I moved into a rented studio.'); } }
    return L.ok(S, 'I sold my ' + PR.nm(a) + ' and walked away with ' + U.money(net) + '.', '');
  });
  PR.fixCost = a => Math.round(a.price * (100 - a.cond) / 100 * .12);
  L.def('prop.repair', (S, uid) => { const a = S.assets.find(x => x.uid === uid); if (!a) return L.no('Not found.'); if (a.cond >= 96) return L.no('It is in great shape already.'); const c = PR.fixCost(a); if (!L.pay(S, c, 'Repairs')) return L.no('Repairs cost ' + U.money(c) + '.'); a.cond = 100; return L.ok(S, 'I had my ' + PR.nm(a) + ' fully repaired.', ''); });
  L.def('prop.rent', (S, tier) => { const r = D.rent.find(x => x.id === tier); if (!r) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be 18 to sign a lease.'); if (S.prison) return L.no('Not from prison.'); S.assets.forEach(a => { a.home = false; }); S.home = { type: 'rent', tier }; if (!S.flags.movedOut) { S.flags.movedOut = 1; L.mark(S, 'I moved out on my own into a ' + r.name.toLowerCase() + '.', 'good'); return L.note('My own place.', 'good'); } return L.ok(S, 'I moved into a ' + r.name.toLowerCase() + '.', ''); });
  L.def('prop.home', (S, uid) => { const a = S.assets.find(x => x.uid === uid && x.type === 'house'); if (!a) return L.no('Not found.'); S.assets.forEach(x => { x.home = false; }); a.home = true; S.home = { type: 'own', uid }; return L.ok(S, 'I moved into my ' + PR.nm(a) + '.', ''); });
  L.def('prop.family', S => { if (!P.of(S, ['mother', 'father']).length) return L.no('I have no family home to go back to.'); if (S.age > 30) return L.no('I am too old to move back in.'); S.assets.forEach(x => { x.home = false; }); S.home = { type: 'family' }; return L.ok(S, 'I moved back in with my family.', ''); });
  PR.yearly = S => {
    S.assets.forEach(a => {
      a.cond = U.clamp(a.cond - (a.type === 'jewelry' ? 0 : U.int(2, a.type === 'car' ? 8 : 5)));
      a.value = Math.max(Math.round(a.price * .04), Math.round(a.value * (1 + a.appr + U.gauss(0, a.type === 'house' || a.type === 'vacation' ? .035 : .02)) * (a.cond < 35 ? .96 : 1)));
    });
    if (S.assets.length) L.stat(S, 'happy', Math.min(3, S.assets.length * .5));
    if (S.age >= 18 && S.home.type === 'family') { const folks = P.of(S, ['mother', 'father']); if (!folks.length || S.age >= 26) { S.home = { type: 'rent', tier: 'room' }; L.mark(S, S.age >= 26 ? 'My family finally made me move out. I rented a shared room.' : 'With my parents gone, I had to find my own place. I rented a shared room.', ''); } else if (S.age >= 22) folks.forEach(f => P.bump(f, -2)); }
  };

  /* ================= BUSINESS ================= */
  const B = L.biz = {};
  B.type = id => D.biz.find(t => t.id === id);
  B.tier = S => { const v = U.sum(S.biz.map(b => b.value)); return !S.biz.length ? 'No business yet' : v < 250000 ? 'Small business owner' : v < 2e6 ? 'Entrepreneur' : v < 2e7 ? 'Business magnate' : v < 5e8 ? 'Tycoon' : v < 5e9 ? 'Mogul' : 'Titan of industry'; };
  const mine = (S, uid) => S.biz.find(b => b.uid === uid);
  L.def('biz.start', (S, type, name, mode) => {
    const t = B.type(type); if (!t) return L.no('Unknown.'); if (S.age < 18) return L.no('I must be 18.'); if (S.prison) return L.no('Not from prison.'); if (S.biz.length >= 6) return L.no('Six companies is all one person can run.');
    const cost = Math.round(t.cost * L.col(S)); let down = cost, loan = 0;
    if (mode === 'loan') { if (!F.can(S, 'business')) return L.no('My credit score (' + S.credit + ') is too low. Banks want ' + F.MIN.business + '.'); down = Math.round(cost * F.down(S, 'business')); loan = cost - down; const cap = F.bizCap(S); if (loan > cap) return L.no('With my credit and income the bank will lend ' + U.money(cap) + ' for a business. This one needs ' + U.money(loan) + '.'); }
    if (S.cash < down) return L.no('I need ' + U.money(down) + ' to launch this.');
    S.cash -= down; if (loan) F.addLoan(S, { type: 'business', name: 'Business loan', bal: loan, rate: F.rate(S, 'business'), pm: .18 });
    name = String(name || '').trim().slice(0, 28) || S.id.last + "'s " + t.name;
    S.biz.push({ uid: U.uid(), type, name, emp: Math.max(1, Math.round(t.emp * .6)), rep: 40, locs: 1, value: Math.round(cost * .7), rev: 0, profit: 0, yrs: 0, spent: cost, red: 0, res: 0, sup: null, offers: [], fac: 0 });
    S.flags.founder = 1; L.mark(S, 'I opened ' + name + '. Before it can make real money I need a researched product and a reliable supplier.', 'good'); return L.note('Open for business! Research a product and find a supplier next.', 'good');
  });
  L.def('biz.hire', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); b.emp++; return L.note(b.name + ' now has ' + b.emp + ' staff.'); });
  L.def('biz.staff', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); const need = B.type(b.type).emp * b.locs; if (b.emp >= need) return L.no('It is fully staffed.'); const n = need - b.emp; b.emp = need; return L.ok(S, 'I hired ' + U.plural(n, 'new employee') + ' at ' + b.name + '. It is fully staffed.', ''); });
  L.def('biz.cut', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); if (b.emp <= 1) return L.no('I cannot run it alone.'); b.emp--; b.rep = U.clamp(b.rep - 1); return L.note(b.name + ' now has ' + b.emp + ' staff.'); });
  L.def('biz.market', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); if (L.used(S, 'mk' + uid)) return L.no('I already ran a campaign this year.'); const c = Math.round(Math.max(3000, B.type(b.type).rev * .03 * b.locs) * L.col(S)); if (!L.pay(S, c, 'Business')) return L.no('A campaign costs ' + U.money(c) + '.'); L.use(S, 'mk' + uid); b.rep = U.clamp(b.rep + U.int(5, 11)); return L.ok(S, 'I ran a marketing campaign for ' + b.name + '.', ''); });
  /* ---- product research, suppliers and factories ---- */
  B.fix = b => { if (b.res == null) { b.res = 1; b.fac = 0; b.offers = []; b.sup = { name: 'Longtime supplier', cost: 1, qual: 8, rel: .9 }; } return b; };
  B.qual = b => U.clamp(25 + b.res * 13 + (b.sup ? b.sup.qual : 0) + b.fac * 3, 0, 100);
  B.cap = b => 3 + b.fac * 4; B.FACMAX = 12; B.LOCMAX = 50;
  B.resCost = (S, b) => Math.round(B.type(b.type).cost * L.col(S) * .22 * (b.res + 1));
  B.resChance = (S, b) => Math.round(U.clamp(.6 + (S.st.smarts - 50) / 140 - b.res * .07, .2, .9) * 100);
  B.scoutCost = (S, b) => Math.round(Math.max(1500, B.type(b.type).cost * .05) * L.col(S));
  B.facCost = (S, b) => Math.round(B.type(b.type).cost * L.col(S) * 1.6 * (b.fac + 1));
  L.def('biz.research', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); B.fix(b); if (b.res >= 5) return L.no('The product is as good as research can make it.'); if (L.used(S, 'rs' + uid)) return L.no('One research project a year.'); const c = B.resCost(S, b); if (!L.pay(S, c, 'Business')) return L.no('This research round costs ' + U.money(c) + '.'); L.use(S, 'rs' + uid); b.spent += c; if (!U.chance(B.resChance(S, b) / 100)) return L.ok(S, 'The research on ' + b.name + ' went nowhere. ' + U.money(c) + ' down the drain.', 'bad'); b.res++; b.rep = U.clamp(b.rep + 3); return L.ok(S, 'Research paid off. ' + b.name + ' now has a level ' + b.res + ' product.', 'good'); });
  L.def('biz.scout', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); B.fix(b); if (L.used(S, 'sc' + uid)) return L.no('I already searched for suppliers this year.'); const c = B.scoutCost(S, b); if (!L.pay(S, c, 'Business')) return L.no('A supplier search costs ' + U.money(c) + '.'); L.use(S, 'sc' + uid);
    const skill = (S.st.smarts + S.st.charm) / 2, NM = ['Apex', 'Harbor', 'Summit', 'Bluefield', 'Keystone', 'Ironwood', 'Northstar', 'Crescent', 'Pioneer', 'Silverline', 'Redwood', 'Atlas'], KD = ['Supply', 'Trading', 'Wholesale', 'Imports', 'Partners', 'Goods'];
    b.offers = [0, 1, 2].map(() => { const g = U.gauss((skill - 50) / 25, 1); return { name: U.pick(NM) + ' ' + U.pick(KD), cost: Math.round(U.clamp(U.gauss(1, .14) - g * .03, .72, 1.35) * 100) / 100, qual: Math.round(U.clamp(U.gauss(8, 7) + g * 3, -6, 24)), rel: Math.round(U.clamp(U.gauss(.85, .08) + g * .02, .55, .99) * 100) / 100 }; });
    return L.ok(S, 'I met with suppliers for ' + b.name + ' and came back with three offers.', ''); });
  L.def('biz.supplier', (S, uid, i) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); const o = b.offers && b.offers[i]; if (!o) return L.no('That offer is gone.'); b.sup = o; b.offers = []; return L.ok(S, b.name + ' now buys from ' + o.name + '.', ''); });
  L.def('biz.factory', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); B.fix(b); if (b.fac >= B.FACMAX) return L.no(B.FACMAX + ' factories is the most this company can use.'); if (b.res < 1) return L.no('I need a researched product before building a factory.'); const c = B.facCost(S, b); if (!L.pay(S, c, 'Business')) return L.no('A factory costs ' + U.money(c) + '.'); b.fac++; b.spent += c; L.mark(S, 'I bought factory number ' + b.fac + ' for ' + b.name + '.', 'good'); return L.note('Factory bought. Production capacity is now ' + B.cap(b) + ' locations.', 'good'); });
  /* owner pay: take every dollar of profit, or set a yearly salary and leave the rest in the company bank to reinvest */
  L.def('biz.pay', (S, uid, amt) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); if (amt === 'all' || amt == null) { b.draw = null; return L.note('I will take all the profit from ' + b.name + ' each year.'); } amt = Math.round(+amt || 0); if (amt < 0) return L.no('Enter a yearly amount.'); b.draw = amt; return L.note('I will pay myself ' + U.money(amt) + ' a year from ' + b.name + '. The rest stays in the company.'); });
  B.expandCost = (S, b) => Math.round(B.type(b.type).cost * L.col(S) * (.8 + b.locs * .25));
  L.def('biz.expand', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); if (b.locs >= B.LOCMAX) return L.no('It is as big as it gets.'); if (b.profit <= 0) return L.no('It needs a profitable year first.'); const c = B.expandCost(S, b); if (!L.pay(S, c, 'Business')) return L.no('A new location costs ' + U.money(c) + '.'); b.locs++; b.emp += Math.round(B.type(b.type).emp * .6); b.spent += c; return L.ok(S, 'I opened location number ' + b.locs + ' of ' + b.name + '.'); });
  L.def('biz.sell', (S, uid) => { const b = mine(S, uid); if (!b) return L.no('Not found.'); const v = Math.round(b.value * (1 - (S.bizEq || 0))); S.cash += v + (b.bank || 0); S.yr.tax += Math.max(0, v - b.spent) * .5; S.biz = S.biz.filter(x => x !== b); if (!S.biz.length) S.bizEq = 0; L.mark(S, 'I sold ' + b.name + ' for ' + U.short(v) + '.', 'good'); return L.note('Sold.', 'good'); });
  L.def('biz.pitch', S => { if (!S.biz.length) return L.no('I need a business first.'); if ((S.bizEq || 0) >= .5) return L.no('I have sold as much of the company as I can.'); if (L.used(S, 'pitch')) return L.no('I already pitched investors this year.'); L.use(S, 'pitch'); const v = U.sum(S.biz.map(b => b.value)); if (!U.chance(U.clamp(.3 + S.st.charm / 200 + (U.sum(S.biz.map(b => b.profit)) > 0 ? .2 : -.1), .1, .9))) return L.ok(S, 'I pitched a room of investors. They passed.', 'bad'); const amt = Math.round(v * .25); S.cash += amt; S.bizEq = (S.bizEq || 0) + .1; S.bizRaised = (S.bizRaised || 0) + amt; return L.ok(S, 'Investors put in ' + U.short(amt) + ' for 10% of my companies.'); });
  L.def('biz.buyback', S => { if (!(S.bizEq > 0)) return L.no('I have no investors to buy out.'); const c = Math.round(U.sum(S.biz.map(b => b.value)) * S.bizEq * 1.2); if (!L.pay(S, c, 'Business')) return L.no('Buying them out costs ' + U.money(c) + '.'); S.bizEq = 0; return L.ok(S, 'I bought out my investors. The company is all mine again.'); });
  L.def('biz.summit', S => { if (!S.biz.length) return L.no('I need a business first.'); if (L.used(S, 'summit')) return L.no('I already went this year.'); const c = L.price(S, 5000); if (!L.pay(S, c, 'Business')) return L.no('The summit costs ' + U.money(c) + '.'); L.use(S, 'summit'); S.biz.forEach(b => { b.rep = U.clamp(b.rep + U.int(2, 5)); }); L.fx(S, { charm: 1, smarts: 1 }); return L.ok(S, 'I worked the room at an industry summit and came home with a stack of cards.'); });
  B.yearly = S => {
    if (!S.biz.length) return; const w = L.wage(S), st = S.st, mgmt = U.clamp(.85 + (st.smarts + st.charm + st.grit - 150) / 500, .6, 1.25) * (S.prison ? .6 : 1); let total = 0;
    S.biz.slice().forEach(b => {
      B.fix(b); const t = B.type(b.type), need = t.emp * b.locs, staff = Math.min(1.08, b.emp / need), q = B.qual(b), cap = B.cap(b); b.yrs++;
      let supply = 1, note = '';
      if (!b.sup) { supply = .45; note = 'no supplier'; } else if (b.fac === 0 && !U.chance(b.sup.rel)) { supply = .6; note = 'supplier fell through'; L.say(S, b.sup.name + ' missed deliveries to ' + b.name + ' this year.', 'bad'); }
      const over = b.locs > cap ? cap / b.locs : 1;
      b.rev = Math.round(t.rev * w * Math.pow(b.locs, .95) * (.45 + b.rep / 160) * staff * mgmt * (.45 + q / 80) * supply * over * Math.max(.3, U.gauss(1, t.vol)));
      const margin = t.margin * .55 + (b.sup ? (1 - b.sup.cost) * .35 : -.04) + Math.min(.3, b.fac * .06) + b.res * .012 + Math.min(.1, Math.log10(b.locs) * .07) + (D.bizSize(t) === 'big' ? .04 : 0), upkeep = b.fac * t.rev * w * .05;
      b.profit = Math.round(b.rev * margin - upkeep - Math.max(0, b.emp - need) * 28000 * w - (b.yrs === 1 ? t.cost * L.col(S) * .1 : 0));
      b.rep = U.clamp(b.rep + U.gauss(1.5, 4) + (staff < .8 ? -3 : 0) + (q >= 70 ? 2 : q < 35 ? -2 : 0));
      b.value = Math.max(Math.round(b.spent * .35), Math.round(b.profit * (D.bizSize(t) === 'big' ? 10 : 7) + b.rev * .3 + b.fac * B.type(b.type).cost * L.col(S) * .8));
      const mineShare = Math.round(b.profit * (b.profit > 0 ? 1 - (S.bizEq || 0) : 1)); b.red = b.profit < 0 ? b.red + 1 : 0;
      if (b.draw == null) { total += mineShare + (b.bank || 0); b.bank = 0; b.paid = null; }
      else {
        b.bank = (b.bank || 0) + mineShare; let pay = Math.min(b.draw, Math.max(0, b.bank)); b.bank -= pay;
        if (b.bank < 0) { pay += b.bank; b.bank = 0; } total += pay; b.paid = pay;
        if (b.bank > 0) { b.rep = U.clamp(b.rep + Math.min(4, b.bank / Math.max(1, b.rev) * 8)); b.value += Math.round(b.bank); }
        if (pay < b.draw && b.draw > 0) L.say(S, b.name + ' could only afford to pay me ' + U.short(Math.max(0, pay)) + ' this year.', 'bad');
      }
      if (b.red >= 3 && S.cash + total < 0) { S.biz = S.biz.filter(x => x !== b); L.mark(S, b.name + ' ran out of money and closed for good.', 'bad'); L.stat(S, 'happy', -8); }
    });
    if (total > 0) L.earn(S, total, 'Business profit', true); else if (total < 0) L.charge(S, -total, 'Business losses');
    L.say(S, total >= 0 ? 'My ' + (S.biz.length > 1 ? 'businesses' : 'business') + ' made me ' + U.short(total) + ' this year.' : 'My ' + (S.biz.length > 1 ? 'businesses' : 'business') + ' lost ' + U.short(-total) + ' this year.', total >= 0 ? 'good' : 'bad');
    L.stat(S, 'stress', 4);
  };
})();

