// Albanian / English. Every visible string on the page lives here.
// Markup uses data-i18n (text), data-i18n-html (text with <br>), data-i18n-aria (aria-label)
// and data-i18n-title (title). Kinetic headlines are rebuilt by main.js on change.

const en = {
  'meta.title': 'Anes Jemini, web & software developer in Kosovo',
  'meta.desc': 'Anes Jemini designs and builds high-end websites, CRMs, dashboards, custom software and AI automations. Web and software developer based in Kosovo.',

  'nav.home': 'Home', 'nav.work': 'Work', 'nav.clients': 'Clients', 'nav.services': 'Services', 'nav.process': 'Process', 'nav.contact': 'Contact',
  'nav.menu': 'Menu', 'nav.close': 'Close', 'nav.sections': 'Sections', 'nav.homeAria': 'Anes Jemini, back to the top',
  'menu.write': 'Write to me', 'menu.social': 'Social',
  'lang.group': 'Language', 'lang.word': 'English',

  'hero.kicker': 'Web & software developer in Kosovo',
  'hero.title': ['I create solutions,', 'not just software.'],
  'hero.lead': "I'm Anes. I design what you never thought of, then build it end to end: high-end websites, CRMs, dashboards and AI agents that take the busywork off your team.",
  'hero.cta1': 'See my work', 'hero.cta2': 'Email me',
  'stage.me': 'Right now:',
  'status.type': 'shipping one more fix.', 'status.sip': 'refuelling. Coffee helps.', 'status.stretch': 'taking a quick stretch.',
  'status.think': 'thinking it through.', 'status.wave': 'saying hi to you!',
  'status.open': 'Open for new projects', 'time.kosovo': 'Kosovo', 'hero.scroll': 'Scroll to my work',

  'marquee': ['High-end websites', 'CRM', 'Dashboards', 'Custom software', 'AI agents', 'Automations'],

  'work.title': 'Real projects,<br>live for real businesses.',
  'work.sub': 'They drift past on their own. Drag the strip or pick one and it loads on the laptop.',
  'work.canvas': 'A laptop above a strip of projects that drifts to the right. Drag the strip, click a project to load it, click the screen to watch its video.',
  'work.visit': 'Visit site', 'work.watch': 'Watch the video', 'work.private': 'Private client tool', 'work.soon': 'Launching soon',
  'work.live': 'Live, in daily use', 'work.pause': 'Pause', 'work.play': 'Play',
  'work.prev': 'Previous project', 'work.next': 'Next project', 'work.dots': 'Projects', 'work.of': 'of',
  'player.close': 'Close the video',

  'clients.title': "Brands I've<br>built for.",
  'clients.sub': 'Every logo here runs on something I made. Click one to see the work.',
  'clients.aria': 'Client logos', 'clients.soon': 'launching soon',

  'services.title': 'One developer,<br>start to finish.',
  'services.sub': 'You talk to me directly. I plan it with you, build every part myself and test it on real phones before it goes live.',
  'services.pick': 'Pick a service to see what I build it with.',
  'services.what': 'What I build', 'services.seen': 'See it in',
  'svc.0.name': 'CRM', 'svc.0.desc': "Your clients, sales and follow-ups in one place, shaped around how you actually sell. No per-seat fees, nothing you'll never use.",
  'svc.0.t0': 'Client history', 'svc.0.t1': 'Sales pipeline', 'svc.0.t2': 'Roles & access',
  'svc.1.name': 'Dashboards', 'svc.1.desc': 'Sales, staff, pay and stock live on every phone, updating in real time. The spreadsheet retires.',
  'svc.1.t0': 'Real-time data', 'svc.1.t1': 'Reports', 'svc.1.t2': 'Shifts & pay',
  'svc.2.name': 'Custom software', 'svc.2.desc': 'Web apps for the work no off-the-shelf tool fits: bookings, orders, approvals and stock, installable on the phone.',
  'svc.2.t0': 'Booking systems', 'svc.2.t1': 'Web apps (PWA)', 'svc.2.t2': 'APIs & integrations',
  'svc.3.name': 'High-end websites', 'svc.3.desc': 'Fast, animated and 3D when it helps, in Albanian and English. Built to make people stop scrolling and remember you.',
  'svc.3.t0': '3D & motion', 'svc.3.t1': 'SQ / EN', 'svc.3.t2': 'SEO & speed',
  'svc.4.name': 'AI agents & automations', 'svc.4.desc': 'Agents that answer customers, sort requests and send WhatsApp and e-mail alerts, so your team stops doing the same task twice.',
  'svc.4.t0': 'AI chat agents', 'svc.4.t1': 'WhatsApp & e-mail', 'svc.4.t2': 'Workflows',
  'services.knowledge': 'Knowledge',

  'process.title': 'Four steps.<br>No middleman.',
  'process.sub': "You see real progress on a live link every week, so changes happen early, while they're still easy.",
  'process.hint': 'Click a step and I walk there.',
  'step.0.name': 'Talk', 'step.0.desc': 'We go over your business and customers. You get a clear plan and price.',
  'step.1.name': 'Design', 'step.1.desc': 'You click through the design and approve it before any code is written.',
  'step.2.name': 'Build', 'step.2.desc': 'Fast on every phone, with forms, bookings and everything it needs.',
  'step.3.name': 'Launch', 'step.3.desc': 'Live on your domain. I show you how it works and stay on for fixes.',

  'contact.kicker': 'Still here? Good sign.',
  'contact.title': ['Got a project', 'in mind?'],
  'contact.copy': 'Copy', 'contact.copyAria': 'Copy my email address', 'contact.copied': 'Email copied',
  'contact.note': 'I usually reply within a day.',
  'contact.time': 'Local time', 'contact.inKosovo': 'in Kosovo', 'contact.status': 'Status', 'contact.top': 'Back to top',

  'say.desk': "That's me, building your software.", 'say.present': 'These are live. Pick one!', 'say.orbit': 'Real clients, real work.', 'say.think': 'This is what I build with.',
  'say.walk': "Let's walk it through.", 'say.wave': 'Your turn. Say hi!', 'say.hi': 'Hey! 👋',

  'cursor.hi': 'Say hi', 'cursor.drag': 'Drag', 'cursor.open': 'Open', 'cursor.copy': 'Copy', 'cursor.walk': 'Walk here',
  'cursor.view': 'View', 'cursor.watch': 'Watch', 'cursor.visit': 'Visit', 'cursor.logo': 'See it',
};

const sq = {
  'meta.title': 'Anes Jemini, zhvillues web & softueri në Kosovë',
  'meta.desc': 'Anes Jemini dizajnon dhe ndërton uebfaqe premium, CRM, panele, softuer me porosi dhe automatizime me AI. Zhvillues web dhe softueri me bazë në Kosovë.',

  'nav.home': 'Ballina', 'nav.work': 'Punët', 'nav.clients': 'Klientët', 'nav.services': 'Shërbimet', 'nav.process': 'Procesi', 'nav.contact': 'Kontakti',
  'nav.menu': 'Menu', 'nav.close': 'Mbyll', 'nav.sections': 'Seksionet', 'nav.homeAria': 'Anes Jemini, kthehu në fillim',
  'menu.write': 'Më shkruaj', 'menu.social': 'Rrjetet',
  'lang.group': 'Gjuha', 'lang.word': 'Shqip',

  'hero.kicker': 'Zhvillues web & softueri në Kosovë',
  'hero.title': ['Krijoj zgjidhje,', 'jo thjesht softuer.'],
  'hero.lead': 'Unë jam Anesi. Dizajnoj atë që nuk e ke menduar kurrë, pastaj e ndërtoj nga fillimi në fund: uebfaqe premium, CRM, panele dhe agjentë AI që ia heqin ekipit punën e përsëritur.',
  'hero.cta1': 'Shiko punët e mia', 'hero.cta2': 'Më shkruaj',
  'stage.me': 'Tani:',
  'status.type': 'duke rregulluar edhe një gabim.', 'status.sip': 'duke mbushur bateritë. Kafeja ndihmon.', 'status.stretch': 'duke bërë pak shtrirje.',
  'status.think': 'duke e menduar mirë.', 'status.wave': 'duke të përshëndetur!',
  'status.open': 'I hapur për projekte të reja', 'time.kosovo': 'Kosovë', 'hero.scroll': 'Shko te punët e mia',

  'marquee': ['Uebfaqe premium', 'CRM', 'Panele', 'Softuer me porosi', 'Agjentë AI', 'Automatizime'],

  'work.title': 'Projekte reale,<br>live për biznese reale.',
  'work.sub': 'Kalojnë vetë njëri pas tjetrit. Tërhiqe shiritin ose zgjidh një dhe hapet në laptop.',
  'work.canvas': 'Një laptop mbi një shirit projektesh që lëviz djathtas. Tërhiqe shiritin, kliko një projekt për ta hapur, kliko ekranin për ta parë videon.',
  'work.visit': 'Vizito faqen', 'work.watch': 'Shiko videon', 'work.private': 'Mjet privat për klientin', 'work.soon': 'Së shpejti online',
  'work.live': 'Live, në përdorim çdo ditë', 'work.pause': 'Ndalo', 'work.play': 'Luaj',
  'work.prev': 'Projekti i mëparshëm', 'work.next': 'Projekti tjetër', 'work.dots': 'Projektet', 'work.of': 'nga',
  'player.close': 'Mbyll videon',

  'clients.title': 'Markat për të cilat<br>kam punuar.',
  'clients.sub': 'Çdo logo këtu punon me diçka që e kam bërë unë. Kliko një për ta parë punën.',
  'clients.aria': 'Logot e klientëve', 'clients.soon': 'së shpejti',

  'services.title': 'Një zhvillues,<br>nga fillimi në fund.',
  'services.sub': 'Flet drejtpërdrejt me mua. E planifikojmë bashkë, e ndërtoj çdo pjesë vetë dhe e testoj në telefona të vërtetë para se të dalë live.',
  'services.pick': 'Zgjidh një shërbim për të parë me çfarë e ndërtoj.',
  'services.what': 'Çfarë ndërtoj', 'services.seen': 'Shiko te',
  'svc.0.name': 'CRM', 'svc.0.desc': 'Klientët, shitjet dhe ndjekjet në një vend, sipas mënyrës si shet ti. Pa pagesë për çdo përdorues, pa funksione që s’i përdor kurrë.',
  'svc.0.t0': 'Historiku i klientëve', 'svc.0.t1': 'Rrjedha e shitjeve', 'svc.0.t2': 'Role & qasje',
  'svc.1.name': 'Panele', 'svc.1.desc': 'Shitjet, stafi, pagat dhe stoku live në çdo telefon, të përditësuara në kohë reale. Tabela del në pension.',
  'svc.1.t0': 'Të dhëna live', 'svc.1.t1': 'Raporte', 'svc.1.t2': 'Ndërrime & paga',
  'svc.2.name': 'Softuer me porosi', 'svc.2.desc': 'Aplikacione web për punën që asnjë mjet i gatshëm s’e mbulon: rezervime, porosi, aprovime dhe stok, që instalohen në telefon.',
  'svc.2.t0': 'Sisteme rezervimi', 'svc.2.t1': 'Aplikacione web (PWA)', 'svc.2.t2': 'API & integrime',
  'svc.3.name': 'Uebfaqe premium', 'svc.3.desc': 'Të shpejta, me animacion dhe 3D kur ndihmon, shqip dhe anglisht. Të ndërtuara që njerëzit të ndalen dhe të të mbajnë mend.',
  'svc.3.t0': '3D & animacion', 'svc.3.t1': 'SQ / EN', 'svc.3.t2': 'SEO & shpejtësi',
  'svc.4.name': 'Agjentë AI & automatizime', 'svc.4.desc': 'Agjentë që u përgjigjen klientëve, i rendisin kërkesat dhe dërgojnë njoftime në WhatsApp dhe e-mail, që ekipi të mos e bëjë të njëjtën punë dy herë.',
  'svc.4.t0': 'Agjentë bisede AI', 'svc.4.t1': 'WhatsApp & e-mail', 'svc.4.t2': 'Rrjedha pune',
  'services.knowledge': 'Njohuri',

  'process.title': 'Katër hapa.<br>Pa ndërmjetës.',
  'process.sub': 'Çdo javë e sheh progresin real në një link live, kështu ndryshimet bëhen herët, kur janë ende të lehta.',
  'process.hint': 'Kliko një hap dhe unë ec deri atje.',
  'step.0.name': 'Bisedojmë', 'step.0.desc': 'Flasim për biznesin dhe klientët e tu. Merr një plan dhe çmim të qartë.',
  'step.1.name': 'Dizajnojmë', 'step.1.desc': 'E provon dizajnin dhe e aprovon para se të shkruhet kodi.',
  'step.2.name': 'Ndërtojmë', 'step.2.desc': 'E shpejtë në çdo telefon, me forma, rezervime dhe gjithçka që i duhet.',
  'step.3.name': 'Lansojmë', 'step.3.desc': 'Live në domenin tënd. Të tregoj si funksionon dhe mbetem për çdo rregullim.',

  'contact.kicker': 'Ende këtu? Shenjë e mirë.',
  'contact.title': ['Ke një projekt', 'në mendje?'],
  'contact.copy': 'Kopjo', 'contact.copyAria': 'Kopjo adresën time të emailit', 'contact.copied': 'Emaili u kopjua',
  'contact.note': 'Zakonisht përgjigjem brenda një dite.',
  'contact.time': 'Ora lokale', 'contact.inKosovo': 'në Kosovë', 'contact.status': 'Statusi', 'contact.top': 'Kthehu lart',

  'say.desk': 'Ky jam unë, duke ndërtuar softuerin tënd.', 'say.present': 'Këto janë live. Zgjidh një!', 'say.orbit': 'Klientë realë, punë reale.', 'say.think': 'Me këto ndërtoj.',
  'say.walk': 'Ta kalojmë hap pas hapi.', 'say.wave': 'Radha jote. Më shkruaj!', 'say.hi': 'Tung! 👋',

  'cursor.hi': 'Përshëndet', 'cursor.drag': 'Tërhiq', 'cursor.open': 'Hape', 'cursor.copy': 'Kopjo', 'cursor.walk': 'Ec këtu',
  'cursor.view': 'Shiko', 'cursor.watch': 'Shiko', 'cursor.visit': 'Vizito', 'cursor.logo': 'Shiko',
};

const dict = { en, sq };
const root = document.documentElement;
let lang = dict[root.dataset.lang] ? root.dataset.lang : 'en';
const subs = new Set();

export const getLang = () => lang;
export const t = (key) => dict[lang][key] ?? en[key] ?? key;
export const onLang = (fn) => subs.add(fn);

export function apply() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', t(el.dataset.i18nTitle)); });
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.desc'));
  root.lang = lang; root.dataset.lang = lang;
}

export function setLang(next) {
  if (!dict[next] || next === lang) return;
  lang = next;
  try { localStorage.setItem('aj-lang', next); } catch { /* private mode */ }
  apply();
  subs.forEach((fn) => fn(lang));
}
