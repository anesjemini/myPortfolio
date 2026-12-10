import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createLaptop } from './laptop.js';

/*
  The scroll companion. He sits at his desk in the hero. Every section has a "slot" element
  ([data-slot]) where he belongs; while none is on screen he rides a hoverboard down the side of
  the window, leaning with the scroll and spinning on a hard flick, then hops off at the next one.
  Moves between board and slot are timed, not scrubbed, so they look right at any scroll speed.
  The canvas only covers the area around him. While he is in a slot it is placed in the page
  (position: absolute), so it scrolls natively and never lags behind the content.
  The GLB has no animation clips: every pose is solved in code (spine aim + two-bone IK).
*/

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v1 = V(), _v2 = V(), _v3 = V(), _v4 = V(), _v5 = V();
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * (3 - 2 * t);

// hero framing: the desk seen from the front-right and a little from above
const DESK_YAW = -0.72;
const DESK_PITCH = 0.17;
const DESK_LOOK = V(0.0, 0.69, 0.2);  // desk-space point placed at the middle of the hero slot
const DESK_VIEW_H = 1.62;             // desk units across the slot's height
const DESK_MIN_ASPECT = 0.98;         // narrower slots shrink the scene so nothing is cut off
const TOP_Y = 0.745;                  // desk height, metres
const SEAT_Y = 0.46;
const INTRO = 1.05;                   // seconds of the drop in
const LID_OPEN = 1.9;

export function initCompanion({ canvas, heroSlot, onProgress, onReady, onAction, onWalk, onWave, onLand, onTouchdown, onFrame, onHoverAvatar }) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const isSmall = matchMedia('(max-width: 720px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 2 : 1.5));
  renderer.debug.checkShaderErrors = false; // lets the GPU compile in parallel
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  if (!touch) { // phones do without reflections: he is small there, and it halves the loading time
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
  }

  // A long, narrow camera: little perspective, so a pixel position maps cleanly onto the z=0 plane.
  const FOV = 18, CAM_D = 20;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  camera.position.set(0, 0, CAM_D);
  let W = 1, H = 1, wpp = 0.01; // world units per CSS pixel on z=0
  const toWorld = (px, py, out = V()) => out.set((px - W / 2) * wpp, (H / 2 - py) * wpp, 0);

  // ---------- light: cool key from the front-right, blue rim from behind, night fill ----------
  const hemi = new THREE.HemisphereLight(0xbfcbe8, touch ? 0x55628a : 0x06080f, touch ? 2.1 : 0.62);
  const sun = new THREE.DirectionalLight(0xf2f5ff, touch ? 2.1 : 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(isSmall ? 512 : 1024, isSmall ? 512 : 1024);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight(0x7f96ff, 2.6);
  rim.target = sun.target;
  scene.add(hemi, sun, sun.target, rim);
  const SUN_DIR = V(2.8, 4.4, 4.2).normalize(), RIM_DIR = V(-2.6, 2.2, -3).normalize();

  // ---------- the desk (lives in the hero slot, scrolls with the page) ----------
  const desk = new THREE.Group(); scene.add(desk);
  desk.rotation.set(DESK_PITCH, DESK_YAW, 0, 'XYZ');
  const mat = (color, o = {}) => (touch ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o }));
  const add = (mesh, x, y, z, parent = desk) => { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const box = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m);

  // the floor is the page itself: only shadows show, darkening the map lines under the desk
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 0.3; floor.receiveShadow = true; desk.add(floor);

  const DZ = 0.47, DW = 1.16, DD = 0.62, TH = 0.028;
  const topMat = mat(0x8b93a1, { roughness: 0.48 });
  const steel = mat(0x262a33, { roughness: 0.34, metalness: 0.75 });
  add(box(DW, TH, DD, 0.008, topMat), 0, TOP_Y - TH / 2, DZ);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.011, TOP_Y - TH, 12), steel), sx * 0.52, (TOP_Y - TH) / 2, DZ + sz * 0.25);
    leg.rotation.set(sz * -0.05, 0, sx * 0.05);
  }
  // office chair: seat, curved back, post and a five-star base
  const cloth = mat(0x2c3548, { roughness: 0.92 });
  add(box(0.47, 0.07, 0.45, 0.03, cloth), 0, SEAT_Y - 0.035, -0.03);
  const back = add(box(0.43, 0.5, 0.05, 0.024, cloth), 0, SEAT_Y + 0.36, -0.29); back.rotation.x = -0.12;
  add(box(0.05, 0.3, 0.025, 0.008, steel), 0, SEAT_Y + 0.06, -0.3);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, SEAT_Y - 0.13, 14), steel), 0, (SEAT_Y + 0.01) / 2, -0.03);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const arm = add(box(0.27, 0.024, 0.035, 0.008, steel), Math.cos(a) * 0.135, 0.065, -0.03 + Math.sin(a) * 0.135); arm.rotation.y = -a;
    add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), steel), Math.cos(a) * 0.26, 0.026, -0.03 + Math.sin(a) * 0.26);
  }

  // the laptop faces him; the camera sees the back of the lid and its lit monogram
  const lap = createLaptop({ legends: false, shadows: true, screen: false, lite: touch });
  lap.group.rotation.y = Math.PI;
  lap.group.position.set(0, TOP_Y, 0.345);
  desk.add(lap.group);
  const screenCol = new THREE.Color(0x2b3d63), screenOff = new THREE.Color(0x05070c);
  const screenLight = new THREE.PointLight(0xaabdff, 0, 1, 2);
  scene.add(screenLight); // not in the desk group: hiding a light recompiles every material

  const mugHome = V(-0.36, TOP_Y, 0.36);
  const mug = new THREE.Group(); mug.position.copy(mugHome); desk.add(mug);
  const ceramic = mat(0xe3e6ec, { roughness: 0.32 });
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.095, 28), ceramic), 0, 0.0475, 0, mug);
  add(new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0065, 8, 20, Math.PI), ceramic), -0.04, 0.05, 0, mug).rotation.z = Math.PI / 2;
  add(new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), mat(0x2a180e, { roughness: 0.15 })), 0, 0.087, 0, mug).rotation.x = -Math.PI / 2;
  const softTex = (a) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, a); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  };
  const steamTex = softTex('rgba(255,255,255,.5)');
  const steam = [0, 1, 2].map((i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }));
    s.userData.off = i / 3; mug.add(s); return s;
  });

  // a notebook and a pen by his left hand
  const book = new THREE.Group(); book.position.set(0.37, TOP_Y, 0.42); book.rotation.y = -0.32; desk.add(book);
  add(box(0.15, 0.012, 0.21, 0.004, mat(0x1d2535, { roughness: 0.85 })), 0, 0.006, 0, book);
  add(box(0.143, 0.009, 0.203, 0.002, mat(0xd8dce4, { roughness: 0.9 })), 0.004, 0.0055, 0, book).castShadow = false;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.14, 10), mat(0xc9ced8, { metalness: 0.85, roughness: 0.28 })), 0.03, 0.017, 0.01, book).rotation.x = Math.PI / 2;

  // ---------- ground effects: soft shadow, landing rings, jump trail ----------
  const GROUND = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.25, 0, 0));
  const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const glow = new THREE.Color(0xdbe3f4);

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: softTex('rgba(0,0,0,.6)'), transparent: true, depthWrite: false, opacity: 0 }));
  blob.quaternion.copy(GROUND); scene.add(blob);

  const ringGeo = new THREE.RingGeometry(0.96, 1, 96);
  const rings = [0, 1, 2, 3].map(() => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, side: THREE.DoubleSide }));
    m.visible = false; m.userData = { t: 1, life: 0.9, size: 1 }; scene.add(m); return m;
  });
  function burst(at, quat, size, delay = 0) {
    const r = rings.find((x) => !x.visible) || rings[0];
    r.position.copy(at); r.quaternion.copy(quat); r.userData.t = -delay; r.userData.size = size; r.visible = true;
  }
  function land(at, quat, scale) { burst(at, quat, scale * 0.9); burst(at, quat, scale * 0.55, 0.1); }

  const NP = 110;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(NP * 3), pAlpha = new Float32Array(NP), pSize = new Float32Array(NP);
  const pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pMax = new Float32Array(NP);
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('aAlpha', new THREE.BufferAttribute(pAlpha, 1));
  pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSize, 1));
  const pMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: glow }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: 'attribute float aAlpha; attribute float aSize; uniform float uPR; varying float vA; void main(){ vA = aAlpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uPR; }',
    fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); float a = pow(smoothstep(0.5, 0.0, d), 1.8) * vA; gl_FragColor = vec4(uColor * a, a); }',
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
      pSize[i] = 2 + Math.random() * 4;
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
  const board = new THREE.Group(); board.visible = false; rig.add(board);
  add(box(0.98, 0.034, 0.25, 0.016, mat(0xd6dbe6, { roughness: 0.3, metalness: 0.35 })), 0, -0.02, 0.02, board);
  add(box(0.5, 0.006, 0.17, 0.003, mat(0x1a2133, { roughness: 0.8 })), 0, 0, 0.02, board);
  const jet = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.42), new THREE.MeshBasicMaterial({ map: softTex('rgba(142,170,255,.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  jet.position.set(0, -0.1, 0); board.add(jet);
  const B = {}, rest = new Map(), len = {};
  let avatar = null, compiled = false, ema = 0.016, slow = 0, lastRaf = performance.now() , tickN = 0, pr = renderer.getPixelRatio();
  new GLTFLoader().load('assets/avatar.glb', (gltf) => {
    avatar = gltf.scene;
    avatar.traverse((o) => {
      if (o.isMesh && touch) { const m = o.material; o.material = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, transparent: m.transparent, alphaTest: m.alphaTest, side: m.side, opacity: m.opacity, depthWrite: m.depthWrite }); }
      if (o.isMesh && touch) {
        // dark cloth on a dark page: lift it a little and draw a cool rim around his outline
        if (/look|shoes/.test(o.name)) o.material.emissive.set(0x1f2738);
        o.material.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += vec3(0.17, 0.22, 0.38) * pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.2);\n#include <opaque_fragment>');
        };
      }
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = !touch; o.frustumCulled = false; }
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
    // compile off the main thread; nothing is drawn until that is done
    renderer.compileAsync(scene, camera).catch(() => {}).then(() => { compiled = true; onReady?.(); });
  }, (e) => { if (e.total) onProgress?.(e.loaded / e.total); }, (err) => { console.error(err); compiled = true; onReady?.(); });

  function aim(bone, child, dir) {
    const a = bone.getWorldPosition(_v1), b = child.getWorldPosition(_v2);
    const cur = _v3.subVectors(b, a).normalize();
    const dq = _q1.setFromUnitVectors(cur, _v4.copy(dir).normalize());
    dq.multiply(bone.getWorldQuaternion(_q2));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(_q3).invert().multiply(dq));
  }
  function rotWorld(bone, axis, angle) {
    const dq = _q1.setFromAxisAngle(axis, angle);
    dq.multiply(bone.getWorldQuaternion(_q2));
    bone.quaternion.copy(bone.parent.getWorldQuaternion(_q3).invert().multiply(dq));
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
    intro: -1, shown: false, near: 0, headScr: null, lid: 0.1,
    prog: -1, sv: 0, spin: 1, spinDir: 1, rest: 0,
  };
  const DUR = { sip: 3.8, stretch: 2.8, think: 3.4, wave: 2.6 };
  function setAction(a) { if (st.action === a) return; st.action = a; st.actionT = 0; onAction?.(a); }

  const headLocal = () => (B.Head ? rig.worldToLocal(B.Head.getWorldPosition(V())) : V(0, 1.6, 0.05));

  // sitting at the desk, hands on the keyboard; he looks up when the cursor comes near
  function poseDesk(t) {
    const p = mk();
    const n = st.near;
    Object.assign(p, { hipsY: SEAT_Y + 0.105, hipsZ: -0.02, lean: 0.16 - n * 0.08, upL: 0.05, upR: 0.05, pitch: 0.3 * (1 - n), look: 0.1 + 0.7 * n, side: Math.sin(t * 0.5) * 0.01 });
    p.L.set(0.1, TOP_Y + 0.04, 0.32); p.R.set(-0.1, TOP_Y + 0.04, 0.32);
    p.poleL.set(1, -0.7, -0.4); p.poleR.set(-1, -0.7, -0.4);
    p.fL.set(0.13, 0.1, 0.44); p.fR.set(-0.14, 0.1, 0.36); p.knee.set(0, 0.3, 1);
    p.toeL.set(0.05, -0.38, 1); p.toeR.set(-0.05, -0.38, 1);
    const typing = (ph) => V(Math.sin(t * 2.7 + ph) * 0.018, Math.max(0, Math.sin(t * 15 + ph)) * 0.009, Math.sin(t * 1.9 + ph) * 0.01);
    const a = st.actionT, head = headLocal();
    switch (st.action) {
      case 'type': p.L.add(typing(0)); p.R.add(typing(1.7)); break;
      case 'sip': {
        const grab = V().copy(mugHome).add(V(0.035, 0.055, -0.01));
        const mouth = V().copy(head).add(V(-0.03, -0.1, 0.13));
        if (a < 0.8) p.R.copy(grab);
        else if (a < 1.5) p.R.lerpVectors(grab, mouth, ease((a - 0.8) / 0.7));
        else if (a < 2.5) { p.R.copy(mouth); p.pitch = -0.12; p.lean = 0.04; }
        else if (a < 3.1) p.R.lerpVectors(mouth, grab, ease((a - 2.5) / 0.6));
        else p.R.add(typing(1.7));
        p.poleR.set(-1, -0.9, 0.1);
        break;
      }
      case 'stretch':
        if (a < 2.1) {
          p.L.set(0.27, 1.75, -0.05); p.R.set(-0.27, 1.75, -0.05); p.poleL.set(1, 0, -0.4); p.poleR.set(-1, 0, -0.4);
          p.lean = -0.08; p.pitch = -0.3; p.look = 0; p.upL = p.upR = 1;
        }
        break;
      case 'think':
        p.R.copy(head).add(V(-0.02, -0.16, 0.1)); p.poleR.set(-0.4, -1, 0.3); p.L.set(0.17, TOP_Y + 0.03, 0.3);
        p.lean = 0.05; p.pitch = 0; p.yaw = 0.25; p.look = Math.max(0.2, p.look); p.upR = 1;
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
  // in the middle of the client logos: arms open, as if to say "these"
  function poseOrbit(t) {
    const p = poseStand(t);
    const b = Math.sin(t * 1.3) * 0.015;
    p.L.set(0.38, 1.06 + b, 0.22); p.R.set(-0.38, 1.06 - b, 0.22);
    p.poleL.set(0.6, -1, -0.5); p.poleR.set(-0.6, -1, -0.5);
    p.upL = p.upR = 0.6; p.look = 0.85; p.pitch = 0.04;
    return p;
  }
  // sitting on an edge of the page (y = 0 is the edge), legs swinging over it
  function poseSit(t, kind) {
    const p = mk(), sw = Math.sin(t * 1.7), sw2 = Math.sin(t * 1.7 + 2.4);
    Object.assign(p, { hipsY: 0.1, hipsZ: -0.06, lean: 0.03, look: 0.9, pitch: 0.02, upL: 0.2, upR: 0.2, side: Math.sin(t * 0.8) * 0.02 });
    p.fL.set(0.12, -0.36, 0.4 + sw * 0.09); p.fR.set(-0.12, -0.36, 0.4 + sw2 * 0.09); p.knee.set(0, 0.6, 1);
    p.toeL.set(0.1, -0.45, 1); p.toeR.set(-0.1, -0.45, 1);
    p.L.set(0.3, 0.05, 0.0); p.R.set(-0.3, 0.05, 0.0); p.poleL.set(1, 0, -0.7); p.poleR.set(-1, 0, -0.7);
    if (kind === 'think') {
      p.R.set(-0.05, 0.6, 0.16); p.poleR.set(-0.5, -1, 0.2); p.upR = 1;
      p.L.set(0.0, 0.26, 0.24); p.poleL.set(0.8, -0.6, 0); p.lean = 0.14; p.yaw = Math.sin(t * 0.5) * 0.2; p.look = 0.5;
    } else if (kind === 'present' && ((t - st.arriveT) % 6 < 3.4 || st.pointT > 0)) {
      p.L.set(0.36, 0.16, 0.36); p.poleL.set(1, -0.2, -0.3); p.lean = 0.12; p.pitch = 0.3; p.look = 0.3; // points down at the screen
    } else if (kind === 'wave' && (t - st.arriveT + 0.2) % 5.5 < 2.8) {
      p.R.set(-0.42 + Math.sin(t * 10) * 0.07, 0.86, 0.14); p.poleR.set(-1, -1, 0); p.upR = 1;
    }
    return p;
  }
  // riding the board: knees give, arms balance against the scroll
  function poseSurf(t) {
    const p = mk(), v = st.sv, q = Math.abs(v);
    Object.assign(p, { hipsY: 0.85 - q * 0.13 + Math.sin(t * 2.2) * 0.012, lean: 0.12 + q * 0.1, side: -v * 0.16, look: 0.9, upL: 0.8, upR: 0.8, pitch: 0.05 + v * 0.3 });
    p.fL.set(0.25, 0.09, 0.03); p.fR.set(-0.25, 0.09, 0.03); p.toeL.set(0.5, -0.5, 1); p.toeR.set(-0.5, -0.5, 1); p.knee.set(0, 0.1, 1);
    const w = Math.sin(t * 3.1) * 0.035;
    p.L.set(0.5, 1.08 + v * 0.32 + w + q * 0.1, 0.16); p.R.set(-0.5, 1.08 - v * 0.32 - w + q * 0.1, 0.16);
    p.poleL.set(0.4, -1, -0.4); p.poleR.set(-0.4, -1, -0.4);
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
  function poseJump() {
    const p = mk();
    Object.assign(p, { hipsY: 0.86, lean: -0.04, upL: 1, upR: 1, pitch: -0.15, look: 0.3 });
    p.fL.set(0.13, 0.4, 0.18); p.fR.set(-0.13, 0.32, 0.12); p.knee.set(0, 0.2, 1);
    p.L.set(0.42, 1.75, 0.08); p.R.set(-0.42, 1.75, 0.08); p.poleL.set(1, 0, -0.3); p.poleR.set(-1, 0, -0.3);
    return p;
  }
  const POSE = { desk: poseDesk, present: posePresent, orbit: poseOrbit, walk: poseWalk };
  const YAW = { present: 0.38, orbit: 0, think: -0.4, wave: -0.35 };

  // ---------- slots ----------
  // page rectangles are measured once (and when the layout changes), never per frame
  const slots = [...document.querySelectorAll('[data-slot]')].map((el) => ({ el, kind: el.dataset.slot, x: 0, y: 0, w: 0, h: 0, sit: false }));
  const hero = slots.find((s) => s.kind === 'desk');
  let docH = 1, measureQ = 0, maxU = 100;
  function measure() {
    measureQ = 0;
    const sy = scrollY; docH = document.documentElement.scrollHeight;
    maxU = 0;
    slots.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      s.x = r.left; s.y = r.top + sy; s.w = r.width; s.h = r.height;
      s.sit = s.kind === 'think' || s.kind === 'wave' || (s.kind === 'present' && W < 1100);
      if (s.kind !== 'desk') maxU = Math.max(maxU, s.h / (s.sit ? 1.02 : 1.85));
    });
  }
  const queueMeasure = () => { if (!measureQ) measureQ = requestAnimationFrame(measure); };

  const deskXf = { pos: V(), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(DESK_PITCH, DESK_YAW, 0, 'XYZ')), scale: 1 };
  function layoutDesk(sy) {
    let s = (hero.h * wpp) / DESK_VIEW_H;
    const aspect = hero.w / Math.max(1, hero.h);
    if (aspect < DESK_MIN_ASPECT) s *= aspect / DESK_MIN_ASPECT;
    deskXf.scale = s;
    toWorld(hero.x + hero.w / 2, hero.y - sy + hero.h / 2, deskXf.pos).sub(_v1.copy(DESK_LOOK).applyQuaternion(deskXf.quat).multiplyScalar(s));
    desk.position.copy(deskXf.pos); desk.quaternion.copy(deskXf.quat); desk.scale.setScalar(s);
  }
  const _e = new THREE.Euler();
  function slotXf(slot, sy) {
    if (slot.kind === 'desk') return { pos: deskXf.pos.clone(), quat: deskXf.quat.clone(), scale: deskXf.scale };
    const scale = (slot.h * wpp) / (slot.sit ? 1.02 : 1.85);
    let px = slot.x + slot.w / 2, yaw = slot.sit && slot.kind === 'present' ? 0.3 : YAW[slot.kind] ?? 0;
    if (slot.kind === 'walk') {
      const prog = smooth(0, 1, (H * 0.8 - (slot.y - sy + slot.h / 2)) / (H * 0.52));
      px = slot.x + slot.w * (0.05 + 0.9 * prog);
      if (Math.abs(prog - st.prog) > 0.0005) { st.prog = prog; onWalk?.(prog); }
      yaw = st.walkYaw;
    }
    return { pos: toWorld(px, slot.y - sy + slot.h), quat: new THREE.Quaternion().setFromEuler(_e.set(0, yaw, 0)), scale, px };
  }
  // the board's line: down the right side of the window, lower the further you have read
  function railXf(sy, t) {
    const size = clamp(W * 0.145, 104, 200) * clamp(H / 760, 0.7, 1.1);
    const prog = clamp(sy / Math.max(1, docH - H), 0, 1);
    const weave = Math.sin(sy * 0.0042) * clamp(W * 0.012, 3, 22);
    const px = W - size * 0.34 - clamp(W * 0.012, 4, 24) + weave;
    const py = H * (W < 900 ? 0.8 + 0.1 * prog : 0.46 + 0.36 * prog) + st.sv * H * 0.09 + Math.sin(t * 1.8) * 5;
    const spin = st.spin < 1 ? ease(st.spin) * Math.PI * 2 * st.spinDir : 0;
    return { pos: toWorld(px, py), quat: new THREE.Quaternion().setFromEuler(_e.set(0, -0.35 + spin, st.sv * 0.34 + Math.cos(sy * 0.0042) * 0.06, 'ZYX')), scale: (size * wpp) / 1.85, px };
  }
  // which slot is on screen? (hysteresis: easier to stay than to arrive)
  function wanted(sy, cur) {
    let best = null, bd = 1e9;
    for (const s of slots) {
      if (s.h < 20) continue;
      const top = s.y - sy, bottom = top + s.h, stay = s === cur;
      const legs = s.sit ? s.h * 0.35 : 0;
      const lo = s.kind === 'desk' ? -s.h * 0.32 : stay ? -s.h * 0.3 : s.h * 0.02;
      const hi = s.kind === 'desk' ? H + s.h * 0.4 : stay ? H + s.h * 0.3 : s.kind === 'wave' ? H : H - legs * 0.6;
      if (top < lo || bottom > hi) continue;
      const d = Math.abs((top + bottom) / 2 - H * 0.52) - (stay ? H * 0.2 : 0);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  // ---------- input ----------
  const mouse = { x: -1, y: -1 };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { mouse.x = e.clientX; mouse.y = e.clientY; } }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1; });
  const screenOf = (v) => { const k = CAM_D / (CAM_D - v.z) / wpp; return { x: W / 2 + v.x * k, y: H / 2 - v.y * k }; };
  function hitAvatar(x, y) {
    if (!B.Head || !rig.visible) return false;
    const head = screenOf(B.Head.getWorldPosition(V())), feet = screenOf(rig.getWorldPosition(V()));
    const h = Math.abs(feet.y - head.y) * 1.15;
    return y > head.y - h * 0.12 && y < feet.y + h * 0.3 && Math.abs(x - (head.x + feet.x) / 2) < h * 0.22;
  }
  function wave() {
    if (atDesk) { if (!(st.action === 'sip' && st.mugInHand)) setAction('wave'); }
    else st.waveT = 2.6;
    onWave?.();
  }
  heroSlot.addEventListener('click', () => wave());
  addEventListener('click', (e) => {
    if (e.target.closest('a, button, input, [data-slot="desk"], #work-canvas')) return;
    if (hitAvatar(e.clientX, e.clientY)) wave();
  });
  let hovering = false;
  if (!touch) addEventListener('pointermove', (e) => {
    const on = !e.target.closest('a, button') && hitAvatar(e.clientX, e.clientY);
    if (on !== hovering) { hovering = on; document.body.classList.toggle('over-avatar', on); onHoverAvatar?.(on); }
  }, { passive: true });

  // ---------- lights follow what is on screen (crisp shadows at any scale) ----------
  function placeLights(atHero) {
    const focus = atHero ? desk.getWorldPosition(_v1) : rig.getWorldPosition(_v1);
    const fs = atHero ? deskXf.scale : rig.scale.x;
    sun.target.position.copy(focus);
    sun.position.copy(focus).addScaledVector(SUN_DIR, 8 * fs);
    Object.assign(sun.shadow.camera, { left: -1.8 * fs, right: 1.8 * fs, top: 2.2 * fs, bottom: -1.4 * fs, near: 0.5 * fs, far: 16 * fs });
    sun.shadow.camera.updateProjectionMatrix();
    rim.position.copy(focus).addScaledVector(RIM_DIR, 8 * fs);
    const s = deskXf.scale, on = atHero ? smooth(0.4, 1.4, st.lid) : 0;
    screenLight.position.set(0, TOP_Y + 0.16, 0.26).multiplyScalar(s).applyQuaternion(deskXf.quat).add(deskXf.pos);
    screenLight.intensity = 0.9 * on * s * s; screenLight.distance = 0.95 * s;
  }

  // ---------- size ----------
  function resize() {
    const w = document.documentElement.clientWidth || innerWidth;
    // a phone's address bar sliding away is not a resize
    if (touch && w === W && Math.abs(innerHeight - H) < 140) return;
    W = w; H = innerHeight;
    camera.aspect = W / H;
    wpp = (2 * CAM_D * Math.tan(THREE.MathUtils.degToRad(FOV / 2))) / H;
    queueMeasure();
  }
  addEventListener('resize', resize); resize(); measure();
  new ResizeObserver(queueMeasure).observe(document.body);

  // the part of the window the canvas covers: just what is being drawn
  const view = { x: 0, y: 0, w: 0, h: 0, fixed: null };
  function frameView(cx, cy, w, h, planted, sy) {
    w = Math.min(W, Math.ceil(w / 32) * 32); h = Math.min(H * 1.2, Math.ceil(h / 32) * 32) | 0;
    if (w !== view.w || h !== view.h) { renderer.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; view.w = w; view.h = h; }
    let x = Math.round(clamp(cx - w / 2, 0, W - w)), y = cy - h / 2;
    if (planted) y = Math.round(clamp(y + sy, 0, docH - h)) - sy; else y = Math.round(y);
    camera.setViewOffset(W, H, x, y, w, h);
    if (view.fixed !== !planted) { view.fixed = !planted; canvas.style.position = planted ? 'absolute' : 'fixed'; }
    const ty = planted ? Math.round(y + sy) : y;
    if (x !== view.x || ty !== view.y) { view.x = x; view.y = ty; canvas.style.transform = `translate3d(${x}px,${ty}px,0)`; }
  }

  // ---------- loop ----------
  const P = mk(); const tmpPose = mk();
  let atDesk = true, cur = hero, u = 1, dir = 0, lastPx = null, lastSy = scrollY, flip = false;
  const clock = new THREE.Clock();
  const headPt = V(), headUp = V();

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) { clock.getDelta(); return; }
    const now = performance.now(), gap = (now - lastRaf) / 1000; lastRaf = now; tickN++;
    if (!compiled) { clock.getDelta(); lastSy = scrollY; return; }
    const sy = scrollY, dsy = sy - lastSy;
    // phones: 30 fps unless he is mid-hop (in a slot the canvas scrolls with the page by itself)
    if (touch && tickN % 2 && (u === 1 || u === 0) && st.intro >= INTRO) return;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    lastSy = sy;
    const vNow = clamp(dsy / Math.max(dt, 0.008) / 2400, -1, 1);
    st.sv += (vNow - st.sv) * (1 - Math.exp(-dt * (Math.abs(vNow) > Math.abs(st.sv) ? 9 : 3.2)));
    // weak GPU: step the resolution down until it runs smoothly
    ema += (Math.min(gap, 0.1) - ema) * 0.05;
    if (ema > 0.024 && pr > 0.9) { if (++slow > 50) { slow = 0; pr = Math.max(0.9, pr * 0.85); renderer.setPixelRatio(pr); pMat.uniforms.uPR.value = pr; } } else slow = 0;
    layoutDesk(sy);

    // slot → board → next slot, on a clock of its own
    if (st.intro >= INTRO) {
      const want = wanted(sy, cur);
      if (want !== cur && dir !== -1 && u > 0) { dir = -1; flip = cur.kind === 'desk'; }
      else if (want === cur && dir === -1) dir = 1;
      if (u === 0 && want) { cur = want; dir = 1; flip = cur.kind === 'orbit'; }
      if (dir) {
        u = clamp(u + (dir * dt) / (dir < 0 ? 0.62 : 0.78), 0, 1);
        if (u === 1) {
          dir = 0; st.arriveT = t;
          if (cur.kind !== 'desk' && !cur.sit) land(slotXf(cur, sy).pos.add(V(0, 0.01, 0.05)), GROUND, slotXf(cur, sy).scale * 0.8);
          onTouchdown?.({ x: cur.x + cur.w / 2, y: cur.y + cur.h - sy }, 0.9);
        } else if (u === 0) dir = 0;
      }
      if (u < 0.3 && st.spin >= 1 && Math.abs(st.sv) > 0.8 && t - st.rest > 2.2) { st.spin = 0; st.spinDir = Math.sign(st.sv); st.rest = t; }
    }
    if (st.spin < 1) st.spin = Math.min(1, st.spin + dt / 0.75);
    atDesk = cur.kind === 'desk' && u === 1;
    const deskOn = hero.y + hero.h * 1.1 > sy; // any of the desk on screen
    desk.visible = deskOn;
    if (touch) renderer.shadowMap.autoUpdate = deskOn; // only the desk and floor show shadows there

    // the cursor close to his head makes him look up from the screen
    let near = 0;
    if (mouse.x >= 0 && st.headScr && atDesk) near = Math.hypot(mouse.x - st.headScr.x, mouse.y - st.headScr.y) < 330 ? 1 : 0;
    st.near += (near - st.near) * (1 - Math.exp(-dt * 2.6));

    // desk actions
    st.actionT += dt;
    if (atDesk && st.intro >= INTRO) {
      if (st.action === 'type') {
        st.nextIdle -= dt;
        if (st.nextIdle <= 0) { setAction(['sip', 'stretch', 'think', 'sip'][Math.random() * 4 | 0]); st.nextIdle = 7 + Math.random() * 6; }
      } else if (st.actionT > DUR[st.action]) setAction('type');
    } else if (st.action !== 'type') setAction('type');
    st.waveT = Math.max(0, st.waveT - dt); st.pointT = Math.max(0, st.pointT - dt);

    // the lid opens once he has landed; the screen wakes with it
    st.lid += ((st.intro >= INTRO ? LID_OPEN : 0.1) - st.lid) * (1 - Math.exp(-dt * 3.2));
    lap.setLid(st.lid);
    lap.screen.material.color.copy(screenOff).lerp(screenCol, smooth(0.6, 1.6, st.lid));

    // walking: phase advances with distance travelled on screen (scroll-driven legs)
    const xfS = slotXf(cur, sy), xfR = railXf(sy, t);
    if (cur.kind === 'walk') {
      if (lastPx !== null) {
        const dx = xfS.px - lastPx, speed = Math.abs(dx) / Math.max(dt, 0.001);
        st.walkSpeed += (clamp(speed / (cur.h * 0.5), 0, 1) - st.walkSpeed) * (1 - Math.exp(-dt * 7));
        st.walkPhase += (Math.abs(dx) / Math.max(1, xfS.scale / wpp)) * 8;
        const goalYaw = speed > 12 ? Math.sign(dx) * 1.2 : 0.2;
        st.walkYaw += (goalYaw - st.walkYaw) * (1 - Math.exp(-dt * 6));
      }
      lastPx = xfS.px;
    } else { lastPx = null; st.walkSpeed = 0; }

    // blended rig transform + hop
    const tp = ease(u), arc = Math.sin(tp * Math.PI);
    const pos = V().lerpVectors(xfR.pos, xfS.pos, tp);
    const scale = xfR.scale + (xfS.scale - xfR.scale) * tp;
    pos.y += arc * scale * 0.55;

    // intro: drop from above the screen to the desk
    let introJ = 0;
    if (st.intro >= 0 && st.intro < INTRO) {
      st.intro += dt;
      const f = 1 - clamp(st.intro / INTRO, 0, 1);
      pos.y += f * f * H * wpp * 0.75;
      introJ = smooth(0, 0.3, f) * 0.95;
      if (st.intro >= INTRO) {
        const feet = deskXf.pos.clone().add(V(0, 0.015, 0.05).applyQuaternion(deskXf.quat).multiplyScalar(deskXf.scale));
        land(feet, deskXf.quat.clone().multiply(FLAT), deskXf.scale * 0.75);
        onTouchdown?.(screenOf(feet), 1.4);
        onLand?.();
      }
    }
    rig.visible = st.intro >= 0 && !!avatar;

    const quat = new THREE.Quaternion().slerpQuaternions(xfR.quat, xfS.quat, tp);
    const mid = pos.clone();
    if (flip && u > 0 && u < 1) { // a somersault around his middle
      const c = V(0, 0.85 * scale, 0), q = _q1.setFromAxisAngle(_v1.set(0, 0, 1), ease(u) * Math.PI * 2);
      pos.add(c).sub(c.clone().applyQuaternion(q)); quat.premultiply(q);
    }
    rig.position.copy(pos); rig.quaternion.copy(quat); rig.scale.setScalar(scale);
    rig.updateMatrixWorld(true);

    const bw = st.intro < INTRO ? 0 : 1 - smooth(0.08, 0.5, u); // the board folds away under the jump
    board.visible = bw > 0.01; board.scale.setScalar(Math.max(0.01, bw));
    jet.material.opacity = 0.5 + Math.abs(st.sv) * 0.5 + Math.sin(t * 9) * 0.06;

    // in the air or going fast → light trail
    const flying = arc > 0.2 || introJ > 0.2, fast = u === 0 && Math.abs(st.sv) > 0.3;
    if ((flying || fast) && rig.visible) { pAcc += dt * (flying ? 50 : 34); const n = pAcc | 0; pAcc -= n; if (n) emit(rig.position, scale, n); }
    stepParticles(dt);
    rings.forEach((r) => {
      if (!r.visible) return;
      r.userData.t += dt;
      const k = clamp(r.userData.t / r.userData.life, 0, 1);
      if (r.userData.t < 0) { r.material.opacity = 0; return; }
      r.scale.setScalar(r.userData.size * (0.15 + 1.05 * (1 - Math.pow(1 - k, 3))));
      r.material.opacity = (1 - k) * 0.7;
      if (k >= 1) r.visible = false;
    });

    // a soft shadow under him away from the desk
    const standW = cur.kind === 'desk' || cur.sit ? 0 : smooth(0.8, 1, u);
    blob.position.copy(rig.position); blob.position.y += 0.01 * scale; blob.position.z += 0.1 * scale;
    blob.scale.setScalar(scale * 0.75);
    blob.material.opacity = standW * 0.8;

    // pose target: board ↔ slot, a tuck mid-hop, then the wave on top
    if (avatar) {
      const pS = cur.sit ? poseSit(t, cur.kind) : POSE[cur.kind](t);
      lerpPose(poseSurf(t), pS, tp, tmpPose);
      const jw = Math.max(Math.pow(arc, 1.4) * 0.85, introJ);
      if (jw > 0) lerpPose(tmpPose, poseJump(), jw, tmpPose);
      if (st.waveT > 0 && !atDesk) {
        const ww = smooth(0, 0.3, st.waveT) * smooth(0, 0.3, 2.6 - st.waveT);
        const wv = copyPose(tmpPose, mk());
        wv.R.set(-0.42 + Math.sin(t * 10) * 0.07, tmpPose.hipsY + 0.79, 0.16); wv.poleR.set(-1, -1, 0); wv.upR = 1; wv.look = 1;
        lerpPose(tmpPose, wv, ww, tmpPose);
      }
      if (atDesk && st.action === 'wave') {
        const sh = rig.worldToLocal(B.RightArm.getWorldPosition(V()));
        tmpPose.R.copy(sh).add(V(-0.2 + Math.sin(t * 10) * 0.07, 0.42, 0.2)); tmpPose.poleR.set(-1, -1, 0); tmpPose.upR = 1; tmpPose.look = 1; tmpPose.lean = 0.04;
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
      s.material.opacity = Math.sin(ph * Math.PI) * (st.mugInHand ? 0.12 : 0.42);
    });

    placeLights(deskOn);
    // canvas: the desk, or just him, or the whole window for the hop off the chair
    if (atDesk && st.intro >= INTRO) { const U = deskXf.scale / wpp; frameView(hero.x + hero.w / 2, hero.y - sy + hero.h / 2, U * 2.5, U * 1.95, true, sy); }
    else if (deskOn) frameView(W / 2, H / 2, W, H, false, sy);
    else {
      // one size for the rest of the page: reallocating the canvas mid-scroll stutters
      const U = scale / wpp, c = screenOf(mid);
      frameView(c.x, c.y - U * (cur.sit && u === 1 ? 0.35 : 0.85), maxU * 2.1, maxU * 2.45, u === 1, sy);
    }
    renderer.render(scene, camera);

    // tell the page where his head and feet are (speech bubble, map rings)
    if (rig.visible && B.Head) {
      B.Head.getWorldPosition(headPt);
      st.headScr = screenOf(headPt);
      headUp.copy(headPt); headUp.y += 0.16 * scale;
      onFrame?.(screenOf(headUp), {
        slot: cur.kind, air: u < 1 || introJ > 0, settled: u === 1 && st.intro >= INTRO,
        feet: screenOf(rig.position), unit: scale / wpp,
      });
    }
  }

  // head look target (rig-relative yaw/pitch) towards the cursor
  const look = { yaw: 0, pitch: 0 };
  function solve(t, dt) {
    for (const [bone, q] of rest) bone.quaternion.copy(q);
    B.Hips.position.set(B.Hips.userData.restX, P.hipsY, P.hipsZ);
    // no updateMatrixWorld here: getWorldPosition refreshes exactly the chain it needs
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
    // without a cursor he looks at you, and down the page when you scroll
    const rigYaw = _e.setFromQuaternion(rq, 'YXZ').y;
    let cy = clamp(-rigYaw * 0.75, -0.9, 0.9), cp = st.sv * 0.35;
    if (mouse.x >= 0) {
      const hp = screenOf(B.Head.getWorldPosition(V()));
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
    point() { st.pointT = 2.5; },
    wave,
    // drop in (animate) or just appear at the desk (reduced motion)
    intro(animate = true) { if (st.intro < 0) st.intro = animate ? 0 : INTRO; if (!animate) onLand?.(); },
  };
}
