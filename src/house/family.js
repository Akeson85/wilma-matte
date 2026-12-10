// Familjen som flyttar in när barnet vinner dem: pandabarn, partner, bebis, mormor och en kattunge.
// De går omkring i "sitt" område, vinkar och säger något när pandan kommer fram.
import { Group, SphereGeometry, ConeGeometry, CylinderGeometry, TorusGeometry, BoxGeometry, MeshLambertMaterial } from 'three';
import { mesh, B, C, S, sprite } from './kit.js';
import { modelCopy, onModel, poseRig, MODEL_HEIGHT } from './panda.js';
import { registerBuild } from './prizes.js';

const FONT = '"Nunito","Segoe UI",Roboto,system-ui,sans-serif';
export const KINDS = {
  barn:    { scale: 0.62, speed: 1.6, def: 'Pim', zones: [[-5, 37, 13.2, 18.6], [12, 20, 5, 11]], acc: 'keps' },
  partner: { scale: 0.96, speed: 1.1, def: 'Kim', zones: [[21.7, 31.3, 4.7, 11.3], [21.7, 31.3, -3.3, 3.3]], acc: 'rosett' },
  bebis:   { scale: 0.42, speed: 0.55, def: 'Bo', zones: [[1, 10, 5, 11.2]], acc: 'mossa' },
  mormor:  { scale: 0.88, speed: 0.8, def: 'Mormor', zones: [[21.7, 31.3, -3.3, 3.3], [11.7, 20.3, -3.3, 3.3]], acc: 'hatt' },
  katt:    { scale: 1, speed: 1.4, def: 'Misse', zones: [[11.7, 20.3, -3.3, 11.3]], acc: null },
};
const SAY = {
  barn: ['Ska vi gunga? Jag räknar 2, 4, 6…', 'Vet du vad 5 + 5 är? 10!', 'Jag har hittat en bambu! Nu har jag 3.'],
  partner: ['Hej hjärtat! Hur många muffins är 3 grupper med 4? 12!', 'Bra jobbat med matten i dag!', 'Jag dukar för 4. Då behövs 4 tallrikar.'],
  bebis: ['Gaa! 1, 2, 3!', 'Bebis vill ha bambu! 🎋', 'Titt-ut!'],
  mormor: ['Kom och smaka! Jag har bakat 10 bullar, 5 till dig och 5 till mig.', 'När jag var liten räknade vi med kulram.', 'Halva kakan till dig, halva till mig!'],
  katt: ['Mjau! 🐾', 'Purr… Katten har 4 tassar. Två katter har 8!', 'Mjau mjau! (Det betyder hej.)'],
};

function accessory(kind, h) {
  const g = new Group(); g.position.y = h - 0.12;
  if (kind === 'keps') { C(g, 0.2, 0.22, 0.14, 0xe63946, 0, 0, 0, 14); B(g, 0.32, 0.03, 0.2, 0xe63946, 0, 0, 0.22); }
  if (kind === 'rosett') { S(g, 0.1, 0xff8fab, -0.11, 0.05, 0.05, 1, 0.7, 0.5, 8); S(g, 0.1, 0xff8fab, 0.11, 0.05, 0.05, 1, 0.7, 0.5, 8); S(g, 0.05, 0xff5d8f, 0, 0.05, 0.05, 1, 1, 1, 8); }
  if (kind === 'mossa') { S(g, 0.24, 0xffd166, 0, 0, 0, 1, 0.7, 1, 12); S(g, 0.08, 0xffffff, 0, 0.2, 0, 1, 1, 1, 8); }
  if (kind === 'hatt') { C(g, 0.34, 0.34, 0.03, 0xb388eb, 0, 0, 0, 16); C(g, 0.2, 0.22, 0.2, 0xb388eb, 0, 0.02, 0, 14); S(g, 0.06, 0xffafcc, 0.18, 0.12, 0.08, 1, 1, 1, 8); }
  return g;
}
// Enkel panda av former (om ingen egen modell finns)
function shapePanda() {
  const g = new Group(), W = 0xffffff, K = 0x222222;
  S(g, 0.42, W, 0, 0.62, 0, 1, 1.1, 0.95); S(g, 0.36, W, 0, 1.3, 0.02);
  S(g, 0.12, K, -0.27, 1.58, 0); S(g, 0.12, K, 0.27, 1.58, 0); S(g, 0.08, K, -0.13, 1.33, 0.3, 1, 1.3, 0.5); S(g, 0.08, K, 0.13, 1.33, 0.3, 1, 1.3, 0.5);
  S(g, 0.14, K, -0.2, 0.18, 0.05); S(g, 0.14, K, 0.2, 0.18, 0.05); S(g, 0.11, K, -0.4, 0.8, 0.05, 1, 1.6, 1); S(g, 0.11, K, 0.4, 0.8, 0.05, 1, 1.6, 1);
  return g;
}
function cat() {
  const g = new Group(), O = 0xf4a261, D = 0xe76f51;
  S(g, 0.22, O, 0, 0.3, 0, 0.8, 0.75, 1.3, 12); S(g, 0.16, O, 0, 0.48, 0.28, 1, 1, 1, 12);
  [-1, 1].forEach(s => { const e = mesh(new ConeGeometry(0.06, 0.1, 6), D, s * 0.09, 0.64, 0.27, g); e.rotation.z = -s * 0.2; S(g, 0.025, 0x222222, s * 0.06, 0.5, 0.42, 1, 1, 0.5, 6); });
  S(g, 0.025, 0xff8fab, 0, 0.46, 0.44, 1, 0.8, 0.6, 6);
  const legs = [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.18], [0.1, -0.18]].map(([x, z]) => { const l = new Group(); l.position.set(x, 0.2, z); g.add(l); C(l, 0.04, 0.04, 0.2, O, 0, -0.2, 0, 6); return l; });
  const tail = new Group(); tail.position.set(0, 0.35, -0.28); g.add(tail); const tm = C(tail, 0.03, 0.04, 0.4, D, 0, 0, 0, 6); tm.rotation.x = -0.6;
  return { g, legs, tail };
}
function nameTag(text) {
  return sprite((g, w, h) => {
    g.font = `800 52px ${FONT}`; const tw = Math.min(w - 20, g.measureText(text).width + 40);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect((w - tw) / 2, 10, tw, h - 20, 30); g.fill();
    g.fillStyle = '#2d6a4f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 3);
  }, 420, 90, 1.1);
}

export const members = [];
let ctx = null;
export function initFamily(c) { ctx = c; }

function build(m) {
  const K = KINDS[m.kind];
  m.body = new Group(); m.holder.add(m.body);
  if (m.kind === 'katt') { const c = cat(); m.body.add(c.g); m.cat = c; m.h = 0.7; }
  else {
    const copy = modelCopy();
    if (copy) { m.body.add(copy.g); m.rig = copy.rig; } else m.body.add(shapePanda());
    m.body.scale.setScalar(K.scale * 1.0); m.h = MODEL_HEIGHT * K.scale;
    if (K.acc) { const a = accessory(K.acc, MODEL_HEIGHT); m.body.add(a); }
  }
  setName(m, m.name);
}
export function setName(m, name) {
  m.name = name;
  if (m.tag) { m.holder.remove(m.tag); m.tag.material.map.dispose(); }
  m.tag = nameTag(name); m.tag.position.y = (m.h || 1) + 0.35; m.holder.add(m.tag);
}
export function addMember(kind, name) {
  if (members.some(m => m.kind === kind)) return members.find(m => m.kind === kind);
  const K = KINDS[kind], z = K.zones[0];
  const m = { kind, name: name || K.def, holder: new Group(), x: (z[0] + z[1]) / 2, z: (z[2] + z[3]) / 2, heading: 0, walkT: 0, target: null, wait: 1, near: false, wave: 0 };
  // Starta på en ledig plats i området
  for (let i = 0; i < 40 && ctx.hits(m.x, m.z, 0.35); i++) { m.x = z[0] + Math.random() * (z[1] - z[0]); m.z = z[2] + Math.random() * (z[3] - z[2]); }
  m.holder.position.set(m.x, 0, m.z); ctx.root.add(m.holder);
  onModel(() => build(m));
  members.push(m); return m;
}
function pickTarget(m) {
  const zs = KINDS[m.kind].zones;
  for (let i = 0; i < 20; i++) {
    const z = zs[Math.random() * zs.length | 0], x = z[0] + Math.random() * (z[1] - z[0]), y = z[2] + Math.random() * (z[3] - z[2]);
    if (!ctx.hits(x, y, 0.4)) return { x, z: y };
  }
  return null;
}
// px, pz = pandans plats. Returnerar en hälsning när pandan precis kommit fram.
export function updateFamily(dt, t, px, pz) {
  let greet = null;
  for (const m of members) {
    if (m.played) continue; // barnet spelar som den här just nu
    const K = KINDS[m.kind], dP = Math.hypot(px - m.x, pz - m.z);
    let moving = 0;
    if (dP < 1.9) {
      const want = Math.atan2(px - m.x, pz - m.z); let d = want - m.heading; d = Math.atan2(Math.sin(d), Math.cos(d)); m.heading += d * Math.min(1, dt * 6);
      if (!m.near) { m.near = true; m.wave = 2.5; const L = SAY[m.kind]; greet = `<b>${m.name}:</b> ${L[Math.random() * L.length | 0]}`; }
    } else {
      if (dP > 3) m.near = false;
      if (m.wait > 0) m.wait -= dt;
      else {
        if (!m.target) m.target = pickTarget(m);
        if (m.target) {
          const dx = m.target.x - m.x, dz = m.target.z - m.z, d = Math.hypot(dx, dz);
          if (d < 0.2) { m.target = null; m.wait = 1 + Math.random() * 3; }
          else {
            const want = Math.atan2(dx, dz); let a = want - m.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); m.heading += a * Math.min(1, dt * 5);
            const st = Math.min(d, K.speed * dt), nx = m.x + Math.sin(m.heading) * st, nz = m.z + Math.cos(m.heading) * st;
            if (ctx.hits(nx, nz, 0.3) || Math.hypot(px - nx, pz - nz) < 0.8) { m.target = null; m.wait = 0.4; }
            else { m.x = nx; m.z = nz; moving = 1; }
          }
        }
      }
    }
    m.wave = Math.max(0, m.wave - dt);
    m.walkT += dt * (4 + K.speed * 2.6) * moving;
    m.holder.position.set(m.x, 0, m.z); if (m.body) m.body.rotation.y = m.heading;
    if (m.tag) m.tag.position.y = (m.h || 1) + 0.35 + Math.sin(t * 2 + m.x) * 0.04;
    if (m.rig) poseRig(m.rig, t, moving, m.walkT, m.wave > 0 ? 1 : 0);
    else if (m.cat) { m.cat.legs.forEach((l, i) => { l.rotation.x = Math.sin(m.walkT * 1.5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.6 * moving; }); m.cat.tail.rotation.z = Math.sin(t * 3) * 0.4; }
    else if (m.body) m.body.position.y = moving ? Math.abs(Math.sin(m.walkT)) * 0.06 : 0;
  }
  return greet;
}

// Animera en familjemedlem som barnet styr (k = hur mycket den går)
export function animateAvatar(m, t, k, walkT, wv = 0) {
  if (m.rig) poseRig(m.rig, t, k, walkT, wv);
  else if (m.cat) { m.cat.legs.forEach((l, i) => { l.rotation.x = Math.sin(walkT * 1.5 + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.6 * k; }); m.cat.tail.rotation.z = Math.sin(t * 3) * 0.4; }
  else if (m.body) m.body.position.y = Math.abs(Math.sin(walkT)) * 0.06 * k;
}
// Guldpandan (vinst 21): en kopia av pandan i guld på en sockel
registerBuild(21, { solid: [0.9, 0.9], b: g => {
  C(g, 0.45, 0.5, 0.45, 0xf6efe4, 0, 0, 0, 16);
  const gold = new MeshLambertMaterial({ color: 0xffc300, emissive: 0x5a3d00 });
  onModel(() => {
    const c = modelCopy(); const body = c ? c.g : shapePanda();
    if (c && c.rig) { poseRig(c.rig, 0, 0, 0, 1); c.rig.armL.rotation.z = 1.1; }
    body.traverse(o => { if (o.isMesh) o.material = gold; });
    body.scale.setScalar(0.6); body.position.y = 0.45; g.add(body);
  });
} });
void TorusGeometry; void CylinderGeometry; void SphereGeometry; void BoxGeometry;
