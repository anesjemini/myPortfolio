import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
  Work: a laptop in the middle, the projects on a ring around it.
  The card at the front of the ring is the active one and plays on the laptop screen.
  Each card glows in its project's colour; the laptop's glow takes the active one's.
*/
export function initWork({ canvas, stage, projects, onSelect, onHover }) {
  const isSmall = matchMedia('(max-width: 720px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const look = new THREE.Vector3(0, 0.2, 0);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x141830, 0.8));
  const key = new THREE.DirectionalLight(0xfff0e0, 2.2);
  key.position.set(3, 6, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 20 });
  scene.add(key);
  const glowColor = new THREE.Color(projects[0].accent);
  const glow = new THREE.PointLight(glowColor, 2.5, 6, 2); glow.position.set(0, 0.6, 1.4); scene.add(glow);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.ShadowMaterial({ opacity: 0.35 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.001; ground.receiveShadow = true; scene.add(ground);

  // ---------- laptop ----------
  const alu = new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.35, metalness: 0.7 });
  const laptop = new THREE.Group(); scene.add(laptop);
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.08, 1.5, 4, 0.04), alu);
  base.position.y = 0.04; base.castShadow = base.receiveShadow = true; laptop.add(base);
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.72), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.9 }));
  kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0805, -0.22); laptop.add(kb);
  // key grid
  const keyGeo = new THREE.BoxGeometry(0.105, 0.012, 0.105);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.6, emissive: glowColor.clone(), emissiveIntensity: 0.05 });
  const keysMesh = new THREE.InstancedMesh(keyGeo, keyMat, 15 * 6);
  const m4 = new THREE.Matrix4(); let ki = 0;
  for (let r = 0; r < 6; r++) for (let c = 0; c < 15; c++) { m4.makeTranslation(-0.875 + c * 0.125, 0.086, -0.53 + r * 0.125); keysMesh.setMatrixAt(ki++, m4); }
  laptop.add(keysMesh);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.36), new THREE.MeshStandardMaterial({ color: 0x35363b, roughness: 0.3, metalness: 0.4 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.081, 0.45); laptop.add(pad);

  const lid = new THREE.Group(); lid.position.set(0, 0.08, -0.75); laptop.add(lid);
  const lidBody = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.45, 0.05, 4, 0.025), alu);
  lidBody.position.set(0, 0.725, -0.0); lidBody.castShadow = true; lid.add(lidBody);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.37), new THREE.MeshBasicMaterial({ color: 0x050506 }));
  bezel.position.set(0, 0.725, 0.026); lid.add(bezel);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.275), screenMat);
  screen.position.set(0, 0.74, 0.027); lid.add(screen);
  const CLOSED = Math.PI / 2 - 0.02, OPEN = -0.2;
  lid.rotation.x = CLOSED;

  // ---------- textures ----------
  const tl = new THREE.TextureLoader();
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textures = projects.map((p) => {
    const t = tl.load(p.img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, maxAniso); return t;
  });

  // ---------- ring ----------
  const ring = new THREE.Group(); ring.position.y = 0.55; ring.rotation.x = 0.3; scene.add(ring);
  const spin = new THREE.Group(); ring.add(spin);
  const R = 2.7, step = (Math.PI * 2) / projects.length;
  const cardW = 1.15, cardH = cardW / 1.6;
  const cards = projects.map((p, i) => {
    const g = new THREE.Group();
    const a = i * step;
    g.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    g.rotation.y = a;
    const frame = new THREE.Mesh(new RoundedBoxGeometry(cardW + 0.06, cardH + 0.06, 0.03, 2, 0.015),
      new THREE.MeshStandardMaterial({ color: 0x15172a, roughness: 0.45, metalness: 0.35, emissive: new THREE.Color(p.accent), emissiveIntensity: 0 }));
    frame.castShadow = true;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(cardW, cardH), new THREE.MeshBasicMaterial({ map: textures[i], toneMapped: false }));
    front.position.z = 0.016;
    g.add(frame, front);
    g.userData = { i, frame, front, hover: 0 };
    spin.add(g);
    return g;
  });

  // ---------- state ----------
  let active = 0, ringRot = 0, ringTarget = 0, dragging = false, dragX = 0, dragStart = 0, moved = 0;
  let lidT = CLOSED, lidGoal = CLOSED, dip = 0, opened = false, swapPhase = 0, pendingTex = null;
  screenMat.map = textures[0];

  const norm = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function select(i, { fromRing = false } = {}) {
    i = (i + projects.length) % projects.length;
    if (i === active && fromRing) { ringTarget = ringRot + norm(-i * step - ringRot); return; }
    const changed = i !== active;
    active = i;
    ringTarget = ringRot + norm(-i * step - ringRot);
    if (changed) { pendingTex = textures[i]; swapPhase = 1; dip = 1; }
    onSelect?.(i);
  }

  // ---------- input ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered = null;
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(cards.map((c) => c.userData.front), false)[0];
    return hit ? hit.object.parent : null;
  }
  canvas.addEventListener('pointerdown', (e) => { dragging = true; dragX = e.clientX; dragStart = ringRot; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) {
      const dx = e.clientX - dragX; moved = Math.max(moved, Math.abs(dx));
      ringTarget = dragStart + dx * 0.006;
    }
    const c = pick(e);
    if (c !== hovered) { hovered = c; canvas.style.cursor = c ? 'pointer' : ''; onHover?.(c ? projects[c.userData.i].name : null); }
  });
  const end = (e) => {
    if (!dragging) return; dragging = false;
    if (moved < 6) { const c = pick(e); if (c) select(c.userData.i); return; }
    // snap to nearest card
    const i = Math.round(-ringTarget / step);
    select(((i % projects.length) + projects.length) % projects.length, { fromRing: true });
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { dragging = false; });
  canvas.addEventListener('pointerleave', () => { if (hovered) { hovered = null; onHover?.(null); } });

  // ---------- size ----------
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = camera.aspect < 1.1;
    ring.scale.setScalar(narrow ? 0.74 : 1);
    const fit = camera.aspect < 1.5 ? Math.pow(1.5 / camera.aspect, narrow ? 0.55 : 0.7) : 1;
    camera.position.set(0, 2.1, 7.6).multiplyScalar(fit);
    camera.lookAt(look);
    if (innerWidth > 1024) camera.setViewOffset(w, h, -w * 0.06, h * 0.03, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let visible = false;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (e.isIntersecting && e.intersectionRatio > 0.3 && !opened) { opened = true; lidGoal = OPEN; }
  }, { threshold: [0, 0.3, 0.6] }).observe(stage);

  const clock = new THREE.Clock();
  const target = new THREE.Color();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

    ringRot += (ringTarget - ringRot) * (1 - Math.exp(-dt * (dragging ? 14 : 5)));
    spin.rotation.y = ringRot;
    ring.rotation.x = 0.3 + Math.sin(t * 0.4) * 0.015;

    // lid: open, and dip briefly on project change
    dip = Math.max(0, dip - dt * 2.2);
    const goal = lidGoal + Math.sin(dip * Math.PI) * 0.55;
    lidT += (goal - lidT) * (1 - Math.exp(-dt * (opened ? 4 : 6)));
    lid.rotation.x = lidT;

    // screen swap: fade to black, swap, fade back
    if (swapPhase === 1) { screenMat.color.multiplyScalar(Math.exp(-dt * 14)); if (screenMat.color.r < 0.05) { screenMat.map = pendingTex; screenMat.needsUpdate = true; swapPhase = 2; } }
    else if (swapPhase === 2) { screenMat.color.lerp(new THREE.Color(1, 1, 1), 1 - Math.exp(-dt * 8)); if (screenMat.color.r > 0.98) { screenMat.color.setRGB(1, 1, 1); swapPhase = 0; } }

    cards.forEach((c, i) => {
      const u = c.userData;
      const wa = norm(i * step + ringRot);
      const isFront = Math.abs(wa) < step * 0.5;
      const h = (c === hovered ? 1 : 0) + (isFront ? 0.6 : 0);
      u.hover += (h - u.hover) * (1 - Math.exp(-dt * 8));
      c.scale.setScalar(1 + u.hover * 0.08);
      c.position.y = Math.sin(t * 0.9 + i) * 0.05;
      c.lookAt(camera.position);
      u.frame.material.emissiveIntensity = i === active ? 1.1 + Math.sin(t * 2.4) * 0.15 : 0.12 + u.hover * 0.45;
    });

    // laptop glow takes the active project's colour
    target.set(projects[active].accent);
    glowColor.lerp(target, 1 - Math.exp(-dt * 3));
    glow.color.copy(glowColor); keyMat.emissive.copy(glowColor);
    glow.intensity = 1.6 + Math.sin(t * 1.3) * 0.4;
    renderer.render(scene, camera);
  }
  frame();

  select(0);
  return { select, next: () => select(active + 1), prev: () => select(active - 1), get active() { return active; } };
}
