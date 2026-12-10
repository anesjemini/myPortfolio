import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createLaptop, LAP, shadowTexture } from './laptop.js';

/*
  Work: a real-looking laptop floats above a film strip of the projects, and the strip drifts to
  the right on its own, slowing for a moment under the laptop. Whichever card is under the laptop
  is delivered into its screen: the picture lifts off the card as points of light and lands on the
  display cell by cell, then the screen plays a short recording of the real site.
  Drag or swipe the strip (it bends with speed), click a card to bring it over, click the screen
  to watch the video large. Cards stay grey until they are in focus.
*/

const CARD_VS = /* glsl */`
  uniform float uBend, uHalfW;
  varying vec2 vUv; varying float vNx;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float nx = clamp(wp.x / uHalfW, -1.6, 1.6);
    wp.z -= abs(uBend) * nx * nx * uHalfW * 0.22;
    wp.x -= (wp.y - modelMatrix[3].y) * uBend * 0.14;
    vNx = nx;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;
const CARD_FS = /* glsl */`
  uniform sampler2D uMap;
  uniform float uHas, uFocus, uHover, uScan, uRadius, uAppear;
  uniform vec4 uCrop;
  uniform vec2 uSize;
  varying vec2 vUv; varying float vNx;
  float sdRR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float d = sdRR(p, uSize * 0.5, uRadius);
    float aa = fwidth(d) * 1.2;
    float mask = 1.0 - smoothstep(-aa, aa, d);
    vec3 c = uHas > 0.5 ? texture2D(uMap, vUv * uCrop.xy + uCrop.zw).rgb : vec3(0.03, 0.04, 0.07);
    float lit = max(uFocus, uHover);
    float g = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(g) * vec3(0.84, 0.89, 1.0) * 0.55, c, lit);
    if (uScan >= 0.0) {
      // a line of light sweeps the card as its pixels leave, in step with the particles
      float x = vUv.x * 0.25 + 0.175;
      c += vec3(0.5, 0.58, 0.8) * exp(-pow((uScan - x) * 16.0, 2.0)) * 0.7;
      c *= mix(1.0, 0.5, smoothstep(x - 0.02, x + 0.2, uScan) * (1.0 - smoothstep(0.95, 1.15, uScan)));
    }
    float rim = 1.0 - smoothstep(0.0, aa * 2.0, abs(d + aa * 1.5));
    c = mix(c, vec3(0.92, 0.94, 0.98), rim * (0.14 + 0.5 * lit));
    float fade = 1.0 - smoothstep(0.78, 1.02, abs(vNx));
    gl_FragColor = vec4(c, mask * fade * uAppear);
    #include <colorspace_fragment>
  }`;
const PT_VS = /* glsl */`
  attribute vec2 aCell;
  attribute vec4 aRnd;
  uniform sampler2D uMap;
  uniform vec4 uCrop;
  uniform float uHas, uT, uTime, uPx, uSpread;
  uniform mat4 uFrom, uTo;
  uniform vec2 uToSize, uGrid;
  varying vec3 vCol; varying float vA;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float d = hash(floor(aCell * uGrid)) * 0.35 + aCell.x * 0.25;   // same timing as the screen cells
    float p = clamp((uT - d) / 0.5, 0.0, 1.0);
    float e = p < 0.5 ? 4.0 * p * p * p : 1.0 - pow(-2.0 * p + 2.0, 3.0) * 0.5;
    vec3 a = (uFrom * vec4(aCell - 0.5, 0.0, 1.0)).xyz;
    vec3 b = (uTo * vec4((aCell - 0.5) * uToSize, 0.0, 1.0)).xyz;
    vec3 mid = mix(a, b, 0.5) + vec3((aRnd.x - 0.5) * 1.3, 0.35 + aRnd.y * 0.9, 0.7 + aRnd.z * 0.9) * uSpread;
    vec3 pos = mix(mix(a, mid, e), mix(mid, b, e), e);
    float s = sin(p * 3.14159);
    pos += s * uSpread * 0.09 * vec3(sin(uTime * 3.1 + aRnd.w * 40.0), cos(uTime * 2.7 + aRnd.x * 37.0), 0.0);
    vec4 mv = viewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPx * (1.0 + s * (0.5 + aRnd.y * 1.7)) / -mv.z;
    vCol = uHas > 0.5 ? texture2D(uMap, aCell * uCrop.xy + uCrop.zw).rgb : vec3(0.6);
    vA = step(0.0001, p) * step(p, 0.9999) * (0.7 + 0.3 * s);
  }`;
const PT_FS = /* glsl */`
  varying vec3 vCol; varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.15, r) * vA;
    a *= smoothstep(0.004, 0.06, dot(vCol, vec3(0.33)));
    if (a < 0.01) discard;
    gl_FragColor = vec4(vCol * 1.15 + 0.02, a);
    #include <colorspace_fragment>
  }`;

const ease = (x) => 1 - Math.pow(1 - x, 3);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function initWork({ canvas, section, laptopBox, stripBox, projects, onFocus, onHover, onOpen, reduced = false }) {
  const small = matchMedia('(max-width: 720px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 1.4));
  renderer.debug.checkShaderErrors = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  scene.add(new THREE.HemisphereLight(0xc9d4f0, 0x05070c, 0.6));
  const key = new THREE.DirectionalLight(0xf3f6ff, 2.0); key.position.set(4, 6, 8); scene.add(key);
  const rimL = new THREE.DirectionalLight(0x8aa0ff, 2.6); rimL.position.set(-6, 3, -5); scene.add(rimL);

  // a long lens: the z=0 plane maps linearly onto the canvas, so DOM boxes place the 3D objects
  const FOV = 22, CAM_D = 14;
  const camera = new THREE.PerspectiveCamera(FOV, 1, CAM_D - 7, CAM_D + 7);
  camera.position.set(0, 0, CAM_D);
  let cw = 1, ch = 1, wpp = 0.01, halfW = 1;

  // ---------- laptop ----------
  const OPEN = 1.89, PITCH = 0.3, YAW = 0.22;
  const lap = createLaptop({ legends: true });
  const holder = new THREE.Group(), spin = new THREE.Group();
  holder.add(spin); spin.add(lap.group); scene.add(holder);
  lap.setLid(OPEN);
  const c0 = new THREE.Box3().setFromObject(lap.group).getCenter(new THREE.Vector3());
  lap.group.position.copy(c0).negate();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(LAP.W * 1.55, LAP.D * 1.7).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.75 }));
  shadow.position.set(0, -c0.y - 0.045, -c0.z * 0.4); spin.add(shadow);
  spin.rotation.set(PITCH, YAW, 0, 'YXZ');
  const fitBox = new THREE.Box3(), fitSize = new THREE.Vector3();
  const scr = lap.screenMat.uniforms;
  scr.uPower.value = reduced ? 1 : 0;

  // ---------- pictures and videos ----------
  const loader = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const SCREEN_ASPECT = LAP.SW / LAP.SH;
  const crops = projects.map(() => ({ card: new THREE.Vector4(1, 1, 0, 0), screen: new THREE.Vector4(1, 1, 0, 0), video: new THREE.Vector4(1, 1, 0, 0) }));
  const cover = (w, h, aspect, out) => {
    const ia = w / h;
    if (ia > aspect) { const s = aspect / ia; out.set(s, 1, (1 - s) / 2, 0); } else { const s = ia / aspect; out.set(1, s, 0, 1 - s); }
  };
  let shown = -1, transfer = null, cards = [];
  const textures = projects.map((p, i) => loader.load(p.img, (t) => {
    cover(t.image.width, t.image.height, 1.6, crops[i].card); cover(t.image.width, t.image.height, SCREEN_ASPECT, crops[i].screen);
    cards.forEach((c) => { if (c.userData.p === i) c.material.uniforms.uHas.value = 1; });
    if (shown === i && scr.uA.value === t) { scr.uHasA.value = 1; scr.uCropA.value.copy(crops[i].screen); }
    if (transfer && transfer.to === i) { scr.uHasB.value = 1; scr.uCropB.value.copy(crops[i].screen); pts.uHas.value = 1; pts.uCrop.value.copy(crops[i].card); }
  }));
  textures.forEach((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); });

  // one <video> per project, made when first needed; only the one on the screen plays
  const vids = [], vtex = [];
  function video(i) {
    if (!projects[i].video) return null;
    if (vids[i]) return vids[i];
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.addEventListener('loadedmetadata', () => cover(v.videoWidth, v.videoHeight, SCREEN_ASPECT, crops[i].video));
    v.addEventListener('playing', () => { if (shown === i && !transfer) showVideo(i); });
    v.src = projects[i].video;
    vids[i] = v;
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; vtex[i] = t;
    return v;
  }
  let playing = true; // motion on (the pause button turns it off)
  function showVideo(i) {
    if (!vtex[i] || vids[i].readyState < 2) return;
    vtex[i].needsUpdate = true;
    scr.uA.value = vtex[i]; scr.uHasA.value = 1; scr.uCropA.value.copy(crops[i].video);
  }
  function syncVideo() {
    vids.forEach((v, i) => { if (v && i !== shown && !v.paused) v.pause(); });
    const v = shown >= 0 ? vids[shown] : null;
    if (!v) return;
    if (visible && playing && !transfer && !reduced && !held) { const pr = v.play(); pr?.catch?.(() => {}); }
    else if (!v.paused) v.pause();
  }

  // ---------- the film strip ----------
  const strip = new THREE.Group(); scene.add(strip);
  const cardGeo = new THREE.PlaneGeometry(1, 1, 24, 1);
  let cardH = 1, cardW = 1.6, pitch = 1.8, focusX = 0, stripY = 0;
  function buildCards(n) {
    cards.forEach((c) => { strip.remove(c); c.material.dispose(); });
    cards = Array.from({ length: n }, (_, j) => {
      const p = j % projects.length;
      const m = new THREE.Mesh(cardGeo, new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: textures[p] }, uHas: { value: textures[p].image ? 1 : 0 }, uCrop: { value: crops[p].card },
          uFocus: { value: 0 }, uHover: { value: 0 }, uScan: { value: -1 }, uRadius: { value: 0.035 }, uAppear: { value: reduced ? 1 : 0 },
          uSize: { value: new THREE.Vector2(1.6, 1) }, uBend: { value: 0 }, uHalfW: { value: 1 },
        },
        vertexShader: CARD_VS, fragmentShader: CARD_FS, transparent: true, depthWrite: false,
      }));
      m.userData = { j, p, focus: 0, hover: 0, x: 0 };
      strip.add(m);
      return m;
    });
  }

  // ---------- particles that carry a picture into the screen ----------
  const [GX, GY] = LAP.GRID, N = GX * GY;
  const pGeo = new THREE.BufferGeometry();
  const aCell = new Float32Array(N * 2), aRnd = new Float32Array(N * 4);
  for (let y = 0, i = 0; y < GY; y++) for (let x = 0; x < GX; x++, i++) {
    aCell[i * 2] = (x + 0.5) / GX; aCell[i * 2 + 1] = (y + 0.5) / GY;
    for (let k = 0; k < 4; k++) aRnd[i * 4 + k] = Math.random();
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  pGeo.setAttribute('aCell', new THREE.BufferAttribute(aCell, 2));
  pGeo.setAttribute('aRnd', new THREE.BufferAttribute(aRnd, 4));
  const pts = {
    uMap: { value: null }, uCrop: { value: new THREE.Vector4(1, 1, 0, 0) }, uHas: { value: 0 }, uT: { value: 0 }, uTime: { value: 0 },
    uPx: { value: 1 }, uSpread: { value: 1 }, uFrom: { value: new THREE.Matrix4() }, uTo: { value: new THREE.Matrix4() },
    uToSize: { value: new THREE.Vector2(LAP.SW, LAP.SH) }, uGrid: { value: new THREE.Vector2(GX, GY) },
  };
  const points = new THREE.Points(pGeo, new THREE.ShaderMaterial({
    uniforms: pts, vertexShader: PT_VS, fragmentShader: PT_FS,
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.NormalBlending,
  }));
  points.frustumCulled = false; points.visible = false; points.renderOrder = 10; scene.add(points);

  // ---------- layout from the DOM boxes ----------
  const toWorld = (px, py, out = new THREE.Vector3()) => out.set((px - cw / 2) * wpp, (ch / 2 - py) * wpp, 0);
  let lapScale = 1;
  const lapBase = new THREE.Vector3();
  function layout() {
    cw = canvas.clientWidth; ch = canvas.clientHeight;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch; camera.updateProjectionMatrix();
    wpp = (2 * CAM_D * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / ch;
    halfW = (cw * wpp) / 2;
    const cr = canvas.getBoundingClientRect();
    const lb = laptopBox.getBoundingClientRect(), sb = stripBox.getBoundingClientRect();
    // laptop: fit its turned, opened bounding box into the box
    const lid = lap.lidPivot.rotation.x;
    lap.setLid(OPEN);
    holder.scale.setScalar(1); spin.rotation.set(PITCH, YAW, 0, 'YXZ'); holder.updateMatrixWorld(true);
    fitBox.setFromObject(lap.group).getSize(fitSize);
    lap.lidPivot.rotation.x = lid;
    lapScale = Math.min((lb.width * wpp) / fitSize.x, (lb.height * wpp) / fitSize.y) * 0.96;
    holder.scale.setScalar(lapScale);
    toWorld(lb.left - cr.left + lb.width / 2, lb.top - cr.top + lb.height / 2, lapBase);
    holder.position.copy(lapBase);
    // strip
    cardH = sb.height * 0.72 * wpp; cardW = cardH * 1.6; pitch = cardW * 1.13;
    stripY = toWorld(0, sb.top - cr.top + sb.height / 2).y;
    focusX = lapBase.x;
    const need = Math.max(2, Math.ceil((2 * halfW + 3 * pitch) / (projects.length * pitch)));
    if (cards.length !== need * projects.length) buildCards(need * projects.length);
    cards.forEach((c) => { c.material.uniforms.uHalfW.value = halfW; });
    // particles: about one screen cell each
    const cell = (LAP.SW * lapScale) / GX;
    pts.uPx.value = cell * (ch * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) * 1.7;
    pts.uSpread.value = Math.abs(stripY - lapBase.y) * 0.55 + cardH * 0.3;
  }
  new ResizeObserver(() => layout()).observe(canvas);

  // ---------- state ----------
  let offset = 0, fling = 0, glide = null, dragging = false, idle = 9, driftOn = 0, hovered = null, overScreen = false, held = false;
  let focusCard = null, focusP = 0, introT = reduced ? 9 : -1, lastOffset = 0, speed = 0;
  if (reduced) playing = false;
  const DRIFT = () => pitch / 3.2; // ≈ 5.7 s per project, with the slow-down under the laptop

  function startTransfer(p, card, quick) {
    if (transfer) finishTransfer();
    if (p === shown) return;
    const t = textures[p];
    scr.uB.value = t; scr.uHasB.value = t.image ? 1 : 0; scr.uCropB.value.copy(crops[p].screen); scr.uT.value = 0;
    transfer = { to: p, t: 0, quick: quick || reduced, card };
    if (!transfer.quick) {
      pts.uMap.value = t; pts.uHas.value = t.image ? 1 : 0; pts.uCrop.value.copy(crops[p].card); pts.uT.value = 0;
      points.visible = true;
    }
    const v = video(p);
    if (v) { v.pause(); if (v.readyState >= 1) v.currentTime = projects[p].posterAt || 0; else v.addEventListener("loadedmetadata", () => { if (shown !== p || v.paused) v.currentTime = projects[p].posterAt || 0; }, { once: true }); }
    syncVideo();
  }
  function finishTransfer() {
    const tr = transfer;
    shown = tr.to;
    scr.uA.value = scr.uB.value; scr.uHasA.value = scr.uHasB.value; scr.uCropA.value.copy(scr.uCropB.value); scr.uT.value = 0;
    if (tr.card) tr.card.material.uniforms.uScan.value = -1;
    points.visible = false; transfer = null;
    syncVideo(); // its 'playing' event swaps the picture for the video
    if (vids[shown] && !vids[shown].paused) showVideo(shown);
  }
  function glideTo(card) { glide = offset + (focusX - card.userData.x); idle = 0; }
  // where card j sits on the loop right now (the strip wraps around the laptop)
  function placeX(j) {
    const L = cards.length * pitch, x = focusX - j * pitch + offset;
    return ((((x - focusX + L / 2) % L) + L) % L) - L / 2 + focusX;
  }
  const snapTo = (k) => { glide = k * pitch; idle = 0; };

  // ---------- input ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...cards, lap.screen], false);
    return hits[0]?.object || null;
  }
  const screenAction = () => (shown < 0 ? null : projects[shown].video ? 'watch' : projects[shown].url ? 'visit' : null);
  let down = null;
  const mouse = { x: 0.5, y: 0.5, in: false };
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, off: offset, lx: e.clientX, lt: performance.now(), v: 0 };
    glide = null; idle = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = section.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.height; mouse.in = e.pointerType !== 'touch';
    if (down) {
      const dx = e.clientX - down.x;
      if (!dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - down.y)) {
        dragging = true; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('is-dragging');
      }
      if (dragging) {
        offset = down.off + dx * wpp;
        const now = performance.now(), dtm = Math.max(8, now - down.lt);
        down.v = ((e.clientX - down.lx) * wpp) / (dtm / 1000); down.lx = e.clientX; down.lt = now;
        idle = 0;
      }
    }
    const hit = dragging ? null : pick(e.clientX, e.clientY);
    const card = hit && hit !== lap.screen ? hit : null;
    const onScr = hit === lap.screen && !!screenAction();
    if (card !== hovered || onScr !== overScreen) {
      hovered = card; overScreen = onScr;
      canvas.style.cursor = card || onScr ? 'pointer' : '';
      onHover?.(card ? 'view' : onScr ? screenAction() : 'drag');
    }
  });
  const release = (e) => {
    if (!down) return;
    if (dragging) { fling = clamp(down.v, -pitch * 8, pitch * 8); dragging = false; canvas.classList.remove('is-dragging'); }
    else if (e && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) {
      const hit = pick(e.clientX, e.clientY);
      if (hit === lap.screen) {
        const act = screenAction();
        if (act === 'watch') onOpen?.(shown);
        else if (act === 'visit') window.open(projects[shown].url, '_blank', 'noopener');
      } else if (hit) glideTo(hit);
    }
    down = null; idle = 0;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => { down = null; dragging = false; canvas.classList.remove('is-dragging'); });
  canvas.addEventListener('pointerleave', () => {
    mouse.in = false;
    hovered = null; overScreen = false; canvas.style.cursor = '';
    onHover?.(null);
  });
  canvas.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); glide = null; idle = 0;
    fling = clamp(fling - e.deltaX * wpp * 6, -pitch * 8, pitch * 8);
  }, { passive: false });

  // ---------- visibility ----------
  let visible = false;
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (en.intersectionRatio > 0.2 && introT < 0) introT = 0;
    syncVideo();
  }, { threshold: [0, 0.2, 0.5] }).observe(section);

  // ---------- loop ----------
  const clock = new THREE.Clock();
  let rx = 0, ry = 0, ema = 0.016, slow = 0, pr = renderer.getPixelRatio();
  const touch = matchMedia('(pointer: coarse)').matches; let fn = 0, half = false;
  function frame() {
    requestAnimationFrame(frame);
    if ((touch || half) && ++fn % 2 && !dragging && !transfer && glide === null && Math.abs(fling) < 0.01) return; // drifting: 30 fps will do
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05), t = clock.elapsedTime;
    if (!visible || document.hidden || !cw) return;
    // weak GPU: step the resolution down until it runs smoothly
    ema += (Math.min(raw, 0.1) - ema) * 0.05;
    if (ema > (touch || half ? 0.042 : 0.021) && pr > 0.8) { if (++slow > 30) { slow = 0; if (!touch && !half) { half = true; ema = 0.016; return; } pr = Math.max(0.8, pr * 0.85); renderer.setPixelRatio(pr); layout(); } } else slow = 0;

    // arrival: the lid opens, the screen wakes, the strip rises in, the first project is delivered
    let intro = 1;
    if (introT >= 0 && introT < 9) { introT += dt; intro = clamp(introT / 1.9, 0, 1); }
    else if (introT < 0) intro = 0;
    lap.setLid(0.08 + (OPEN - 0.08) * ease(clamp(intro * 1.25, 0, 1)));
    if (!reduced) scr.uPower.value = clamp((intro - 0.35) / 0.5, 0, 1);

    // strip motion: drag → fling → glide/snap → drift right (slowing under the laptop)
    idle += dt;
    const resting = !playing || held || hovered || overScreen || idle < 2.4 || dragging;
    driftOn += ((resting || intro < 1 ? 0 : 1) - driftOn) * (1 - Math.exp(-dt * 1.4));
    const phase = offset / pitch - Math.round(offset / pitch);
    if (!dragging) {
      if (glide !== null) {
        offset += (glide - offset) * (1 - Math.exp(-dt * 5.5)); fling = 0; driftOn = Math.min(driftOn, 0.3);
        if (Math.abs(glide - offset) < pitch * 0.002) { offset = glide; glide = null; }
      } else {
        fling *= Math.exp(-dt * 2.2);
        const dwell = 0.22 + 0.78 * smooth(0.04, 0.32, Math.abs(phase));
        offset += (fling + DRIFT() * dwell * driftOn) * dt;
        if (driftOn < 0.05 && Math.abs(fling) < pitch * 0.25 && !hovered && Math.abs(phase) > 0.003) snapTo(Math.round(offset / pitch));
      }
    }
    const v = (offset - lastOffset) / Math.max(dt, 1e-3); lastOffset = offset;
    speed += (v - speed) * (1 - Math.exp(-dt * 10));
    const bend = clamp(speed / (pitch * 6), -1, 1);

    // place the cards on the loop; the one nearest the laptop is in focus
    let best = null, bestD = Infinity;
    cards.forEach((c, j) => {
      const x = placeX(j);
      c.userData.x = x;
      const d = Math.abs(x - focusX);
      if (d < bestD) { bestD = d; best = c; }
    });
    if (best && best !== focusCard && (bestD < pitch * 0.42 || !focusCard)) {
      focusCard = best; focusP = best.userData.p;
      onFocus?.(focusP);
      if (intro >= 1) startTransfer(focusP, best, Math.abs(speed) > pitch * 1.4);
    }
    if (shown < 0 && !transfer && intro > 0.78 && focusCard) startTransfer(focusP, focusCard, false);
    cards.forEach((c, j) => {
      const u = c.userData, m = c.material.uniforms;
      u.focus += ((c === focusCard ? 1 : 0) - u.focus) * (1 - Math.exp(-dt * 6));
      u.hover += ((c === hovered ? 1 : 0) - u.hover) * (1 - Math.exp(-dt * 10));
      const lift = (u.focus * 0.1 + u.hover * 0.07) * cardH;
      const bob = reduced ? 0 : Math.sin(t * 0.9 + j * 0.8) * 0.03 * cardH;
      const rise = (1 - ease(clamp(intro * 1.6 - (j % projects.length) * 0.06, 0, 1))) * cardH * 0.9;
      const grow = 1 + u.focus * 0.06 + u.hover * 0.04;
      c.position.set(u.x, stripY + lift + bob - rise, u.focus * cardH * 0.12);
      c.scale.set(cardW * grow, cardH * grow, 1);
      c.rotation.z = -bend * 0.04;
      c.rotation.y = clamp(-(u.x - focusX) / (halfW * 2), -0.5, 0.5) * 0.35;
      m.uFocus.value = u.focus; m.uHover.value = u.hover; m.uBend.value = bend; m.uAppear.value = 1 - rise / (cardH * 0.9);
    });

    // the laptop levitates and leans toward the pointer
    const tx = mouse.in ? (mouse.x - 0.5) : 0, ty = mouse.in ? (mouse.y - 0.5) : 0;
    rx += (ty * 0.12 - rx) * (1 - Math.exp(-dt * 3)); ry += (tx * 0.3 - ry) * (1 - Math.exp(-dt * 3));
    const sway = reduced ? 0 : 1;
    spin.rotation.set(PITCH + rx, YAW + ry + Math.sin(t * 0.35) * 0.03 * sway, Math.sin(t * 0.5) * 0.01 * sway, 'YXZ');
    const bobY = reduced ? 0 : Math.sin(t * 0.8) * 0.008;
    holder.position.set(lapBase.x, lapBase.y + bobY * lapScale, 0);
    shadow.position.y = -c0.y - 0.045 - bobY;
    shadow.material.opacity = 0.7 - bobY * 12;

    // delivery
    if (transfer) {
      transfer.t += (dt / (transfer.quick ? 0.42 : 1.75)) * 1.15;
      scr.uT.value = transfer.t;
      if (!transfer.quick && transfer.card) {
        transfer.card.updateMatrixWorld();
        pts.uFrom.value.copy(transfer.card.matrixWorld);
        lap.screen.updateMatrixWorld();
        pts.uTo.value.copy(lap.screen.matrixWorld);
        pts.uT.value = transfer.t; pts.uTime.value = t;
        transfer.card.material.uniforms.uScan.value = transfer.t;
      }
      if (transfer.t >= 1.15) finishTransfer();
    }
    renderer.render(scene, camera);
  }
  layout();
  renderer.compileAsync(scene, camera).catch(() => {}).then(() => { clock.getDelta(); frame(); });

  const step = (d) => { const base = glide ?? offset; snapTo(Math.round(base / pitch) + d); };
  return {
    next() { step(1); },
    prev() { step(-1); },
    // works before the strip has ever been on screen too (a client logo or a service link)
    select(p) {
      let best = null, bd = Infinity;
      cards.forEach((c, j) => {
        if (c.userData.p !== p) return;
        c.userData.x = placeX(j);
        const d = Math.abs(c.userData.x - focusX);
        if (d < bd) { bd = d; best = c; }
      });
      if (best) glideTo(best);
    },
    setPlaying(on) { playing = on; idle = on ? 9 : 0; syncVideo(); },
    get playing() { return playing; },
    get active() { return focusP; },
    // while the big player is open the strip and the screen wait
    hold(on) { held = on; syncVideo(); },
    layout,
  };
}
