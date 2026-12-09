// Pandan: egen modell från models/panda.glb om den finns (riggas automatiskt), annars en panda av former.
import {
  Group, Mesh, MeshBasicMaterial, SphereGeometry, CylinderGeometry, CapsuleGeometry, CircleGeometry,
  Vector3, Box3, AnimationMixer, LoopRepeat, Bone, Skeleton, SkinnedMesh, Uint16BufferAttribute, Float32BufferAttribute
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mesh } from './kit.js';

const MODEL_URL = new URL('../models/panda.glb', import.meta.url).href;
const MODEL_HEIGHT = 1.9;
let panda, shapes, custom = null, rig = null, mixer = null, clips = {}, curClip = null, legs = [], arms = [], body, head;
const add = (geo, color, x, y, z, parent) => mesh(geo, color, x, y, z, parent);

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
  const sh = new Mesh(new CircleGeometry(0.55, 20), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, depthWrite: false }));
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
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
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


export function createPanda(parent) {
  panda = new Group(); shapes = makePanda(); shapes.scale.setScalar(1.27); panda.add(shapes, shadow()); parent.add(panda);
  loadCustomPanda();
  return panda;
}
// k = hur mycket pandan går (0..1), walkT = gångfas
let waveAmt = 0, waveOn = false;
export function wave(on) { waveOn = on; }
export function animatePanda(dt, t, k, walkT) {
  waveAmt += ((waveOn && k < 0.2 ? 1 : 0) - waveAmt) * Math.min(1, dt * 6);
  const wv = waveAmt, wig = Math.sin(t * 12) * 0.35 * wv;
  const sw = Math.sin(walkT) * 0.7 * k;
  legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
  arms[0].rotation.x = -sw * 0.8; arms[1].rotation.x = sw * 0.8 * (1 - wv) - 2.6 * wv; arms[1].rotation.z = wig;
  body.position.y = 0.68 + Math.abs(Math.sin(walkT)) * 0.06 * k + Math.sin(t * 2) * 0.01;
  head.position.y = 1.3 + Math.abs(Math.sin(walkT)) * 0.05 * k + Math.sin(t * 2) * 0.015;
  head.rotation.z = Math.sin(t * 1.3) * 0.06 * (1 - k);
  if (!custom) return;
  if (mixer) { playClip(k > 0.2 ? 'walk' : 'idle'); mixer.update(dt); }
  const wob = (mixer && clips.walk) ? 0 : rig ? 0.3 : 1;
  if (rig) {
    const s2 = Math.sin(walkT), idle = Math.sin(t * 1.6) * 0.05 * (1 - k);
    rig.armL.rotation.set(-s2 * 0.7 * k, 0, 1.2 + idle);
    rig.armR.rotation.set(s2 * 0.7 * k + wig, 0, (-1.2 - idle) * (1 - wv) + 1.1 * wv);
    rig.legL.rotation.x = s2 * 0.55 * k;
    rig.legR.rotation.x = -s2 * 0.55 * k;
    rig.spine.rotation.y = s2 * 0.08 * k;
    if (rig.tail) rig.tail.rotation.y = Math.sin(t * (4 + 6 * k)) * 0.5;
  }
  custom.rotation.z = Math.sin(walkT) * 0.12 * k * wob;
  custom.position.y = Math.abs(Math.sin(walkT)) * 0.08 * k * wob + Math.sin(t * 2) * 0.01;
}
// En liten glädjehoppning (när hon hittar något)
export function cheer(amount) { if (panda) panda.position.y = amount; }
