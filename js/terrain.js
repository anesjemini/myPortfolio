/*
  The page background: a live topographic map drawn in thin grey lines on very dark blue.
  The land is a slow noise field. The cursor lifts a hill and lights the lines around it,
  clicks drop ripples, scrolling pans and stirs the map, each section has its own terrain,
  and wherever the avatar stands the contours ring around his feet.
  Raw WebGL (one full-screen triangle); WebGL2 when available, WebGL1 otherwise.
*/

const FRAG_BODY = /* glsl */`
uniform vec2 uRes;
uniform float uDpr, uTime, uClock, uScroll, uMouseOn, uSeed, uIntro, uDensity;
uniform vec2 uMouse, uTrail;
uniform vec3 uBody;
uniform vec4 uRip[6];
uniform vec3 uTop, uBot, uLine, uHi;

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

float land(vec2 p) {
  float t = uTime * 0.02;
  vec2 q = p + vec2(uSeed * 0.9, uSeed * 0.45);
  vec2 w = vec2(snoise(q * 0.55 + vec2(t, -t * 0.7)), snoise(q * 0.55 + vec2(-t * 0.6, t) + 5.2)) * 0.42;
  float h = 0.62 * snoise(q * 0.8 + w + vec2(t * 0.5, 0.0));
  h += 0.26 * snoise(q * 1.7 - w * 0.6 + 3.1 + vec2(0.0, t * 0.8));
  h += 0.11 * snoise(q * 3.6 + w * 0.3 - 7.7);
  return h;
}

void main() {
  vec2 px = gl_FragCoord.xy / uDpr;                 // CSS px, origin bottom-left
  vec2 p = vec2(px.x, px.y - uScroll) / 560.0;      // map units
  float h = land(p) * uIntro;

  // the cursor lifts a hill, with a softer wake behind it
  vec2 dm = px - uMouse; float m2 = dot(dm, dm);
  vec2 dw = px - uTrail; float w2 = dot(dw, dw);
  h += uMouseOn * (0.36 * exp(-m2 / 26000.0) + 0.16 * exp(-w2 / 42000.0));

  // the ground under the avatar's feet (a flattened hill: contours ring around him)
  vec2 db = (px - uBody.xy) * vec2(1.0, 2.4);
  h += uBody.z * 0.55 * exp(-dot(db, db) / 15000.0);

  // ripples from clicks and landings
  for (int i = 0; i < 6; i++) {
    vec4 r = uRip[i];
    float age = uClock - r.z;
    if (age > 0.0 && age < 3.5) {
      float d = length(px - r.xy);
      float x = d - age * 360.0;
      h += r.w * 0.3 * sin(x * 0.055) * exp(-x * x / 9000.0) * exp(-age * 1.15);
    }
  }

  // contour lines, about 1 CSS px wide; every fifth one (the index contour) a little heavier
  float v = h * uDensity;
  float fw = fwidth(v);
  float dist = abs(fract(v + 0.5) - 0.5) / max(fw, 1e-4);
  float line = 1.0 - smoothstep(0.4 * uDpr, 1.25 * uDpr, dist);
  float major = 1.0 - step(0.5, abs(mod(floor(v + 0.5), 5.0)));
  float lineM = 1.0 - smoothstep(0.7 * uDpr, 1.9 * uDpr, dist);
  float L = mix(line, lineM, major);
  L *= (1.0 - smoothstep(0.32, 0.75, fw)) * step(1e-5, fw);

  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = mix(uBot, uTop, smoothstep(0.0, 1.0, uv.y));
  col += uHi * exp(-m2 / 180000.0) * uMouseOn * 0.035;
  float near = exp(-m2 / 60000.0) * uMouseOn;
  float a = L * (mix(0.085, 0.16, major) + 0.42 * near) * smoothstep(0.0, 0.25, uIntro);
  col = mix(col, mix(uLine, uHi, near), a);
  vec2 c = uv - 0.5;
  col *= 1.0 - dot(c, c) * 0.5;
  col += (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  FRAG = vec4(col, 1.0);
}`;

const hex = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

export function initTerrain(canvas, { reduced = false } = {}) {
  const stub = { setScroll() {}, setVelocity() {}, setZone() {}, ripple() {}, setBody() {}, intro() {} };
  const opts = { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  let gl = canvas.getContext('webgl2', opts);
  const gl2 = !!gl;
  if (!gl) gl = canvas.getContext('webgl', opts);
  if (!gl) { canvas.style.background = '#05070d'; return stub; }
  if (!gl2 && !gl.getExtension('OES_standard_derivatives')) { canvas.style.background = '#05070d'; return stub; }

  const vsrc = gl2
    ? '#version 300 es\nin vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'
    : 'attribute vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
  const fsrc = (gl2
    ? '#version 300 es\nprecision highp float;\nout vec4 fragOut;\n#define FRAG fragOut\n'
    : '#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n#define FRAG gl_FragColor\n') + FRAG_BODY;
  const sh = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vsrc));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fsrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return stub; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const n of ['uRes', 'uDpr', 'uTime', 'uClock', 'uScroll', 'uMouseOn', 'uSeed', 'uIntro', 'uDensity', 'uMouse', 'uTrail', 'uBody', 'uRip', 'uTop', 'uBot', 'uLine', 'uHi']) u[n] = gl.getUniformLocation(prog, n);
  gl.uniform3fv(u.uTop, hex(0x0a1122));
  gl.uniform3fv(u.uBot, hex(0x04060c));
  gl.uniform3fv(u.uLine, hex(0x8c9ab4));
  gl.uniform3fv(u.uHi, hex(0xe6ecf8));

  // ---------- state ----------
  const st = {
    scroll: 0, vel: 0, flow: 0, clock: 0,
    mouse: { x: -9999, y: -9999 }, trail: { x: -9999, y: -9999 }, on: 0, onT: 0,
    body: { x: -9999, y: -9999, s: 0, sT: 0 },
    seed: 0, seedT: 0, intro: reduced ? 1 : 0, introFrom: 0, introDur: 0, introT: -1,
    density: 9, quality: 1, ema: 16, slow: 0,
  };
  const rips = new Float32Array(24); let ripNext = 0;
  let W = 1, H = 1, dpr = 1;

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5) * st.quality;
    canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (reduced) draw();
  }
  addEventListener('resize', resize); resize();

  if (!reduced) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      st.mouse.x = e.clientX; st.mouse.y = e.clientY;
      if (st.trail.x < -9000) { st.trail.x = e.clientX; st.trail.y = e.clientY; }
      st.onT = 1;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { st.onT = 0; });
  }

  function draw() {
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uDpr, dpr);
    gl.uniform1f(u.uTime, st.flow);
    gl.uniform1f(u.uClock, st.clock);
    gl.uniform1f(u.uScroll, st.scroll * 0.35);
    gl.uniform1f(u.uMouseOn, st.on);
    gl.uniform1f(u.uSeed, st.seed);
    gl.uniform1f(u.uIntro, st.intro);
    gl.uniform1f(u.uDensity, st.density);
    gl.uniform2f(u.uMouse, st.mouse.x, H - st.mouse.y);
    gl.uniform2f(u.uTrail, st.trail.x, H - st.trail.y);
    gl.uniform3f(u.uBody, st.body.x, H - st.body.y, st.body.s);
    gl.uniform4fv(u.uRip, rips);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05); last = now; // rAF time can precede setup time
    if (reduced) return;
    st.clock += dt;
    st.flow += dt * (1 + Math.min(Math.abs(st.vel) / 14, 3));
    st.vel *= Math.exp(-dt * 3);
    const k = (rate) => 1 - Math.exp(-dt * rate);
    st.trail.x += (st.mouse.x - st.trail.x) * k(2.2); st.trail.y += (st.mouse.y - st.trail.y) * k(2.2);
    st.on += (st.onT - st.on) * k(3);
    st.body.s += (st.body.sT - st.body.s) * k(4);
    st.seed += (st.seedT - st.seed) * k(0.9);
    if (st.introT >= 0) {
      st.introT += dt;
      const x = Math.min(1, st.introT / st.introDur);
      st.intro = st.introFrom + (1 - st.introFrom) * (1 - Math.pow(1 - x, 3));
      if (x >= 1) st.introT = -1;
    }
    // weak GPU: draw only every few frames first, then lower the resolution
    frame.n = (frame.n || 0) + 1;
    if (!st.half || frame.n % (Math.abs(st.vel) > 2 ? 2 : 4) === 1) draw();
    // keep it smooth on weak GPUs: lower the resolution if frames run long
    st.ema += ((now - (frame.prev || now)) - st.ema) * 0.05; frame.prev = now;
    if (st.ema > 19 && st.quality > 0.65) { if (++st.slow > 40 && !st.half) { st.half = true; st.slow = 0; } else if (st.slow > 40) { st.quality = Math.max(0.65, st.quality * 0.85); st.slow = 0; resize(); } }
    else st.slow = Math.max(0, st.slow - 1);
  }
  requestAnimationFrame(frame);

  return {
    setScroll(y) { st.scroll = y; if (reduced) draw(); },
    setVelocity(v) { if (Math.abs(v) > Math.abs(st.vel)) st.vel = v; },
    setZone(i) { st.seedT = i; },
    ripple(x, y, s = 1) {
      if (reduced) return;
      const o = (ripNext++ % 6) * 4;
      rips[o] = x; rips[o + 1] = H - y; rips[o + 2] = st.clock; rips[o + 3] = s;
    },
    setBody(x, y, s) { st.body.x = x; st.body.y = y; st.body.sT = s; },
    intro(dur = 2.4) { if (reduced) { st.intro = 1; return; } st.introFrom = st.intro; st.introDur = dur; st.introT = 0; },
  };
}
