/* ===== layered SVG portraits that age with the character ===== */
(function () {
  const U = L.U, A = L.avatar = {};
  A.skin = ['#fde3cf', '#f6cfa8', '#e8b68a', '#d29a6a', '#b57a4c', '#8e5a36', '#6b4226', '#4a2c1a'];
  A.hairColors = ['#16120f', '#3a2618', '#6a4326', '#9a6a3a', '#c9a15a', '#e6cf8e', '#b5442c', '#8a8d96', '#7d4bd1', '#2f8f9d'];
  A.backdrops = ['#4b3f72', '#3f5f6f', '#6b4a3a', '#3a4a6b', '#6a3a4f', '#3f5a40', '#2e2c36', '#7a6142', '#a0483c', '#2f6f8a'];
  A.tops = ['#7c5cf0', '#2d3a5a', '#7a2e3a', '#2f5d4a', '#c9b37e', '#e5e7eb', '#1f1f24', '#d9772b', '#3b82c4', '#b04a8a'];
  A.eyeColors = ['#3b2414', '#6b4423', '#3f7a52', '#2f6fa8', '#6f8fa8', '#7a7f86', '#8a5a9a'];
  A.lists = {
    face: ['Oval', 'Round', 'Square', 'Long', 'Heart'], eyes: ['Round', 'Almond', 'Wide', 'Narrow', 'Sleepy'], brows: ['Straight', 'Arched', 'Thick', 'Thin', 'Angled'],
    nose: ['Small', 'Wide', 'Pointed', 'Button'], mouth: ['Smile', 'Neutral', 'Full', 'Thin', 'Smirk'],
    hair: ['Bald', 'Buzz', 'Short', 'Side part', 'Curly', 'Long', 'Bun', 'Afro', 'Mohawk', 'Ponytail', 'Bob', 'Braids'],
    beard: ['None', 'Stubble', 'Goatee', 'Short beard', 'Full beard'], stache: ['None', 'Classic', 'Handlebar', 'Pencil'], glasses: ['None', 'Round', 'Square', 'Shades'],
    piercing: ['None', 'Ear studs', 'Nose stud', 'Brow ring', 'Lip ring'], freckles: ['None', 'Light', 'Heavy'], scar: ['None', 'Cheek', 'Brow', 'Chin'], tattoo: ['None', 'Neck', 'Cheek star', 'Collar']
  };
  A.crops = { bd: '22 8 156 184', top: '22 8 156 184', skin: '14 24 172 131', face: '14 24 172 131', eyes: '50 72 100 76', eyeColor: '50 72 100 76', brows: '50 60 100 76', nose: '60 82 80 61', mouth: '60 106 80 61', hair: '0 0 200 152', hairColor: '0 0 200 152', beard: '30 84 140 107', stache: '56 98 88 67', glasses: '40 70 120 92', piercing: '30 60 140 107', freckles: '50 84 100 76', scar: '30 50 140 107', tattoo: '20 82 160 122' };
  const FACE = [
    'M100 44C132 44 148 70 148 100C148 134 128 158 100 158C72 158 52 134 52 100C52 70 68 44 100 44Z',
    'M100 46C136 46 152 72 152 102C152 136 130 156 100 156C70 156 48 136 48 102C48 72 64 46 100 46Z',
    'M100 44C132 44 148 66 148 96L146 126C144 146 126 158 100 158C74 158 56 146 54 126L52 96C52 66 68 44 100 44Z',
    'M100 40C130 40 144 66 144 100C144 138 126 164 100 164C74 164 56 138 56 100C56 66 70 40 100 40Z',
    'M100 44C134 44 150 68 150 96C150 124 122 160 100 160C78 160 50 124 50 96C50 68 66 44 100 44Z'
  ];
  A.defaults = () => ({ bd: 0, top: 0, skin: 2, face: 0, eyes: 0, eyeColor: 1, brows: 0, nose: 0, mouth: 0, hair: 2, hairColor: 1, beard: 0, stache: 0, glasses: 0, piercing: 0, freckles: 0, scar: 0, tattoo: 0 });
  A.random = g => {
    const R = n => U.int(0, n - 1), l = A.defaults();
    l.bd = R(A.backdrops.length); l.top = R(A.tops.length); l.skin = R(8); l.face = R(5); l.eyes = R(5); l.eyeColor = U.pick([0, 0, 1, 1, 1, 2, 3, 3, 4, 5]); l.brows = R(5); l.nose = R(4); l.mouth = R(5);
    l.hairColor = U.pick([0, 0, 1, 1, 1, 2, 2, 3, 4, 5, 6]);
    l.hair = g === 'f' ? U.pick([5, 5, 6, 9, 10, 10, 11, 4, 2, 7]) : g === 'm' ? U.pick([1, 2, 2, 3, 3, 4, 7, 8, 0]) : R(12);
    if (g !== 'f') { l.beard = U.chance(.3) ? U.int(1, 4) : 0; l.stache = U.chance(.14) ? U.int(1, 3) : 0; }
    l.sex = g === 'm' || g === 'f' ? g : 'x'; l.glasses = U.chance(.18) ? U.int(1, 2) : 0; l.freckles = U.chance(.12) ? U.int(1, 2) : 0; l.piercing = U.chance(g === 'f' ? .4 : .08) ? 1 : 0;
    return l;
  };
  A.child = (a, b) => { const l = A.defaults(); Object.keys(l).forEach(k => { l[k] = (U.chance(.5) ? a : b)[k]; }); l.skin = Math.round((a.skin + b.skin) / 2 + U.pick([0, 0, 0, 1, -1])); l.skin = U.clamp(l.skin, 0, 7);     l.beard = l.stache = l.glasses = l.tattoo = l.piercing = l.scar = 0; l.bd = U.int(0, A.backdrops.length - 1); l.top = U.int(0, A.tops.length - 1); return l; };

  // hair is built from the head's own outline, scaled up for volume and cut to a hairline, so it fits every face shape
  const HW = [48, 52, 48, 44, 50], HT = [44, 46, 44, 40, 44];
  const MASK = {
    std: 'M-20 -20H220V106H153C150 84 142 70 128 63C112 71 88 71 72 63C58 70 50 84 47 106H-20Z',
    side: 'M-20 -20H220V106H153C150 82 144 70 134 64C116 74 92 70 64 60C56 70 50 84 47 106H-20Z',
    center: 'M-20 -20H220V112H154C152 88 146 72 134 64C120 63 107 56 100 49C93 56 80 63 66 64C54 72 48 88 46 112H-20Z',
    bangs: 'M-20 -20H220V112H154C153 98 151 88 146 80Q100 84 54 80C49 88 47 98 46 112H-20Z',
    high: 'M-20 -20H220V100H151C148 80 140 66 126 58C110 64 90 64 74 58C60 66 52 80 49 100H-20Z'
  };
  function hair(st, c, cd, cl, fi, id) {
    const face = FACE[fi] || FACE[0], w = HW[fi] || 48, top = HT[fi] || 44, F = d => '<path d="' + d + '" fill="' + c + '"/>';
    const cap = (sc, op) => '<path d="' + face + '" transform="translate(100 104) scale(' + sc + ') translate(-100 -104)" fill="' + c + '"' + (op ? ' opacity="' + op + '"' : '') + '/>';
    let k = 0; const cut = (mask, inner) => { const cid = id + 'm' + (++k); return '<clipPath id="' + cid + '"><path d="' + MASK[mask] + '"/></clipPath><g clip-path="url(#' + cid + ')">' + inner + '</g>'; };
    const ln = (d, col, wd, op) => '<path d="' + d + '" stroke="' + col + '" stroke-width="' + (wd || 1.6) + '" fill="none" stroke-linecap="round" opacity="' + (op || .55) + '"/>';
    const y0 = 104 - (104 - top) * 1.09, sheen = ln('M' + (100 - w * .55) + ' ' + (y0 + 14) + 'Q' + (100 - w * .1) + ' ' + (y0 + 3) + ' ' + (100 + w * .4) + ' ' + (y0 + 8), cl, 4, .3);
    const strands = ln('M' + (100 - w * .7) + ' ' + (y0 + 22) + 'Q' + (100 - w * .3) + ' ' + (y0 + 9) + ' ' + (100 + w * .15) + ' ' + (y0 + 8), cd, 1.4, .5) + ln('M' + (100 - w * .25) + ' ' + (y0 + 20) + 'Q' + (100 + w * .2) + ' ' + (y0 + 10) + ' ' + (100 + w * .7) + ' ' + (y0 + 20), cd, 1.4, .45);
    switch (st) {
      case 1: return ['', cut('high', cap(1.035, .8))];
      case 2: return ['', cut('std', cap(1.09) + strands) + sheen];
      case 3: return ['', cut('side', cap(1.1) + ln('M' + (100 - w * .72) + ' ' + (y0 + 20) + 'C' + (100 - w * .5) + ' ' + (y0 + 8) + ' ' + (100 - w * .2) + ' ' + (y0 + 3) + ' ' + (100 + w * .1) + ' ' + (y0 + 2), cd, 2.2, .7) + strands) + sheen];
      case 4: { // curls hug the head outline instead of floating around it
        let cs = ''; for (let a = 188; a <= 352; a += 14) { const r = a * Math.PI / 180, x = 100 + Math.cos(r) * (w + 6), y = 98 + Math.sin(r) * (98 - top + 10); cs += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10.5" fill="' + c + '"/>'; }
        let tex = ''; for (let yy = top - 2, row = 0; yy < 100; yy += 13, row++) for (let xx = 100 - w - 2 + (row % 2) * 8; xx < 100 + w + 6; xx += 16) if (Math.pow((xx - 100) / (w + 2), 2) + Math.pow((yy - 100) / (100 - top + 2), 2) < 1) tex += '<circle cx="' + xx + '" cy="' + yy + '" r="8.5" fill="' + (row % 2 ? cd : c) + '" opacity=".4"/><circle cx="' + (xx - 2) + '" cy="' + (yy - 2.5) + '" r="2.4" fill="' + cl + '" opacity=".22"/>';
        return ['', cut('std', cap(1.12) + cs + tex)];
      }
      case 5: return [F('M' + (100 - w - 6) + ' 100C' + (100 - w - 10) + ' 50 70 ' + (top - 12) + ' 100 ' + (top - 12) + 'C130 ' + (top - 12) + ' ' + (100 + w + 10) + ' 50 ' + (100 + w + 6) + ' 100L' + (100 + w + 12) + ' 178C142 186 128 172 126 150L74 150C72 172 58 186 ' + (100 - w - 12) + ' 178Z'), cut('center', cap(1.1) + ln('M100 ' + (y0 + 2) + 'L100 ' + (y0 + 12), cd, 1.6, .6) + strands) + sheen];
      case 6: return ['<circle cx="100" cy="' + (top - 16) + '" r="17" fill="' + c + '"/><circle cx="95" cy="' + (top - 21) + '" r="5" fill="' + cl + '" opacity=".3"/>', cut('high', cap(1.08) + ln('M' + (100 - w * .6) + ' ' + (y0 + 20) + 'Q100 ' + (y0 + 2) + ' ' + (100 + w * .6) + ' ' + (y0 + 20), cd, 1.3, .45)) + sheen];
      case 7: return ['<ellipse cx="100" cy="' + (top + 34) + '" rx="' + (w + 20) + '" ry="' + Math.min(w + 16, 104 - top + 8) + '" fill="' + c + '"/><circle cx="' + (100 - w * .5) + '" cy="' + (top - 2) + '" r="14" fill="' + cl + '" opacity=".16"/>', cut('std', cap(1.15))];
      case 8: return ['', cut('high', cap(1.03, .32)) + F('M88 ' + (top + 22) + 'C84 ' + (top - 12) + ' 92 ' + (top - 32) + ' 100 ' + (top - 34) + 'C108 ' + (top - 32) + ' 116 ' + (top - 12) + ' 112 ' + (top + 22) + 'Z') + ln('M97 ' + (top - 22) + 'C99 ' + (top - 10) + ' 99 ' + (top + 4) + ' 98 ' + (top + 14), cl, 3, .35)];
      case 9: return [F('M' + (100 + w - 4) + ' 66C' + (100 + w + 30) + ' 72 ' + (100 + w + 34) + ' 132 ' + (100 + w + 14) + ' 166C' + (100 + w + 12) + ' 134 ' + (100 + w + 4) + ' 104 ' + (100 + w - 8) + ' 90Z'), cut('high', cap(1.08) + ln('M' + (100 - w * .7) + ' ' + (y0 + 24) + 'Q' + (100 + w * .2) + ' ' + (y0 + 4) + ' ' + (100 + w * .85) + ' ' + (y0 + 26), cd, 1.3, .45)) + sheen + '<circle cx="' + (100 + w - 2) + '" cy="72" r="5" fill="' + cd + '"/>'];
      case 10: return [F('M' + (100 - w - 6) + ' 100C' + (100 - w - 10) + ' 50 70 ' + (top - 12) + ' 100 ' + (top - 12) + 'C130 ' + (top - 12) + ' ' + (100 + w + 10) + ' 50 ' + (100 + w + 6) + ' 100L' + (100 + w + 8) + ' 138C' + (100 + w - 4) + ' 148 132 142 128 126L72 126C68 142 ' + (100 - w + 4) + ' 148 ' + (100 - w - 8) + ' 138Z'), cut('bangs', cap(1.1) + ln('M' + (100 - w * .6) + ' 80V' + (y0 + 16) + 'M' + (100 - w * .1) + ' 81V' + (y0 + 8) + 'M' + (100 + w * .45) + ' 80V' + (y0 + 14), cd, 1.2, .35)) + sheen];
      case 11: { let b = ''; [100 - w - 6, 100 + w + 6].forEach(x => { for (let y = 108; y <= 178; y += 14) b += '<ellipse cx="' + x + '" cy="' + y + '" rx="8" ry="9" fill="' + ((y / 14 | 0) % 2 ? c : cd) + '"/>'; b += '<circle cx="' + x + '" cy="188" r="4" fill="' + cl + '"/>'; }); return [b, cut('center', cap(1.08) + ln('M100 ' + (y0 + 2) + 'L100 ' + (y0 + 14), cd, 1.6, .6) + ln('M' + (100 - w * .8) + ' ' + (y0 + 26) + 'Q' + (100 - w * .4) + ' ' + (y0 + 8) + ' 100 ' + (y0 + 4) + 'Q' + (100 + w * .4) + ' ' + (y0 + 8) + ' ' + (100 + w * .8) + ' ' + (y0 + 26), cd, 1.2, .4)) + sheen]; }
    }
    return ['', ''];
  }
  function eye(st, x, ic, skin, big, lidC, ring, crease, masc) {
    const k = big ? 1.14 : 1, d = x < 100 ? -1 : 1; let w, lid = '';
    if (st === 1) w = '<path d="M' + (x - 10 * k) + ' 100Q' + x + ' ' + (100 - 9 * k) + ' ' + (x + 10 * k) + ' 100Q' + x + ' ' + (100 + 7 * k) + ' ' + (x - 10 * k) + ' 100Z" fill="#fff"/>';
    else if (st === 2) w = '<ellipse cx="' + x + '" cy="100" rx="' + 10 * k + '" ry="' + 9 * k + '" fill="#fff"/>';
    else if (st === 3) w = '<path d="M' + (x - 10) + ' 100Q' + x + ' 94 ' + (x + 10) + ' 100Q' + x + ' 105 ' + (x - 10) + ' 100Z" fill="#fff"/>';
    else w = '<ellipse cx="' + x + '" cy="100" rx="' + 8.5 * k + '" ry="' + 7.5 * k + '" fill="#fff"/>';
    const r = (st === 2 ? 6 : st === 3 ? 4.4 : 5.4) * k;
    w = w.replace('fill="#fff"', 'fill="#f7f2ec"');
    let s = w + '<circle cx="' + x + '" cy="100.5" r="' + r + '" fill="' + ic + '" stroke="' + ring + '" stroke-width=".9"/><circle cx="' + x + '" cy="100.5" r="' + r * .48 + '" fill="#0d0d12"/><circle cx="' + (x + r * .35) + '" cy="' + (100.5 - r * .4) + '" r="' + r * .24 + '" fill="#fff"/>';
    if (st === 4) lid = '<path d="M' + (x - 10) + ' 100Q' + x + ' 88 ' + (x + 10) + ' 100L' + (x + 10) + ' 97Q' + x + ' 93 ' + (x - 10) + ' 97Z" fill="' + skin + '"/><path d="M' + (x - 9.5) + ' 98Q' + x + ' 94 ' + (x + 9.5) + ' 98" stroke="' + lidC + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    else lid = '<path d="M' + (x - 10 * k) + ' ' + (st === 3 ? 99 : 97.5) + 'Q' + x + ' ' + (st === 3 ? 93 : 100 - 10.5 * k) + ' ' + (x + 10 * k) + ' ' + (st === 3 ? 99 : 97.5) + '" stroke="' + lidC + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    const top = st === 3 ? 93 : 100 - 10.5 * k, ey = st === 3 ? 99 : 97.5;
    s += '<path d="M' + (x - 9 * k) + ' ' + (ey + .5) + 'Q' + x + ' ' + (top + 3.2) + ' ' + (x + 9 * k) + ' ' + (ey + .5) + '" stroke="#000" stroke-opacity=".14" stroke-width="3.4" fill="none"/>';
    lid = lid.replace('stroke-width="2"', 'stroke-width="' + (masc ? 2.2 : 2.7) + '"');
    const crs = '<path d="M' + (x - 9 * k) + ' ' + (ey - 3.5) + 'Q' + x + ' ' + (top - 3.5) + ' ' + (x + 9 * k) + ' ' + (ey - 3.5) + '" stroke="' + crease + '" stroke-width="1.1" fill="none" opacity=".45" stroke-linecap="round"/>';
    const flick = '<path d="M' + (x + d * 9.6 * k) + ' ' + (ey - .2) + 'q' + (d * 3) + ' -1.2 ' + (d * 4.2) + ' -3.6" stroke="' + lidC + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    const low = '<path d="M' + (x - 7 * k) + ' ' + (103.5 + (st === 3 ? -1 : 0)) + 'Q' + x + ' ' + (107 * 1) + ' ' + (x + 7 * k) + ' ' + (103.5 + (st === 3 ? -1 : 0)) + '" stroke="' + crease + '" stroke-width=".9" fill="none" opacity=".35" stroke-linecap="round"/>';
    return s + lid + (masc ? '' : flick) + crs + low;
  }
  function brow(st, x, c, dir, sad, heavy) {
    const t = sad ? 4 * dir : 0, P = (d, w) => '<path d="' + (heavy ? d.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (m, a, b) => a + ' ' + (+b + 1.6 + (+b < 84 ? (84 - b) * .45 : 0)).toFixed(1)) : d) + '" stroke="' + c + '" stroke-width="' + (heavy ? w + heavy : w) + '" fill="none" stroke-linecap="round"/>';
    const a = x - 11, b = x + 11;
    if (st === 1) return P('M' + a + ' ' + (87 + t) + 'Q' + x + ' ' + 78 + ' ' + b + ' ' + (87 - t), 3.2);
    if (st === 2) return P('M' + a + ' ' + (85 + t) + 'L' + b + ' ' + (85 - t), 5.4);
    if (st === 3) return P('M' + a + ' ' + (85 + t) + 'Q' + x + ' 82 ' + b + ' ' + (85 - t), 1.8);
    if (st === 4) return P('M' + a + ' ' + (dir > 0 ? 82 : 88) + 'L' + b + ' ' + (dir > 0 ? 88 : 82), 3.4);
    return P('M' + a + ' ' + (85 + t) + 'Q' + x + ' 83 ' + b + ' ' + (85 - t), 3.4);
  }
  let n = 0;
  A.render = (look, age, o) => {
    o = o || {}; look = Object.assign(A.defaults(), look || {}); age = age || 0;
    const sex = o.sex || look.sex, masc = sex === 'm' ? U.clamp((age - 11) / 7, 0, 1) : 0; // how grown-up masculine features are
    const id = 'av' + (++n), skin = A.skin[look.skin] || A.skin[2], sh = U.shade(skin, -.13), sh2 = U.shade(skin, -.32), lip = U.mix(skin, '#b0403c', .55 - masc * .3);
    let hc = A.hairColors[look.hairColor] || A.hairColors[1];
    if (age >= 45) hc = U.mix(hc, '#d3d4da', Math.min(1, (age - 44) / 30));
    const hcd = U.shade(hc, -.25), hcl = U.shade(hc, .35), ic = A.eyeColors[look.eyeColor] || A.eyeColors[1];
    const shirt = o.shirt || '#7c5cf0', kid = age < 13, sc = age < 2 ? .72 : age < 5 ? .8 : age < 9 ? .87 : age < 13 ? .92 : age < 17 ? .97 : 1;
    const face = FACE[look.face] || FACE[0], sad = o.mood === 'sad', glad = o.mood === 'glad';
    let hs = age < 2 && look.hair > 1 ? 1 : look.hair; if (age >= 70 && U.chance(0)) hs = 0;
    const hp = hair(hs, 'url(#' + id + 'h)', hcd, hcl, look.face, id);
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (o.view || '0 0 200 220') + '" role="img" aria-label="Portrait"><defs><clipPath id="' + id + '"><path d="' + face + '"/></clipPath><linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + U.shade(shirt, .12) + '"/><stop offset="1" stop-color="' + U.shade(shirt, -.3) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'f" cx=".4" cy=".36" r=".78"><stop offset="0" stop-color="' + U.shade(skin, .07) + '"/><stop offset=".55" stop-color="' + skin + '"/><stop offset="1" stop-color="' + U.shade(skin, -.16) + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'h" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="' + U.shade(hc, .2) + '"/><stop offset=".45" stop-color="' + hc + '"/><stop offset="1" stop-color="' + U.shade(hc, -.28) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'i" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="' + U.shade(ic, .4) + '"/><stop offset=".7" stop-color="' + ic + '"/><stop offset="1" stop-color="' + U.shade(ic, -.35) + '"/></radialGradient>' +
      '<linearGradient id="' + id + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + U.shade(lip, -.08) + '"/><stop offset="1" stop-color="' + U.shade(lip, .1) + '"/></linearGradient>' +
      '<radialGradient id="' + id + 'c"><stop offset="0" stop-color="#ff6b81" stop-opacity="' + (kid ? .42 : masc ? .22 - masc * .17 : .22) + '"/><stop offset="1" stop-color="#ff6b81" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + 'n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sh2 + '"/><stop offset=".55" stop-color="' + sh + '"/></linearGradient>' +
      (o.bg ? '<radialGradient id="' + id + 'b" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="' + U.shade(o.bg, .28) + '"/><stop offset=".6" stop-color="' + o.bg + '"/><stop offset="1" stop-color="' + U.shade(o.bg, -.55) + '"/></radialGradient>' : '') + '</defs>';
    if (o.bg) s += '<rect x="-60" y="-60" width="320" height="340" fill="url(#' + id + 'b)"/><ellipse cx="126" cy="58" rx="64" ry="46" fill="#fff" opacity=".06"/>';
    const HC = 'url(#' + id + 'h)';
    s += '<g transform="translate(100 220) scale(' + sc + ') translate(-100 -220)">';
    s += hp[0];
    s += (masc > .3 ? '<path d="M2 224C2 190 36 178 78 172L100 190L122 172C164 178 198 190 198 224Z" fill="url(#' + id + 's)"/>' : '<path d="M10 224C12 194 44 180 80 174L100 190L120 174C156 180 188 194 190 224Z" fill="url(#' + id + 's)"/>') + '<path d="M30 196Q40 186 60 181M170 196Q160 186 140 181" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M52 222Q56 204 64 196M148 222Q144 204 136 196" stroke="#000" stroke-opacity=".14" stroke-width="2" fill="none" stroke-linecap="round"/>';
    s += masc > .3 ? '<path d="M80 146L79 176Q100 196 121 176L120 146Z" fill="url(#' + id + 'n)"/>' + (masc > .6 ? '<path d="M97 170Q100 165 103 170" stroke="' + sh2 + '" stroke-width="1.4" fill="none" opacity=".55" stroke-linecap="round"/>' : '') : '<path d="M84 148L84 176Q100 194 116 176L116 148Z" fill="url(#' + id + 'n)"/>';
    s += '<path d="M84 158Q100 172 116 158L116 148L84 148Z" fill="' + sh2 + '" opacity=".35"/>';
    s += '<path d="M79 173Q100 200 121 173" stroke="' + U.shade(shirt, -.25) + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M80 172Q100 197 120 172" stroke="' + U.shade(shirt, .22) + '" stroke-width="1.4" fill="none" opacity=".7"/>';
    if (look.tattoo === 1) s += '<path d="M88 162q4-5 8 0t8 0t8 0M90 169q4-5 8 0t8 0" stroke="#2b4b78" stroke-width="1.7" fill="none" opacity=".8"/>';
    if (look.tattoo === 3) s += '<path d="M92 180Q100 186 108 180M95 184L100 190L105 184" stroke="#2b4b78" stroke-width="1.6" fill="none" opacity=".8"/>';
    s += '<ellipse cx="51" cy="104" rx="7" ry="11" fill="' + U.shade(skin, -.06) + '"/><ellipse cx="149" cy="104" rx="7" ry="11" fill="' + U.shade(skin, -.06) + '"/><path d="M49 99q4 5 0 11M151 99q-4 5 0 11" stroke="' + sh2 + '" stroke-width="1.4" fill="none" opacity=".55" stroke-linecap="round"/>';
    s += '<path d="' + face + '" fill="url(#' + id + 'f)"/>';
    if (masc) s += '<g clip-path="url(#' + id + ')"><path d="M46 118C52 152 76 172 100 172C124 172 148 152 154 118C150 140 132 158 100 160C68 158 50 140 46 118Z" fill="' + sh2 + '" opacity="' + (.22 * masc).toFixed(2) + '"/><path d="M92 160Q100 164 108 160" stroke="' + sh2 + '" stroke-width="1.3" fill="none" opacity="' + (.35 * masc).toFixed(2) + '"/>' + (masc > .7 && !look.beard ? '<path d="M58 120C62 150 82 166 100 166C118 166 138 150 142 120C132 136 118 132 100 134C82 132 68 136 58 120Z" fill="' + hcd + '" opacity=".13"/><path d="M86 136Q100 132 114 136" stroke="' + hcd + '" stroke-width="3" fill="none" opacity=".1"/>' : '') + '</g>';
    s += '<g clip-path="url(#' + id + ')"><path d="M44 126C54 164 78 172 100 172C122 172 146 164 156 126C140 152 122 160 100 160C78 160 60 152 44 126Z" fill="' + sh + '" opacity=".4"/><ellipse cx="82" cy="70" rx="28" ry="18" fill="#fff" opacity=".09"/><ellipse cx="74" cy="112" rx="12" ry="6" fill="#fff" opacity=".07"/><path d="M52 92C54 118 62 136 72 148" stroke="' + sh2 + '" stroke-width="7" fill="none" opacity=".12" stroke-linecap="round"/><path d="M148 92C146 118 138 136 128 148" stroke="' + sh2 + '" stroke-width="9" fill="none" opacity=".16" stroke-linecap="round"/>';
    if (look.beard === 1) s += '<path d="M48 110C52 148 78 168 100 168C122 168 148 148 152 110C142 134 122 142 100 142C78 142 58 134 48 110Z" fill="' + hc + '" opacity=".34"/>';
    if (look.beard === 2) s += '<path d="M88 146Q100 141 112 146Q116 170 100 176Q84 170 88 146Z" fill="' + hc + '"/>';
    if (look.beard === 3) s += '<path d="M48 106C50 152 78 176 100 176C122 176 150 152 152 106C144 136 126 150 100 150C74 150 56 136 48 106Z" fill="' + hc + '"/>';
    if (look.beard === 4) s += '<path d="M46 102C46 158 76 188 100 188C124 188 154 158 154 102C148 130 132 140 100 140C68 140 52 130 46 102Z" fill="' + hc + '"/><path d="M70 160Q100 176 130 160" stroke="' + hcd + '" stroke-width="2" fill="none" opacity=".5"/>';
    s += '</g>';
    s += '<ellipse cx="72" cy="121" rx="14" ry="9" fill="url(#' + id + 'c)"/><ellipse cx="128" cy="121" rx="14" ry="9" fill="url(#' + id + 'c)"/>';
    if (look.freckles) s += [[72, 116], [80, 120], [88, 117], [112, 117], [120, 120], [128, 116], [76, 124], [124, 124], [84, 126], [116, 126]].slice(0, look.freckles === 1 ? 6 : 10).map(p => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.3" fill="' + sh2 + '" opacity=".7"/>').join('');
    if (age >= 45) { const op = Math.min(.6, (age - 43) / 50); s += '<g stroke="' + sh2 + '" stroke-width="1.3" fill="none" opacity="' + op + '" stroke-linecap="round"><path d="M74 64Q100 59 126 64M78 71Q100 67 122 71"/><path d="M62 96l-6-3M62 101l-7 1M138 96l6-3M138 101l7 1"/><path d="M84 126Q80 134 84 142M116 126Q120 134 116 142"/>' + (age >= 66 ? '<path d="M72 110Q80 114 88 110M112 110Q120 114 128 110"/>' : '') + '</g>'; }
    const lidC = U.mix(U.shade(sh2, -.5), '#1a1210', .5), irisR = U.shade(ic, -.5);
    s += eye(look.eyes, 80, 'url(#' + id + 'i)', skin, kid, lidC, irisR, sh2, masc > .3) + eye(look.eyes, 120, 'url(#' + id + 'i)', skin, kid, lidC, irisR, sh2, masc > .3);
    s += brow(look.brows, 80, hcd, -1, sad, masc * 1.3) + brow(look.brows, 120, hcd, 1, sad, masc * 1.3);
    const nn = look.nose;
    s += '<path d="M97 98L95 114" stroke="#fff" stroke-opacity=".13" stroke-width="3" stroke-linecap="round"/><ellipse cx="100" cy="125" rx="9" ry="3" fill="' + sh2 + '" opacity=".18"/>';
    if (nn === 0) s += '<path d="M100 106L97 120Q100 124 104 121" stroke="' + sh2 + '" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    if (nn === 1) s += '<path d="M99 106L94 119Q88 123 92 126Q100 130 108 126Q112 123 106 119" stroke="' + sh2 + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (nn === 2) s += '<path d="M100 104L94 123L106 123Z" fill="' + sh + '" stroke="' + sh2 + '" stroke-width="1.8" stroke-linejoin="round"/>';
    if (nn === 3) s += '<ellipse cx="100" cy="120" rx="7" ry="5" fill="' + sh + '" stroke="' + sh2 + '" stroke-width="1.5"/>';
    if (look.stache === 1) s += '<path d="M80 133Q90 126 100 131Q110 126 120 133Q110 139 100 135Q90 139 80 133Z" fill="' + hc + '"/>';
    if (look.stache === 2) s += '<path d="M72 128Q82 140 100 133Q118 140 128 128Q118 146 100 139Q82 146 72 128Z" fill="' + hc + '"/>';
    if (look.stache === 3) s += '<path d="M84 132Q100 128 116 132" stroke="' + hc + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const LG = 'url(#' + id + 'l)';
    const mm = sad ? 9 : glad && look.mouth !== 2 ? 0 : look.mouth, my = 140;
    if (mm === 0) s += '<path d="M84 ' + (my - 2) + 'Q100 ' + (my + 16) + ' 116 ' + (my - 2) + 'Q100 ' + (my + 1) + ' 84 ' + (my - 2) + 'Z" fill="#fbf7f2"/><path d="M86 ' + (my - .5) + 'Q100 ' + (my + 3) + ' 114 ' + (my - .5) + '" stroke="#000" stroke-opacity=".1" stroke-width="2" fill="none"/><path d="M84 ' + (my - 2) + 'Q100 ' + (my + 16) + ' 116 ' + (my - 2) + '" stroke="' + LG + '" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M84 ' + (my - 2) + 'Q92 ' + (my - 4) + ' 100 ' + (my - 1.5) + 'Q108 ' + (my - 4) + ' 116 ' + (my - 2) + '" stroke="' + lip + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    if (mm === 1) s += '<path d="M87 ' + my + 'Q93 ' + (my - 4) + ' 100 ' + (my - 2) + 'Q107 ' + (my - 4) + ' 113 ' + my + 'Q100 ' + (my + 6) + ' 87 ' + my + 'Z" fill="' + LG + '"/><path d="M87.5 ' + my + 'Q100 ' + (my + 1.2) + ' 112.5 ' + my + '" stroke="' + U.shade(lip, -.4) + '" stroke-width="1.3" fill="none" stroke-linecap="round"/><ellipse cx="100" cy="' + (my + 3) + '" rx="5" ry="1.2" fill="#fff" opacity=".18"/>';
    if (mm === 2) s += '<path d="M83 ' + my + 'Q100 ' + (my - 9) + ' 117 ' + my + 'Q100 ' + (my + 13) + ' 83 ' + my + 'Z" fill="' + U.mix(lip, '#c0392b', .4) + '"/><path d="M85 ' + my + 'Q100 ' + (my + 2) + ' 115 ' + my + '" stroke="' + U.shade(lip, -.3) + '" stroke-width="1.3" fill="none"/>';
    if (mm === 3) s += '<path d="M88 ' + my + 'Q100 ' + (my - 2.5) + ' 112 ' + my + 'Q100 ' + (my + 4.5) + ' 88 ' + my + 'Z" fill="' + LG + '"/><path d="M88 ' + my + 'Q100 ' + (my + 2) + ' 112 ' + my + '" stroke="' + U.shade(lip, -.4) + '" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    if (mm === 4) s += '<path d="M86 ' + (my + 2) + 'Q102 ' + (my + 4) + ' 116 ' + (my - 4) + '" stroke="' + lip + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (mm === 9) s += '<path d="M88 ' + (my + 4) + 'Q100 ' + (my - 4) + ' 112 ' + (my + 4) + '" stroke="' + lip + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
    if (look.scar === 1) s += '<path d="M128 110L140 130M127 118l6-2M132 126l6-2" stroke="#b86a6a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (look.scar === 2) s += '<path d="M116 74L128 92M114 82l7-3M121 89l7-3" stroke="#b86a6a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (look.scar === 3) s += '<path d="M96 152L107 160M95 157l7-1" stroke="#b86a6a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (look.tattoo === 2) s += '<path d="M134 116l2.2 4.6 5 .6-3.7 3.4 1.1 5-4.6-2.6-4.6 2.6 1.1-5-3.7-3.4 5-.6z" fill="#2b4b78" opacity=".85"/>';
    s += hp[1];
    const pc = '#e7c26a';
    if (look.piercing === 1) s += '<circle cx="51" cy="114" r="2.8" fill="' + pc + '"/><circle cx="149" cy="114" r="2.8" fill="' + pc + '"/>';
    if (look.piercing === 2) s += '<circle cx="107" cy="121" r="2" fill="' + pc + '"/>';
    if (look.piercing === 3) s += '<circle cx="126" cy="80" r="3.2" stroke="' + pc + '" stroke-width="1.6" fill="none"/>';
    if (look.piercing === 4) s += '<circle cx="108" cy="146" r="3.2" stroke="' + pc + '" stroke-width="1.6" fill="none"/>';
    if (look.glasses === 1) s += '<g stroke="#23232b" stroke-width="2.6" fill="rgba(200,228,255,.16)"><circle cx="80" cy="101" r="15.5"/><circle cx="120" cy="101" r="15.5"/><path d="M95.5 101H104.5M64.5 99L52 97M135.5 99L148 97" fill="none"/></g>';
    if (look.glasses === 2) s += '<g stroke="#23232b" stroke-width="2.6" fill="rgba(200,228,255,.16)"><rect x="63" y="89" width="33" height="24" rx="5"/><rect x="104" y="89" width="33" height="24" rx="5"/><path d="M96 98H104M63 97L52 96M137 97L148 96" fill="none"/></g>';
    if (look.glasses === 3) s += '<g fill="#121218" stroke="#121218" stroke-width="2"><rect x="62" y="90" width="35" height="21" rx="8"/><rect x="103" y="90" width="35" height="21" rx="8"/><path d="M97 97H103M62 96L52 95M138 96L148 95" fill="none"/></g><path d="M68 94l10 12M110 94l10 12" stroke="#fff" stroke-width="2" opacity=".18"/>';
    return s + '</g></svg>';
  };
})();

