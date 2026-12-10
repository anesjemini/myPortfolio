import gsap from 'gsap';

/*
  Small interaction kit used across the page:
  headlines whose words rise into place, magnetic buttons, tilt, text scramble,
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

// ---------- headlines ----------
// Words rise out of their line once, with transforms only. (Animating the variable font per
// letter re-lays-out the page every frame: 700 ms a frame on a phone.)
const recs = [];
const kio = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting && !e.target._hold) e.target.classList.add('is-in'); }), { rootMargin: '0px 0px -12% 0px' });

export function kinetic(el, lines, { fit: doFit = false, hold = false } = {}) {
  let r = recs.find((x) => x.el === el);
  if (!r) { r = { el, doFit }; recs.push(r); el._hold = hold; if (env.reduced) el.classList.add('is-in'); else kio.observe(el); }
  el.setAttribute('aria-label', lines.join(' '));
  const box = document.createElement('span'); box.className = 'kin'; box.setAttribute('aria-hidden', 'true');
  let k = 0;
  r.lines = lines.map((line) => {
    const l = document.createElement('span'); l.className = 'line';
    line.split(' ').forEach((word, i) => {
      if (i) l.append(' ');
      const w = document.createElement('span'); w.className = 'w';
      const s = document.createElement('span'); s.textContent = word; s.style.setProperty('--k', k++);
      w.append(s); l.append(w);
    });
    box.append(l); return l;
  });
  el.replaceChildren(box);
  fit(r);
  return r;
}
function fit(r) {
  if (!r.doFit) return;
  r.el.style.fontSize = '';
  const avail = r.el.clientWidth, widest = Math.max(...r.lines.map((l) => l.scrollWidth));
  if (widest > avail) r.el.style.fontSize = (parseFloat(getComputedStyle(r.el).fontSize) * avail * 0.985 / widest).toFixed(1) + 'px';
}
export function refitKinetic() { recs.forEach(fit); }
export function playKinetic(el) { el._hold = false; el.classList.add('is-in'); }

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
