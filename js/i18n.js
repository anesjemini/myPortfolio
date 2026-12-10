// Albanian / English. Every visible string on the page lives here.
// Markup uses data-i18n (text), data-i18n-html (text with <br>), data-i18n-aria (aria-label)
// and data-i18n-title (title). Kinetic headlines are rebuilt by main.js on change.

const en = {
  'meta.title': 'Anes Jemini, web & software developer in Kosovo',
  'meta.desc': 'Anes Jemini builds fast websites, 3D experiences, booking apps and business dashboards. Web and software developer based in Kosovo.',

  'nav.home': 'Home', 'nav.work': 'Work', 'nav.clients': 'Clients', 'nav.services': 'Services', 'nav.process': 'Process', 'nav.contact': 'Contact',
  'nav.menu': 'Menu', 'nav.close': 'Close', 'nav.sections': 'Sections', 'nav.homeAria': 'Anes Jemini, back to the top',
  'menu.write': 'Write to me', 'menu.social': 'Social',
  'lang.group': 'Language', 'lang.word': 'English',

  'hero.kicker': 'Web & software developer in Kosovo',
  'hero.title': ['Websites that work.', 'Software that runs', 'the business.'],
  'hero.lead': "I'm Anes. I design and build fast websites, 3D experiences, booking apps and the dashboards behind them, from the first sketch to launch day and after.",
  'hero.cta1': 'See my work', 'hero.cta2': 'Email me',
  'stage.me': "That's me,",
  'status.type': 'shipping one more fix.', 'status.sip': 'refuelling. Coffee helps.', 'status.stretch': 'taking a quick stretch.',
  'status.think': 'thinking it through.', 'status.wave': 'saying hi to you!',
  'status.open': 'Open for new projects', 'time.kosovo': 'Kosovo', 'hero.scroll': 'Scroll to my work',

  'marquee': ['Websites', '3D experiences', 'Web apps', 'Dashboards', 'Booking systems', 'Automation'],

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
  'svc.0.name': 'Websites', 'svc.0.desc': 'Business sites, menus and landing pages, in Albanian and English, fast on every phone.',
  'svc.1.name': '3D & animated sites', 'svc.1.desc': 'Interactive 3D scenes and scroll animation that make people stop and remember you.',
  'svc.2.name': 'Web apps & dashboards', 'svc.2.desc': 'Admin panels for sales, staff, pay and stock that replace the spreadsheet.',
  'svc.3.name': 'Booking & automation', 'svc.3.desc': 'Reservations, offers, e-mail and WhatsApp alerts that save your team time.',
  'services.knowledge': 'Knowledge',

  'process.title': 'Four steps. No middleman.',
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

  'say.desk': "Hey, I'm Anes 👋", 'say.present': 'These are live. Pick one!', 'say.orbit': 'Real clients, real work.', 'say.think': 'This is what I build with.',
  'say.walk': "Let's walk it through.", 'say.wave': 'Your turn. Say hi!', 'say.hi': 'Hey! 👋',

  'cursor.hi': 'Say hi', 'cursor.drag': 'Drag', 'cursor.open': 'Open', 'cursor.copy': 'Copy', 'cursor.walk': 'Walk here',
  'cursor.view': 'View', 'cursor.watch': 'Watch', 'cursor.visit': 'Visit', 'cursor.logo': 'See it',
};

const sq = {
  'meta.title': 'Anes Jemini, zhvillues web & softueri në Kosovë',
  'meta.desc': 'Anes Jemini ndërton uebfaqe të shpejta, përvoja 3D, aplikacione rezervimi dhe panele biznesi. Zhvillues web dhe softueri me bazë në Kosovë.',

  'nav.home': 'Ballina', 'nav.work': 'Punët', 'nav.clients': 'Klientët', 'nav.services': 'Shërbimet', 'nav.process': 'Procesi', 'nav.contact': 'Kontakti',
  'nav.menu': 'Menu', 'nav.close': 'Mbyll', 'nav.sections': 'Seksionet', 'nav.homeAria': 'Anes Jemini, kthehu në fillim',
  'menu.write': 'Më shkruaj', 'menu.social': 'Rrjetet',
  'lang.group': 'Gjuha', 'lang.word': 'Shqip',

  'hero.kicker': 'Zhvillues web & softueri në Kosovë',
  'hero.title': ['Uebfaqe që punojnë.', 'Softuer që e drejton', 'biznesin.'],
  'hero.lead': 'Unë jam Anesi. Dizajnoj dhe ndërtoj uebfaqe të shpejta, përvoja 3D, aplikacione rezervimi dhe panelet pas tyre, nga skica e parë deri te dita e lansimit e më tej.',
  'hero.cta1': 'Shiko punët e mia', 'hero.cta2': 'Më shkruaj',
  'stage.me': 'Ky jam unë,',
  'status.type': 'duke rregulluar edhe një gabim.', 'status.sip': 'duke mbushur bateritë. Kafeja ndihmon.', 'status.stretch': 'duke bërë pak shtrirje.',
  'status.think': 'duke e menduar mirë.', 'status.wave': 'duke të përshëndetur!',
  'status.open': 'I hapur për projekte të reja', 'time.kosovo': 'Kosovë', 'hero.scroll': 'Shko te punët e mia',

  'marquee': ['Uebfaqe', 'Përvoja 3D', 'Aplikacione web', 'Panele', 'Sisteme rezervimi', 'Automatizim'],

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
  'svc.0.name': 'Uebfaqe', 'svc.0.desc': 'Faqe biznesi, menu dhe faqe prezantuese, shqip dhe anglisht, të shpejta në çdo telefon.',
  'svc.1.name': 'Faqe 3D & me animacion', 'svc.1.desc': 'Skena 3D interaktive dhe animacione që i bëjnë njerëzit të ndalen dhe të të mbajnë mend.',
  'svc.2.name': 'Aplikacione & panele', 'svc.2.desc': 'Panele administrimi për shitje, stafin, pagat dhe stokun që e zëvendësojnë Excel-in.',
  'svc.3.name': 'Rezervime & automatizim', 'svc.3.desc': 'Rezervime, oferta, njoftime me e-mail dhe WhatsApp që i kursejnë kohë ekipit tënd.',
  'services.knowledge': 'Njohuri',

  'process.title': 'Katër hapa. Pa ndërmjetës.',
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

  'say.desk': 'Tung, jam Anesi 👋', 'say.present': 'Këto janë live. Zgjidh një!', 'say.orbit': 'Klientë realë, punë reale.', 'say.think': 'Me këto ndërtoj.',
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
