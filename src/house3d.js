// Pandahuset i 3D (Three.js). Bygg om efter ändringar:
//   npx esbuild src/house3d.js --bundle --minify --format=esm --outfile=js/house3d.js
// Allt (panda, möbler, rum) byggs av enkla former i koden, så det finns inga modellfiler att ladda ner.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Group, Mesh,
  MeshLambertMaterial, MeshBasicMaterial, BoxGeometry, SphereGeometry, CylinderGeometry, CapsuleGeometry,
  ConeGeometry, TorusGeometry, PlaneGeometry, CircleGeometry, Sprite, SpriteMaterial, CanvasTexture,
  Vector3, Fog, SRGBColorSpace, Box3, AnimationMixer, LoopRepeat,
  Bone, Skeleton, SkinnedMesh, Uint16BufferAttribute, Float32BufferAttribute
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Egen pandamodell: lägg en fil som heter panda.glb i mappen models/ i repot.
// Finns den används den, annars pandan av enkla former nedan.
const MODEL_URL = new URL('../models/panda.glb', import.meta.url).href;
const MODEL_HEIGHT = 1.5;

// ---------- Planritning ----------
// X åt höger, Z nedåt på skärmen. Korridor z -2..2, rum norr (z -11..-2) och söder (z 2..11).
const ROOMS = [
  { id: 1, cx: 4.5, side: -1, name: 'Sifferhallen' },
  { id: 2, cx: 13.5, side: -1, name: 'Vardagsrummet' },
  { id: 3, cx: 13.5, side: 1, name: 'Köket' },
  { id: 4, cx: 22.5, side: -1, name: 'Pizzerian' },
  { id: 5, cx: 22.5, side: 1, name: 'Lekrummet' },
  { id: 6, cx: 31.5, side: -1, name: 'Verkstaden' },
  { id: 7, cx: 31.5, side: 1, name: 'Spelrummet' }
];
ROOMS.forEach(r => { r.cz = r.side * 6.5; r.doorZ = r.side * 2; });
const START = new Vector3(4.5, 0, 6.5);
const WALL_H = 1.6, LOW_H = 0.45, T = 0.3, DOOR = 2.2;

let built = false, running = false, raf = 0, last = 0;
let renderer, scene, camera, root, hud, card, cardKey = '', toast;
let panda, shapes, custom = null, rig = null, mixer = null, clips = {}, curClip = null, legs = [], arms = [], body, head;
const solids = []; // { x1, x2, z1, z2, off }
const doors = {};  // id -> { group, solid }
const mats = {};   // id -> { ring, icon }
const cups = {};   // id -> [mesh x3]
const pos = START.clone(); let heading = Math.PI, walkT = 0, speed = 0;
const input = { x: 0, z: 0 }, keys = {};

// ---------- Hjälpare ----------
const matCache = {};
const M = (c, o = {}) => { const k = (c && c.isColor ? c.getHex() : c) + JSON.stringify(o); return matCache[k] || (matCache[k] = new MeshLambertMaterial(Object.assign({ color: c }, o))); };
function add(geo, color, x, y, z, parent = root, o) { const m = new Mesh(geo, color && color.isMaterial ? color : M(color, o)); m.position.set(x, y, z); parent.add(m); return m; }
function box(w, h, d, color, x, y, z, solid = false, parent = root) {
  const m = add(new BoxGeometry(w, h, d), color, x, y + h / 2, z, parent);
  if (solid) solids.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 });
  return m;
}
// Vägg längs x (z fast) eller längs z (x fast), med valfria dörrhål [mitt, bredd]
function wallX(x1, x2, z, h, color, gaps = []) {
  let a = x1;
  gaps.sort((p, q) => p[0] - q[0]).concat([[x2 + 1e9, 0]]).forEach(([c, w]) => {
    const b = Math.min(c - w / 2, x2);
    if (b - a > 0.01) box(b - a, h, T, color, (a + b) / 2, 0, z, true);
    a = c + w / 2;
  });
}
function wallZ(z1, z2, x, h, color) { box(T, h, z2 - z1, color, x, 0, (z1 + z2) / 2, true); }

function canvasSprite(draw, w, h, scale) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(scale, scale * h / w, 1);
  return s;
}
const FONT = '"Nunito","Segoe UI",Roboto,system-ui,sans-serif';
function round(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function label(text, color = '#2d6a4f') {
  return canvasSprite((g, w, h) => {
    round(g, 6, 6, w - 12, h - 12, 40); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#1f2a24'; g.font = `800 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  }, 640, 140, 3.4);
}
function emoji(ch, scale = 1.3) {
  return canvasSprite((g, w, h) => { g.font = `110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 8); }, 140, 140, scale);
}
const lighten = (hex, k) => { const c = new Color(hex); c.lerp(new Color(0xffffff), k); return c; };

// ---------- Panda ----------
function makePanda() {
  const g = new Group();
  const W = 0xffffff, B = 0x222222;
  body = add(new SphereGeometry(0.42, 20, 16), W, 0, 0.68, 0, g); body.scale.set(1, 1.08, 0.92);
  add(new SphereGeometry(0.43, 20, 10, 0, Math.PI * 2, 0, 1.0), B, 0, 0.72, 0, body).scale.set(1.0, 0.7, 1.0); // svart axelband
  [-1, 1].forEach(s => {
    const leg = new Group(); leg.position.set(s * 0.2, 0.42, 0); g.add(leg);
    add(new CapsuleGeometry(0.14, 0.18, 4, 10), B, 0, -0.2, 0, leg); legs.push(leg);
    const arm = new Group(); arm.position.set(s * 0.38, 0.92, 0); g.add(arm);
    const a = add(new CapsuleGeometry(0.11, 0.26, 4, 10), B, s * 0.05, -0.2, 0.04, arm); a.rotation.z = s * 0.35; arms.push(arm);
  });
  head = new Group(); head.position.set(0, 1.3, 0.02); g.add(head);
  add(new SphereGeometry(0.38, 24, 18), W, 0, 0, 0, head).scale.set(1.08, 0.95, 1);
  [-1, 1].forEach(s => {
    add(new SphereGeometry(0.13, 12, 10), B, s * 0.29, 0.29, -0.02, head);
    const patch = add(new SphereGeometry(0.1, 12, 10), B, s * 0.14, 0.03, 0.31, head); patch.scale.set(0.95, 1.3, 0.55); patch.rotation.z = s * -0.5;
    add(new SphereGeometry(0.04, 8, 6), W, s * 0.14, 0.06, 0.37, head);
    add(new SphereGeometry(0.02, 6, 4), B, s * 0.14, 0.065, 0.405, head);
    add(new SphereGeometry(0.06, 8, 6), 0xff8fab, s * 0.25, -0.1, 0.27, head).scale.set(1, 0.6, 0.4);
  });
  add(new SphereGeometry(0.055, 10, 8), B, 0, -0.07, 0.37, head).scale.set(1.2, 0.8, 0.8);
  // Bambupinne i handen
  const bam = new Group(); bam.position.set(0, -0.42, 0.08); arms[1].add(bam);
  add(new CylinderGeometry(0.035, 0.035, 0.6, 6), 0x52b788, 0, 0.05, 0, bam).rotation.x = 1.2;
  return g;
}
function shadow() {
  const sh = new Mesh(new CircleGeometry(0.5, 20), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; return sh;
}
function loadCustomPanda() {
  new GLTFLoader().load(MODEL_URL, gltf => {
    const m = gltf.scene;
    // Skala till lagom höjd och ställ fötterna på golvet, mitt på pandans plats
    const b = new Box3().setFromObject(m), size = b.getSize(new Vector3());
    const k = MODEL_HEIGHT / (size.y || 1);
    m.scale.setScalar(k);
    const b2 = new Box3().setFromObject(m), c = b2.getCenter(new Vector3());
    m.position.set(-c.x, -b2.min.y, -c.z);
    custom = new Group(); custom.add(m); panda.add(custom);
    shapes.visible = false;
    if (!gltf.animations.length) { try { rig = autoRig(m); } catch (e) { console.warn('Pandahuset: kunde inte rigga modellen', e); } }
    if (gltf.animations.length) {
      mixer = new AnimationMixer(m);
      const find = re => gltf.animations.find(a => re.test(a.name));
      clips.walk = find(/walk|run|gallop|trot/i);
      clips.idle = find(/idle|stand|breath/i) || (clips.walk ? null : gltf.animations[0]);
    }
    console.info('Pandahuset: egen pandamodell inläst', gltf.animations.map(a => a.name));
  }, undefined, () => { /* ingen modellfil: behåll pandan av former */ });
}
// Modeller utan skelett: gör kroppen till en SkinnedMesh med ben för armar och ben,
// så att pandan kan gå på riktigt. Bygger på att modellen står i T-pose (armarna rakt ut).
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function autoRig(model) {
  let bodyMesh = null, most = 0;
  model.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) { const n = o.geometry.attributes.position.count; if (/body|kropp/i.test(o.name)) { bodyMesh = o; most = 1e12; } else if (n > most) { bodyMesh = o; most = n; } } });
  if (!bodyMesh) return null;
  const geo = bodyMesh.geometry.clone();
  geo.computeBoundingBox();
  const bb = geo.boundingBox, h = bb.max.y - bb.min.y, y0 = bb.min.y, cx = (bb.min.x + bb.max.x) / 2;
  const pos = geo.attributes.position, n = pos.count;
  // Bålens halva bredd mäts nedanför armarna
  let half = 0;
  for (let i = 0; i < n; i++) if (pos.getY(i) < y0 + 0.6 * h) half = Math.max(half, Math.abs(pos.getX(i) - cx));
  if ((bb.max.x - cx) < half * 1.5) return null; // inga utsträckta armar: rigga inte
  const hipY = y0 + 0.4 * h, shY = y0 + 0.84 * h, shX = half * 0.8, legX = half * 0.48;
  const root = new Bone(), spine = new Bone(), armL = new Bone(), armR = new Bone(), legL = new Bone(), legR = new Bone();
  root.position.set(cx, 0, 0);
  spine.position.set(0, hipY, 0); root.add(spine);
  armL.position.set(-shX, shY - hipY, 0); armR.position.set(shX, shY - hipY, 0); spine.add(armL, armR);
  legL.position.set(-legX, hipY, 0); legR.position.set(legX, hipY, 0); root.add(legL, legR);
  const bones = [root, spine, armL, armR, legL, legR];
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) - cx, y = pos.getY(i);
    const arm = smooth(half * 0.72, half * 1.05, Math.abs(x)) * smooth(y0 + 0.55 * h, y0 + 0.68 * h, y);
    const leg = (1 - arm) * smooth(hipY + 0.07 * h, hipY - 0.07 * h, y);
    const torso = 1 - arm - leg;
    si.set([1, x < 0 ? 2 : 3, x < 0 ? 4 : 5, 0], i * 4);
    sw.set([torso, arm, leg, 0], i * 4);
  }
  geo.setAttribute('skinIndex', new Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new Float32BufferAttribute(sw, 4));
  const sm = new SkinnedMesh(geo, bodyMesh.material);
  sm.name = bodyMesh.name; sm.frustumCulled = false;
  sm.position.copy(bodyMesh.position); sm.quaternion.copy(bodyMesh.quaternion); sm.scale.copy(bodyMesh.scale);
  sm.add(root);
  bodyMesh.parent.add(sm); bodyMesh.parent.remove(bodyMesh);
  sm.updateMatrixWorld(true);
  sm.bind(new Skeleton(bones));
  // Svansen: lite större så att den syns uppifrån, och den får vifta
  let tail = null;
  model.traverse(o => { if (o.isMesh && /tail|svans/i.test(o.name)) tail = o; });
  if (tail) {
    tail.geometry.computeBoundingBox();
    const c = tail.geometry.boundingBox.getCenter(new Vector3());
    tail.geometry.translate(-c.x, -c.y, -c.z); tail.position.add(c.clone().multiply(tail.scale));
    tail.scale.multiplyScalar(1.5);
  }
  return { armL, armR, legL, legR, spine, tail };
}
function playClip(name) {
  if (!mixer || curClip === name) return;
  const prev = curClip && clips[curClip] ? mixer.clipAction(clips[curClip]) : null;
  curClip = name;
  const clip = clips[name];
  if (!clip) { if (prev) prev.fadeOut(0.2); return; }
  const a = mixer.clipAction(clip); a.setLoop(LoopRepeat, Infinity); a.reset().fadeIn(0.2).play();
  if (prev) prev.fadeOut(0.2);
}

// ---------- Rum och inredning ----------
function decorate(r, A) {
  const x = r.cx, z = r.cz, s = r.side, back = z + s * 3.4; // nära bakväggen
  const dec = {
    1() { // Sifferhallen: tiostavar och kuber
      for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) box(0.32, 0.32, 0.32, 0xff8a5b, x - 3.5 + i * 0.45, k * 0.33, back, false);
      solids.push({ x1: x - 3.75, x2: x - 1.9, z1: back - 0.2, z2: back + 0.2 });
      for (let k = 0; k < 7; k++) box(0.32, 0.32, 0.32, 0xffc09f, x + 1.8 + (k % 4) * 0.45, Math.floor(k / 4) * 0.33, back, false);
      box(1.2, 0.5, 0.8, 0xffd6a5, x + 3.1, 0, z - s * 0.6, true);
      add(new CylinderGeometry(0.5, 0.5, 0.05, 20), 0xffe8d6, x + 3.1, 0.55, z - s * 0.6);
    },
    2() { // Vardagsrummet: soffa, matta, tv, växt
      box(3.2, 0.5, 1, 0x4ea8de, x, 0, back, true); box(3.2, 0.9, 0.3, 0x3a86c8, x, 0, back + s * 0.45);
      box(0.4, 0.75, 1, 0x3a86c8, x - 1.7, 0, back); box(0.4, 0.75, 1, 0x3a86c8, x + 1.7, 0, back);
      add(new CylinderGeometry(1.8, 1.8, 0.03, 32), 0xbde0fe, x, 0.02, z + s * 0.4).scale.set(1.2, 1, 0.7);
      box(1.6, 0.6, 0.5, 0x6d4c41, x - 3.2, 0, z - s * 1.6, true); box(1.3, 0.8, 0.08, 0x222222, x - 3.2, 0.6, z - s * 1.6);
      plant(x + 3.6, back - s * 0.2);
    },
    3() { // Köket: bänk, spis, bord med muffinsformar i grupper (3 x 4)
      box(4, 0.9, 0.8, 0xe9f5f2, x - 1, 0, back, true); box(4, 0.06, 0.85, 0x2a9d8f, x - 1, 0.9, back);
      box(1, 0.9, 0.8, 0x555555, x + 1.6, 0, back, true);
      [-0.25, 0.25].forEach(dx => add(new CylinderGeometry(0.16, 0.16, 0.03, 16), 0x222222, x + 1.6 + dx, 0.92, back));
      box(2.2, 0.75, 1.2, 0xd4a373, x + 2.4, 0, z - s * 1.2, true);
      for (let gi = 0; gi < 3; gi++) for (let k = 0; k < 4; k++) add(new SphereGeometry(0.1, 10, 8), [0xff8fab, 0xffd166, 0x95d5b2][gi], x + 1.6 + gi * 0.7 + (k % 2) * 0.22, 0.85, z - s * 1.2 - 0.2 + Math.floor(k / 2) * 0.3);
    },
    4() { // Pizzerian: runt bord med pizza i fjärdedelar, stolar
      add(new CylinderGeometry(1, 1, 0.08, 28), 0xffffff, x - 2.4, 0.8, back - s * 0.6); add(new CylinderGeometry(0.12, 0.12, 0.8, 10), 0x8d6e63, x - 2.4, 0.4, back - s * 0.6);
      solids.push({ x1: x - 3.4, x2: x - 1.4, z1: back - s * 0.6 - 1, z2: back - s * 0.6 + 1 });
      for (let q = 0; q < 4; q++) { const p = add(new CylinderGeometry(0.7, 0.7, 0.06, 20, 1, false, q * Math.PI / 2 + 0.04, Math.PI / 2 - 0.08), q === 0 ? 0xf4a261 : 0xe76f51, x - 2.4, 0.87, back - s * 0.6); p.position.y += q === 0 ? 0.06 : 0; }
      [[-1.4, 0], [-3.4, 0]].forEach(([dx]) => box(0.5, 0.45, 0.5, 0xe76f51, x + dx, 0, back - s * 0.6, false));
      box(1.6, 1.0, 0.8, 0x6d4c41, x + 3, 0, back, true); add(new CylinderGeometry(0.45, 0.5, 0.6, 16), 0x9c6644, x + 3, 1.3, back);
    },
    5() { // Lekrummet: balansvåg och mönsterklossar
      box(0.3, 0.7, 0.3, 0x40916c, x - 2.5, 0, back - s * 0.3, true);
      const beam = box(3, 0.12, 0.3, 0x52b788, x - 2.5, 0.7, back - s * 0.3); beam.rotation.z = 0.12;
      box(0.5, 0.5, 0.5, 0xff8a5b, x - 3.6, 0.9, back - s * 0.3); box(0.35, 0.35, 0.35, 0x4ea8de, x - 1.5, 0.8, back - s * 0.3); box(0.35, 0.35, 0.35, 0x4ea8de, x - 1.1, 0.75, back - s * 0.3);
      const cols = [0xff8a5b, 0x4ea8de, 0x4ea8de];
      for (let k = 0; k < 9; k++) {
        const c = cols[k % 3], px = x + 0.8 + (k % 5) * 0.55, pz = back - s * (Math.floor(k / 5) * 0.6);
        if (k % 3 === 0) add(new SphereGeometry(0.2, 12, 10), c, px, 0.2, pz); else box(0.36, 0.36, 0.36, c, px, 0, pz);
      }
      box(1, 0.4, 0.6, 0xffd166, x + 3.3, 0, z - s * 1.4, true);
    },
    6() { // Verkstaden: stor klocka, linjal, former
      const cl = new Group(); cl.position.set(x - 2.5, 1.6, back + s * 0.3); root.add(cl);
      add(new CylinderGeometry(0.9, 0.9, 0.12, 32), 0xffffff, 0, 0, 0, cl).rotation.x = Math.PI / 2;
      add(new TorusGeometry(0.9, 0.08, 8, 32), 0xf4a261, 0, 0, 0, cl);
      add(new BoxGeometry(0.08, 0.55, 0.05), 0x222222, 0, 0.22, -s * 0.09, cl);
      add(new BoxGeometry(0.4, 0.06, 0.05), 0x222222, 0.18, 0, -s * 0.1, cl);
      box(0.4, 1.0, 0.4, 0x8d6e63, x - 2.5, 0, back + s * 0.1, true);
      box(3.4, 0.08, 0.5, 0xffd166, x + 1.5, 0.8, back); box(3.6, 0.8, 0.8, 0x9c6644, x + 1.5, 0, back, true);
      for (let k = 0; k <= 10; k++) box(0.03, 0.02, 0.15, 0x222222, x + 0.2 + k * 0.26, 0.88, back - 0.15);
      add(new ConeGeometry(0.35, 0.7, 16), 0xe76f51, x + 3.2, 0.35, z - s * 1.2);
      add(new SphereGeometry(0.33, 16, 12), 0x4ea8de, x + 2.4, 0.33, z - s * 1.4);
      box(0.6, 0.6, 0.6, 0x52b788, x + 3.4, 0, z - s * 2.1, true);
    },
    7() { // Spelrummet: stapeldiagram och stora tärningar
      [2, 4, 3, 5].forEach((h, k) => box(0.5, h * 0.3, 0.5, [0xff8a5b, 0x4ea8de, 0xffd166, 0x52b788][k], x - 3.5 + k * 0.7, 0, back, false));
      solids.push({ x1: x - 3.8, x2: x - 1.1, z1: back - 0.3, z2: back + 0.3 });
      [[2.6, -1.3, 0.3], [3.4, -2.2, 0.8]].forEach(([dx, dz, rot]) => {
        const d = box(0.8, 0.8, 0.8, 0xffffff, x + dx, 0, z + s * dz, true); d.rotation.y = rot;
        [[0, 0.41, 0], [0.2, 0.41, 0.2], [-0.2, 0.41, -0.2]].forEach(([a, b, c]) => add(new SphereGeometry(0.07, 8, 6), 0x222222, a, b - 0.4 + 0.4, c, d).scale.set(1, 0.3, 1));
      });
      box(1.8, 0.7, 1, 0x43aa8b, x + 2.6, 0, back, true);
    }
  };
  dec[r.id]();
}
function plant(x, z) {
  add(new CylinderGeometry(0.3, 0.22, 0.5, 12), 0xb5838d, x, 0.25, z);
  for (let k = 0; k < 3; k++) {
    const st = add(new CylinderGeometry(0.05, 0.05, 1.6 + k * 0.3, 6), 0x52b788, x + (k - 1) * 0.12, 1 + k * 0.15, z);
    for (let j = 0; j < 3; j++) add(new SphereGeometry(0.16, 6, 4), 0x40916c, (j % 2 ? 0.15 : -0.15), -0.3 + j * 0.45, 0, st).scale.set(1.6, 0.35, 0.6);
  }
  solids.push({ x1: x - 0.35, x2: x + 0.35, z1: z - 0.35, z2: z + 0.35 });
}

function build() {
  scene = new Scene();
  scene.background = new Color(0xcfe8d5);
  scene.fog = new Fog(0xcfe8d5, 30, 60);
  root = new Group(); scene.add(root);
  scene.add(new HemisphereLight(0xffffff, 0x9fbfa6, 1.6));
  const sun = new DirectionalLight(0xffffff, 1.4); sun.position.set(-8, 20, 12); scene.add(sun);

  // Gräs och golv
  const grass = add(new PlaneGeometry(120, 120), 0x95d5b2, 18, -0.02, 0); grass.rotation.x = -Math.PI / 2;
  const floor = (w, d, c, x, z) => { const f = add(new PlaneGeometry(w, d), c, x, 0.005, z); f.rotation.x = -Math.PI / 2; return f; };
  floor(36, 4, 0xe8d5b7, 18, 0);
  floor(9, 9, 0xfff3d6, 4.5, 6.5);
  // Plankor i korridoren
  for (let i = 1; i < 18; i++) box(0.04, 0.005, 4, 0xd9c19a, i * 2, 0.005, 0);

  const wc = 0xfdf6ec, wo = 0xf0e2cf;
  // Ytterväggar (södra är låg så att kameran ser in)
  wallX(0, 36, -11, WALL_H, wo); wallZ(-11, 11, 0, WALL_H, wo); wallZ(-11, 11, 36, WALL_H, wo);
  wallX(0, 36, 11, LOW_H, wo);
  [9, 18, 27].forEach(x => { wallZ(-11, -2, x, WALL_H, wc); wallZ(2, 11, x, LOW_H * 2, wc); });
  wallX(0, 36, -2, WALL_H, wc, ROOMS.filter(r => r.side < 0).map(r => [r.cx, DOOR]));
  wallX(9, 36, 2, LOW_H * 2, wc, ROOMS.filter(r => r.side > 0).map(r => [r.cx, DOOR]));

  // Entrén
  plant(0.9, 10.1); plant(8.1, 10.1);
  const welcome = add(new PlaneGeometry(2, 1.2), 0x2d6a4f, 4.5, 0.012, 10.2); welcome.rotation.x = -Math.PI / 2;
  const sign = label('🐼 Pandahuset'); sign.position.set(4.5, 2.4, 2.4); root.add(sign);
  const tip = label('Gå in i ett rum!', '#ffb703'); tip.scale.multiplyScalar(0.7); tip.position.set(4.5, 1.6, 9); root.add(tip);

  ROOMS.forEach(r => {
    const A = Tasks.AREAS.find(a => a.id === r.id);
    floor(8.7, 8.7, lighten(A.color, 0.72), r.cx, r.cz);
    decorate(r, A);
    // Matta som startar övningen
    const ring = add(new CylinderGeometry(1.1, 1.1, 0.06, 32), A.color, r.cx, 0.03, r.cz);
    add(new CylinderGeometry(0.8, 0.8, 0.07, 32), lighten(A.color, 0.5), r.cx, 0.035, r.cz);
    const icon = emoji(A.icon, 1.2); icon.position.set(r.cx, 1.7, r.cz); root.add(icon);
    mats[r.id] = { ring, icon };
    // Pokaler för Brons, Silver, Guld
    cups[r.id] = [0, 1, 2].map(l => {
      const px = r.cx - 1.4 + l * 1.4, pz = r.cz + r.side * 2.0;
      box(0.5, 0.35, 0.5, 0xffffff, px, 0, pz, true);
      const cup = new Group(); cup.position.set(px, 0.35, pz); root.add(cup);
      add(new CylinderGeometry(0.12, 0.16, 0.08, 12), 0xffffff, 0, 0.04, 0, cup);
      add(new CylinderGeometry(0.04, 0.04, 0.16, 8), 0xffffff, 0, 0.16, 0, cup);
      add(new CylinderGeometry(0.22, 0.1, 0.3, 16), 0xffffff, 0, 0.38, 0, cup);
      return cup;
    });
    // Skylt ovanför dörren (syns från korridoren)
    const lb = label(`${A.icon} ${r.name}`, A.color); lb.position.set(r.cx, 2.5, r.doorZ - r.side * 0.4); root.add(lb);
    // Låst dörr
    const dg = new Group(); dg.position.set(r.cx, 0, r.doorZ); root.add(dg);
    box(DOOR, r.side < 0 ? WALL_H : LOW_H * 2 + 0.6, 0.18, A.color, 0, 0, 0, false, dg);
    add(new TorusGeometry(0.16, 0.05, 8, 16), 0xffb703, 0, 1.12, -r.side * 0.2, dg);
    box(0.42, 0.34, 0.12, 0xffb703, 0, 0.75, -r.side * 0.2, false, dg);
    const lockIcon = emoji('🔒', 0.9); lockIcon.position.set(0, 2.0, -r.side * 0.5); dg.add(lockIcon);
    const solid = { x1: r.cx - DOOR / 2, x2: r.cx + DOOR / 2, z1: r.doorZ - 0.25, z2: r.doorZ + 0.25 };
    solids.push(solid);
    doors[r.id] = { group: dg, solid };
  });

  panda = new Group(); shapes = makePanda(); panda.add(shapes, shadow()); root.add(panda);
  loadCustomPanda();
  camera = new PerspectiveCamera(50, 1, 0.5, 80);
}

// ---------- Tillstånd från appen ----------
const TROPHY = [0xcd7f32, 0xc9ced6, 0xffc300];
function refresh() {
  ROOMS.forEach(r => {
    const open = House.isOpen(r.id);
    doors[r.id].group.visible = !open;
    doors[r.id].solid.off = open;
    cups[r.id].forEach((cup, l) => {
      const won = Store.lv(r.id, l).passed;
      cup.traverse(m => { if (m.isMesh) m.material = won ? M(TROPHY[l]) : M(0xbbbbbb, { transparent: true, opacity: 0.35 }); });
    });
  });
  hud.querySelector('.hbam').textContent = `🎋 ${Store.s.stars}`;
  hud.querySelector('.hmed').textContent = `🏅 ${House.medals()} av 21`;
  cardKey = '';
}

// ---------- HUD och styrning ----------
function makeHud(box) {
  box.innerHTML = '';
  renderer = renderer || new WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  box.appendChild(renderer.domElement);
  hud = document.createElement('div'); hud.className = 'hud';
  hud.innerHTML = `<div class="htop"><button class="btn hmenu">📋 Meny</button><span class="pill hbam"></span><span class="pill hmed"></span></div>
    <div class="hcard" hidden></div><div class="htoast" hidden></div>
    <div class="joy" hidden><div class="knob"></div></div>`;
  box.appendChild(hud);
  card = hud.querySelector('.hcard'); toast = hud.querySelector('.htoast');
  hud.querySelector('.hmenu').onclick = () => House.exit();

  // Joystick: sätt fingret var som helst på skärmen och dra
  const joy = hud.querySelector('.joy'), knob = joy.querySelector('.knob'), R = 60;
  let pid = null, ox = 0, oy = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { pid = e.pointerId; ox = e.clientX; oy = e.clientY; cv.setPointerCapture(pid); joy.hidden = false; joy.style.left = ox + 'px'; joy.style.top = oy + 'px'; knob.style.transform = ''; hideToast(); };
  cv.onpointermove = e => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    input.x = dx / R; input.z = dy / R;
  };
  cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId !== pid) return; pid = null; input.x = input.z = 0; joy.hidden = true; };
}
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('resize', () => running && resize());

let toastTimer = 0;
function showToast(html, ms = 6000) { toast.innerHTML = html; toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms); }
function hideToast() { if (toast) toast.hidden = true; }

function setCard(key, html, onBtn) {
  if (key === cardKey) return;
  cardKey = key;
  if (!key) { card.hidden = true; return; }
  card.innerHTML = html; card.hidden = false;
  const b = card.querySelector('button'); if (b) b.onclick = onBtn;
}
const MED = ['🥉', '🥈', '🥇'];
function nearby() {
  for (const r of ROOMS) {
    const A = Tasks.AREAS.find(a => a.id === r.id);
    if (House.isOpen(r.id) && Math.hypot(pos.x - r.cx, pos.z - r.cz) < 1.25) {
      const med = [0, 1, 2].map(l => `<span class="${Store.lv(r.id, l).passed ? '' : 'dim'}">${MED[l]}</span>`).join('');
      return setCard('room' + r.id, `<span class="hic">${A.icon}</span><div><b>${A.name}</b><div>${med}</div></div><button class="btn primary big">Öva här!</button>`, () => House.practice(r.id));
    }
    if (!House.isOpen(r.id) && Math.abs(pos.x - r.cx) < 1.6 && Math.abs(pos.z - r.doorZ) < 1.6) {
      const st = House.lockState(r.id);
      if (st.ready) return setCard('key' + r.id, `<span class="hic">🔑</span><div><b>${r.name} är låst</b><p>Du har tillräckligt många medaljer! Lös nyckeluppgiften så öppnas dörren.</p></div><button class="btn gold big">Lös nyckeln</button>`, () => House.key(r.id));
      return setCard('lock' + r.id, `<span class="hic">🔒</span><div><b>${r.name} (${A.name})</b><p>${st.why}</p></div>`);
    }
  }
  setCard('');
}

// ---------- Rörelse ----------
const RAD = 0.42;
function collide(nx, nz) {
  for (const s of solids) {
    if (s.off) continue;
    const cx = Math.max(s.x1, Math.min(nx, s.x2)), cz = Math.max(s.z1, Math.min(nz, s.z2));
    if ((nx - cx) ** 2 + (nz - cz) ** 2 < RAD * RAD) return true;
  }
  return false;
}
function step(dt, t) {
  let ix = input.x, iz = input.z;
  if (keys.arrowleft || keys.a) ix = -1; if (keys.arrowright || keys.d) ix = 1;
  if (keys.arrowup || keys.w) iz = -1; if (keys.arrowdown || keys.s) iz = 1;
  const mag = Math.min(1, Math.hypot(ix, iz));
  const target = mag > 0.15 ? 4.2 * mag : 0;
  speed += (target - speed) * Math.min(1, dt * 10);
  if (mag > 0.15) {
    const want = Math.atan2(ix, iz);
    let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += d * Math.min(1, dt * 12);
    const vx = (ix / mag) * speed * dt, vz = (iz / mag) * speed * dt;
    if (!collide(pos.x + vx, pos.z)) pos.x += vx;
    if (!collide(pos.x, pos.z + vz)) pos.z += vz;
  }
  panda.position.set(pos.x, 0, pos.z);
  panda.rotation.y = heading;
  // Gång
  const k = Math.min(1, speed / 4.2);
  walkT += dt * (4 + speed * 2.4);
  const sw = Math.sin(walkT) * 0.7 * k;
  legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
  arms[0].rotation.x = -sw * 0.8; arms[1].rotation.x = sw * 0.8;
  body.position.y = 0.68 + Math.abs(Math.sin(walkT)) * 0.06 * k + Math.sin(t * 2) * 0.01;
  head.position.y = 1.3 + Math.abs(Math.sin(walkT)) * 0.05 * k + Math.sin(t * 2) * 0.015;
  head.rotation.z = Math.sin(t * 1.3) * 0.06 * (1 - k);
  if (custom) {
    if (mixer) { playClip(k > 0.2 ? 'walk' : 'idle'); mixer.update(dt); }
    // Utan gånganimation vaggar modellen lite när den går
    const wob = (mixer && clips.walk) ? 0 : rig ? 0.3 : 1;
    if (rig) {
      const s2 = Math.sin(walkT), idle = Math.sin(t * 1.6) * 0.05 * (1 - k);
      rig.armL.rotation.set(-s2 * 0.7 * k, 0, 1.2 + idle);
      rig.armR.rotation.set(s2 * 0.7 * k, 0, -1.2 - idle);
      rig.legL.rotation.x = s2 * 0.55 * k;
      rig.legR.rotation.x = -s2 * 0.55 * k;
      rig.spine.rotation.y = s2 * 0.08 * k;
      if (rig.tail) rig.tail.rotation.y = Math.sin(t * (4 + 6 * k)) * 0.5;
    }
    custom.rotation.z = Math.sin(walkT) * 0.12 * k * wob;
    custom.position.y = Math.abs(Math.sin(walkT)) * 0.08 * k * wob + Math.sin(t * 2) * 0.01;
  }
  // Mattor och ikoner gungar
  ROOMS.forEach(r => { const m = mats[r.id]; m.icon.position.y = 1.7 + Math.sin(t * 2 + r.id) * 0.12; m.icon.visible = House.isOpen(r.id); });
  // Kamera följer mjukt
  const portrait = camera.aspect < 1;
  const off = debug.camOff || (portrait ? [0, 17, 9.5] : [0, 13, 7.5]);
  const tx = pos.x + off[0], ty = off[1], tz = pos.z + off[2];
  const f = Math.min(1, dt * 4);
  camera.position.x += (tx - camera.position.x) * f; camera.position.y += (ty - camera.position.y) * f; camera.position.z += (tz - camera.position.z) * f;
  camera.lookAt(camera.position.x - off[0], 0.8, camera.position.z - off[2]);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
function loop(now) {
  if (!running) return;
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  step(dt, now / 1000);
  nearby();
  renderer.render(scene, camera);
}

let firstShow = true;
export function show(box) {
  if (!built) { build(); built = true; }
  if (!box.querySelector('canvas')) makeHud(box);
  refresh(); resize();
  camera.position.set(pos.x, 13, pos.z + 7.5);
  if (firstShow) { firstShow = false; showToast(`🐼 Hej! Dra med fingret på skärmen för att gå. Ställ dig på en lysande matta för att börja öva.`, 8000); }
  else { const fresh = ROOMS.find(r => House.isOpen(r.id) && !r.seen); if (fresh) { fresh.seen = true; showToast(`🎉 ${fresh.name} är öppet nu!`); } }
  ROOMS.forEach(r => { if (House.isOpen(r.id)) r.seen = true; });
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
}
export const debug = { pos, input, keys, camOff: null };
export function hide() { running = false; cancelAnimationFrame(raf); input.x = input.z = 0; }
