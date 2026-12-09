import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { projects, knowledge, serviceTools } from './projects.js';
import { t, getLang, onLang, apply, setLang } from './i18n.js';
import { initAurora } from './aurora.js';
import * as fx from './fx.js';
import { initCompanion } from './companion.js';
import { initWork } from './work.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const { reduced, fine } = fx.env;
const root = document.documentElement;
if (reduced) root.classList.add('reduced');

apply(); // translate the static markup first
const cursor = fx.initCursor(t);

// ---------- headlines ----------
const heroTitle = $('#hero-title'), contactTitle = $('#contact-title'), secTitles = $$('.sec-title');
function buildTitles() {
  const r = fx.kinetic(heroTitle, t('hero.title'), { base: [98, 430], peak: [125, 900], radius: 190, wave: 1, fit: true });
  fx.kinetic(contactTitle, t('contact.title'), { base: [108, 540], peak: [125, 900], radius: 230, wave: 1 });
  secTitles.forEach((el) => fx.kinetic(el, t(el.dataset.key).split('<br>'), { base: [100, 560], peak: [122, 880], radius: 150, wave: 0 }));
  return r;
}
const heroRec = buildTitles();
if (!reduced) heroRec.intro = 0; // played in after the loader

// ---------- colour: lighting mode × section × project ----------
const MODE_PAL = {
  day: { c: ['#45c4ff', '#7af2cf', '#6d6bff'], base: '#0a1135' },
  sunset: { c: ['#ff8a4c', '#ff4f8b', '#8f5bff'], base: '#170a26' },
  night: { c: ['#4d63ff', '#1fd1c1', '#b05cff'], base: '#05060f' },
};
const aurora = initAurora($('#sky'), { reduced });
const themeMeta = $('meta[name="theme-color"]');
let zone = 'home', activeProject = 0, hero = null;

// Kosovo time decides the default lighting
const kosovoHour = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', hour: 'numeric', hourCycle: 'h23' }).format(new Date());
let mode = kosovoHour >= 7 && kosovoHour < 17 ? 'day' : kosovoHour >= 17 && kosovoHour < 19 ? 'sunset' : 'night';

function palette() {
  const [a, b, c] = MODE_PAL[mode].c;
  switch (zone) {
    case 'work': return [projects[activeProject].accent, a, c];
    case 'services': return [b, c, a];
    case 'process': return [c, a, b];
    case 'contact': return [a, c, b];
    default: return [a, b, c];
  }
}
function paint() {
  const p = palette();
  aurora.setPalette(p, MODE_PAL[mode].base);
  root.style.setProperty('--a1', p[0]); root.style.setProperty('--a2', p[1]); root.style.setProperty('--a3', p[2]);
  hero?.setAccent(p[0]);
  themeMeta?.setAttribute('content', MODE_PAL[mode].base);
}

// ---------- smooth scroll ----------
let lenis = null, vel = 0, lastY = 0;
const header = $('#nav'), totop = $('.totop');
function onScroll(y) {
  const dir = y > lastY + 2 ? 1 : y < lastY - 2 ? -1 : 0;
  lastY = y;
  if (!menuOpen) {
    if (dir === 1 && y > 220) header.classList.add('is-hidden');
    else if (dir === -1 || y < 220) header.classList.remove('is-hidden');
  }
  aurora.setScroll(y / innerHeight);
  const max = Math.max(1, root.scrollHeight - innerHeight);
  totop.style.setProperty('--off', (100 - (y / max) * 100).toFixed(1));
}
if (!reduced) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on('scroll', (e) => { ScrollTrigger.update(); vel = e.velocity; onScroll(e.scroll); });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
} else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
gsap.ticker.add(() => {
  vel *= 0.9;
  fx.setVelocity(vel);
  aurora.setEnergy(Math.abs(vel) / 60);
});
function goTo(target, opts = {}) {
  if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4), ...opts });
  else if (typeof target === 'number') scrollTo({ top: target, behavior: reduced ? 'auto' : 'smooth' });
  else $(target)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
}

// ---------- nav: sliding indicator, active section ----------
const navLinks = $$('.nav__links a'), navInd = $('.nav__ind');
let currentLink = navLinks[0];
function moveInd(a) {
  if (!a || !a.offsetWidth) return;
  navInd.style.width = a.offsetWidth + 'px';
  navInd.style.transform = `translateX(${a.offsetLeft}px)`;
}
navLinks.forEach((a) => a.addEventListener('pointerenter', () => moveInd(a)));
$('.nav__links').addEventListener('pointerleave', () => moveInd(currentLink));
function setZone(id) {
  if (zone === id) return;
  zone = id;
  currentLink = navLinks.find((a) => a.hash === '#' + id) || currentLink;
  navLinks.forEach((a) => {
    const on = a === currentLink;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  moveInd(currentLink);
  paint();
}
['home', 'work', 'services', 'process', 'contact'].forEach((id) => {
  ScrollTrigger.create({ trigger: '#' + id, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) setZone(id); } });
});

// ---------- menu (small screens) ----------
const menu = $('#menu'), menuBtn = $('#menu-toggle'), menuLabel = $('#menu-label');
let menuOpen = false;
function setMenu(open) {
  menuOpen = open;
  const r = menuBtn.getBoundingClientRect();
  menu.style.setProperty('--cx', `${r.left + r.width / 2}px`);
  menu.style.setProperty('--cy', `${r.top + r.height / 2}px`);
  menu.classList.toggle('is-open', open);
  menu.inert = !open; menu.setAttribute('aria-hidden', String(!open));
  menuBtn.setAttribute('aria-expanded', String(open));
  menuLabel.dataset.i18n = open ? 'nav.close' : 'nav.menu';
  menuLabel.textContent = t(menuLabel.dataset.i18n);
  header.classList.remove('is-hidden');
  if (open) lenis?.stop(); else lenis?.start();
}
menuBtn.addEventListener('click', () => setMenu(!menuOpen));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { setMenu(false); menuBtn.focus(); } });
$$('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (menuOpen) setMenu(false);
  goTo(a.getAttribute('href'));
}));

// ---------- language: SQ / EN with a glass wipe ----------
const langBtns = $$('.lang button'), langInd = $('.lang__ind');
function syncLang() {
  const on = langBtns.find((b) => b.dataset.lang === getLang()) || langBtns[1];
  langBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  if (!on.offsetWidth) return;
  langInd.style.width = on.offsetWidth + 'px';
  langInd.style.transform = `translateX(${on.offsetLeft}px)`;
}
let switching = false;
function switchLang(l) {
  if (l === getLang() || switching) return;
  if (reduced) { setLang(l); return; }
  switching = true;
  const wipe = $('#wipe'), word = $('.wipe__word', wipe);
  word.textContent = l === 'sq' ? 'Shqip' : 'English';
  gsap.timeline({ onComplete: () => { switching = false; gsap.set(wipe, { visibility: 'hidden' }); } })
    .set(wipe, { visibility: 'visible', xPercent: 112 })
    .set(word, { xPercent: 40, opacity: 0 })
    .to(wipe, { xPercent: 0, duration: 0.62, ease: 'expo.inOut' })
    .to(word, { xPercent: 0, opacity: 1, duration: 0.55, ease: 'expo.out' }, '-=0.32')
    .add(() => setLang(l))
    .to(wipe, { xPercent: -112, duration: 0.7, ease: 'expo.inOut' }, '+=0.18')
    .to(word, { xPercent: -40, opacity: 0, duration: 0.6, ease: 'expo.in' }, '<');
}
langBtns.forEach((b) => b.addEventListener('click', () => switchLang(b.dataset.lang)));

// ---------- Kosovo time ----------
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', hour: '2-digit', minute: '2-digit' });
const tzName = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Belgrade', timeZoneName: 'short' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value;
if (tzName) $('#tz').textContent = tzName;
const tick = () => $$('.js-time').forEach((el) => { el.textContent = fmt.format(new Date()); });
tick(); setInterval(tick, 15000);

// ---------- speech bubble that follows his head ----------
const say = $('#say'), sayText = $('#say-text');
let sayUntil = 0, sayKey = null, lastSlot = null, landed = false, bx = null, by = null, sayW = 0, sayH = 0, pop = 0.8;
function speak(key, ms = 3800) {
  if (!landed) return;
  sayKey = key; sayText.textContent = t(key);
  sayW = say.offsetWidth; sayH = say.offsetHeight;
  sayUntil = performance.now() + ms;
}
function follow(head, info) {
  if (landed && info.settled && info.slot !== lastSlot) { lastSlot = info.slot; speak('say.' + info.slot); }
  const on = performance.now() < sayUntil && !info.air && !menuOpen;
  say.classList.toggle('is-on', on);
  pop += ((on ? 1 : 0.84) - pop) * 0.2;
  const vw = root.clientWidth;
  const left = head.x + 24 + sayW > vw - 12;
  // narrow screens: neither side may fit, so keep the bubble on screen (it sits above his head anyway)
  const tx = Math.max(12, Math.min(vw - 12 - sayW, left ? head.x - 24 - sayW : head.x + 24)), ty = Math.max(8, head.y - sayH - 6);
  if (bx === null) { bx = tx; by = ty; }
  bx += (tx - bx) * 0.3; by += (ty - by) * 0.3;
  say.classList.toggle('is-left', left);
  say.style.transformOrigin = left ? '100% 100%' : '0 100%';
  say.style.transform = `translate3d(${bx.toFixed(1)}px,${by.toFixed(1)}px,0) scale(${pop.toFixed(3)})`;
}

// ---------- the companion (avatar + desk) ----------
const stage = $('#hero-stage'), statusEl = $('#stage-status');
let action = 'type';
function swapStatus(anim = true) {
  const text = t('status.' + action);
  if (!anim || reduced) { statusEl.textContent = text; return; }
  gsap.to(statusEl, { opacity: 0, y: -4, duration: 0.2, overwrite: true, onComplete: () => { statusEl.textContent = text; gsap.to(statusEl, { opacity: 1, y: 0, duration: 0.3 }); } });
}
swapStatus(false);

const steps = $$('.step'), laneFill = $('#steps-progress'), nodes = $$('.lane__node');
function walkProgress(p) {
  const x = 0.05 + 0.9 * p;
  laneFill.style.transform = `scaleX(${x.toFixed(4)})`;
  steps.forEach((s, i) => s.classList.toggle('is-in', x > i / 4 + 0.03));
  nodes.forEach((n, i) => n.classList.toggle('is-in', x >= (i + 0.5) / 4 - 0.02));
}

let loaded = 0, ready = false, started = false, avatarReady;
const avatarP = new Promise((res) => { avatarReady = res; });
hero = initCompanion({
  canvas: $('#companion'), heroStage: stage,
  onProgress: (p) => { loaded = Math.max(loaded, p); },
  onReady: () => avatarReady(),
  onAction: (a) => { action = a; swapStatus(); },
  onWalk: walkProgress,
  onWave: () => speak('say.hi', 2400),
  onLand: () => { landed = true; lastSlot = null; },
  onFrame: follow,
  onHoverAvatar: (on) => cursor.set('avatar', on ? t('cursor.hi') : null),
});
Promise.all([avatarP, document.fonts.ready]).then(() => { ready = true; });

const modeBtns = $$('.stage__modes button'), modeInd = $('.seg__ind');
function syncMode() {
  const on = modeBtns.find((b) => b.dataset.mode === mode);
  if (!on || !on.offsetWidth) return;
  modeInd.style.width = on.offsetWidth + 'px';
  modeInd.style.transform = `translateX(${on.offsetLeft}px)`;
}
function setMode(m) {
  mode = m; hero.setMode(m);
  modeBtns.forEach((b) => { const on = b.dataset.mode === m; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  syncMode(); paint();
}
modeBtns.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); setMode(b.dataset.mode); }));
$('.stage__modes').addEventListener('keydown', (e) => {
  const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const i = modeBtns.findIndex((b) => b.dataset.mode === mode);
  const next = modeBtns[(i + d + modeBtns.length) % modeBtns.length];
  setMode(next.dataset.mode); next.focus();
});
setMode(mode);

// ---------- work ----------
const info = $('#work-info'), dotsEl = $('#w-dots'), wName = $('#w-name');
$('#w-total').textContent = projects.length;
dotsEl.innerHTML = projects.map((p, i) => `<button type="button" data-i="${i}" aria-label="${p.name}"></button>`).join('');
const dots = $$('button', dotsEl);
function fillInfo(i, animate = true) {
  activeProject = i;
  const p = projects[i], L = getLang();
  $('#w-idx').textContent = i + 1;
  if (animate) fx.scramble(wName, p.name); else wName.textContent = p.name;
  $('#w-kind').textContent = p.kind[L];
  $('#w-year').textContent = p.year;
  $('#w-desc').textContent = p.desc[L];
  $('#w-stack').innerHTML = p.stack.map((s) => `<li>${s}</li>`).join('');
  const link = $('#w-link'), priv = $('#w-private');
  link.hidden = !p.url; priv.hidden = !!p.url;
  if (p.url) link.href = p.url;
  priv.textContent = t(p.soon ? 'work.soon' : 'work.private');
  dots.forEach((d, j) => { d.classList.toggle('is-on', j === i); d.setAttribute('aria-current', String(j === i)); });
  $('#w-live').textContent = `${p.name}, ${p.kind[L]}`;
  if (animate) { info.classList.remove('is-swap'); void info.offsetWidth; info.classList.add('is-swap'); }
  if (zone === 'work') paint();
}
const work = initWork({
  canvas: $('#work-canvas'), stage: $('.work__stage'), projects,
  onSelect: (i) => { fillInfo(i); hero.point(); },
  onHover: (name) => cursor.set('work', name),
});
dots.forEach((d) => d.addEventListener('click', () => work.select(+d.dataset.i)));
$('#w-next').addEventListener('click', () => work.next());
$('#w-prev').addEventListener('click', () => work.prev());
info.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { e.preventDefault(); work.next(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); work.prev(); }
});

// ---------- services + knowledge orbit ----------
const ringEl = $('#tool-ring');
ringEl.innerHTML = knowledge.map((k) => `<li data-name="${k.name}"><i class="ico" aria-hidden="true" style="-webkit-mask-image:url(assets/icons/${k.icon}.svg);mask-image:url(assets/icons/${k.icon}.svg)"></i>${k.name}</li>`).join('');
const chips = $$('li', ringEl);
function layoutRing() {
  const r = innerWidth < 720 ? 132 : 212;
  chips.forEach((c, i) => { c.style.transform = `rotateY(${(i / chips.length) * 360}deg) translateZ(${r}px) translate(-50%, -50%)`; });
}
layoutRing();
const svcBtns = $$('.svc__item');
let svcOn = -1;
function pickService(i) {
  if (i === svcOn) return;
  svcOn = i;
  svcBtns.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  chips.forEach((c) => c.classList.toggle('is-hot', serviceTools[i].includes(c.dataset.name)));
}
svcBtns.forEach((b, i) => {
  b.addEventListener('click', () => pickService(i));
  b.addEventListener('focus', () => pickService(i));
  if (fine) b.addEventListener('pointermove', () => pickService(i));
});
pickService(0);

// ---------- process: click a step, he walks there ----------
function walkTo(i) {
  const r = $('.walk').getBoundingClientRect();
  const p = ((i + 0.5) / 4 - 0.05) / 0.9;
  let lo = 0, hi = 1; // invert smoothstep
  for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (m * m * (3 - 2 * m) < p) lo = m; else hi = m; }
  const mid = innerHeight * 0.78 - ((lo + hi) / 2) * innerHeight * 0.56;
  goTo(scrollY + (r.top + r.height / 2 - mid), { duration: 1.8 });
}
steps.forEach((s, i) => s.addEventListener('click', () => walkTo(i)));

// ---------- contact ----------
const toastEl = $('#toast');
let toastT;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('is-on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
}
$('#copy-mail').addEventListener('click', async () => {
  const mail = 'anesjemini1@gmail.com';
  let ok = false;
  try { await navigator.clipboard.writeText(mail); ok = true; } catch {
    const ta = document.createElement('textarea'); ta.value = mail; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.append(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
  }
  toast(ok ? t('contact.copied') : mail);
});
const giant = $('.contact__giant');
function fitGiant() {
  giant.style.fontSize = '100px';
  const w = giant.offsetWidth || 1;
  giant.style.fontSize = (100 * (root.clientWidth * 0.94) / w).toFixed(2) + 'px';
}
ScrollTrigger.create({
  trigger: giant, start: 'top bottom', end: 'bottom bottom', scrub: true,
  onUpdate: (s) => giant.style.setProperty('--fill', (s.progress * 100).toFixed(1) + '%'),
});

// ---------- marquee ----------
const mqA = $('#mq-a'), mqB = $('#mq-b');
const mq = fx.marquee($('.marquee'), () => vel);
function buildMarquee() {
  fx.fillTrack(mqA, t('marquee'));
  fx.fillTrack(mqB, knowledge.map((k) => k.name));
  mq.measure();
}

// ---------- interaction kit ----------
fx.glassify();
fx.ripples();
$$('[data-magnetic]').forEach((el) => fx.magnetic(el, el.classList.contains('mail') ? 0.16 : 0.3));
$$('[data-tilt]').forEach((el) => fx.tilt(el, el.classList.contains('step') ? 8 : 4));
secTitles.forEach((el) => fx.scrubKinetic(el, ScrollTrigger));
fx.scrubKinetic(contactTitle, ScrollTrigger);
if (!reduced) {
  gsap.set('.reveal', { opacity: 0, y: 34, rotationX: -12, transformPerspective: 900, transformOrigin: '50% 0%' });
  ScrollTrigger.batch('.reveal', {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, rotationX: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: 'auto' }),
  });
}

function layoutAll() {
  layoutRing(); moveInd(currentLink); syncLang(); syncMode(); fitGiant(); buildMarquee();
  fx.refitKinetic();
  ScrollTrigger.refresh();
}
let rz;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layoutAll, 160); });
document.fonts.ready.then(layoutAll);

// ---------- language change: rebuild what JS wrote ----------
onLang(() => {
  buildTitles();
  fillInfo(work.active, false);
  swapStatus(false);
  buildMarquee();
  menuLabel.textContent = t(menuLabel.dataset.i18n);
  if (sayKey) { sayText.textContent = t(sayKey); sayW = say.offsetWidth; sayH = say.offsetHeight; }
  cursor.refresh();
  requestAnimationFrame(() => { syncLang(); moveInd(currentLink); syncMode(); fx.refitKinetic(); ScrollTrigger.refresh(); });
  fx.playVisibleKinetic();
});

// ---------- loader → intro ----------
const loader = $('#loader'), num = $('#loader-num');
let shown = 0;
(function loaderTick() {
  const goal = ready ? 1 : Math.min(0.05 + loaded * 0.9, 0.96);
  shown += (goal - shown) * 0.1;
  num.textContent = Math.round(shown * 100);
  loader.style.setProperty('--p', shown.toFixed(3));
  if (ready && shown > 0.995) { start(); return; }
  requestAnimationFrame(loaderTick);
})();
setTimeout(() => { ready = true; }, 9000); // never block the page on a slow network

function start() {
  if (started) return;
  started = true;
  num.textContent = '100';
  document.body.classList.remove('is-loading');
  lenis?.start();
  layoutAll();
  if (reduced) { loader.remove(); hero.intro(false); return; }
  const tl = gsap.timeline();
  tl.to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'expo.inOut', onComplete: () => loader.remove() }, 0)
    .add(() => fx.playKinetic(heroTitle, { duration: 1.6 }), 0.45)
    .from('#hero-stage', { opacity: 0, scale: 0.92, duration: 1.4, ease: 'expo.out', clearProps: 'opacity,transform' }, 0.5)
    .from('.nav > *', { y: -40, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07, clearProps: 'opacity' }, 0.55)
    .from('.hero__kicker, .hero__lead, .hero__cta > *', { y: 24, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, clearProps: 'opacity' }, 0.7)
    .add(() => hero.intro(true), 1.0)
    .from('.hero__bar > *', { y: 14, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'opacity' }, 1.1);
}
