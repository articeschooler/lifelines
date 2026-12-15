/* ===== car dealerships and the housing market: real models, model years, condition, mileage, listings ===== */
(function () {
  const U = L.U, PR = L.prop, MK = L.market = {};
  // make, model, price new, art, class, first model year, last model year
  const C = (make, model, msrp, art, cls, from, to) => ({ make, model, msrp, art, cls, from: from || 1990, to: to || 9999 });
  MK.CARS = [
    // everyday cars
    C('Nissan', 'Versa', 18500, 'sedan', 'eco', 2007), C('Mitsubishi', 'Mirage', 17500, 'hatch', 'eco', 2014), C('Kia', 'Rio', 18500, 'hatch', 'eco', 2001, 2023), C('Honda', 'Fit', 18500, 'hatch', 'eco', 2007, 2020),
    C('Ford', 'Focus', 20500, 'hatch', 'eco', 2000, 2018), C('Chevrolet', 'Cruze', 21500, 'sedan', 'eco', 2011, 2019), C('Hyundai', 'Elantra', 22500, 'sedan', 'eco'), C('Toyota', 'Corolla', 23000, 'sedan', 'eco'),
    C('Honda', 'Civic', 25000, 'sedan', 'eco'), C('Chevrolet', 'Malibu', 26000, 'sedan', 'eco', 1997, 2025), C('Nissan', 'Altima', 27500, 'sedan', 'eco'), C('Kawasaki', 'Ninja 400', 5500, 'moto', 'eco', 2018),
    C('Toyota', 'Camry', 29000, 'sedan', 'mid'), C('Honda', 'Accord', 30000, 'sedan', 'mid'), C('Tesla', 'Model 3', 42000, 'sedan', 'mid', 2017), C('Toyota', 'RAV4', 32000, 'suv', 'mid'),
    C('Honda', 'CR-V', 32000, 'suv', 'mid', 1997), C('Subaru', 'Outback', 32000, 'suv', 'mid'), C('Jeep', 'Wrangler', 38000, 'suv', 'mid'), C('Ford', 'Explorer', 40000, 'suv', 'mid'),
    C('Toyota', 'Tacoma', 36000, 'truck', 'mid', 1995), C('Ford', 'F-150', 45000, 'truck', 'mid'), C('Chevrolet', 'Silverado 1500', 47000, 'truck', 'mid', 1999), C('Ram', '1500', 46000, 'truck', 'mid', 2011),
    C('Ford', 'Mustang GT', 45000, 'muscle', 'mid'), C('Chevrolet', 'Camaro SS', 44000, 'muscle', 'mid', 1993, 2024), C('Dodge', 'Challenger R/T', 42000, 'muscle', 'mid', 2008, 2023), C('Dodge', 'Charger', 41000, 'muscle', 'mid', 2006),
    C('Harley-Davidson', 'Street Glide', 30000, 'moto', 'mid', 2006), C('Honda', 'CBR600RR', 13000, 'moto', 'mid', 2003),
    // luxury and exotic
    C('BMW', '5 Series', 60000, 'sedan', 'lux'), C('Mercedes-Benz', 'E-Class', 63000, 'sedan', 'lux'), C('Audi', 'Q7', 62000, 'suv', 'lux', 2007), C('BMW', 'X5', 68000, 'suv', 'lux', 2000),
    C('Chevrolet', 'Corvette Stingray', 70000, 'sport', 'lux'), C('Tesla', 'Model S Plaid', 90000, 'sedan', 'lux', 2021), C('Cadillac', 'Escalade', 95000, 'suv', 'lux'), C('Land Rover', 'Range Rover', 110000, 'suv', 'lux'),
    C('BMW', 'M5', 120000, 'sedan', 'lux'), C('Mercedes-Benz', 'S-Class', 120000, 'sedan', 'lux'), C('Porsche', '911 Carrera', 125000, 'sport', 'lux'), C('Mercedes-AMG', 'G 63', 185000, 'suv', 'lux', 2002),
    C('Bentley', 'Continental GT', 240000, 'sport', 'lux', 2003), C('Lamborghini', 'Huracán', 250000, 'super', 'lux', 2014), C('Ferrari', '296 GTB', 330000, 'super', 'lux', 2022), C('McLaren', '750S', 330000, 'super', 'lux', 2024),
    C('Rolls-Royce', 'Cullinan', 400000, 'suv', 'lux', 2019), C('Lamborghini', 'Revuelto', 610000, 'super', 'lux', 2024), C('Bugatti', 'Chiron', 3000000, 'super', 'lux', 2016)
  ];
  // collector classics have a fixed year and gain value over time
  MK.CLASSICS = [
    ['1957', 'Chevrolet', 'Bel Air', 75000], ['1965', 'Ford', 'Mustang', 60000], ['1967', 'Ford', 'Mustang Fastback', 95000], ['1969', 'Chevrolet', 'Camaro SS', 90000],
    ['1970', 'Dodge', 'Challenger R/T', 110000], ['1970', 'Chevrolet', 'Chevelle SS', 85000], ['1963', 'Chevrolet', 'Corvette Split-Window', 160000], ['1973', 'Porsche', '911 Carrera RS', 900000]
  ];
  const PAINT = { eco: ['#94a3b8', '#e5e7eb', '#1f2937', '#3b82f6', '#b91c1c', '#9ca3af', '#64748b', '#0f766e'], mid: ['#111827', '#f8fafc', '#dc2626', '#2563eb', '#475569', '#ca8a04', '#15803d', '#7c3aed'], lux: ['#0b0b10', '#f8fafc', '#1e3a8a', '#991b1b', '#9ca3af', '#a16207', '#16a34a', '#f97316', '#7e22ce'] };
  // how fast each kind of car loses value per year after the first
  const KEEP = { hatch: .86, sedan: .87, suv: .88, truck: .9, muscle: .9, sport: .9, super: .92, moto: .88, classic: 1.035 };

  MK.LOTS = {
    low: { name: 'Second Chance Auto', tag: 'Used cars, cash deals, no questions', blurb: 'Older cars that still run. Cheap to buy, cheap to insure, and something always needs fixing.', cls: ['eco', 'mid'], age: [5, 22], n: 10 },
    mid: { name: 'Midtown Motors', tag: 'New and nearly new', blurb: 'This year’s models plus low-mileage trade-ins, with financing for any credit.', cls: ['eco', 'mid'], age: [0, 4], n: 10 },
    lux: { name: 'Prestige Motor Gallery', tag: 'Luxury, exotics and classics', blurb: 'Champagne in the lobby. German sedans, Italian supercars and the occasional museum piece.', cls: ['lux'], age: [0, 3], n: 9 }
  };
  const fit = (m, yr) => yr >= m.from && yr <= m.to;
  MK.carPrice = (m, age, cond) => { const k = KEEP[m.art] || .87, base = age === 0 ? m.msrp : m.msrp * (m.art === 'super' ? .88 : .8) * Math.pow(k, age - 1); return Math.max(1200, Math.round(Math.max(base, m.msrp * .05 + 1500) * (.62 + .38 * cond / 100) / 50) * 50); };
  MK.carListing = (S, lot, m, age) => {
    const year = S.year - age, cond = age === 0 ? 100 : Math.round(U.clamp(U.gauss(97 - age * 3.4, 7), 18, 98)), miles = age === 0 ? U.int(3, 40) : Math.round(age * U.clamp(U.gauss(11500, 3200), 4000, 22000) / 100) * 100;
    const paint = U.pick(PAINT[m.cls] || PAINT.mid);
    return { lid: U.uid(), id: 'car', make: m.make, model: m.model, year, age, cond, miles, art: m.art + '@' + paint, price: MK.carPrice(m, age, cond), cls: m.cls, msrp: m.msrp };
  };
  MK.classicListing = S => { const c = U.pick(MK.CLASSICS), cond = U.int(55, 98); return { lid: U.uid(), id: 'car', make: c[1], model: c[2], year: +c[0], age: S.year - +c[0], cond, miles: U.int(30, 140) * 1000, art: 'classic@' + U.pick(['#14b8a6', '#dc2626', '#f8fafc', '#1d4ed8', '#ca8a04', '#111827']), price: Math.round(c[3] * (.5 + .5 * cond / 100) * Math.pow(1.035, Math.max(0, S.year - 2026)) / 100) * 100, cls: 'classic', classic: 1 }; };
  MK.genLot = (S, key) => {
    const lot = MK.LOTS[key], out = [];
    for (let i = 0; i < lot.n * 3 && out.length < lot.n; i++) {
      const age = key === 'mid' && U.chance(.55) ? 0 : U.int(lot.age[0], lot.age[1]), yr = S.year - age;
      let pool = MK.CARS.filter(m => lot.cls.includes(m.cls) && fit(m, yr)); if (pool.length < 4) pool = MK.CARS.filter(m => lot.cls.includes(m.cls));
      if (key === 'lux') pool = pool.filter(m => m.msrp < 1e6 || U.chance(.25));
      const m = U.pick(pool); if (out.some(x => x.model === m.model && x.year === yr)) continue; out.push(MK.carListing(S, lot, m, age));
    }
    if (key === 'lux') { out.push(MK.classicListing(S)); if (U.chance(.5)) out.push(MK.classicListing(S)); }
    return out.sort((a, b) => a.price - b.price);
  };

  /* ---------- homes ---------- */
  const Hm = (id, name, base, beds, baths, sqft, art, tier, maxAge, appr) => ({ id, name, base, beds, baths, sqft, art, tier, maxAge, appr });
  MK.HOMES = [
    Hm('trailer', 'Single-wide trailer', 48000, 2, 1, [650, 1000], 'trailer', 'low', 45, -.01), Hm('dwide', 'Double-wide mobile home', 95000, 3, 2, [1200, 1800], 'dwide', 'low', 40, .005),
    Hm('studio', 'Studio condo', 125000, 0, 1, [420, 650], 'condo', 'low', 60, .025), Hm('onebed', 'One-bedroom condo', 195000, 1, 1, [650, 900], 'apt', 'low', 70, .027),
    Hm('bungalow', 'Starter bungalow', 245000, 2, 1, [850, 1250], 'house1', 'low', 95, .03),
    Hm('town', 'Townhouse', 330000, 3, 2.5, [1400, 2000], 'town', 'mid', 50, .032), Hm('ranch', 'Ranch house', 385000, 3, 2, [1500, 2300], 'house1', 'mid', 70, .032),
    Hm('family', 'Family home', 490000, 4, 3, [2200, 3100], 'house2', 'mid', 60, .034), Hm('colonial', 'Colonial', 660000, 4, 3.5, [2800, 3800], 'house2', 'mid', 110, .034),
    Hm('modern', 'Modern house', 1150000, 4, 4, [3200, 4600], 'modern', 'lux', 15, .036), Hm('lake', 'Lakefront house', 1650000, 4, 4, [3000, 4400], 'lake', 'lux', 60, .035),
    Hm('pent', 'Penthouse', 3600000, 3, 4, [3500, 5200], 'pent', 'lux', 30, .038), Hm('mansion', 'Mansion', 9200000, 9, 11, [9000, 14000], 'mansion', 'lux', 90, .04),
    Hm('estate', 'Mega estate', 28000000, 14, 18, [20000, 36000], 'estate', 'lux', 40, .042)
  ];
  MK.REALTY = {
    low: { name: 'Starter homes', tag: 'Trailers, condos and bungalows' }, mid: { name: 'Family homes', tag: 'Townhouses, ranches and colonials' }, lux: { name: 'Luxury estates', tag: 'Modern builds, waterfront, penthouses and mansions' }
  };
  const STREETS = ['Maple', 'Oak', 'Cedar', 'Willow', 'Lakeview', 'Hillcrest', 'Sunset', 'Park', 'Ridge', 'Highland', 'Magnolia', 'Riverside', 'Elm', 'Birch', 'Pine', 'Meadow', 'Harbor', 'Summit', 'Briarwood', 'Chestnut'];
  const SUF = ['Street', 'Avenue', 'Lane', 'Drive', 'Court', 'Road', 'Way', 'Boulevard'];
  MK.homeAgeF = (t, age) => t.id === 'trailer' || t.id === 'dwide' ? Math.max(.3, 1.08 - age * .025) : age === 0 ? 1.15 : age <= 10 ? 1.05 - age * .006 : age <= 40 ? .99 - (age - 10) * .006 : age >= 90 ? .9 : .8;
  MK.homeListing = (S, t) => {
    const age = U.chance(.22) ? 0 : U.int(1, t.maxAge), cond = age === 0 ? 100 : Math.round(U.clamp(U.gauss(93 - age * .5, 9), 25, 99));
    const sq = Math.round(U.int(t.sqft[0], t.sqft[1]) / 10) * 10, sizeF = sq / ((t.sqft[0] + t.sqft[1]) / 2);
    const price = Math.round(t.base * L.col(S) * MK.homeAgeF(t, age) * (.68 + .32 * cond / 100) * sizeF * U.gauss(1, .06) / 1000) * 1000;
    const st = U.int(100, 9899) + ' ' + U.pick(STREETS) + ' ' + U.pick(SUF);
    return { lid: U.uid(), id: 'home', type: t.id, name: t.name, built: S.year - age, age, cond, sqft: sq, beds: t.beds, baths: t.baths, art: t.art, tier: t.tier, price, addr: st, appr: t.appr };
  };
  MK.genHomes = S => { const out = { low: [], mid: [], lux: [] }; MK.HOMES.forEach(t => { const n = t.tier === 'lux' ? (t.id === 'estate' ? (U.chance(.6) ? 1 : 0) : U.int(1, 2)) : U.int(1, 3); for (let i = 0; i < n; i++) out[t.tier].push(MK.homeListing(S, t)); }); Object.keys(out).forEach(k => out[k].sort((a, b) => a.price - b.price)); return out; };

  /* ---------- listings refresh every year ---------- */
  MK.get = S => { const m = S.market; if (!m || m.year !== S.year) S.market = { year: S.year, cars: { low: MK.genLot(S, 'low'), mid: MK.genLot(S, 'mid'), lux: MK.genLot(S, 'lux') }, homes: MK.genHomes(S) }; return S.market; };
  MK.carName = c => c.year + ' ' + c.make + ' ' + c.model;
  MK.carAppr = c => c.classic ? .035 : c.age === 0 ? -.15 : c.age < 8 ? -.1 : -.06;
  MK.carUp = c => Math.min(.12, (c.classic ? .03 : .05) + (c.age > 8 ? .03 : 0) + (100 - c.cond) / 1500);
  L.def('mkt.car', (S, lot, lid, mode) => {
    const mk = MK.get(S), list = mk.cars[lot] || [], c = list.find(x => x.lid === lid); if (!c) return L.no('That car is gone. Someone else bought it.');
    const it = { id: 'car', type: 'car', name: MK.carName(c), keep: 1, price: c.price, appr: MK.carAppr(c), up: MK.carUp(c), art: c.art, cond: c.cond, meta: { year: c.year, miles: c.miles, make: c.make, model: c.model, classic: c.classic || 0 } };
    const r = PR.purchase(S, it, mode); if (r.ok !== false) mk.cars[lot] = list.filter(x => x !== c); return r;
  });
  L.def('mkt.home', (S, tier, lid, mode) => {
    const mk = MK.get(S), list = mk.homes[tier] || [], h = list.find(x => x.lid === lid); if (!h) return L.no('That listing is gone. Someone beat me to it.');
    const it = { id: 'home', type: 'house', name: h.name + ' on ' + h.addr.replace(/^\d+ /, ''), keep: 1, price: h.price, appr: h.appr, up: h.tier === 'lux' ? .018 : .014, art: h.art, cond: h.cond, meta: { built: h.built, sqft: h.sqft, beds: h.beds, baths: h.baths, addr: h.addr, kind: h.type } };
    const r = PR.purchase(S, it, mode); if (r.ok !== false) { mk.homes[tier] = list.filter(x => x !== h); if (h.age === 0) L.say(S, 'It is brand new construction. Nobody has ever lived here.', 'good'); } return r;
  });
  // cars put on miles every year
  const baseYearly = PR.yearly;
  PR.yearly = S => { baseYearly(S); S.assets.forEach(a => { if (a.type === 'car' && a.meta && a.meta.miles != null) a.meta.miles += Math.round(U.clamp(U.gauss(11000, 3000), 3000, 25000) / 100) * 100; }); };
})();
