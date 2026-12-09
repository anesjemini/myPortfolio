import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
  The scroll companion. One fixed full-screen canvas holds Anes's avatar and the hero desk.
  Every section has a "slot" element ([data-slot]). The avatar sits/stands in the slot of the
  section in view and jumps to the next slot while the visitor scrolls between sections.
  The GLB has no animation clips: every pose is solved in code (spine aim + two-bone IK).
  Extras: he drops into his chair on load, leaves a light trail while jumping, lands with a
  ring of light and stands on a glowing pad.
*/

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V(), _v5 = V();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * (3 - 2 * t);

const MODES = {
  day:    { sky: 0xe6f1ff, ground: 0xb7a58c, hemi: 1.15, sun: 0xfff1de, sunI: 2.8, sunDir: [3.2, 5, 4],  rim: 0xffffff, rimI: 0.5, lamp: 0,   screen: 0.35, env: 0.55, exp: 1.0 },
  sunset: { sky: 0xffb27a, ground: 0x4a2a4a, hemi: 0.75, sun: 0xff8448, sunI: 3.0, sunDir: [-4, 1.4, 3], rim: 0x8a6cff, rimI: 1.3, lamp: 0.8, screen: 0.6,  env: 0.32, exp: 1.0 },
  night:  { sky: 0x4a5a96, ground: 0x0a0a14, hemi: 0.35, sun: 0x8fa6ff, sunI: 0.45, sunDir: [-2, 4, -3], rim: 0x6c8cff, rimI: 0.9, lamp: 3.2, screen: 2.2,  env: 0.1,  exp: 1.12 },
  page:   { sky: 0xe4e8ff, ground: 0x1c2040, hemi: 0.95, sun: 0xfff3ea, sunI: 2.3, sunDir: [2.5, 4, 5],  rim: 0x45c4ff, rimI: 2.0, lamp: 0,   screen: 0.3,  env: 0.5,  exp: 1.0 },
};

// desk scene: where the hero "camera" looked from (3/4 front-right, slightly above)
const DESK_YAW = -Math.atan2(1.75, 2.8);
const DESK_PITCH = Math.atan2(0.72, Math.hypot(1.75, 2.8));
const DESK_LOOK = V(0.04, 0.8, 0.26);
const DESK_VIEW_H = 2.12; // desk-units visible over the hero panel's height
const INTRO = 1.05;       // seconds of the drop into the chair

export function initCompanion({ canvas, heroStage, onProgress, onReady, onAction, onWalk, onWave, onLand, onFrame, onHoverAvatar }) {
  const isSmall = matchMedia('(max-width: 720px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.35 : 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // A long, narrow camera: little perspective, so a pixel position maps cleanly onto the z=0 plane.
  const FOV = 18, CAM_D = 20;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  camera.position.set(0, 0, CAM_D);
  let W = 1, H = 1, wpp = 0.01; // world units per CSS pixel on z=0
  const toWorld = (px, py, out = V()) => out.set((px - W / 2) * wpp, (H / 2 - py) * wpp, 0);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isSmall ? 512 : 1024, isSmall ? 512 : 1024);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight(0xffffff, 0.5);
  scene.add(hemi, sun, sun.target, rim);

  // ---------- desk (lives in the hero panel, scrolls with the page) ----------
  const desk = new THREE.Group(); scene.add(desk);
  desk.rotation.set(DESK_PITCH, DESK_YAW, 0, 'XYZ');
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o });
  const add = (mesh, x, y, z, parent = desk) => { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; desk.add(floor);
  const rug = add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.012, 64), mat(0x8e8174, { roughness: 1 })), 0, 0.006, 0.25);
  rug.castShadow = false;
  const wood = mat(0xc49a6c, { roughness: 0.55 });
  const metalDark = mat(0x1d1d20, { roughness: 0.4, metalness: 0.6 });
  add(new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.045, 0.72, 3, 0.012), wood), 0, 0.738, 0.53);
  for (const [x, z] of [[-0.66, 0.22], [0.66, 0.22], [-0.66, 0.84], [0.66, 0.84]]) add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.716, 12), metalDark), x, 0.358, z);

  const alu = mat(0xc6c8cd, { roughness: 0.32, metalness: 0.65 });
  const laptop = new THREE.Group(); laptop.position.set(0, 0.762, 0.47); desk.add(laptop);
  add(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.014, 0.235, 2, 0.006), alu), 0, 0.007, 0, laptop);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1), mat(0x1b1b1e, { roughness: 0.8 }));
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.0145, 0.025); laptop.add(keys);
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.014, 0.1175); lidPivot.rotation.x = 0.3; laptop.add(lidPivot);
  add(new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.225, 0.008, 2, 0.004), alu), 0, 0.1125, 0, lidPivot);
  const codeCanvas = document.createElement('canvas'); codeCanvas.width = 512; codeCanvas.height = 330;
  const cctx = codeCanvas.getContext('2d');
  const codeTex = new THREE.CanvasTexture(codeCanvas); codeTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.318, 0.205), new THREE.MeshBasicMaterial({ map: codeTex, toneMapped: false }));
  screen.position.set(0, 0.1125, -0.0045); screen.rotation.y = Math.PI; lidPivot.add(screen);
  const logoCanvas = document.createElement('canvas'); logoCanvas.width = logoCanvas.height = 128;
  const lctx = logoCanvas.getContext('2d');
  const lg = lctx.createLinearGradient(0, 0, 128, 128); lg.addColorStop(0, '#7af2cf'); lg.addColorStop(1, '#6d6bff');
  lctx.strokeStyle = lg; lctx.lineWidth = 8; lctx.lineCap = 'round';
  lctx.beginPath(); lctx.moveTo(22, 108); lctx.lineTo(50, 20); lctx.lineTo(64, 20); lctx.lineTo(92, 108); lctx.moveTo(36, 72); lctx.lineTo(80, 72);
  lctx.moveTo(110, 20); lctx.lineTo(110, 86); lctx.quadraticCurveTo(110, 108, 88, 108); lctx.stroke();
  const logoTex = new THREE.CanvasTexture(logoCanvas); logoTex.colorSpace = THREE.SRGBColorSpace;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, toneMapped: false }));
  logo.position.set(0, 0.115, 0.0046); lidPivot.add(logo);

  const code = { lines: [] };
  const palette = ['#ff7b72', '#79c0ff', '#d2a8ff', '#a5d6ff', '#7ee787', '#ffa657', '#e6edf3'];
  const newLine = () => {
    const toks = []; let n = 1 + (Math.random() * 4 | 0);
    while (n--) toks.push({ w: 18 + Math.random() * 70, c: palette[Math.random() * palette.length | 0] });
    return { indent: [0, 1, 1, 2, 2, 3][Math.random() * 6 | 0], toks, typed: 0 };
  };
  for (let i = 0; i < 14; i++) { const l = newLine(); l.typed = 99; code.lines.push(l); }
  function drawCode() {
    cctx.fillStyle = '#0d1117'; cctx.fillRect(0, 0, 512, 330);
    cctx.fillStyle = '#161b22'; cctx.fillRect(0, 0, 512, 26);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { cctx.fillStyle = c; cctx.beginPath(); cctx.arc(16 + i * 16, 13, 5, 0, 7); cctx.fill(); });
    cctx.fillStyle = '#30363d'; cctx.fillRect(0, 26, 34, 304);
    const vis = code.lines.slice(-14);
    vis.forEach((l, row) => {
      const y = 40 + row * 20; cctx.fillStyle = '#6e7681'; cctx.fillRect(10, y + 4, 12, 6);
      let x = 46 + l.indent * 22;
      l.toks.forEach((t, k) => { if (k >= l.typed) return; cctx.fillStyle = t.c; cctx.fillRect(x, y + 2, t.w, 9); x += t.w + 8; });
    });
    const last = vis[vis.length - 1];
    if ((performance.now() / 400 | 0) % 2) {
      let x = 46 + last.indent * 22; last.toks.forEach((t, k) => { if (k < last.typed) x += t.w + 8; });
      cctx.fillStyle = '#e6edf3'; cctx.fillRect(x, 40 + (vis.length - 1) * 20, 3, 14);
    }
    codeTex.needsUpdate = true;
  }
  drawCode();

  const mugHome = V(-0.33, 0.761, 0.4);
  const mug = new THREE.Group(); mug.position.copy(mugHome); desk.add(mug);
  const ceramic = mat(0xff7a45, { roughness: 0.35 });
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.034, 0.095, 24), ceramic), 0, 0.0475, 0, mug);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.007, 8, 16, Math.PI), ceramic), -0.038, 0.05, 0, mug).rotation.z = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), mat(0x3b2416, { roughness: 0.2 })), 0, 0.088, 0, mug).rotation.x = -Math.PI / 2;
  const softTex = (a) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, a); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  };
  const steamTex = softTex('rgba(255,255,255,.55)');
  const steam = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.off = i / 3; mug.add(s); return s;
  });

  const lampMat = mat(0x232326, { roughness: 0.45, metalness: 0.4 });
  const lampG = new THREE.Group(); lampG.position.set(-0.56, 0.761, 0.8); lampG.rotation.y = 0.7; desk.add(lampG);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.02, 24), lampMat), 0, 0.01, 0, lampG);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.36, 8), lampMat), 0, 0.19, 0.04, lampG).rotation.x = 0.25;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8), lampMat), 0, 0.4, -0.06, lampG).rotation.x = -1.0;
  add(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.11, 24, 1, true), mat(0x232326, { side: THREE.DoubleSide, roughness: 0.5 })), 0, 0.44, -0.2, lampG).rotation.x = -0.9;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffc27a, emissiveIntensity: 0 });
  const bulb = add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), bulbMat), 0, 0.41, -0.22, lampG); bulb.castShadow = false;
  const lamp = new THREE.PointLight(0xffb066, 0, 1.9, 1.4); desk.add(lamp);
  lampG.updateMatrixWorld(true); lamp.position.set(-0.56 + 0.18, 1.12, 0.62);
  const screenLight = new THREE.PointLight(0x9fc2ff, 0.4, 1.4, 2); screenLight.position.set(0, 1.0, 0.32); desk.add(screenLight);

  add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 20), mat(0xf2efe9, { roughness: 0.5 })), 0.58, 0.81, 0.3);
  const leafMat = mat(0x3f7d4e, { roughness: 0.7 });
  for (let i = 0; i < 9; i++) {
    const leaf = add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), leafMat), 0.58 + Math.sin(i * 2.4) * 0.03, 0.9 + ((i * 37) % 9) / 100, 0.3 + Math.cos(i * 2.4) * 0.03);
    leaf.scale.set(0.35, 1.3, 0.12); leaf.rotation.set(Math.sin(i * 5.1) * 0.55, (i / 9) * Math.PI * 2, Math.cos(i * 3.7) * 0.55);
  }
  add(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.21), mat(0xf4f1ea)), 0.3, 0.767, 0.66).rotation.y = 0.35;

  const fabric = mat(0x2a2a30, { roughness: 0.9 });
  add(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.06, 0.47, 3, 0.025), fabric), 0, 0.45, -0.03);
  add(new THREE.Mesh(new RoundedBoxGeometry(0.47, 0.56, 0.05, 3, 0.022), fabric), 0, 0.82, -0.29).rotation.x = -0.1;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 10), metalDark), 0, 0.26, -0.03);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.27), metalDark), Math.sin(a) * 0.13, 0.07, -0.03 + Math.cos(a) * 0.13).rotation.y = a;
    add(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), metalDark), Math.sin(a) * 0.26, 0.025, -0.03 + Math.cos(a) * 0.26);
  }

  // ---------- ground effects: soft shadow, glowing pad, landing rings, jump trail ----------
  const GROUND = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.25, 0, 0));
  const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const accent = new THREE.Color(0x45c4ff);

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex('rgba(0,0,0,.55)'), transparent: true, depthWrite: false, opacity: 0 }));
  blob.quaternion.copy(GROUND); scene.add(blob);

  const ringTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(0.55, 'rgba(255,255,255,.08)');
    gr.addColorStop(0.8, 'rgba(255,255,255,.9)'); gr.addColorStop(0.86, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  })();
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, color: accent, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  pad.quaternion.copy(GROUND); scene.add(pad);

  const ringGeo = new THREE.RingGeometry(0.9, 1, 72);
  const rings = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: accent, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide }));
    m.visible = false; m.userData = { t: 1, life: 0.8, size: 1 }; scene.add(m); return m;
  });
  function burst(at, quat, size, delay = 0) {
    const r = rings.find((x) => !x.visible) || rings[0];
    r.position.copy(at); r.quaternion.copy(quat); r.userData.t = -delay; r.userData.size = size; r.visible = true;
  }
  function land(at, quat, scale) { burst(at, quat, scale * 0.9); burst(at, quat, scale * 0.55, 0.09); }

  const NP = 110;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(NP * 3), pAlpha = new Float32Array(NP), pSize = new Float32Array(NP);
  const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlpha, 1));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: accent.clone() }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute float aAlpha; attribute float aSize; uniform float uPR; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPR; }',
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = pow(smoothstep(0.5, 0.0, d), 1.8) * vA; gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.35) * a, a); }',
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(pGeo, pMat); points.frustumCulled = false; scene.add(points);
  let pNext = 0, pAcc = 0;
  function emit(center, scale, n) {
    for (let k = 0; k < n; k++) {
      const i = pNext; pNext = (pNext + 1) % NP;
      pPos[i * 3] = center.x + (Math.random() - 0.5) * 0.55 * scale;
      pPos[i * 3 + 1] = center.y + (0.25 + Math.random() * 1.3) * scale;
      pPos[i * 3 + 2] = center.z + (Math.random() - 0.5) * 0.3 * scale;
      pVel[i * 3] = (Math.random() - 0.5) * 0.35 * scale; pVel[i * 3 + 1] = (-0.15 - Math.random() * 0.4) * scale; pVel[i * 3 + 2] = 0;
      pMax[i] = pLife[i] = 0.55 + Math.random() * 0.5;
      pSize[i] = 3 + Math.random() * 6;
    }
  }
  function stepParticles(dt) {
    for (let i = 0; i < NP; i++) {
      if (pLife[i] <= 0) { pAlpha[i] = 0; continue; }
      pLife[i] -= dt;
      pPos[i * 3] += pVel[i * 3] * dt; pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt;
      const k = Math.max(0, pLife[i] / pMax[i]);
      pAlpha[i] = k * k;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.aAlpha.needsUpdate = true; pGeo.attributes.aSize.needsUpdate = true;
  }

  // ---------- avatar ----------
  const rig = new THREE.Group(); rig.visible = false; scene.add(rig);
  const B = {}, rest = new Map(), len = {};
  let avatar = null;
  new GLTFLoader().load('assets/avatar.glb', (gltf) => {
    avatar = gltf.scene;
    avatar.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
      if (o.isBone) { B[o.name] = o; rest.set(o, o.quaternion.clone()); }
    });
    rig.add(avatar); rig.updateMatrixWorld(true);
    // the loop may already have scaled the rig: measure bones in avatar units
    const d = (a, b) => B[a].getWorldPosition(V()).distanceTo(B[b].getWorldPosition(V())) / rig.scale.x;
    for (const s of ['Left', 'Right']) {
      len[s + 'Arm'] = [d(s + 'Arm', s + 'ForeArm'), d(s + 'ForeArm', s + 'Hand')];
      len[s + 'Leg'] = [d(s + 'UpLeg', s + 'Leg'), d(s + 'Leg', s + 'Foot')];
    }
    B.Hips.userData.restX = B.Hips.position.x;
    onReady?.();
  }, (e) => { if (e.total) onProgress?.(e.loaded / e.total); }, (err) => { console.error(err); onReady?.(); });

  function aim(bone, child, dir) {
    const a = bone.getWorldPosition(_v1), b = child.getWorldPosition(_v2);
    const cur = _v3.subVectors(b, a).normalize();
    const dq = _q1.setFromUnitVectors(cur, _v4.copy(dir).normalize());
    dq.multiply(bone.getWorldQuaternion(_q2));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(_q3).invert().multiply(dq));
    bone.updateMatrixWorld(true);
  }
  function rotWorld(bone, axis, angle) {
    const dq = _q1.setFromAxisAngle(axis, angle);
    dq.multiply(bone.getWorldQuaternion(_q2));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(_q3).invert().multiply(dq));
    bone.updateMatrixWorld(true);
  }
  function ik(upper, lower, end, target, pole, [a, b]) {
    const S = upper.getWorldPosition(V());
    const toT = V().subVectors(target, S);
    const dist = clamp(toT.length(), 0.02, (a + b) * 0.999);
    const dir = toT.normalize();
    const x = (a * a - b * b + dist * dist) / (2 * dist);
    const h = Math.sqrt(Math.max(0, a * a - x * x));
    const perp = V().copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    const elbow = V().copy(S).addScaledVector(dir, x).addScaledVector(perp, h);
    aim(upper, lower, _v5.subVectors(elbow, S));
    aim(lower, end, _v5.subVectors(V().copy(S).addScaledVector(dir, dist), elbow));
  }

  // ---------- poses (all in avatar space: feet at y=0, facing +Z, his left = +X) ----------
  const mk = () => ({
    hipsY: 0.955, hipsZ: 0, lean: 0.02, side: 0,
    L: V(0.24, 1.0, 0.07), R: V(-0.24, 1.0, 0.07), poleL: V(0.6, -0.2, -1), poleR: V(-0.6, -0.2, -1),
    fL: V(0.1, 0.09, 0.03), fR: V(-0.1, 0.09, 0.03), knee: V(0, 0.2, 1), toeL: V(0.05, -0.5, 1), toeR: V(-0.05, -0.5, 1),
    upL: 0.35, upR: 0.35, yaw: 0, pitch: 0.05, look: 0.9,
  });
  const lerpPose = (a, b, k, o = mk()) => {
    for (const key in a) {
      if (a[key].isVector3) o[key].lerpVectors(a[key], b[key], k);
      else o[key] = a[key] + (b[key] - a[key]) * k;
    }
    return o;
  };
  const copyPose = (a, o) => lerpPose(a, a, 0, o);

  const st = {
    action: 'type', actionT: 0, nextIdle: 6 + Math.random() * 4, mugInHand: false,
    waveT: 0, pointT: 0, arriveT: 0, dominant: null, walkPhase: 0, walkX: null, walkYaw: 0.25, walkSpeed: 0,
    intro: -1, shown: false, air: false,
  };
  const DUR = { sip: 3.8, stretch: 2.8, think: 3.4, wave: 2.6 };
  function setAction(a) { if (st.action === a) return; st.action = a; st.actionT = 0; onAction?.(a); }

  const headLocal = () => (B.Head ? rig.worldToLocal(B.Head.getWorldPosition(V())) : V(0, 1.3, 0.1));

  function poseDesk(t) {
    const p = mk();
    Object.assign(p, { hipsY: 0.565, hipsZ: -0.01, lean: 0.16, upL: 0, upR: 0, pitch: 0.32, look: 0.12 });
    p.L.set(0.15, 0.795, 0.41); p.R.set(-0.15, 0.795, 0.41);
    p.poleL.set(1, -0.7, -0.4); p.poleR.set(-1, -0.7, -0.4);
    p.fL.set(0.13, 0.1, 0.45); p.fR.set(-0.13, 0.1, 0.45); p.knee.set(0, 0.3, 1);
    p.toeL.set(0.05, -0.38, 1); p.toeR.set(-0.05, -0.38, 1);
    const typing = (ph) => V(Math.sin(t * 2.7 + ph) * 0.025, Math.max(0, Math.sin(t * 15 + ph)) * 0.012, Math.sin(t * 1.9 + ph) * 0.012);
    const a = st.actionT, head = headLocal();
    switch (st.action) {
      case 'type': p.L.add(typing(0)); p.R.add(typing(1.7)); break;
      case 'sip': {
        const grab = V().copy(mugHome).add(V(0.035, 0.05, -0.01));
        const mouth = V().copy(head).add(V(-0.03, -0.1, 0.13));
        if (a < 0.8) p.R.copy(grab);
        else if (a < 1.5) p.R.lerpVectors(grab, mouth, ease((a - 0.8) / 0.7));
        else if (a < 2.5) { p.R.copy(mouth); p.pitch = -0.12; p.lean = 0.08; }
        else if (a < 3.1) p.R.lerpVectors(mouth, grab, ease((a - 2.5) / 0.6));
        else p.R.add(typing(1.7));
        p.poleR.set(-1, -0.9, 0.1);
        break;
      }
      case 'stretch':
        if (a < 2.1) {
          p.L.set(0.28, 1.85, -0.05); p.R.set(-0.28, 1.85, -0.05); p.poleL.set(1, 0, -0.4); p.poleR.set(-1, 0, -0.4);
          p.lean = -0.1; p.pitch = -0.28; p.look = 0; p.upL = p.upR = 1;
        }
        break;
      case 'think':
        p.R.copy(head).add(V(-0.02, -0.15, 0.1)); p.poleR.set(-0.4, -1, 0.3); p.L.set(0.18, 0.775, 0.33);
        p.lean = 0.1; p.pitch = 0; p.yaw = 0.25; p.look = 0.2; p.upR = 1;
        break;
    }
    return p;
  }
  function poseStand(t) {
    const p = mk();
    const sway = Math.sin(t * 0.9) * 0.012;
    p.fL.x += sway * 0.3; p.fR.x += sway * 0.3;
    p.L.x += sway; p.R.x += sway; p.side = sway * 0.6;
    return p;
  }
  function posePresent(t) {
    const p = poseStand(t);
    const cycle = ((t - st.arriveT) % 8) < 4.2 || st.pointT > 0;
    if (cycle) {
      p.L.set(0.66, 1.42 + Math.sin(t * 2) * 0.02, 0.28); p.poleL.set(0.2, -1, -0.2); p.upL = 0.45;
      p.R.set(-0.17, 1.02, 0.16); p.poleR.set(-1, -0.4, -0.6);
      p.side = -0.04;
    }
    p.yaw = 0.45; p.look = 0.55; p.pitch = 0;
    return p;
  }
  function poseThink(t) {
    const p = poseStand(t);
    p.R.set(-0.02, 1.5, 0.12); p.poleR.set(-0.5, -1, 0.15); p.upR = 1;
    p.L.set(-0.08, 1.15, 0.17); p.poleL.set(0.6, -1, 0); p.upL = 0.2;
    p.pitch = 0.1 + Math.sin(t * 0.7) * 0.05; p.yaw = -0.2 + Math.sin(t * 0.5) * 0.15; p.look = 0.35; p.lean = 0.04;
    return p;
  }
  function poseWalk(t) {
    const p = poseStand(t);
    const w = st.walkSpeed, ph = st.walkPhase, stride = 0.2 * w;
    p.fL.set(0.1, 0.09 + Math.max(0, Math.cos(ph)) * 0.09 * w, Math.sin(ph) * stride + 0.03);
    p.fR.set(-0.1, 0.09 + Math.max(0, -Math.cos(ph)) * 0.09 * w, -Math.sin(ph) * stride + 0.03);
    p.hipsY = 0.95 - Math.abs(Math.cos(ph)) * 0.02 * w;
    p.L.set(0.23, 1.0, 0.07 - Math.sin(ph) * 0.16 * w); p.R.set(-0.23, 1.0, 0.07 + Math.sin(ph) * 0.16 * w);
    p.lean = 0.06 * w; p.look = 0.7 * (1 - w) + 0.15; p.pitch = 0.05;
    return p;
  }
  function poseWaveSpot(t) {
    const p = poseStand(t);
    const c = (t - st.arriveT + 0.3) % 6.5;
    if (c < 2.6) {
      p.R.set(-0.42 + Math.sin(t * 10) * 0.07, 1.74, 0.16); p.poleR.set(-1, -1, 0); p.upR = 1;
    } else {
      p.R.set(-0.2, 1.08, 0.18); p.poleR.set(-1, -0.5, -0.4);
    }
    p.yaw = -0.3; p.look = 1;
    return p;
  }
  function poseJump() {
    const p = mk();
    Object.assign(p, { hipsY: 0.86, lean: -0.04, upL: 1, upR: 1, pitch: -0.15, look: 0.3 });
    p.fL.set(0.13, 0.4, 0.18); p.fR.set(-0.13, 0.32, 0.12); p.knee.set(0, 0.2, 1);
    p.L.set(0.42, 1.75, 0.08); p.R.set(-0.42, 1.75, 0.08); p.poleL.set(1, 0, -0.3); p.poleR.set(-1, 0, -0.3);
    return p;
  }
  const POSE = { desk: poseDesk, present: posePresent, think: poseThink, walk: poseWalk, wave: poseWaveSpot };
  const YAW = { present: 0.38, think: -0.32, wave: -0.28 };

  // ---------- slots ----------
  const slotEls = [...document.querySelectorAll('[data-slot]')];
  const slots = slotEls.map((el) => ({ el, kind: el.dataset.slot, section: el.closest('section, footer') }));

  const deskXf = { pos: V(), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(DESK_PITCH, DESK_YAW, 0, 'XYZ')), scale: 1 };
  function layoutDesk() {
    const r = heroStage.getBoundingClientRect();
    const aspect = r.width / r.height;
    let s = (r.height * wpp) / DESK_VIEW_H;
    if (aspect < 1.05) s *= Math.pow(aspect / 1.05, 0.75);
    const center = toWorld(r.left + r.width / 2, r.top + r.height / 2);
    deskXf.scale = s;
    deskXf.pos.copy(center).sub(DESK_LOOK.clone().applyQuaternion(deskXf.quat).multiplyScalar(s));
    desk.position.copy(deskXf.pos); desk.quaternion.copy(deskXf.quat); desk.scale.setScalar(s);
    return r;
  }
  function slotXf(slot) {
    if (slot.kind === 'desk') return { pos: deskXf.pos.clone(), quat: deskXf.quat.clone(), scale: deskXf.scale };
    const r = slot.el.getBoundingClientRect();
    const scale = (r.height * wpp) / 1.85;
    let px = r.left + r.width / 2, yaw = YAW[slot.kind] ?? 0;
    if (slot.kind === 'walk') {
      const mid = r.top + r.height / 2;
      const prog = smooth(0, 1, (H * 0.78 - mid) / (H * 0.56));
      px = r.left + r.width * (0.05 + 0.9 * prog);
      onWalk?.(prog);
      yaw = st.walkYaw;
    }
    // sticky: keep him inside the screen while his section is still on it.
    // On narrow screens he shrinks and steps to the right edge so he doesn't cover the text.
    let sc2 = scale, hPx = r.height;
    const stuck = clamp(((r.height + 64) - r.bottom) / 140, 0, 1) + clamp((r.bottom - (H - 12)) / 140, 0, 1);
    if (W < 1025 && stuck > 0 && slot.kind !== 'walk') {
      const a = Math.min(1, stuck);
      sc2 = scale * (1 - 0.42 * a); hPx = r.height * (1 - 0.42 * a);
      px += (W - hPx * 0.2 - 8 - px) * a;
    }
    const lo = hPx + 64, hi = H - 12;
    const bottom = lo < hi ? clamp(r.bottom, lo, hi) : r.bottom;
    const pos = toWorld(px, bottom);
    pos.y -= 0.02 * sc2;
    return { pos, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), scale: sc2, px };
  }

  // ---------- input ----------
  const mouse = { x: -1, y: -1 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  const screenOf = (v) => { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H }; };
  function hitAvatar(x, y) {
    if (!B.Head || !rig.visible) return false;
    const head = screenOf(B.Head.getWorldPosition(V())), feet = screenOf(rig.getWorldPosition(V()));
    const h = Math.abs(feet.y - head.y) * 1.15;
    return y > head.y - h * 0.12 && y < feet.y && Math.abs(x - (head.x + feet.x) / 2) < h * 0.22;
  }
  function wave() {
    if (atDesk) { if (!(st.action === 'sip' && st.mugInHand)) setAction('wave'); }
    else st.waveT = 2.6;
    onWave?.();
  }
  heroStage.addEventListener('click', (e) => { if (!e.target.closest('.stage__modes')) wave(); });
  addEventListener('click', (e) => {
    if (e.target.closest('a, button, input, #hero-stage, #work-canvas')) return;
    if (hitAvatar(e.clientX, e.clientY)) wave();
  });
  let hovering = false;
  addEventListener('pointermove', (e) => {
    const on = !e.target.closest('a, button, #hero-stage') && hitAvatar(e.clientX, e.clientY);
    if (on !== hovering) { hovering = on; document.body.classList.toggle('over-avatar', on); onHoverAvatar?.(on); }
  }, { passive: true });

  // ---------- light modes ----------
  let mode = 'day';
  const cur = { ...MODES.day };
  const col = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getHex();
  function applyLights(k, heroW) {
    const A = MODES[mode], P = MODES.page;
    const tgt = {};
    for (const key of ['hemi', 'sunI', 'rimI', 'lamp', 'screen', 'env', 'exp']) tgt[key] = P[key] + (A[key] - P[key]) * heroW;
    for (const key of ['sky', 'ground', 'sun', 'rim']) tgt[key] = col(P[key], A[key], heroW);
    tgt.sunDir = P.sunDir.map((v, i) => v + (A.sunDir[i] - v) * heroW);
    for (const key of ['hemi', 'sunI', 'rimI', 'lamp', 'screen', 'env', 'exp']) cur[key] += (tgt[key] - cur[key]) * k;
    for (const key of ['sky', 'ground', 'sun', 'rim']) cur[key] = col(cur[key], tgt[key], k);
    cur.sunDir = (cur.sunDir || tgt.sunDir).map((v, i) => v + (tgt.sunDir[i] - v) * k);
    hemi.color.setHex(cur.sky); hemi.groundColor.setHex(cur.ground); hemi.intensity = cur.hemi;
    sun.color.setHex(cur.sun); sun.intensity = cur.sunI; rim.color.setHex(cur.rim); rim.intensity = cur.rimI;
    const s = deskXf.scale, f = Math.pow(s, 1.4);
    lamp.intensity = cur.lamp * f; lamp.distance = 1.9 * s; bulbMat.emissiveIntensity = cur.lamp * 0.9;
    screenLight.intensity = cur.screen * Math.pow(s, 2); screenLight.distance = 1.4 * s;
    scene.environmentIntensity = cur.env; renderer.toneMappingExposure = cur.exp;
    // sun follows the avatar so its shadow is crisp at any scale
    const focus = heroW > 0.02 ? desk.getWorldPosition(V()) : rig.getWorldPosition(V());
    const fs = heroW > 0.02 ? s : rig.scale.x;
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(V(...cur.sunDir).normalize().multiplyScalar(8 * fs));
    Object.assign(sun.shadow.camera, { left: -1.7 * fs, right: 1.7 * fs, top: 2 * fs, bottom: -1.4 * fs, near: 0.5 * fs, far: 16 * fs });
    sun.shadow.camera.updateProjectionMatrix();
    rim.position.copy(focus).add(V(-2.5, 2.4, -3));
    rim.target = sun.target;
  }

  // ---------- size ----------
  function resize() {
    W = document.documentElement.clientWidth || innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    wpp = (2 * CAM_D * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / H;
  }
  addEventListener('resize', resize); resize();

  // ---------- loop ----------
  const P = mk(); const tmpPose = mk();
  let atDesk = true, heroW = 1, codeAcc = 0, lastPx = null;
  const clock = new THREE.Clock();
  const accentT = accent.clone();
  const headPt = V(), headUp = V();

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    layoutDesk();

    // where are we between which slots?
    const sc = scrollY + H / 2, maxS = document.documentElement.scrollHeight - H / 2;
    // a move is timed by its landing spot reaching the middle of the screen
    const centers = slots.map((s) => {
      const r = s.el.getBoundingClientRect();
      return clamp(scrollY + r.top + r.height / 2, H / 2, maxS);
    });
    let i = 0;
    while (i < slots.length - 2 && sc >= centers[i + 1]) i++;
    const raw = clamp((sc - centers[i]) / Math.max(1, centers[i + 1] - centers[i]), 0, 1);
    const tp = smooth(0.22, 0.78, raw);
    const A = slots[i], Bs = slots[i + 1];

    const dom = tp < 0.5 ? A : Bs;
    if (dom !== st.dominant) { st.dominant = dom; st.arriveT = t + 0.35; }
    atDesk = A.kind === 'desk' && tp < 0.01;
    heroW = A.kind === 'desk' ? 1 - smooth(0, 0.5, tp) : 0;

    // desk actions
    st.actionT += dt;
    if (atDesk && st.intro >= INTRO) {
      if (st.action === 'type') {
        st.nextIdle -= dt;
        if (st.nextIdle <= 0) { setAction(['sip', 'stretch', 'think', 'sip'][Math.random() * 4 | 0]); st.nextIdle = 7 + Math.random() * 6; }
      } else if (st.actionT > DUR[st.action]) setAction('type');
    } else if (st.action !== 'type') setAction('type');
    if (st.action === 'type') {
      codeAcc += dt;
      if (codeAcc > 0.11) {
        codeAcc = 0;
        const last = code.lines[code.lines.length - 1];
        if (last.typed < last.toks.length) last.typed++; else { code.lines.push(newLine()); if (code.lines.length > 40) code.lines.shift(); }
      }
    }
    if ((t * 10 | 0) % 2 === 0) drawCode();
    st.waveT = Math.max(0, st.waveT - dt); st.pointT = Math.max(0, st.pointT - dt);

    // walking: phase advances with distance travelled on screen (scroll-driven legs)
    const walkSlot = slots.find((s) => s.kind === 'walk');
    const xfA = slotXf(A), xfB = slotXf(Bs);
    if (walkSlot && (A === walkSlot || Bs === walkSlot)) {
      const xf = A === walkSlot ? xfA : xfB;
      if (lastPx !== null) {
        const dx = xf.px - lastPx;
        const speed = Math.abs(dx) / Math.max(dt, 0.001);
        st.walkSpeed += (clamp(speed / 260, 0, 1) - st.walkSpeed) * (1 - Math.exp(-dt * 6));
        st.walkPhase += (Math.abs(dx) / Math.max(1, xf.scale / wpp)) * 9;
        const goalYaw = speed > 20 ? Math.sign(dx) * 1.25 : 0.25;
        st.walkYaw += (goalYaw - st.walkYaw) * (1 - Math.exp(-dt * 5));
      }
      lastPx = xf.px;
    } else { lastPx = null; st.walkSpeed *= 0.9; }

    // blended rig transform + jump arc
    const pos = V().lerpVectors(xfA.pos, xfB.pos, tp);
    const dist = xfA.pos.distanceTo(xfB.pos);
    const arc = Math.sin(tp * Math.PI);
    pos.y += arc * Math.min(dist * 0.35, H * wpp * 0.18);

    // intro: drop from above the screen into the chair
    let introJ = 0;
    if (st.intro >= 0 && st.intro < INTRO) {
      st.intro += dt;
      const f = 1 - clamp(st.intro / INTRO, 0, 1);
      pos.y += f * f * H * wpp * 0.75;
      introJ = smooth(0, 0.3, f) * 0.95;
      if (st.intro >= INTRO) {
        land(deskXf.pos.clone().add(V(0, 0.015, 0.05).applyQuaternion(deskXf.quat).multiplyScalar(deskXf.scale)), deskXf.quat.clone().multiply(FLAT), deskXf.scale * 0.75);
        onLand?.();
      }
    }
    rig.visible = st.intro >= 0 && !!avatar;

    const quat = new THREE.Quaternion().slerpQuaternions(xfA.quat, xfB.quat, tp);
    const scale = xfA.scale + (xfB.scale - xfA.scale) * tp;
    rig.position.copy(pos); rig.quaternion.copy(quat); rig.scale.setScalar(scale);
    rig.updateMatrixWorld(true);

    // airborne → light trail; touchdown → rings
    const flying = (arc > 0.12 && dist > 0.5) || introJ > 0.2;
    if (flying && rig.visible) { pAcc += dt * 75; const n = pAcc | 0; pAcc -= n; if (n) emit(rig.position, scale, n); }
    const airNow = arc > 0.3 && dist > 0.5;
    if (airNow) st.air = true;
    else if (st.air && arc < 0.04) {
      st.air = false;
      const ground = (tp < 0.5 ? A : Bs).kind;
      if (ground !== 'desk') land(rig.position.clone().add(V(0, 0.01 * scale, 0.05 * scale)), GROUND, scale * 0.8);
    }
    stepParticles(dt);
    rings.forEach((r) => {
      if (!r.visible) return;
      r.userData.t += dt;
      const k = clamp(r.userData.t / r.userData.life, 0, 1);
      if (r.userData.t < 0) { r.material.opacity = 0; return; }
      r.scale.setScalar(r.userData.size * (0.15 + 1.05 * (1 - Math.pow(1 - k, 3))));
      r.material.opacity = (1 - k) * 0.9;
      if (k >= 1) r.visible = false;
    });

    // ground under him away from the desk: soft shadow + glowing pad
    const standW = (A.kind === 'desk' ? smooth(0.3, 1, tp) : 1) * (1 - arc) * (rig.visible ? 1 : 0);
    blob.position.copy(rig.position); blob.position.y += 0.01 * scale; blob.position.z += 0.1 * scale;
    blob.scale.setScalar(scale * 0.75 * (1 - arc * 0.4));
    blob.material.opacity = standW * 0.85;
    pad.position.copy(blob.position); pad.position.y += 0.004 * scale;
    pad.scale.setScalar(scale * (0.95 + Math.sin(t * 2.2) * 0.03));
    pad.material.opacity = standW * (0.55 + Math.sin(t * 2.2) * 0.12);

    // pose target: A ↔ B, then tuck mid-jump, then wave overlay
    if (avatar) {
      const pA = POSE[A.kind](t), pB = POSE[Bs.kind](t);
      lerpPose(pA, pB, tp, tmpPose);
      const jw = Math.max(Math.pow(arc, 1.3) * (dist > 0.5 ? 0.9 : 0), introJ);
      if (jw > 0) lerpPose(tmpPose, poseJump(), jw, tmpPose);
      if (st.waveT > 0 && !atDesk) {
        const ww = smooth(0, 0.3, st.waveT) * smooth(0, 0.3, 2.6 - st.waveT);
        const wv = copyPose(tmpPose, mk());
        wv.R.set(-0.42 + Math.sin(t * 10) * 0.07, 1.74, 0.16); wv.poleR.set(-1, -1, 0); wv.upR = 1; wv.look = 1;
        lerpPose(tmpPose, wv, ww, tmpPose);
      }
      if (atDesk && st.action === 'wave') {
        const sh = rig.worldToLocal(B.RightArm.getWorldPosition(V()));
        tmpPose.R.copy(sh).add(V(-0.2 + Math.sin(t * 10) * 0.07, 0.42, 0.2)); tmpPose.poleR.set(-1, -1, 0); tmpPose.upR = 1; tmpPose.look = 1; tmpPose.lean = 0.06;
      }
      if (!st.shown && rig.visible) { copyPose(tmpPose, P); st.shown = true; }
      const k = 1 - Math.exp(-dt * (atDesk && introJ === 0 ? 7 : 12));
      lerpPose(P, tmpPose, k, P);
      solve(t, dt);
    }

    // mug follows the right hand while sipping
    const holding = atDesk && st.action === 'sip' && st.actionT > 0.75 && st.actionT < 3.15;
    if (holding && B.RightHand) {
      const hp = desk.worldToLocal(B.RightHand.getWorldPosition(V())).add(V(0, -0.06, 0.05));
      mug.position.lerp(hp, st.mugInHand ? 0.5 : 0.25);
    } else mug.position.lerp(mugHome, 0.25);
    st.mugInHand = holding;
    steam.forEach((s) => {
      const ph = (t * 0.35 + s.userData.off) % 1;
      s.position.set(Math.sin(ph * 6 + s.userData.off * 9) * 0.012, 0.1 + ph * 0.16, 0);
      s.scale.setScalar(0.04 + ph * 0.07);
      s.material.opacity = Math.sin(ph * Math.PI) * (st.mugInHand ? 0.15 : 0.5);
    });

    // accent colour eases in (rim light, pad, rings, trail)
    accent.lerp(accentT, 1 - Math.exp(-dt * 2.5));
    pad.material.color.copy(accent); rings.forEach((r) => r.material.color.copy(accent)); pMat.uniforms.uColor.value.copy(accent);
    MODES.page.rim = accent.getHex();

    applyLights(1 - Math.exp(-dt * 2.5), heroW);
    renderer.render(scene, camera);

    // tell the page where his head is (speech bubble)
    if (rig.visible && B.Head) {
      B.Head.getWorldPosition(headPt);
      headUp.copy(headPt); headUp.y += 0.16 * scale;
      const s = screenOf(headUp);
      onFrame?.(s, { slot: dom.kind, air: flying || arc > 0.08, settled: (tp < 0.02 || tp > 0.98) && st.intro >= INTRO });
    }
  }

  // head look target (rig-relative yaw/pitch) towards the cursor
  const look = { yaw: 0, pitch: 0 };
  function solve(t, dt) {
    for (const [bone, q] of rest) bone.quaternion.copy(q);
    B.Hips.position.set(B.Hips.userData.restX, P.hipsY, P.hipsZ);
    rig.updateMatrixWorld(true);
    const rq = rig.getWorldQuaternion(new THREE.Quaternion());
    const s = rig.scale.x;
    const W3 = (v) => rig.localToWorld(v.clone());
    const D3 = (v) => v.clone().applyQuaternion(rq);

    const L = P.lean + Math.sin(t * 1.6) * 0.012;
    const spine = (f) => D3(V(Math.sin(P.side * f), Math.cos(L * f), Math.sin(L * f)));
    aim(B.Spine, B.Spine1, spine(0.45));
    aim(B.Spine1, B.Spine2, spine(0.8));
    aim(B.Spine2, B.Neck, spine(1));
    aim(B.Neck, B.Head, D3(V(0, 1, Math.sin(L * 0.3))));

    // cursor look, in avatar space
    let cy = 0, cp = 0;
    if (mouse.x >= 0) {
      const hp = screenOf(B.Head.getWorldPosition(V()));
      const rigYaw = new THREE.Euler().setFromQuaternion(rq, 'YXZ').y;
      cy = clamp(Math.atan2(mouse.x - hp.x, 700) - rigYaw, -1.0, 1.0);
      cp = clamp(Math.atan2(mouse.y - hp.y, 700), -0.35, 0.45);
    }
    const kh = 1 - Math.exp(-dt * 6);
    look.yaw += (P.yaw * (1 - P.look) + cy * P.look - look.yaw) * kh;
    look.pitch += (P.pitch * (1 - P.look) + cp * P.look - look.pitch) * kh;
    const yAxis = D3(V(0, 1, 0));
    rotWorld(B.Neck, yAxis, look.yaw * 0.4); rotWorld(B.Head, yAxis, look.yaw * 0.6);
    const pAxis = D3(V(Math.cos(look.yaw), 0, -Math.sin(look.yaw)));
    rotWorld(B.Neck, pAxis, look.pitch * 0.4); rotWorld(B.Head, pAxis, look.pitch * 0.6);

    const sc = ([a, b]) => [a * s, b * s];
    ik(B.LeftArm, B.LeftForeArm, B.LeftHand, W3(P.L), D3(P.poleL), sc(len.LeftArm));
    ik(B.RightArm, B.RightForeArm, B.RightHand, W3(P.R), D3(P.poleR), sc(len.RightArm));
    for (const [side, up] of [['Left', P.upL], ['Right', P.upR]]) {
      const fa = V().subVectors(B[side + 'Hand'].getWorldPosition(V()), B[side + 'ForeArm'].getWorldPosition(V())).normalize();
      aim(B[side + 'Hand'], B[side + 'HandMiddle1'], fa.add(D3(V(0, -0.35 + up * 0.95, 0))));
    }
    ik(B.LeftUpLeg, B.LeftLeg, B.LeftFoot, W3(P.fL), D3(P.knee), sc(len.LeftLeg));
    ik(B.RightUpLeg, B.RightLeg, B.RightFoot, W3(P.fR), D3(P.knee), sc(len.RightLeg));
    aim(B.LeftFoot, B.LeftToeBase, D3(P.toeL));
    aim(B.RightFoot, B.RightToeBase, D3(P.toeR));
  }

  frame();
  return {
    setMode(m) { mode = MODES[m] ? m : 'day'; heroStage.dataset.mode = mode; },
    setAccent(hex) { accentT.set(hex); },
    point() { st.pointT = 2.5; },
    wave,
    // drop into the chair (animate) or just appear there (reduced motion)
    intro(animate = true) { if (st.intro < 0) st.intro = animate ? 0 : INTRO; if (!animate) onLand?.(); },
  };
}
