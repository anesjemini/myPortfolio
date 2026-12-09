import gsap from 'gsap';

/*
  Small interaction kit used across the page:
  kinetic headlines (letters swell near the cursor), glass light, click ripples,
  magnetic buttons, tilt, text scramble, the custom lens cursor and the marquee.
*/

export const env = {
  fine: matchMedia('(hover: hover) and (pointer: fine)').matches,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const pointer = { x: -9999, y: -9999, active: false };
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY;
  pointer.active = e.pointerType !== 'touch';
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.active = false; });

let velocity = 0;
export const setVelocity = (v) => { velocity = v; };

// ---------- kinetic headlines ----------
// Each letter is a span whose width ("wdth") and weight ("wght") follow the cursor,
// a slow wave, scroll speed and a reveal value (scroll-scrubbed or played as an intro).
const recs = [];
const kio = new IntersectionObserver((entries) => entries.forEach((e) => {
  const r = recs.find((x) => x.el === e.target); if (r) r.vis = e.isIntersecting;
}), { rootMargin: '120px 0px' });

function splitInto(parent, text, out) {
  const words = text.split(' ');
  words.forEach((word, wi) => {
    const w = document.createElement('span'); w.className = 'w';
    for (const c of word) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.append(s); out.push(s); }
    parent.append(w);
    if (wi < words.length - 1) parent.append(' ');
  });
}

export function kinetic(el, lines, opts = {}) {
  let r = recs.find((x) => x.el === el);
  if (!r) {
    r = { el, vis: false, intro: 1, reveal: 1, o: { base: [100, 560], peak: [125, 900], radius: 170, wave: 1, fit: false } };
    recs.push(r); kio.observe(el);
  }
  Object.assign(r.o, opts);
  el.setAttribute('aria-label', lines.join(' '));
  const box = document.createElement('span'); box.className = 'kin'; box.setAttribute('aria-hidden', 'true');
  const chars = [];
  r.lines = lines.map((line) => { const l = document.createElement('span'); l.className = 'line'; splitInto(l, line, chars); box.append(l); return l; });
  el.replaceChildren(box);
  r.chars = chars;
  const [w0, g0] = r.o.base;
  r.st = chars.map(() => ({ w: w0, g: g0, o: 1, cx: 0, cy: 0, lw: -1, lg: -1, lo: -1 }));
  r.measured = false;
  fit(r);
  return r;
}

function fit(r) {
  if (!r.o.fit) return;
  r.el.style.fontSize = '';
  if (innerWidth <= 720) return;
  const avail = r.el.clientWidth;
  const widest = Math.max(...r.lines.map((l) => l.offsetWidth));
  if (widest > avail * 0.96) {
    const fs = parseFloat(getComputedStyle(r.el).fontSize);
    r.el.style.fontSize = (fs * (avail * 0.96) / widest).toFixed(1) + 'px';
  }
}

function measure(r) {
  const b = r.el.getBoundingClientRect();
  r.chars.forEach((c, i) => {
    const q = c.getBoundingClientRect();
    r.st[i].cx = q.left + q.width / 2 - b.left; r.st[i].cy = q.top + q.height / 2 - b.top;
  });
  r.measured = true;
}

export function refitKinetic() { recs.forEach((r) => { fit(r); r.measured = false; }); }
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refitKinetic, 120); });

// play the letters in (intro / after a language switch)
export function playKinetic(el, { delay = 0, duration = 1.3 } = {}) {
  const r = recs.find((x) => x.el === el); if (!r) return;
  if (env.reduced) { r.intro = 1; return; }
  r.intro = 0;
  gsap.to(r, { intro: 1, delay, duration, ease: 'power2.out', overwrite: true, onComplete: () => { r.measured = false; } });
}
export function playVisibleKinetic() { recs.forEach((r) => { if (r.vis) playKinetic(r.el, { duration: 1 }); }); }

// tie the letters' reveal to scroll position
export function scrubKinetic(el, ScrollTrigger) {
  const r = recs.find((x) => x.el === el); if (!r || env.reduced) return;
  r.reveal = 0;
  ScrollTrigger.create({ trigger: el, start: 'top 96%', end: 'top 58%', scrub: 0.6, onUpdate: (s) => { r.reveal = s.progress; } });
}

gsap.ticker.add((time) => {
  if (!recs.length) return;
  const squash = env.reduced ? 0 : clamp(Math.abs(velocity) / 45, 0, 0.55);
  for (const r of recs) {
    if (!r.vis) continue;
    if (!r.measured) measure(r);
    const b = r.el.getBoundingClientRect();
    const { base, peak, radius, wave } = r.o, n = r.chars.length;
    const near = pointer.active && env.fine && !env.reduced && pointer.y > b.top - radius && pointer.y < b.bottom + radius;
    const shown = Math.min(r.reveal, r.intro);
    for (let i = 0; i < n; i++) {
      const s = r.st[i];
      const rv = clamp(shown * 1.7 - (n > 1 ? i / (n - 1) : 0) * 0.7, 0, 1);
      let k = 0;
      if (near) { const dx = pointer.x - b.left - s.cx, dy = pointer.y - b.top - s.cy; k = Math.exp(-(dx * dx + dy * dy) / (radius * radius)); }
      if (wave && !env.reduced) k = Math.max(k, Math.pow(Math.max(0, Math.sin(time * 0.9 - i * 0.16)), 10) * 0.6 * wave);
      k -= squash;
      const tw = 75 + (base[0] + (peak[0] - base[0]) * k - 75) * rv;
      const tg = 200 + (base[1] + (peak[1] - base[1]) * k - 200) * rv;
      const e = rv < 1 ? 0.3 : 0.16;
      s.w += (clamp(tw, 75, 125) - s.w) * e; s.g += (clamp(tg, 200, 900) - s.g) * e;
      s.o += (0.06 + 0.94 * rv - s.o) * 0.3;
      const ch = r.chars[i];
      if (Math.abs(s.w - s.lw) > 0.25 || Math.abs(s.g - s.lg) > 1.5) {
        ch.style.fontVariationSettings = `"wdth" ${s.w.toFixed(1)}, "wght" ${Math.round(s.g)}`; s.lw = s.w; s.lg = s.g;
      }
      if (Math.abs(s.o - s.lo) > 0.01) { ch.style.opacity = s.o > 0.995 ? '' : s.o.toFixed(2); s.lo = s.o; }
    }
  }
});

// ---------- glass: light that follows the cursor, click ripples ----------
const glassSet = new Set();
const gio = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) glassSet.add(e.target);
  else { glassSet.delete(e.target); e.target.style.setProperty('--lit', 0); e.target._lit = 0; }
}), { rootMargin: '60px' });
export function glassify(root = document) {
  root.querySelectorAll('.glass').forEach((el) => { if (!el._glass) { el._glass = true; gio.observe(el); } });
}
let gq = false;
const glassTick = () => {
  gq = false;
  if (!env.fine) return;
  const reads = [];
  for (const el of glassSet) reads.push([el, el.getBoundingClientRect()]);
  for (const [el, r] of reads) {
    const dx = Math.max(r.left - pointer.x, 0, pointer.x - r.right), dy = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom);
    const lit = pointer.active ? clamp(1 - Math.hypot(dx, dy) / 170, 0, 1) : 0;
    if (lit > 0 || el._lit > 0) {
      el.style.setProperty('--mx', (pointer.x - r.left).toFixed(0) + 'px');
      el.style.setProperty('--my', (pointer.y - r.top).toFixed(0) + 'px');
      el.style.setProperty('--lit', lit.toFixed(2));
      el._lit = lit;
    }
  }
};
const queueGlass = () => { if (!gq) { gq = true; requestAnimationFrame(glassTick); } };
addEventListener('pointermove', queueGlass, { passive: true });
addEventListener('scroll', queueGlass, { passive: true });

export function ripples() {
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.glass'); if (!g || env.reduced) return;
    const r = g.getBoundingClientRect();
    let box = g.querySelector(':scope > .ripple-box');
    if (!box) { box = document.createElement('span'); box.className = 'ripple-box'; box.setAttribute('aria-hidden', 'true'); g.append(box); }
    const s = document.createElement('span'); s.className = 'ripple';
    const size = Math.max(r.width, r.height) * 2.4;
    s.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${size}px;height:${size}px`;
    box.append(s); s.addEventListener('animationend', () => s.remove());
  });
}

// ---------- magnetic + tilt ----------
export function magnetic(el, strength = 0.3) {
  if (!env.fine || env.reduced) return;
  const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    const cx = r.left - gsap.getProperty(el, 'x') + r.width / 2, cy = r.top - gsap.getProperty(el, 'y') + r.height / 2;
    xTo((e.clientX - cx) * strength); yTo((e.clientY - cy) * strength);
  });
  el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
}

export function tilt(el, max = 6) {
  if (!env.fine || env.reduced) return;
  gsap.set(el, { transformPerspective: 900 });
  const rx = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
  const ry = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    rx(-((e.clientY - r.top) / r.height - 0.5) * max); ry(((e.clientX - r.left) / r.width - 0.5) * max);
  });
  el.addEventListener('pointerleave', () => { rx(0); ry(0); });
}

// ---------- text scramble ----------
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=?';
export function scramble(el, text, { duration = 0.75 } = {}) {
  if (env.reduced) { el.textContent = text; return; }
  const from = el.textContent, len = Math.max(from.length, text.length), id = Symbol('s');
  el._scr = id;
  const t0 = performance.now();
  const step = (now) => {
    if (el._scr !== id) return;
    const p = Math.min(1, (now - t0) / (duration * 1000));
    let out = '';
    for (let i = 0; i < len; i++) {
      const at = p * (len + 5) - i;
      if (at >= 5 || text[i] === ' ') out += text[i] ?? '';
      else if (at > 0) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      else out += from[i] ?? '';
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(step); else el.textContent = text;
  };
  requestAnimationFrame(step);
}

// ---------- custom cursor: a small glass lens ----------
function liquidLens() {
  const S = 88, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), img = g.createImageData(S, S), R = S / 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + 0.5 - R) / R, dy = (y + 0.5 - R) / R, r = Math.hypot(dx, dy);
    let ox = 0, oy = 0;
    if (r < 1) { const m = 0.2 * (1 - r * r) + 0.5 * Math.pow(r, 6); ox = -dx * m; oy = -dy * m; }
    const i = (y * S + x) * 4;
    img.data[i] = 128 + ox * 127; img.data[i + 1] = 128 + oy * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  document.getElementById('lens-map')?.setAttribute('href', c.toDataURL());
}

export function initCursor(label) {
  const off = { set() {}, refresh() {} };
  const root = document.querySelector('.cursor');
  if (!env.fine || env.reduced || !root) return off;
  const lens = root.querySelector('.cursor__lens'), dot = root.querySelector('.cursor__dot');
  const lab = root.querySelector('.cursor__label'), labIn = lab.firstElementChild;
  document.documentElement.classList.add('has-cursor');
  if (navigator.userAgentData?.brands?.some((b) => /Chromium/i.test(b.brand))) { liquidLens(); document.documentElement.classList.add('liquid'); }

  let x = -200, y = -200, lx = -200, ly = -200, s = 0.46, down = false, over = null;
  const ext = {};
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('is-on')) { lx = x; ly = y; root.classList.add('is-on'); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => root.classList.remove('is-on'));
  addEventListener('pointerdown', () => { down = true; });
  addEventListener('pointerup', () => { down = false; });
  document.addEventListener('pointerover', (e) => {
    const o = e.target.closest?.('a, button, [data-cursor]') || null;
    if (o !== over) { over = o; refresh(); }
  });
  function refresh() {
    const extLabel = ext.work || ext.avatar || null;
    const key = over?.dataset?.cursor;
    const text = extLabel || (key ? label('cursor.' + key) : '');
    if (labIn.textContent !== text) labIn.textContent = text;
    root.classList.toggle('has-label', !!text);
    root.classList.toggle('is-hover', !!(over || extLabel));
  }
  gsap.ticker.add(() => {
    lx += (x - lx) * 0.22; ly += (y - ly) * 0.22;
    const hasLabel = root.classList.contains('has-label'), hover = root.classList.contains('is-hover');
    s += ((down ? 0.78 : hasLabel ? 1.12 : hover ? 0.9 : 0.46) - s) * 0.18;
    dot.style.transform = `translate3d(${x}px,${y}px,0)`;
    lens.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    lab.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`;
  });
  return { set(src, text) { ext[src] = text || null; refresh(); }, refresh };
}

// ---------- marquee: two bands, speed and lean follow scroll ----------
export function fillTrack(track, words) {
  track.textContent = '';
  const add = () => words.forEach((w) => {
    const s = document.createElement('span'); s.textContent = w; track.append(s);
    const i = document.createElement('i'); i.className = 'mq-star'; track.append(i);
  });
  let guard = 0;
  do { add(); guard++; } while (track.scrollWidth < innerWidth * 1.25 && guard < 12);
  const n = track.children.length;
  for (let k = 0; k < n; k++) track.append(track.children[k].cloneNode(true));
}

export function marquee(root, getVel) {
  const st = [...root.querySelectorAll('.marquee__track')].map((el, i) => ({ el, x: 0, dir: i % 2 ? 1 : -1, half: 1 }));
  let vis = false, sign = 1;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(root);
  gsap.ticker.add((time, dms) => {
    if (!vis || env.reduced) return;
    const dt = Math.min(dms / 1000, 0.05), v = getVel();
    if (Math.abs(v) > 0.5) sign = Math.sign(v);
    const sk = clamp(-v * 0.3, -9, 9);
    for (const s of st) {
      s.x += (34 + Math.min(Math.abs(v) * 18, 1400)) * s.dir * sign * dt;
      if (s.x <= -s.half) s.x += s.half;
      if (s.x > 0) s.x -= s.half;
      s.el.style.transform = `translate3d(${s.x.toFixed(1)}px,0,0) skewX(${sk.toFixed(2)}deg)`;
    }
  });
  return { measure() { st.forEach((s) => { s.half = s.el.scrollWidth / 2 || 1; s.x = -s.half * 0.3; }); } };
}
