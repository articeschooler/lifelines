/* ===== interface: framework and the four screens ===== */
(function () {
  const U = L.U, D = L.D, A = L.avatar, G = L.game, P = L.people, F = L.fin, h = U.esc;
  const UI = L.ui = { S: null, screen: 'menu', sheet: null, parent: null, person: null, tab: {}, inp: {}, modal: null, cfg: null, cstep: 'id', more: false, delta: null, fresh: false, armed: null, panels: {}, titles: {} };
  const $ = (s, r) => (r || document).querySelector(s);
  const SHIRTS = ['#7c5cf0', '#2dd4bf', '#f472b6', '#fb923c', '#60a5fa', '#a3e635', '#f87171', '#facc15'];
  const hash = s => { let n = 0; for (let i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) >>> 0; return n; };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const icon = L.art.icon;

  /* ---------- building blocks shared with the panels ---------- */
  UI.h = h;
  UI.toast = (msg, tone) => { if (!msg) return; const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast ' + (tone || ''); t.textContent = msg; box.appendChild(t); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3400); };
  L.hooks.toast = m => UI.toast(m, 'gold');
  UI.btn = (label, name, args, o) => { o = o || {}; return '<button class="btn ' + (o.cls || '') + '" data-do="' + name + '" data-args="' + h(JSON.stringify(args || [])) + '"' + (o.confirm ? ' data-confirm="1"' : '') + (o.dis ? ' disabled' : '') + '>' + label + '</button>'; };
  UI.go = (label, sheet, o) => { o = o || {}; return '<button class="btn ' + (o.cls || '') + '" data-ui="open" data-a="' + sheet + '"' + (o.tab ? ' data-b="' + o.tab + '"' : '') + '>' + label + '</button>'; };
  UI.card = (title, body, cls) => '<section class="card ' + (cls || '') + '">' + (title ? '<h3>' + title + '</h3>' : '') + body + '</section>';
  UI.kv = (k, v) => '<div class="kv"><span>' + k + '</span><b>' + v + '</b></div>';
  UI.bar = (label, v, color, text) => '<div class="bar"><div class="bar-top"><span>' + label + '</span><b>' + (text != null ? text : Math.round(v)) + '</b></div><div class="bar-track"><i style="width:' + U.clamp(v) + '%;background:' + (color || 'var(--accent)') + '"></i></div></div>';
  UI.row = (title, sub, right, cls) => '<div class="row ' + (cls || '') + '"><div class="row-main"><b>' + title + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>' + (right ? '<div class="row-side">' + right + '</div>' : '') + '</div>';
  UI.chips = (name, pre, items, cur) => '<div class="chips">' + items.map(it => UI.btn(h(it[1]), name, pre.concat([it[0]]), { cls: 'chip' + (String(it[0]) === String(cur) ? ' on' : '') })).join('') + '</div>';
  UI.pick = (key, items, cur) => '<div class="chips">' + items.map(it => '<button class="btn chip' + (String(it[0]) === String(cur) ? ' on' : '') + '" data-ui="set" data-a="' + h(key) + '" data-b="' + h(it[0]) + '">' + h(it[1]) + '</button>').join('') + '</div>';
  UI.tabs = (sheet, items, cur) => '<div class="tabs" role="tablist">' + items.map(it => '<button role="tab" aria-selected="' + (it[0] === cur) + '" class="tab' + (it[0] === cur ? ' on' : '') + '" data-ui="tab" data-a="' + sheet + '" data-b="' + it[0] + '">' + h(it[1]) + '</button>').join('') + '</div>';
  UI.input = (key, ph, text) => '<input class="inp" id="in-' + key + '" data-inp="' + key + '" value="' + h(UI.inp[key] == null ? '' : UI.inp[key]) + '" placeholder="' + h(ph) + '" inputmode="' + (text ? 'text' : 'decimal') + '" autocomplete="off" aria-label="' + h(ph) + '">';
  UI.goals = S => '<ul class="goals">' + (S.goals || []).map(x => { const g = L.legend.goal(x.id); return g ? '<li class="' + (x.done != null ? 'done' : '') + '"><i>' + (x.done != null ? L.art.icon('check') : '') + '</i><span>' + UI.h(g.text) + '</span>' + (x.done != null ? '<small>age ' + x.done + '</small>' : '') + '</li>' : ''; }).join('') + '</ul>';
  UI.note = (t, tone) => '<p class="note ' + (tone || '') + '">' + t + '</p>';
  UI.empty = t => '<p class="empty">' + t + '</p>';
  UI.pill = (t, tone) => '<span class="pill ' + (tone || '') + '">' + t + '</span>';
  UI.face = (p, cls) => '<span class="face ' + (cls || '') + (p.alive === false ? ' gone' : '') + '">' + A.render(p.look, p.age, { view: '22 8 156 184', sex: p.g, shirt: SHIRTS[hash(p.id || p.first) % SHIRTS.length] }) + '</span>';
  UI.DISCORD = 'https://discord.gg/mtnXyDs4P';
  UI.me = (S, cls, o) => '<span class="face ' + (cls || '') + '">' + A.render(S.look, S.age, Object.assign({ view: '22 8 156 184', sex: S.id && S.id.gender, shirt: S.look && S.look.top != null ? A.tops[S.look.top] : undefined, bg: S.look && S.look.bd != null ? A.backdrops[S.look.bd] : undefined, mood: S.st.happy < 28 ? 'sad' : S.st.happy > 82 ? 'glad' : '' }, o || {})) + '</span>';
  UI.amt = s => { const m = String(s == null ? '' : s).trim().replace(/[$,\s]/g, '').match(/^(\d*\.?\d+)([kmb])?$/i); return m ? Math.round(parseFloat(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1)) : 0; };
  UI.spark = vals => {
    if (vals.length < 2) return UI.empty('A few more years and a chart will appear here.');
    const w = 300, ht = 72, mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), rg = (mx - mn) || 1, pts = vals.map((v, i) => [4 + i * (w - 8) / (vals.length - 1), ht - 5 - (v - mn) / rg * (ht - 10)]), d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(''), last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + ht + '" preserveAspectRatio="none" role="img" aria-label="Net worth over time"><path d="' + d + 'L' + last[0] + ' ' + ht + 'L4 ' + ht + 'Z" fill="var(--accent)" opacity=".16"/><path d="' + d + '" fill="none" stroke="var(--accent2)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.5" fill="var(--accent2)"/></svg>';
  };
  UI.status = S => { const sp = P.of(S, ['spouse'])[0], fi = P.of(S, ['fiance'])[0], pa = P.of(S, ['partner'])[0], t = P.third(S), tl = t ? ' and ' + t.first : ''; return sp ? 'Married to ' + sp.first + tl : fi ? 'Engaged to ' + fi.first + tl : pa ? 'Dating ' + pa.first + tl : S.flags.widowed ? 'Widowed' : S.age < 14 ? 'Too young to date' : 'Single'; };

  /* ---------- rendering ---------- */
  const render = UI.render = () => { main(); sheet(); modal(); };
  UI.commit = () => { if (UI.S) L.save.write(UI.S); render(); };
  function main() {
    const root = $('#app'); document.body.dataset.screen = UI.screen;
    root.innerHTML = UI.screen === 'transfer' ? transferHTML() : UI.screen === 'challenges' ? challengesHTML() : UI.screen === 'hall' ? hallHTML() : UI.screen === 'menu' ? menuHTML() : UI.screen === 'create' ? createHTML() : UI.screen === 'game' ? gameHTML() : deathHTML();
    if (UI.screen === 'game') { const lg = $('#log'); if (lg) lg.scrollTop = lg.scrollHeight; }
  }
  function sheet() {
    const el = $('#sheet'), S = UI.S;
    if (!UI.sheet || !S || UI.screen !== 'game') { el.innerHTML = ''; el.hidden = true; return; }
    const old = $('.sheet-body', el), top = old && el.dataset.k === UI.sheet + '|' + (UI.person || '') ? old.scrollTop : 0, opening = el.hidden;
    let body; try { body = UI.panels[UI.sheet](S); } catch (e) { console.error(e); body = UI.empty('Something went wrong on this screen.'); }
    el.hidden = false; el.dataset.k = UI.sheet + '|' + (UI.person || '');
    el.innerHTML = '<div class="scrim" data-ui="close"></div><section class="sheet' + (opening ? ' in' : '') + '" role="dialog" aria-modal="true" aria-label="' + h(UI.titles[UI.sheet]) + '"><header class="sheet-h">' + (UI.person || UI.parent ? '<button class="ibtn" data-ui="back" aria-label="Back">' + icon('back') + '</button>' : '') + '<h2>' + h(UI.titles[UI.sheet]) + '</h2><button class="ibtn" data-ui="close" aria-label="Close">' + icon('close') + '</button></header><div class="sheet-body">' + body + '</div></section>';
    $('.sheet-body', el).scrollTop = top;
  }
  const CAT = { Politics: 'blue', Love: 'pink', Family: 'pink', Money: 'green', Work: 'green', Business: 'green', Crime: 'red', Prison: 'red', Basketball: 'orange', School: 'blue', Health: 'blue', Fame: 'gold', Social: 'violet', Life: 'violet' };
  let bjSeen = {}, bjNow = {}; const cardHTML = (c, i, hide, key) => { const fresh = key == null || i >= (bjSeen[key] || 0); if (key != null) bjNow[key] = Math.max(bjNow[key] || 0, i + 1); const nw = fresh ? ' new' : ''; if (hide) return '<i class="pc back' + nw + '" style="--d:' + i + '"></i>'; const r = c.slice(0, -1), s = c.slice(-1), red = s === '♥' || s === '♦'; return '<i class="pc' + (red ? ' red' : '') + nw + '" style="--d:' + (fresh ? i - (bjSeen[key] || 0) : 0) + '"><b>' + r + '</b><em>' + s + '</em><u>' + s + '</u></i>'; };
  function bjHTML(S) {
    const BJ = L.bj, b = S.bj || {}, play = b.phase === 'play', done = b.phase === 'done', h = play ? b.hands[b.cur] : null;
    const dCards = b.dealer || [], dShow = play ? [dCards[0]] : dCards, dScore = dCards.length ? (play ? BJ.score([dCards[0]]).t : BJ.score(dCards).t) : '';
    const bet = UI.inp.bjbet != null ? UI.inp.bjbet : (b.last || 100), mx = BJ.max(S);
    const hand = (x, i) => { const sc = BJ.score(x.cards), tag = x.r ? { win: ['Win', 'good'], bj: ['Blackjack', 'gold'], push: ['Push', ''], lose: ['Lose', 'bad'], bust: ['Bust', 'bad'] }[x.r] : sc.t > 21 ? ['Bust', 'bad'] : null; return '<div class="bj-hand' + (play && i === b.cur && b.hands.length > 1 ? ' cur' : '') + '"><div class="bj-cards">' + x.cards.map((c, j) => cardHTML(c, j, false, 'h' + i)).join('') + '</div><div class="bj-sc"><b>' + (sc.soft && sc.t < 21 ? 'Soft ' : '') + sc.t + '</b><span>' + U.short(x.bet) + (x.doubled ? ' · doubled' : '') + '</span>' + (tag ? '<i class="' + tag[1] + '">' + tag[0] + '</i>' : '') + '</div></div>'; };
    if (bjSeen._p !== b.played) bjSeen = {}; bjNow = {};
    let o = '<div class="bj-top"><div><small>Blackjack · pays 3 to 2</small><b>' + U.money(Math.max(0, S.cash)) + '</b></div><div class="bj-net ' + (b.net > 0 ? 'pos' : b.net < 0 ? 'neg' : '') + '"><small>Tonight</small><b>' + (b.net > 0 ? '+' : b.net < 0 ? '−' : '') + U.short(Math.abs(b.net || 0)) + '</b></div></div>';
    o += '<div class="felt"><div class="felt-arc">DEALER STANDS ON SOFT 17 · INSURANCE NOT OFFERED</div>';
    o += '<div class="bj-row dealer"><span class="bj-lab">Dealer' + (dCards.length ? ' · ' + dScore : '') + '</span><div class="bj-cards">' + (dCards.length ? dShow.map((c, j) => cardHTML(c, j, false, 'd')).join('') + (play ? cardHTML('', 1, true, 'dh') : '') : '<i class="pc ghost"></i><i class="pc ghost"></i>') + '</div></div>';
    o += '<div class="bj-msg ' + (done ? (b.res.net > 0 ? 'good' : b.res.net < 0 ? 'bad' : '') : '') + '">' + (done ? h_(b.msg) : play ? (b.hands.length > 1 ? 'Playing hand ' + (b.cur + 1) + ' of ' + b.hands.length : 'Your move') : 'Place your bet') + '</div>';
    o += '<div class="bj-row you">' + (b.hands && b.hands.length && (play || done) ? '<div class="bj-hands">' + b.hands.map(hand).join('') + '</div>' : '<div class="bj-cards"><i class="pc ghost"></i><i class="pc ghost"></i></div>') + '<span class="bj-lab">You</span></div></div>';
    if (play) o += '<div class="bj-acts"><button class="btn primary" data-ui="bj" data-a="hit">Hit</button><button class="btn" data-ui="bj" data-a="stand">Stand</button><button class="btn" data-ui="bj" data-a="double"' + (BJ.canDouble(S, b, h) ? '' : ' disabled') + '>Double</button><button class="btn" data-ui="bj" data-a="split"' + (BJ.canSplit(S, b, h) ? '' : ' disabled') + '>Split</button></div>';
    else o += '<div class="bj-bet"><div class="chips-row">' + [10, 100, 1000, 10000, 100000].filter(v => v <= mx).map(v => '<button class="chip-c c' + v + '" data-ui="bjchip" data-a="' + v + '"><span>' + U.short(v).replace('$', '') + '</span></button>').join('') + '</div><div class="bj-betline"><button class="link" data-ui="bjchip" data-a="0">Clear</button><b>Bet ' + U.money(bet) + '</b><button class="link" data-ui="bjchip" data-a="x2">×2</button></div><div class="bj-acts two"><button class="btn primary" data-ui="bj" data-a="deal"' + (bet < BJ.MIN || bet > S.cash ? ' disabled' : '') + '>' + (done ? 'Deal again' : 'Deal') + '</button><button class="btn" data-ui="bj" data-a="leave">Leave table</button></div><p class="bj-fine">Table limits ' + U.money(BJ.MIN) + ' to ' + U.money(mx) + '</p></div>';
    if (play || done) bjSeen = Object.assign({ _p: b.played }, bjNow);
    return o;
  }
  const h_ = s => h(s || '');
  function modal() {
    const el = $('#modal'), S = UI.S, m = UI.modal;
    if (!m || !S) { el.innerHTML = ''; el.hidden = true; return; }
    let html;
    if (m.kind === 'event') {
      const ev = L.events.current(S); if (!ev) { UI.modal = null; return modal(); }
      html = '<div class="m-tag ' + (CAT[ev.cat] || 'violet') + '"><i></i>' + h(ev.cat) + '</div>' + (ev.title ? '<h2>' + h(ev.title) + '</h2>' : '') + '<p class="m-text">' + h(ev.text) + '</p><div class="m-choices">' + ev.choices.map(c => '<button class="m-choice" data-ui="choose" data-a="' + c.i + '"' + (c.ok ? '' : ' disabled') + '><span>' + h(c.label) + '</span>' + (c.ok ? '' : '<small>Not possible right now</small>') + '</button>').join('') + '</div>';
    } else if (m.kind === 'bj') { html = bjHTML(S); el.hidden = false; el.innerHTML = '<div class="scrim dark"></div><div class="modal bjm" role="dialog" aria-modal="true" aria-label="Blackjack">' + html + '</div>'; return; }
    else html = '<div class="m-tag ' + (m.tone === 'good' ? 'green' : m.tone === 'bad' ? 'red' : 'violet') + '"><i></i>What happened</div><p class="m-text big">' + h(m.text) + '</p><button class="btn primary wide" data-ui="next">Continue</button>';
    el.hidden = false; el.innerHTML = '<div class="scrim dark"></div><div class="modal" role="dialog" aria-modal="true">' + html + '</div>';
    setTimeout(() => { const b = $('.modal button:not([disabled])', el); if (b) b.focus({ preventScroll: true }); }, 40);
  }

  /* ---------- menu ---------- */
  function menuHTML() {
    const sv = L.save.read(), m = L.save.meta(), got = Object.keys(m.ach || {}).length;
    let life = '';
    if (sv) { let net = 0; try { net = F.net(sv); } catch (e) {} life = '<button class="life-c' + (sv.alive ? '' : ' gone') + '" data-ui="continue"><span class="life-av">' + A.render(sv.look, sv.age, { sex: sv.id && sv.id.gender, view: '22 8 156 184', mood: sv.alive ? '' : 'sad' }) + '</span><span class="life-t"><small>' + (sv.alive ? 'Continue your life' : 'Your last life') + '</small><b>' + h(sv.id.first + ' ' + sv.id.last) + '</b><span>' + (sv.alive ? 'Age ' + sv.age + ' · ' + h(sv.id.city) : 'Died at ' + sv.age) + ' · ' + U.short(net) + '</span></span>' + icon('arrow') + '</button>'; }
    const tile = (ui, a, ic, t, sub, cls) => '<button class="m-tile ' + (cls || '') + '" data-ui="' + ui + '"' + (a ? ' data-a="' + a + '"' : '') + '><i>' + icon(ic) + '</i><b>' + t + '</b><small>' + sub + '</small></button>';
    return '<main class="menu"><div class="menu-in"><div class="menu-top"><div class="menu-sun"></div><h1>Life<em>Lines</em></h1><p class="tag">One year at a time. Every choice follows you to the end.</p></div>' + life +
      '<div class="m-grid">' + tile('new', '', 'plus', 'New life', 'Start from birth', sv ? '' : 'hot') + tile('screen', 'challenges', 'trophy', 'Challenges', Object.keys(m.challenges || {}).length + ' of ' + L.legend.CHALLENGES.length + ' beaten') + tile('screen', 'hall', 'story', 'Hall of lives', Object.keys(m.ribbons || {}).length + ' of ' + L.legend.RIBBONS.length + ' ribbons') + tile('screen', 'transfer', 'arrow', 'Transfer save', 'Move to another device') + '</div>' +
      '<a class="m-discord" href="' + UI.DISCORD + '" target="_blank" rel="noopener"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="9.5" r="1.3" fill="currentColor"/><circle cx="15" cy="9.5" r="1.3" fill="currentColor"/></svg></i><span><b>Join the LifeLines Discord</b><small>Share your wildest lives, report bugs, suggest features</small></span><em>Join</em></a>' +
      (m.lives ? '<div class="m-stats"><div><b>' + m.lives + '</b><span>' + (m.lives === 1 ? 'life' : 'lives') + ' lived</span></div><div><b>' + (m.oldest || 0) + '</b><span>oldest age</span></div><div><b>' + U.short(m.richest || 0) + '</b><span>richest</span></div><div><b>' + got + '/' + G.ACH.length + '</b><span>achievements</span></div></div>' : '') +
      (sv ? '<button class="btn ghost" data-ui="wipe" data-confirm="1">Delete saved life</button>' : '') + (L.save.ok ? '' : '<p class="menu-meta warn">This browser is blocking saves. Your life will not survive a refresh.</p>') + '</div></main>';
  }

  /* ---------- challenges and the hall of lives ---------- */
  function challengesHTML() {
    const m = L.save.meta(), done = m.challenges || {};
    return '<main class="create"><div class="c-shell"><header class="c-top"><button class="ibtn" data-ui="menu" aria-label="Back">' + icon('back') + '</button><div class="c-title"><small>Play a different way</small><h1>Challenges</h1></div></header>' +
      '<p class="mute" style="margin:-4px 2px 14px">Pick a goal, then build your character. Beat it in any life and it stays checked forever.</p><div class="chal">' +
      L.legend.CHALLENGES.map(c => '<button class="chal-c' + (done[c.id] ? ' won' : '') + '" data-ui="challenge" data-a="' + c.id + '"><span class="chal-i">' + (done[c.id] ? icon('check') : icon('trophy')) + '</span><span><b>' + h(c.name) + '</b><small>' + h(c.desc) + '</small>' + (done[c.id] ? '<em>Beaten ' + (done[c.id] > 1 ? done[c.id] + ' times' : '') + '</em>' : '') + '</span>' + icon('arrow') + '</button>').join('') + '</div></div></main>';
  }
  function transferHTML() {
    const has = !!L.save.read();
    return '<main class="create"><div class="c-shell"><header class="c-top"><button class="ibtn" data-ui="menu" aria-label="Back">' + icon('back') + '</button><div class="c-title"><small>Move your progress</small><h1>Transfer save</h1></div></header>' +
      '<section class="c-card"><div class="c-q"><span class="c-num">01</span><h2>Copy from here</h2></div><p class="mute small">Makes a code holding your current life, saved life, challenges and Hall of lives.</p>' +
      (has || Object.keys(L.save.meta()).length ? '<div class="btns"><button class="btn primary" data-ui="xport">Create save code</button><button class="btn" data-ui="xcopy"' + (UI.xcode ? '' : ' disabled') + '>Copy code</button></div>' + (UI.xcode ? '<textarea class="inp xcode" readonly id="xout" aria-label="Your save code">' + h(UI.xcode) + '</textarea><p class="note">' + Math.round(UI.xcode.length / 1024) + ' KB code. If Copy does not work, tap the box, select all and copy.</p>' : '') : '<p class="empty">There is no save on this device yet.</p>') + '</section>' +
      '<section class="c-card first"><div class="c-q"><h2>Send to my site</h2></div><p class="mute small">One tap: opens lifelines.articeschooler.workers.dev with this save already loaded.</p>' + (UI.xlink ? '<div class="btns"><a class="btn primary" href="' + h(UI.xlink) + '" target="_blank" rel="noopener">Open my site with this save</a></div>' : '<div class="btns"><button class="btn primary" data-ui="xsend">Get my send link</button></div>') + '</section>' +
      'section class="c-card"><div class="c-q"><span class="c-num">02</span><h2>Paste on the new site</h2></div><p class="mute small">This replaces any save already here.</p><textarea class="inp xcode" id="xin" placeholder="Paste your save code" aria-label="Paste save code"></textarea><div class="btns"><button class="btn primary" data-ui="ximport" data-confirm="1">Load this save</button></div>' + (UI.xmsg ? '<p class="note ' + UI.xmsg[1] + '">' + h(UI.xmsg[0]) + '</p>' : '') + '</section></div></main>';
  }
  function hallHTML() {
    const m = L.save.meta(), hall = m.hall || [], rb = m.ribbons || {};
    return '<main class="create"><div class="c-shell"><header class="c-top"><button class="ibtn" data-ui="menu" aria-label="Back">' + icon('back') + '</button><div class="c-title"><small>Every life you have lived</small><h1>Hall of lives</h1></div></header>' +
      '<section class="c-card"><div class="c-q"><h2>Past lives</h2></div>' + (hall.length ? hall.map(x => '<div class="hall-r">' + (x.look ? '<span class="face sm gone">' + A.render(x.look, Math.min(x.age, 70), { view: '22 8 156 184' }) + '</span>' : '') + '<div><b>' + h(x.name) + '</b><small>' + x.by + '–' + x.died + ' · age ' + x.age + ' · ' + U.short(x.net) + (x.gen > 1 ? ' · gen ' + x.gen : '') + '</small><span class="rib-tag">' + h(x.rname) + '</span></div><em class="hall-g">' + x.grade + '</em></div>').join('') : '<p class="empty">No lives finished yet. Live one to the end.</p>') + '</section>' +
      '<section class="c-card"><div class="c-q"><h2>Ribbons</h2><span class="mute small" style="margin-left:auto">' + Object.keys(rb).length + ' of ' + L.legend.RIBBONS.length + '</span></div><div class="ribbons">' + L.legend.RIBBONS.map(r => '<div class="rib' + (rb[r.id] ? ' on' : '') + '" title="' + h(r.desc) + '"><i></i><b>' + h(rb[r.id] ? r.name + (rb[r.id] > 1 ? ' ×' + rb[r.id] : '') : '???') + '</b><small>' + h(r.desc) + '</small></div>').join('') + '</div></section></div></main>';
  }

  /* ---------- creator ---------- */
  const CATS = { bd: ['Backdrop', 'c'], top: ['Outfit', 'c'], skin: ['Skin', 'c'], face: ['Face'], eyes: ['Eyes'], eyeColor: ['Eye color', 'c'], brows: ['Brows'], nose: ['Nose'], mouth: ['Mouth'], hair: ['Hair'], hairColor: ['Hair color', 'c'], beard: ['Beard'], stache: ['Mustache'], glasses: ['Glasses'], piercing: ['Piercings'], freckles: ['Freckles'], scar: ['Scars'], tattoo: ['Tattoos'] };
  const CHECK = '<svg viewBox="0 0 24 24" class="ck" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
  const newCfg = () => { const id = G.identity(); return { id, look: A.random(id.gender), traits: L.legend.randomTraits() }; };
  /* creator, step one: a live preview of the person plus every choice that shapes their start */
  const BG_ICON = { poor: 1, working: 2, middle: 3, upper: 4, rich: 5 };
  const frameHTML = (look, cls) => '<div class="pf ' + (cls || '') + '"><div class="pf-mat"><div class="pf-art">' + A.render(look, 25, { view: '22 8 156 184', bg: A.backdrops[look.bd || 0], shirt: A.tops[look.top || 0] }) + '</div></div></div>';
  function heroHTML(c, id, look) {
    const tr = (c.traits || []).map(t => L.legend.TRAITS[t] && L.legend.TRAITS[t].name).filter(Boolean), bg = D.backgrounds.find(b => b.id === id.bg);
    return '<div class="gallery"><div class="g-light"></div>' + frameHTML(look) + '<div class="plate"><b id="cname">' + h((id.first || 'Your') + ' ' + (id.last || 'Name')) + '</b><span>Born ' + MONTHS[(id.month || 1) - 1] + ' ' + id.day + ', ' + id.by + ' · ' + h(id.city + ', ' + id.country) + '</span></div><div class="hero-tags">' + (bg ? '<i>' + h(bg.name) + '</i>' : '') + tr.map(t => '<i class="t">' + h(t) + '</i>').join('') + '</div></div>';
  }
  function step1HTML(c, id, look, chal) {
    const f = (k, label, ph) => '<label class="fld"><span>' + label + '</span><input class="inp" data-bind="' + k + '" value="' + h(id[k] || '') + '" maxlength="20" placeholder="' + ph + '" autocomplete="off"></label>';
    const sel = (k, label, opts, cur) => '<label class="fld"><span>' + label + '</span><select class="inp" data-bind="' + k + '">' + opts.map(o => '<option value="' + h(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + h(o[1]) + '</option>').join('') + '</select></label>';
    const years = []; for (let y = 2020; y >= 1950; y--) years.push([y, y]);
    const sec = (n, t, inner, extra) => '<section class="c-card"><div class="c-q"><span class="c-num">' + n + '</span><h2>' + t + '</h2>' + (extra || '') + '</div>' + inner + '</section>';
    return sec('01', 'Name', '<div class="name-row"><div class="fld-grid">' + f('first', 'First name', 'First') + f('last', 'Last name', 'Last') + '</div><button class="ibtn dice" data-ui="rname" aria-label="Random name">' + icon('dice') + '</button></div>') +
      sec('02', 'Gender', '<div class="seg">' + D.genders.map(g => '<button class="' + (g[0] === id.gender ? 'on' : '') + '" data-ui="gender" data-a="' + g[0] + '" aria-pressed="' + (g[0] === id.gender) + '"><b>' + h(g[1]) + '</b><small>' + h(g[2]) + '</small></button>').join('') + '</div>') +
      sec('03', 'Birthday and home', '<div class="fld-grid three">' + sel('month', 'Month', MONTHS.map((m, i) => [i + 1, m]), id.month) + sel('day', 'Day', Array.from({ length: 28 }, (_, i) => [i + 1, i + 1]), id.day) + sel('by', 'Year', years, id.by) + '</div><div class="fld-grid">' + sel('country', 'Country', Object.keys(D.countries).map(k => [k, k]), id.country) + sel('city', 'City', D.countries[id.country].cities.map(k => [k, k]), id.city) + '</div>') +
      sec('04', 'Family', (chal && chal.setup ? '<p class="note">The ' + h(chal.name) + ' challenge sets your family background.</p>' : '') + '<div class="fam">' + D.backgrounds.map(b => { const n = BG_ICON[b.id] || 3; return '<button class="fam-c' + (b.id === id.bg ? ' on' : '') + '" data-ui="bg" data-a="' + b.id + '"' + (chal && chal.setup ? ' disabled' : '') + '><span class="fam-m">' + [1, 2, 3, 4, 5].map(i => '<i class="' + (i <= n ? 'f' : '') + '"></i>').join('') + '</span><b>' + b.name + '</b><small>' + b.desc + '</small></button>'; }).join('') + '</div>') +
      sec('05', 'Personality', '<div class="traits">' + Object.keys(L.legend.TRAITS).map(k => { const t = L.legend.TRAITS[k], on = (c.traits || []).includes(k); return '<button class="trait' + (on ? ' on' : '') + '" data-ui="trait" data-a="' + k + '" aria-pressed="' + on + '"><b>' + (on ? icon('check') : '') + t.name + '</b><small>' + t.desc + '</small></button>'; }).join('') + '</div>', '<span class="c-hint">' + (c.traits || []).length + ' of 2</span>');
  }
  function createHTML() {
    const c = UI.cfg, id = c.id, look = c.look, step1 = UI.cstep !== 'look', chal = UI.challenge ? L.legend.challenge(UI.challenge) : null; if (chal && chal.setup) chal.setup(id); let body;
    look.sex = id.gender;
    if (!step1) {
      const row = k => {
        const cat = CATS[k]; let opts;
        if (cat[1]) { const list = k === 'skin' ? A.skin : k === 'eyeColor' ? A.eyeColors : k === 'bd' ? A.backdrops : k === 'top' ? A.tops : A.hairColors; opts = list.map((col, i) => '<button class="sw' + (k === 'eyeColor' ? ' eye' : '') + (look[k] === i ? ' on' : '') + '" style="--c:' + col + '" data-ui="look" data-a="' + k + '" data-b="' + i + '" aria-label="' + cat[0] + ' ' + (i + 1) + '" aria-pressed="' + (look[k] === i) + '">' + CHECK + '</button>').join(''); }
        else opts = A.lists[k].map((nm, i) => '<button class="thumb' + (look[k] === i ? ' on' : '') + '" data-ui="look" data-a="' + k + '" data-b="' + i + '" aria-label="' + h(cat[0] + ': ' + nm) + '" aria-pressed="' + (look[k] === i) + '"><span class="t-art">' + A.render(Object.assign({}, look, { [k]: i }), 25, { view: A.crops[k], shirt: '#3b3550' }) + '</span><span class="t-n">' + h(nm) + '</span>' + (look[k] === i ? '<i class="t-ok">' + CHECK + '</i>' : '') + '</button>').join('');
        return '<div class="c-row"><div class="c-lab"><span>' + cat[0] + '</span>' + (cat[1] ? '' : '<em>' + h(A.lists[k][look[k]] || '') + '</em>') + '</div><div class="opts" data-k="' + k + '">' + opts + '</div></div>';
      };
      const sec = (t, keys) => '<section class="c-sec"><h3>' + t + '</h3>' + keys.map(row).join('') + '</section>';
      body = sec('Portrait', ['bd', 'top']) + sec('Face', ['skin', 'face', 'eyes', 'eyeColor', 'brows', 'nose', 'mouth']) + sec('Hair', ['hair', 'hairColor']) + sec('Facial hair', ['beard', 'stache']) + sec('Accessories', ['glasses', 'piercing']) +
        '<section class="c-sec"><button class="c-more" data-ui="more" aria-expanded="' + UI.more + '"><b>More details</b><span>Freckles, scars, tattoos ' + (UI.more ? '−' : '+') + '</span></button>' + (UI.more ? ['freckles', 'scar', 'tattoo'].map(row).join('') : '') + '</section>';
    } else {
      body = step1HTML(c, id, look, chal);
    }
    return '<main class="create"><div class="c-shell"><header class="c-top"><button class="ibtn" data-ui="' + (step1 ? 'menu' : 'step') + '"' + (step1 ? '' : ' data-a="id"') + ' aria-label="Back">' + icon('back') + '</button><div class="c-title"><small>' + (chal ? 'Challenge · ' + h(chal.name) : 'New life') + '</small><h1>' + (step1 ? 'Who are you?' : 'How do you look?') + '</h1></div>' + (step1 && !chal ? '<button class="btn sm quick" data-ui="quick">' + icon('dice') + 'Surprise me</button>' : '') + '</header>' +
      '<div class="c-steps"><button class="c-st' + (step1 ? ' on' : ' done') + '" data-ui="step" data-a="id"><i></i>Name and details</button><button class="c-st' + (step1 ? '' : ' on') + '" data-ui="step" data-a="look"><i></i>Appearance</button></div>' +
      (step1 ? heroHTML(c, id, look) : '<div class="c-stage"><div class="c-spot"></div>' + frameHTML(look, 'sm') + '<div class="c-name"><b id="cname">' + h((id.first || 'Your') + ' ' + (id.last || 'Name')) + '</b><span>' + h(id.city + ', ' + id.country) + '</span></div></div>') + body + '</div>' +
      '<div class="c-dock"><button class="cbtn rand" data-ui="' + (step1 ? 'randall' : 'randlook') + '" aria-label="Randomize">' + icon('dice') + '<span>Randomize</span></button><button class="cbtn next" data-ui="' + (step1 ? 'step' : 'begin') + '"' + (step1 ? ' data-a="look"' : '') + '>' + (step1 ? 'Next: appearance' : 'Begin life') + icon('arrow') + '</button></div></main>';
  }

  /* ---------- game ---------- */
  function gameHTML() {
    const S = UI.S, st = S.st, d = UI.delta && UI.delta.age === S.age ? UI.delta : null, banners = [];
    if (S.prison) banners.push('<div class="banner bad"><b>' + (S.prison.juv ? 'In juvenile detention.' : 'In prison.') + '</b> ' + U.plural(Math.max(1, S.prison.years - S.prison.served), 'year') + ' to go. <button class="link" data-ui="open" data-a="crime">Prison life</button></div>');
    if (S.wanted) banners.push('<div class="banner bad"><b>I am a fugitive.</b> If I stay hidden, the case may go cold.</div>');
    if (S.pending.length) banners.push('<div class="banner"><b>A decision is waiting.</b> <button class="link" data-ui="event">Open it</button></div>');
    const groups = []; S.log.forEach(x => { let g = groups[groups.length - 1]; if (!g || g.a !== x.a) { g = { a: x.a, items: [] }; groups.push(g); } g.items.push(x); });
    const fresh = UI.fresh; UI.fresh = false;
    const log = groups.map((g, i) => '<section class="lg' + (fresh && i === groups.length - 1 ? ' new' : '') + '"><div class="lg-age" aria-label="Age ' + g.a + '"><b>' + g.a + '</b><span>' + (S.year - (S.age - g.a)) + '</span></div><div class="lg-body">' + g.items.map(x => '<p class="' + x.k + '">' + h(x.t) + '</p>').join('') + '</div></section>').join('');
    const C = 2 * Math.PI * 21;
    const ring = (label, k, ic, col) => { const v = Math.round(U.clamp(st[k])), dv = d ? Math.round(d[k] || 0) : 0; return '<div class="ring' + (v < 25 ? ' low' : '') + '" style="--c:' + col + '" role="img" aria-label="' + label + ' ' + v + ' percent"><div class="ring-g"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="21" class="rt"/><circle cx="25" cy="25" r="21" class="rv" stroke-dasharray="' + (C * v / 100).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg><b>' + v + '</b>' + (dv ? '<em class="' + (dv > 0 ? 'up' : 'down') + '">' + (dv > 0 ? '+' : '') + dv + '</em>' : '') + '</div><span>' + icon(ic) + label + '</span></div>'; };
    const nb = (sheetName, ic, label, tint) => '<button class="dk" style="--t:' + tint + '" data-ui="open" data-a="' + sheetName + '"><i>' + icon(ic) + '</i><span>' + label + '</span></button>';
    const stage = S.age < 5 ? 'baby' : S.age < 13 ? 'child' : S.age < 18 ? 'teen' : S.age < 30 ? 'young' : S.age < 60 ? 'adult' : 'elder', STG = { baby: 'Baby', child: 'Childhood', teen: 'Teen years', young: 'Young adult', adult: 'Adulthood', elder: 'Golden years' };
    return '<main class="game" data-stage="' + stage + '">' +
      '<header class="hud"><div class="hud-bar"><button class="ibtn" data-ui="open" data-a="story" aria-label="Menu and life story">' + icon('menu') + '</button><span class="brand">Life<em>Lines</em></span><span class="hud-when">' + STG[stage] + ' · ' + S.year + (S.gen > 1 ? ' · Gen ' + S.gen : '') + '</span></div>' +
      '<div class="hud-id">' + UI.me(S, 'who-av') + '<div class="who-id"><b>' + h(S.id.first + ' ' + S.id.last) + '</b><span>Age ' + S.age + ' · ' + h(G.occupation(S)) + '</span></div><button class="who-bal" data-ui="open" data-a="money" aria-label="Finances"><b class="' + (S.cash < 0 ? 'neg' : '') + '">' + U.money(S.cash) + '</b><span>' + (d && d.cash ? '<i class="' + (d.cash > 0 ? 'up' : 'down') + '">' + (d.cash > 0 ? '+' : '−') + U.short(Math.abs(d.cash)) + ' this year</i>' : 'Balance') + '</span></button></div>' +
      '<div class="rings">' + ring('Happy', 'happy', 'fun', '#ffc857') + ring('Health', 'health', 'heart', '#ff7a8a') + ring('Smarts', 'smarts', 'bulb', '#6cb6ff') + ring('Looks', 'looks', 'eye', '#d29bff') + ring('Fitness', 'fit', 'dumbbell', '#7ee08f') + '</div></header>' +
      '<section class="log" id="log" tabindex="0" aria-label="Life story">' + log + banners.join('') + '</section>' +
      '<footer class="dock"><nav class="dk-tabs" aria-label="Life sections">' + nb('job', 'job', 'Career', '#ffb27a') + nb('assets', 'assets', 'Assets', '#5fd4c4') + nb('people', 'people', 'People', '#ff8fb8') + nb('hub', 'more', 'Activities', '#b9a2ff') + '</nav>' +
      '<button class="age-go" data-ui="age" aria-label="Age up one year"><span><b>Age up</b><small>Turn ' + (S.age + 1) + '</small></span><i>' + icon('arrow') + '</i></button></footer></main>';
  }
  function ageUp() {
    const S = UI.S; if (!S || !S.alive) return;
    if (S.pending.length) { UI.modal = { kind: 'event' }; return modal(); }
    const b = Object.assign({ cash: S.cash }, S.st); G.ageUp(S); L.save.write(S);
    if (!S.alive) { UI.screen = 'death'; UI.sheet = null; UI.modal = null; render(); window.scrollTo(0, 0); return; }
    UI.delta = { age: S.age, cash: Math.round(S.cash - b.cash) }; ['happy', 'health', 'smarts', 'looks', 'fit'].forEach(k => { UI.delta[k] = S.st[k] - b[k]; }); UI.fresh = true;
    if (S.pending.length) UI.modal = { kind: 'event' };
    render();
  }

  /* ---------- death ---------- */
  function deathHTML() {
    const S0 = UI.S; if (!S0.sealed) { if (!S0.final) G.finish(S0); else L.legend.seal(S0); }
    const rib = S0.ribbon ? L.legend.RIBBONS.find(x => x.id === S0.ribbon) : null, newRib = rib && (L.save.meta().ribbons || {})[rib.id] === 1;
    const S = UI.S, f = S.final || { rating: G.rating(S), net: F.net(S), peak: S.peak || 0 }, heirs = G.heirs(S), achs = G.ACH.filter(a => S.ach[a.id]), kids = P.kids(S), pa = S.paths, extra = [];
    if (S.nba && S.nba.yrs) extra.push('NBA: ' + U.plural(S.nba.yrs, 'season') + ', ' + U.plural(S.nba.rings, 'ring') + ', ' + S.nba.allstar + '× All-Star, ' + S.nba.mvp + '× MVP');
    if (pa.ufc && pa.ufc.w + pa.ufc.l) extra.push('UFC record ' + pa.ufc.w + '-' + pa.ufc.l + (pa.ufc.belts ? ', ' + U.plural(pa.ufc.belts, 'title') : ''));
    if (pa.music && pa.music.albums) extra.push(U.plural(pa.music.albums, 'album') + ', ' + U.plural(pa.music.hits, 'hit'));
    if (pa.mafia && pa.mafia.yrs) extra.push('Ran a crime family for ' + U.plural(pa.mafia.yrs, 'year')); if (pa.dealer && pa.dealer.yrs) extra.push('Dealt for ' + U.plural(pa.dealer.yrs, 'year'));
    const jobs = S.jobHist.length || extra.length ? S.jobHist.filter(j => j.y > 0).slice(-6).map(j => '<li>' + h(j.t) + ' <span class="mute">' + U.plural(j.y, 'yr') + '</span></li>').join('') + extra.map(x => '<li>' + h(x) + '</li>').join('') : '<li class="mute">Never held a steady job</li>';
    const sp = S.people.filter(p => p.role === 'spouse' || p.wed != null).map(P.full);
    return '<main class="death"><div class="death-in"><section class="stone">' + UI.me(S, 'grave', { mood: '' }) + '<h1>' + h(S.id.first + ' ' + S.id.last) + '</h1><p class="mute">' + S.id.by + ' – ' + S.death.year + ' · ' + h(S.death.cause) + '</p><div class="grade"><b>' + G.grade(f.rating) + '</b><span>Life score ' + f.rating + ' of 100</span></div>' + (rib ? '<div class="ribbon-b"><small>Remembered as</small><b>' + h(L.legend.ribbonName(S, rib)) + '</b><span>' + h(rib.desc) + '</span>' + (newRib ? '<em>New ribbon!</em>' : '') + '</div>' : '') + '</section>' +
      (S.goals ? UI.card('Bucket list · ' + L.legend.goalsDone(S) + ' of ' + S.goals.length, UI.goals(S)) : '') + (S.challenge ? UI.card('Challenge', '<p><b>' + h(L.legend.challenge(S.challenge.id).name) + '</b> · ' + (S.challenge.done != null ? '<span class="pos">Beaten at age ' + S.challenge.done + '</span>' : '<span class="neg">Not completed</span>') + '</p>') : '') +
      '<section class="tiles"><div><b>' + S.age + '</b><span>Years lived</span></div><div><b>' + U.short(f.net) + '</b><span>Final net worth</span></div><div><b>' + U.short(f.peak) + '</b><span>Peak net worth</span></div><div><b>' + achs.length + '/' + G.ACH.length + '</b><span>Achievements</span></div></section>' +
      '<div class="two">' + UI.card('Work', '<ul class="plain">' + jobs + '</ul><p class="mute small">' + (S.edu.degrees.length ? S.edu.degrees.map(x => D.degName[x]).join(', ') : 'No diploma') + '</p>') + UI.card('Family', '<p>' + (sp.length ? 'Married ' + h(U.list(sp)) : 'Never married') + '</p><ul class="plain">' + (kids.length ? kids.map(k => '<li>' + h(k.first) + ' <span class="mute">' + (k.alive ? 'age ' + k.age : 'passed away') + '</span></li>').join('') : '<li class="mute">No children</li>') + '</ul>') + '</div>' +
      (achs.length ? UI.card('Achievements', '<div class="ach-row">' + achs.map(a => '<span class="pill gold">' + h(a.name) + '</span>').join('') + '</div>') : '') +
      UI.card('Life story', '<ol class="timeline">' + S.story.map(e => '<li><b>' + e.a + '</b><span>' + h(e.t) + '</span></li>').join('') + '</ol>') +
      (heirs.length ? UI.card('Carry on the family', '<p class="mute">Keep playing as one of your children. They keep their own face and take on your world: money, property, businesses, family, friends and old grudges.</p><div class="heirs">' + heirs.map(c => { const pv = G.preview(S, c.id, false); return '<button class="heir" data-ui="heir" data-a="' + c.id + '">' + UI.face(c, 'sm') + '<span><b>' + h(P.full(c)) + '</b><small>Age ' + c.age + ' · ' + U.short(pv.cash) + (pv.assets ? ' · ' + U.plural(pv.assets, 'property', 'properties') : '') + (pv.biz ? ' · ' + U.plural(pv.biz, 'business', 'businesses') : '') + ' · ' + U.plural(pv.contacts, 'contact') + (pv.mafia ? ' · the family business' : '') + '</small></span>' + icon('arrow') + '</button>'; }).join('') + '</div>') : '') +
      '<div class="death-btns"><button class="btn primary" data-ui="new">Start a new life</button><button class="btn" data-ui="menu">Main menu</button></div></div></main>';
  }

  /* ---------- interface actions ---------- */
  const ev = S => { if (S.pending.length && !UI.modal) UI.modal = { kind: 'event' }; };
  const ACT = UI.acts = {
    bjsit() { const S = UI.S, r = L.run(S, 'bj.sit', []); if (r && r.ok === false) return UI.toast(r.msg, 'bad'); UI.inp.bjbet = S.bj.last || Math.min(100, Math.max(10, S.cash)); UI.modal = { kind: 'bj' }; modal(); },
    bjchip(d) { const S = UI.S, cur = UI.inp.bjbet != null ? UI.inp.bjbet : 0, mx = Math.min(L.bj.max(S), Math.max(0, S.cash)); UI.inp.bjbet = d.a === '0' ? 0 : d.a === 'x2' ? Math.min(mx, cur * 2) : Math.min(mx, cur + +d.a); modal(); },
    bj(d) { const S = UI.S; if (d.a === 'leave') { const r = L.run(S, 'bj.leave', []); if (r && r.ok === false) return UI.toast(r.msg, 'bad'); UI.modal = null; L.save.write(S); render(); return UI.toast(r.msg, r.tone); }
      const r = L.run(S, 'bj.' + d.a, d.a === 'deal' ? [UI.inp.bjbet] : []); if (r && r.ok === false) UI.toast(r.msg, 'bad'); if (S.bj && S.bj.phase === 'done') { UI.inp.bjbet = Math.min(S.bj.last, Math.max(0, S.cash)); L.save.write(S); } modal(); main(); },
    screen(d) { UI.screen = d.a; UI.sheet = null; UI.modal = null; render(); window.scrollTo(0, 0); },
    challenge(d) { ACT.new(); UI.challenge = d.a; main(); },
    async xport() { UI.xmsg = null; try { UI.xcode = await L.save.exportCode(); } catch (e) { UI.xmsg = ['Could not make a code: ' + e.message, 'bad']; } main(); },
    async xsend() { try { UI.xlink = 'https://lifelines.articeschooler.workers.dev/#save=' + encodeURIComponent(await L.save.exportCode()); } catch (e) { UI.xmsg = ['Could not make a link: ' + e.message, 'bad']; } main(); },
    async xcopy() { try { await navigator.clipboard.writeText(UI.xcode); UI.toast('Save code copied.', 'good'); } catch (e) { const t = $('#xout'); if (t) { t.focus(); t.select(); } UI.toast('Select the code and copy it.'); } },
    async ximport() { const t = $('#xin'), v = t ? t.value : ''; if (!v.trim()) { UI.xmsg = ['Paste a save code first.', 'bad']; return main(); } try { const ok = await L.save.importCode(v); UI.xmsg = null; UI.xcode = null; UI.toast(ok ? 'Save loaded. Welcome back.' : 'Progress loaded.', 'good'); if (ok) return ACT.continue(); UI.screen = 'menu'; render(); } catch (e) { UI.xmsg = [e.message || 'That code did not work.', 'bad']; main(); } },
    trait(d) { const t = UI.cfg.traits = UI.cfg.traits || [], i = t.indexOf(d.a); if (i >= 0) t.splice(i, 1); else { if (t.length >= 2) t.shift(); t.push(d.a); } keepScroll(main); },
    menu() { UI.challenge = null; UI.screen = 'menu'; UI.sheet = null; UI.modal = null; render(); },
    continue() { const s = L.save.read(); if (!s) return; UI.S = L.legend.upgrade(s); UI.screen = s.alive ? 'game' : 'death'; UI.sheet = null; UI.modal = null; UI.delta = null; ev(s); render(); },
    new() { UI.challenge = null; UI.cfg = newCfg(); UI.cstep = 'id'; UI.more = false; UI.screen = 'create'; UI.sheet = null; UI.modal = null; render(); window.scrollTo(0, 0); },
    wipe() { L.save.clear(); render(); UI.toast('Saved life deleted.'); },
    step(d) { UI.cstep = d.a; main(); window.scrollTo(0, 0); },
    more() { UI.more = !UI.more; keepScroll(main); },
    look(d) { UI.cfg.look[d.a] = +d.b; UI.cfg.touched = true; keepScroll(main); },
    randlook() { UI.cfg.look = A.random(UI.cfg.id.gender); UI.cfg.touched = true; keepScroll(main); },
    randall() { const keep = UI.challenge; UI.cfg = newCfg(); UI.challenge = keep; keepScroll(main); },
    rname() { const id = UI.cfg.id, pool = D.pools[D.countries[id.country].pool]; id.first = U.pick(id.gender === 'f' ? pool.f : id.gender === 'm' ? pool.m : pool.m.concat(pool.f)); id.last = U.pick(pool.last); keepScroll(main); },
    quick() { UI.cfg = newCfg(); UI.challenge = null; ACT.begin(); },
    gender(d) { UI.cfg.id.gender = d.a; if (!UI.cfg.touched) UI.cfg.look = A.random(d.a); keepScroll(main); },
    bg(d) { UI.cfg.id.bg = d.a; keepScroll(main); },
    begin() { const c = UI.cfg, id = Object.assign({}, c.id), pool = D.pools[D.countries[id.country].pool]; id.first = String(id.first || '').trim() || U.pick(pool.m.concat(pool.f)); id.last = String(id.last || '').trim() || U.pick(pool.last); const chal = UI.challenge && L.legend.challenge(UI.challenge); if (chal && chal.setup) chal.setup(id); UI.S = G.newLife({ id, look: Object.assign({}, c.look), traits: (c.traits || []).slice(), challenge: UI.challenge || null }); UI.challenge = null; UI.delta = null; L.save.write(UI.S); UI.screen = 'game'; render(); UI.toast('Welcome to the world, ' + id.first + '.', 'good'); UI.toast('Your bucket list is in Activities.'); },
    age() { ageUp(); },
    open(d) { UI.parent = UI.sheet === 'hub' && d.a !== 'hub' ? 'hub' : null; UI.sheet = d.a; UI.person = null; if (d.b) UI.tab[d.a] = d.b; sheet(); },
    close() { UI.sheet = null; UI.person = null; UI.parent = null; sheet(); },
    back() { if (UI.person) UI.person = null; else if (UI.parent) { UI.sheet = UI.parent; UI.parent = null; } sheet(); },
    tab(d) { UI.tab[d.a] = d.b; UI.person = null; sheet(); },
    set(d) { UI.inp[d.a] = d.b; sheet(); },
    spath(d) { UI.tab.job = 'special'; UI.tab.special = d.a; UI.person = null; sheet(); const b = $('#sheet .sheet-body'); if (b) b.scrollTop = 0; },
    person(d) { UI.person = d.a; sheet(); },
    event() { UI.modal = { kind: 'event' }; modal(); },
    choose(d) { const S = UI.S, r = L.events.choose(S, +d.a); if (!r) { UI.modal = null; return render(); } if (r.stay) return UI.toast(r.text, 'bad'); L.save.write(S); if (!S.alive) { G.finish(S); UI.screen = 'death'; UI.modal = null; UI.sheet = null; return render(); } UI.modal = r.text ? { kind: 'result', text: r.text, tone: r.tone } : (S.pending.length ? { kind: 'event' } : null); render(); },
    next() { UI.modal = UI.S.pending.length ? { kind: 'event' } : null; modal(); if (!UI.modal) main(); },
    heir(d) { const N = G.continueAs(UI.S, d.a, { living: d.b === 'live' }); if (!N) return; UI.S = N; UI.delta = null; L.save.write(N); UI.screen = 'game'; UI.sheet = null; UI.modal = null; render(); UI.toast(d.b === 'live' ? 'I am ' + N.id.first + ' now.' : 'The family line continues.', 'good'); },
    saveslot() { L.save.write(UI.S, 'manual'); UI.toast('Saved.', 'good'); },
    loadslot() { const s = L.save.read('manual'); if (!s) return UI.toast('No manual save yet.', 'bad'); UI.S = s; L.save.write(s); UI.sheet = null; UI.modal = null; UI.delta = null; UI.screen = s.alive ? 'game' : 'death'; ev(s); render(); UI.toast('Loaded.', 'good'); },
    restart() { UI.sheet = null; ACT.new(); }
  };
  function keepScroll(fn) { const y = window.scrollY, sx = {}; document.querySelectorAll('.opts').forEach(r => { sx[r.dataset.k] = r.scrollLeft; }); fn(); document.querySelectorAll('.opts').forEach(r => { if (sx[r.dataset.k]) r.scrollLeft = sx[r.dataset.k]; }); window.scrollTo(0, y); }
  function confirmed(el) {
    if (!el.dataset.confirm || UI.armed === el) { UI.armed = null; return true; }
    if (UI.armed) { UI.armed.classList.remove('armed'); UI.armed.innerHTML = UI.armed.dataset.label; }
    el.dataset.label = el.innerHTML; el.textContent = 'Tap again to confirm'; el.classList.add('armed'); UI.armed = el;
    setTimeout(() => { if (UI.armed === el && el.isConnected) { el.classList.remove('armed'); el.innerHTML = el.dataset.label; UI.armed = null; } }, 3200); return false;
  }
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-do],[data-ui]'); if (!el || el.disabled) return;
    if (!confirmed(el)) return;
    if (el.dataset.ui) { const f = ACT[el.dataset.ui]; if (f) f(el.dataset); return; }
    const S = UI.S; if (!S) return;
    const args = JSON.parse(el.dataset.args || '[]').map(a => typeof a === 'string' && a.indexOf('@n:') === 0 ? UI.amt(UI.inp[a.slice(3)]) : typeof a === 'string' && a.indexOf('@s:') === 0 ? String(UI.inp[a.slice(3)] || '') : a);
    let r; try { r = L.run(S, el.dataset.do, args); } catch (err) { console.error(err); return UI.toast('That did not work.', 'bad'); }
    if (r && r.msg) UI.toast(r.msg, r.tone);
    G.checkAch(S); L.save.write(S);
    if (!S.alive) { G.finish(S); UI.screen = 'death'; UI.sheet = null; UI.modal = null; return render(); }
    ev(S); render();
  });
  document.addEventListener('input', e => {
    const t = e.target; if (!t.dataset) return;
    if (t.dataset.inp) UI.inp[t.dataset.inp] = t.value;
    else if (t.dataset.bind && t.tagName === 'INPUT') { UI.cfg.id[t.dataset.bind] = t.value; const n = $('#cname'); if (n) n.textContent = (UI.cfg.id.first || 'Your') + ' ' + (UI.cfg.id.last || 'Name'); }
  });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.dataset || !t.dataset.bind || t.tagName !== 'SELECT') return; const id = UI.cfg.id, k = t.dataset.bind;
    id[k] = ['month', 'day', 'by'].includes(k) ? +t.value : t.value; if (k === 'country') { id.city = D.countries[id.country].cities[0]; keepScroll(main); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && UI.sheet && !UI.modal) ACT.close(); });
  UI.start = data => { if (data && data.S) { UI.S = L.legend.upgrade(data.S); UI.screen = data.S.alive ? 'game' : 'death'; ev(UI.S); } render(); };
})();

