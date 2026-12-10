// Pandahuset: planlösning som en svensk villa, möbler, trädgård, saker att leka med och sifferkort att hitta.
import { Group, MeshLambertMaterial, MeshBasicMaterial, DoubleSide, RingGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, SphereGeometry, PlaneGeometry, Color, Vector3 } from 'three';
import { M, TM, B, C, S, mesh, place, floor, solid, solids, fades, setBucket, staging, sprite, rnd } from './kit.js';

export const WALL_H = 2.6, DOOR_H = 2.05, T = 0.2;
export const START = { x: 16, z: 9.5 };
const WALL = 0xf7f1e8, CAP = 0x8c7a66, FRAME = 0xffffff, WOOD = 0xb07d4f, DARKWOOD = 0x6d4c41, GLASS = 0xbfe3f2;

// Rummen (id = matteområde). x1..x2, z1..z2. Mattan (mat) startar övningen.
export const ROOMS = [
  { id: 1, name: 'Barnrummet', x1: 0, x2: 11, z1: 4, z2: 12, mat: [5.6, 8.2] },
  { id: 2, name: 'Vardagsrummet', x1: 21, x2: 32, z1: 4, z2: 12, mat: [25.4, 8.6] },
  { id: 3, name: 'Köket', x1: 21, x2: 32, z1: -4, z2: 4, mat: [24.2, 1.2] },
  { id: 4, name: 'Matsalen', x1: 11, x2: 21, z1: -12, z2: -4, mat: [16, -6.2] },
  { id: 5, name: 'Badrummet', x1: 0, x2: 11, z1: -4, z2: 4, mat: [6.2, 0.2] },
  { id: 6, name: 'Verkstaden', x1: 0, x2: 11, z1: -12, z2: -4, mat: [6.4, -7.6] },
  { id: 7, name: 'Spelrummet', x1: 21, x2: 32, z1: -12, z2: -4, mat: [25.8, -7.4] }
];
// Dörrar: rum som dörren leder in till, läge, och från vilket håll man kommer (ax, az)
export const DOORS = [
  { room: 1, x: 11, z: 8, along: 'z', w: 1.8, ax: 1, az: 0 },
  { room: 2, x: 21, z: 8, along: 'z', w: 3.6, ax: -1, az: 0, open: true },
  { room: 3, x: 26.5, z: 4, along: 'x', w: 5, ax: 0, az: 1, open: true },
  { room: 3, x: 21, z: 0, along: 'z', w: 1.8, ax: -1, az: 0, nolabel: true },
  { room: 4, x: 16, z: -4, along: 'x', w: 1.8, ax: 0, az: 1, lock: true },
  { room: 5, x: 11, z: 0, along: 'z', w: 1.8, ax: 1, az: 0, lock: true },
  { room: 6, x: 11, z: -8, along: 'z', w: 1.8, ax: 1, az: 0, lock: true },
  { room: 7, x: 30, z: -4, along: 'x', w: 1.8, ax: 0, az: 1, lock: true },
  { room: 0, x: 16, z: 4, along: 'x', w: 3.6, ax: 0, az: 1, open: true } // entré -> hall
];

export const interactives = []; // { x, z, r, kind, obj, cool, t, ... }
export const cards = [];        // sifferkort { n, x, z, sprite }
export const roomBits = {};     // id -> { icon, cups: [] , lockGroup, lockSolid }
export let root;

// ---------- Väggar ----------
// En vägg längs x (z fast) kan bli genomskinlig när den står mellan kameran och pandan.
let floorTag = ''; // 'u:' när övervåningen byggs
function wall(x1, z1, x2, z2, { gaps = [], wins = [], outer = false, frontDoor = null } = {}) {
  const alongX = z1 === z2;
  const len = alongX ? x2 - x1 : z2 - z1;
  const key = alongX ? `${floorTag}w:${z1}:${x1}` : 'static';
  if (alongX) fades[key] = { x1, x2, z: z1, mats: [], op: 1, lvl: floorTag ? 1 : 0 };
  setBucket(key);
  const at = (u, y, w, h, d, c) => alongX ? B(staging, w, h, d, c, x1 + u, y, z1) : B(staging, d, h, w, c, x1, y, z1 + u);
  const pts = [0, ...gaps.flatMap(([c, w]) => [c - w / 2, c + w / 2]), len];
  for (let i = 0; i < pts.length; i += 2) {
    const a = pts[i], b = pts[i + 1];
    if (b - a < 0.01) continue;
    at((a + b) / 2, 0, b - a, WALL_H, T, WALL);
    at((a + b) / 2, WALL_H, b - a + 0.02, 0.05, T + 0.04, CAP);
    if (alongX) solid(x1 + a, x1 + b, z1 - T / 2, z1 + T / 2); else solid(x1 - T / 2, x1 + T / 2, z1 + a, z1 + b);
  }
  gaps.forEach(([c, w]) => {
    at(c, DOOR_H, w, WALL_H - DOOR_H, T, WALL);
    at(c, WALL_H, w + 0.02, 0.05, T + 0.04, CAP);
    at(c - w / 2 + 0.04, 0, 0.08, DOOR_H, T + 0.06, FRAME); at(c + w / 2 - 0.04, 0, 0.08, DOOR_H, T + 0.06, FRAME);
    at(c, DOOR_H - 0.08, w, 0.08, T + 0.06, FRAME);
  });
  wins.forEach(([c, w]) => {
    at(c, 0.95, w, 1.0, T + 0.04, GLASS);
    at(c, 0.9, w + 0.12, 0.08, T + 0.14, FRAME); at(c, 1.95, w + 0.12, 0.08, T + 0.1, FRAME);
    at(c - w / 2, 0.95, 0.07, 1.0, T + 0.1, FRAME); at(c + w / 2, 0.95, 0.07, 1.0, T + 0.1, FRAME); at(c, 0.95, 0.05, 1.0, T + 0.08, FRAME);
    if (outer) { // blomlåda på utsidan... nej, fönsterbräda inne
      const side = alongX ? (z1 > 0 ? -1 : 1) : (x1 > 0 ? -1 : 1);
      if (alongX) B(staging, w + 0.2, 0.05, 0.18, FRAME, x1 + c, 0.88, z1 + side * 0.15); else B(staging, 0.18, 0.05, w + 0.2, FRAME, x1 + side * 0.15, 0.88, z1 + c);
    }
  });
  if (frontDoor !== null && alongX) { // öppen ytterdörr
    const hx = x1 + frontDoor - 0.85;
    B(staging, 0.07, 2.0, 1.2, 0x7a4a2b, hx + 0.06, 0, z1 - 0.7); B(staging, 0.02, 0.35, 0.5, GLASS, hx + 0.1, 1.4, z1 - 0.7);
    S(staging, 0.05, 0xffc300, hx + 0.12, 1.0, z1 - 1.2);
    solid(hx, hx + 0.12, z1 - 1.3, z1 - 0.1);
  }
  setBucket('static');
}

// Höga möbler vid en vägg som kan bli genomskinlig följer med väggen
function inWallBucket(key, fn) { setBucket(key); fn(); setBucket('static'); }

// ---------- Dörrar och lådor som går att öppna (tryck på dem) ----------
// kind 'door': vrids kring gångjärnet (px,py,pz) med amt radianer. kind 'drawer': dras ut amt meter framåt.
export const openables = [];
const _ov = new Vector3();
function opener(g, o) {
  const pg = new Group(); pg.position.copy(g.position); pg.rotation.copy(g.rotation); root.add(pg);
  const pv = new Group(); pv.position.set(o.px, o.py, o.pz); pg.add(pv);
  o.build(pv);
  pg.updateMatrixWorld(true); pg.localToWorld(_ov.set(o.px, o.py, o.pz));
  const op = { pivot: pv, kind: o.kind, amt: o.amt, open: 0, want: 0, x: _ov.x, z: _ov.z, msg: o.msg, lvl: floorTag ? 1 : 0 };
  pv.traverse(m => { if (m.isMesh) m.userData.openable = op; });
  openables.push(op); return op;
}
// Skåplucka med mörkt skåp bakom. hinge: +1 = gångjärn till höger
function cabDoor(g, x, y, z, w, h, color, hinge, msg) {
  B(g, w - 0.04, h - 0.04, 0.01, 0x3b2f2a, x, y + 0.02, z - 0.006); // mörkt inuti
  return opener(g, { kind: 'door', px: x + hinge * w / 2, py: y, pz: z, amt: hinge * 1.9, msg, build: pv => {
    B(pv, w, h, 0.02, color, -hinge * w / 2, 0, 0.01); B(pv, 0.03, 0.2, 0.03, 0xaaaaaa, -hinge * (w - 0.08), h / 2 - 0.1, 0.035);
  } });
}
const CAB_MSG = ['🍽️ Tallrikar! 3 i ena högen och 3 i andra: 3 + 3 = 6.', '🥫 Burkar i 2 rader med 4 i varje: 4 + 4 = 8.', '🥣 5 skålar och 5 till: 5 + 5 = 10.', '🫖 En tekanna och 4 koppar. 4 + 1 = 5 saker.', '🍝 Pasta! 2 paket med 10 bitar… nej, med många bitar!', '🧂 Salt och peppar, ett par = 2.', '🥄 10 skedar ligger i rad. Räkna i 2-steg: 2, 4, 6, 8, 10!'];
const pickMsg = (arr, i) => arr[i % arr.length];

// ---------- Små möbler ----------
const PAL = [0xe76f51, 0xf4a261, 0xe9c46a, 0x2a9d8f, 0x264653, 0x8ecae6, 0xffafcc, 0x95d5b2];
function rug(x, z, w, d, tex, ry = 0) { const m = floor(-w / 2, w / 2, -d / 2, d / 2, TM(tex), Math.max(w, d), 0.012); m.position.set(x, 0.012, z); m.rotation.z = ry; }
function roundRug(x, z, r, c) { const m = mesh(new CylinderGeometry(r, r, 0.02, 32), c, x, 0.012, z, staging, { cast: false }); return m; }
function plant(x, z, big = false) {
  place(x, z, 0, 0.6, 0.6, g => {
    C(g, 0.26, 0.2, 0.45, 0xc8745a, 0, 0, 0, 12);
    C(g, 0.25, 0.25, 0.04, 0x5b4636, 0, 0.42, 0, 12);
    const h = big ? 1.6 : 1.0;
    for (let i = 0; i < (big ? 7 : 5); i++) { const a = i * 2.4, r = 0.18 + rnd() * 0.1; S(g, big ? 0.32 : 0.24, i % 2 ? 0x40916c : 0x52b788, Math.cos(a) * r, 0.6 + (i / 6) * h, Math.sin(a) * r, 1, 1.3, 1, 8); }
  });
}
function bamboo(x, z) {
  place(x, z, 0, 0.6, 0.6, g => {
    C(g, 0.3, 0.24, 0.5, 0xf6efe4, 0, 0, 0, 14);
    for (let i = 0; i < 4; i++) {
      const dx = (i % 2 ? 0.1 : -0.1), dz = (i < 2 ? 0.08 : -0.08), h = 1.6 + i * 0.25;
      C(g, 0.04, 0.045, h, 0x74c69d, dx, 0.45, dz, 6);
      for (let k = 1; k < 4; k++) { C(g, 0.05, 0.05, 0.03, 0x40916c, dx, 0.45 + k * h / 4, dz, 6); }
      S(g, 0.12, 0x52b788, dx + 0.12, 0.45 + h, dz, 2, 0.3, 0.7, 6);
    }
  });
}
function sofa(x, z, ry, color, w = 2.4) {
  const dark = new Color(color).multiplyScalar(0.85).getHex();
  return place(x, z, ry, w, 0.95, g => {
    B(g, w, 0.42, 0.95, dark, 0, 0.08, 0); B(g, w, 0.55, 0.25, dark, 0, 0.45, -0.35);
    B(g, 0.22, 0.32, 0.95, dark, -w / 2 + 0.11, 0.45, 0); B(g, 0.22, 0.32, 0.95, dark, w / 2 - 0.11, 0.45, 0);
    const cw = (w - 0.44) / 2; for (let i = 0; i < 2; i++) B(g, cw - 0.04, 0.14, 0.65, color, (i ? 1 : -1) * cw / 2, 0.5, 0.1);
    B(g, 0.45, 0.4, 0.14, 0xffd166, -w / 2 + 0.6, 0.62, -0.18); B(g, 0.45, 0.4, 0.14, 0xffafcc, w / 2 - 0.6, 0.62, -0.18);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => C(g, 0.04, 0.03, 0.08, DARKWOOD, a * (w / 2 - 0.12), 0, b * 0.36, 6));
  });
}
function armchair(x, z, ry, color) {
  return place(x, z, ry, 1, 0.95, g => {
    B(g, 1, 0.42, 0.9, color, 0, 0.1, 0); B(g, 1, 0.6, 0.22, color, 0, 0.45, -0.34);
    B(g, 0.18, 0.3, 0.9, color, -0.41, 0.45, 0); B(g, 0.18, 0.3, 0.9, color, 0.41, 0.45, 0);
    B(g, 0.62, 0.12, 0.6, 0xf6efe4, 0, 0.52, 0.06);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => C(g, 0.035, 0.03, 0.1, DARKWOOD, a * 0.4, 0, b * 0.35, 6));
  });
}
function table(x, z, ry, w, d, h = 0.75, top = WOOD) {
  return place(x, z, ry, w, d, g => {
    B(g, w, 0.06, d, top, 0, h - 0.06, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B(g, 0.07, h - 0.06, 0.07, top, a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08)));
  });
}
function chair(x, z, ry, c = WOOD) {
  return place(x, z, ry, 0.5, 0.5, g => {
    B(g, 0.46, 0.05, 0.46, c, 0, 0.44, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B(g, 0.05, 0.44, 0.05, c, a * 0.19, 0, b * 0.19));
    B(g, 0.46, 0.5, 0.05, c, 0, 0.49, -0.2);
  });
}
function bookshelf(x, z, ry, w = 1.2, h = 1.9) {
  return place(x, z, ry, w, 0.4, g => {
    B(g, w, h, 0.36, 0xf6efe4, 0, 0, 0);
    const rows = Math.floor(h / 0.45);
    for (let r = 0; r < rows; r++) {
      const y = 0.08 + r * 0.45; let u = -w / 2 + 0.08;
      B(g, w - 0.08, 0.03, 0.32, 0xe6dccb, 0, y - 0.03, 0.02);
      while (u < w / 2 - 0.15) { const bw = 0.06 + rnd() * 0.07, bh = 0.25 + rnd() * 0.1; B(g, bw, bh, 0.24, PAL[(rnd() * PAL.length) | 0], u + bw / 2, y, 0.04); u += bw + 0.01; if (rnd() < 0.15) u += 0.12; }
    }
  });
}
function floorLamp(x, z, shade = true, warm = 0xfff3c4) {
  place(x, z, 0, 0.4, 0.4, g => {
    C(g, 0.18, 0.2, 0.04, 0x333333, 0, 0, 0, 12); C(g, 0.02, 0.02, 1.5, 0x333333, 0, 0.04, 0, 6);
    if (shade) C(g, 0.16, 0.26, 0.32, M(warm, { emissive: 0x5a4a20 }), 0, 1.45, 0, 16);
  });
}
function picture(x, y, z, ry, i, w = 0.8, h = 0.6) {
  place(x, z, ry, 0, 0, g => {
    B(g, w + 0.08, h + 0.08, 0.04, 0x3d2b1f, 0, y - 0.04, 0);
    const p = mesh(new PlaneGeometry(w, h), TM('tavla', i), 0, y + h / 2, 0.025, g, { cast: false });
  });
}
function bed(x, z, ry, duvet) {
  return place(x, z, ry, 1.25, 2.15, g => {
    B(g, 1.25, 0.3, 2.1, 0xf6efe4, 0, 0.05, 0);
    B(g, 1.25, 0.9, 0.08, 0xf6efe4, 0, 0, -1.05);
    B(g, 1.15, 0.18, 1.95, 0xffffff, 0, 0.35, 0.02);
    B(g, 1.18, 0.12, 1.3, duvet, 0, 0.5, 0.35);
    B(g, 0.6, 0.13, 0.35, 0xffffff, 0, 0.52, -0.72);
    S(g, 0.16, 0x222222, 0.35, 0.72, -0.55, 1, 1, 1, 10); S(g, 0.12, 0xffffff, 0.35, 0.72, -0.4, 1, 1, 1, 8); // gosedjur
  });
}
function kitchenRun(x1, x2, z, side) { // bänk längs vägg; side = riktning ut från väggen (+1/-1)
  const w = x2 - x1, cx = (x1 + x2) / 2, d = 0.65;
  place(cx, z + side * d / 2, side > 0 ? 0 : Math.PI, w, d, g => {
    B(g, w, 0.86, d - 0.04, 0xfdfcfa, 0, 0, -0.02);
    B(g, w, 0.05, d, 0x3d405b, 0, 0.86, 0);
  });
  const kg = place(cx, z + side * d / 2, side > 0 ? 0 : Math.PI, 0, 0, () => {});
  let i = 0; for (let u = -w / 2 + 0.3; u < w / 2; u += 0.6, i++) cabDoor(kg, u, 0.1, d / 2 - 0.01, 0.56, 0.7, 0xf2efe9, i % 2 ? 1 : -1, pickMsg(CAB_MSG, i));
  inWallBucket(`w:${z}:21`, () => place(cx, z + side * d / 2, side > 0 ? 0 : Math.PI, 0, 0, g => { // överskåp
    B(g, w, 0.65, 0.33, 0xfdfcfa, 0, 1.55, -d / 2 + 0.16);
    for (let u = -w / 2 + 0.3; u < w / 2; u += 0.6) B(g, 0.56, 0.6, 0.02, 0xf2efe9, u, 1.57, -d / 2 + 0.34);
  }));
}
function cupShelf(id, x, z, ry) {
  const cups = [];
  place(x, z, ry, 1.7, 0.45, g => {
    B(g, 1.7, 0.55, 0.42, 0xfdfcfa, 0, 0, 0);
    B(g, 1.74, 0.04, 0.46, WOOD, 0, 0.55, 0);
  });
  for (let l = 0; l < 3; l++) {
    const c = new Group();
    const lx = (l - 1) * 0.52, cs = Math.cos(ry), sn = Math.sin(ry);
    c.position.set(x + lx * cs, 0.59, z - lx * sn);
    const mt = M(0xbbbbbb);
    const parts = [
      new BoxGeometry(0.22, 0.06, 0.22), new CylinderGeometry(0.035, 0.035, 0.14, 8), new CylinderGeometry(0.17, 0.08, 0.24, 16)
    ];
    [[0, 0.03], [1, 0.13], [2, 0.32]].forEach(([i, y]) => { const m = mesh(parts[i], mt, 0, y, 0, c); });
    [-1, 1].forEach(s => { const h = mesh(new TorusGeometry(0.06, 0.015, 6, 12, Math.PI), mt, s * 0.17, 0.32, 0, c); h.rotation.z = s * -Math.PI / 2; });
    root.add(c); cups.push(c);
  }
  return cups;
}

// ---------- Rummen ----------
function barnrummet() {
  floor(0, 11, 4, 12, TM('ljusParkett'), 2.2);
  roundRug(5.6, 8.2, 1.9, 0xffc8dd);
  bed(1.6, 5.4, 0, 0xffafcc);
  place(0.6, 10, Math.PI / 2, 1.3, 0.65, g => { B(g, 1.3, 0.06, 0.65, 0xf6efe4, 0, 0.68, 0); B(g, 0.06, 0.68, 0.6, 0xf6efe4, -0.6, 0, 0); B(g, 0.06, 0.68, 0.6, 0xf6efe4, 0.6, 0, 0); B(g, 0.35, 0.25, 0.25, 0x8ecae6, 0.3, 0.74, -0.1); });
  chair(1.35, 10, -Math.PI / 2, 0xffafcc);
  // Tiotalsstavar och ental (räknematerial)
  for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) B(staging, 0.16, 0.16, 0.16, 0xff8a5b, 7.6 + r * 0.22, k * 0.165, 4.35);
  solid(7.4, 8.6, 4.1, 4.6);
  for (let k = 0; k < 6; k++) B(staging, 0.16, 0.16, 0.16, 0xffc09f, 8.8 + (k % 3) * 0.2, Math.floor(k / 3) * 0.165, 4.35);
  // Kulram
  place(10.2, 11.2, -Math.PI * 0.75, 0.9, 0.4, g => {
    B(g, 0.06, 0.9, 0.06, WOOD, -0.42, 0, 0); B(g, 0.06, 0.9, 0.06, WOOD, 0.42, 0, 0); B(g, 0.9, 0.06, 0.3, WOOD, 0, 0, 0);
    for (let r = 0; r < 5; r++) { B(g, 0.84, 0.015, 0.015, 0x888888, 0, 0.2 + r * 0.14, 0); for (let k = 0; k < 10; k++) S(g, 0.035, k < 5 ? 0xe63946 : 0xf6efe4, -0.32 + k * 0.05 + (k >= 5 ? 0.12 : 0), 0.205 + r * 0.14, 0, 1, 1, 1, 6); }
  });
  // Leksakshylla
  place(3.4, 11.65, Math.PI, 1.8, 0.45, g => {
    B(g, 1.8, 0.03, 0.42, 0xf6efe4, 0, 0, 0); B(g, 1.8, 0.03, 0.42, 0xf6efe4, 0, 0.67, 0); B(g, 1.72, 0.03, 0.4, 0xe6dccb, 0, 0.34, 0.01);
    B(g, 0.04, 0.7, 0.42, 0xf6efe4, -0.88, 0, 0); B(g, 0.04, 0.7, 0.42, 0xf6efe4, 0.88, 0, 0); B(g, 1.8, 0.7, 0.02, 0xe6dccb, 0, 0, -0.2);
    S(g, 0.12, 0xff8fab, -0.5, 0.52, 0, 1, 1, 1, 10); S(g, 0.12, 0x8ecae6, 0.1, 0.52, 0, 1, 1, 1, 10);
  });
  const toyG = place(3.4, 11.65, Math.PI, 0, 0, () => {});
  [[0xe63946, 4, '🧱 4 klossar i den röda lådan!'], [0x4ea8de, 6, '🔵 6 kulor i den blå lådan. 3 + 3 = 6.'], [0xffd166, 5, '⭐ 5 stjärnor i den gula lådan, lika många som fingrar på en hand!'], [0x52b788, 3, '🦖 3 dinosaurier i den gröna lådan. Rawr!']].forEach(([c, n, msg], i) => {
    opener(toyG, { kind: 'drawer', px: -0.6 + i * 0.4, py: 0.05, pz: 0.02, amt: 0.32, msg, build: pv => {
      B(pv, 0.32, 0.05, 0.3, c, 0, 0, 0); B(pv, 0.32, 0.28, 0.03, c, 0, 0, 0.135); B(pv, 0.32, 0.28, 0.03, c, 0, 0, -0.135); B(pv, 0.03, 0.28, 0.3, c, -0.145, 0, 0); B(pv, 0.03, 0.28, 0.3, c, 0.145, 0, 0);
      S(pv, 0.035, 0xffffff, 0, 0.22, 0.152, 1, 1, 0.4, 8); // handtag
      for (let k = 0; k < n; k++) S(pv, 0.045, [0xffffff, 0xffd166, 0xff8fab, 0x95d5b2][k % 4], -0.08 + (k % 3) * 0.08, 0.1 + Math.floor(k / 3) * 0.07, -0.05 + (k % 2) * 0.08, 1, 1, 1, 8);
    } });
  });
  picture(4.2, 1.3, 4.12, 0, 3); picture(0.12, 1.3, 6.0, Math.PI / 2, 1);
  plant(10.4, 4.6);
  roomBits[1].cups = cupShelf(1, 5.2, 4.32, 0);
}
function vardagsrummet() {
  floor(21, 32, 4, 12, TM('parkett'), 2.4);
  rug(28.6, 8.6, 3.2, 3.8, 'blaMatta');
  sofa(31.4, 8.6, -Math.PI / 2, 0x6c9bd2);
  table(28.7, 8.6, 0, 0.8, 1.4, 0.4, 0xf6efe4);
  armchair(28.6, 11.2, Math.PI, 0xe9c46a);
  // Kakelugn i hörnet
  place(31.2, 4.85, -Math.PI / 4, 0.9, 0.9, g => {
    C(g, 0.45, 0.5, 0.25, 0xe8e2d6, 0, 0, 0, 12); C(g, 0.4, 0.42, 1.7, 0xfdfbf7, 0, 0.25, 0, 12);
    for (let k = 0; k < 6; k++) C(g, 0.425, 0.425, 0.03, 0x8ecae6, 0, 0.35 + k * 0.28, 0, 12);
    C(g, 0.47, 0.4, 0.18, 0xe8e2d6, 0, 1.95, 0, 12); S(g, 0.12, 0xe8e2d6, 0, 2.2, 0, 1, 1, 1, 8);
    B(g, 0.3, 0.3, 0.05, 0x333333, 0, 0.45, 0.4);
  });
  inWallBucket('w:12:0', () => bookshelf(23.4, 11.72, Math.PI, 1.4, 1.9));
  const tvb = place(26.6, 11.7, Math.PI, 1.6, 0.4, g => { B(g, 1.6, 0.45, 0.4, DARKWOOD, 0, 0, -0.02); });
  [['🎮 Spelkontroller! 2 st, en till dig och en till mig.', -0.4], ['📀 10 filmer i en rad. Den femte är pandafilmen!', 0.4]].forEach(([msg, x]) => opener(tvb, { kind: 'drawer', px: x, py: 0.06, pz: 0.0, amt: 0.28, msg, build: pv => {
    B(pv, 0.74, 0.3, 0.03, 0x8d6e63, 0, 0, 0.17); B(pv, 0.7, 0.03, 0.34, 0x5d4037, 0, 0, 0); B(pv, 0.2, 0.03, 0.03, 0xd9b38c, 0, 0.2, 0.2);
    for (let k = 0; k < 4; k++) B(pv, 0.12, 0.06, 0.16, [0x2b2d42, 0x4ea8de, 0xe63946, 0xffd166][k], -0.24 + k * 0.16, 0.03, 0);
  } }));
  floorLamp(31.4, 11.4, false); plant(21.7, 11.3, true);
  picture(31.88, 1.35, 8.4, -Math.PI / 2, 0, 1.0, 0.7); picture(31.88, 1.35, 9.8, -Math.PI / 2, 2, 0.7, 0.5);
  roomBits[2].cups = cupShelf(2, 22.6, 4.32, 0);
}
function koket() {
  floor(21, 32, -4, 4, TM('klinker'), 1.2);
  kitchenRun(21.3, 28.6, -4, 1);
  place(23.2, -3.66, 0, 0, 0, g => { B(g, 0.6, 0.012, 0.42, 0xb0b8c0, 0, 0.91, 0.02); B(g, 0.5, 0.012, 0.32, 0x8d99a6, 0, 0.915, 0.03); C(g, 0.02, 0.02, 0.3, 0xb0b8c0, 0, 0.91, -0.24, 6); }); // diskho
  place(25.6, -3.66, 0, 0, 0, g => { B(g, 0.6, 0.012, 0.5, 0x222222, 0, 0.91, 0.02); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => C(g, 0.09, 0.09, 0.01, 0x555555, a * 0.15, 0.92, b * 0.12, 12)); });
  const fr = place(31.55, -2.9, -Math.PI / 2, 0.8, 0.75, g => {
    B(g, 0.8, 1.95, 0.5, 0xf2f4f5, 0, 0, -0.11); // skåpet
    B(g, 0.03, 1.95, 0.2, 0xf2f4f5, -0.385, 0, 0.24); B(g, 0.03, 1.95, 0.2, 0xf2f4f5, 0.385, 0, 0.24); B(g, 0.8, 0.03, 0.2, 0xf2f4f5, 0, 1.92, 0.24); B(g, 0.8, 0.03, 0.2, 0xf2f4f5, 0, 0, 0.24);
    B(g, 0.74, 1.88, 0.01, 0xdff4ff, 0, 0.04, 0.145); // ljus insida
    [0.45, 0.9, 1.35].forEach(y => B(g, 0.74, 0.02, 0.18, 0xffffff, 0, y, 0.24));
    // Bambuglass, mjölk och frukt på hyllorna
    for (let k = 0; k < 5; k++) { C(g, 0.035, 0.025, 0.12, 0xffd166, -0.28 + k * 0.14, 1.37, 0.24, 8); C(g, 0.012, 0.012, 0.08, 0x52b788, -0.28 + k * 0.14, 1.49, 0.24, 5); }
    B(g, 0.1, 0.22, 0.08, 0xffffff, -0.22, 0.92, 0.24); B(g, 0.1, 0.22, 0.08, 0x4ea8de, -0.08, 0.92, 0.24);
    [0, 1, 2].forEach(k => S(g, 0.06, [0xe63946, 0xffd166, 0x95d5b2][k], 0.1 + k * 0.1, 0.53, 0.24, 1, 1, 1, 8));
  });
  opener(fr, { kind: 'door', px: 0.4, py: 0, pz: 0.36, amt: 1.9, msg: '🧊 Kylskåpet! 5 bambuglassar på översta hyllan och 3 frukter längst ner. 5 + 3 = 8 godsaker!', build: pv => {
    B(pv, 0.8, 1.95, 0.05, 0xf2f4f5, -0.4, 0, -0.02); B(pv, 0.03, 0.5, 0.04, 0xaaaaaa, -0.7, 1.2, 0.02); B(pv, 0.03, 0.3, 0.04, 0xaaaaaa, -0.7, 0.55, 0.02); B(pv, 0.8, 0.01, 0.06, 0xd5d8da, -0.4, 0.8, -0.02);
    B(pv, 0.6, 0.02, 0.08, 0xdff4ff, -0.4, 1.4, -0.08); B(pv, 0.6, 0.02, 0.08, 0xdff4ff, -0.4, 0.7, -0.08);
  } });
  // Bord med muffinsformar i grupper (3 grupper med 4)
  table(28.2, 0.6, 0, 1.9, 1.1, 0.75, 0xf6efe4);
  // 5 grupper med 4 muffins som dyker upp när pandan bakar (räkna i 4-steg)
  bakery.groups = [];
  for (let gi = 0; gi < 5; gi++) {
    const g = dynGroup(27.42 + gi * 0.39, 0.75, 0.45); bakery.groups.push(g);
    for (let k = 0; k < 4; k++) {
      const x = (k % 2) * 0.17 - 0.085, z = Math.floor(k / 2) * 0.22;
      dm(new CylinderGeometry(0.07, 0.05, 0.08, 10), [0xff8fab, 0xffd166, 0x95d5b2, 0x90e0ef, 0xcdb4db][gi], x, 0.04, z, g);
      const top = dm(new SphereGeometry(0.07, 8, 6), 0xc68b59, x, 0.11, z, g); top.scale.y = 0.7;
    }
    g.visible = gi < 3;
  }
  chair(27.6, 1.5, Math.PI); chair(28.8, 1.5, Math.PI); chair(28.2, -0.3, 0);
  place(31.65, 0.6, -Math.PI / 2, 1.4, 0.5, g => { B(g, 1.4, 0.9, 0.5, 0xfdfcfa, 0, 0, 0); B(g, 1.4, 0.04, 0.52, 0x3d405b, 0, 0.9, 0); C(g, 0.22, 0.15, 0.1, 0xf6efe4, 0, 0.94, 0, 12); S(g, 0.07, 0xe63946, -0.05, 1.06, 0, 1, 1, 1, 8); S(g, 0.07, 0xffd166, 0.05, 1.05, 0.05, 1, 1, 1, 8); S(g, 0.07, 0x95d5b2, 0, 1.06, -0.06, 1, 1, 1, 8); });
  picture(21.12, 1.4, 2.6, Math.PI / 2, 1, 0.6, 0.45);
  roomBits[3].cups = cupShelf(3, 30.4, 3.68, Math.PI);
}
function matsalen() {
  floor(11, 21, -12, -4, TM('parkett'), 2.4);
  rug(16, -9.3, 3.6, 2.6, 'randMatta');
  table(16, -9.4, 0, 2.4, 1.2, 0.75, WOOD);
  // Pizza i fjärdedelar och en tårta i halvor
  C(staging, 0.47, 0.47, 0.02, 0xffffff, 15.4, 0.75, -9.4, 20);
  [-1, 1].forEach(s => { const h = mesh(new CylinderGeometry(0.28, 0.28, 0.25, 16, 1, false, s > 0 ? 0.04 : Math.PI + 0.04, Math.PI - 0.08), 0xffafcc, 16.8 + s * 0.04, 0.88, -9.4); });
  [-0.8, 0, 0.8].forEach(dx => { chair(16 + dx, -10.3, 0); chair(16 + dx, -8.5, Math.PI); });
  const sb = place(20.6, -8, -Math.PI / 2, 1.8, 0.5, g => { B(g, 1.8, 0.85, 0.48, DARKWOOD, 0, 0, 0); C(g, 0.12, 0.1, 0.3, 0xf6efe4, 0.5, 0.85, 0, 10); S(g, 0.15, 0xffafcc, 0.5, 1.25, 0, 1, 1, 1, 8); });
  ['🍴 Gafflar och knivar: 6 gafflar och 6 knivar, 6 + 6 = 12!', '🕯️ Ljus till tårtan! 4 rosa och 3 gula: 4 + 3 = 7.', '🎲 Ett spel med 2 tärningar. Högsta summan är 6 + 6 = 12!'].forEach((m, i) => cabDoor(sb, -0.6 + i * 0.6, 0.08, 0.255, 0.56, 0.7, 0x8d6e63, i === 2 ? 1 : -1, m));
  plant(11.7, -11.3, true); plant(20.3, -11.3);
  picture(14.45, 1.3, -11.88, 0, 0, 0.9, 0.65); picture(15.75, 1.4, -11.88, 0, 2, 0.5, 0.4);
  roomBits[4].cups = cupShelf(4, 18.4, -11.65, 0);
}
function badrummet() {
  floor(0, 11, -4, 4, TM('rutor'), 1.0);
  // Badkar
  place(2.1, -3.15, 0, 3.2, 1.4, g => { B(g, 3.0, 0.6, 1.3, 0xffffff, 0, 0, 0); B(g, 2.7, 0.02, 1.0, 0x8ecae6, 0, 0.5, 0); C(g, 0.03, 0.03, 0.3, 0xb0b8c0, -1.3, 0.6, -0.4, 6); });
  // Toalett
  place(0.55, 2.4, Math.PI / 2, 0.6, 0.8, g => { C(g, 0.2, 0.16, 0.4, 0xffffff, 0, 0, 0.05, 14); C(g, 0.23, 0.23, 0.05, 0xffffff, 0, 0.4, 0.05, 14); B(g, 0.45, 0.45, 0.18, 0xffffff, 0, 0.35, -0.25); });
  // Handfat och spegel
  place(0.4, -0.6, Math.PI / 2, 1.0, 0.55, g => { B(g, 0.9, 0.75, 0.5, 0x8ecae6, 0, 0, 0); B(g, 0.95, 0.12, 0.55, 0xffffff, 0, 0.75, 0); B(g, 0.7, 0.85, 0.03, 0xdff4ff, 0, 1.2, -0.25); B(g, 0.78, 0.04, 0.05, 0xffffff, 0, 2.05, -0.25); });
  rug(3.2, 2.2, 1.4, 0.9, 'gulMatta');
  // Mönster: ankor och båtar i följd (A A B ...)
  for (let i = 0; i < 6; i++) {
    const x = 4.6 + i * 0.36, z = -3.55;
    if (i % 3 === 2) { B(staging, 0.3, 0.1, 0.15, 0xe63946, x, 0.6, z); C(staging, 0.01, 0.01, 0.2, 0x8d6e63, x, 0.7, z, 4); }
    else { S(staging, 0.11, 0xffd166, x, 0.68, z, 1.1, 0.9, 1, 10); S(staging, 0.07, 0xffd166, x + 0.08, 0.8, z, 1, 1, 1, 8); }
  }
  place(5.5, -3.7, 0, 2.3, 0.4, g => B(g, 2.3, 0.55, 0.38, 0xfdfcfa, 0, 0, 0));
  // Badrumsvåg och balansvåg (likhet!)
  place(4.8, 3.0, 0, 0, 0, g => { B(g, 0.4, 0.06, 0.4, 0xffffff, 0, 0, 0); C(g, 0.08, 0.08, 0.01, 0x222222, 0, 0.06, -0.08, 12); });
  place(9.4, 2.7, 0, 1.8, 0.6, g => {
    B(g, 0.12, 0.6, 0.12, DARKWOOD, 0, 0, 0); const beam = B(g, 1.8, 0.06, 0.12, 0xffd166, 0, 0.6, 0);
    C(g, 0.22, 0.22, 0.04, 0xffd166, -0.85, 0.66, 0, 14); C(g, 0.22, 0.22, 0.04, 0xffd166, 0.85, 0.66, 0, 14);
    B(g, 0.14, 0.14, 0.14, 0x4ea8de, -0.9, 0.7, 0); B(g, 0.14, 0.14, 0.14, 0x4ea8de, -0.78, 0.7, 0.05); B(g, 0.2, 0.2, 0.2, 0x4ea8de, 0.85, 0.7, 0);
  });
  place(10.8, -1.6, -Math.PI / 2, 0, 0, g => { B(g, 0.8, 0.04, 0.05, 0xb0b8c0, 0, 1.3, 0.05); B(g, 0.6, 0.6, 0.04, 0xffafcc, -0.1, 0.75, 0.08); });
  roomBits[5].cups = cupShelf(5, 8.0, -3.72, 0);
  // cupShelf ritar egen hylla; dra undan bänken så de inte krockar
}
function verkstaden() {
  floor(0, 11, -12, -4, TM('betong'), 2);
  place(3.4, -11.5, 0, 3.0, 0.85, g => {
    B(g, 3.0, 0.08, 0.8, WOOD, 0, 0.85, 0); B(g, 0.1, 0.85, 0.7, DARKWOOD, -1.4, 0, 0); B(g, 0.1, 0.85, 0.7, DARKWOOD, 1.4, 0, 0); B(g, 2.8, 0.05, 0.6, DARKWOOD, 0, 0.25, 0);
    B(g, 1.8, 0.02, 0.25, 0xffd166, -0.3, 0.93, 0.15); for (let k = 0; k <= 10; k++) B(g, 0.01, 0.01, 0.08, 0x222222, -1.15 + k * 0.17, 0.95, 0.06);
    B(g, 3.0, 1.0, 0.04, 0xd4a373, 0, 1.15, -0.4); // verktygstavla
    [[-1.1, 0xe63946], [-0.6, 0x4ea8de], [0.2, 0x2a9d8f], [0.8, 0xffd166]].forEach(([u, c]) => { B(g, 0.06, 0.45, 0.04, c, u, 1.35, -0.36); B(g, 0.22, 0.08, 0.05, 0x888888, u, 1.78, -0.36); });
    C(g, 0.15, 0.15, 0.08, 0xffd166, 1.15, 0.93, 0.1, 14);
  });
  // Stor klocka
  place(8.4, -11.86, 0, 0, 0, g => { C(g, 0.6, 0.6, 0.08, 0xffffff, 0, 1.75, 0, 28).rotation.x = Math.PI / 2; const ring = mesh(new TorusGeometry(0.6, 0.05, 8, 28), 0xf4a261, 0, 1.75, 0, g); for (let h = 0; h < 12; h++) B(g, 0.03, 0.08, 0.02, 0x222222, Math.sin(h * Math.PI / 6) * 0.5, 1.71 + Math.cos(h * Math.PI / 6) * 0.5, 0.05); });
  place(0.4, -8.1, Math.PI / 2, 2.2, 0.5, g => { B(g, 2.2, 1.8, 0.45, 0x8d6e63, 0, 0, 0); for (let r = 0; r < 3; r++) { B(g, 2.1, 0.03, 0.42, 0x6d4c41, 0, 0.5 + r * 0.55, 0); for (let i = 0; i < 4; i++) B(g, 0.35, 0.28, 0.3, [0xe9c46a, 0x2a9d8f, 0xe76f51, 0x8ecae6][(i + r) % 4], -0.75 + i * 0.5, 0.53 + r * 0.55, 0.02); } });
  mesh(new PlaneGeometry(0.7, 0.7), TM('kalender'), 0.12, 1.45, -6.2, staging, { cast: false }).rotation.y = Math.PI / 2;
  // Former
  mesh(new ConeGeometry(0.3, 0.6, 16), 0xe76f51, 2.4, 0.3, -5.2);
  S(staging, 0.28, 0x4ea8de, 3.2, 0.28, -5.0);
  B(staging, 0.5, 0.5, 0.5, 0x52b788, 4.0, 0, -5.1);
  C(staging, 0.22, 0.22, 0.55, 0xffd166, 1.7, 0, -5.0, 16);
  solid(1.4, 4.3, -5.4, -4.7);
  B(staging, 0.1, 2.0, 0.04, 0xffd166, 10.6, 0, -11.7); // tumstock
  roomBits[6].cups = cupShelf(6, 8.4, -4.5, Math.PI);
}
function spelrummet() {
  floor(21, 32, -12, -4, TM('ljusParkett'), 2.2);
  rug(26, -8, 4, 3, 'gulMatta');
  place(26, -11.65, 0, 2.0, 0.45, g => { B(g, 2.0, 0.45, 0.42, 0xf6efe4, 0, 0, 0); B(g, 1.7, 1.0, 0.06, 0x222222, 0, 1.0, -0.1); B(g, 1.6, 0.9, 0.01, 0x3a86c8, 0, 1.05, -0.06); B(g, 0.3, 0.06, 0.2, 0x555555, 0.5, 0.45, 0.05); });
  // Sittsäckar
  S(staging, 0.45, 0xe76f51, 23.0, 0.3, -6.0, 1, 0.65, 1); S(staging, 0.45, 0x2a9d8f, 24.2, 0.3, -5.4, 1, 0.65, 1);
  solid(22.5, 24.7, -6.5, -4.9);
  // Spelbord med kort
  table(29.4, -9.2, 0, 1.2, 1.2, 0.7, 0x2a9d8f);
  for (let i = 0; i < 5; i++) B(staging, 0.18, 0.01, 0.26, i % 2 ? 0xffffff : 0xffd166, 29.0 + i * 0.2, 0.71, -9.3 + (i % 2) * 0.1);
  chair(29.4, -8.3, Math.PI, 0xffd166); chair(29.4, -10.1, 0, 0xffd166);
  // Stapeldiagram av klossar längs väggen
  [3, 5, 2, 4].forEach((h, k) => { for (let j = 0; j < h; j++) B(staging, 0.32, 0.3, 0.32, [0xff8a5b, 0x4ea8de, 0xffd166, 0x52b788][k], 21.45, j * 0.31, -10.6 + k * 0.42); });
  solid(21.1, 21.7, -10.9, -8.9);
  mesh(new PlaneGeometry(1.0, 1.0), TM('diagram'), 21.12, 1.6, -7.2, staging, { cast: false }).rotation.y = Math.PI / 2;
  plant(31.3, -11.3, true);
  roomBits[7].cups = cupShelf(7, 31.65, -6.4, -Math.PI / 2);
}
function entren() {
  floor(11, 21, 4, 12, TM('klinker'), 1.2);
  rug(16, 11.2, 1.6, 0.9, 'randMatta');
  place(12.6, 11.65, Math.PI, 1.2, 0.4, g => { B(g, 1.2, 0.5, 0.38, 0xf6efe4, 0, 0, 0); [0xe63946, 0x264653, 0xffafcc, 0x4ea8de].forEach((c, i) => { B(g, 0.12, 0.1, 0.25, c, -0.45 + i * 0.3, 0.5, 0); B(g, 0.12, 0.1, 0.25, c, -0.32 + i * 0.3, 0.5, 0); }); });
  inWallBucket('w:12:0', () => place(19.6, 11.75, Math.PI, 1.4, 0.4, g => {
    B(g, 1.4, 0.06, 0.25, WOOD, 0, 1.75, 0);
    [[-0.45, 0xe76f51], [0.05, 0x2a9d8f], [0.5, 0xffd166]].forEach(([u, c]) => { mesh(new CapsuleGeometryLite(0.15, 0.5), c, u, 1.35, 0.08, g); });
    B(g, 1.3, 0.45, 0.35, 0xf6efe4, 0, 0, 0.05);
  }));
  place(11.35, 5.6, Math.PI / 2, 1.3, 0.45, g => { B(g, 1.3, 0.45, 0.42, WOOD, 0, 0, 0); B(g, 1.2, 0.08, 0.38, 0xffafcc, 0, 0.45, 0); });
  place(20.85, 5.2, -Math.PI / 2, 0, 0, g => { B(g, 0.7, 1.3, 0.04, 0xdff4ff, 0, 0.6, 0.02); B(g, 0.8, 1.4, 0.03, WOOD, 0, 0.55, 0); });
  plant(14.3, 11.4);
  bamboo(18.0, 11.4);
}
function hallen() {
  floor(11, 21, -4, 4, TM('parkett'), 2.4);
  rug(16, 0.3, 1.5, 5.2, 'randMatta');
  place(11.35, 2.4, Math.PI / 2, 1.2, 0.4, g => { B(g, 1.2, 0.05, 0.38, WOOD, 0, 0.8, 0); B(g, 0.05, 0.8, 0.35, WOOD, -0.55, 0, 0); B(g, 0.05, 0.8, 0.35, WOOD, 0.55, 0, 0); C(g, 0.1, 0.12, 0.3, 0x8ecae6, 0.3, 0.85, 0, 10); C(g, 0.15, 0.22, 0.2, M(0xfff3c4, { emissive: 0x5a4a20 }), 0.3, 1.15, 0, 12); });
  picture(13.4, 1.3, -3.88, 0, 1);
  plant(11.7, -3.3);
  stairs();
  bamboo(20.3, 3.2);
}
// Trappa till övervåningen längs hallens norra vägg (börjar i väster vid hallen, uppåt mot öster)
export const UP_Y = 2.8;
function stairs() {
  for (let i = 0; i < 8; i++) B(staging, 0.4, 0.35 * (i + 1), 1.0, i % 2 ? 0xd8b98a : 0xcfae7c, 17.8 + i * 0.4, 0, -3.42);
  for (let i = 0; i <= 8; i += 2) C(staging, 0.025, 0.025, 0.9, 0xffffff, 17.8 + Math.min(i, 7) * 0.4, 0.35 * (Math.min(i, 7) + 1), -2.95, 6);
  const rail = mesh(new BoxGeometry(3.75, 0.06, 0.07), 0x8c7a66, 19.2, 2.47, -2.95); rail.rotation.z = Math.atan2(2.45, 2.8);
  solid(17.6, 20.85, -3.95, -2.88);
  addInteractive('stairs', 17.1, -3.2, null, { r: 0.55, up: true });
}
// ---------- Övervåningen (ett stort pris) ----------
// Byggs i en egen grupp som ligger på höjden UP_Y. Allt som skapas här märks med lvl = 1.
const ROOMS_UP = [
  { name: 'Sovrummet', icon: '🛏️', color: '#b388eb', x: 11, z: 8, ax: -1, az: 0 },
  { name: 'Biblioteket', icon: '📚', color: '#2a9d8f', x: 11, z: 0, ax: -1, az: 0 },
  { name: 'Lekloftet', icon: '🎈', color: '#ff8fab', x: 21, z: 8, ax: 1, az: 0 },
  { name: 'Musikrummet', icon: '🎵', color: '#f4a261', x: 21, z: 0, ax: 1, az: 0 },
  { name: 'Takterrassen', icon: '🔭', color: '#4ea8de', x: 15.25, z: -4, ax: 0, az: -1 },
];
export function buildUpstairs(group, labelFn) {
  const saveRoot = root; root = group; floorTag = 'u:';
  const s0 = solids.length, i0 = interactives.length;
  // Bjälklag med trapphål
  const slab = (x1, x2, z1, z2) => B(staging, x2 - x1, 0.2, z2 - z1, 0xe8dcc8, (x1 + x2) / 2, -0.2, (z1 + z2) / 2);
  slab(-0.15, 32.15, -2.88, 12.15); slab(-0.15, 17.6, -12.15, -2.88); slab(20.85, 32.15, -12.15, -2.88); slab(17.6, 20.85, -12.15, -3.95);
  // Golv
  floor(0, 11, 4, 12, TM('ljusParkett'), 2.4); floor(0, 11, -4, 4, TM('parkett'), 2.4);
  floor(11, 21, -2.88, 12, TM('parkett'), 2.4); floor(11, 17.6, -4, -2.88, TM('parkett'), 2.4);
  floor(21, 32, 4, 12, TM('rutor'), 1.2); floor(21, 32, -4, 4, TM('ljusParkett'), 2.4);
  floor(0, 32, -12, -4, TM('parkett'), 1.6);
  // Väggar
  wall(0, 12, 32, 12, { outer: true, wins: [[5.5, 1.6], [16, 1.6], [26.5, 1.6]] });
  wall(0, -4, 0, 12, { outer: true, wins: [[4, 1.4], [12, 1.4]] });
  wall(32, -4, 32, 12, { outer: true, wins: [[4, 1.4], [12, 1.6]] });
  wall(0, -4, 32, -4, { gaps: [[5.5, 1.8], [15.25, 2.4], [26.5, 1.8]], wins: [[2.5, 1.0], [9, 1.0], [22.8, 1.0], [30, 1.0]] });
  wall(11, 4, 11, 12, { gaps: [[4, 1.8]] }); wall(11, -4, 11, 4, { gaps: [[4, 1.8]] });
  wall(21, 4, 21, 12, { gaps: [[4, 1.8]] }); wall(21, -4, 21, 4, { gaps: [[4, 1.8]] });
  wall(0, 4, 11, 4); wall(21, 4, 32, 4);
  // Räcke runt trapphålet (hela hålet är ett hinder, östra änden mot hallen är där man går upp/ner)
  solid(17.6, 20.85, -3.95, -2.88);
  for (let x = 17.6; x <= 20.0; x += 0.4) C(staging, 0.025, 0.025, 0.95, 0xffffff, x, 0, -2.9, 6);
  B(staging, 2.4, 0.06, 0.08, 0x8c7a66, 18.8, 0.95, -2.9);
  for (let z = -3.9; z <= -2.95; z += 0.4) C(staging, 0.025, 0.025, 0.95, 0xffffff, 17.6, 0, z, 6);
  B(staging, 0.08, 0.06, 1.05, 0x8c7a66, 17.6, 0.95, -3.42);
  addInteractive('stairs', 20.6, -2.45, null, { r: 0.5, up: false });
  // Takterrassens räcke
  const railX = (x1, x2, z) => { for (let x = x1; x <= x2 + 0.01; x += 0.8) C(staging, 0.03, 0.03, 1.0, 0xffffff, x, 0, z, 6); B(staging, x2 - x1, 0.07, 0.08, 0xffffff, (x1 + x2) / 2, 1.0, z); B(staging, x2 - x1, 0.05, 0.05, 0xffffff, (x1 + x2) / 2, 0.5, z); solid(x1, x2, z - 0.15, z + 0.15); };
  const railZ = (z1, z2, x) => { for (let z = z1; z <= z2 + 0.01; z += 0.8) C(staging, 0.03, 0.03, 1.0, 0xffffff, x, 0, z, 6); B(staging, 0.08, 0.07, z2 - z1, 0xffffff, x, 1.0, (z1 + z2) / 2); B(staging, 0.05, 0.05, z2 - z1, 0xffffff, x, 0.5, (z1 + z2) / 2); solid(x - 0.15, x + 0.15, z1, z2); };
  railX(0, 32, -11.9); railZ(-11.9, -4, 0.1); railZ(-11.9, -4, 31.9);
  // Sovrummet
  bed(3.0, 10.75, Math.PI, 0xb388eb); bed(8.0, 10.75, Math.PI, 0x95d5b2);
  place(5.5, 11.6, Math.PI, 0.6, 0.5, g => { B(g, 0.55, 0.55, 0.45, 0xf6efe4, 0, 0, 0); C(g, 0.12, 0.15, 0.3, M(0xfff3c4, { emissive: 0x5a4a20 }), 0, 0.55, 0, 12); });
  roundRug(5.5, 7.6, 1.6, 0xe0c3fc);
  place(1.0, 5.0, Math.PI / 2, 1.0, 0.6, g => { B(g, 1.0, 0.55, 0.6, 0xffafcc, 0, 0, 0); B(g, 1.02, 0.08, 0.62, 0xff8fab, 0, 0.55, 0); });
  picture(5.5, 1.4, 4.12, 0, 2); floorLamp(10.4, 11.4);
  // Biblioteket
  bookshelf(0.25, -2.2, Math.PI / 2, 1.6); bookshelf(0.25, 1.8, Math.PI / 2, 1.6); bookshelf(3.0, -3.75, 0, 1.6); bookshelf(7.8, -3.75, 0, 1.6);
  armchair(5.2, 1.6, Math.PI * 0.85, 0x2a9d8f); armchair(7.6, 1.6, -Math.PI * 0.85, 0xe9c46a);
  rug(6.4, 0.2, 3.2, 2.4, 'randMatta'); floorLamp(9.8, 3.3);
  place(3.2, 2.9, 0, 0.6, 0.6, g => { C(g, 0.18, 0.25, 0.05, DARKWOOD, 0, 0, 0, 12); C(g, 0.03, 0.03, 0.75, DARKWOOD, 0, 0.05, 0, 6); S(g, 0.3, 0x4ea8de, 0, 1.1, 0, 1, 1, 1, 18); S(g, 0.12, 0x52b788, 0.15, 1.2, 0.2, 1, 0.8, 0.5, 8); S(g, 0.1, 0x52b788, -0.2, 1.0, -0.15, 1, 0.8, 0.5, 8); });
  // Lekloftet: bollhav, tipi, mjuka klossar
  place(27.5, 8.3, 0, 3.0, 3.0, g => {
    B(g, 3.0, 0.5, 0.15, 0x4ea8de, 0, 0, -1.45); B(g, 3.0, 0.5, 0.15, 0x4ea8de, 0, 0, 1.45); B(g, 0.15, 0.5, 3.0, 0x4ea8de, -1.45, 0, 0); B(g, 0.15, 0.5, 3.0, 0x4ea8de, 1.45, 0, 0);
    for (let i = 0; i < 70; i++) S(g, 0.11, [0xe63946, 0xffd166, 0x4ea8de, 0x52b788, 0xff8fab][i % 5], -1.25 + rnd() * 2.5, 0.12 + rnd() * 0.32, -1.25 + rnd() * 2.5, 1, 1, 1, 8);
  });
  place(23.0, 10.6, 0, 1.6, 1.6, g => { const t = mesh(new ConeGeometry(0.9, 2.0, 6), 0xffd166, 0, 1.0, 0, g); void t; mesh(new ConeGeometry(0.4, 0.9, 3), 0xe76f51, 0, 0.45, 0.55, g); C(g, 0.02, 0.02, 0.5, 0x9c6644, 0, 1.9, 0, 4); });
  [[22.5, 5.2, 0xe63946], [23.2, 5.2, 0x52b788], [22.85, 5.2, 0xffd166]].forEach(([x, z, c], i) => B(staging, 0.5, 0.5, 0.5, c, x + (i === 2 ? 0 : 0), i === 2 ? 0.5 : 0, z));
  solid(22.2, 23.5, 4.9, 5.5);
  // Musikrummet: trummor, xylofon, gitarr, mikrofon
  place(28.5, -1.8, 0, 1.8, 1.4, g => {
    C(g, 0.38, 0.38, 0.4, 0xe63946, 0, 0, 0.2, 18); C(g, 0.39, 0.39, 0.03, 0xffffff, 0, 0.4, 0.2, 18);
    [[-0.6, -0.2], [0.6, -0.2]].forEach(([x, z]) => { C(g, 0.03, 0.03, 0.6, 0x888888, x, 0, z, 6); C(g, 0.2, 0.2, 0.15, 0xe63946, x, 0.6, z, 14); C(g, 0.21, 0.21, 0.02, 0xffffff, x, 0.75, z, 14); });
    C(g, 0.02, 0.02, 1.0, 0x888888, 0.85, 0, 0.4, 6); C(g, 0.25, 0.25, 0.01, 0xffc300, 0.85, 1.0, 0.4, 16);
    B(g, 0.4, 0.45, 0.4, 0x333333, 0, 0, -0.55);
  });
  place(24.5, 2.6, 0, 1.4, 0.6, g => { B(g, 1.3, 0.5, 0.5, 0x9c6644, 0, 0, 0); [0xe63946, 0xf4a261, 0xffd166, 0x52b788, 0x4ea8de, 0x7b2cbf].forEach((c, i) => B(g, 0.16, 0.04, 0.45 - i * 0.04, c, -0.5 + i * 0.2, 0.5, 0)); });
  place(31.4, 2.5, -Math.PI / 2, 0.5, 0.4, g => { const body = S(g, 0.28, 0xf4a261, 0, 0.45, 0, 1, 1.2, 0.35, 14); void body; B(g, 0.08, 0.75, 0.04, 0x6d4c41, 0, 0.75, 0.02); C(g, 0.06, 0.06, 0.02, 0x222222, 0, 0.5, 0.1, 10); });
  place(26.0, 1.2, 0, 0.4, 0.4, g => { C(g, 0.15, 0.18, 0.04, 0x333333, 0, 0, 0, 10); C(g, 0.015, 0.015, 1.4, 0x555555, 0, 0, 0, 6); S(g, 0.07, 0x333333, 0, 1.45, 0, 1, 1.2, 1, 8); });
  rug(27.5, 0.5, 3.0, 2.0, 'gulMatta');
  // Landningen
  rug(14.5, 4.5, 1.8, 6.0, 'randMatta'); plant(11.7, 11.3, true); plant(20.3, 11.3);
  place(12.0, 7.0, Math.PI / 2, 1.4, 0.5, g => { B(g, 1.4, 0.45, 0.45, WOOD, 0, 0, 0); B(g, 0.45, 0.12, 0.4, 0xffafcc, -0.4, 0.45, 0); B(g, 0.45, 0.12, 0.4, 0x8ecae6, 0.3, 0.45, 0); });
  // Takterrassen: kikare, solstolar, parasoll, blommor
  place(16, -9.5, 0, 0.6, 0.6, g => { [0, 2.1, 4.2].forEach(a => { const l = B(g, 0.04, 1.1, 0.04, 0x555555, Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2); l.rotation.z = Math.cos(a) * 0.2; l.rotation.x = -Math.sin(a) * 0.2; }); const tube = C(g, 0.08, 0.12, 0.8, 0x264653, 0, 1.05, 0, 12); tube.rotation.x = -0.8; });
  [[4.5, -9.5], [7.0, -9.5]].forEach(([x, z]) => place(x, z, 0, 0.8, 1.8, g => { B(g, 0.75, 0.25, 1.7, 0xffffff, 0, 0.1, 0); const back = B(g, 0.75, 0.06, 0.7, 0x4ea8de, 0, 0.45, -0.7); back.rotation.x = 0.7; B(g, 0.72, 0.05, 1.1, 0x4ea8de, 0, 0.36, 0.25); }));
  place(5.75, -7.4, 0, 0.3, 0.3, g => { C(g, 0.03, 0.03, 2.2, 0xffffff, 0, 0, 0, 6); const p = mesh(new ConeGeometry(1.5, 0.5, 10), 0xe63946, 0, 2.3, 0, g); void p; C(g, 0.25, 0.3, 0.1, 0x555555, 0, 0, 0, 10); });
  [[1.0, -11.0], [31.0, -11.0], [1.0, -5.0], [31.0, -5.0], [24, -11.2], [10, -11.2]].forEach(([x, z]) => plant(x, z, true));
  for (let i = 0; i < 8; i++) { const x = 19 + i * 0.5; C(staging, 0.02, 0.02, 0.4, 0x40916c, x, 0.3, -11.4, 5); S(staging, 0.1, [0xffafcc, 0xffd166, 0xe76f51][i % 3], x, 0.75, -11.4, 1, 0.7, 1, 8); } B(staging, 4.2, 0.3, 0.4, 0xc8745a, 20.75, 0, -11.4); solid(18.6, 22.9, -11.65, -11.15);
  // Saker att göra där uppe
  addInteractive('say', 16, -8.3, null, { msg: '🔭 Du ser 3 stjärnor till vänster och 4 till höger. 3 + 4 = 7 stjärnor!', r: 1.0 });
  addInteractive('bounce', 27.5, 6.4, null, { msg: '🎈 Plums! Ner i bollhavet. Det finns lika många röda, gula, blå, gröna och rosa bollar: 5 färger!', r: 1.0 });
  addInteractive('say', 28.5, -0.5, null, { msg: '🥁 Bom, bom, bom, bom! Fyra slag i varje takt. Två takter blir 8 slag.', r: 1.0 });
  addInteractive('say', 24.5, 3.5, null, { msg: '🎶 Xylofonen har 6 plattor. Den längsta låter lägst!', r: 0.9 });
  addInteractive('say', 5.5, -2.6, null, { msg: '📚 Biblioteket! Varje hylla har 4 rader. 4 hyllor gånger 4 rader är 16 rader med böcker.', r: 1.0 });
  addInteractive('bounce', 3.0, 9.0, null, { msg: '💤 Pandan provar den nya sängen. Mjuk!', r: 0.9 });
  ROOMS_UP.forEach(r => { const lb = labelFn(`${r.icon} ${r.name}`, r.color); lb.position.set(r.x + r.ax * 0.5, WALL_H + 0.35, r.z + r.az * 0.5); group.add(lb); });
  for (let i = s0; i < solids.length; i++) solids[i].lvl = 1;
  for (let i = i0; i < interactives.length; i++) interactives[i].lvl = 1;
  root = saveRoot; floorTag = '';
}
// CapsuleGeometry finns i three, men en enkel variant räcker för jackor
function CapsuleGeometryLite(r, h) { return new CylinderGeometry(r, r * 1.2, h, 10); }

export const bakery = {};
export const swing = {}, tramp = {}, sandbox = {}, pond = {}, butterflies = [], bunnies = [], slide = {};
// Tomtens staket (stor trädgård)
export const YARD = { x1: -22, x2: 54, z1: -32, z2: 40 };
// ---------- Den stora trädgården: lekstuga, rutschkana, fruktträd, grönsaksland, ängar och kaniner ----------
function gardenMore(tree) {
  const Y = YARD;
  // Grusgångar som slingrar sig genom trädgården
  const stones = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.75); for (let k = 0; k < n; k++) { const t = k / n; const m = mesh(new CylinderGeometry(0.3, 0.32, 0.04, 10), 0xd9d2c3, ax + (bx - ax) * t + (rnd() - 0.5) * 0.1, 0.0, az + (bz - az) * t + (rnd() - 0.5) * 0.1, staging, { cast: false }); m.rotation.y = rnd() * 3; } } };
  stones([[16, 24], [9, 26], [4, 28.5]]); stones([[16, 27], [22, 28], [25, 28]]); stones([[16, 33], [27, 33], [36, 30], [42, 24], [44, 14], [44, 6]]);
  stones([[16, 21], [6, 21], [-4, 22], [-12, 18], [-14, 8], [-12, -4], [-12, -16], [-6, -24], [6, -24], [20, -24]]);
  // Lekstuga
  place(4, 30.5, 0, 3.2, 2.6, g => {
    B(g, 3.0, 1.8, 2.4, 0xe76f51, 0, 0, 0); B(g, 0.8, 1.3, 0.05, 0x6d4c41, 0, 0, 1.21); S(g, 0.05, 0xffd166, 0.25, 0.65, 1.25, 1, 1, 1, 6);
    [-0.9, 0.9].forEach(x => { B(g, 0.55, 0.5, 0.05, 0xffffff, x, 0.9, 1.21); B(g, 0.45, 0.4, 0.06, GLASS, x, 0.95, 1.22); });
    const r1 = B(g, 3.4, 0.12, 1.6, 0xf6efe4, 0, 2.05, -0.62); r1.rotation.x = -0.65; const r2 = B(g, 3.4, 0.12, 1.6, 0xf6efe4, 0, 2.05, 0.62); r2.rotation.x = 0.65;
    B(g, 3.0, 0.7, 0.05, 0xe76f51, 0, 1.8, 0); // gavel
    [[-1.2, 1.5], [1.2, 1.5]].forEach(([x, z]) => S(g, 0.3, 0x74c69d, x, 0.25, z, 1.2, 0.8, 1, 8));
    B(g, 0.6, 0.06, 0.4, 0xffffff, 0, 1.0, 1.4); C(g, 0.08, 0.06, 0.12, 0xe63946, -0.15, 1.06, 1.4, 8); C(g, 0.08, 0.06, 0.12, 0xffd166, 0.15, 1.06, 1.4, 8); // blomlåda
  });
  // Rutschkana (åk ner och räkna baklänges)
  place(27, 28, 0, 0, 0, g => {
    [[-1.0, -0.35], [-1.0, 0.35], [-0.4, -0.35], [-0.4, 0.35]].forEach(([x, z]) => B(g, 0.08, 1.75, 0.08, 0x4ea8de, x, 0, z));
    B(g, 0.7, 0.08, 0.8, 0xffd166, -0.7, 1.68, 0); for (let k = 0; k < 6; k++) B(g, 0.06, 0.05, 0.7, 0x4ea8de, -1.08, 0.25 + k * 0.27, 0);
    const sl = B(g, 2.6, 0.06, 0.6, 0xe63946, 0.75, 0.9, 0); sl.rotation.z = -0.55; sl.position.y = 0.92;
    [-0.31, 0.31].forEach(z => { const r = B(g, 2.6, 0.14, 0.04, 0xe63946, 0.75, 0.95, z); r.rotation.z = -0.55; r.position.y = 0.98; });
  });
  solid(25.8, 26.75, 27.5, 28.5);
  Object.assign(slide, { x: 27, z: 28 });
  addInteractive('slide', 25.5, 28, null, { r: 0.8 });
  // Picknickfilt med korg
  place(37, 33, 0.3, 0, 0, g => {
    B(g, 2.2, 0.02, 1.6, 0xffafcc, 0, 0.01, 0); for (let i = -1; i <= 1; i++) B(g, 0.2, 0.025, 1.6, 0xffffff, i * 0.6, 0.01, 0);
    B(g, 0.5, 0.3, 0.35, 0xc68b59, 0.6, 0.02, -0.3); const h = mesh(new TorusGeometry(0.2, 0.025, 6, 12, Math.PI), 0x8d6e63, 0.6, 0.32, -0.3, g);
    [[-0.5, 0.3, 0xe63946], [-0.3, 0.4, 0xffd166], [-0.6, 0.5, 0x95d5b2]].forEach(([x, z, c]) => S(g, 0.07, c, x, 0.08, z, 1, 1, 1, 8));
    void h;
  });
  addInteractive('note', 37, 33, null, { r: 1.2, msg: '🧺 Picknick! I korgen finns 3 äpplen, 2 bananer och 1 päron. 3 + 2 + 1 = 6 frukter.' });
  // Grönsaksland: 4 rader med 5 morötter
  place(44, 2, 0, 4.2, 3.2, g => {
    B(g, 4.2, 0.22, 3.2, 0x8d6e63, 0, 0, 0); B(g, 4.0, 0.03, 3.0, 0x5c4033, 0, 0.2, 0);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const x = -1.6 + k * 0.8, z = -1.1 + r * 0.73; C(g, 0.06, 0.015, 0.14, 0xf77f00, x, 0.2, z, 6); [-0.04, 0, 0.04].forEach(d => { const l = C(g, 0.012, 0.012, 0.22, 0x52b788, x + d, 0.3, z, 4); l.rotation.z = d * 6; }); }
  });
  addInteractive('note', 44, 4.2, null, { r: 1.2, msg: '🥕 Grönsakslandet har 4 rader med 5 morötter. 5, 10, 15, 20 morötter!' });
  // Fruktträd med äpplen
  const apple = (x, z, n) => { place(x, z, 0, 0, 0, g => { C(g, 0.16, 0.2, 1.3, 0x7f5539, 0, 0, 0, 8); S(g, 1.25, 0x52b788, 0, 2.1, 0, 1, 0.9, 1, 12); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, h = 1.6 + (k % 3) * 0.35; S(g, 0.1, 0xe63946, Math.cos(a) * 1.15, h, Math.sin(a) * 1.15, 1, 1, 1, 8); } }); solid(x - 0.3, x + 0.3, z - 0.3, z + 0.3); addInteractive('note', x, z + 1.3, null, { r: 1.0, msg: `🍎 Äppelträdet har ${n} äpplen. Om 2 ramlar ner finns ${n - 2} kvar!` }); };
  apple(44, 16, 7); apple(49, 22, 9); apple(48, 10, 6); apple(44, 28, 8);
  // Fler träd, buskar och stenar runt tomten och en skogskant utanför staketet
  [[-16, 30, 1.3], [-18, 20, 1.1], [-17, 4, 1.4], [-18, -10, 1.2], [-16, -26, 1.3], [-4, -28, 1.1], [12, -29, 1.3], [30, -28, 1.2], [46, -26, 1.4], [50, -12, 1.1], [51, 34, 1.2], [30, 37, 1], [-8, 37, 1.1], [-10, 28, 0.9], [8, 37.5, 0.9]].forEach(([x, z, s2]) => tree(x, z, s2));
  for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, x = 16 + Math.cos(a) * 52 + (rnd() - 0.5) * 6, z = 4 + Math.sin(a) * 46 + (rnd() - 0.5) * 6; place(x, z, 0, 0, 0, g => { C(g, 0.25, 0.3, 2.2, 0x6b4f3a, 0, 0, 0, 6); S(g, 1.6 + rnd(), [0x2d6a4f, 0x40916c, 0x52b788][i % 3], 0, 3.2, 0, 1, 1.3, 1, 8); }); }
  for (let i = 0; i < 26; i++) { const x = Y.x1 + 2 + rnd() * (Y.x2 - Y.x1 - 4), z = Y.z1 + 2 + rnd() * (Y.z2 - Y.z1 - 4); if (x > -8 && x < 40 && z > -18 && z < 21) continue; S(staging, 0.5 + rnd() * 0.4, [0x74c69d, 0x95d5b2, 0x52b788][i % 3], x, 0.3, z, 1.3, 0.75, 1, 8); if (i % 3 === 0) S(staging, 0.35, 0xb5b5b5, x + 1.2, 0.12, z + 0.4, 1.3, 0.6, 1, 6); }
  // Blomsterängar
  const meadow = (cx, cz, rx, rz, n) => { for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()), x = cx + Math.cos(a) * rx * r, z = cz + Math.sin(a) * rz * r; C(staging, 0.012, 0.012, 0.3, 0x40916c, x, 0, z, 4); S(staging, 0.07, [0xffafcc, 0xffd166, 0xffffff, 0xcdb4db, 0xe63946][i % 5], x, 0.32, z, 1, 0.6, 1, 6); } };
  meadow(-10, 30, 4, 4, 60); meadow(30, 22.5, 4, 1.5, 30); meadow(-14, -20, 4, 4, 50); meadow(46, -18, 5, 5, 60); meadow(0, 24, 3, 1.5, 25);
  // Lyktstolpar längs gången
  [24, 28, 32, 36].forEach(z => [14.6, 17.4].forEach(x => place(x, z, 0, 0, 0, g => { C(g, 0.04, 0.05, 1.6, 0x2b2d42, 0, 0, 0, 6); S(g, 0.14, 0xfff3c4, 0, 1.7, 0, 1, 1, 1, 8); })));
  // Bänk
  place(10, 24, 0, 1.4, 0.5, g => { B(g, 1.4, 0.06, 0.45, WOOD, 0, 0.42, 0); B(g, 1.4, 0.35, 0.05, WOOD, 0, 0.5, -0.2); [-0.6, 0.6].forEach(x => B(g, 0.06, 0.42, 0.4, 0x2b2d42, x, 0, 0)); });
  // Fler fjärilar i den nya delen
  [[-10, 30, 0xffafcc], [46, -18, 0xffd166], [-14, -20, 0x90e0ef], [30, 23, 0xcdb4db], [44, 22, 0xff8fab]].forEach(([x, z, c], i) => {
    const b = dynGroup(x, 1.0, z), mat = new MeshBasicMaterial({ color: c, side: DoubleSide });
    const w1 = new Group(), w2 = new Group(); b.add(w1, w2);
    dm(new PlaneGeometry(0.16, 0.13), mat, 0.08, 0, 0, w1).rotation.x = -Math.PI / 2;
    dm(new PlaneGeometry(0.16, 0.13), mat, -0.08, 0, 0, w2).rotation.x = -Math.PI / 2;
    b.scale.setScalar(2.2); butterflies.push({ obj: b, w1, w2, hx: x, hz: z, ph: 10 + i * 1.7 });
  });
  // Kaniner som skuttar omkring på ängarna
  [[-10, 26, 0xffffff], [-14, -14, 0xc9b8a8], [44, -14, 0xffffff], [36, 26, 0xd8cbbd]].forEach(([x, z, c], i) => {
    const b = dynGroup(x, 0, z);
    const body = dm(new SphereGeometry(0.22, 10, 8), c, 0, 0.22, 0, b); body.scale.set(0.85, 0.8, 1.1);
    dm(new SphereGeometry(0.14, 10, 8), c, 0, 0.42, 0.2, b);
    [-0.05, 0.05].forEach(dx => { const e = dm(new SphereGeometry(0.04, 6, 6), c, dx, 0.62, 0.17, b); e.scale.set(0.8, 3, 0.6); dm(new SphereGeometry(0.018, 5, 4), 0x222222, dx * 1.6, 0.45, 0.32, b); });
    dm(new SphereGeometry(0.07, 6, 6), 0xffffff, 0, 0.26, -0.24, b);
    bunnies.push({ obj: b, hx: x, hz: z, x, z, tx: x, tz: z, t: i, hop: 0 });
  });
}
function garden() {
  floor(-60, 95, -70, 85, TM('gras'), 6, -0.03);
  floor(15.2, 16.8, 12.1, YARD.z2 - 0.2, TM('betong'), 1.6, 0.0);
  floor(-4.5, 36.5, -16, -13.5, TM('betong'), 1.6, -0.01); // gång bakom huset
  const tree = (x, z, s = 1) => { place(x, z, 0, 0, 0, g => { C(g, 0.15 * s, 0.2 * s, 1.4 * s, 0x7f5539, 0, 0, 0, 8); S(g, 1.0 * s, 0x52b788, 0, 2.0 * s, 0, 1, 1.1, 1, 10); S(g, 0.7 * s, 0x40916c, 0.4 * s, 2.6 * s, 0.2 * s, 1, 1, 1, 8); }); solid(x - 0.3 * s, x + 0.3 * s, z - 0.3 * s, z + 0.3 * s); };
  [[-3, 14, 1.2], [-4, -2, 1], [-3.5, -16, 1.3], [36, 14, 1.1], [35.5, -3, 1.2], [36, -16, 1], [8, -17, 1], [24, -17, 1.2], [2.5, 17, 0.9], [29.5, 17.2, 1.1], [-4, 6, 0.9], [36, 6, 0.9]].forEach(([x, z, s]) => tree(x, z, s));
  // Staket runt tomten
  const X1 = YARD.x1, X2 = YARD.x2, Z1 = YARD.z1, Z2 = YARD.z2;
  for (let x = X1; x <= X2 + 0.01; x += 1.5) { B(staging, 0.1, 0.8, 0.1, 0xffffff, x, 0, Z1); if (Math.abs(x - 16) > 1.2) B(staging, 0.1, 0.8, 0.1, 0xffffff, x, 0, Z2); }
  for (let z = Z1; z <= Z2 + 0.01; z += 1.5) { B(staging, 0.1, 0.8, 0.1, 0xffffff, X1, 0, z); B(staging, 0.1, 0.8, 0.1, 0xffffff, X2, 0, z); }
  [0.35, 0.65].forEach(y => { B(staging, X2 - X1, 0.07, 0.05, 0xffffff, (X1 + X2) / 2, y, Z1); B(staging, X2 - X1, 0.07, 0.05, 0xffffff, (X1 + X2) / 2, y, Z2); B(staging, 0.05, 0.07, Z2 - Z1, 0xffffff, X1, y, (Z1 + Z2) / 2); B(staging, 0.05, 0.07, Z2 - Z1, 0xffffff, X2, y, (Z1 + Z2) / 2); });
  solid(X1, X2, Z1 - 0.2, Z1 + 0.2); solid(X1, X2, Z2 - 0.2, Z2 + 0.2); solid(X1 - 0.2, X1 + 0.2, Z1, Z2); solid(X2 - 0.2, X2 + 0.2, Z1, Z2);
  place(18.5, YARD.z2 - 0.9, 0, 0.4, 0.4, g => { B(g, 0.1, 1.0, 0.1, 0x333333, 0, 0, 0); B(g, 0.35, 0.3, 0.45, 0x2a9d8f, 0, 1.0, 0); });
  [[10.5, 13.6], [21, 13.8], [-2, 9.5], [34, 9.5], [12, -14.6], [30, -14.6]].forEach(([x, z]) => { S(staging, 0.6, 0x74c69d, x, 0.35, z, 1.3, 0.8, 1); S(staging, 0.12, 0xffafcc, x + 0.3, 0.75, z + 0.2); S(staging, 0.12, 0xffd166, x - 0.3, 0.7, z - 0.1); solid(x - 0.7, x + 0.7, z - 0.5, z + 0.5); });
  // Blomrabatt och sandlåda bakom huset
  place(6, -15.2, 0, 3, 1.6, g => { B(g, 3, 0.25, 1.6, 0xd4a373, 0, 0, 0); B(g, 2.8, 0.05, 1.4, 0xf1e3b6, 0, 0.22, 0); S(g, 0.22, 0xe63946, -1.1, 0.35, 0.3, 1, 0.8, 1, 10); C(g, 0.12, 0.2, 0.25, 0x4ea8de, 1.1, 0.27, -0.3, 10); });
  for (let i = 0; i < 9; i++) { const x = 17 + i * 0.6; C(staging, 0.02, 0.02, 0.4, 0x40916c, x, 0, -14.2, 5); S(staging, 0.1, [0xffafcc, 0xffd166, 0xe76f51][i % 3], x, 0.45, -14.2, 1, 0.7, 1, 8); }
  // Gunga (dynamisk sits)
  place(8, 15.6, 0, 0, 0, g => {
    [-1.25, 1.25].forEach(dx => { const a = B(g, 0.1, 2.6, 0.1, 0xe76f51, dx, 0, -0.45); a.rotation.x = 0.18; const b = B(g, 0.1, 2.6, 0.1, 0xe76f51, dx, 0, 0.45); b.rotation.x = -0.18; });
    B(g, 2.7, 0.12, 0.12, 0xe76f51, 0, 2.48, 0);
  });
  solid(6.6, 6.9, 14.9, 16.3); solid(9.1, 9.4, 14.9, 16.3);
  const seat = new Group(); seat.position.set(8, 2.5, 15.6); root.add(seat);
  mesh(new BoxGeometry(0.75, 0.06, 0.4), 0xffd166, 0, -1.95, 0, seat);
  [-0.33, 0.33].forEach(dx => mesh(new CylinderGeometry(0.015, 0.015, 1.95, 4), 0x555555, dx, -0.97, 0, seat));
  Object.assign(swing, { x: 8, z: 15.6, seat, pivotY: 2.5, len: 1.95 });
  // Studsmatta
  place(24.5, 15.6, 0, 0, 0, g => {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; C(g, 0.04, 0.04, 0.55, 0x555555, Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, 6); C(g, 0.03, 0.03, 1.3, 0x52b788, Math.cos(a) * 1.55, 0.55, Math.sin(a) * 1.55, 6); }
    const ring = mesh(new TorusGeometry(1.55, 0.09, 8, 32), 0x4ea8de, 0, 0.58, 0, g); ring.rotation.x = Math.PI / 2;
    const top = mesh(new TorusGeometry(1.55, 0.035, 6, 32), 0x52b788, 0, 1.85, 0, g); top.rotation.x = Math.PI / 2;
  });
  const bed = mesh(new CylinderGeometry(1.45, 1.45, 0.04, 32), 0x264653, 24.5, 0.56, 15.6, root);
  Object.assign(tramp, { x: 24.5, z: 15.6, bed });
  // Skylt vid grinden
  place(14.6, YARD.z2 - 0.6, 0, 0, 0, g => { B(g, 0.08, 1.1, 0.08, 0x7f5539, 0, 0, 0); B(g, 0.9, 0.45, 0.06, 0xf6efe4, 0, 1.0, 0.05); });
  const gs = sprite((g, w, h) => { g.fillStyle = '#2d6a4f'; g.font = '800 64px "Nunito","Segoe UI",Roboto,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🐼 Pandahuset', w / 2, h / 2 + 4); }, 480, 110, 1.6);
  gs.position.set(14.6, 1.75, YARD.z2 - 0.6); root.add(gs);
  gardenMore(tree);

  // Sandslott som växer (5 delar per spade-tag räknas i 5-steg)
  const castle = dynGroup(6, 0.27, -15.25), parts = [];
  const SAND = 0xe9c46a, SAND2 = 0xd4a35a;
  const add = (geo, c, x, y, z) => { const m = dm(geo, c, x, y, z, castle); m.visible = false; parts.push(m); return m; };
  add(new BoxGeometry(1.1, 0.3, 0.7), SAND, 0, 0.15, 0);
  [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].forEach(([x, z]) => add(new CylinderGeometry(0.15, 0.17, 0.55, 10), SAND, x, 0.27, z));
  [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]].forEach(([x, z]) => add(new ConeGeometry(0.19, 0.25, 10), SAND2, x, 0.67, z));
  const flag = new Group(); flag.position.set(0, 0.3, 0); castle.add(flag); flag.visible = false; parts.push(flag);
  dm(new CylinderGeometry(0.015, 0.015, 0.6, 4), 0x555555, 0, 0.3, 0, flag); dm(new BoxGeometry(0.22, 0.13, 0.01), 0xe63946, 0.11, 0.53, 0, flag);
  parts.forEach(m => { m.userData.base = m.position.y; });
  Object.assign(sandbox, { x: 6, z: -15.2, parts, castle });
  // Damm med fiskar
  const PX = -3.2, PZ = 2.0;
  const water = mesh(new CylinderGeometry(1.5, 1.5, 0.04, 28), M(0x5fa8d3), PX, 0.0, PZ, staging, { cast: false });
  water.scale.z = 0.8;
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; S(staging, 0.2 + rnd() * 0.06, i % 3 ? 0x9a9a9a : 0xb5b5b5, PX + Math.cos(a) * 1.62, 0.06, PZ + Math.sin(a) * 1.3, 1, 0.6, 1, 8); }
  solid(PX - 1.6, PX + 1.6, PZ - 1.2, PZ + 1.2);
  [[PX - 0.8, PZ - 0.4], [PX + 0.6, PZ + 0.5]].forEach(([x, z]) => { const lp = mesh(new CylinderGeometry(0.25, 0.25, 0.02, 12, 1, false, 0.4, Math.PI * 1.8), 0x52b788, x, 0.04, z, staging, { cast: false }); lp.rotation.y = rnd() * 6; });
  const fish = [0xf77f00, 0xffffff, 0xf4a261, 0xe63946].map((c, i) => {
    const f = dynGroup(PX, 0.05, PZ);
    const body = dm(new SphereGeometry(0.12, 10, 8), c, 0, 0, 0, f); body.scale.set(1, 0.45, 0.5);
    const tail = dm(new ConeGeometry(0.07, 0.12, 6), c === 0xffffff ? 0xf77f00 : c, -0.15, 0, 0, f); tail.rotation.z = Math.PI / 2;
    return { obj: f, tail, a: i * 1.6, r: 0.5 + (i % 2) * 0.4, sp: 0.5 + i * 0.12 };
  });
  const food = [...Array(6)].map(() => { const m = dm(new SphereGeometry(0.035, 6, 5), 0x9c6644, 0, -1, 0, root); m.visible = false; return m; });
  const ring = mesh(new RingGeometry(0.1, 0.16, 20), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), PX, 0.04, PZ, root, { cast: false, receive: false });
  ring.rotation.x = -Math.PI / 2;
  Object.assign(pond, { x: PX, z: PZ, fish, food, ring });
  // Fjärilar vid blommorna
  [[10.5, 14.5, 0xffafcc], [21, 14.6, 0xffd166], [-2, 10.4, 0x90e0ef], [17.5, -14.8, 0xcdb4db], [34, 10.4, 0xffd166], [3.2, 13.8, 0xff8fab]].forEach(([x, z, c], i) => {
    const b = dynGroup(x, 1.0, z), mat = new MeshBasicMaterial({ color: c, side: DoubleSide });
    const w1 = new Group(), w2 = new Group(); b.add(w1, w2);
    dm(new PlaneGeometry(0.16, 0.13), mat, 0.08, 0, 0, w1).rotation.x = -Math.PI / 2;
    dm(new PlaneGeometry(0.16, 0.13), mat, -0.08, 0, 0, w2).rotation.x = -Math.PI / 2;
    dm(new CylinderGeometry(0.012, 0.012, 0.12, 4), 0x333333, 0, 0, 0, b).rotation.x = Math.PI / 2;
    b.scale.setScalar(2.2);
    butterflies.push({ obj: b, w1, w2, hx: x, hz: z, ph: i * 1.3 });
  });
}

// ---------- Saker att leka med ----------
function addInteractive(kind, x, z, obj, extra = {}) { interactives.push(Object.assign({ kind, x, z, r: 1.3, obj, cool: 0, t: 0 }, extra)); return obj; }
function dynGroup(x, y, z) { const g = new Group(); g.position.set(x, y, z); root.add(g); return g; }
function dm(geo, c, x, y, z, parent) { return mesh(geo, c, x, y, z, parent); }
function buildInteractives() {
  // Boll i hallen som man kan knuffa
  const ball = dynGroup(16, 0.28, 1.5);
  dm(new SphereGeometry(0.28, 18, 14), 0xe63946, 0, 0, 0, ball); dm(new TorusGeometry(0.28, 0.04, 6, 20), 0xffffff, 0, 0, 0, ball);
  addInteractive('ball', 16, 1.5, ball, { vx: 0, vz: 0, r: 0.75 });
  // Badanka som gungar
  const duck = dynGroup(2.4, 0.55, -3.0);
  dm(new SphereGeometry(0.16, 12, 10), 0xffd166, 0, 0, 0, duck); dm(new SphereGeometry(0.1, 10, 8), 0xffd166, 0.12, 0.14, 0, duck); dm(new ConeGeometry(0.04, 0.08, 6), 0xf4a261, 0.22, 0.13, 0, duck).rotation.z = -Math.PI / 2;
  addInteractive('duck', 3.5, -2.0, duck, { msg: '🛁 Kvack! Kvack!', r: 0.8 });
  // Tv:n i vardagsrummet slås på
  const tv = dynGroup(26.6, 0.45, 11.62);
  dm(new BoxGeometry(1.5, 0.9, 0.06), 0x222222, 0, 0.5, 0, tv);
  const screen = dm(new PlaneGeometry(1.38, 0.78), new MeshLambertMaterial({ color: 0x111111 }), 0, 0.5, -0.035, tv); screen.rotation.y = Math.PI;
  addInteractive('tv', 26.6, 11.0, tv, { screen, on: false, msg: '📺 Pandanyheterna: i dag är det bambu till middag!' });
  // Golvlampan tänds/släcks (vardagsrummet)
  const lampShade = dm(new CylinderGeometry(0.16, 0.26, 0.32, 16), new MeshLambertMaterial({ color: 0xfff3c4, emissive: 0x5a4a20 }), 31.4, 1.61, 11.4, root);
  addInteractive('lamp', 31.0, 11.0, lampShade, { on: true });
  // Klossarna i barnrummet: se rooms.js (bygg ett torn)
  // Pizzan snurrar
  const pizza = dynGroup(15.4, 0.78, -9.4);
  for (let q = 0; q < 4; q++) dm(new CylinderGeometry(0.42, 0.42, 0.05, 20, 1, false, q * Math.PI / 2 + 0.05, Math.PI / 2 - 0.1), q === 0 ? 0xf4a261 : 0xe76f51, 0, q === 0 ? 0.04 : 0, 0, pizza);
  addInteractive('spin', 15.4, -8.2, pizza, { msg: '🍕 Pizzan har 4 lika stora bitar. En bit är en fjärdedel!', r: 1.1 });
  // Klockan i verkstaden snurrar visarna
  const hands = dynGroup(8.4, 1.75, -11.78);
  const hh = dm(new BoxGeometry(0.05, 0.3, 0.02), 0x222222, 0, 0.13, 0, hands); const mh = new Group(); hands.add(mh); dm(new BoxGeometry(0.035, 0.45, 0.02), 0x222222, 0, 0.2, 0.01, mh);
  addInteractive('clock', 8.4, -10.6, hands, { minute: mh, hourHand: hh, hour: 3 });
  // Tärningar på spelbordet
  const dice = [0, 1].map(i => { const d = dynGroup(29.15 + i * 0.5, 0.86, -9.05); dm(new BoxGeometry(0.22, 0.22, 0.22), 0xffffff, 0, 0, 0, d); return d; });
  addInteractive('dice', 29.4, -8.0, dice, { r: 1.2 });
  // Muffinsen hoppar
  addInteractive('bake', 28.2, 1.9, null, { r: 0.8 });
  // Jackorna vid dörren / dörrklockan
  addInteractive('bell', 16, 11.0, null, { msg: '🔔 Ding-dong! Välkommen hem!', r: 0.9 });
  // Balansvågen i badrummet
  addInteractive('scale', 9.4, 1.8, null, { msg: '⚖️ Vågen väger jämnt: 1 + 1 = 2 på ena sidan, 2 på andra!', r: 1.1 });
  // Fler saker som säger något när pandan kommer nära
  addInteractive('bounce', 1.6, 6.9, null, { msg: '💤 Boing, boing! Pandan studsar i sängen.', r: 0.9 });
  addInteractive('say', 30.6, 5.6, null, { msg: '🔥 Mys! Kakelugnen är varm och skön.', r: 1.0 });
  addInteractive('say', 2.9, -5.9, null, { msg: '🔺 Kon, ⚪ klot, 🟩 kub och 🟡 cylinder. Vilken form rullar bäst?', r: 1.1 });
  addInteractive('bounce', 18.0, 10.6, null, { msg: '🎋 Mums! Pandan tar en tugga bambu.', r: 0.9 });
  addInteractive('bounce', 20.3, 2.4, null, { msg: '🎋 Mer bambu! Pandan blir glad.', r: 0.9 });
  addInteractive('say', 26.0, -10.6, null, { msg: '🎮 Tv-spel efter matten? Först 10 uppgifter, sen en runda!', r: 1.0 });
  addInteractive('say', 10.0, 10.6, null, { msg: '🧮 Kulramen: 5 röda och 5 vita kulor på varje rad. 5 + 5 = 10!', r: 1.0 });
  addInteractive('say', 8.1, 5.1, null, { msg: '🟧 4 tiotalsstavar och 6 ental. Det blir 46!', r: 1.0 });
  addInteractive('swing', 8, 16.5, null, { r: 0.8 });
  addInteractive('tramp', 24.5, 15.6, null, { r: 1.0 });
  addInteractive('sand', 6, -13.7, null, { r: 0.8 });
  addInteractive('fish', -3.2, 3.75, null, { r: 0.75 });
  // Kylskåpet
  // Kylskåpet öppnas genom att trycka på dörren (se opener)
}

// ---------- Sifferkort att hitta ----------
// 10 kort (1-10) gömda i huset. Hittar man kortet visas dess tiokamrat.
const CARD_SPOTS = [
  [9.4, 5.2], [1.5, 7.3], [30.8, 6.0], [22.2, 4.8], [22.5, -1.5], [16.0, -11.2], [3.2, 1.2], [1.4, -6.0], [31.2, -11.0], [12.0, -1.6]
];
function cardSprite(n) {
  return sprite((g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.roundRect(10, 12, w - 16, h - 16, 18); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(4, 4, w - 16, h - 16, 18); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#ffb703'; g.stroke();
    g.fillStyle = '#2d6a4f'; g.font = `900 ${n === 10 ? 70 : 88}px "Nunito",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), (w - 12) / 2 + 2, (h - 12) / 2 + 6);
  }, 128, 160, 0.55);
}
function buildCards() {
  CARD_SPOTS.forEach(([x, z], i) => { const s = cardSprite(i + 1); s.position.set(x, 0.7, z); root.add(s); cards.push({ n: i + 1, x, z, sprite: s }); });
}

// ---------- Allt ----------
export function buildWorld(parent, labelFn, emojiFn, colorOf) {
  root = parent;
  ROOMS.forEach(r => { roomBits[r.id] = {}; });
  // Ytterväggar med fönster
  wall(0, -12, 32, -12, { outer: true, wins: [[6.3, 1.2], [13, 1.4], [29.5, 1.4]] }); // verktygstavlan står vid x 1.9–4.9
  wall(0, 12, 32, 12, { outer: true, wins: [[5.5, 1.6], [28.5, 1.6]], gaps: [[16, 1.7]], frontDoor: 16 });
  wall(0, -12, 0, 12, { outer: true, wins: [[2, 1.4], [6.8, 1.0], [15.5, 1.0], [20, 1.4]] });
  wall(32, -12, 32, 12, { outer: true, wins: [[2, 1.4], [10.6, 1.2], [18.5, 1.6]] });
  // Innerväggar (dörrhål [mitt längs väggen, bredd])
  wall(11, 4, 11, 12, { gaps: [[4, 1.8]] });
  wall(11, -4, 11, 4, { gaps: [[4, 1.8]] });
  wall(11, -12, 11, -4, { gaps: [[4, 1.8]] });
  wall(21, 4, 21, 12, { gaps: [[4, 3.6]] });
  wall(21, -4, 21, 4, { gaps: [[4, 1.8]] });
  wall(21, -12, 21, -4);
  wall(0, 4, 11, 4); wall(11, 4, 21, 4, { gaps: [[5, 3.6]] }); wall(21, 4, 32, 4, { gaps: [[5.5, 5]] });
  wall(0, -4, 11, -4); wall(11, -4, 21, -4, { gaps: [[5, 1.8]] }); wall(21, -4, 32, -4, { gaps: [[9, 1.8]] });

  barnrummet(); vardagsrummet(); koket(); matsalen(); badrummet(); verkstaden(); spelrummet(); entren(); hallen(); garden();

  // Mattor, ikoner och skyltar
  ROOMS.forEach(r => {
    const col = colorOf(r.id);
    C(staging, 0.95, 0.95, 0.05, col, r.mat[0], 0.015, r.mat[1], 32, { cast: false });
    C(staging, 0.72, 0.72, 0.06, new Color(col).lerp(new Color(0xffffff), 0.55), r.mat[0], 0.016, r.mat[1], 32, { cast: false });
    const icon = emojiFn(r.id); icon.position.set(r.mat[0], 1.9, r.mat[1]); root.add(icon);
    const pulse = mesh(new RingGeometry(0.95, 1.25, 40), new MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }), r.mat[0], 0.05, r.mat[1], root, { cast: false, receive: false });
    pulse.rotation.x = -Math.PI / 2;
    roomBits[r.id].icon = icon; roomBits[r.id].pulse = pulse;
  });
  DOORS.forEach(d => {
    if (d.room && !d.nolabel) { const lb = labelFn(d.room); lb.position.set(d.x + d.ax * 0.5, WALL_H + 0.35, d.z + d.az * 0.5); root.add(lb); }
    if (!d.lock) return;
    const g = new Group(); g.position.set(d.x, 0, d.z); if (d.along === 'z') g.rotation.y = Math.PI / 2; root.add(g);
    const col = colorOf(d.room);
    mesh(new BoxGeometry(d.w - 0.1, DOOR_H - 0.1, 0.1), col, 0, (DOOR_H - 0.1) / 2, 0, g);
    for (let i = 0; i < 2; i++) mesh(new BoxGeometry(d.w - 0.5, 0.6, 0.02), new Color(col).multiplyScalar(0.85).getHex(), 0, 0.5 + i * 0.85, 0.06, g);
    const face = d.along === 'z' ? d.ax : d.az; // sidan man kommer från
    mesh(new TorusGeometry(0.13, 0.04, 8, 16), 0xffb703, 0, 1.18, face * 0.12, g);
    mesh(new BoxGeometry(0.34, 0.28, 0.1), 0xffb703, 0, 1.0, face * 0.12, g);
    const lockIcon = emojiFn('🔒'); lockIcon.scale.multiplyScalar(0.6); lockIcon.position.set(0, 1.6, face * 0.4); g.add(lockIcon);
    const s = d.along === 'z' ? solid(d.x - 0.2, d.x + 0.2, d.z - d.w / 2, d.z + d.w / 2) : solid(d.x - d.w / 2, d.x + d.w / 2, d.z - 0.2, d.z + 0.2);
    roomBits[d.room].lockGroup = g; roomBits[d.room].lockSolid = s; roomBits[d.room].door = d;
  });
  buildInteractives();
  buildCards();
}
