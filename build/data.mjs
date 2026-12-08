// B&T OPS: single source of truth for every fact, price and page.
// Only facts from the client's current site and Instagram (brief section 2).
// Anything marked confirm:true is unconfirmed and must be signed off by the client before go-live.
// No price may be hard-coded in a template: read it from here.

export const site = {
  name: 'B&T OPS',
  parent: 'Blades & Triggers',
  url: 'https://demo.pixelcode.co.za/bntops/',
  base: '/bntops/',
  email: 'admin@bntops.co.za',
  instagram: 'https://www.instagram.com/bntops.official/',
  instagramHandle: '@bntops.official',
  taglines: ['CHOOSE YOUR OPS', 'MAKE IT YOUR GAME!', 'MAKE IT YOUR BATTLEFIELD'],
  about: 'Pulse-racing action. Compete in the Airsoft Close Quarters Battle Zone, try gel blaster games, or test your reflexes in Trigger Happy. Ideal for families, bachelors, birthdays, celebrations, team building or just for fun.',
  aboutSafety: 'State-of-the-art facilities and friendly staff make it a safe, thrilling experience.',
  newsletterLine: 'Subscribe to stay updated on our latest events and offers',
  gridRef: '26.2°S 28.2°E',
  pixelcode: 'https://pixelcode.co.za',
};

// Bases. Hours are not published on the current site, so status shows "Call ahead" until the client supplies them.
// hours: null | { mon:[open,close], ... } in 24h "HH:MM" SAST.
export const bases = [
  {
    id: 'boksburg',
    code: 'BASE-B',
    name: 'Boksburg',
    full: 'B&T OPS Boksburg: Paintball & Tactical Field',
    kind: 'Outdoor',
    accent: 'blue',
    theme: 'day',
    address: '157 Driefontein 85-Ir, Cnr North Rand Road & Rietfontein Rd, Boksburg, 1459',
    landmark: 'Opposite East Rand Mall',
    phone: '077 453 8435',
    tel: '+27774538435',
    whatsapp: '27774538435',
    lat: -26.1797, lng: 28.2449,
    mapQuery: 'B&T OPS Boksburg Paintball & Tactical Field, North Rand Road, Boksburg',
    hours: null,
    blurb: 'An outdoor action and shooting-sports venue for individuals, families, friends, birthday groups, schools and corporate teams. No previous experience is needed: the team helps every player with equipment, rules and safety before each activity.',
    tagline: 'MAKE IT YOUR BATTLEFIELD',
    comingSoon: ['Pistol shooting course'],
  },
  {
    id: 'clearwater',
    code: 'BASE-C',
    name: 'Clearwater',
    full: 'B&T OPS Clearwater Mall',
    kind: 'Indoor',
    accent: 'orange',
    theme: 'night',
    address: 'Clearwater Mall, Christiaan de Wet Rd, Roodepoort',
    landmark: 'Clearwater Mall (entrance and parking to confirm)',
    phone: '072 686 7722',
    tel: '+27726867722',
    whatsapp: '27726867722',
    lat: -26.1263, lng: 27.9027,
    mapQuery: 'B&T OPS Clearwater Mall, Roodepoort',
    hours: null,
    blurb: 'The indoor arena: neon-lit CQB, gel blasters, Trigger Happy, laser tag, the Ninja Room, the glow-in-the-dark Haunted House and party rooms.',
    tagline: 'MAKE IT YOUR GAME!',
    comingSoon: [],
  },
];

// Activities. price lines are display rows; unit prices for calculators live in `calc`.
// bases: best reading of the current site, confirm:true until the client signs off.
export const games = [
  {
    id: 'cqb', op: 'OP-01', name: 'CQB', long: 'Close Quarters Battle', slug: 'games/cqb',
    kind: 'Airsoft', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Squad',
    item: 'mag',
    pitch: 'Intense short-range airsoft scenarios in tight quarters. Speed, surprise and teamwork, with over 40 games and experiences.',
    stats: { time: '10 MIN', shots: '80 / MAG', age: 'CONFIRM' },
    from: 50,
    price: [
      ['10 min incl. rental + 1 mag (80 shots)', 'R50'],
      ['Buy 5 games', '1 free'],
      ['Own equipment, 2 hrs (±6 games)', 'R99'],
      ['1-hour rental', 'R175'],
      ['Rental package', 'R250'],
      ['2 tickets special', 'R400'],
    ],
    calc: { unit: 50, per: 'game', buyXgetOne: 5 },
  },
  {
    id: 'young-guns', op: 'OP-02', name: 'Young Guns', long: 'Gel Blasters', slug: 'games/young-guns',
    kind: 'Gel blaster', setting: 'Indoor', bases: ['clearwater', 'boksburg'], ages: 'Ages 4+', minAge: 4, squad: 'Solo or squad',
    item: 'blaster',
    pitch: 'Water-based gel pellets, bright blasters and big smiles. Made for kids from four years old, and fun for the grown-ups too.',
    stats: { time: '5–10 MIN', shots: '250–500', age: '4+' },
    from: 50,
    price: [
      ['Half hopper (±250 shots, 5–7 min)', 'R50'],
      ['Full hopper (±500 shots, 7–10 min)', 'R90'],
      ['Book 5 games', '1 free'],
    ],
    calc: { unit: 50, per: 'half hopper', buyXgetOne: 5 },
  },
  {
    id: 'pew-pew', op: 'OP-03', name: 'PEW PEW', long: 'Shooting Range', slug: 'games/pew-pew',
    kind: 'Range', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Solo',
    item: 'target',
    pitch: 'The long-distance range. Pick your gun, find your stance and put rounds on paper.',
    stats: { time: '1 HR', shots: 'UNLIMITED', age: 'CONFIRM' },
    from: 65,
    price: [
      ['2-gun rental, 1 hr, unlimited ammo', 'R150'],
      ['Own equipment, 1 hr', 'R65'],
      ['Targets', 'R20 each'],
    ],
    conflict: 'Price list also shows "R50 for R30 Min" (own equipment). The games page shows R150 / R65. Client to confirm.',
    calc: { unit: 150, per: 'hour (rental)' },
  },
  {
    id: 'trigger-happy', op: 'OP-04', name: 'Trigger Happy', long: 'Reflex Time Trial', slug: 'games/trigger-happy',
    kind: 'Range', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Solo',
    item: 'target',
    pitch: 'A time-trial range that tests your reflexes. Targets drop, the clock runs, and your squad watches the scoreboard.',
    stats: { time: 'TIMED', shots: '3 GAMES', age: 'CONFIRM' },
    from: 50,
    price: [['3 games', 'R50']],
    calc: { unit: 50, per: '3 games' },
  },
  {
    id: 'green-light-red-light', op: 'OP-05', name: 'Green Light Red Light', long: 'Airsoft freeze game', slug: 'games/green-light-red-light',
    kind: 'Airsoft', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Squad',
    item: 'light',
    pitch: 'Move on green. Freeze on red. Reach the safe zone. Move on red and you are out.',
    stats: { time: '2 GAMES', shots: '10 / GAME', age: 'CONFIRM' },
    from: 20,
    price: [['Per person (10 players per game, 2 games per slot)', 'R20']],
    calc: { unit: 20, per: 'person' },
  },
  {
    id: 'paintball', op: 'OP-06', name: 'Paintball', long: 'Outdoor team paintball', slug: 'games/paintball',
    kind: 'Paintball', setting: 'Outdoor', bases: ['boksburg'], ages: null, minAge: null, squad: 'Squad',
    item: 'marker',
    pitch: 'The Boksburg main event. Eight game modes on an outdoor tactical field, with rental gear and a safety briefing before every game.',
    stats: { time: 'FIELD', shots: 'PAINT', age: 'CONFIRM' },
    from: null,
    price: [['Price via booking or WhatsApp', 'On request']],
    modes: ['Team Deathmatch', 'Capture the Flag', 'King of the Hill', 'Search & Secure', 'VIP Escort', 'Free for All', 'Ambush', 'Bounty Hunter'],
    confirm: true,
  },
  {
    id: 'laser-tag', op: 'OP-07', name: 'Laser & Shock Tag', long: 'Infrared tag', slug: 'games/laser-tag',
    kind: 'Tag', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Squad',
    item: 'laser',
    pitch: 'Score points, dodge tags, guard your three lives. Shock Tag adds a mild buzz when you are hit.',
    stats: { time: '10 MIN', shots: '100', age: 'CONFIRM' },
    from: 50,
    price: [['Laser Tag: 100 shots, 3 lives, 10 min', 'R50'], ['Shock Tag: 100 shots, 3 lives, 10 min', 'R75']],
    calc: { unit: 50, per: 'game' },
  },
  {
    id: 'ninja-room', op: 'OP-08', name: 'Ninja Room', long: 'Stars & throwing knives', slug: 'games/ninja-room',
    kind: 'Throwing', setting: 'Indoor', bases: ['clearwater', 'boksburg'], ages: null, minAge: null, squad: 'Solo',
    item: 'star',
    pitch: 'Ninja stars and throwing knives at a wooden board, under expert supervision.',
    stats: { time: '6 THROWS', shots: '3 + 3', age: 'CONFIRM' },
    from: 50,
    price: [['6 throws (3 stars + 3 knives)', 'R50']],
    calc: { unit: 50, per: 'round' },
  },
  {
    id: 'archery', op: 'OP-09', name: 'Archery', long: 'Bow & arrow', slug: 'games/archery',
    kind: 'Range', setting: 'Indoor & outdoor', bases: ['clearwater', 'boksburg'], ages: null, minAge: null, squad: 'Solo',
    item: 'arrow',
    pitch: 'Draw, breathe, release. Five arrows to find the middle of the target.',
    stats: { time: '5 ARROWS', shots: '5', age: 'CONFIRM' },
    from: 50,
    price: [['5 arrows', 'R50']],
    calc: { unit: 50, per: 'round' },
  },
  {
    id: 'axe-throwing', op: 'OP-10', name: 'Axe Throwing', long: 'Outdoor throwing lane', slug: 'games/axe-throwing',
    kind: 'Throwing', setting: 'Outdoor', bases: ['boksburg'], ages: null, minAge: null, squad: 'Solo',
    item: 'axe',
    pitch: 'One axe, one target, one satisfying thunk. Coached at the Boksburg field.',
    stats: { time: 'COACHED', shots: 'AXE', age: 'CONFIRM' },
    from: null,
    price: [['Included in Adrenaline Rush; single price on request', 'On request']],
    confirm: true,
  },
  {
    id: 'haunted-house', op: 'OP-11', name: 'Haunted House', long: 'Glow-in-the-dark gel blasting', slug: 'games/haunted-house',
    kind: 'Gel blaster', setting: 'Indoor', bases: ['clearwater'], ages: null, minAge: null, squad: 'Squad',
    item: 'hopper',
    pitch: 'Spooky corridors, ghostly foes and glowing gel. Bring a torch and a brave friend.',
    stats: { time: 'FULL HOPPER', shots: '±500', age: 'CONFIRM' },
    from: 99,
    price: [['Full hopper', 'R100'], ['Own equipment (T&Cs apply)', 'R99']],
    calc: { unit: 100, per: 'full hopper' },
  },
];

export const extras = [
  { id: 'party-room', name: 'Party room', detail: '2 tables, seats 12. Bring your own decor; no damage to the venue.', price: 'R495', unit: 495, per: '2 hrs' },
  { id: 'locker', name: 'Locker', detail: 'Refundable deposit', price: 'R50', unit: 50, per: 'deposit' },
];

// Packages and specials. days: 0=Sun … 6=Sat (SAST). from: "HH:MM" start time for the day.
export const packages = [
  {
    id: 'package-1', name: 'Package 1', price: 'R250', unit: 250, per: 'person', time: '±2 hrs', base: 'clearwater',
    items: ['5 CQB games', '2 Trigger Happy games', '10 shots in PEW PEW with any one gun (man target included)'],
    perk: 'Book 10+ and get a free printed group picture',
  },
  {
    id: 'package-2', name: 'Package 2', price: 'R375', unit: 375, per: 'person', time: '±3.5 hrs', base: 'clearwater',
    items: ['8 CQB games', '3 Trigger Happy games', '20 shots in PEW PEW with any two guns (man target included)'],
    perk: 'Book 10+ and get a free printed group picture',
  },
  {
    id: 'young-gun', name: 'Young Gun Package', price: 'R495', unit: 495, per: 'group (confirm)', time: 'Kids', base: 'clearwater', kids: true,
    items: ['2× gel blasting half hopper', '2× laser tag', '2× Trigger Happy'],
    perk: 'Book for 10 kids, pay for 9',
    conflict: 'The site says "R495 per person"; this probably means per group. Client to confirm.',
  },
  {
    id: 'gel-package', name: 'Gel Blasting Package', price: 'R200', unit: 200, per: 'person', time: 'Kids', base: 'clearwater', kids: true,
    items: ['2× gel blasting', '2× Trigger Happy'],
  },
  {
    id: 'adrenaline-rush', name: 'Adrenaline Rush', price: 'R500', was: 'R800', unit: 500, per: 'person', time: '±4 hrs', base: 'boksburg',
    items: ['2× airsoft', '2× archery', '2× gel blasters', '2× ninja stars', '2× axe throwing', '2× throwing knives', '2× paintball', 'Rental gear included'],
    perk: 'Boksburg launch special. T&Cs apply. Book via WhatsApp.',
  },
];

export const specials = [
  { id: 'tue-thu-cqb', title: 'CQB Midweek', base: 'clearwater', days: [2, 3, 4], when: 'Tue–Thu, all day', price: 'R100', per: 'pp', detail: '2 CQB games per person' },
  { id: 'friday', title: 'Friday Fire', base: 'clearwater', days: [5], from: '13:30', when: 'Friday, 1:30 to closing', price: 'R400', per: '2 tickets', detail: '1 gun, 1 mag, 1 mask, 6 CQB games for two. Own equipment R99.' },
  { id: 'adrenaline-rush', title: 'Adrenaline Rush', base: 'boksburg', days: [0, 1, 2, 3, 4, 5, 6], when: 'Launch special', price: 'R500', was: 'R800', per: 'pp', detail: '2× each of airsoft, archery, gel blasters, ninja stars, axe throwing, throwing knives and paintball. Gear included, ±4 hours.', tape: 'LAUNCH SPECIAL' },
  { id: 'demo-squad', demo: true, title: 'Squad Sunday', base: 'boksburg', days: [0], when: 'Sunday mornings', price: 'TBC', per: 'squad of 6', detail: 'Demo deal: a group rate for six players on the outdoor field.' },
  { id: 'demo-student', demo: true, title: 'Student Shootout', base: 'clearwater', days: [1], when: 'Monday, with a student card', price: 'TBC', per: 'pp', detail: 'Demo deal: CQB and Trigger Happy at a student rate.' },
  { id: 'demo-night', demo: true, title: 'Glow Night', base: 'clearwater', days: [3], from: '17:00', when: 'Wednesday from 5pm', price: 'TBC', per: 'pp', detail: 'Demo deal: Haunted House glow gel blasting after dark.' },
  { id: 'junior', title: 'Junior Events', base: 'clearwater', days: [0, 1, 2, 3, 4, 5, 6], when: 'Any day', price: 'R495', per: 'party room', detail: 'Party room plus the Young Gun or Gel Blasting package for the squad.' },
];

export const nav = [
  ['GAMES', 'games/'],
  ['BASES', 'bases/boksburg/'],
  ['PACKAGES', 'specials/'],
  ['PARTIES & EVENTS', 'birthdays/'],
  ['LOADOUTS', 'loadouts/'],
  ['ABOUT', 'about/'],
];

export const faqs = [
  ['Do I need experience?', 'No. The team helps every player with equipment, rules and safety before each activity.'],
  ['Is it safe for kids?', 'Young Guns gel blasting is made for ages 4+. Every activity runs under staff supervision with safety equipment. Age rules per activity are being confirmed with the venue; WhatsApp the team for your group.'],
  ['Where are you?', 'Boksburg: 157 Driefontein 85-Ir, Cnr North Rand Road & Rietfontein Rd, opposite East Rand Mall. Clearwater: Clearwater Mall, Christiaan de Wet Rd, Roodepoort.'],
  ['Can we have a party?', 'Yes. Party rooms have 2 tables and seat 12, R495 for 2 hours. Bring your own decor.'],
  ['What are the opening hours?', 'Hours are not published yet. Call or WhatsApp the base before you come.'],
];

// Items that must be confirmed by the client (rendered into the handover file, hidden on the public pages).
export const toConfirm = [
  'What to wear tips on the Book page: confirm or add venue rules (shoes, clothing, age limits)',
  'Google lists Clearwater Mall as "Temporarily closed" with no hours: confirm status and opening hours',
  'Calculator: does "Buy 5 games, 1 free" apply per player or per group booking?',
  'Opening hours for each base (the current site only shows an always-on "OPEN NOW")',
  'Which activities run at which base',
  'Age limits per activity (only Young Guns 4+ is published)',
  'PEW PEW price conflict: R150 / R65 vs "R50 for R30 Min"',
  'Young Gun Package: R495 per person or per group',
  'Paintball, axe throwing and 100 m range pricing',
  'Clearwater entrance and parking (Instagram mentions Entrance 3)',
  'Whether Eastgate and Vaal Mall are active bases',
  'Gear issued per game, cancellation policy, waiver text, vouchers, payment gateway',
  'Vector (SVG) logo and drone footage of the Boksburg field',
  'Face-blurred photos and reels for the gallery and Ops Feed',
];

// What to wear: general tips. The client to confirm any venue-specific rules.
export const wear = [
  ['Closed shoes with grip', 'Trainers are perfect. No sandals or slip-ons.'],
  ['Long sleeves and long pants', 'Clothes you don’t mind getting a little paint or gel on.'],
  ['Hair tied back', 'Long hair stays clear of the mask.'],
  ['Valuables in a locker', 'Lockers cost a R50 refundable deposit.'],
  ['Water bottle', 'You will work up a sweat.'],
  ['Gear is on us', 'Masks, markers and blasters come with your booking.'],
];

// Google reviews (Clearwater Mall listing). Only 4 and 5 star reviews, copied as written, names shortened.
export const reviews = {
  rating: 4.6, count: 192, source: 'Google', url: 'https://share.google/32PLSGlSOJMxESCg3',
  list: [
    { name: 'Mzomhle N.', stars: 5, when: '2 months ago', text: 'Such a beautiful experience! It was my first time playing a shooting game and I went with my friend. The staff were super friendly and made us feel so comfortable and safe, they explain everything so well for beginners.' },
    { name: 'Aneurin G.', stars: 5, when: '2 months ago', text: 'Fantastic set up, staff are wonderful and very helpful, alot of fun and great prices. Found a new weekend hangout for sure' },
    { name: 'Almari N.', stars: 5, when: '4 months ago', text: 'The kids absolutely loved the airsoft and gel blaster activities, it kept them entertained from start to finish. We highly recommend B&T Ops for a fun family outing or group event.' },
    { name: 'Jayden', stars: 5, when: '2 months ago', text: 'The whole team was super friendly, patient and helpful, and they made sure we were comfortable and understood everything.' },
    { name: 'Raeesa S.', stars: 5, when: '2 weeks ago', text: 'A great place for anyone who enjoys adventure, excitement and a bit of friendly competition. The airsoft setup makes it a fun and unique experience.' },
    { name: 'AM', stars: 5, when: '2 months ago', text: 'Always so much fun for both kids and adults, surprisingly. The staff have such great energy and are extremely helpful.' },
    { name: 'Phumelele Z.', stars: 5, when: '2 months ago', text: 'The atmosphere was great, the activities were enjoyable, and the staff were friendly, professional, and welcoming. 10/10!' },
    { name: 'McSpav', stars: 5, when: 'a month ago', text: 'Everything was well organised, making the experience enjoyable from start to finish. Definitely worth visiting.' },
  ],
};
