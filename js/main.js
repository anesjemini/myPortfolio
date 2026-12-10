import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { projects, clients, knowledge, serviceTools } from './projects.js';
import { t, getLang, onLang, apply, setLang } from './i18n.js';
import * as fx from './fx.js';
import { initTerrain } from './terrain.js';
import { initCompanion } from './companion.js';
import { initWork } from './work.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const { reduced, fine } = fx.env;
const root = document.documentElement;
if (reduced) root.classList.add('reduced');

apply(); // translate the static markup first
fx.rollAll();
fx.hoverFill();
const cursor = fx.initCursor(t);
const terrain = initTerrain($('#terrain'), { reduced });

// ---------- headlines ----------
const heroTitle = $('#hero-title'), contactTitle = $('#contact-title'), secTitles = $$('.sec-title');
function buildTitles() {
  fx.kinetic(heroTitle, t('hero.title'), { fit: true, hold: true }); // played in after the loader
  fx.kinetic(contactTitle, t('contact.title'), { fit: true });
  secTitles.forEach((el) => fx.kinetic(el, t(el.dataset.key).split('<br>'), { fit: true }));
}
buildTitles();

// ---------- smooth scroll ----------
let lenis = null, vel = 0, lastY = 0, menuOpen = false, playerOpen = false;
const header = $('#nav'), totop = $('.totop');
function onScroll(y) {
  const dir = y > lastY + 2 ? 1 : y < lastY - 2 ? -1 : 0;
  lastY = y;
  if (!menuOpen) {
    if (dir === 1 && y > 240) header.classList.add('is-hidden');
    else if (dir === -1 || y < 240) header.classList.remove('is-hidden');
  }
  terrain.setScroll(y);
  const max = Math.max(1, root.scrollHeight - innerHeight);
  if (max - y < innerHeight * 1.5) totop.style.setProperty('--off', (100 - (y / max) * 100).toFixed(1));
}
if (!reduced) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', (e) => { ScrollTrigger.update(); vel = e.velocity; onScroll(e.scroll); });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
} else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
onScroll(scrollY);
gsap.ticker.add(() => {
  vel *= 0.9;
  terrain.setVelocity(vel);
});
function goTo(target, opts = {}) {
  if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (x) => 1 - Math.pow(1 - x, 4), ...opts });
  else if (typeof target === 'number') scrollTo({ top: target, behavior: 'auto' });
  else $(target)?.scrollIntoView({ behavior: 'auto' });
}

// clicks on empty page drop a ripple into the map
addEventListener('pointerdown', (e) => {
  if (e.button > 0 || e.target.closest('a, button, input, #work-canvas, .orbit, .player, .menu')) return;
  terrain.ripple(e.clientX, e.clientY, 1);
});

// ---------- nav: sliding indicator, active section, each section has its own terrain ----------
const ZONES = ['home', 'work', 'clients', 'services', 'process', 'contact'];
const navLinks = $$('.nav__links a'), navInd = $('.nav__ind');
let zone = 'home', currentLink = null;
function moveInd(a) {
  if (!a || !a.offsetWidth) { navInd.style.width = '0px'; return; }
  navInd.style.width = a.offsetWidth - 28 + 'px';
  navInd.style.transform = `translateX(${a.offsetLeft + 14}px)`;
}
navLinks.forEach((a) => a.addEventListener('pointerenter', () => moveInd(a)));
$('.nav__links').addEventListener('pointerleave', () => moveInd(currentLink));
function setZone(id) {
  if (zone === id) return;
  zone = id;
  terrain.setZone(ZONES.indexOf(id));
  currentLink = navLinks.find((a) => a.hash === '#' + id) || null;
  navLinks.forEach((a) => {
    const on = a === currentLink;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  moveInd(currentLink);
}
ZONES.forEach((id) => {
  ScrollTrigger.create({ trigger: '#' + id, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => { if (s.isActive) setZone(id); } });
});

// ---------- menu (small screens) ----------
const menu = $('#menu'), menuBtn = $('#menu-toggle'), menuLabel = $('#menu-label');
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
$$('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (menuOpen) setMenu(false);
  goTo(a.getAttribute('href'));
}));

// ---------- language: SQ / EN with a wipe ----------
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
    .set(wipe, { visibility: 'visible', xPercent: 104 })
    .set(word, { xPercent: 30, opacity: 0 })
    .to(wipe, { xPercent: 0, duration: 0.62, ease: 'expo.inOut' })
    .to(word, { xPercent: 0, opacity: 1, duration: 0.55, ease: 'expo.out' }, '-=0.32')
    .add(() => setLang(l))
    .to(wipe, { xPercent: -104, duration: 0.7, ease: 'expo.inOut' }, '+=0.18')
    .to(word, { xPercent: -30, opacity: 0, duration: 0.6, ease: 'expo.in' }, '<');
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
  terrain.setBody(info.feet.x, info.feet.y, info.air ? 0 : 1); // the contour lines ring around his feet
  if (landed && info.settled && info.slot !== lastSlot) { lastSlot = info.slot; speak('say.' + info.slot); }
  const on = performance.now() < sayUntil && !info.air && !menuOpen && !playerOpen;
  say.classList.toggle('is-on', on);
  if (!on && pop < 0.85) { bx = null; return; }
  pop += ((on ? 1 : 0.84) - pop) * 0.2;
  const vw = root.clientWidth;
  const left = head.x + 24 + sayW > vw - 12 || (head.y - sayH < 104 && head.x + 24 + sayW > vw - 130 && !header.classList.contains('is-hidden')); // clear of SQ/EN
  const tx = Math.max(12, Math.min(vw - 12 - sayW, left ? head.x - 24 - sayW : head.x + 24)), ty = Math.max(8, head.y - sayH - 6);
  if (bx === null) { bx = tx; by = ty; }
  bx += (tx - bx) * 0.3; by += (ty - by) * 0.3;
  say.classList.toggle('is-left', left);
  say.style.transformOrigin = left ? '100% 100%' : '0 100%';
  say.style.transform = `translate3d(${bx.toFixed(1)}px,${by.toFixed(1)}px,0) scale(${pop.toFixed(3)})`;
}

// ---------- the companion: Anes at his standing desk, then along the page ----------
const statusEl = $('#stage-status');
let action = 'type';
function swapStatus(anim = true) {
  const text = t('status.' + action);
  if (!anim || reduced) { statusEl.textContent = text; return; }
  gsap.to(statusEl, { opacity: 0, y: -4, duration: 0.2, overwrite: true, onComplete: () => { statusEl.textContent = text; gsap.to(statusEl, { opacity: 1, y: 0, duration: 0.3 }); } });
}
swapStatus(false);

// the step he is standing on drops open; the one he left folds away
const steps = $$('.step'), laneFill = $('#steps-progress'), nodes = $$('.lane__node');
let stepOn = 0;
function openStep(i) {
  if (i === stepOn) return;
  stepOn = i;
  steps.forEach((s, j) => {
    s.classList.toggle('is-open', j === i);
    if (j === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
  });
}
function walkProgress(p) {
  const x = 0.05 + 0.9 * p;
  laneFill.style.transform = `scaleX(${x.toFixed(4)})`;
  let at = 0;
  steps.forEach((s, i) => { const on = x > i / 4 + 0.03; s.classList.toggle('is-in', on); if (on) at = i; });
  nodes.forEach((n, i) => n.classList.toggle('is-in', x >= (i + 0.5) / 4 - 0.02));
  openStep(at);
}

let loaded = 0, ready = false, started = false, avatarReady;
const avatarP = new Promise((res) => { avatarReady = res; });
const hero = initCompanion({
  canvas: $('#companion'), heroSlot: $('#hero-slot'),
  onProgress: (p) => { loaded = Math.max(loaded, p); },
  onReady: () => avatarReady(),
  onAction: (a) => { action = a; swapStatus(); },
  onWalk: walkProgress,
  onWave: () => speak('say.hi', 2400),
  onLand: () => { landed = true; lastSlot = null; },
  onTouchdown: (p, s) => terrain.ripple(p.x, p.y, s),
  onFrame: follow,
  onHoverAvatar: (on) => cursor.set('avatar', on ? t('cursor.hi') : null),
});
Promise.all([avatarP, document.fonts.ready]).then(() => { ready = true; });

// ---------- work ----------
const info = $('#work-info'), dotsEl = $('#w-dots'), wName = $('#w-name');
$('#w-total').textContent = projects.length;
dotsEl.innerHTML = projects.map((p, i) => `<button type="button" data-i="${i}" aria-label="${p.name}"></button>`).join('');
const dots = $$('button', dotsEl);
let activeProject = 0;
function fillInfo(i, animate = true) {
  activeProject = i;
  const p = projects[i], L = getLang();
  $('#w-idx').textContent = i + 1;
  if (animate) fx.scramble(wName, p.name); else wName.textContent = p.name;
  $('#w-kind').textContent = p.kind[L];
  $('#w-live-tag').hidden = !p.live;
  $('#w-desc').textContent = p.desc[L];
  $('#w-stack').innerHTML = p.stack.map((s) => `<li>${s}</li>`).join('');
  const link = $('#w-link'), priv = $('#w-private');
  $('#w-watch').hidden = !p.video;
  link.hidden = !p.url; priv.hidden = !!p.url;
  if (p.url) link.href = p.url;
  priv.textContent = t(p.soon ? 'work.soon' : 'work.private');
  dots.forEach((d, j) => { d.classList.toggle('is-on', j === i); d.setAttribute('aria-current', String(j === i)); });
  $('#w-live').textContent = `${p.name}, ${p.kind[L]}`;
  if (animate && !reduced) { info.classList.remove('is-swap'); void info.offsetWidth; info.classList.add('is-swap'); }
}
fillInfo(0, false);
// the laptop scene is built when the page is up and running (or sooner if you get there first)
let scene3d = null, autoOn = !reduced;
const makeWork = () => (scene3d ||= initWork({
  canvas: $('#work-canvas'), section: $('.work__stage'),
  laptopBox: $('.work__laptop'), stripBox: $('.work__strip'), projects, reduced,
  onFocus: (i) => { if (i !== activeProject) fillInfo(i); hero.point(); },
  onHover: (k) => cursor.set('work', k ? t('cursor.' + k) : null),
  onOpen: (i) => openPlayer(i),
}));
const work = {
  next() { makeWork().next(); }, prev() { makeWork().prev(); }, select(i) { makeWork().select(i); },
  setPlaying(on) { autoOn = on; makeWork().setPlaying(on); }, get playing() { return autoOn; },
  hold(on) { scene3d?.hold(on); }, layout() { scene3d?.layout(); },
};
const watchWork = () => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); makeWork(); } }, { rootMargin: '500px 0px' }).observe($('.work__stage'));
dots.forEach((d) => d.addEventListener('click', () => work.select(+d.dataset.i)));
$('#w-next').addEventListener('click', () => work.next());
$('#w-prev').addEventListener('click', () => work.prev());
$('#w-watch').addEventListener('click', () => openPlayer(activeProject));
info.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { e.preventDefault(); work.next(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); work.prev(); }
});
const autoBtn = $('#w-auto'), autoLabel = $('#w-auto-label');
function syncAuto() {
  const paused = !work.playing;
  autoBtn.setAttribute('aria-pressed', String(paused));
  autoLabel.dataset.i18n = paused ? 'work.play' : 'work.pause';
  autoLabel.textContent = t(autoLabel.dataset.i18n);
}
autoBtn.addEventListener('click', () => { work.setPlaying(!work.playing); syncAuto(); });
syncAuto();

// ---------- the player: a project's video, big ----------
const player = $('#player'), pBox = $('.player__box'), pVideo = $('#player-video'), pName = $('#player-name'), pLink = $('#player-link'), pScrim = $('.player__scrim');
let lastFocus = null;
const behind = [header, $('#main'), $('#contact')];
function openPlayer(i) {
  const p = projects[i];
  if (!p || !p.video || playerOpen) return;
  playerOpen = true; lastFocus = document.activeElement;
  pName.textContent = p.name;
  pLink.hidden = !p.url; if (p.url) pLink.href = p.url;
  pVideo.poster = p.img; pVideo.src = p.video;
  player.hidden = false;
  behind.forEach((el) => { el.inert = true; });
  work.hold(true); lenis?.stop();
  pVideo.play()?.catch?.(() => {});
  if (!reduced) {
    gsap.fromTo(pScrim, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
    gsap.fromTo(pBox, { clipPath: 'inset(22% 26% 22% 26% round 28px)', y: 36, scale: 0.96 },
      { clipPath: 'inset(0% 0% 0% 0% round 0px)', y: 0, scale: 1, duration: 0.95, ease: 'expo.out', clearProps: 'clipPath,transform' });
  }
  requestAnimationFrame(() => $('.player__close').focus());
}
function closePlayer() {
  if (!playerOpen) return;
  playerOpen = false;
  const done = () => { player.hidden = true; pVideo.pause(); pVideo.removeAttribute('src'); pVideo.load(); };
  if (reduced) done();
  else {
    gsap.to(pScrim, { opacity: 0, duration: 0.45 });
    gsap.to(pBox, { clipPath: 'inset(50% 50% 50% 50% round 28px)', duration: 0.55, ease: 'expo.in', onComplete: () => { done(); gsap.set(pBox, { clearProps: 'clipPath' }); } });
  }
  behind.forEach((el) => { el.inert = false; });
  work.hold(false); lenis?.start();
  lastFocus?.focus?.({ preventScroll: true });
}
player.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closePlayer(); });
pVideo.addEventListener('click', () => { if (pVideo.paused) pVideo.play()?.catch?.(() => {}); else pVideo.pause(); });
player.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const f = $$('a, button', player).filter((el) => !el.hidden && el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (playerOpen) closePlayer();
  else if (menuOpen) { setMenu(false); menuBtn.focus(); }
});

// ---------- clients: their logos orbit him, in front and behind ----------
const orbit = $('#orbit'), orbitSlot = $('.avatar-slot--orbit');
const rings = [0, 1].map((k) => {
  const r = document.createElement('i');
  r.className = 'orbit__ring' + (k ? ' orbit__ring--b' : ''); r.setAttribute('aria-hidden', 'true');
  orbit.prepend(r); return r;
});
const orb = { a: 0, w: -0.26, boost: 0, fling: 0, hover: -1, vis: false, cx: 0, cy: 0, rx: 1, ry: 1, tilt: -0.08, drag: null, spun: false };
const brandProject = (id) => projects.findIndex((p) => p.brand === id);
const logos = clients.map((c, k) => {
  const item = document.createElement('div');
  item.className = 'logo'; item.setAttribute('role', 'listitem');
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.cursor = 'logo'; b.setAttribute('aria-label', c.name);
  b.innerHTML = `<img src="${c.logo}" alt="" draggable="false" decoding="async">`;
  b.addEventListener('click', () => {
    if (orb.spun) return;
    const i = brandProject(c.id);
    if (i < 0) return;
    work.select(i); goTo('#work', { offset: -20 });
  });
  b.addEventListener('pointerenter', () => { orb.hover = k; });
  b.addEventListener('pointerleave', () => { if (orb.hover === k) orb.hover = -1; });
  b.addEventListener('focus', () => { orb.hover = k; });
  b.addEventListener('blur', () => { if (orb.hover === k) orb.hover = -1; });
  item.append(b); orbit.append(item);
  return { c, item, w: 0, h: 0, a0: (k / clients.length) * Math.PI * 2, z: -1 };
});
function layoutOrbit() {
  const ow = orbit.clientWidth;
  const sr = orbitSlot.getBoundingClientRect(), or = orbit.getBoundingClientRect();
  const k = clamp(ow / 1300, 0.62, 1.12), A = 8600 * k * k, maxW = ow * 0.36;
  let widest = 0;
  logos.forEach((l) => {
    const r = l.c.ratio;
    l.w = Math.min(Math.sqrt(A * r), maxW); l.h = l.w / r;
    widest = Math.max(widest, l.w);
    l.item.style.width = l.w.toFixed(1) + 'px'; l.item.style.height = l.h.toFixed(1) + 'px';
  });
  orb.cx = ow / 2;
  orb.cy = sr.bottom - or.top - sr.height * 0.56;
  orb.rx = Math.max(60, Math.min(ow * 0.44, 600, ow / 2 - widest / 2 - 6));
  orb.ry = Math.max(orb.rx * 0.2, 40);
  rings.forEach((r, j) => {
    const s = j ? 1.16 : 1;
    r.style.width = (orb.rx * 2 * s).toFixed(1) + 'px'; r.style.height = (orb.ry * 2 * s).toFixed(1) + 'px';
    r.style.transform = `translate(${(orb.cx - orb.rx * s).toFixed(1)}px, ${(orb.cy - orb.ry * s).toFixed(1)}px) rotate(${orb.tilt}rad)`;
  });
}
new IntersectionObserver(([e]) => { orb.vis = e.isIntersecting; }, { rootMargin: '80px 0px' }).observe(orbit);
orbit.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  orb.drag = { x: e.clientX, y: e.clientY, a: orb.a, lx: e.clientX, lt: performance.now(), v: 0, moved: false, id: e.pointerId };
  orb.spun = false;
});
addEventListener('pointermove', (e) => {
  const d = orb.drag; if (!d) return;
  const dx = e.clientX - d.x;
  if (!d.moved && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - d.y)) { d.moved = true; orb.spun = true; orbit.setPointerCapture?.(d.id); }
  if (!d.moved) return;
  orb.a = d.a - dx / orb.rx; // the near side follows the finger
  const now = performance.now(), dtm = Math.max(8, now - d.lt);
  d.v = -((e.clientX - d.lx) / orb.rx) / (dtm / 1000); d.lx = e.clientX; d.lt = now;
}, { passive: true });
const endDrag = () => {
  const d = orb.drag; if (!d) return;
  if (d.moved) orb.fling = clamp(d.v, -6, 6);
  orb.drag = null;
  setTimeout(() => { orb.spun = false; }, 0); // the click after a spin doesn't open the project
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
gsap.ticker.add((time, dms) => {
  if (!orb.vis) return;
  const dt = Math.min(dms / 1000, 0.05);
  if (!orb.drag) {
    // scrolling spins it, hovering a logo nearly stops it
    orb.boost += (clamp(-vel * 0.02, -1.6, 1.6) - orb.boost) * (1 - Math.exp(-dt * 3));
    orb.fling *= Math.exp(-dt * 1.8);
    const base = reduced ? 0 : orb.w * (orb.hover >= 0 ? 0.1 : 1);
    orb.a += (base + orb.boost + orb.fling) * dt;
  }
  const ct = Math.cos(orb.tilt), st = Math.sin(orb.tilt);
  logos.forEach((l, k) => {
    const a = orb.a + l.a0;
    const dx = Math.cos(a) * orb.rx, dy = Math.sin(a) * orb.ry;
    const x = orb.cx + dx * ct - dy * st, y = orb.cy + dx * st + dy * ct;
    const d = Math.sin(a); // +1 = nearest to you
    const s = (0.68 + 0.32 * (d + 1) / 2) * (orb.hover === k ? 1.14 : 1);
    l.item.style.transform = `translate3d(${(x - l.w / 2).toFixed(1)}px,${(y - l.h / 2).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    const z = d > 0 ? 7 : 5; // the companion canvas sits at 6: in front of him or behind him
    if (z !== l.z) { l.z = z; l.item.style.zIndex = z; }
    l.item.style.opacity = (0.35 + 0.65 * smooth(-1, 0.25, d)).toFixed(3);
  });
});

// ---------- services + knowledge ----------
const toolGrid = $('#tool-grid');
toolGrid.innerHTML = knowledge.map((k, i) => `<li data-name="${k.name}" style="--k:${i}"><i class="ico" aria-hidden="true" style="-webkit-mask-image:url(assets/icons/${k.icon}.svg);mask-image:url(assets/icons/${k.icon}.svg)"></i><span>${k.name}</span></li>`).join('');
const tiles = $$('li', toolGrid);
// an accordion: one service open at a time, its tools light up (hovering another previews its tools)
const svcList = $('#svc'), svcRows = $$('.svc__row'), svcBtns = $$('.svc__item'), svcPanels = $$('.svc__panel');
let svcOn = 0;
const lightTools = (i) => tiles.forEach((c) => c.classList.toggle('is-hot', i >= 0 && serviceTools[i].includes(c.dataset.name)));
function setService(i) {
  svcOn = i;
  svcRows.forEach((r, j) => {
    const on = j === i;
    r.classList.toggle('is-open', on);
    svcBtns[j].setAttribute('aria-expanded', String(on));
    svcPanels[j].inert = !on;
  });
  lightTools(i);
}
svcBtns.forEach((b, i) => {
  b.addEventListener('click', () => {
    setService(svcOn === i ? -1 : i);
    // the one above folding away can lift this one under the bar: bring it back
    if (svcOn === i) setTimeout(() => { const top = b.getBoundingClientRect().top; if (top < 90) goTo(scrollY + top - 110, { duration: 0.9 }); }, 720);
  });
  if (fine) b.addEventListener('pointerenter', () => lightTools(i));
});
if (fine) svcList.addEventListener('pointerleave', () => lightTools(svcOn));
setService(0);
// "See it in": open that project on the laptop
$$('.svc__seen a').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const i = projects.findIndex((p) => p.name === a.dataset.project);
  if (i >= 0) work.select(i);
  goTo('#work', { offset: -20 });
}));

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
const mqA = $('#mq-a');
const mq = fx.marquee($('.marquee'), () => vel);
function buildMarquee() { fx.fillTrack(mqA, t('marquee')); mq.measure(); }

// ---------- interaction kit ----------
$$('[data-magnetic]').forEach((el) => fx.magnetic(el, el.classList.contains('mail') ? 0.16 : 0.3));
if (!reduced) {
  gsap.set('.reveal', { opacity: 0, y: 30 });
  ScrollTrigger.batch('.reveal', {
    start: 'top 92%', once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: 'auto' }),
  });
}

function layoutAll() {
  root.style.setProperty('--sbw', Math.max(0, innerWidth - root.clientWidth) + 'px');
  moveInd(currentLink); syncLang(); fitGiant(); buildMarquee(); layoutOrbit();
  fx.refitKinetic();
  work.layout();
  ScrollTrigger.refresh();
}
// dropdowns change the page height: re-measure the scroll triggers once they settle
let mainH = 0, rfT;
new ResizeObserver(([e]) => {
  const h = e.contentRect.height;
  if (Math.abs(h - mainH) < 1) return;
  const first = !mainH; mainH = h;
  if (first) return;
  clearTimeout(rfT); rfT = setTimeout(() => ScrollTrigger.refresh(), 300);
}).observe($('#main'));

let rz, lw = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === lw && matchMedia('(pointer: coarse)').matches) return; // just the address bar
  lw = innerWidth; clearTimeout(rz); rz = setTimeout(layoutAll, 160); });
document.fonts.ready.then(layoutAll);
layoutOrbit();
syncLang();

// ---------- language change: rebuild what JS wrote ----------
onLang(() => {
  buildTitles();
  fx.rollAll();
  fillInfo(activeProject, false);
  swapStatus(false);
  buildMarquee();
  syncAuto();
  menuLabel.textContent = t(menuLabel.dataset.i18n);
  if (sayKey) { sayText.textContent = t(sayKey); sayW = say.offsetWidth; sayH = say.offsetHeight; }
  cursor.refresh();
  requestAnimationFrame(() => { syncLang(); moveInd(currentLink); fx.refitKinetic(); ScrollTrigger.refresh(); });
});

// ---------- loader → intro ----------
const loader = $('#loader'), num = $('#loader-num');
let shown = 0, lastTick = performance.now();
(function loaderTick() {
  const now = performance.now(), dt = Math.min((now - lastTick) / 1000, 0.25); lastTick = now;
  const goal = ready ? 1 : Math.min(0.05 + loaded * 0.9, 0.96);
  shown += (goal - shown) * (1 - Math.exp(-dt * 12));
  num.textContent = Math.round(shown * 100);
  loader.style.setProperty('--p', shown.toFixed(3));
  if (ready && shown > 0.985) { start(); return; }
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
  setTimeout(watchWork, reduced ? 0 : 1900); // after the intro
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => makeWork()), 4500);
  if (reduced) { loader.remove(); terrain.intro(0); hero.intro(false); return; }
  terrain.intro(2.6);
  gsap.timeline()
    .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut', onComplete: () => loader.remove() }, 0)
    .add(() => fx.playKinetic(heroTitle), 0.5)
    .from('.nav > *', { y: -30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.06, clearProps: 'opacity,transform' }, 0.6)
    .from('.hero__kicker, .hero__lead, .hero__cta > *', { y: 26, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, clearProps: 'opacity,transform' }, 0.75)
    .add(() => hero.intro(true), 0.8)
    .from('.hero__caption, .hero__bar > *', { y: 14, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'opacity,transform' }, 1.3);
}
