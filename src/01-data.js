/* ===== data ===== */
(function () {
  const D = L.D = {};
  D.countries = {
    'United States': { cost: 1, wage: 1, pool: 'en', cities: ['Chicago', 'Houston', 'Phoenix', 'Atlanta', 'Seattle', 'Miami', 'Denver', 'Kansas City'] },
    'Canada': { cost: .92, wage: .9, pool: 'en', cities: ['Toronto', 'Vancouver', 'Calgary', 'Montreal', 'Halifax'] },
    'United Kingdom': { cost: .95, wage: .88, pool: 'en', cities: ['London', 'Manchester', 'Leeds', 'Glasgow', 'Bristol'] },
    'Australia': { cost: 1, wage: .95, pool: 'en', cities: ['Sydney', 'Melbourne', 'Brisbane', 'Perth'] },
    'Germany': { cost: .86, wage: .9, pool: 'de', cities: ['Berlin', 'Hamburg', 'Munich', 'Cologne'] },
    'France': { cost: .86, wage: .84, pool: 'fr', cities: ['Paris', 'Lyon', 'Marseille', 'Toulouse'] },
    'Japan': { cost: .84, wage: .8, pool: 'jp', cities: ['Tokyo', 'Osaka', 'Nagoya', 'Fukuoka'] },
    'South Korea': { cost: .8, wage: .76, pool: 'kr', cities: ['Seoul', 'Busan', 'Incheon', 'Daegu'] },
    'Brazil': { cost: .42, wage: .36, pool: 'br', cities: ['São Paulo', 'Rio de Janeiro', 'Salvador', 'Curitiba'] },
    'Mexico': { cost: .4, wage: .34, pool: 'mx', cities: ['Mexico City', 'Guadalajara', 'Monterrey', 'Puebla'] },
    'India': { cost: .3, wage: .25, pool: 'in', cities: ['Mumbai', 'Delhi', 'Bengaluru', 'Chennai'] },
    'Nigeria': { cost: .3, wage: .2, pool: 'ng', cities: ['Lagos', 'Abuja', 'Ibadan', 'Port Harcourt'] }
  };
  const P = (m, f, last) => ({ m: m.split(' '), f: f.split(' '), last: last.split(' ') });
  D.pools = {
    en: P('James Liam Noah Ethan Mason Lucas Henry Jack Owen Caleb Marcus Tyler Jordan Andre Dylan Isaac', 'Olivia Emma Ava Sophia Mia Chloe Grace Lily Zoe Harper Naomi Jasmine Ruby Ella Maya Aaliyah', 'Smith Johnson Williams Brown Davis Miller Wilson Moore Taylor Anderson Thomas Jackson White Harris Clark Lewis Walker Hall Young King Nolan Bennett Carter Brooks'),
    de: P('Lukas Leon Finn Jonas Paul Felix Max Elias Moritz Niklas Jan Emil', 'Mia Emma Hannah Lea Anna Lena Marie Sophie Clara Greta Ida Frieda', 'Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Hoffmann Koch Richter Klein Wolf Neumann'),
    fr: P('Lucas Hugo Louis Jules Arthur Léo Gabriel Nathan Théo Antoine Baptiste Rémi', 'Emma Léa Chloé Manon Camille Inès Louise Jade Zoé Margaux Élise Clara', 'Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Roux'),
    jp: P('Haruto Sota Yuto Ren Kaito Riku Daiki Takumi Kenta Shota Yuki Hiroshi', 'Yui Aoi Hina Sakura Rin Mei Akari Mio Nanami Haruka Emi Yuna', 'Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki Matsumoto'),
    kr: P('Minjun Seojun Doyun Jiho Hyunwoo Junseo Yejun Taeyang Sungmin Jaehyun Woojin Donghyun', 'Seoyeon Jiwoo Hayoon Minseo Yuna Soomin Chaewon Eunji Dahyun Jisoo Nari Hana', 'Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Shin Seo Kwon'),
    br: P('Lucas Gabriel Mateus Pedro Rafael Bruno Thiago Felipe Gustavo Caio Diego Vitor', 'Ana Maria Julia Beatriz Larissa Camila Fernanda Isabela Leticia Bruna Luana Carolina', 'Silva Santos Oliveira Souza Lima Pereira Costa Ferreira Rodrigues Almeida Gomes Ribeiro Carvalho Barbosa'),
    mx: P('Santiago Mateo Diego Emiliano Leonardo Miguel Javier Carlos Luis Alejandro Andrés Rodrigo', 'Sofía Valentina Camila Ximena Regina Daniela Fernanda Mariana Lucía Paola Renata Elena', 'Hernández García Martínez López González Rodríguez Pérez Sánchez Ramírez Flores Torres Rivera Gómez Díaz'),
    in: P('Aarav Vivaan Arjun Rohan Kabir Ishaan Dev Aditya Karan Rahul Nikhil Sameer', 'Ananya Diya Priya Aisha Kavya Meera Riya Sana Tara Neha Pooja Isha', 'Sharma Patel Singh Kumar Gupta Reddy Rao Mehta Nair Iyer Khan Joshi Kapoor Desai'),
    ng: P('Chinedu Emeka Tunde Femi Ifeanyi Obinna Seun Kelechi Dayo Uche Bola Segun', 'Ngozi Amaka Chioma Funke Adaeze Yetunde Kemi Ifeoma Temi Zainab Folake Nneka', 'Okafor Adeyemi Okonkwo Balogun Eze Adebayo Nwosu Olawale Chukwu Ibrahim Abubakar Onyeka Ogunleye Bello')
  };
  D.genders = [['m', 'Male', 'he/him'], ['f', 'Female', 'she/her'], ['n', 'Non-binary', 'they/them']];
  D.backgrounds = [
    { id: 'poor', name: 'Struggling', desc: 'Money is always tight at home.', w: 0 },
    { id: 'working', name: 'Working class', desc: 'Two jobs, honest pay, no extras.', w: 1 },
    { id: 'middle', name: 'Middle class', desc: 'Comfortable and steady.', w: 2 },
    { id: 'upper', name: 'Well-off', desc: 'Private lessons and nice vacations.', w: 3 },
    { id: 'rich', name: 'Wealthy', desc: 'A big house and bigger expectations.', w: 4 }
  ];
  D.parentJobs = [['Cleaner', 'Farmhand', 'Cashier', 'Dishwasher'], ['Mechanic', 'Bus driver', 'Electrician', 'Nurse aide', 'Truck driver'], ['Teacher', 'Nurse', 'Accountant', 'Sales manager', 'Police officer'], ['Engineer', 'Dentist', 'Lawyer', 'Architect', 'Professor'], ['Surgeon', 'Executive', 'Investor', 'Company owner']];
  D.parentPay = [19000, 36000, 62000, 125000, 380000];
  D.jobNames = ['Teacher', 'Nurse', 'Mechanic', 'Electrician', 'Sales rep', 'Chef', 'Engineer', 'Designer', 'Manager', 'Bus driver', 'Pharmacist', 'Clerk', 'Plumber', 'Banker', 'Librarian', 'Social worker', 'Barber', 'Paramedic', 'Programmer', 'Realtor'];
  D.traits = ['Kind', 'Funny', 'Stubborn', 'Ambitious', 'Shy', 'Loud', 'Generous', 'Moody', 'Loyal', 'Reckless', 'Thoughtful', 'Competitive'];

  /* ---------- school ---------- */
  D.stages = { elementary: 'Elementary school', middle: 'Middle school', high: 'High school' };
  D.programs = {
    community: { name: 'Community college', years: 2, cost: 5500, deg: 'assoc', need: 'hs' },
    trade: { name: 'Trade school', years: 2, cost: 9000, deg: 'trade', need: 'hs' },
    university: { name: 'University', years: 4, cost: 24000, deg: 'bach', need: 'hs', major: true },
    master: { name: "Master's program", years: 2, cost: 30000, deg: 'master', need: 'bach' },
    mba: { name: 'Business school', years: 2, cost: 46000, deg: 'mba', need: 'bach' },
    law: { name: 'Law school', years: 3, cost: 48000, deg: 'law', need: 'bach', smarts: 60 },
    med: { name: 'Medical school', years: 4, cost: 60000, deg: 'med', need: 'bach', smarts: 68 }
  };
  D.degName = { hs: 'High school diploma', assoc: 'Associate degree', trade: 'Trade certificate', bach: "Bachelor's degree", master: "Master's degree", mba: 'MBA', law: 'Law degree', med: 'Medical degree' };
  D.degTier = { hs: 1, assoc: 2, trade: 2, bach: 3, master: 4, mba: 4, law: 4, med: 4 };
  D.majors = ['Business', 'Computer Science', 'Engineering', 'Nursing', 'Education', 'Art', 'Communications', 'Finance', 'Biology', 'Psychology', 'Political Science'];
  D.clubs = { 'Debate': { charm: 2, smarts: 1 }, 'Drama': { art: 2, charm: 1 }, 'Band': { art: 2, grit: 1 }, 'Chess': { smarts: 2 }, 'Robotics': { smarts: 2, grit: 1 }, 'Yearbook': { art: 1, charm: 1 }, 'Student council': { charm: 2, grit: 1 } };
  D.sports = ['Basketball', 'Football', 'Soccer', 'Track', 'Swimming', 'Baseball', 'Volleyball'];

  /* ---------- careers ---------- */
  const C = (id, name, cat, base, ed, min, req, titles, o) => Object.assign({ id, name, cat, base, ed, min, req: req || {}, titles }, o || {});
  D.careers = [
    C('fastfood', 'Fast food', 'entry', 21000, 'none', 14, {}, ['Crew member', 'Shift supervisor', 'Assistant manager', 'Restaurant manager', 'Franchise director'], { teen: true }),
    C('cashier', 'Retail', 'entry', 23000, 'none', 15, {}, ['Cashier', 'Shift lead', 'Assistant manager', 'Store manager', 'District manager'], { teen: true }),
    C('warehouse', 'Warehouse', 'entry', 30000, 'none', 18, { fit: 30 }, ['Picker', 'Forklift operator', 'Team lead', 'Shift manager', 'Operations manager']),
    C('driver', 'Delivery', 'entry', 32000, 'none', 18, {}, ['Delivery driver', 'Route driver', 'Dispatcher', 'Fleet supervisor', 'Logistics manager'], { license: true }),
    C('construction', 'Construction', 'entry', 35000, 'none', 18, { fit: 40 }, ['Laborer', 'Carpenter', 'Foreman', 'Site supervisor', 'Project manager']),
    C('chef', 'Kitchen', 'entry', 29000, 'none', 16, { art: 30 }, ['Line cook', 'Sous chef', 'Head chef', 'Executive chef', 'Restaurateur']),
    C('soldier', 'Military', 'entry', 31000, 'hs', 18, { fit: 45 }, ['Private', 'Corporal', 'Sergeant', 'Lieutenant', 'Colonel'], { clean: 1 }),
    C('police', 'Police', 'entry', 48000, 'hs', 21, { fit: 45, grit: 40 }, ['Officer', 'Detective', 'Sergeant', 'Lieutenant', 'Chief of police'], { clean: 2 }),
    C('firefighter', 'Fire service', 'entry', 46000, 'hs', 18, { fit: 55 }, ['Firefighter', 'Engineer', 'Lieutenant', 'Captain', 'Fire chief'], { clean: 1 }),
    C('electrician', 'Electrical trade', 'entry', 42000, 'trade', 18, {}, ['Apprentice', 'Journeyman', 'Master electrician', 'Contractor', 'Company owner']),
    C('teacher', 'Teaching', 'pro', 44000, 'bach', 21, { charm: 35 }, ['Teacher', 'Senior teacher', 'Department head', 'Vice principal', 'Principal'], { majors: ['Education', 'Psychology'], clean: 2 }),
    C('nurse', 'Nursing', 'pro', 62000, 'bach', 21, { grit: 40 }, ['Nurse', 'Charge nurse', 'Nurse practitioner', 'Director of nursing', 'Chief nursing officer'], { majors: ['Nursing', 'Biology'], clean: 1 }),
    C('accountant', 'Accounting', 'pro', 55000, 'bach', 21, { smarts: 45 }, ['Junior accountant', 'Accountant', 'Senior accountant', 'Controller', 'CFO'], { majors: ['Finance', 'Business'] }),
    C('marketing', 'Marketing', 'pro', 48000, 'bach', 21, { charm: 45 }, ['Coordinator', 'Specialist', 'Marketing manager', 'Director', 'CMO'], { majors: ['Communications', 'Business'] }),
    C('journalist', 'Journalism', 'pro', 40000, 'bach', 21, { art: 40 }, ['Reporter', 'Staff writer', 'Editor', 'Managing editor', 'Editor-in-chief'], { majors: ['Communications', 'Political Science'] }),
    C('designer', 'Design', 'pro', 46000, 'assoc', 20, { art: 50 }, ['Junior designer', 'Designer', 'Senior designer', 'Art director', 'Creative director'], { majors: ['Art'] }),
    C('engineer', 'Engineering', 'pro', 72000, 'bach', 21, { smarts: 58 }, ['Junior engineer', 'Engineer', 'Senior engineer', 'Principal engineer', 'VP of engineering'], { majors: ['Engineering'] }),
    C('software', 'Software', 'pro', 85000, 'bach', 21, { smarts: 60 }, ['Junior developer', 'Developer', 'Senior developer', 'Staff engineer', 'CTO'], { majors: ['Computer Science', 'Engineering'] }),
    C('scientist', 'Research', 'pro', 68000, 'master', 23, { smarts: 65 }, ['Research assistant', 'Scientist', 'Senior scientist', 'Lab director', 'Chief scientist'], { majors: ['Biology', 'Engineering'] }),
    C('banker', 'Investment banking', 'elite', 95000, 'bach', 21, { smarts: 60, grit: 55 }, ['Analyst', 'Associate', 'Vice president', 'Director', 'Managing director'], { majors: ['Finance', 'Business'], clean: 1 }),
    C('executive', 'Corporate leadership', 'elite', 120000, 'mba', 26, { charm: 55, smarts: 55 }, ['Manager', 'Senior manager', 'Vice president', 'Chief operating officer', 'CEO']),
    C('lawyer', 'Law', 'elite', 110000, 'law', 24, { smarts: 60 }, ['Associate', 'Senior associate', 'Counsel', 'Partner', 'Managing partner'], { clean: 1 }),
    C('doctor', 'Medicine', 'elite', 150000, 'med', 25, { smarts: 68 }, ['Resident', 'Physician', 'Specialist', 'Chief of medicine', 'Hospital director'], { clean: 1 }),
    C('pilot', 'Aviation', 'elite', 82000, 'hs', 21, { smarts: 50 }, ['First officer', 'Senior first officer', 'Captain', 'Training captain', 'Chief pilot'], { pilot: true, clean: 1 }),
    C('actor', 'Acting', 'star', 26000, 'none', 16, { looks: 50, charm: 52, art: 45 }, ['Extra', 'Supporting actor', 'Lead actor', 'Movie star', 'Screen legend'], { star: true }),
    C('model', 'Modeling', 'star', 30000, 'none', 16, { looks: 72 }, ['Catalog model', 'Runway model', 'Cover model', 'Supermodel', 'Fashion icon'], { star: true, max: 32 }),
    C('politician', 'Politics', 'star', 52000, 'none', 25, { charm: 62, smarts: 50 }, ['City council member', 'Mayor', 'State senator', 'Governor', 'President'], { star: true, clean: 1, flat: true })
  ];
  D.career = {}; D.careers.forEach(c => { D.career[c.id] = c; });
  D.ladder = [1, 1.32, 1.8, 2.6, 4.2]; D.starLadder = [1, 3.2, 10, 34, 120]; D.flatLadder = [1, 1.6, 2.4, 3.4, 7];
  D.companies = ['Northwind', 'Summit & Co', 'Harborline', 'Pinecrest', 'Atlas Group', 'Bluebird', 'Ironbridge', 'Lumen', 'Redwood', 'Kestrel', 'Meridian', 'Copperfield'];

  /* ---------- marketplace ---------- */
  const I = (id, name, type, price, appr, up, blurb, art) => ({ id, name, type, price, appr, up, blurb, art: art || id });
  D.items = [
    I('condo', 'Studio condo', 'house', 95000, .025, .012, 'One room, one window, all yours.'),
    I('apt', 'City apartment', 'house', 185000, .03, .012, 'One bedroom near the train.'),
    I('house1', 'Starter home', 'house', 265000, .032, .014, 'Two bedrooms and a small yard.'),
    I('house2', 'Family home', 'house', 480000, .034, .014, 'Four bedrooms, a garage, good schools.'),
    I('modern', 'Modern house', 'house', 960000, .036, .015, 'Glass walls, flat roof, a pool.'),
    I('lake', 'Lake house', 'house', 1400000, .034, .016, 'Your own dock on quiet water.'),
    I('pent', 'Penthouse', 'house', 3200000, .038, .018, 'The whole top floor and the skyline.'),
    I('mansion', 'Mansion', 'house', 8500000, .04, .02, 'Twelve bedrooms. You will find them all eventually.'),
    I('cabin', 'Mountain cabin', 'vacation', 320000, .028, .014, 'A-frame in the pines, woodstove included.'),
    I('villa', 'Beach villa', 'vacation', 2600000, .036, .018, 'Terracotta roof, sea view, palm tree.'),
    I('hatch', 'Used hatchback', 'car', 6500, -.1, .09, 'It starts. Most mornings.'),
    I('sedan', 'Sedan', 'car', 28000, -.11, .04, 'Sensible, reliable, forgettable.'),
    I('suv', 'SUV', 'car', 52000, -.11, .04, 'Room for everyone and their stuff.'),
    I('muscle', 'Muscle car', 'car', 68000, -.07, .05, 'Loud in the best way.'),
    I('sport', 'Sports coupe', 'car', 125000, -.08, .05, 'Two seats and a lot of opinions.'),
    I('classic', 'Classic car', 'car', 185000, .035, .045, 'Chrome, whitewalls and a waiting list.'),
    I('super', 'Supercar', 'car', 440000, -.04, .06, 'Zero to regret in 2.8 seconds.'),
    I('moto', 'Motorcycle', 'car', 14000, -.09, .05, 'Freedom on two wheels.'),
    I('chain', 'Gold chain', 'jewelry', 2400, .02, 0, 'Solid, heavy, noticed.'),
    I('ring', 'Diamond ring', 'jewelry', 9500, .025, 0, 'A full carat, brilliant cut.'),
    I('necklace', 'Diamond necklace', 'jewelry', 64000, .03, 0, 'It gets its own insurance policy.'),
    I('watch', 'Steel watch', 'jewelry', 3800, .01, 0, 'Automatic movement, sapphire glass.'),
    I('chrono', 'Swiss chronograph', 'jewelry', 42000, .04, 0, 'People who know, know.'),
    I('sail', 'Sailboat', 'boat', 78000, -.04, .07, 'Thirty feet of fiberglass and patience.'),
    I('yacht', 'Motor yacht', 'boat', 2400000, -.05, .08, 'Three decks. A crew. A helipad, sort of.'),
    I('prop', 'Propeller plane', 'aircraft', 390000, -.03, .06, 'Four seats and the whole sky. Needs a pilot license.'),
    I('jet', 'Private jet', 'aircraft', 18000000, -.04, .05, 'Crew included. No more airport lines.')
  ];
  D.item = {}; D.items.forEach(i => { D.item[i.id] = i; });
  D.rent = [{ id: 'room', name: 'Shared room', cost: 5400 }, { id: 'studio', name: 'Studio apartment', cost: 11000 }, { id: 'onebed', name: 'One-bedroom apartment', cost: 17500 }, { id: 'lux', name: 'Luxury apartment', cost: 42000 }];

  /* ---------- business ---------- */
  const B = (id, name, cost, rev, margin, emp, vol) => ({ id, name, cost, rev, margin, emp, vol: vol || .16 });
  D.biz = [B('lawn', 'Landscaping company', 15000, 70000, .25, 2), B('online', 'Online store', 22000, 95000, .22, 1, .25), B('foodtruck', 'Food truck', 48000, 150000, .21, 2), B('carwash', 'Car wash', 60000, 170000, .24, 4), B('barber', 'Barbershop', 72000, 200000, .2, 3), B('bakery', 'Bakery', 95000, 260000, .19, 5), B('salon', 'Hair and nail salon', 110000, 300000, .2, 6),
    B('cafe', 'Coffee shop', 135000, 400000, .18, 6), B('boutique', 'Clothing brand', 180000, 480000, .22, 5, .35), B('tech', 'Tech startup', 210000, 520000, .24, 6, .45), B('gym', 'Fitness gym', 290000, 640000, .23, 8), B('restaurant', 'Restaurant', 390000, 980000, .16, 16), B('bar', 'Sports bar', 450000, 1100000, .18, 12), B('realty', 'Real estate agency', 600000, 1600000, .25, 10, .3), B('club', 'Nightclub', 820000, 2300000, .17, 20, .22), B('dealer', 'Car dealership', 1150000, 4600000, .1, 14),
    B('construction', 'Construction company', 2500000, 8000000, .15, 60), B('software', 'Software company', 4000000, 12000000, .32, 40, .4), B('hotel', 'Hotel', 6000000, 14000000, .2, 80), B('grocery', 'Supermarket chain', 9000000, 38000000, .07, 120), B('studio', 'Movie studio', 25000000, 60000000, .22, 100, .55), B('pharma', 'Pharmaceutical company', 30000000, 70000000, .27, 150, .45),
    B('social', 'Social media platform', 40000000, 90000000, .33, 120, .6), B('oil', 'Oil company', 90000000, 320000000, .18, 400), B('airline', 'Airline', 120000000, 420000000, .1, 900), B('bank', 'Private bank', 150000000, 300000000, .29, 300, .3)];
  D.bizSize = t => t.cost < 150000 ? 'small' : t.cost < 2000000 ? 'mid' : 'big';

  /* ---------- crime ---------- */
  const K = (id, name, min, succ, det, lo, hi, sev, stat, o) => Object.assign({ id, name, min, succ, det, earn: [lo, hi], sev, stat }, o || {});
  D.crimes = [
    K('shoplift', 'Shoplifting', 10, .76, .16, 20, 320, 1, 'luck'),
    K('pickpocket', 'Pickpocketing', 12, .6, .2, 40, 900, 1, 'fit'),
    K('scam', 'Running a scam', 16, .54, .2, 500, 12000, 2, 'charm'),
    K('cartheft', 'Car theft', 15, .48, .32, 2000, 18000, 3, 'smarts'),
    K('burglary', 'Burglary', 16, .5, .3, 800, 15000, 3, 'fit'),
    K('hack', 'Hacking', 16, .42, .18, 3000, 70000, 3, 'smarts', { need: { smarts: 60 } }),
    K('robbery', 'Armed robbery', 18, .4, .46, 2000, 30000, 4, 'fit'),
    K('heist', 'Bank heist', 21, .18, .55, 90000, 950000, 5, 'smarts'),
    K('dealing', 'Drug dealing', 16, .5, .3, 0, 0, 3, 'charm', { hidden: true }),
    K('racket', 'Racketeering', 18, .5, .3, 0, 0, 5, 'charm', { hidden: true }),
    K('assault', 'Assault', 14, .5, .5, 0, 0, 3, 'fit', { hidden: true })
  ];
  D.crime = {}; D.crimes.forEach(c => { D.crime[c.id] = c; });
  D.sentence = { 1: [0, 1], 2: [0, 2], 3: [1, 5], 4: [3, 10], 5: [8, 25] };
  D.crimeRanks = ['Novice', 'Amateur', 'Capable', 'Skilled', 'Professional', 'Mastermind'];

  /* ---------- activities and lessons ---------- */
  const A = (id, name, cost, min, fx, o) => Object.assign({ id, name, cost, min, fx }, o || {});
  D.activities = [
    A('read', 'Read a book', 0, 6, { smarts: 2, happy: 1, stress: -3 }, { say: 'I read a book I could not put down.' }),
    A('hobby', 'Work on a hobby', 0, 5, { art: 2, happy: 3, stress: -4 }, { say: 'I lost a whole weekend to my hobby.' }),
    A('meditate', 'Meditate', 0, 10, { grit: 2, happy: 2, stress: -12 }, { say: 'I meditated every morning for a month.' }),
    A('volunteer', 'Volunteer', 0, 12, { happy: 4, charm: 1 }, { say: 'I volunteered at a local shelter.', karma: 4 }),
    A('movies', 'Go to the movies', 30, 6, { happy: 3, stress: -4 }, { say: 'I saw a movie on the big screen.' }),
    A('concert', 'Go to a concert', 130, 12, { happy: 6, stress: -6 }, { say: 'I went to a concert and lost my voice singing along.' }),
    A('class', 'Take an evening class', 420, 16, { smarts: 3, grit: 1 }, { say: 'I took an evening class and actually did the homework.' }),
    A('spa', 'Spa day', 350, 18, { happy: 4, looks: 1, stress: -15 }, { say: 'I spent a day at the spa and came out a new person.' }),
    A('party', 'Throw a party', 650, 18, { happy: 6, charm: 2, stress: -4 }, { say: 'I threw a party. The neighbors may never forgive me.', meet: true }),
    A('vacation', 'Take a vacation', 3600, 18, { happy: 10, stress: -25 }, { say: 'I took a real vacation and did not check my phone once.' }),
    A('backpack', 'Backpack abroad', 2400, 18, { happy: 7, charm: 2, smarts: 1, stress: -12 }, { say: 'I backpacked through places I could not pronounce.' }),
    A('makeover', 'Get a makeover', 900, 16, { looks: 3, happy: 2 }, { say: 'New haircut, new clothes, new me.' }),
    A('games', 'Play video games', 0, 6, { happy: 3, stress: -5 }, { o: [[.7, 'I lost a whole weekend to a new game.', {}], [.3, 'I got so good at a game that strangers online asked for tips.', { charm: 1, happy: 2 }]] }),
    A('hike', 'Go hiking', 0, 8, { fit: 2, happy: 2, stress: -6 }, { o: [[.85, 'I hiked a trail with a view worth every step.', {}], [.15, 'I got lost on the trail for hours before finding my way back.', { happy: -3, grit: 2 }]] }),
    A('cook', 'Cook a fancy dinner', 60, 10, { happy: 3, art: 1 }, { o: [[.65, 'I cooked a dinner that tasted like a restaurant made it.', { charm: 1 }], [.35, 'I set off the smoke alarm. We ordered pizza.', { happy: -1 }]] }),
    A('garden', 'Start a garden', 80, 8, { happy: 3, stress: -5, health: 1 }, { say: 'I grew tomatoes. Ugly, delicious tomatoes.' }),
    A('museum', 'Visit a museum', 25, 6, { smarts: 2, art: 1 }, { say: 'I wandered a museum for an entire afternoon.' }),
    A('beach', 'Beach day', 40, 4, { happy: 4, stress: -6 }, { o: [[.8, 'I spent a lazy day at the beach.', {}], [.2, 'I fell asleep on the beach and burned like a lobster.', { health: -1, happy: -2 }]] }),
    A('themepark', 'Theme park', 160, 6, { happy: 6, stress: -4 }, { say: 'I rode every coaster at the theme park twice.' }),
    A('karaoke', 'Karaoke night', 50, 16, { happy: 4, charm: 1 }, { o: [[.6, 'I sang my heart out at karaoke. The crowd went wild.', { charm: 1, art: 1 }], [.4, 'I sang at karaoke. Someone recorded it. It is out there now.', { happy: -1 }]], meet: true }),
    A('roadtrip', 'Road trip', 800, 18, { happy: 7, stress: -12 }, { need: 'license', say: 'I drove across the country with the windows down.' }),
    A('yoga', 'Yoga classes', 300, 12, { fit: 2, health: 2, stress: -8 }, { say: 'I took yoga all year. I can almost touch my toes.' }),
    A('club', 'Go clubbing', 120, 18, { happy: 5, stress: -3 }, { o: [[.6, 'I danced until the lights came on.', {}], [.25, 'I met someone interesting on the dance floor.', { charm: 1 }], [.15, 'I lost my phone and my dignity at the club.', { happy: -4 }]], meet: true }),
    A('podcast', 'Start a podcast', 400, 16, { charm: 1, art: 1 }, { o: [[.85, 'I started a podcast. Mostly my friends listen.', {}], [.15, 'An episode of my podcast went viral.', { happy: 6, fans: 20000 }]] }),
    A('cruise', 'Go on a cruise', 6500, 18, { happy: 12, stress: -25 }, { say: 'I took a cruise and ate my weight in buffet shrimp.' })
  ];
  /* risky adventures: big thrills, small chance of getting hurt */
  D.thrills = [
    A('skydive', 'Skydiving', 450, 18, { happy: 9, grit: 2, stress: -8 }, { hurt: .03, die: .0015, say: 'I jumped out of a plane. Best minute of my life.' }),
    A('bungee', 'Bungee jumping', 200, 16, { happy: 7, grit: 2 }, { hurt: .03, die: .0008, say: 'I bungee jumped off a bridge and screamed the whole way.' }),
    A('climb', 'Climb a mountain', 3500, 18, { fit: 4, grit: 4, happy: 8 }, { hurt: .08, die: .004, say: 'I summited a real mountain.' }),
    A('scuba', 'Scuba diving', 900, 14, { happy: 7, stress: -10 }, { hurt: .02, die: .001, say: 'I swam with sea turtles on a scuba dive.' }),
    A('surf', 'Surfing lessons', 300, 10, { fit: 3, happy: 5 }, { hurt: .04, say: 'I stood up on a surfboard. Twice.' }),
    A('race', 'Race cars at a track day', 1800, 18, { happy: 9, stress: -6 }, { hurt: .05, die: .002, need: 'license', say: 'I hit 140 miles an hour on a race track.' }),
    A('shark', 'Cage dive with sharks', 1200, 18, { happy: 8, grit: 3 }, { hurt: .01, say: 'I was inches from a great white shark.' })
  ];
  D.lessons = [
    A('music', 'Music lessons', 900, 5, { art: 3, grit: 1 }), A('swim', 'Swimming lessons', 400, 4, { fit: 3, health: 1 }), A('martial', 'Martial arts', 800, 6, { grit: 2, fit: 3 }),
    A('tutor', 'Tutoring', 1200, 6, { smarts: 3 }), A('art', 'Art classes', 500, 5, { art: 3, happy: 1 }), A('dance', 'Dance classes', 600, 5, { fit: 2, looks: 1, charm: 1 }),
    A('acting', 'Acting classes', 700, 8, { charm: 3, art: 1 }), A('coding', 'Coding camp', 1500, 9, { smarts: 2, grit: 1, art: 1 }), A('language', 'Language lessons', 700, 6, { smarts: 2, charm: 1 }), A('sportscamp', 'Summer sports camp', 1100, 7, { fit: 4, happy: 2 })
  ];
  D.lessons.forEach(l => { l.lesson = true; });

  /* ---------- health ---------- */
  D.cond = {
    flu: { name: 'A bad flu', hit: 4, cost: 200, cure: 1, temp: true },
    injury: { name: 'An injury', hit: 5, cost: 1800, cure: .9, temp: true },
    depression: { name: 'Depression', hit: 2, cost: 2400, cure: .55, mood: -10 },
    anxiety: { name: 'Anxiety', hit: 1, cost: 1800, cure: .6, mood: -5 },
    asthma: { name: 'Asthma', hit: 1, cost: 900, cure: 0, chronic: true },
    hypertension: { name: 'High blood pressure', hit: 2, cost: 1200, cure: 0, chronic: true },
    diabetes: { name: 'Type 2 diabetes', hit: 3, cost: 4200, cure: 0, chronic: true },
    heart: { name: 'Heart disease', hit: 5, cost: 16000, cure: .2, chronic: true, severe: true },
    cancer: { name: 'Cancer', hit: 9, cost: 60000, cure: .5, severe: true },
    liver: { name: 'Liver disease', hit: 5, cost: 22000, cure: .25, chronic: true, severe: true },
    lung: { name: 'Lung disease', hit: 5, cost: 20000, cure: .15, chronic: true, severe: true }
  };
  D.fameTiers = [[0, 'Unknown'], [1000, 'Local name'], [25000, 'Rising'], [250000, 'Well known'], [2000000, 'Famous'], [20000000, 'Superstar'], [100000000, 'Global icon']];
})();

