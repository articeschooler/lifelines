/* ===== casino blackjack: six-deck shoe, dealer stands on soft 17, blackjack pays 3:2, double and split ===== */
(function () {
  const U = L.U, BJ = L.bj = {};
  BJ.RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; BJ.SUITS = ['♠', '♥', '♦', '♣'];
  BJ.MIN = 10;
  BJ.max = S => Math.max(500, Math.min(1e6, Math.round(Math.max(0, S.cash) * .5 / 100) * 100 || 500));
  const shoe = () => { const d = []; for (let k = 0; k < 6; k++) BJ.SUITS.forEach(s => BJ.RANKS.forEach(r => d.push(r + s))); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  BJ.rank = c => c.slice(0, -1); BJ.suit = c => c.slice(-1);
  BJ.val = r => r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r;
  BJ.score = cards => { let t = 0, a = 0; cards.forEach(c => { const r = BJ.rank(c); t += BJ.val(r); if (r === 'A') a++; }); while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; };
  BJ.natural = cards => cards.length === 2 && BJ.score(cards).t === 21;
  BJ.get = S => S.bj || null;
  const draw = b => { if (b.shoe.length < 60) b.shoe = shoe(); return b.shoe.pop(); };
  const table = (S, f) => { if (S.age < 21) return L.no('I must be 21 to play.'); if (S.prison) return L.no('Not from prison.'); return f(); };

  L.def('bj.sit', S => table(S, () => {
    if (S.bj && S.bj.open) return L.note('I am already at the table.');
    if ((S.used.casino || 0) >= 3) return L.no('Three nights at the casino is enough for one year.');
    L.use(S, 'casino'); S.bj = { open: true, shoe: (S.bj && S.bj.shoe && S.bj.shoe.length > 60) ? S.bj.shoe : shoe(), hands: [], dealer: [], phase: 'bet', net: 0, played: 0, last: 0 };
    return L.note('I pulled up a stool at the blackjack table.');
  }));
  L.def('bj.deal', (S, bet) => table(S, () => {
    const b = S.bj; if (!b || !b.open) return L.no('I need to sit down at a table first.'); if (b.phase === 'play') return L.no('Finish this hand first.');
    bet = Math.round(+bet || 0); if (bet < BJ.MIN) return L.no('The table minimum is ' + U.money(BJ.MIN) + '.'); if (bet > BJ.max(S)) return L.no('The pit boss caps my bets at ' + U.money(BJ.max(S)) + ' tonight.');
    if (S.cash < bet) return L.no('I only have ' + U.money(Math.max(0, S.cash)) + '.');
    S.cash -= bet; b.last = bet; b.played++; S.addict = (S.addict || 0) + (bet > 5000 ? .6 : .2);
    b.hands = [{ cards: [draw(b), draw(b)], bet, done: false, doubled: false }]; b.dealer = [draw(b), draw(b)]; b.cur = 0; b.phase = 'play'; b.msg = ''; b.res = null;
    const pn = BJ.natural(b.hands[0].cards), dn = BJ.natural(b.dealer);
    if (pn || dn) return BJ.settle(S);
    return L.note('Cards are out.');
  }));
  const cur = b => b.hands[b.cur];
  const next = S => { const b = S.bj; while (b.cur < b.hands.length && b.hands[b.cur].done) b.cur++; if (b.cur >= b.hands.length) return BJ.settle(S); return L.note(''); };
  const playing = (S, f) => { const b = S.bj; if (!b || b.phase !== 'play') return L.no('There is no hand in play.'); return f(b, cur(b)); };
  L.def('bj.hit', S => playing(S, (b, h) => { h.cards.push(draw(b)); const t = BJ.score(h.cards).t; if (t >= 21) h.done = true; return next(S); }));
  L.def('bj.stand', S => playing(S, (b, h) => { h.done = true; return next(S); }));
  BJ.canDouble = (S, b, h) => h && h.cards.length === 2 && !h.doubled && S.cash >= h.bet;
  BJ.canSplit = (S, b, h) => h && b.hands.length < 4 && h.cards.length === 2 && BJ.val(BJ.rank(h.cards[0])) === BJ.val(BJ.rank(h.cards[1])) && S.cash >= h.bet;
  L.def('bj.double', S => playing(S, (b, h) => { if (!BJ.canDouble(S, b, h)) return L.no('I cannot double this hand.'); S.cash -= h.bet; h.bet *= 2; h.doubled = true; h.cards.push(draw(b)); h.done = true; return next(S); }));
  L.def('bj.split', S => playing(S, (b, h) => {
    if (!BJ.canSplit(S, b, h)) return L.no('I cannot split this hand.'); S.cash -= h.bet;
    const aces = BJ.rank(h.cards[0]) === 'A', n = { cards: [h.cards.pop(), draw(b)], bet: h.bet, done: false, split: true }; h.cards.push(draw(b)); h.split = true;
    b.hands.splice(b.cur + 1, 0, n); if (aces) { h.done = n.done = true; } // split aces get one card each
    if (BJ.score(h.cards).t === 21) h.done = true; return next(S);
  }));
  BJ.settle = S => {
    const b = S.bj, live = b.hands.some(h => BJ.score(h.cards).t <= 21), pn = b.hands.length === 1 && !b.hands[0].split && BJ.natural(b.hands[0].cards), dn = BJ.natural(b.dealer);
    if (live && !pn) while (true) { const d = BJ.score(b.dealer); if (d.t < 17) b.dealer.push(draw(b)); else break; }
    const dt = BJ.score(b.dealer).t; let back = 0, staked = 0; const lines = [];
    b.hands.forEach(h => {
      const t = BJ.score(h.cards).t, nat = pn && !h.split; staked += h.bet; let pay = 0, r;
      if (t > 21) r = 'bust'; else if (nat && dn) { r = 'push'; pay = h.bet; } else if (nat) { r = 'bj'; pay = h.bet * 2.5; } else if (dn) r = 'lose'; else if (dt > 21 || t > dt) { r = 'win'; pay = h.bet * 2; } else if (t === dt) { r = 'push'; pay = h.bet; } else r = 'lose';
      h.r = r; back += pay; lines.push(r);
    });
    back = Math.round(back); S.cash += back; const net = back - staked; b.net += net; b.phase = 'done'; b.res = { net, lines, dt };
    if (net > 0) L.ledger(S, 'inc', 'Casino winnings', net); else if (net < 0) L.ledger(S, 'exp', 'Casino losses', -net);
    b.msg = lines.includes('bj') ? 'Blackjack! Paid 3 to 2.' : net > 0 ? 'I won ' + U.money(net) + '.' : net < 0 ? (lines.every(x => x === 'bust') ? 'Bust. The house takes it.' : 'Dealer wins. I lost ' + U.money(-net) + '.') : 'Push. My bet comes back.';
    return L.note(b.msg, net > 0 ? 'good' : net < 0 ? 'bad' : '');
  };
  L.def('bj.leave', S => {
    const b = S.bj; if (!b || !b.open) return L.no('I am not at a table.'); if (b.phase === 'play') return L.no('Finish this hand first.');
    b.open = false; const n = b.net;
    if (!b.played) return L.ok(S, 'I sat at the blackjack table, watched a few hands and left without playing.');
    L.stat(S, 'happy', n > 0 ? Math.min(8, 2 + n / 5000) : n < 0 ? -Math.min(6, 1 + -n / 10000) : 1);
    return L.ok(S, 'I played ' + U.plural(b.played, 'hand') + ' of blackjack and ' + (n > 0 ? 'walked away up ' + U.money(n) : n < 0 ? 'walked away down ' + U.money(-n) : 'broke even') + '.', n > 0 ? 'good' : n < 0 ? 'bad' : '');
  });
})();
