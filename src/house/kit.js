// Byggklossar för pandahuset: material, mönster (canvas-texturer), former och sammanslagning av geometri.
import {
  Group, Mesh, MeshLambertMaterial, BoxGeometry, SphereGeometry, CylinderGeometry, PlaneGeometry,
  CanvasTexture, SRGBColorSpace, RepeatWrapping, Color, Sprite, SpriteMaterial
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const solids = []; // { x1, x2, z1, z2, off }
export const fades = {};  // nyckel -> { x1, x2, z, mats: [], op }

// ---------- Material ----------
const cache = {};
// bucket: 'static' eller en vägggrupp som kan bli genomskinlig
export let bucket = 'static';
export function setBucket(b) { bucket = b; }
export function M(c, o = {}) {
  const fade = bucket !== 'static';
  const key = (c && c.isColor ? c.getHex() : c) + JSON.stringify(o) + (fade ? '|' + bucket : '');
  if (!cache[key]) {
    const m = new MeshLambertMaterial(Object.assign({ color: o.map ? 0xffffff : c }, o));
    if (fade) { m.transparent = true; (fades[bucket].mats).push(m); }
    cache[key] = m;
  }
  return cache[key];
}

// ---------- Mönster ----------
const texCache = {};
function canvasTex(name, w, h, draw) {
  if (texCache[name]) return texCache[name];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.anisotropy = 4;
  return (texCache[name] = t);
}
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jitter = (hex, k) => { const c = new Color(hex); c.offsetHSL(0, 0, (rnd() - 0.5) * k); return '#' + c.getHexString(); };
export const TEX = {
  parkett: () => canvasTex('parkett', 256, 256, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 120;
      while (x < w) { const len = 90 + rnd() * 90; g.fillStyle = jitter('#c9a06c', 0.12); g.fillRect(x, r * rh, len, rh); g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(x, r * rh, 2, rh); x += len; }
      g.fillStyle = 'rgba(80,50,20,.4)'; g.fillRect(0, r * rh, w, 1.5);
    }
    for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(90,60,30,.06)'; g.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 30, 1); }
  }),
  ljusParkett: () => canvasTex('ljusParkett', 256, 256, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 120;
      while (x < w) { const len = 90 + rnd() * 90; g.fillStyle = jitter('#e6cfa6', 0.08); g.fillRect(x, r * rh, len, rh); g.fillStyle = 'rgba(120,90,50,.25)'; g.fillRect(x, r * rh, 2, rh); x += len; }
      g.fillStyle = 'rgba(120,90,50,.3)'; g.fillRect(0, r * rh, w, 1.5);
    }
  }),
  klinker: () => canvasTex('klinker', 128, 128, (g, w, h) => {
    g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = jitter('#ece7df', 0.05); g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  }),
  rutor: () => canvasTex('rutor', 128, 128, (g, w, h) => { // badrummets mönstrade golv
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#7fb8d9' : '#f4f9fc'; g.fillRect(x * 32, y * 32, 32, 32); }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
  }),
  betong: () => canvasTex('betong', 128, 128, (g, w, h) => {
    g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }),
  gras: () => canvasTex('gras', 128, 128, (g, w, h) => {
    g.fillStyle = '#86c48f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = rnd() < .5 ? 'rgba(60,130,70,.18)' : 'rgba(190,230,170,.18)'; g.fillRect(rnd() * w, rnd() * h, 1.5, 3 + rnd() * 3); }
  }),
  randMatta: () => canvasTex('randMatta', 128, 128, (g, w, h) => {
    const c = ['#e9c46a', '#f4a261', '#e76f51', '#f6efe4', '#2a9d8f'];
    for (let i = 0; i < 16; i++) { g.fillStyle = c[i % c.length]; g.fillRect(0, i * 8, w, 8); }
  }),
  blaMatta: () => canvasTex('blaMatta', 128, 128, (g, w, h) => {
    g.fillStyle = '#9ec5e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f6efe4'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#5a8fc4'; for (let y = 30; y < h - 20; y += 22) for (let x = 30; x < w - 20; x += 22) g.fillRect(x, y, 6, 6);
  }),
  gulMatta: () => canvasTex('gulMatta', 128, 128, (g, w, h) => {
    g.fillStyle = '#ffe8a3'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd166';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) { g.beginPath(); g.arc(x * 16 + 8, y * 16 + 8, 5, 0, 7); g.fill(); }
  }),
  kalender: () => canvasTex('kalender', 256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e76f51'; g.fillRect(0, 0, w, 50);
    g.fillStyle = '#fff'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText('VECKA', w / 2, 36);
    const d = ['MÅN', 'TIS', 'ONS', 'TOR', 'FRE', 'LÖR', 'SÖN'];
    g.font = 'bold 22px sans-serif';
    d.forEach((s, i) => { g.fillStyle = i > 4 ? '#e76f51' : '#264653'; g.fillText(s, w / 2, 82 + i * 26); });
  }),
  diagram: () => canvasTex('diagram', 256, 256, (g, w, h) => {
    g.fillStyle = '#fffdf5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#264653'; g.lineWidth = 4; g.beginPath(); g.moveTo(30, 20); g.lineTo(30, 226); g.lineTo(236, 226); g.stroke();
    [[3, '#ff8a5b'], [5, '#4ea8de'], [2, '#ffd166'], [4, '#52b788']].forEach(([v, c], i) => { g.fillStyle = c; g.fillRect(48 + i * 48, 226 - v * 38, 34, v * 38); });
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1; for (let v = 1; v <= 5; v++) { g.beginPath(); g.moveTo(30, 226 - v * 38); g.lineTo(236, 226 - v * 38); g.stroke(); }
  }),
  tavla: (i) => canvasTex('tavla' + i, 128, 96, (g, w, h) => {
    const bg = ['#bde0fe', '#ffe5d9', '#d8f3dc', '#fff1c1'][i % 4]; g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (i % 4 === 0) { g.fillStyle = '#95d5b2'; g.fillRect(0, 60, w, 36); g.fillStyle = '#ffd166'; g.beginPath(); g.arc(96, 28, 14, 0, 7); g.fill(); g.fillStyle = '#e63946'; g.fillRect(28, 38, 34, 26); g.fillStyle = '#7f5539'; g.beginPath(); g.moveTo(24, 40); g.lineTo(45, 22); g.lineTo(66, 40); g.fill(); }
    if (i % 4 === 1) { ['#e76f51', '#f4a261', '#2a9d8f'].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(30 + k * 34, 48, 18, 0, 7); g.fill(); }); }
    if (i % 4 === 2) { g.fillStyle = '#2d6a4f'; for (let k = 0; k < 5; k++) g.fillRect(14 + k * 22, 20 + (k % 2) * 10, 6, 70); g.fillStyle = '#52b788'; for (let k = 0; k < 10; k++) g.fillRect(8 + k * 11, 30 + (k % 3) * 15, 14, 4); }
    if (i % 4 === 3) { g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(64, 52, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 24, 0, 7); g.fill(); g.fillStyle = '#1b1b1b'; [[52, 50], [76, 50]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 6, 8, 0, 0, 7); g.fill(); }); g.beginPath(); g.arc(40, 26, 9, 0, 7); g.arc(88, 26, 9, 0, 7); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  })
};
export const TM = (name, arg) => M(0xffffff, { map: arg === undefined ? TEX[name]() : TEX[name](arg) });

// ---------- Former ----------
// Allt statiskt läggs i "staging" och slås ihop per material i merge(), så att surfplattan ritar få objekt.
export const staging = new Group();
export function mesh(geo, mat, x, y, z, parent = staging, flags = {}) {
  const m = new Mesh(geo, mat && mat.isMaterial ? mat : M(mat));
  m.position.set(x, y, z);
  m.castShadow = flags.cast !== false; m.receiveShadow = flags.receive !== false;
  m.userData.bucket = bucket;
  parent.add(m); return m;
}
// Låda med botten på y
export const B = (p, w, h, d, c, x, y, z, f) => mesh(new BoxGeometry(w, h, d), c, x, y + h / 2, z, p, f);
// Cylinder med botten på y
export const C = (p, rt, rb, h, c, x, y, z, seg = 16, f) => mesh(new CylinderGeometry(rt, rb, h, seg), c, x, y + h / 2, z, p, f);
// Klot med mitten på y
export const S = (p, r, c, x, y, z, sx = 1, sy = 1, sz = 1, seg = 14) => { const m = mesh(new SphereGeometry(r, seg, Math.max(6, seg * 0.7 | 0)), c, x, y, z, p); m.scale.set(sx, sy, sz); return m; };
export function solid(x1, x2, z1, z2) { const s = { x1: Math.min(x1, x2), x2: Math.max(x1, x2), z1: Math.min(z1, z2), z2: Math.max(z1, z2) }; solids.push(s); return s; }

// Möbel: lokal grupp (framsidan mot +z) placerad i (x, z) och vriden ry. fw x fd blir ett hinder.
export function place(x, z, ry, fw, fd, build) {
  const g = new Group(); g.position.set(x, 0, z); g.rotation.y = ry; staging.add(g);
  build(g);
  if (fw > 0) { const q = Math.abs(Math.round(ry / (Math.PI / 2))) % 2 === 1; const w = q ? fd : fw, d = q ? fw : fd; solid(x - w / 2, x + w / 2, z - d / 2, z + d / 2); }
  return g;
}
// Golv med upprepat mönster (rep = hur många enheter ett mönster täcker)
export function floor(x1, x2, z1, z2, mat, rep = 2, y = 0.004) {
  const w = x2 - x1, d = z2 - z1, geo = new PlaneGeometry(w, d), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * d / rep);
  const m = mesh(geo, mat, (x1 + x2) / 2, y, (z1 + z2) / 2, staging, { cast: false });
  m.rotation.x = -Math.PI / 2; return m;
}
export function sprite(canvasDraw, w, h, scale) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; canvasDraw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(scale, scale * h / w, 1); return s;
}

// Slå ihop allt i staging per (hink, material, skuggor)
export function merge(target) {
  staging.updateMatrixWorld(true);
  const groups = new Map();
  staging.traverse(o => {
    if (!o.isMesh) return;
    const k = `${o.userData.bucket}|${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`;
    if (!groups.has(k)) groups.set(k, { mat: o.material, cast: o.castShadow, rec: o.receiveShadow, geos: [] });
    const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    groups.get(k).geos.push(g);
  });
  let n = 0;
  for (const { mat, cast, rec, geos } of groups.values()) {
    const indexed = geos.every(g => g.index);
    const list = indexed ? geos : geos.map(g => g.index ? g.toNonIndexed() : g);
    const merged = mergeGeometries(list, false);
    if (!merged) continue;
    const m = new Mesh(merged, mat); m.castShadow = cast; m.receiveShadow = rec; m.matrixAutoUpdate = false;
    target.add(m); n++;
    list.forEach(g => g.dispose());
  }
  staging.clear();
  return n;
}
