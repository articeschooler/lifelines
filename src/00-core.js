/* ===== LifeLines · core: helpers, state plumbing, action registry ===== */
var L = { v: 2, A: {}, hooks: {} };
(function () {
  const U = L.U = {};
  let seq = 0;
  U.int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  U.chance = p => Math.random() < p;
  U.pick = a => a[Math.floor(Math.random() * a.length)];
  U.wpick = (a, w) => { let t = 0; const ws = a.map(x => { const v = Math.max(0, w(x)); t += v; return v; }); if (t <= 0) return null; let r = Math.random() * t; for (let i = 0; i < a.length; i++) { r -= ws[i]; if (r <= 0) return a[i]; } return a[a.length - 1]; };
  U.clamp = (v, lo, hi) => Math.max(lo == null ? 0 : lo, Math.min(hi == null ? 100 : hi, v));
  U.gauss = (m, s) => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return (m || 0) + (s == null ? 1 : s) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  U.uid = () => 'x' + (++seq).toString(36) + Math.floor(Math.random() * 1e6).toString(36);
  U.cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  U.low = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  U.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  U.money = n => (n < 0 ? '-$' : '$') + Math.round(Math.abs(n)).toLocaleString('en-US');
  U.short = n => { const a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + 'B'; if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M'; if (a >= 1e4) return s + '$' + Math.round(a / 1e3) + 'K'; return U.money(n); };
  U.num = n => { const a = Math.abs(n); if (a >= 1e9) return (n / 1e9).toFixed(1) + 'B'; if (a >= 1e6) return (n / 1e6).toFixed(1) + 'M'; if (a >= 1e4) return Math.round(n / 1e3) + 'K'; return Math.round(n).toLocaleString('en-US'); };
  U.sum = a => a.reduce((x, y) => x + y, 0);
  U.avg = a => a.length ? U.sum(a) / a.length : 0;
  U.round = (n, to) => Math.round(n / (to || 1)) * (to || 1);
  U.lerp = (x, pts) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };
  const hex = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
  const toHex = c => '#' + c.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
  U.mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
  U.shade = (h, k) => k < 0 ? U.mix(h, '#000000', -k) : U.mix(h, '#ffffff', k);
  U.plural = (n, w, p) => n + ' ' + (n === 1 ? w : (p || w + 's'));
  U.list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* ---------- the story log ---------- */
  L.say = (S, t, k) => { if (!t) return; S.log.push({ a: S.age, t, k: k || '' }); if (S.log.length > 900) S.log.splice(0, S.log.length - 900); };
  L.mark = (S, t, k) => { L.say(S, t, k); S.story.push({ a: S.age, t }); };
  /* ---------- stats ---------- */
  L.STATS = ['happy', 'health', 'smarts', 'looks', 'fit', 'charm', 'grit', 'art'];
  L.STAT_NAME = { happy: 'Happiness', health: 'Health', smarts: 'Smarts', looks: 'Looks', fit: 'Fitness', charm: 'Charisma', grit: 'Discipline', art: 'Creativity', luck: 'Luck', stress: 'Stress' };
  const SKILL = { smarts: 1, looks: 1, fit: 1, charm: 1, grit: 1, art: 1 };
  L.stat = (S, k, d) => { if (!Number.isFinite(d)) return; const c = Number.isFinite(S.st[k]) ? S.st[k] : 50; if (d > 0 && SKILL[k] && c > 50) d *= Math.max(.12, 1 - (c - 50) / 55); S.st[k] = U.clamp(c + d); };
  L.fx = (S, o) => { if (o) Object.keys(o).forEach(k => L.stat(S, k, o[k])); };
  /* ---------- once-a-year locks ---------- */
  L.used = (S, k) => !!S.used[k];
  L.use = (S, k) => { S.used[k] = (S.used[k] || 0) + 1; };
  /* ---------- results ---------- */
  L.ok = (S, msg, tone) => { L.say(S, msg, tone || ''); return { ok: true, msg, tone: tone || 'info' }; };
  L.note = (msg, tone) => ({ ok: true, msg, tone: tone || 'info' });
  L.no = msg => ({ ok: false, msg, tone: 'bad' });
  /* ---------- actions ---------- */
  L.def = (name, fn) => { L.A[name] = fn; };
  // bad numbers never reach the game: NaN or Infinity in an action's arguments become 0
  L.run = (S, name, args) => { const f = L.A[name]; if (!f) return L.no('That is not available.'); const a = (args || []).map(x => typeof x === 'number' && !Number.isFinite(x) ? 0 : x); const r = f.apply(null, [S].concat(a)) || L.note(''); L.heal(S); return r; };
  // repair any value that went bad, so one glitch can never spread through a save
  L.heal = S => { if (!S) return; const fix = (o, k, d) => { if (o && !Number.isFinite(o[k])) o[k] = d; };
    fix(S, 'cash', 0); fix(S, 'karma', 0); if (S.edu) { fix(S.edu, 'grades', 70); if (![-1, 0, 1, 2].includes(S.edu.effort)) S.edu.effort = 1; } fix(S, 'credit', 650); if (S.st) Object.keys(S.st).forEach(k => fix(S.st, k, 50)); if (S.crime) { fix(S.crime, 'heat', 0); if (S.crime.heat < 0) S.crime.heat = 0; fix(S.crime, 'loot', 0); }
    if (S.inv) Object.keys(S.inv).forEach(k => fix(S.inv, k, 0)); (S.people || []).forEach(p => { fix(p, 'rel', 40); fix(p, 'age', 30); fix(p, 'inc', 0); });
    (S.assets || []).forEach(a => { fix(a, 'value', a.price || 0); fix(a, 'cond', 80); }); (S.loans || []).forEach(l => fix(l, 'bal', 0)); (S.biz || []).forEach(b => { fix(b, 'value', 0); fix(b, 'profit', 0); fix(b, 'rev', 0); fix(b, 'emp', 1); });
    const d = S.paths && S.paths.dealer; if (d) { fix(d, 'dirty', 0); if (d.inv) Object.keys(d.inv).forEach(k => { fix(d.inv, k, 0); if (d.inv[k] < 0) d.inv[k] = 0; }); }
    const m = S.paths && S.paths.mafia; if (m) { fix(m, 'dirty', 0); fix(m, 'soldiers', 0); fix(m, 'respect', 10); fix(m, 'loyalty', 50); } };
  /* ---------- money ---------- */
  L.country = S => L.D.countries[S.id.country];
  L.col = S => L.country(S).cost;
  L.wage = S => L.country(S).wage;
  L.kid = S => S.age < 18;
  L.price = (S, n) => L.kid(S) ? 0 : Math.round(n * L.col(S));
  L.ledger = (S, side, label, amt) => { const y = S.yr[side]; y[label] = (y[label] || 0) + amt; };
  L.earn = (S, amt, label, taxable) => { amt = Math.round(amt); if (!amt) return; S.cash += amt; if (label) L.ledger(S, 'inc', label, amt); if (taxable) S.yr.tax += amt; };
  L.pay = (S, amt, label) => { amt = Math.round(amt); if (amt <= 0) return true; if (S.cash < amt) return false; S.cash -= amt; if (label) L.ledger(S, 'exp', label, amt); return true; };
  L.charge = (S, amt, label) => { amt = Math.round(amt); if (amt <= 0) return; S.cash -= amt; if (label) L.ledger(S, 'exp', label, amt); };
  /* ---------- names for first-person text ---------- */
  L.my = p => 'my ' + L.people.label(p).toLowerCase() + ' ' + p.first;
  L.My = p => 'My ' + L.people.label(p).toLowerCase() + ' ' + p.first;
})();

