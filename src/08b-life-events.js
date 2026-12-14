/* ===== more life: a second library of random events, including ones only certain personalities get ===== */
(function () {
  const U = L.U, P = L.people;
  const lib = L.events.lib, T = o => { lib[o.id] = o; }, W = (...o) => o;
  const tr = t => S => !!(S.traits && S.traits.includes(t));
  const free = S => !S.prison;
  const adult = S => S.age >= 18 && !S.prison;

  /* ---------- trait events ---------- */
  T({ id: 'luckyBreak', cat: 'Life', dyn: true, text: 'Something good is in the air today. You can feel it.', choices: [
    { label: 'Check the couch cushions', o: W([.5, 'I found $400 stuffed in the couch. Lucky me.', { $: 400, st: { happy: 3 }, tone: 'good' }], [.5, 'I found a winning scratch card in an old jacket: $2,500!', { $: 2500, st: { happy: 6 }, tone: 'good' }]) },
    { label: 'Buy a raffle ticket', o: W([.6, 'I won the raffle. A weekend away, all paid.', { st: { happy: 8, stress: -10 }, tone: 'good' }], [.4, 'I won a year of free coffee at the raffle.', { st: { happy: 4 }, tone: 'good' }]) },
    { label: 'Ignore it and go about your day', t: 'I ignored the feeling. Nothing happened. Or did it?', fx: {} }] });
  T({ id: 'bookClub', cat: 'Life', ages: [10, 80], cool: 6, w: 2, when: S => tr('bookworm')(S) && free(S), text: 'You have read every book in the house twice. A friend invites you to a book club.', choices: [
    { label: 'Join and lead the discussion', t: 'I joined the book club and ended up running it.', fx: { st: { smarts: 3, charm: 2, happy: 3 }, tone: 'good' } },
    { label: 'Start writing your own book', o: W([.75, 'I started writing a novel. Forty pages so far.', { st: { art: 4, smarts: 1 } }], [.25, 'I wrote a short story that a magazine actually published.', { $: 600, st: { art: 4, happy: 6 }, tone: 'good', mark: 'I got a short story published.' }]) },
    { label: 'Stay home and read alone', t: 'I stayed home with a book. Perfect evening.', fx: { st: { smarts: 2, happy: 1 } } }] });
  T({ id: 'scout', cat: 'Health', ages: [12, 30], cool: 5, w: 2, when: S => tr('athlete')(S) && free(S), text: 'A coach at the gym watches you train and asks if you have ever competed.', choices: [
    { label: 'Enter a local competition', o: W([.55, 'I won my first competition. They gave me a trophy taller than my dog.', { st: { fit: 3, happy: 7 }, tone: 'good', mark: 'I won my first athletic competition.' }], [.45, 'I placed fourth. Not bad for a first try.', { st: { fit: 2, grit: 2 } }]) },
    { label: 'Ask for training tips', t: 'The coach showed me a routine that changed everything.', fx: { st: { fit: 4, health: 2 } } },
    { label: 'Say you just do it for fun', t: 'I told the coach I just train for fun. That is still true.', fx: { st: { happy: 2 } } }] });
  T({ id: 'gallery', cat: 'Fame', ages: [15, 80], cool: 6, w: 2, when: S => tr('creative')(S) && free(S), text: 'A small gallery owner saw your work online and offers you a corner of the wall.', choices: [
    { label: 'Show your best pieces', o: W([.4, 'Everything sold on opening night.', { $: 3500, st: { art: 3, happy: 8 }, fans: .3, tone: 'good', mark: 'My art sold out at a gallery show.' }], [.6, 'A few people liked it. One bought a small piece.', { $: 300, st: { art: 2, happy: 3 } }]) },
    { label: 'Make something brand new for it', o: W([.5, 'My new piece got written up in the local paper.', { st: { art: 5, happy: 5 }, fans: .2, tone: 'good' }], [.5, 'I ran out of time and showed something half-finished.', { st: { happy: -3 } }]) },
    { label: 'Turn it down. Not ready yet', t: 'I passed on the gallery. Next time.', fx: { st: { art: 1 } } }] });
  T({ id: 'roadRage', cat: 'Crime', ages: [17, 75], cool: 5, w: 2, when: S => tr('hothead')(S) && free(S), text: 'A driver cuts you off, then flips you off at the light.', choices: [
    { label: 'Get out and confront them', o: W([.45, 'We screamed at each other until the light turned green twice.', { st: { stress: 8, happy: -2 } }], [.35, 'It turned into a fistfight in the street. I won, barely.', { st: { grit: 2, health: -4 }, heat: 2, karma: -4 }], [.2, 'Someone filmed the whole thing. It went viral for the wrong reasons.', { st: { happy: -5 }, image: -8, heat: 1 }]) },
    { label: 'Lay on the horn', t: 'I leaned on the horn for a solid ten seconds. It helped a little.', fx: { st: { stress: -2 } } },
    { label: 'Breathe and let it go', t: 'I took a deep breath and let it go. Growth.', fx: { st: { grit: 3, stress: -3 }, karma: 2, tone: 'good' } }] });
  T({ id: 'barFight', cat: 'Crime', ages: [18, 60], cool: 7, w: 1.5, when: S => tr('hothead')(S) && free(S), text: 'Someone at a bar spills a drink on you and laughs about it.', choices: [
    { label: 'Throw a punch', o: W([.5, 'I knocked him flat. The bouncer threw me out.', { st: { grit: 2 }, heat: 1.5, karma: -3 }], [.3, 'He swung back harder. I woke up in the ER.', { st: { health: -10, happy: -5 }, cond: 'injury', tone: 'bad' }], [.2, 'The police showed up. I spent the night in a holding cell.', { heat: 3, st: { happy: -6 }, tone: 'bad' }]) },
    { label: 'Make him buy you a drink', o: W([.6, 'He apologized and bought a round. We ended up friends.', { st: { charm: 2, happy: 3 }, tone: 'good' }], [.4, 'He refused. I left before it got ugly.', { st: { grit: 1 } }]) },
    { label: 'Walk away', t: 'I walked out. Not worth it.', fx: { st: { grit: 2 }, karma: 1 } }] });
  T({ id: 'volunteer', cat: 'Life', ages: [12, 85], cool: 5, w: 2, when: S => tr('kind')(S) && free(S), text: 'The local shelter is short on volunteers this winter.', choices: [
    { label: 'Volunteer every weekend', t: 'I volunteered all winter. People remember my name there now.', fx: { st: { happy: 6, charm: 2 }, karma: 8, tone: 'good' } },
    { label: 'Organize a donation drive', o: W([.7, 'My donation drive filled three trucks.', { st: { happy: 7, charm: 3 }, karma: 10, tone: 'good', mark: 'I organized a donation drive that filled three trucks.' }], [.3, 'Only a few people donated, but every bit helped.', { st: { happy: 2 }, karma: 4 }]) },
    { label: 'Donate $500', if: S => S.cash >= 500 * L.col(S), t: 'I donated $500 to the shelter.', fx: { $: -500, karma: 6, st: { happy: 3 } } },
    { label: 'Not this year', t: 'I could not this year.', fx: {} }] });
  T({ id: 'impulse', cat: 'Money', ages: [18, 80], cool: 4, w: 2, when: S => tr('wild')(S) && adult(S), text: 'At 2 a.m. you find a cheap flight to somewhere you have never heard of. It leaves in six hours.', choices: [
    { label: 'Book it and go', o: W([.7, 'I went on a spontaneous trip and had the best week of the year.', { $: -900, st: { happy: 10, stress: -12 }, tone: 'good' }], [.3, 'I missed work all week. My boss was not amused.', { $: -900, st: { happy: 5 }, job: { perf: -12 } }]) },
    { label: 'Buy a motorcycle instead', o: W([.8, 'I bought a used motorcycle on a whim. No regrets.', { $: -4000, st: { happy: 7 } }], [.2, 'I crashed it the first week.', { $: -4000, cond: 'injury', st: { health: -8 }, tone: 'bad' }]) },
    { label: 'Go to sleep like a normal person', t: 'I closed the laptop and went to sleep.', fx: { st: { grit: 2 } } }] });
  T({ id: 'coupon', cat: 'Money', ages: [18, 90], cool: 5, w: 2, when: S => tr('frugal')(S) && adult(S), text: 'You find a way to cut your bills by switching providers and cooking at home.', choices: [
    { label: 'Go all in on saving', t: 'I cut every subscription and meal-prepped for months.', fx: { $: 1800, st: { grit: 2, happy: -1 } } },
    { label: 'Start a side hustle reselling deals', o: W([.6, 'My reselling side hustle made real money.', { $: 3200, st: { smarts: 1 }, tone: 'good' }], [.4, 'I ended up with a garage full of stuff nobody wants.', { $: -600, st: { happy: -2 } }]) },
    { label: 'Treat yourself for once', t: 'I treated myself to something nice. Just this once.', fx: { $: -300, st: { happy: 5 } } }] });
  T({ id: 'rivalJob', cat: 'Work', ages: [20, 65], cool: 6, w: 2, when: S => tr('ambitious')(S) && !!S.job && free(S), text: 'A coworker is going for the same promotion as you.', choices: [
    { label: 'Outwork them', o: W([.6, 'I worked late every night for months. The boss noticed.', { job: { perf: 15 }, st: { stress: 10, grit: 2 }, tone: 'good' }], [.4, 'I outworked everyone and burned out a little.', { job: { perf: 8 }, st: { stress: 16, health: -3 } }]) },
    { label: 'Sabotage them quietly', o: W([.55, 'Their big presentation file somehow went missing. I got the spotlight.', { job: { perf: 12 }, karma: -10 }], [.45, 'I got caught. HR wrote me up.', { job: { perf: -20 }, karma: -6, st: { happy: -5 }, tone: 'bad' }]) },
    { label: 'Team up with them', t: 'We teamed up. The boss loved it, and we both got a raise.', fx: { job: { perf: 8, pay: .04 }, st: { charm: 2 }, karma: 3, tone: 'good' } }] });

  /* ---------- childhood and teens ---------- */
  T({ id: 'treehouse', cat: 'Family', ages: [6, 11], once: true, need: ['parent'], text: '{parent} offers to build a treehouse with you this summer.', choices: [
    { label: 'Build it together', t: '{parent} and I built a treehouse. It leans a little. It is perfect.', fx: { rel: ['parent', 10], st: { happy: 6, art: 1 }, tone: 'good' } },
    { label: 'Design it yourself', o: W([.6, 'I designed the treehouse myself. It even has a rope ladder.', { st: { smarts: 2, art: 3, happy: 4 } }], [.4, 'My design collapsed. We started over together.', { rel: ['parent', 5], st: { grit: 2 } }]) },
    { label: 'Ask for a video game instead', t: 'I asked for a video game instead. {parent} looked a little sad.', fx: { rel: ['parent', -3], st: { happy: 3 } } }] });
  T({ id: 'lemonade', cat: 'Money', ages: [6, 12], cool: 4, when: free, text: 'It is the hottest day of the year. You could set up a lemonade stand.', choices: [
    { label: 'Charge $1 a cup', o: W([.7, 'I sold out of lemonade and made $46.', { $: 46, st: { happy: 4 }, tone: 'good' }], [.3, 'A wasp landed in the pitcher. Business closed early.', { $: 8, st: { happy: -1 } }]) },
    { label: 'Charge $5 a cup, premium lemonade', o: W([.35, 'Fancy lemonade with mint sold like crazy. I made $110.', { $: 110, st: { smarts: 2, charm: 2 }, tone: 'good' }], [.65, 'Nobody wanted $5 lemonade. I drank it myself.', { st: { happy: -1 } }]) },
    { label: 'Give it away free', t: 'I gave lemonade away to everyone who walked by.', fx: { st: { happy: 3, charm: 1 }, karma: 3 } }] });
  T({ id: 'sleepover', cat: 'Life', ages: [7, 13], cool: 3, need: ['friend'], text: '{friend} invites you to a sleepover.', choices: [
    { label: 'Stay up all night', t: 'We stayed up until 4 a.m. telling ghost stories.', fx: { rel: ['friend', 8], st: { happy: 5 } } },
    { label: 'Prank call people', o: W([.7, 'We prank called a pizza place. Best night ever.', { rel: ['friend', 8], st: { happy: 5 } }], [.3, 'The pizza place called back. Our parents found out.', { rel: ['parent', -3], st: { happy: -2 } }]) },
    { label: 'Fall asleep first', t: 'I fell asleep first. They drew on my face.', fx: { rel: ['friend', 3], st: { happy: 1 } } }] });
  T({ id: 'braces', cat: 'Health', ages: [11, 15], once: true, text: 'The dentist says you need braces.', choices: [
    { label: 'Get the colorful ones', t: 'I got rainbow braces. Two years later, perfect teeth.', fx: { st: { looks: 5, happy: 1 } } },
    { label: 'Beg for clear aligners', o: W([.6, 'My parents paid for clear aligners. Nobody even noticed.', { st: { looks: 5, happy: 2 } }], [.4, 'Too expensive. Metal braces it is.', { st: { looks: 4, happy: -2 } }]) },
    { label: 'Refuse', t: 'I refused braces. My smile stayed a little crooked.', fx: { st: { looks: -2 } } }] });
  T({ id: 'band', cat: 'Life', ages: [13, 19], cool: 4, need: ['friend'], when: free, text: '{friend} wants to start a band in the garage.', choices: [
    { label: 'Play guitar', o: W([.5, 'Our band played one show. Twelve people came. It was amazing.', { st: { art: 4, happy: 5, charm: 1 }, rel: ['friend', 6], tone: 'good' }], [.5, 'We practiced for months and broke up over a song name.', { st: { art: 3 }, rel: ['friend', -3] }]) },
    { label: 'Be the singer', o: W([.4, 'I sang at the school talent night and nailed it.', { st: { art: 3, charm: 3, happy: 5 }, tone: 'good' }], [.6, 'My voice cracked on the high note. Twice.', { st: { art: 2, happy: -3 } }]) },
    { label: 'Be the manager', t: 'I managed the band and booked them two paid gigs.', fx: { $: 60, st: { smarts: 2, charm: 2 } } }] });
  T({ id: 'learnDrive', cat: 'Family', ages: [15, 17], once: true, need: ['parent'], text: '{parent} offers to teach you to drive in the empty church parking lot.', choices: [
    { label: 'Take it slow', t: '{parent} taught me to drive. Only one curb was harmed.', fx: { rel: ['parent', 6], st: { grit: 2 } } },
    { label: 'Show off', o: W([.6, 'I did a perfect parallel park on my first try.', { st: { happy: 4, charm: 1 } }], [.4, 'I backed into a light pole. {parent} was quiet the whole drive home.', { rel: ['parent', -4], $: -400 }]) }] });
  T({ id: 'summerCamp', cat: 'Life', ages: [8, 15], cool: 4, text: 'Your parents are sending you to summer camp.', choices: [
    { label: 'Science camp', t: 'I built a rocket at science camp. It flew three hundred feet.', fx: { st: { smarts: 4, happy: 3 } } },
    { label: 'Sports camp', t: 'Sports camp was brutal and awesome.', fx: { st: { fit: 4, grit: 2, happy: 2 } } },
    { label: 'Arts camp', t: 'At arts camp I painted my first real painting.', fx: { st: { art: 5, happy: 3 } } },
    { label: 'Sneak out to the lake at night', o: W([.6, 'We snuck out to the lake under the stars. Unforgettable.', { st: { happy: 6, grit: -1 } }], [.4, 'We got caught and sent home early.', { st: { happy: -4 }, rel: ['parents', -4] }]) }] });
  T({ id: 'tiktokKid', cat: 'Fame', ages: [12, 22], cool: 4, when: free, text: 'One of your silly videos starts getting thousands of views overnight.', choices: [
    { label: 'Post another one right away', o: W([.4, 'The second video blew up even more. People recognize me at school now.', { fans: 1, st: { happy: 6, charm: 2 }, tone: 'good', run: S => { S.fame.followers += 25000; S.fame.acct = true; } }], [.6, 'The second one flopped. The internet moves on fast.', { st: { happy: -2 } }]) },
    { label: 'Delete it, too embarrassing', t: 'I deleted the video. Too much attention.', fx: { st: { happy: -1 } } },
    { label: 'Ignore it', t: 'I ignored it. It faded in a week.', fx: {} }] });
  T({ id: 'firstJobSummer', cat: 'Work', ages: [14, 17], once: true, when: free, text: 'The ice cream shop down the street is hiring for summer.', choices: [
    { label: 'Take the job', t: 'I scooped ice cream all summer and made $1,600.', fx: { $: 1600, st: { grit: 3, charm: 1 } } },
    { label: 'Mow lawns instead', o: W([.7, 'My lawn business had eight customers by August.', { $: 2200, st: { grit: 3, fit: 2 }, tone: 'good' }], [.3, 'I ran over a garden hose and had to pay for it.', { $: 300, st: { happy: -1 } }]) },
    { label: 'Enjoy the summer', t: 'I spent the summer doing absolutely nothing. Bliss.', fx: { st: { happy: 5 } } }] });

  /* ---------- adult life ---------- */
  T({ id: 'flood', cat: 'Life', ages: [18, 95], cool: 12, w: .7, when: S => adult(S) && S.home.type !== 'family', text: 'A storm floods your street overnight. Water is coming under the door.', choices: [
    { label: 'Save your stuff', o: W([.6, 'I saved most of my things. The carpet was a loss.', { $: -1500, st: { stress: 8 } }], [.4, 'The flood ruined almost everything on the ground floor.', { $: -8000, st: { happy: -8, stress: 12 }, tone: 'bad' }]) },
    { label: 'Help the neighbors first', t: 'I helped my elderly neighbors out first. My place took damage, but they were safe.', fx: { $: -3000, karma: 8, st: { happy: 3 }, tone: 'good' } },
    { label: 'Evacuate right away', t: 'I evacuated with a backpack and my phone. Insurance covered most of it.', fx: { $: -700, st: { stress: 6 } } }] });
  T({ id: 'inheritance', cat: 'Money', ages: [25, 80], cool: 99, once: true, w: .5, when: adult, text: 'A lawyer calls. A great-aunt you met twice has left you something in her will.', choices: [
    { label: 'Hear what it is', o: W([.5, 'She left me $40,000 and a very judgmental cat portrait.', { $: 40000, st: { happy: 7 }, tone: 'good', mark: 'I received an unexpected inheritance.' }], [.35, 'She left me her antique collection. It sold for $12,000.', { $: 12000, st: { happy: 4 }, tone: 'good' }], [.15, 'She left me a mountain of debt. I declined the estate.', { st: { happy: -3 } }]) }] });
  T({ id: 'scam', cat: 'Money', ages: [18, 95], cool: 6, when: adult, text: 'A message says you have won a luxury cruise. Just pay a $299 processing fee.', choices: [
    { label: 'Pay the fee', o: W([.95, 'It was a scam. They also took $1,200 from my card.', { $: -1500, st: { happy: -5 }, tone: 'bad' }], [.05, 'Somehow it was real. I went on a cruise.', { $: -299, st: { happy: 10 }, tone: 'good' }]) },
    { label: 'Report it', t: 'I reported the scam. Nice try.', fx: { st: { smarts: 1 }, karma: 1 } },
    { label: 'Scam the scammer back', if: S => S.st.smarts >= 55, t: 'I kept the scammer on the phone for two hours with fake bank details. Very satisfying.', fx: { st: { happy: 4, smarts: 1 } } }] });
  T({ id: 'gym', cat: 'Health', ages: [20, 70], cool: 5, when: adult, text: 'January again. Your gym membership card is staring at you.', choices: [
    { label: 'Go every single day', o: W([.5, 'I actually kept it up all year. Best shape of my life.', { st: { fit: 8, health: 4, looks: 2, happy: 3 }, tone: 'good' }], [.5, 'I went every day for three weeks and then never again.', { st: { fit: 2 } }]) },
    { label: 'Hire a personal trainer', if: S => S.cash >= 2000 * L.col(S), t: 'My trainer was terrifying and effective.', fx: { $: -2000, st: { fit: 9, health: 3, grit: 2 } } },
    { label: 'Cancel the membership', t: 'I canceled the membership. Walking counts, right?', fx: { $: 200 } }] });
  T({ id: 'reality', cat: 'Fame', ages: [20, 45], cool: 99, once: true, w: .5, when: S => adult(S) && S.st.looks >= 55, text: 'A producer asks you to join a dating reality show filmed on a tropical island.', choices: [
    { label: 'Sign up', o: W([.35, 'I became the fan favorite on the show. My phone has not stopped buzzing.', { fans: 3, st: { happy: 8, charm: 3 }, tone: 'good', mark: 'I starred on a reality dating show.', run: S => { S.fame.followers += 400000; S.fame.acct = true; } }], [.45, 'I was on the show for two episodes. Some people still recognize me.', { st: { happy: 3 }, run: S => { S.fame.followers += 40000; S.fame.acct = true; } }], [.2, 'They edited me into the villain. The internet hates me.', { image: -20, st: { happy: -8 }, tone: 'bad', run: S => { S.fame.followers += 120000; S.fame.acct = true; } }]) },
    { label: 'No way', t: 'I turned down the reality show.', fx: {} }] });
  T({ id: 'gameShow', cat: 'Money', ages: [18, 80], cool: 99, once: true, w: .5, when: adult, text: 'You get picked to be a contestant on a TV quiz show.', choices: [
    { label: 'Play it safe', o: W([.7, 'I walked away with $25,000.', { $: 25000, st: { happy: 6 }, tone: 'good' }], [.3, 'I froze on an easy question and left with $1,000.', { $: 1000, st: { happy: -2 } }]) },
    { label: 'Go for the million', o: W([1, '', { run: S => { const p = U.clamp(.08 + (S.st.smarts - 50) / 120, .03, .45); if (U.chance(p)) { L.earn(S, Math.round(1e6 * L.col(S)), 'Windfalls'); L.stat(S, 'happy', 20); L.mark(S, 'I won a million dollars on a quiz show.', 'gold'); return 'I answered the final question right. A MILLION DOLLARS.'; } L.stat(S, 'happy', -6); return 'I got the last question wrong and left with nothing.'; } }]) }] });
  T({ id: 'neighborFeud', cat: 'Life', ages: [22, 90], cool: 8, when: S => adult(S) && S.home.type !== 'family', text: 'Your new neighbor plays drums at 1 a.m. every night.', choices: [
    { label: 'Knock and ask nicely', o: W([.6, 'They apologized and bought me earplugs. We are friendly now.', { st: { happy: 2, charm: 1 } }], [.4, 'They laughed in my face. The drumming got louder.', { st: { stress: 8 } }]) },
    { label: 'Call the landlord or the HOA', t: 'I complained to the landlord. It stopped. They glare at me now.', fx: { st: { stress: -3 } } },
    { label: 'Fight fire with fire: buy a tuba', t: 'I bought a tuba. We reached an understanding.', fx: { $: -300, st: { art: 2, happy: 3 } } }] });
  T({ id: 'sideHustle', cat: 'Money', ages: [18, 60], cool: 5, when: adult, text: 'A friend says you could make good money with a side hustle on weekends.', choices: [
    { label: 'Drive for a ride app', t: 'I drove on weekends and made $4,800 this year.', fx: { $: 4800, st: { stress: 6 } } },
    { label: 'Sell crafts online', o: W([.3, 'My little online shop took off. $12,000 this year.', { $: 12000, st: { art: 3, happy: 5 }, tone: 'good' }], [.7, 'I sold a few things. Enough for a nice dinner.', { $: 400, st: { art: 2 } }]) },
    { label: 'Tutor students', if: S => S.st.smarts >= 60, t: 'I tutored on weekends and made $6,000.', fx: { $: 6000, st: { smarts: 1, charm: 1 } } },
    { label: 'Protect your weekends', t: 'I decided my weekends are sacred.', fx: { st: { happy: 3, stress: -4 } } }] });
  T({ id: 'oldFriend', cat: 'Social', ages: [28, 85], cool: 6, need: ['np'], when: adult, text: '{npFirst}, your best friend from childhood, finds you online after twenty years.', choices: [
    { label: 'Meet up for coffee', t: 'Coffee with {npFirst} turned into five hours. Like no time had passed.', fx: { add: 'friend', st: { happy: 6 }, tone: 'good', run: (S, c) => { c.np.rel = 70; } } },
    { label: 'Message back politely', t: 'I sent a friendly message. We like each other\'s posts now.', fx: { st: { happy: 1 } } },
    { label: 'Ignore it', t: 'I left the message unread.', fx: {} }] });
  T({ id: 'surpriseParty', cat: 'Social', ages: [25, 90], cool: 10, need: ['friend'], when: adult, text: '{friend} is acting weird and keeps asking what you are doing Saturday.', choices: [
    { label: 'Play along', t: 'It was a surprise party for me. I cried a little.', fx: { rel: ['friend', 10], st: { happy: 9 }, tone: 'good' } },
    { label: 'Snoop to find out', t: 'I figured out the surprise party. I still acted surprised.', fx: { rel: ['friend', 4], st: { happy: 5 } } }] });
  T({ id: 'adoptSenior', cat: 'Life', ages: [25, 85], cool: 10, when: S => adult(S) && !S.pet, text: 'The shelter has an old, gray-muzzled dog nobody wants to adopt.', choices: [
    { label: 'Take him home', t: 'I adopted an old dog named Captain. He snores like a chainsaw.', fx: { st: { happy: 8 }, karma: 6, tone: 'good', run: S => { S.pet = { name: 'Captain', kind: 'dog', age: 10, love: 70, hp: 60 }; S.flags.hadPet = 1; } } },
    { label: 'Donate to the shelter instead', t: 'I donated to the shelter.', fx: { $: -200, karma: 3 } },
    { label: 'Walk past', t: 'I could not do it. I still think about him.', fx: { st: { happy: -2 } } }] });
  T({ id: 'kidSports', cat: 'Family', ages: [26, 65], cool: 4, need: ['kid'], kidAge: [6, 16], text: '{kid} wants you to coach their team because nobody else signed up.', choices: [
    { label: 'Coach the team', o: W([.5, 'We won the league! {kid} still talks about it.', { rel: ['kid', 12], st: { happy: 7, charm: 2 }, tone: 'good' }], [.5, 'We lost every game, but the kids had a blast.', { rel: ['kid', 8], st: { happy: 3 } }]) },
    { label: 'Cheer from the stands', t: 'I never missed a game.', fx: { rel: ['kid', 5] } },
    { label: 'Say you are too busy', t: 'I told {kid} I was too busy. They found another coach.', fx: { rel: ['kid', -8] } }] });
  T({ id: 'kidCollege', cat: 'Family', ages: [38, 75], cool: 99, once: true, need: ['kid'], kidAge: [17, 19], text: '{kid} got into their dream college, but it is expensive.', choices: [
    { label: 'Pay for all of it', if: S => S.cash >= 60000 * L.col(S), t: 'I paid {kid}\'s tuition in full. They hugged me for a full minute.', fx: { $: -60000, rel: ['kid', 18], st: { happy: 6 }, tone: 'good' } },
    { label: 'Split it with them', if: S => S.cash >= 20000 * L.col(S), t: 'I paid part of it. {kid} took loans for the rest.', fx: { $: -20000, rel: ['kid', 8] } },
    { label: 'Tell them to get loans', t: '{kid} will pay for college themselves.', fx: { rel: ['kid', -6] } }] });
  T({ id: 'grandkid', cat: 'Family', ages: [45, 90], cool: 8, need: ['kid'], kidAge: [24, 60], text: '{kid} calls with big news: you are going to be a grandparent!', choices: [
    { label: 'Cry happy tears', t: 'I am going to be a grandparent. I am already buying tiny shoes.', fx: { rel: ['kid', 8], st: { happy: 10 }, tone: 'good', mark: 'I became a grandparent.' } },
    { label: 'Offer to babysit every weekend', t: 'I volunteered as full-time weekend babysitter.', fx: { rel: ['kid', 12], st: { happy: 8, stress: 4 }, tone: 'good', mark: 'I became a grandparent.' } }] });
  T({ id: 'retireParty', cat: 'Work', ages: [55, 80], cool: 99, once: true, when: S => S.retired, text: 'Your old coworkers throw you a retirement party. They want a speech.', choices: [
    { label: 'Give a heartfelt speech', t: 'My retirement speech got a standing ovation.', fx: { st: { happy: 7, charm: 1 }, tone: 'good' } },
    { label: 'Roast everyone', o: W([.7, 'I roasted the whole office. They loved it.', { st: { happy: 6 } }], [.3, 'The roast went a little too far. Awkward silence.', { st: { happy: -2 } }]) }] });
  T({ id: 'hobby', cat: 'Life', ages: [55, 95], cool: 5, when: free, text: 'With more free time, you want a new hobby.', choices: [
    { label: 'Gardening', t: 'My garden won a ribbon at the county fair.', fx: { st: { happy: 6, health: 2, stress: -8 } } },
    { label: 'Pickleball', o: W([.8, 'I became a pickleball legend at the community center.', { st: { fit: 4, happy: 6, charm: 2 } }], [.2, 'I pulled a muscle diving for a shot.', { cond: 'injury', st: { health: -4 } }]) },
    { label: 'Learn the piano', t: 'I learned the piano. I can play three songs beautifully.', fx: { st: { art: 5, smarts: 1, happy: 4 } } },
    { label: 'Write your memoir', t: 'I started writing my memoir. It has a lot of chapters.', fx: { st: { art: 3, smarts: 2, happy: 3 } } }] });
  T({ id: 'midnightCall', cat: 'Family', ages: [30, 70], cool: 8, need: ['sibling'], when: adult, text: '{sibling} calls at midnight. They are in trouble and need $3,000.', choices: [
    { label: 'Send it, no questions', if: S => S.cash >= 3000 * L.col(S), o: W([.6, 'I sent {sibling} the money. They paid me back a year later.', { rel: ['sibling', 12], karma: 4 }], [.4, 'I sent {sibling} the money. I never saw it again.', { $: -3000, rel: ['sibling', 8] }]) },
    { label: 'Ask what happened first', o: W([.5, 'It was a car repair. I helped. We grew closer.', { $: -1500, rel: ['sibling', 8] }], [.5, 'It was gambling debts. I said no.', { rel: ['sibling', -8] }]) },
    { label: 'Say no', t: 'I told {sibling} I could not help.', fx: { rel: ['sibling', -10] } }] });
  T({ id: 'jobOfferAbroad', cat: 'Work', ages: [24, 55], cool: 10, when: S => !!S.job && free(S), text: 'A company overseas offers you a remote job doing the same work for 30% more pay, on their time zone.', choices: [
    { label: 'Take it', o: W([.7, 'I took the overseas job. Strange hours, great pay.', { job: { pay: .3 }, st: { happy: 4, smarts: 1 }, tone: 'good' }], [.3, 'I took the overseas job. Working nights wore me down.', { job: { pay: .3 }, st: { happy: -6 } }]) },
    { label: 'Use it to get a raise here', o: W([.5, 'My boss matched part of the offer to keep me.', { job: { pay: .12 }, tone: 'good' }], [.5, 'My boss called my bluff. Awkward.', { job: { perf: -6 } }]) },
    { label: 'Stay put', t: 'I turned it down. Home is home.', fx: {} }] });
  T({ id: 'smallWin', cat: 'Life', ages: [10, 95], cool: 3, w: .8, when: free, text: 'You find a $20 bill blowing down the sidewalk.', choices: [
    { label: 'Keep it', t: 'Twenty bucks. Not bad for a Tuesday.', fx: { $: 20, st: { happy: 2 } } },
    { label: 'Buy lunch for a stranger', t: 'I bought lunch for someone who looked like they needed it.', fx: { karma: 4, st: { happy: 4 } } }] });
  T({ id: 'heatwave', cat: 'Health', ages: [60, 99], cool: 6, when: free, text: 'A brutal heat wave hits and your air conditioner dies.', choices: [
    { label: 'Buy a new one today', t: 'I bought a new air conditioner the same day.', fx: { $: -900, st: { health: 1 } } },
    { label: 'Go to a cooling center', t: 'I spent the week at the library cooling center and made new friends.', fx: { st: { charm: 1, happy: 2 } } },
    { label: 'Tough it out', o: W([.6, 'I toughed it out with ice packs and a fan.', { st: { health: -2 } }], [.4, 'I ended up in the hospital with heat stroke.', { st: { health: -12 }, $: -1500, tone: 'bad' }]) }] });
  T({ id: 'timeCapsule', cat: 'Life', ages: [35, 60], once: true, text: 'Cleaning out a closet, you find a letter you wrote to yourself at 12.', choices: [
    { label: 'Read it', t: 'Twelve-year-old me wanted to be an astronaut and have a pet dinosaur. I am doing my best.', fx: { st: { happy: 4 } } },
    { label: 'Write a new one for your 80-year-old self', t: 'I wrote a letter to read at 80. I hope I like what I find.', fx: { st: { happy: 3, art: 1 } } }] });
  T({ id: 'stockBoom', cat: 'Money', ages: [25, 80], cool: 7, when: S => adult(S) && L.fin.invVal(S) > 1000, text: 'The market is roaring. Everyone at work is bragging about their gains.', choices: [
    { label: 'Buy more now', o: W([.5, 'I bought at the top. The market dipped the next month.', { $: -2000, st: { happy: -3 } }], [.5, 'I rode the wave and made a nice profit.', { $: 5000, st: { happy: 4 }, tone: 'good' }]) },
    { label: 'Take some profit', t: 'I sold a little and took a vacation.', fx: { $: 1500, st: { happy: 3 } } },
    { label: 'Ignore the hype', t: 'I stuck to my plan. Boring is good.', fx: { st: { grit: 2 } } }] });

  /* ---------- prison ---------- */
  T({ id: 'prisonClass', cat: 'Prison', ages: [16, 90], cool: 4, jail: true, when: S => !!S.prison, text: 'The prison is offering a class through a local college.', choices: [
    { label: 'Sign up and study hard', t: 'I studied hard in the prison college program.', fx: { st: { smarts: 4, grit: 2 }, karma: 2 } },
    { label: 'Join the cooking program', t: 'I learned to cook for three hundred people.', fx: { st: { grit: 2, art: 1 } } },
    { label: 'Skip it', t: 'I skipped the class.', fx: {} }] });
  T({ id: 'prisonTalent', cat: 'Prison', ages: [16, 90], cool: 5, jail: true, when: S => !!S.prison, text: 'The prison is holding a talent show.', choices: [
    { label: 'Perform a song', o: W([.6, 'I sang in the prison talent show and won. The guards clapped too.', { st: { happy: 6, art: 2, charm: 2 } }], [.4, 'The crowd booed me off the stage.', { st: { happy: -4 } }]) },
    { label: 'Watch from the back', t: 'I watched the talent show. Surprisingly good.', fx: { st: { happy: 2 } } }] });
})();
