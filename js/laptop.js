import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
  A laptop modelled in code on a 14-inch MacBook Pro (sizes in metres, no model file):
  bead-blasted aluminium shell with machined bevels, a black keyboard well with 78 keycaps
  and legends, a glass trackpad, speaker grilles, side ports, glossy display glass with a
  notch and camera, a dark hinge and a lit monogram on the lid.
  The screen is a shader: a new image can be "delivered" into it cell by cell, in step with
  the particles that carry it there (see work.js).
*/

export const LAP = {
  W: 0.3126, D: 0.2212,      // footprint
  TB: 0.0098, TL: 0.0049,    // base and lid thickness
  FH: 0.0011,                // rubber feet
  SW: 0.3016, SH: 0.1958,    // visible screen
  TOP: 0.0042,               // bezel above the screen
  GRID: [112, 72],           // screen cells = particles per delivered image
};

// ---------- geometry helpers ----------
function rrect(w, h, r) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2, false);
  s.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
  s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2, false);
  return s;
}
// rounded slab: shape in XY, thickness along +Z from 0 to depth, bevelled edges
function slab(w, h, r, depth, bevel, curveSegments = 12, bevelSegments = 3) {
  const g = new THREE.ExtrudeGeometry(rrect(w - 2 * bevel, h - 2 * bevel, Math.max(r - bevel, 0.0002)), {
    depth: Math.max(depth - 2 * bevel, 0.00001), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments, curveSegments,
  });
  g.translate(0, 0, bevel);
  return g;
}
const lay = (g) => g.rotateX(-Math.PI / 2); // XY shape → lying in XZ, thickness up (+Y); shape y → -Z
const flatRR = (w, h, r, seg = 8) => lay(new THREE.ShapeGeometry(rrect(w, h, r), seg));

// ---------- keyboard layout (unit = one key pitch) ----------
const C = (l, s) => ({ l, w: 1, t: 'c', s });
const Wd = (l, w) => ({ l, w, t: 'w' });
const ROWS = [
  [Wd('esc', 1.5), ...Array.from({ length: 12 }, (_, i) => ({ l: 'F' + (i + 1), w: 1, t: 'f' })), { l: '', w: 1, t: 'id' }],
  [C('`', '~'), C('1', '!'), C('2', '@'), C('3', '#'), C('4', '$'), C('5', '%'), C('6', '^'), C('7', '&'), C('8', '*'), C('9', '('), C('0', ')'), C('-', '_'), C('=', '+'), Wd('delete', 1.5)],
  [Wd('tab', 1.5), ...'QWERTYUIOP'.split('').map((c) => C(c)), C('[', '{'), C(']', '}'), C('\\', '|')],
  [Wd('caps lock', 1.75), ...'ASDFGHJKL'.split('').map((c) => C(c)), C(';', ':'), C("'", '"'), Wd('return', 1.75)],
  [Wd('shift', 2.25), ...'ZXCVBNM'.split('').map((c) => C(c)), C(',', '<'), C('.', '>'), C('/', '?'), Wd('shift', 2.25)],
  [Wd('fn', 1), Wd('control', 1), Wd('option', 1), Wd('command', 1.25), { l: '', w: 5, t: 'space' }, Wd('command', 1.25), Wd('option', 1), { l: '', w: 3, t: 'arrows' }],
];
const KW = 0.2715, U = KW / 14.5, GAP = 0.0024, KH = 0.0012, KB = 0.0003, KR = 0.0021;
const KZ0 = -LAP.D / 2 + 0.0145; // back edge of the keyboard (hinge side)

function monogramCanvas(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), k = size / 40;
  g.strokeStyle = '#fff'; g.lineWidth = 2.6 * k; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(4 * k, 36 * k); g.lineTo(14 * k, 4 * k); g.lineTo(20 * k, 4 * k); g.lineTo(30 * k, 36 * k);
  g.moveTo(8.5 * k, 24 * k); g.lineTo(25.5 * k, 24 * k);
  g.moveTo(36 * k, 4 * k); g.lineTo(36 * k, 28 * k); g.quadraticCurveTo(36 * k, 36 * k, 28 * k, 36 * k); g.lineTo(24 * k, 36 * k);
  g.stroke();
  return c;
}

function legendCanvas(keys) {
  const CW = 2048, CH = Math.round(CW * (6 / 14.5)), px = CW / KW;
  const c = document.createElement('canvas'); c.width = CW; c.height = CH;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const font = (s, w = 500) => `${w} ${Math.round(s)}px "Mona Sans", "Helvetica Neue", Arial, sans-serif`;
  const up = U * px;
  for (const k of keys) {
    const x = (k.x + KW / 2) * px, y = (k.z - KZ0) * px, hw = (k.w / 2) * px, hd = (k.d / 2) * px;
    if (k.t === 'c') {
      if (k.s) {
        g.font = font(up * 0.2); g.fillText(k.s, x, y - up * 0.15);
        g.font = font(up * 0.22); g.fillText(k.l, x, y + up * 0.15);
      } else { g.font = font(up * 0.3); g.fillText(k.l, x, y + up * 0.01); }
    } else if (k.t === 'w') {
      g.font = font(up * 0.165);
      const right = k.x > 0;
      g.textAlign = right ? 'right' : 'left';
      g.fillText(k.l, right ? x + hw - up * 0.12 : x - hw + up * 0.12, y + hd - up * 0.17);
      g.textAlign = 'center';
    } else if (k.t === 'f') { g.font = font(up * 0.16); g.fillText(k.l, x, y + hd - up * 0.17); }
    else if (k.t === 'arrow') { g.font = font(up * 0.17); g.fillText(k.l, x, y); }
  }
  return c;
}

function grilleCanvas() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 660;
  const g = c.getContext('2d'); g.fillStyle = '#fff';
  for (let row = 0, y = 4; y < 658; y += 6.2, row++) {
    for (let x = 5 + (row % 2) * 3.1; x < 61; x += 6.2) { g.beginPath(); g.arc(x, y, 1.55, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

export function shadowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  // the shape is drawn off-canvas and only its blurred shadow lands inside (works in every browser)
  g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 46; g.shadowOffsetX = 1000;
  g.fillStyle = '#000';
  g.beginPath(); g.roundRect(52 - 1000, 60, 152, 136, 26); g.fill();
  return new THREE.CanvasTexture(c);
}

// ---------- the screen ----------
function screenMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uA: { value: null }, uB: { value: null }, uHasA: { value: 0 }, uHasB: { value: 0 },
      uCropA: { value: new THREE.Vector4(1, 1, 0, 0) }, uCropB: { value: new THREE.Vector4(1, 1, 0, 0) },
      uT: { value: 0 }, uGrid: { value: new THREE.Vector2(...LAP.GRID) }, uPower: { value: 1 },
      uBg: { value: new THREE.Color(0x0a0f1c) }, uDim: { value: 1 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uA, uB;
      uniform float uHasA, uHasB, uT, uPower, uDim;
      uniform vec4 uCropA, uCropB;
      uniform vec2 uGrid;
      uniform vec3 uBg;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 cell = floor(vUv * uGrid);
        // the same delay the particle for this cell uses: it lands at d + 0.5
        float arrive = hash(cell) * 0.35 + (cell.x + 0.5) / uGrid.x * 0.25 + 0.5;
        float k = step(arrive, uT);
        vec3 a = uHasA > 0.5 ? texture2D(uA, vUv * uCropA.xy + uCropA.zw).rgb : uBg;
        vec3 b = uHasB > 0.5 ? texture2D(uB, vUv * uCropB.xy + uCropB.zw).rgb : uBg;
        vec3 col = mix(a, b, k);
        col += k * exp(-(uT - arrive) * 24.0) * vec3(0.5, 0.58, 0.78);
        // waking up: light spreads from the middle
        float r = length((vUv - 0.5) * vec2(1.54, 1.0));
        col = mix(uBg * 0.12, col, smoothstep(r - 0.3, r, uPower * 1.3));
        col *= uDim;
        // a faint sheen on the glass
        col += vec3(0.03) * smoothstep(0.5, 1.3, vUv.x * 0.55 + vUv.y);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  });
}

/**
 * @param {{ legends?: boolean, shadows?: boolean, screen?: boolean, color?: number, lite?: boolean }} opts
 */
export function createLaptop({ legends = true, shadows = false, screen = true, color = 0xc5cad2, lite = false } = {}) {
  const { W, D, TB, TL, FH, SW, SH, TOP } = LAP;
  const mats = {
    alu: new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: 0.36 }),
    pad: new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.95), metalness: 0.6, roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    well: new THREE.MeshStandardMaterial({ color: 0x040507, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    key: new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.72, envMapIntensity: 0.55 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    hinge: new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.42, metalness: 0.35 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x010102, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.7 }),
    // layers that sit on another surface win the depth test by offset, not by a hair of distance
    top: new THREE.MeshPhysicalMaterial({ color: 0x010102, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
  };
  if (lite) for (const k in mats) mats[k] = new THREE.MeshLambertMaterial({ color: k === 'alu' ? 0x8d94a2 : mats[k].color, polygonOffset: mats[k].polygonOffset, polygonOffsetFactor: mats[k].polygonOffsetFactor, polygonOffsetUnits: mats[k].polygonOffsetUnits });
  const meshes = [];
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); meshes.push(m); return m; };

  const group = new THREE.Group();
  const body = new THREE.Group(); body.position.y = FH; group.add(body);

  // shell
  mesh(lay(slab(W, D, 0.0095, TB, 0.0016, 14, 4)), mats.alu, body);
  // keyboard well
  const well = mesh(flatRR(KW + 0.0042, 6 * U + 0.0042, 0.0032), mats.well, body);
  well.position.set(0, TB + 0.00004, KZ0 + 3 * U);
  // keycaps (merged into one mesh) + legend data
  const caps = [], keys = [];
  let idKey = null;
  const cap = (w, d, x, z) => {
    const g = lay(slab(w, d, Math.min(KR, w / 2 - 0.0003, d / 2 - 0.0003), KH, KB, 4, 2));
    g.translate(x, TB - 0.0005, z);
    caps.push(g);
  };
  ROWS.forEach((row, r) => {
    let x = -KW / 2;
    const z = KZ0 + U * (r + 0.5);
    for (const k of row) {
      const w = k.w * U, cx = x + w / 2;
      if (k.t === 'arrows') {
        const hw = U - GAP, hd = (U - GAP) / 2 - GAP / 4, off = (U - GAP) / 4 + GAP / 4;
        [[x + U / 2, z + off, '◀'], [x + U * 1.5, z - off, '▲'], [x + U * 1.5, z + off, '▼'], [x + U * 2.5, z + off, '▶']].forEach(([ax, az, l]) => {
          cap(hw, hd, ax, az); keys.push({ l, x: ax, z: az, w: hw, d: hd, t: 'arrow' });
        });
      } else if (k.t === 'id') idKey = { x: cx, z, w: w - GAP };
      else { cap(w - GAP, U - GAP, cx, z); keys.push({ ...k, x: cx, z, w: w - GAP, d: U - GAP }); }
      x += w;
    }
  });
  mesh(mergeGeometries(caps, false), mats.key, body);
  if (idKey) {
    const g = lay(slab(idKey.w, U - GAP, KR, KH, KB, 6, 2)); g.translate(idKey.x, TB - 0.0005, idKey.z);
    mesh(g, mats.glass, body);
  }
  if (legends) {
    const tex = new THREE.CanvasTexture(legendCanvas(keys));
    tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
    const lg = mesh(new THREE.PlaneGeometry(KW, 6 * U).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: 0xd9dee8, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), body);
    lg.position.set(0, TB - 0.0005 + KH + 0.00006, KZ0 + 3 * U);
  }
  // trackpad: a fine dark seam, then the glass surface
  const tpZ = KZ0 + 6 * U + 0.0063 + 0.0416;
  mesh(flatRR(0.1462, 0.0839, 0.0066), mats.dark, body).position.set(0, TB + 0.00003, tpZ);
  mesh(flatRR(0.1452, 0.0829, 0.0061), mats.pad, body).position.set(0, TB + 0.00007, tpZ);
  // speaker grilles
  const grille = new THREE.CanvasTexture(grilleCanvas());
  for (const s of [-1, 1]) {
    const m = mesh(new THREE.PlaneGeometry(0.0106, 6 * U).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x07080a, alphaMap: grille, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), body);
    m.position.set(s * (KW / 2 + 0.0098), TB + 0.00005, KZ0 + 3 * U);
  }
  // ports on the sides
  const port = (w, h, side, z, y = TB * 0.46) => {
    const m = mesh(new THREE.ShapeGeometry(rrect(w, h, h * 0.48), 6), mats.dark, body);
    m.rotation.y = side * Math.PI / 2; m.position.set(side * (W / 2 + 0.00006), y, z);
  };
  port(0.0086, 0.0026, -1, -0.062); port(0.0084, 0.003, -1, -0.04); port(0.0084, 0.003, -1, -0.026); port(0.0036, 0.0036, -1, 0.06);
  port(0.024, 0.0017, 1, -0.06); port(0.0084, 0.003, 1, -0.036); port(0.0142, 0.0042, 1, -0.016);
  // feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const f = mesh(new THREE.CylinderGeometry(0.0062, 0.0066, FH, 20), mats.hinge, group);
    f.position.set(sx * (W / 2 - 0.022), FH / 2, sz * (D / 2 - 0.021));
  }
  // hinge
  const hinge = mesh(new THREE.CylinderGeometry(0.0046, 0.0046, W - 0.052, 24).rotateZ(Math.PI / 2), mats.hinge, body);
  hinge.position.set(0, TB - 0.0016, -D / 2 + 0.0046);

  // ---------- lid ----------
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, FH + TB - 0.0006, -D / 2 + 0.0044); group.add(lidPivot);
  const shell = slab(W, D, 0.0095, TL, 0.0011, 14, 3); shell.translate(0, D / 2, -TL);
  mesh(shell, mats.alu, lidPivot);
  mesh(new THREE.ShapeGeometry(rrect(W - 0.0024, D - 0.0024, 0.0083), 12).translate(0, D / 2, 0.00012), mats.glass, lidPivot);
  const screenMat = screen ? screenMaterial() : null;
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat || new THREE.MeshBasicMaterial({ color: 0x0b1222, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  screenMesh.position.set(0, D - TOP - SH / 2, 0.00026); lidPivot.add(screenMesh);
  const notchH = 0.0074;
  const notch = mesh(new THREE.ShapeGeometry(rrect(0.0262, notchH, 0.0019), 8), mats.top, lidPivot);
  notch.position.set(0, D - TOP - notchH / 2 + 0.0016, 0.0004);
  const lens = mesh(new THREE.CircleGeometry(0.00078, 16), new THREE.MeshStandardMaterial({ color: 0x0b1020, emissive: 0x0d1630, roughness: 0.08, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }), lidPivot);
  lens.position.set(0, D - TOP - notchH / 2 + 0.0018, 0.00046);
  // monogram on the back of the lid
  const logoTex = new THREE.CanvasTexture(monogramCanvas()); logoTex.colorSpace = THREE.SRGBColorSpace;
  const logoMat = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false, color: 0xe9eef8, opacity: 0.9, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.044), logoMat);
  logo.rotation.y = Math.PI; logo.position.set(0, D * 0.53, -TL - 0.0001); lidPivot.add(logo);

  if (shadows) meshes.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });

  function setLid(angle) { lidPivot.rotation.x = Math.PI / 2 - angle; }
  setLid(1.88);

  return { group, body, lidPivot, screen: screenMesh, screenMat, logoMat, mats, setLid };
}
