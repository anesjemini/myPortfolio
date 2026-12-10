// Real projects only. `url: null` = private client tool (no public link).
// `video` = a short screen recording of the real thing (plays on the laptop and in the player);
// `posterAt` = the second of the video the still image was taken from (the screen video starts there).
export const projects = [
  {
    name: 'Mon Ami',
    brand: 'monami',
    year: '2026',
    img: 'assets/work/monami.jpg',
    video: 'assets/work/monami.mp4', posterAt: 0,
    kind: { en: 'Lounge bar website', sq: 'Uebfaqe për lounge bar' },
    desc: {
      en: 'One-page site for a lounge bar with the full food and drinks menu, smooth scroll animation and Albanian/English.',
      sq: 'Faqe njëfaqëshe për një lounge bar me menunë e plotë të ushqimit dhe pijeve, animacion të butë dhe shqip/anglisht.',
    },
    stack: ['Angular', 'GSAP', 'Vercel'],
    url: 'https://www.monami-ks.com',
  },
  {
    name: 'Morganite',
    brand: 'morganite',
    year: '2026',
    img: 'assets/work/morganite.jpg',
    video: 'assets/work/morganite.mp4', posterAt: 4.2,
    kind: { en: 'Jewelry brand website', sq: 'Uebfaqe për bizhuteri' },
    desc: {
      en: 'Landing page for a gold jewelry store in Ferizaj: an opening that builds the logo, full-screen scene transitions, the collection and a 3D map flight to the showroom.',
      sq: 'Faqe prezantuese për një dyqan bizhuterish ari në Ferizaj: hyrje që e ndërton logon, kalime skenash në ekran të plotë, koleksioni dhe fluturim 3D në hartë deri te dyqani.',
    },
    stack: ['GSAP', 'MapLibre', 'HTML/CSS/JS', 'Vercel'],
    url: 'https://morganite-landing.vercel.app',
  },
  {
    name: 'Morganite Admin',
    brand: 'morganite',
    year: '2026',
    img: 'assets/work/morganite-admin.jpg',
    video: 'assets/work/morganite-admin.mp4', posterAt: 2.2,
    kind: { en: 'Sales dashboard', sq: 'Panel i shitjeve' },
    desc: {
      en: "Replaces the store's sales spreadsheet: clients, products with gold and diamonds, purchases, gifts and offers that also show up on the website.",
      sq: 'Zëvendëson tabelën e shitjeve të dyqanit: klientët, produktet me ar dhe diamante, blerjet, dhuratat dhe ofertat që shfaqen edhe në uebfaqe.',
    },
    stack: ['Angular', 'FastAPI', 'PostgreSQL', 'Cloudflare'],
    url: null,
  },
  {
    name: 'Mon Ami Admin',
    brand: 'monami',
    year: '2026',
    img: 'assets/work/monami-admin.jpg',
    video: 'assets/work/monami-admin.mp4', posterAt: 3,
    live: true,
    kind: { en: 'Real-time back office', sq: 'Panel administrimi në kohë reale' },
    desc: {
      en: 'Live and used every day by the bar: staff and pay, the cash sheet by shift, stock and WhatsApp approvals, updating in real time on every phone.',
      sq: 'Live dhe në përdorim çdo ditë nga lokali: stafi dhe pagat, arka sipas ndërrimeve, stoku dhe aprovimet në WhatsApp, të përditësuara në kohë reale në çdo telefon.',
    },
    stack: ['Angular', 'FastAPI', 'PostgreSQL', 'Hetzner'],
    url: null,
  },
  {
    name: 'Dini Company',
    brand: 'dini',
    year: '2026',
    img: 'assets/work/dini.jpg',
    video: 'assets/work/dini.mp4', posterAt: 2.6,
    kind: { en: 'Doors & flooring showroom', sq: 'Sallon dyersh & dyshemesh' },
    desc: {
      en: 'Doors and laminate online: a hero that folds into a door, real floors laid plank by plank, a 3D viewer with 46 door models and the showroom on a map.',
      sq: 'Dyer dhe laminat online: hyrje që paloset në një derë, dysheme reale të shtruara dërrasë pas dërrase, shikues 3D me 46 modele dyersh dhe salloni në hartë.',
    },
    stack: ['Three.js', 'GSAP', 'HTML/CSS/JS', 'Vercel'],
    url: 'https://dini-company.vercel.app',
  },
  {
    name: 'Magic The Club',
    brand: 'magic',
    year: '2026',
    img: 'assets/work/magic.jpg',
    video: 'assets/work/magic.mp4', posterAt: 0,
    kind: { en: 'Nightclub booking app', sq: 'Aplikacion rezervimesh për klub nate' },
    desc: {
      en: 'Events and table reservations by zone for a nightclub, installable on the phone, with an admin inbox that approves bookings.',
      sq: 'Evente dhe rezervime tavolinash sipas zonave për një klub nate, që instalohet në telefon, me panel ku aprovohen rezervimet.',
    },
    stack: ['Angular PWA', 'FastAPI', 'Neon Postgres', 'Vercel'],
    url: 'https://magiconly.vercel.app',
  },
  {
    name: 'Matisse',
    brand: 'matisse',
    year: '2026',
    img: 'assets/work/matisse.jpg',
    video: 'assets/work/matisse.mp4', posterAt: 2.5,
    kind: { en: 'Café website', sq: 'Uebfaqe për kafene' },
    desc: {
      en: 'Café site with offer pop-ups and a loyalty club, fed live from the owner\'s panel with one "put it on the website" button.',
      sq: 'Faqe për kafene me oferta që shfaqen dhe klub besnikërie, të lidhura drejtpërdrejt me panelin e pronarit me një buton të vetëm.',
    },
    stack: ['Angular', 'FastAPI', 'Vercel'],
    url: 'https://matisse-zeta.vercel.app',
  },
  {
    name: 'PRISM',
    brand: 'prism',
    year: '2026',
    img: 'assets/work/prism.jpg',
    video: null, posterAt: 0,
    kind: { en: 'Agency website', sq: 'Uebfaqe për agjenci' },
    desc: {
      en: 'One-page site for a creative agency with a 3D hero and orbit, tuned to stay at 60 fps even on office laptops.',
      sq: 'Faqe njëfaqëshe për një agjenci kreative me skenë 3D dhe orbitë, e optimizuar për 60 fps edhe në laptopë zyre.',
    },
    stack: ['Next.js', 'React Three Fiber', 'Three.js'],
    url: null,
    soon: true,
  },
];

// The brands I've built for, with their own logos (assets/logos). `ratio` = width / height.
export const clients = [
  { id: 'monami', name: 'Mon Ami', logo: 'assets/logos/monami.svg', ratio: 795 / 189 },
  { id: 'morganite', name: 'Morganite', logo: 'assets/logos/morganite.svg', ratio: 2697 / 383 },
  { id: 'dini', name: 'Dini Company', logo: 'assets/logos/dini.svg', ratio: 550 / 145 },
  { id: 'magic', name: 'Magic The Club', logo: 'assets/logos/magic.png', ratio: 246 / 360 },
  { id: 'matisse', name: 'Matisse', logo: 'assets/logos/matisse.png', ratio: 1 },
  { id: 'prism', name: 'PRISM', logo: 'assets/logos/prism.svg', ratio: 716 / 437 },
];

// Knowledge, in this order. `icon` = file in assets/icons (Simple Icons, CC0).
export const knowledge = [
  { name: 'JavaScript', icon: 'javascript' },
  { name: 'Node.js', icon: 'nodedotjs' },
  { name: 'TypeScript', icon: 'typescript' },
  { name: 'Three.js', icon: 'threedotjs' },
  { name: 'Next.js', icon: 'nextdotjs' },
  { name: 'Angular', icon: 'angular' },
  { name: 'Python', icon: 'python' },
  { name: 'FastAPI', icon: 'fastapi' },
  { name: 'PostgreSQL', icon: 'postgresql' },
  { name: 'Docker', icon: 'docker' },
];

// Which knowledge lights up for each service (index into the services list:
// CRM, dashboards, custom software, high-end websites, AI agents & automations).
export const serviceTools = [
  ['Angular', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Docker'],
  ['Angular', 'TypeScript', 'FastAPI', 'PostgreSQL'],
  ['Node.js', 'TypeScript', 'Angular', 'Python', 'FastAPI', 'PostgreSQL', 'Docker'],
  ['JavaScript', 'TypeScript', 'Three.js', 'Next.js', 'Angular'],
  ['Python', 'Node.js', 'FastAPI', 'PostgreSQL', 'Docker'],
];
