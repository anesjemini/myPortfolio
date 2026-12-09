// Real projects only. `url: null` = private client tool (no public link).
// `accent` tints the sky, the ring card and the laptop glow while the project is selected.
export const projects = [
  {
    name: 'Morganite',
    accent: '#f2a27a',
    year: '2026',
    img: 'assets/work/morganite.jpg',
    kind: { en: 'Jewelry brand website', sq: 'Uebfaqe për bizhuteri' },
    desc: {
      en: 'Landing page for a gold jewelry store in Ferizaj: full-screen scenes, the collection, a showroom map and an Albanian/English switch.',
      sq: 'Faqe prezantuese për një dyqan bizhuterish ari në Ferizaj: skena në ekran të plotë, koleksioni, harta e dyqanit dhe kalimi shqip/anglisht.',
    },
    stack: ['GSAP', 'MapLibre', 'HTML/CSS/JS', 'Vercel'],
    url: 'https://morganite-landing.vercel.app',
  },
  {
    name: 'Morganite Admin',
    accent: '#ecc9a0',
    year: '2026',
    img: 'assets/work/morganite-admin.jpg',
    kind: { en: 'Sales dashboard', sq: 'Panel i shitjeve' },
    desc: {
      en: "Replaces the store's sales spreadsheet: a daily ledger with gold-loss math, clients, products, offers for the website and monthly reports.",
      sq: 'Zëvendëson tabelën e shitjeve të dyqanit: libri ditor me llogaritjen e firës, klientët, produktet, ofertat për uebfaqen dhe raportet mujore.',
    },
    stack: ['Angular', 'FastAPI', 'PostgreSQL', 'Cloudflare'],
    url: null,
  },
  {
    name: 'Mon Ami',
    accent: '#e3b56c',
    year: '2026',
    img: 'assets/work/monami.jpg',
    kind: { en: 'Lounge bar website', sq: 'Uebfaqe për lounge bar' },
    desc: {
      en: 'One-page site for a lounge bar with the full food and drinks menu, smooth scroll animation and Albanian/English.',
      sq: 'Faqe njëfaqëshe për një lounge bar me menunë e plotë të ushqimit dhe pijeve, animacion të butë dhe shqip/anglisht.',
    },
    stack: ['Angular', 'GSAP', 'Vercel'],
    url: 'https://www.monami-ks.com',
  },
  {
    name: 'Mon Ami Admin',
    accent: '#d9b27a',
    year: '2026',
    img: 'assets/work/monami-admin.jpg',
    kind: { en: 'Back-office app', sq: 'Aplikacion administrimi' },
    desc: {
      en: 'Runs the bar day to day: staff and pay, the daily cash sheet by shift, stock, roles and WhatsApp approvals for the owner.',
      sq: 'E menaxhon lokalin çdo ditë: stafin dhe pagat, arkën ditore sipas ndërrimeve, stokun, rolet dhe aprovimet në WhatsApp për pronarin.',
    },
    stack: ['Angular', 'FastAPI', 'PostgreSQL', 'Hetzner'],
    url: null,
  },
  {
    name: 'Magic The Club',
    accent: '#a95cff',
    year: '2026',
    img: 'assets/work/magic.jpg',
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
    accent: '#e8708a',
    year: '2026',
    img: 'assets/work/matisse.jpg',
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
    accent: '#ff4b3e',
    year: '2026',
    img: 'assets/work/prism.jpg',
    kind: { en: 'Agency website', sq: 'Uebfaqe për agjenci' },
    desc: {
      en: 'One-page site for a creative agency with a 3D hero and orbit, tuned to stay at 60 fps even on office laptops.',
      sq: 'Faqe njëfaqëshe për një agjenci kreative me skenë 3D dhe orbitë, e optimizuar për 60 fps edhe në laptopë zyre.',
    },
    stack: ['Next.js', 'React Three Fiber', 'Three.js'],
    url: null,
    soon: true,
  },
  {
    name: 'Dini Company',
    accent: '#dd9a55',
    year: '2026',
    img: 'assets/work/dini.jpg',
    kind: { en: 'Doors & flooring showroom', sq: 'Sallon dyersh & dyshemesh' },
    desc: {
      en: 'Doors and laminate online: a 3D viewer with 46 door models, a floor scene you scroll through and the showroom on a map.',
      sq: 'Dyer dhe laminat online: shikues 3D me 46 modele dyersh, skenë dyshemeje që e lëviz me scroll dhe salloni në hartë.',
    },
    stack: ['Three.js', 'GSAP', 'HTML/CSS/JS', 'Vercel'],
    url: 'https://dini-company.vercel.app',
  },
];

// The knowledge orbit, in this order. `icon` = file in assets/icons (Simple Icons, CC0).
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

// Which knowledge lights up for each service (index into the services list).
export const serviceTools = [
  ['JavaScript', 'TypeScript', 'Next.js', 'Angular'],
  ['Three.js', 'JavaScript', 'Next.js', 'TypeScript'],
  ['Angular', 'TypeScript', 'Python', 'FastAPI', 'PostgreSQL', 'Docker'],
  ['Node.js', 'Python', 'FastAPI', 'PostgreSQL', 'Docker'],
];
