// Vinster i Pandahuset: en ny sak för varje medalj (klarat prov). Vissa vinster är nya familjemedlemmar.
// Vunna saker hamnar i affären, och barnet ställer ut dem var hon vill (Store.s.placed).
import { Group, BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, PlaneGeometry, MeshBasicMaterial, DoubleSide } from 'three';
import { Vector3 } from 'three';
import { B, C, S, mesh } from './kit.js';
const UP = new Vector3(0, 1, 0), V = new Vector3();

// fam: nyckel för familjemedlem (byggs i family.js), where: var hen bor. Övriga saker hamnar i affären.
export const PRIZES = [
  { n: 1, icon: '🛋️', name: 'En sittsäck', where: 'i barnrummet' },
  { n: 2, icon: '🧸', name: 'En jättestor nalle', where: 'i barnrummet' },
  { n: 3, icon: '🐼', name: 'Ett pandabarn', where: 'i trädgården', fam: 'barn' },
  { n: 4, icon: '🌴', name: 'En palm', where: 'i entrén' },
  { n: 5, icon: '🎹', name: 'Ett piano', where: 'i hallen' },
  { n: 6, icon: '🐼', name: 'Pandans partner', where: 'i vardagsrummet', fam: 'partner' },
  { n: 7, icon: '🐠', name: 'Ett akvarium', where: 'i entrén' },
  { n: 8, icon: '🏀', name: 'En basketkorg', where: 'i trädgården' },
  { n: 9, icon: '🐼', name: 'En pandabebis', where: 'i barnrummet', fam: 'bebis' },
  { n: 10, icon: '🌻', name: 'Solrosor', where: 'i trädgården' },
  { n: 11, icon: '🏡', name: 'En lekstuga', where: 'i trädgården' },
  { n: 12, icon: '🛝', name: 'En rutschkana', where: 'i trädgården' },
  { n: 13, icon: '🎨', name: 'Ett staffli', where: 'i verkstaden' },
  { n: 14, icon: '🐼', name: 'Mormor panda', where: 'i köket', fam: 'mormor' },
  { n: 15, icon: '🪁', name: 'En drake', where: 'högt över trädgården' },
  { n: 16, icon: '⛺', name: 'Ett tält', where: 'bakom huset' },
  { n: 17, icon: '🚲', name: 'En cykel', where: 'vid ytterdörren' },
  { n: 18, icon: '🪩', name: 'En discokula', where: 'i spelrummet' },
  { n: 19, icon: '🐱', name: 'En kattunge', where: 'i hallen', fam: 'katt' },
  { n: 20, icon: '🎠', name: 'En karusell', where: 'bakom huset' },
  { n: 21, icon: '🏆', name: 'En guldpanda', where: 'vid grinden' },
];

// Varje sak: (g) => bygger i lokala koordinater. solid: [bredd, djup] runt mitten (eller null).
const BUILD = {
  1: { solid: [1.0, 1.0], b: g => { S(g, 0.5, 0xff8fab, 0, 0.3, 0, 1, 0.6, 1, 16); S(g, 0.32, 0xff8fab, 0, 0.55, -0.25, 1, 0.9, 0.6, 14); } },
  2: { solid: [0.9, 0.9], b: g => {
    const c = 0xc68b59, d = 0x9c6644;
    S(g, 0.4, c, 0, 0.42, 0, 1, 1.05, 0.9); S(g, 0.28, c, 0, 1.0, 0.02); S(g, 0.12, c, -0.2, 1.22, 0); S(g, 0.12, c, 0.2, 1.22, 0);
    S(g, 0.11, 0xe9c9a6, 0, 0.95, 0.24, 1, 0.8, 0.6); S(g, 0.04, 0x222222, 0, 0.98, 0.31); S(g, 0.035, 0x222222, -0.1, 1.06, 0.25); S(g, 0.035, 0x222222, 0.1, 1.06, 0.25);
    S(g, 0.13, d, -0.36, 0.55, 0.1, 1, 1.4, 1); S(g, 0.13, d, 0.36, 0.55, 0.1, 1, 1.4, 1); S(g, 0.15, d, -0.2, 0.12, 0.25); S(g, 0.15, d, 0.2, 0.12, 0.25);
    B(g, 0.3, 0.12, 0.06, 0xe63946, 0, 0.72, 0.3);
  } },
  4: { solid: [0.6, 0.6], b: g => {
    C(g, 0.25, 0.2, 0.4, 0xd4a373, 0, 0, 0, 12); C(g, 0.06, 0.08, 1.3, 0x9c6644, 0, 0.4, 0, 8);
    for (let i = 0; i < 6; i++) { const l = mesh(new BoxGeometry(0.9, 0.03, 0.22), 0x52b788, Math.cos(i) * 0.35, 1.68, Math.sin(i) * 0.35, g); l.rotation.y = -i; l.rotation.z = -0.35; l.position.x = Math.cos(i * 1.05) * 0.4; l.position.z = Math.sin(i * 1.05) * 0.4; l.rotation.y = -i * 1.05; }
  } },
  5: { solid: [1.5, 0.8], b: g => {
    B(g, 1.4, 1.1, 0.5, 0x222222, 0, 0, 0); B(g, 1.3, 0.04, 0.22, 0xffffff, 0, 0.72, 0.32);
    for (let i = 0; i < 9; i++) B(g, 0.06, 0.03, 0.12, 0x111111, -0.56 + i * 0.14, 0.76, 0.28);
    B(g, 0.12, 0.6, 0.12, 0x222222, -0.6, 0, 0.32); B(g, 0.12, 0.6, 0.12, 0x222222, 0.6, 0, 0.32);
  } },
  7: { solid: [1.1, 0.6], b: g => {
    B(g, 1.0, 0.7, 0.45, 0x7f5539, 0, 0, 0);
    mesh(new BoxGeometry(1.0, 0.6, 0.45), { color: 0x90e0ef, opacity: 0.55 }, 0, 1.0, 0, g);
    B(g, 0.96, 0.06, 0.41, 0xe9c46a, 0, 0.71, 0);
    [[0xf77f00, -0.2, 0.95], [0xffd166, 0.15, 1.1], [0xe63946, 0.3, 0.88]].forEach(([c, x, y]) => { const f = S(g, 0.06, c, x, y, 0.05, 1.4, 0.8, 0.6, 8); f.userData.fish = true; });
    for (let i = 0; i < 4; i++) C(g, 0.015, 0.015, 0.3 + i * 0.05, 0x40916c, -0.4 + i * 0.08, 0.74, -0.1, 5);
  } },
  8: { solid: [0.4, 0.4], b: g => {
    C(g, 0.05, 0.05, 2.6, 0x555555, 0, 0, 0, 8); B(g, 0.9, 0.6, 0.04, 0xffffff, 0, 2.4, 0.05);
    const ring = mesh(new TorusGeometry(0.22, 0.02, 6, 20), 0xe76f51, 0, 2.5, 0.32, g); ring.rotation.x = Math.PI / 2;
    S(g, 0.12, 0xf4a261, 0.5, 0.12, 0.6);
  } },
  10: { solid: [2.2, 0.4], b: g => {
    for (let i = 0; i < 5; i++) { const x = -0.9 + i * 0.45, h = 1.1 + (i % 2) * 0.35; C(g, 0.025, 0.025, h, 0x40916c, x, 0, 0, 5); const f = mesh(new CylinderGeometry(0.2, 0.2, 0.04, 14), 0xffc300, x, h, 0.05, g); f.rotation.x = Math.PI / 2 - 0.3; S(g, 0.09, 0x7f5539, x, h + 0.02, 0.09, 1, 1, 0.4, 8); }
  } },
  11: { solid: [1.9, 1.9], b: g => {
    B(g, 1.8, 1.2, 1.8, 0xffe5b4, 0, 0, 0);
    const roof = mesh(new ConeGeometry(1.45, 0.9, 4), 0xe63946, 0, 1.65, 0, g); roof.rotation.y = Math.PI / 4;
    B(g, 0.5, 0.8, 0.04, 0x9c6644, 0, 0, 0.91); B(g, 0.4, 0.35, 0.04, 0x90e0ef, 0.5, 0.55, 0.91); B(g, 0.4, 0.35, 0.04, 0x90e0ef, -0.55, 0.55, 0.91);
    B(g, 1.9, 0.12, 0.3, 0xff8fab, 0, 0.42, 1.05);
  } },
  12: { solid: [1.0, 2.8], b: g => {
    B(g, 0.8, 0.06, 0.8, 0x4ea8de, 0, 1.4, -1.0); [[-0.35, -1.35], [0.35, -1.35], [-0.35, -0.65], [0.35, -0.65]].forEach(([x, z]) => B(g, 0.07, 1.4, 0.07, 0x555555, x, 0, z));
    for (let i = 0; i < 5; i++) B(g, 0.7, 0.04, 0.06, 0x555555, 0, 0.25 + i * 0.27, -1.4);
    const s = mesh(new BoxGeometry(0.6, 0.05, 2.0), 0xffd166, 0, 0.75, 0.3, g); s.rotation.x = 0.68;
    [-0.31, 0.31].forEach(x => { const r = mesh(new BoxGeometry(0.04, 0.15, 2.0), 0xe76f51, x, 0.82, 0.3, g); r.rotation.x = 0.68; });
  } },
  13: { solid: [0.8, 0.6], b: g => {
    [[-0.3, 0.2], [0.3, 0.2]].forEach(([x, z]) => { const l = B(g, 0.05, 1.6, 0.05, 0x9c6644, x, 0, z); l.rotation.x = -0.12; }); B(g, 0.05, 1.5, 0.05, 0x9c6644, 0, 0, -0.25);
    B(g, 0.7, 0.55, 0.03, 0xffffff, 0, 0.85, 0.24); B(g, 0.25, 0.2, 0.01, 0x4ea8de, -0.1, 1.1, 0.26); S(g, 0.08, 0xffd166, 0.15, 1.2, 0.26, 1, 1, 0.2); B(g, 0.6, 0.08, 0.01, 0x52b788, 0, 0.9, 0.26);
  } },
  15: { solid: null, b: g => {
    const kite = new Group(); kite.position.set(0, 6.2, -3); g.add(kite); kite.userData.kite = true;
    const k = mesh(new PlaneGeometry(1.0, 1.0), new MeshBasicMaterial({ color: 0xe63946, side: DoubleSide }), 0, 0, 0, kite); k.rotation.z = Math.PI / 4; k.rotation.x = -0.6;
    const k2 = mesh(new PlaneGeometry(0.5, 0.5), new MeshBasicMaterial({ color: 0xffd166, side: DoubleSide }), 0, 0.02, 0.01, kite); k2.rotation.z = Math.PI / 4; k2.rotation.x = -0.6;
    for (let i = 0; i < 4; i++) { const bow = mesh(new PlaneGeometry(0.18, 0.1), new MeshBasicMaterial({ color: [0x4ea8de, 0x52b788][i % 2], side: DoubleSide }), 0, -0.8 - i * 0.35, 0.2 + i * 0.12, kite); bow.userData.tail = i; }
    const line = mesh(new CylinderGeometry(0.008, 0.008, 1, 3), 0xffffff, 0, 0, 0, g, { cast: false }); line.userData.line = true;
    C(g, 0.06, 0.08, 0.5, 0x7f5539, 0, 0, 0, 6);
  } },
  16: { solid: [2.0, 1.8], b: g => {
    const t = mesh(new ConeGeometry(1.2, 1.5, 4), 0x2a9d8f, 0, 0.75, 0, g); t.rotation.y = Math.PI / 4;
    const door = mesh(new ConeGeometry(0.45, 0.9, 3), 0x264653, 0, 0.45, 0.62, g); door.rotation.y = Math.PI;
    C(g, 0.02, 0.02, 1.8, 0x555555, 0, 0, 0, 4); B(g, 0.25, 0.15, 0.01, 0xffd166, 0.13, 1.6, 0);
  } },
  17: { solid: [1.4, 0.6], b: g => {
    [-0.45, 0.45].forEach(x => { const w = mesh(new TorusGeometry(0.28, 0.035, 6, 20), 0x222222, x, 0.3, 0, g); w.rotation.y = 0; });
    const f1 = B(g, 0.9, 0.05, 0.05, 0x4ea8de, 0, 0.55, 0); const f2 = mesh(new BoxGeometry(0.05, 0.4, 0.05), 0x4ea8de, -0.2, 0.42, 0, g); f2.rotation.z = 0.5; void f1;
    B(g, 0.25, 0.05, 0.12, 0x222222, -0.25, 0.75, 0); C(g, 0.02, 0.02, 0.3, 0x555555, 0.35, 0.55, 0, 4); B(g, 0.04, 0.04, 0.5, 0x555555, 0.35, 0.85, 0);
    const bask = mesh(new BoxGeometry(0.28, 0.18, 0.3), 0xd4a373, 0.55, 0.75, 0, g); void bask;
  } },
  18: { solid: null, b: g => {
    C(g, 0.01, 0.01, 0.35, 0x555555, 0, 2.25, 0, 4);
    const ball = S(g, 0.28, 0xd9d9d9, 0, 2.05, 0, 1, 1, 1, 10); ball.userData.disco = true;
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const sp = mesh(new BoxGeometry(0.08, 0.08, 0.01), [0xff8fab, 0x90e0ef, 0xffd166, 0x95d5b2][i % 4], Math.cos(a) * 0.28, (i % 3 - 1) * 0.12, Math.sin(a) * 0.28, ball); sp.lookAt(0, sp.position.y, 0); }
  } },
  20: { solid: [2.4, 2.4], b: g => {
    C(g, 1.15, 1.15, 0.15, 0xffffff, 0, 0, 0, 24); C(g, 0.06, 0.06, 2.1, 0xe9c46a, 0, 0, 0, 8);
    const top = new Group(); top.userData.spin = true; g.add(top);
    const roof = mesh(new ConeGeometry(1.3, 0.6, 12), 0xe63946, 0, 2.4, 0, top); void roof;
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; C(top, 0.025, 0.025, 1.9, 0xe9c46a, Math.cos(a) * 0.8, 0.15, Math.sin(a) * 0.8, 5); const h = B(top, 0.18, 0.3, 0.5, [0xffffff, 0xffafcc, 0x90e0ef, 0xffd166][i], Math.cos(a) * 0.8, 0.55, Math.sin(a) * 0.8); h.rotation.y = -a; h.userData.horse = i; }
  } },
};

export const placeable = n => !!BUILD[n];
export function registerBuild(n, def) { BUILD[n] = def; }
// Bygg en vunnen sak. Returnerar { g, w, d, block } där w x d är fotavtrycket (block = om man krockar med den)
export function makePrize(n, root) {
  const d = BUILD[n], g = new Group(); root.add(g);
  d.b(g);
  const [w, dd] = d.solid || [0.6, 0.6];
  return { g, w, d: dd, block: !!d.solid };
}
// Små rörelser: drake, discokula, karusell, akvariefiskar
export function animatePrizes(items, t) {
  for (const it of items) {
    it.g.traverse(o => {
      const u = o.userData;
      if (u.kite) { o.position.x = Math.sin(t * 0.5) * 1.2; o.position.y = 6.2 + Math.sin(t * 0.9) * 0.4; o.rotation.z = Math.sin(t * 0.7) * 0.25; }
      else if (u.tail !== undefined) o.rotation.y = Math.sin(t * 4 + u.tail) * 0.6;
      else if (u.line) { const k = it.g.children.find(c => c.userData.kite); if (k) { const dx = k.position.x, dy = k.position.y, dz = k.position.z, L = Math.hypot(dx, dy, dz); o.scale.y = L; o.position.set(dx / 2, dy / 2, dz / 2); o.quaternion.setFromUnitVectors(UP, V.set(dx, dy, dz).normalize()); } }
      else if (u.disco) o.rotation.y = t * 1.2;
      else if (u.spin) o.rotation.y = t * 0.6;
      else if (u.horse !== undefined) o.position.y = 0.55 + Math.sin(t * 2.5 + u.horse * 1.6) * 0.18;
      else if (u.fish) { o.userData.base = o.userData.base ?? o.position.x; o.position.x = Math.sin(t * 0.8 + o.position.y * 9) * 0.35; o.rotation.y = Math.cos(t * 0.8 + o.position.y * 9) > 0 ? 0 : Math.PI; }
    });
  }
}
