import gsap from 'gsap';

/*
  Small interaction kit used across the page:
  kinetic headlines (letters swell near the cursor), magnetic buttons, tilt, text scramble,
  the cursor, rolling letters, buttons that fill from the pointer, and the marquee.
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
  r.chars = chars;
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
  // measure at the resting width, a little swollen: letters may be mid-animation
  const keep = r.chars.map((c) => c.style.fontVariationSettings);
  r.chars.forEach((c) => { c.style.fontVariationSettings = `"wdth" ${r.o.base[0] + 3}, "wght" ${r.o.base[1] + 120}`; });
  const widest = Math.max(...r.lines.map((l) => l.offsetWidth));
  r.chars.forEach((c, i) => { c.style.fontVariationSettings = keep[i]; });
  if (widest > avail * (r.o.room || 0.96)) {
    const fs = parseFloat(getComputedStyle(r.el).fontSize);
    r.el.style.fontSize = (fs * (avail * (r.o.room || 0.96)) / widest).toFixed(1) + 'px';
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

// ---------- cursor: a dot, and a ring that trails it and stretches with speed ----------
export function initCursor(label) {
  const off = { set() {}, refresh() {} };
  const root = document.querySelector('.cursor');
  if (!env.fine || env.reduced || !root) return off;
  const ring = root.querySelector('.cursor__ring'), dot = root.querySelector('.cursor__dot');
  const lab = root.querySelector('.cursor__label'), labIn = lab.firstElementChild;
  document.documentElement.classList.add('has-cursor');

  let x = -200, y = -200, lx = -200, ly = -200, s = 1, st = 0, ang = 0, down = false, over = null;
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
    const extLabel = ext.work || ext.orbit || ext.avatar || null;
    const key = over?.dataset?.cursor;
    const text = extLabel || (key ? label('cursor.' + key) : '');
    if (labIn.textContent !== text) labIn.textContent = text;
    root.classList.toggle('has-label', !!text);
    root.classList.toggle('is-hover', !!(over || extLabel));
  }
  gsap.ticker.add(() => {
    const px = lx, py = ly;
    lx += (x - lx) * 0.2; ly += (y - ly) * 0.2;
    const vx = lx - px, vy = ly - py, sp = Math.hypot(vx, vy);
    if (sp > 0.4) ang = Math.atan2(vy, vx);
    st += (Math.min(sp / 26, 0.65) - st) * 0.25;
    const hasLabel = root.classList.contains('has-label'), hover = root.classList.contains('is-hover');
    s += ((hasLabel ? 0.4 : down ? 0.7 : hover ? 1.75 : 1) - s) * 0.18;
    dot.style.transform = `translate3d(${x}px,${y}px,0) scale(${hover ? 0.5 : 1})`;
    ring.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) rotate(${ang.toFixed(3)}rad) scale(${(s * (1 + st)).toFixed(3)},${(s * (1 - st * 0.45)).toFixed(3)})`;
    lab.style.transform = `translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0)`;
  });
  return { set(src, text) { ext[src] = text || null; refresh(); }, refresh };
}

// ---------- letters that roll up on hover (a copy rides below each letter) ----------
const esc = (c) => c.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
export function roll(el) {
  const text = el.textContent.replace(/\s+/g, ' ').trim();
  if (!text || (el._roll === text && el.querySelector('.roll'))) return;
  el._roll = text;
  const chars = [...text].map((c, i) => `<span style="--i:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
  el.innerHTML = `<span class="sr-only">${esc(text)}</span><span class="roll" aria-hidden="true">${chars}</span>`;
}
export function rollAll(root = document) { root.querySelectorAll('[data-roll]').forEach(roll); }

// ---------- buttons fill from the side the pointer comes in ----------
export function hoverFill(root = document) {
  root.querySelectorAll('.btn').forEach((b) => {
    if (b._fill) return; b._fill = true;
    const at = (e) => { const r = b.getBoundingClientRect(); b.style.setProperty('--hx', `${e.clientX - r.left}px`); b.style.setProperty('--hy', `${e.clientY - r.top}px`); };
    b.addEventListener('pointerenter', at); b.addEventListener('pointerleave', at);
  });
}

// ---------- marquee: speed and lean follow scroll ----------
export function fillTrack(track, words) {
  track.textContent = '';
  const add = () => words.forEach((w) => {
    const s = document.createElement('span'); s.textContent = w; track.append(s);
    const i = document.createElement('i'); i.className = 'mq-sep'; track.append(i);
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
