// Pandahuset i 3D (Three.js). Bygg om efter ändringar:  npm run build:house
// Delar: house/kit.js (byggklossar), house/world.js (villan, möbler, saker att leka med), house/panda.js (pandan).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Group, SRGBColorSpace, PCFShadowMap,
  Mesh, PlaneGeometry, MeshBasicMaterial, DoubleSide, Vector3, Raycaster, Vector2
} from 'three';
import { solids, fades, merge, sprite } from './house/kit.js';
import { buildWorld, buildUpstairs, UP_Y, ROOMS, DOORS, START, interactives, cards, roomBits, swing, tramp, sandbox, pond, butterflies, bakery, openables, bunnies, slide, YARD } from './house/world.js';
import { sfx, unlockAudio, soundOn, setSound } from './house/sfx.js';
import { PRIZES, makePrize, placeable, animatePrizes } from './house/prizes.js';
import { initFamily, addMember, updateFamily, members, setName, KINDS, animateAvatar } from './house/family.js';
import { createPanda, animatePanda, wave, outfitParent, onOutfitChange, sit, carry, hipHeight } from './house/panda.js';
import { CLOTHES, SLOT_NAME, buildCloth, animateClothes } from './house/clothes.js';
import { buildRoomPlays, ROOMPLAY } from './house/rooms.js';
import { B as kB, C as kC, S as kS } from './house/kit.js';

let built = false, running = false, raf = 0, last = 0;
let renderer, scene, camera, root, sun, hud, card, cardKey = '', toast;
let panda, hopsLeft = 0, stairSign = null;
const pos = { x: START.x, z: START.z }; let heading = Math.PI, walkT = 0, speed = 0, hop = 0;
const input = { x: 0, z: 0 }, keys = {};
let level = 0, upGroup = null; // 0 = bottenvåning, 1 = övervåning
const UP_NEED = 7;
const upOpen = () => Store.isTest || House.medals() >= UP_NEED;
const area = id => Tasks.AREAS.find(a => a.id === id);

// ---------- Skyltar ----------
const FONT = '"Nunito","Segoe UI",Roboto,system-ui,sans-serif';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const labels = [];
function label(text, color) {
  return track(sprite((g, w, h) => {
    rr(g, 6, 6, w - 12, h - 12, 40); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#1f2a24'; g.font = `800 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  }, 640, 130, 2.6));
}
function track(s) { labels.push(s); return s; }
function emoji(ch, scale = 1.0) {
  return sprite((g, w, h) => { g.font = `110px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 8); }, 140, 140, scale);
}
const roomName = id => ROOMS.find(r => r.id === id).name;
// Stora, tydliga skyltar över mattorna: vad rummet handlar om
const SIGNS = { 1: ['1 2 3', '#ff8a5b'], 2: ['+  −', '#4ea8de'], 3: ['×  ÷', '#2a9d8f'], 4: ['½  ¼', '#e76f51'], 5: ['=', '#52b788'], 6: ['⏰ cm', '#f4a261'], 7: ['📊 🎲', '#43aa8b'] };
function sign(id) {
  const [txt, col] = SIGNS[id];
  return sprite((g, w, h) => {
    rr(g, 10, 10, w - 20, h - 20, 60); g.fillStyle = col; g.fill(); g.lineWidth = 14; g.strokeStyle = '#fff'; g.stroke();
    g.font = `900 ${txt.length > 3 ? 120 : 150}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 16; g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeText(txt, w / 2 + 4, h / 2 + 12);
    g.fillStyle = '#fff'; g.fillText(txt, w / 2, h / 2 + 8);
  }, 400, 230, 1.7);
}

// ---------- Bygg ----------
function build() {
  scene = new Scene();
  scene.background = new Color(0xcfe8f0);
  root = new Group(); scene.add(root);
  scene.add(new HemisphereLight(0xfff8ee, 0xb3a68f, 1.35));
  sun = new DirectionalLight(0xfff0d8, 1.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = 1; sc.far = 50;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  buildWorld(root,
    id => label(`${area(id).icon} ${roomName(id)}`, area(id).color),
    x => typeof x === 'number' ? sign(x) : emoji(x, 1.0),
    id => area(id).color);
  const n = merge(root);
  // Väggar som kan bli genomskinliga kastar inga skuggor
  const fadeMats = new Set(Object.values(fades).flatMap(f => f.mats));
  root.children.forEach(m => { if (m.isMesh && fadeMats.has(m.material)) m.castShadow = false; });
  console.info('Pandahuset: ' + n + ' sammanslagna delar');
  // Övervåningen
  upGroup = new Group(); root.add(upGroup);
  buildUpstairs(upGroup, (text, color) => sprite((g, w, h) => {
    rr(g, 6, 6, w - 12, h - 12, 40); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#1f2a24'; g.font = `800 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  }, 640, 130, 2.6));
  merge(upGroup);
  const fadeMats2 = new Set(Object.values(fades).flatMap(f => f.mats));
  upGroup.children.forEach(m => { if (m.isMesh && fadeMats2.has(m.material)) m.castShadow = false; });
  upGroup.position.y = UP_Y; upGroup.visible = false;

  // Lekar i rummen (torn, dans, fruktsallad, duka, bubbelbad, fågelholk, bowling)
  buildRoomPlays(root, interactives); Object.keys(ROOMPLAY).forEach(k => { PLAY[k] = 1; });
  // Skylt vid trappans nedersta steg
  stairSign = emoji('⬆️', 0.55); stairSign.position.set(20.6, 1.3, -2.3); root.add(stairSign);
  panda = createPanda(root);
  initFamily({ root, hits: (x, z, r) => hits(x, z, r, 0) });
  // Garderoben i entrén (kläder till pandan)
  const wr = new Group(); wr.position.set(11.42, 0, 5.4); wr.rotation.y = Math.PI / 2; root.add(wr);
  kB(wr, 1.3, 2.0, 0.55, 0xf6efe4, 0, 0, 0); kB(wr, 0.62, 1.85, 0.03, 0xffafcc, -0.33, 0.08, 0.28); kB(wr, 0.62, 1.85, 0.03, 0x90e0ef, 0.33, 0.08, 0.28);
  kC(wr, 0.03, 0.03, 0.2, 0xe9c46a, -0.06, 0.95, 0.31, 6); kC(wr, 0.03, 0.03, 0.2, 0xe9c46a, 0.06, 0.95, 0.31, 6); kS(wr, 0.12, 0xffc300, 0, 2.15, 0.1, 1, 1, 0.4, 10);
  wr.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  solids.push({ x1: 11.1, x2: 11.72, z1: 4.72, z2: 6.08 });
  interactives.push({ kind: 'wardrobe', x: 12.3, z: 5.4, r: 0.7, cool: 0, t: 0 });
  applyOutfit(); onOutfitChange(applyOutfit);
  // Konfetti (återanvänds)
  const geo = new PlaneGeometry(0.12, 0.08), COLS = [0xe63946, 0xffd166, 0x4ea8de, 0x52b788, 0xff8fab, 0xf4a261];
  for (let i = 0; i < 70; i++) { const m = new Mesh(geo, new MeshBasicMaterial({ color: COLS[i % COLS.length], side: DoubleSide })); m.visible = false; root.add(m); confetti.push({ m, vx: 0, vy: 0, vz: 0, life: 0 }); }
  // Glittrande stjärnor över saker man kan leka med i trädgården
  interactives.filter(it => PLAY[it.kind]).forEach(it => { const s = emoji('⭐', 0.7); s.position.set(it.x, 2.3, it.z); root.add(s); it.marker = s; });
  camera = new PerspectiveCamera(48, 1, 0.5, 120);
}

// ---------- Tillstånd från appen ----------
const TROPHY = [0xcd7f32, 0xc9ced6, 0xffc300];
const found = () => (Store.s.cards = Store.s.cards || []);
function refresh() {
  ROOMS.forEach(r => {
    const b = roomBits[r.id], open = House.isOpen(r.id);
    if (b.lockGroup) { b.lockGroup.visible = !open; b.lockSolid.off = open; }
    b.icon.visible = open;
    (b.cups || []).forEach((cup, l) => {
      const won = Store.lv(r.id, l).passed;
      cup.traverse(m => { if (m.isMesh) { if (!m.userData.own) { m.material = m.material.clone(); m.userData.own = true; } m.material.color.set(won ? TROPHY[l] : 0xbbbbbb); m.material.transparent = !won; m.material.opacity = won ? 1 : 0.35; } });
    });
  });
  cards.forEach(c => { c.sprite.visible = !found().includes(c.n); });
  syncPrizes();
  updatePills();
  cardKey = '';
}
function updatePills() {
  hud.querySelector('.hbam').textContent = `🎋 ${Store.s.stars}`;
  hud.querySelector('.hmed').textContent = `🏅 ${House.medals()} av 21`;
  hud.querySelector('.hcards').textContent = `🃏 ${found().length} av 10`;
}

// ---------- HUD och styrning ----------
function makeHud(box) {
  box.innerHTML = '';
  if (!renderer) {
    renderer = new WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'default' });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  box.appendChild(renderer.domElement);
  hud = document.createElement('div'); hud.className = 'hud';
  hud.innerHTML = `<div class="htop"><button class="btn hmenu">📋 Meny</button><span class="pill hbam"></span><button class="pill hmed"></button><button class="pill hcards"></button><button class="pill hshopb">🏪 Affär</button><button class="pill hcam">🎥</button><button class="pill hback" hidden>🐼 Bli pandan igen</button><button class="pill hsound"></button></div>
    <div class="hplace" hidden><button class="btn hrot">↻ Vrid</button><button class="btn primary hok">✓ Ställ här</button><button class="btn hno">✕ Avbryt</button></div>
    <div class="hover" hidden></div>
    <div class="hcard" hidden></div><div class="htoast" hidden></div>
    <div class="hact"><button class="hbtn hgrab" hidden></button><button class="hbtn hjump" aria-label="Hoppa">🦘<span>Hoppa</span></button></div>
    <div class="joy" hidden><div class="knob"></div></div>`;
  box.appendChild(hud);
  card = hud.querySelector('.hcard'); toast = hud.querySelector('.htoast'); over = hud.querySelector('.hover');
  hud.querySelector('.hmenu').onclick = () => House.exit();
  const snd = hud.querySelector('.hsound'), showSnd = () => { snd.textContent = soundOn ? '🔊' : '🔇'; snd.setAttribute('aria-label', soundOn ? 'Stäng av ljud' : 'Sätt på ljud'); };
  snd.onclick = () => { unlockAudio(); setSound(!soundOn); showSnd(); sfx.pop(); }; showSnd();
  hud.addEventListener('pointerdown', unlockAudio);
  hud.querySelector('.hshopb').onclick = openShop;
  const cam = hud.querySelector('.hcam'), showCam = () => { cam.textContent = camMode() === 'back' ? '🎥 Bakom' : '🎥 Ovanifrån'; };
  cam.onclick = () => { Store.s.camMode = camMode() === 'back' ? 'top' : 'back'; Store.save(); showCam(); showToast(camMode() === 'back' ? '🎥 Nu ser du pandan bakifrån. Dra uppåt för att gå framåt och åt sidan för att svänga.' : '🎥 Nu ser du huset ovanifrån.', 3500); }; showCam();
  hud.querySelector('.hrot').onclick = () => { if (plc) { plc.ry = (plc.ry + Math.PI / 2) % (Math.PI * 2); sfx.pop(); } };
  hud.querySelector('.hok').onclick = confirmPlace;
  hud.querySelector('.hno').onclick = cancelPlace;
  hud.querySelector('.hjump').onclick = jump;
  hud.querySelector('.hback').onclick = () => swapBack(true);
  hud.querySelector('.hgrab').onclick = grabOrDrop;
  hud.querySelector('.hmed').onclick = () => { const nx = PRIZES.find(p => !won(p.n)); showToast((nx ? `🏅 Du har ${House.medals()} medaljer. Vid ${nx.n} medaljer vinner du: ${nx.icon} ${nx.name}!` : '🏅 Du har vunnit allt! Superbra!') + (upOpen() ? '' : ` Vid ${UP_NEED} medaljer får du en övervåning! 🏠`), 6000); };
  hud.querySelector('.hcards').onclick = () => showToast(`🃏 Det finns 10 sifferkort gömda i huset. Du har hittat ${found().length ? found().slice().sort((a, b) => a - b).join(', ') : 'inga än'}. Några ligger i rummen som är låsta!`, 6000);

  const joy = hud.querySelector('.joy'), knob = joy.querySelector('.knob'), R = 60;
  let pid = null, ox = 0, oy = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = 'none';
  let downT = 0, moved = 0;
  cv.onpointerdown = e => { unlockAudio(); downT = performance.now(); moved = 0; pid = e.pointerId; ox = e.clientX; oy = e.clientY; cv.setPointerCapture(pid); joy.hidden = false; joy.style.left = ox + 'px'; joy.style.top = oy + 'px'; knob.style.transform = ''; };
  cv.onpointermove = e => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); moved = Math.max(moved, d);
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    input.x = dx / R; input.z = dy / R;
  };
  cv.onpointerup = cv.onpointercancel = e => {
    if (e.pointerId !== pid) return; pid = null; input.x = input.z = 0; joy.hidden = true;
    if (e.type === 'pointerup' && moved < 14 && performance.now() - downT < 400) tapAt(e.clientX, e.clientY); // ett kort tryck = öppna/stäng
  };
}
window.addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; });
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
window.addEventListener('resize', () => running && resize());

let toastTimer = 0;
function showToast(html, ms = 4500) { toast.innerHTML = html; toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms); }
function hideToast() { if (toast) toast.hidden = true; }

function setCard(key, html, onBtn) {
  if (key === cardKey) return;
  cardKey = key;
  if (!key) { card.hidden = true; return; }
  card.innerHTML = html; card.hidden = false;
  const b = card.querySelector('button'); if (b) b.onclick = onBtn;
}
const MED = ['🥉', '🥈', '🥇'];
const PLAY = { swing: 1, tramp: 1, sand: 1, fish: 1, bake: 1, wardrobe: 1, slide: 1 };
const confetti = [];
function burst(x, y, z, n = 50) {
  let k = 0;
  for (const c of confetti) { if (c.life > 0) continue; const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 2.5;
    c.m.position.set(x, y, z); c.vx = Math.cos(a) * v; c.vz = Math.sin(a) * v; c.vy = 3 + Math.random() * 3; c.life = 1.8 + Math.random() * 0.8; c.m.visible = true; if (++k >= n) break; }
}
function updateConfetti(dt) {
  for (const c of confetti) {
    if (c.life <= 0) continue;
    c.life -= dt; c.vy -= 6 * dt; const f = Math.max(0, 1 - dt * 1.5); c.vx *= f; c.vz *= f;
    c.m.position.x += c.vx * dt; c.m.position.y = Math.max(0.02, c.m.position.y + c.vy * dt); c.m.position.z += c.vz * dt;
    c.m.rotation.x += dt * 7; c.m.rotation.y += dt * 5;
    if (c.life <= 0) c.m.visible = false;
  }
}
// Fjärilar och fiskar rör sig hela tiden
function updateNature(dt, t) {
  for (const b of butterflies) {
    const k = t * 0.45 + b.ph, x = b.hx + Math.sin(k) * 1.6 + Math.sin(k * 2.3) * 0.5, z = b.hz + Math.cos(k * 0.8) * 1.0;
    b.obj.rotation.y = Math.atan2(x - b.obj.position.x, z - b.obj.position.z) + Math.PI / 2;
    b.obj.position.set(x, 0.9 + Math.sin(k * 3) * 0.3, z);
    const fl = Math.sin(t * 22 + b.ph) * 0.9; b.w1.rotation.z = fl; b.w2.rotation.z = -fl;
  }
  // Kaniner: skuttar mot en ny plats nära hemmet, vilar, och flyr lite när pandan kommer nära
  for (const b of bunnies) {
    b.t -= dt;
    const dp = Math.hypot(pos.x - b.x, pos.z - b.z);
    if (b.t <= 0 || (dp < 2 && !b.flee)) {
      const a = dp < 2 ? Math.atan2(b.x - pos.x, b.z - pos.z) + (Math.random() - 0.5) : Math.random() * Math.PI * 2, r = dp < 2 ? 2.5 : 1 + Math.random() * 2.5;
      b.tx = Math.max(b.hx - 5, Math.min(b.hx + 5, b.x + Math.sin(a) * r)); b.tz = Math.max(b.hz - 5, Math.min(b.hz + 5, b.z + Math.cos(a) * r)); b.t = 2 + Math.random() * 3; b.flee = dp < 2;
    }
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz);
    if (d > 0.05) { const sp = b.flee ? 3 : 1.4; b.x += dx / d * Math.min(d, sp * dt); b.z += dz / d * Math.min(d, sp * dt); b.hop += dt * (b.flee ? 12 : 9); b.obj.rotation.y = Math.atan2(dx, dz); }
    else { b.hop = 0; b.flee = false; }
    b.obj.position.set(b.x, Math.abs(Math.sin(b.hop)) * 0.22, b.z);
  }
  const feeding = act && act.kind === 'fish';
  for (const f of pond.fish) {
    let tx, tz;
    if (feeding && act.target) { f.a += dt * 3; tx = act.target.x + Math.cos(f.a) * 0.15; tz = act.target.z + Math.sin(f.a) * 0.12; }
    else { f.a += dt * f.sp; tx = pond.x + Math.cos(f.a) * f.r; tz = pond.z + Math.sin(f.a) * f.r * 0.75; }
    const o = f.obj.position, dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
    if (d > 0.01) { const sp = Math.min(d, dt * (feeding ? 1.6 : 0.6)); o.x += dx / d * sp; o.z += dz / d * sp; f.obj.rotation.y = Math.atan2(-dz, dx); }
    f.tail.rotation.y = Math.sin(t * 9 + f.a) * 0.5;
  }
  const r = pond.ring; if (r.material.opacity > 0) { r.material.opacity = Math.max(0, r.material.opacity - dt * 0.8); r.scale.multiplyScalar(1 + dt * 2.5); }
}
function nearby() {
  if (act) return setCard('');
  const atStairs = !level && !act && pos.x > 17.3 && pos.x < 21 && pos.z > -3.0 && pos.z < -1.7;
  if (atStairs && upOpen() && !carried) return setCard('upgo', `<span class="hic">🪜</span><div><b>Trappan</b><p>Gå upp till övervåningen!</p></div><button class="btn primary big">⬆️ Gå upp</button>`, () => climb(true));
  if (atStairs && !upOpen()) return setCard('uplock', `<span class="hic">🔒</span><div><b>Övervåningen</b><p>Ett stort pris! Trappan öppnas när du har ${UP_NEED} medaljer. Du har ${House.medals()}.</p></div>`);
  if (level) return nearbyItems();
  for (const r of ROOMS) {
    const A = area(r.id);
    if (House.isOpen(r.id) && Math.hypot(pos.x - r.mat[0], pos.z - r.mat[1]) < 1.1) {
      const med = [0, 1, 2].map(l => `<span class="${Store.lv(r.id, l).passed ? '' : 'dim'}">${MED[l]}</span>`).join('');
      return setCard('room' + r.id, `<span class="hic">${A.icon}</span><div><b>${A.name}</b><div>${med}</div></div><button class="btn primary big">Öva här!</button>`, () => House.practice(r.id));
    }
  }
  for (const d of DOORS) {
    if (!d.lock || House.isOpen(d.room)) continue;
    if (Math.hypot(pos.x - d.x, pos.z - d.z) < 1.9) {
      const A = area(d.room), st = House.lockState(d.room), nm = roomName(d.room);
      if (st.ready) return setCard('key' + d.room, `<span class="hic">🔑</span><div><b>${nm} är låst</b><p>Du har tillräckligt många medaljer! Lös nyckeluppgiften så öppnas dörren.</p></div><button class="btn gold big">Lös nyckeln</button>`, () => House.key(d.room));
      const why = st.first ? `Först ska ${roomName(st.first)} låsas upp. Leta efter dess låsta dörr!` : st.why;
      return setCard('lock' + d.room, `<span class="hic">🔒</span><div><b>${nm} (${A.name})</b><p>${why}</p></div>`);
    }
  }
  return nearbyItems();
}
function nearbyItems() {
  // Familjemedlem i närheten: byt karaktär
  if (!plc && !level && !carried) for (const m of members) {
    if (m.played || !m.body) continue;
    if (Math.hypot(pos.x - m.x, pos.z - m.z) < 1.6) return setCard('fam' + m.kind, `<span class="hic">🔄</span><div><b>${m.name}</b><p>Vill du vara ${m.name} en stund?</p></div><button class="btn primary big">Byt till ${m.name}</button>`, () => swapTo(m));
  }
  if (!plc && playAs && !level && Math.hypot(pos.x - home.x, pos.z - home.z) < 1.6) return setCard('famback', `<span class="hic">🐼</span><div><b>Din panda</b><p>Vill du bli pandan igen?</p></div><button class="btn primary big">Bli pandan</button>`, () => swapBack(false));
  if (!plc) for (const it of items) {
    if (!it.g.visible || it.x === undefined || (it.lvl || 0) !== level) continue;
    const f = footprint(it, it.x, it.z, it.ry), cx = Math.max(f.x1, Math.min(pos.x, f.x2)), cz = Math.max(f.z1, Math.min(pos.z, f.z2));
    if (Math.hypot(cx - pos.x, cz - pos.z) < 0.85) { const p = PRIZES.find(q => q.n === it.n); return setCard('item' + it.n, `<span class="hic">${p.icon}</span><div><b>${p.name}</b><p>Vill du flytta den?</p></div><button class="btn big">Flytta</button>`, () => startPlace(it.n)); }
  }
  setCard('');
}

// ---------- Vinster, affären och familjen ----------
const camMode = () => Store.s.camMode || 'top';
const won = n => Store.isTest || House.medals() >= n;
const placedList = () => (Store.s.placed = Store.s.placed || []);
const famNames = () => (Store.s.family = Store.s.family || {});
const items = []; // { n, g, w, d, block, s, x, z, ry }
const QUARTER = ry => Math.abs(Math.round(ry / (Math.PI / 2))) % 2 === 1;
function footprint(it, x, z, ry) { const q = QUARTER(ry), w = q ? it.d : it.w, d = q ? it.w : it.d; return { x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2 }; }
function getItem(n) {
  let it = items.find(i => i.n === n);
  if (!it) { it = Object.assign({ n, s: null }, makePrize(n, root)); it.g.visible = false; items.push(it); }
  return it;
}
function putItem(it, x, z, ry, lvl = 0) {
  Object.assign(it, { x, z, ry, lvl }); it.g.position.set(x, lvl * UP_Y, z); it.g.rotation.y = ry; it.g.visible = true; it.g.scale.setScalar(1);
  if (it.s) { const i = solids.indexOf(it.s); if (i >= 0) solids.splice(i, 1); it.s = null; }
  if (it.block) { it.s = footprint(it, x, z, ry); it.s.lvl = lvl; solids.push(it.s); }
  it.g.visible = lvl === level || lvl === 0;
}
function takeItem(it) { it.g.visible = false; if (it.s) { const i = solids.indexOf(it.s); if (i >= 0) solids.splice(i, 1); it.s = null; } }
function syncPrizes() {
  for (const pl of placedList()) if (won(pl.n) && placeable(pl.n)) putItem(getItem(pl.n), pl.x, pl.z, pl.ry, pl.f || 0);
  for (const p of PRIZES) if (p.fam && won(p.n)) addMember(p.fam, famNames()[p.fam]);
}
// Vinstruta när nya medaljer har kommit
const queue = [];
function checkNewPrizes() {
  const have = Store.isTest ? 0 : House.medals();
  const seen = Store.s.prizeSeen || 0;
  if (have > seen) { PRIZES.filter(p => p.n > seen && p.n <= have).forEach(p => queue.push(p)); Store.s.prizeSeen = have; Store.save(); }
  if (!Store.isTest && upOpen() && !Store.s.upSeen) { Store.s.upSeen = true; Store.save(); queue.push({ up: true }); }
  const cl = Store.isTest ? 0 : CLOTHES.filter(hasCloth).length, cseen = Store.s.clothesSeen || 0;
  if (cl > cseen) { CLOTHES.slice(cseen, cl).forEach(c => queue.push({ cloth: c })); Store.s.clothesSeen = cl; Store.save(); }
  if (queue.length && over.hidden) showPrize(queue.shift());
}
let over;
function closeOver() { over.hidden = true; over.innerHTML = ''; if (queue.length) setTimeout(() => showPrize(queue.shift()), 300); }
function showPrize(p) {
  sfx.win(); burst(pos.x, 1.6, pos.z, 70);
  if (p.up) {
    over.innerHTML = `<div class="hbox prize"><div class="pbig">🏠</div><h2>Stort pris: en övervåning!</h2><p>Du har ${UP_NEED} medaljer! Nu går trappan i hallen upp till sovrummet, biblioteket, lekloftet med bollhav, musikrummet och takterrassen.</p><div class="prow"><button class="btn primary big pgo">Gå till trappan</button><button class="btn plater">Sen</button></div></div>`;
    over.hidden = false;
    over.querySelector('.pgo').onclick = () => { if (!act) { if (level) setLevel(0); pos.x = 19.6; pos.z = -1.4; } closeOver(); };
    over.querySelector('.plater').onclick = closeOver;
    return;
  }
  if (p.cloth) {
    const c = p.cloth;
    over.innerHTML = `<div class="hbox prize"><div class="pbig">${c.icon}</div><h2>Nya kläder!</h2><p>Du har samlat ${c.at} bambu och vunnit <b>${c.name.toLowerCase()}</b>. Den hänger i garderoben i entrén 👗</p><div class="prow"><button class="btn primary big pwear">Ta på nu!</button><button class="btn plater">Sen</button></div></div>`;
    over.hidden = false;
    over.querySelector('.pwear').onclick = () => { outfit()[c.slot] = c.id; Store.save(); applyOutfit(); hop = 0.001; closeOver(); };
    over.querySelector('.plater').onclick = closeOver;
    return;
  }
  if (p.fam) {
    const name = famNames()[p.fam] || KINDS[p.fam].def;
    over.innerHTML = `<div class="hbox prize"><div class="pbig">${p.icon}</div><h2>Ny i familjen!</h2><p><b>${p.name}</b> flyttar in ${p.where}. Vad ska ${p.fam === 'katt' ? 'kattungen' : 'hen'} heta?</p><input class="pname" maxlength="14" value="${name}"><button class="btn primary big pok">Klar!</button></div>`;
    over.hidden = false;
    const inp = over.querySelector('.pname');
    over.querySelector('.pok').onclick = () => { const v = inp.value.trim() || KINDS[p.fam].def; famNames()[p.fam] = v; Store.save(); const m = addMember(p.fam, v); setName(m, v); closeOver(); };
  } else {
    over.innerHTML = `<div class="hbox prize"><div class="pbig">${p.icon}</div><h2>Du har vunnit!</h2><p><b>${p.name}</b> väntar i affären 🏪. Ställ ut den var du vill i huset!</p><div class="prow"><button class="btn primary big pshop">Till affären</button><button class="btn plater">Sen</button></div></div>`;
    over.hidden = false;
    over.querySelector('.pshop').onclick = () => { closeOver(); openShop(); };
    over.querySelector('.plater').onclick = closeOver;
  }
}
// Affären: alla vinster. Vunna saker kan ställas ut, flyttas eller tas tillbaka.
function openShop() {
  if (plc) cancelPlace();
  const cards = PRIZES.map(p => {
    const ok = won(p.n), out = placedList().some(x => x.n === p.n);
    let st, btn = '';
    if (!ok) st = `<span class="lock">🔒 ${p.n} ${p.n === 1 ? 'medalj' : 'medaljer'}</span>`;
    else if (p.fam) { st = `<span class="ok">Bor här ✓</span>`; btn = `<button class="btn sm" data-ren="${p.fam}">Byt namn</button>`; }
    else if (out) { st = `<span class="ok">Står ute ✓</span>`; btn = `<button class="btn sm" data-move="${p.n}">Flytta</button><button class="btn sm" data-back="${p.n}">Ta in</button>`; }
    else { st = ''; btn = `<button class="btn primary sm" data-place="${p.n}">Ställ ut</button>`; }
    const nm = p.fam ? (famNames()[p.fam] || KINDS[p.fam].def) + (p.fam === 'katt' ? ' (kattunge)' : '') : p.name;
    return `<div class="sitem ${ok ? '' : 'dim'}"><div class="sic">${ok ? p.icon : '🎁'}</div><div class="snm">${ok ? nm : 'Hemlig vinst'}</div>${st}<div class="sbtn">${btn}</div></div>`;
  }).join('');
  over.innerHTML = `<div class="hbox shop"><div class="shead"><h2>🏪 Pandaaffären</h2><button class="btn sclose">Stäng</button></div><p class="ssub">Du vinner en ny sak för varje medalj. Du har ${House.medals()} ${House.medals() === 1 ? 'medalj' : 'medaljer'}.</p><div class="sgrid">${cards}</div></div>`;
  over.hidden = false;
  over.querySelector('.sclose').onclick = closeOver;
  over.querySelectorAll('[data-place],[data-move]').forEach(b => { b.onclick = () => { closeOver(); startPlace(+(b.dataset.place || b.dataset.move)); }; });
  over.querySelectorAll('[data-back]').forEach(b => { b.onclick = () => { const n = +b.dataset.back; takeItem(getItem(n)); Store.s.placed = placedList().filter(x => x.n !== n); Store.save(); sfx.pop(); openShop(); }; });
  over.querySelectorAll('[data-ren]').forEach(b => { b.onclick = () => { const k = b.dataset.ren, v = (prompt('Vad ska hen heta?', famNames()[k] || KINDS[k].def) || '').trim().slice(0, 14); if (v) { famNames()[k] = v; Store.save(); const m = members.find(x => x.kind === k); if (m) setName(m, v); openShop(); } }; });
}
// Ställa ut: saken visas framför pandan tills man trycker "Ställ här"
let plc = null, plcMark = null;
function startPlace(n) {
  const it = getItem(n); takeItem(it);
  plc = { it, ry: it.ry || 0 }; it.g.visible = true;
  if (!plcMark) { plcMark = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: 0x52b788, transparent: true, opacity: 0.45, depthWrite: false })); plcMark.rotation.x = -Math.PI / 2; root.add(plcMark); }
  plcMark.visible = true; hud.querySelector('.hplace').hidden = false; setCard('');
  showToast('Gå dit du vill ha saken. Tryck ↻ för att vrida och ✓ när den står bra.', 4500);
}
function placeSpot() {
  const it = plc.it, q = QUARTER(plc.ry), dd = (q ? it.w : it.d), ww = (q ? it.d : it.w);
  const ahead = 0.75 + Math.max(dd, ww) / 2;
  // Saken stannar mot väggen precis som pandan: backa tills den inte går in i en vägg eller möbel
  const at = d => ({ x: pos.x + Math.sin(heading) * d, z: pos.z + Math.cos(heading) * d });
  for (let d = ahead; d >= 0; d -= 0.05) { const p = at(d); if (!hitsSolid(footprint(it, p.x, p.z, plc.ry))) return p; }
  // Står pandan tätt mot väggen: skjut ut saken ur väggen åt det håll som är närmast
  const p = at(0.4);
  for (let k = 0; k < 8; k++) {
    const f = footprint(it, p.x, p.z, plc.ry);
    const s = solids.find(s => !s.off && (s.lvl || 0) === level && f.x1 < s.x2 && f.x2 > s.x1 && f.z1 < s.z2 && f.z2 > s.z1);
    if (!s) break;
    const opts = [[s.x1 - f.x2, 0], [s.x2 - f.x1, 0], [0, s.z1 - f.z2], [0, s.z2 - f.z1]].sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    p.x += opts[0][0] + Math.sign(opts[0][0]) * 0.01; p.z += opts[0][1] + Math.sign(opts[0][1]) * 0.01;
  }
  return p;
}
function hitsSolid(f) {
  for (const s of solids) if (!s.off && (s.lvl || 0) === level && f.x1 < s.x2 && f.x2 > s.x1 && f.z1 < s.z2 && f.z2 > s.z1) return true;
  return false;
}
function placeOk(x, z) {
  const f = footprint(plc.it, x, z, plc.ry);
  if (level ? (f.x1 < 0.2 || f.x2 > 31.8 || f.z1 < -11.8 || f.z2 > 11.8) : (f.x1 < YARD.x1 + 0.3 || f.x2 > YARD.x2 - 0.3 || f.z1 < YARD.z1 + 0.3 || f.z2 > YARD.z2 - 0.3)) return false;
  for (const s of solids) if (!s.off && (s.lvl || 0) === level && f.x1 < s.x2 && f.x2 > s.x1 && f.z1 < s.z2 && f.z2 > s.z1) return false;
  if (!level) for (const r of ROOMS) { const cx = Math.max(f.x1, Math.min(r.mat[0], f.x2)), cz = Math.max(f.z1, Math.min(r.mat[1], f.z2)); if (Math.hypot(cx - r.mat[0], cz - r.mat[1]) < 1.1) return false; }
  if (!level) for (const d of DOORS) { const cx = Math.max(f.x1, Math.min(d.x, f.x2)), cz = Math.max(f.z1, Math.min(d.z, f.z2)); if (Math.hypot(cx - d.x, cz - d.z) < 1.2) return false; }
  if (!level && Math.hypot(Math.max(f.x1, Math.min(16, f.x2)) - 16, Math.max(f.z1, Math.min(12, f.z2)) - 12) < 1.4) return false; // ytterdörren
  for (const it of interactives) { if ((it.lvl || 0) !== level) continue; const cx = Math.max(f.x1, Math.min(it.x, f.x2)), cz = Math.max(f.z1, Math.min(it.z, f.z2)); if (Math.hypot(cx - it.x, cz - it.z) < it.r) return false; }
  return true;
}
function updatePlace() {
  const { x, z } = placeSpot(), ok = placeOk(x, z), it = plc.it;
  it.g.position.set(x, level * UP_Y, z); it.g.rotation.y = plc.ry;
  const q = QUARTER(plc.ry); plcMark.scale.set(q ? it.d : it.w, q ? it.w : it.d, 1); plcMark.position.set(x, 0.03 + level * UP_Y, z);
  plcMark.material.color.set(ok ? 0x52b788 : 0xe63946); plc.ok = ok; plc.x = x; plc.z = z;
  hud.querySelector('.hok').disabled = !ok;
}
function confirmPlace() {
  if (!plc || !plc.ok) { showToast('Här får den inte plats. Gå lite till!', 2000); return; }
  const { it, x, z, ry } = plc; putItem(it, x, z, ry, level);
  Store.s.placed = placedList().filter(p => p.n !== it.n).concat([{ n: it.n, x: +x.toFixed(2), z: +z.toFixed(2), ry, f: level }]); Store.save();
  endPlace(); sfx.card(); burst(x, 1 + level * UP_Y, z, 25);
}
function cancelPlace() {
  if (!plc) return;
  const it = plc.it, pl = placedList().find(p => p.n === it.n);
  if (pl) putItem(it, pl.x, pl.z, pl.ry, pl.f || 0); else it.g.visible = false;
  endPlace();
}
// ---------- Kläder och garderob ----------
const outfit = () => (Store.s.outfit = Store.s.outfit || {});
const hasCloth = c => Store.isTest || (Store.s.stars || 0) >= c.at;
let outfitG = null;
function applyOutfit() {
  if (outfitG && outfitG.parent) outfitG.parent.remove(outfitG);
  const { parent, a } = outfitParent(); outfitG = new Group(); parent.add(outfitG);
  Object.values(outfit()).forEach(id => { const c = CLOTHES.find(x => x.id === id); if (c && hasCloth(c)) outfitG.add(buildCloth(id, a)); });
}
function openWardrobe() {
  if (plc) cancelPlace();
  const cards = CLOTHES.map(c => {
    const ok = hasCloth(c), on = outfit()[c.slot] === c.id;
    const btn = !ok ? `<span class="lock">🔒 ${c.at} 🎋</span>` : `<button class="btn sm ${on ? '' : 'primary'}" data-wear="${c.id}">${on ? 'Ta av' : 'Ta på'}</button>`;
    return `<div class="sitem ${ok ? '' : 'dim'} ${on ? 'worn' : ''}"><div class="sic">${ok ? c.icon : '❔'}</div><div class="snm">${ok ? c.name : 'Hemlig'}</div><div class="sbtn">${btn}</div></div>`;
  }).join('');
  const nx = CLOTHES.find(c => !hasCloth(c));
  over.innerHTML = `<div class="hbox shop"><div class="shead"><h2>👗 Garderoben</h2><button class="btn sclose">Stäng</button></div><p class="ssub">Du har ${Store.s.stars || 0} bambu 🎋. ${nx ? `Vid ${nx.at} bambu får du något nytt!` : 'Du har alla kläder!'} Pandan kan ha en sak på huvudet, ögonen, halsen och ryggen.</p><div class="sgrid">${cards}</div></div>`;
  over.hidden = false;
  over.querySelector('.sclose').onclick = closeOver;
  over.querySelectorAll('[data-wear]').forEach(b => { b.onclick = () => { const c = CLOTHES.find(x => x.id === b.dataset.wear), o = outfit(); if (o[c.slot] === c.id) delete o[c.slot]; else o[c.slot] = c.id; Store.save(); applyOutfit(); sfx.pop(); hop = 0.001; openWardrobe(); }; });
}
function endPlace() { plc = null; if (plcMark) plcMark.visible = false; hud.querySelector('.hplace').hidden = true; }

// ---------- Trycka på saker: lådor och dörrar ----------
const ray = new Raycaster(), ndc = new Vector2();
let openMeshes = null;
function tapAt(cx, cy) {
  if (plc || act || !over.hidden) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (!openMeshes) { openMeshes = []; openables.forEach(o => o.pivot.traverse(m => { if (m.isMesh) openMeshes.push(m); })); }
  const hit = ray.intersectObjects(openMeshes.filter(m => (m.userData.openable.lvl || 0) === level), false)[0];
  if (!hit) return;
  const op = hit.object.userData.openable;
  if (Math.hypot(pos.x - op.x, pos.z - op.z) > 3.2) { showToast('🐾 Gå lite närmare så kan du öppna den!', 2200); return; }
  op.want = op.want ? 0 : 1; sfx.pop();
  if (op.want && op.msg) showToast(op.msg, 4500);
}
function updateOpenables(dt) {
  for (const op of openables) {
    if (op.want && Math.hypot(pos.x - op.x, pos.z - op.z) > 6) op.want = 0; // stängs när pandan går därifrån
    if (Math.abs(op.open - op.want) < 0.001) continue;
    op.open += (op.want - op.open) * Math.min(1, dt * 6); if (Math.abs(op.open - op.want) < 0.002) op.open = op.want;
    if (op.z0 === undefined) op.z0 = op.pivot.position.z;
    if (op.kind === 'door') op.pivot.rotation.y = op.amt * op.open; else op.pivot.position.z = op.z0 + op.amt * op.open;
  }
}
// ---------- Hoppa ----------
let jumpT = 0;
function jump() { if (act || plc || jumpT > 0) return; jumpT = 0.001; sfx.boing(); }
// ---------- Ta upp och bära ----------
let carried = null; // { ball } eller { item }
const ballIt = () => interactives.find(i => i.kind === 'ball');
function grabTarget() {
  if (act || plc) return null;
  const b = ballIt();
  if (b && !level && Math.hypot(pos.x - b.x, pos.z - b.z) < 1.2) return { ball: b, icon: '⚽', name: 'bollen' };
  for (const it of items) {
    if (!it.g.visible || it.x === undefined || (it.lvl || 0) !== level || Math.max(it.w, it.d) > 1.1) continue;
    const f = footprint(it, it.x, it.z, it.ry), cx = Math.max(f.x1, Math.min(pos.x, f.x2)), cz = Math.max(f.z1, Math.min(pos.z, f.z2));
    if (Math.hypot(cx - pos.x, cz - pos.z) < 0.9) { const p = PRIZES.find(q => q.n === it.n); return { item: it, icon: p.icon, name: p.name.toLowerCase() }; }
  }
  return null;
}
function grabOrDrop() {
  if (carried) return drop();
  const g = grabTarget(); if (!g) return;
  carried = g; carry(true); sfx.pop();
  if (g.ball) { g.ball.vx = g.ball.vz = 0; g.ball.carried = true; }
  else { takeItem(g.item); g.item.g.visible = true; g.item.x = undefined; }
  showToast(`✋ Du bär ${g.name}. Tryck på Släpp där du vill lägga den.`, 3000);
}
function drop() {
  const c = carried, fx = Math.sin(heading), fz = Math.cos(heading);
  if (c.ball) {
    let d = 0.9; while (d > 0.3 && hits(pos.x + fx * d, pos.z + fz * d, 0.3, 0)) d -= 0.1;
    c.ball.x = pos.x + fx * d; c.ball.z = pos.z + fz * d; c.ball.carried = false; c.ball.obj.position.set(c.ball.x, 0.28, c.ball.z);
  } else {
    const it = c.item, ry = Math.round(heading / (Math.PI / 2)) * (Math.PI / 2);
    plc = { it, ry }; const sp = placeSpot(), ok = placeOk(sp.x, sp.z); plc = null;
    if (!ok) { showToast('🙈 Här får den inte plats. Gå lite till och försök igen!', 2200); return; }
    putItem(it, sp.x, sp.z, ry, level);
    Store.s.placed = placedList().filter(p => p.n !== it.n).concat([{ n: it.n, x: +sp.x.toFixed(2), z: +sp.z.toFixed(2), ry, f: level }]); Store.save();
    burst(sp.x, 1 + level * UP_Y, sp.z, 15);
  }
  carried = null; carry(false); sfx.card();
}
function updateCarry() {
  const gb = hud.querySelector('.hgrab'), tgt = carried ? null : grabTarget();
  const html = carried ? `⬇️<span>Släpp</span>` : tgt ? `✋<span>Ta upp</span>` : '';
  if (gb.dataset.h !== html) { gb.dataset.h = html; gb.innerHTML = html; gb.hidden = !html; }
  if (!carried) return;
  const fx = Math.sin(heading), fz = Math.cos(heading), y = panda.position.y;
  if (carried.ball) carried.ball.obj.position.set(pos.x + fx * 0.62, y + 0.95, pos.z + fz * 0.62);
  else { const g = carried.item.g; g.position.set(pos.x + fx * 0.75, y + 0.35, pos.z + fz * 0.75); g.rotation.y = heading; g.scale.setScalar(0.7); }
}

// ---------- Byta karaktär: spela som en familjemedlem ----------
let playAs = null; const home = { x: 0, z: 0, heading: 0 }; let avatar = null;
function swapTo(m) {
  if (act || plc || carried || !m.body) return;
  if (playAs) releaseAvatar(pos.x, pos.z); // byt direkt från en annan familjemedlem
  else { home.x = pos.x; home.z = pos.z; home.heading = heading; }
  if (!avatar) { avatar = new Group(); root.add(avatar); }
  playAs = m; m.played = true; m.holder.visible = false;
  avatar.add(m.body); m.body.rotation.y = 0; avatar.position.set(m.x, 0, m.z);
  pos.x = m.x; pos.z = m.z; heading = m.heading; speed = 0;
  hud.querySelector('.hback').hidden = false; setCard(''); sfx.card(); burst(pos.x, 1, pos.z, 30);
  showToast(`🔄 Nu är du ${m.name}! Gå tillbaka till pandan, eller tryck på 🐼 uppe till höger, för att byta tillbaka.`, 4500);
}
// Lämna familjemedlemmen där barnet står nu (en bit åt sidan)
function releaseAvatar(x, z) {
  const m = playAs; if (!m) return;
  let mx = x, mz = z;
  for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.7, 0.7], [-0.7, -0.7]]) if (!hits(x + dx, z + dz, 0.35)) { mx = x + dx; mz = z + dz; break; }
  m.holder.add(m.body); m.body.rotation.y = heading; m.body.position.y = 0;
  m.x = mx; m.z = mz; m.heading = heading; m.target = null; m.wait = 2; m.near = true; m.played = false; m.holder.visible = true; m.holder.position.set(mx, 0, mz);
  playAs = null;
}
function swapBack(here) {
  if (!playAs || act) return;
  const x = pos.x, z = pos.z; releaseAvatar(x, z);
  if (here) { home.x = x; home.z = z; home.heading = heading; } // pandan kommer dit där du står
  pos.x = home.x; pos.z = home.z; heading = home.heading;
  hud.querySelector('.hback').hidden = true; setCard(''); sfx.card(); burst(pos.x, 1, pos.z, 30);
}
// I slutet av varje bildruta: flytta det barnet styr till avataren, och låt pandan stå kvar hemma
function syncAvatar(dt, t, k) {
  if (!playAs) return;
  avatar.position.copy(panda.position); avatar.rotation.set(panda.rotation.x, heading, panda.rotation.z);
  animateAvatar(playAs, t, k, walkT);
  panda.position.set(home.x, level * UP_Y, home.z); panda.rotation.set(0, home.heading, 0);
}

// ---------- Rörelse ----------
function hits(nx, nz, rad, lvl = level) {
  for (const s of solids) {
    if (s.off || (s.lvl || 0) !== lvl) continue;
    const cx = Math.max(s.x1, Math.min(nx, s.x2)), cz = Math.max(s.z1, Math.min(nz, s.z2));
    if ((nx - cx) ** 2 + (nz - cz) ** 2 < rad * rad) return true;
  }
  return false;
}
const RAD = 0.46;

// ---------- Gunga och studsmatta: pandan räknar ----------
let act = null; // { kind, t, n, cycle }
const playApi = {
  stand(x, z, h, y = 0) { pos.x = x; pos.z = z; heading = h; panda.position.set(x, y, z); panda.rotation.set(0, h, 0); },
  say: (html, ms) => showToast(html, ms), big: (n, text) => bigToast(n, text), sfx, burst: (x, y, z, n) => burst(x, y, z, n), sit, hip: () => hipHeight(),
};
function bigToast(n, text) { showToast(`<span class="bignum">${n}</span>${text ? '<br>' + text : ''}`, 2500); }
const ACT = {
  swing: { step: 2, goal: 20, intro: '🌈 Nu gungar vi! Räkna med mig i 2-steg…', done: 'Du räknade i 2-steg hela vägen till 20! 🎉' },
  tramp: { step: 10, goal: 100, intro: '🤸 Studsa! Vi räknar tiotal för varje hopp…', done: 'Tio hopp, tio tiotal: 100! 🎉' },
  sand: { step: 5, goal: 50, intro: '🏰 Vi bygger ett sandslott! Varje spade är 5 skopor sand. Räkna i 5-steg…', done: '10 spadar med 5 skopor = 50! Slottet är klart! 🎉' },
  bake: { step: 4, goal: 20, intro: '🧁 Vi bakar muffins! Varje plåt har 4 muffins. Räkna i 4-steg…', done: '5 plåtar med 4 muffins = 20 muffins! Mums! 🎉' },
  slide: { step: -1, goal: 0, intro: '🛝 Upp på rutschkanan! När vi åker ner räknar vi baklänges från 10…', done: '0! Wiii! Du räknade baklänges från 10 🎉' },
  fish: { step: 3, goal: 30, intro: '🐟 Mata fiskarna! Varje gång slänger vi 3 korn. Räkna i 3-steg…', done: '10 gånger 3 korn = 30 korn! Fiskarna är mätta 🎉' },
};
function startActivity(kind) {
  act = { kind, t: 0, n: 0, cycle: 0 }; setCard(''); showToast(ACT[kind].intro, 2200);
  if (kind === 'sand') sandbox.parts.forEach(m => { m.visible = false; });
  if (kind === 'bake') bakery.groups.forEach(g => { g.visible = false; });
}
// Räkna ett steg till; returnerar true när målet är nått
function countUp() {
  const A = ACT[act.kind]; act.n += A.step; const i = act.n / A.step;
  const fin = act.n >= A.goal; bigToast(act.n, fin ? A.done : ''); sfx.count(i - 1);
  if (fin) { act.endT = act.t; sfx.win(); burst(pos.x, 1.4, pos.z); }
  return fin;
}
function endActivity(nz) { pos.z = nz; act = null; hop = 0.001; idleT = 0; }
let idleT = 0, stepPh = 0;
function setLevel(l) {
  level = l; upGroup.visible = l === 1;
  labels.forEach(lb => { lb.visible = l === 0; });
  items.forEach(it => { if (it.x !== undefined) it.g.visible = (it.lvl || 0) === l || !(it.lvl || 0); });
  if (l === 1 && !Store.s.upVisited) { Store.s.upVisited = true; Store.save(); burst(pos.x, UP_Y + 1.5, pos.z, 60); sfx.win(); showToast('🏠 Välkommen upp! Här finns sovrummet, biblioteket, lekloftet, musikrummet och takterrassen.', 6000); }
}
// Trappan: gå upp eller ner (ca 2 sekunder)
const STAIR_UP = [[20.6, -3.4, 0, 0.35], [17.45, -3.4, 2.8, 1.75], [16.95, -3.4, 2.8, 2.1]];
// Gå upp från var som helst längs trappan: först bort till nedersta steget, sedan uppför
function climb(up) {
  if (act || carried) return;
  const d = Math.hypot(pos.x - 20.6, pos.z + 2.45), t0 = Math.min(1.4, d / 3);
  act = { kind: 'stairs', t: 0, up, x0: pos.x, z0: pos.z, P: up && d > 0.4 ? [[20.6, -2.45, 0, t0], ...STAIR_UP.map(p => [p[0], p[1], p[2], p[3] + t0])] : null }; setCard('');
}
const STAIR_DOWN = [[17.45, -3.4, 2.8, 0.3], [20.6, -3.4, 0, 1.7], [20.45, -2.4, 0, 2.0]];
function updateStairs(dt) {
  act.t += dt;
  const P = act.P || (act.up ? STAIR_UP : STAIR_DOWN);
  let prev = [act.x0, act.z0, act.up ? 0 : 2.8, 0], k = P.length - 1;
  for (let i = 0; i < P.length; i++) { if (act.t <= P[i][3]) { k = i; break; } prev = P[i]; }
  const cur = P[k], f = act.t >= cur[3] ? 1 : Math.max(0, (act.t - prev[3]) / (cur[3] - prev[3]));
  const x = prev[0] + (cur[0] - prev[0]) * f, z = prev[1] + (cur[1] - prev[1]) * f, y = prev[2] + (cur[2] - prev[2]) * f;
  if (Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) > 0.01) heading = Math.atan2(cur[0] - prev[0], cur[1] - prev[1]);
  pos.x = x; pos.z = z; panda.position.set(x, y, z); panda.rotation.y = heading;
  if (act.up && y > 1.6 && level === 0) setLevel(1);
  if (!act.up && y < 1.6 && level === 1) setLevel(0);
  if (act.t >= P[P.length - 1][3]) act = null;
}
// Rutschkanan: klättra upp (1,2 s), åk ner medan siffrorna räknas 10, 9 … 0
function updateSlide(dt) {
  const X = slide.x, Z = slide.z, t = act.t;
  let x, y, z = Z;
  if (t < 1.3) { const f = t / 1.3; x = X - 1.6 + f * 0.95; y = f * 1.72; heading = Math.PI / 2; }
  else if (t < 3.4) {
    const f = Math.min(1, (t - 1.3) / 1.9), e = f * f * (3 - 2 * f); x = X - 0.55 + e * 2.65; y = 1.72 - e * 1.48;
    const n = 10 - Math.min(10, Math.floor((t - 1.3) / 0.19));
    if (n !== act.last) { act.last = n; bigToast(n, n === 0 ? ACT.slide.done : ''); sfx.count(10 - n); if (n === 0) { sfx.win(); burst(x, 1, z, 40); } }
  } else { x = X + 2.1; y = 0.24 - Math.min(0.24, (t - 3.4) * 1.2); }
  pos.x = x; pos.z = z; panda.position.set(x, y, z); panda.rotation.set(0, heading, 0);
  if (t > 3.4) sit(false); else if (t > 1.3) sit(true);
  if (t > 4.2) { sit(false); act = null; hop = 0.001; idleT = 0; pos.x = X + 2.6; }
}
function updateActivity(dt) {
  if (act.kind === 'stairs') return updateStairs(dt);
  act.t += dt;
  if (act.play) {
    const fin = act.play.update(dt, act.s, playApi, act.t); act.endT = act.s.endT;
    if (fin) { const e = act.play.exit; sit(false); panda.rotation.set(0, 0, 0); pos.x = e[0]; pos.z = e[1]; act = null; hop = 0.001; idleT = 0; }
    return;
  }
  if (act.kind === 'slide') return updateSlide(dt);
  const A = ACT[act.kind], end = act.n >= A.goal;
  if (act.kind === 'swing') {
    const P = 1.5, ramp = Math.min(1, act.t / 1.5);
    const a = Math.sin(act.t * Math.PI * 2 / P) * 0.75 * (end ? Math.max(0, 1 - (act.t - act.endT) / 1.2) : ramp);
    swing.seat.rotation.x = -a; // rotation kring x flyttar sitsen mot -z, därför minus
    const sy = swing.pivotY - Math.cos(a) * swing.len, sz = swing.z + Math.sin(a) * swing.len;
    pos.x = swing.x; pos.z = sz; heading = 0;
    // Pandan sitter på sitsen: rumpan på brädan och benen rakt fram, och lutar med gungan
    if (!act.hip) { sit(true); animatePanda(0, 0, 0, 0); act.hip = hipHeight(); }
    panda.position.set(pos.x, sy + 0.04 - act.hip * Math.cos(a * 0.8), pos.z + act.hip * Math.sin(a * 0.8)); panda.rotation.set(-a * 0.8, heading, 0);
    const c = Math.floor(act.t / P);
    if (!end && c > act.cycle && act.t > 1.5) { act.cycle = c; sfx.whoosh(); countUp(); }
    if (end && act.t - act.endT > 1.4) { swing.seat.rotation.x = 0; sit(false); panda.rotation.set(0, 0, 0); endActivity(swing.z + 2.0); }
    return;
  }
  if (act.kind === 'tramp') {
    const P = 0.8;
    const ph = (act.t % P) / P, h = Math.sin(ph * Math.PI) * (end ? 0 : 1.7);
    pos.x = tramp.x; pos.z = tramp.z;
    panda.position.set(pos.x, 0.58 + h, pos.z); panda.rotation.y = heading += dt * 1.5;
    tramp.bed.position.y = 0.56 - (h < 0.15 && !end ? 0.12 : 0);
    const c = Math.floor(act.t / P);
    if (!end && c > act.cycle) { act.cycle = c; sfx.boing(); countUp(); }
    if (end && act.t - act.endT > 1.0) { tramp.bed.position.y = 0.56; endActivity(tramp.z + 2.0); }
    return;
  }
  if (act.kind === 'sand') {
    const P = 1.1;
    pos.x = sandbox.x; pos.z = -13.75; heading = Math.PI;
    const ph = (act.t % P) / P;
    panda.position.set(pos.x, end ? 0 : Math.max(0, Math.sin(ph * Math.PI * 2)) * 0.12, pos.z); panda.rotation.y = heading;
    const c = Math.floor(act.t / P);
    if (!end && c > act.cycle && act.t > 0.6) { act.cycle = c; sfx.dig(); const part = sandbox.parts[act.n / 5]; if (part) { part.visible = true; part.scale.setScalar(0.01); part.userData.grow = 0; } countUp(); }
    sandbox.parts.forEach(m => { if (m.visible && m.userData.grow < 1) { m.userData.grow = Math.min(1, m.userData.grow + dt * 4); const g = m.userData.grow; m.scale.setScalar(g < 1 ? g * (1.25 - 0.25 * g) : 1); } });
    if (end && act.t - act.endT > 1.6) endActivity(-12.9);
    return;
  }
  if (act.kind === 'bake') {
    const P = 1.2;
    pos.x = 28.2; pos.z = 1.9; heading = Math.PI;
    panda.position.set(pos.x, 0, pos.z); panda.rotation.y = heading;
    const c = Math.floor(act.t / P);
    if (!end && c > act.cycle && act.t > 0.6) { act.cycle = c; sfx.pop(); const g = bakery.groups[act.n / 4]; if (g) { g.visible = true; g.userData.grow = 0; g.scale.setScalar(0.01); } countUp(); }
    bakery.groups.forEach(g => { if (g.visible && g.userData.grow < 1) { g.userData.grow = Math.min(1, g.userData.grow + dt * 4); const k = g.userData.grow; g.scale.setScalar(k < 1 ? k * (1.3 - 0.3 * k) : 1); } });
    if (end && act.t - act.endT > 1.6) endActivity(2.4);
    return;
  }
  // Mata fiskarna
  const P = 1.2;
  pos.x = pond.x; pos.z = 3.75; heading = Math.PI;
  panda.position.set(pos.x, 0, pos.z); panda.rotation.y = heading;
  const c = Math.floor(act.t / P), ph = act.t % P;
  if (!end && c > act.cycle && act.t > 0.8) {
    act.cycle = c; act.target = { x: pond.x + (Math.random() - 0.5) * 1.4, z: pond.z + (Math.random() - 0.5) * 0.9 };
    act.throwT = 0; pond.food.forEach((f, i) => { f.visible = i < 3; f.userData.off = [(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3]; });
  }
  if (act.throwT !== undefined) {
    act.throwT += dt; const k = Math.min(1, act.throwT / 0.5), T = act.target;
    pond.food.forEach(f => { if (!f.visible) return; f.position.set(pos.x + (T.x + f.userData.off[0] - pos.x) * k, 0.9 + Math.sin(k * Math.PI) * 0.6 - k * 0.85, pos.z + (T.z + f.userData.off[1] - pos.z) * k); });
    if (k >= 1 && !act.splashed) { act.splashed = true; sfx.splash(); pond.ring.position.set(T.x, 0.04, T.z); pond.ring.scale.setScalar(1); pond.ring.material.opacity = 0.9; countUp(); }
    if (act.throwT > 1.0) { pond.food.forEach(f => { f.visible = false; }); act.throwT = undefined; act.splashed = false; }
  }
  if (end && act.t - act.endT > 1.6) { act.target = null; endActivity(4.6); }
  void ph;
}

// ---------- Saker att leka med ----------
function trigger(it) {
  if (carried && (PLAY[it.kind] || it.kind === 'stairs')) { it.needLeave = true; showToast('✋ Släpp det du bär först, så kan du leka här!', 2500); return; }
  if (ROOMPLAY[it.kind]) { it.cool = 1e9; act = { kind: it.kind, t: 0, play: ROOMPLAY[it.kind], s: {} }; setCard(''); showToast(act.play.intro, 2600); act.play.start(act.s, playApi); return; }
  it.cool = 3.5; it.t = 0; hop = 0.001;
  if (!PLAY[it.kind] && it.kind !== 'stairs') sfx.pop();
  const o = it.obj;
  switch (it.kind) {
    case 'tv': it.on = !it.on; showToast(it.on ? it.msg : '📺 Tv:n är avstängd.', 3500); if (!it.on) it.screen.material.color.set(0x111111); break;
    case 'lamp': it.on = !it.on; o.material.emissive.set(it.on ? 0x5a4a20 : 0x000000); o.material.color.set(it.on ? 0xfff3c4 : 0xcfc6b0); showToast(it.on ? '💡 Lampan är tänd!' : '💡 Lampan är släckt.', 2500); break;
    case 'clock': it.hour = it.hour % 12 + 1; showToast(`🕒 Visarna snurrar… nu är klockan ${it.hour}!`); break;
    case 'dice': { const a = 1 + (Math.random() * 6 | 0), b = 1 + (Math.random() * 6 | 0); showToast(`🎲 Du slog ${a} och ${b}. ${a} + ${b} = ${a + b}!`); break; }
    case 'bounce': hopsLeft = 3; showToast(it.msg, 3500); break;
    case 'stairs': if (it.up && !upOpen()) { it.needLeave = true; break; } act = { kind: 'stairs', t: 0, up: it.up, x0: pos.x, z0: pos.z }; setCard(''); break;
    case 'wardrobe': it.needLeave = true; if (!plc) openWardrobe(); break;
    case 'swing': case 'tramp': case 'sand': case 'fish': case 'bake': case 'slide': it.cool = 1e9; startActivity(it.kind); break;
    default: if (it.msg) showToast(it.msg, 4000);
  }
}
const HOME = { x: 0, y: 0, z: 0 };
function updateInteractives(dt, t) {
  for (const it of interactives) {
    it.cool -= dt; it.t += dt;
    const d = (it.lvl || 0) === level ? Math.hypot(pos.x - it.x, pos.z - it.z) : 1e9;
    if (it.kind === 'ball') {
      if (it.carried) continue;
      if (d < it.r && speed > 0.5) { const nx = (it.x - pos.x) / (d || 1), nz = (it.z - pos.z) / (d || 1); it.vx = nx * (speed + 1.5); it.vz = nz * (speed + 1.5); }
      const v = Math.hypot(it.vx, it.vz);
      if (v > 0.01) {
        const nx = it.x + it.vx * dt, nz = it.z + it.vz * dt;
        if (hits(nx, it.z, 0.28, 0)) it.vx *= -0.7; else it.x = nx;
        if (hits(it.x, nz, 0.28, 0)) it.vz *= -0.7; else it.z = nz;
        const f = Math.max(0, 1 - dt * 0.9); it.vx *= f; it.vz *= f;
        it.obj.position.set(it.x, 0.28, it.z);
        it.obj.rotation.z -= it.vx * dt / 0.28; it.obj.rotation.x += it.vz * dt / 0.28;
      }
      continue;
    }
    if (it.needLeave && d > it.r + 0.6) it.needLeave = false;
    if (d < it.r && it.cool <= 0 && !it.needLeave) trigger(it);
    const o = it.obj, k = it.t, active = it.cool > 0;
    switch (it.kind) {
      case 'duck': o.position.y = 0.55 + Math.sin(t * 2) * 0.015 + (active && k < 1.2 ? Math.abs(Math.sin(k * 10)) * 0.18 : 0); if (active && k < 1.2) o.rotation.y = k * 6; break;
      case 'tv': if (it.on) it.screen.material.color.setHSL((t * 0.1) % 1, 0.6, 0.55); break;
      case 'tower': o.children.forEach((b, i) => {
        if (active && k < 2.6) { const p = Math.min(1, k / 0.5); b.position.set(Math.sin(i * 2.1) * 0.6 * p, 0.15 + i * 0.31 * (1 - p), Math.cos(i * 2.1) * 0.6 * p); b.rotation.set(p * i, p * i * 0.7, 0); }
        else { HOME.y = 0.15 + i * 0.31; b.position.lerp(HOME, Math.min(1, dt * 4)); b.rotation.x *= 0.9; b.rotation.y *= 0.9; }
      }); break;
      case 'spin': if (active && k < 1.5) o.rotation.y += dt * 8 * (1 - k / 1.5); break;
      case 'clock': {
        it.minute.rotation.z = active && k < 1.0 ? -k * Math.PI * 2 : 0;
        const a = (it.hour % 12) * Math.PI / 6; it.hourHand.rotation.z = -a; it.hourHand.position.set(Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0);
        break;
      }
      case 'dice': o.forEach((dd, i) => { if (active && k < 0.8) { dd.rotation.set(k * 14 + i, k * 11, k * 9); dd.position.y = 0.86 + Math.sin(k / 0.8 * Math.PI) * 0.4; } else { dd.rotation.set(0, i * 0.4, 0); dd.position.y = 0.81; } }); break;
    }
  }
}
function updateMarkers(t) {
  if (stairSign) { stairSign.visible = !level; stairSign.position.y = 1.3 + Math.sin(t * 3) * 0.12; }
  for (const it of interactives) if (it.marker) {
    it.marker.visible = !(act && act.kind === it.kind);
    it.marker.position.y = 2.2 + Math.sin(t * 2.4 + it.x) * 0.15; it.marker.material.rotation = Math.sin(t * 1.5 + it.z) * 0.3;
  }
}
// Sifferkort
function updateCards(dt, t) {
  for (const c of cards) {
    if (!c.sprite.visible || level) continue;
    c.sprite.position.y = 0.6 + Math.sin(t * 2.5 + c.n) * 0.1;
    const s = 0.55 * (1 + Math.sin(t * 4 + c.n) * 0.05); c.sprite.scale.set(s, s * 1.25, 1);
    if (Math.hypot(pos.x - c.x, pos.z - c.z) < 0.85) {
      found().push(c.n); Store.save(); c.sprite.visible = false; hop = 0.001; updatePills(); sfx.card(); burst(c.x, 0.8, c.z, 25);
      const all = found().length >= 10;
      showToast(all ? '🎉 Du har hittat alla 10 sifferkorten! Du är en riktig mattedetektiv!' : `🃏 Sifferkort ${c.n}! Tiokamraten är ${10 - c.n}: ${c.n} + ${10 - c.n} = 10.`, 5000);
    }
  }
}

function step(dt, t) {
  if (act) {
    const kind = act.kind; updateActivity(dt);
    if (!act) interactives.forEach(it => { if (it.kind === kind) { it.cool = 2.5; it.needLeave = true; } });
    const climbing = act && act.kind === 'stairs'; if (climbing) walkT += dt * 12;
    wave(!!act && act.endT !== undefined); animatePanda(dt, t, playAs ? 0 : climbing ? 1 : 0, walkT); syncAvatar(dt, t, climbing ? 1 : 0); updateConfetti(dt); updateNature(dt, t); updateMarkers(t); followCamera(dt); return;
  }
  let ix = input.x, iz = input.z;
  if (keys.arrowleft || keys.a) ix = -1; if (keys.arrowright || keys.d) ix = 1;
  if (keys.arrowup || keys.w) iz = -1; if (keys.arrowdown || keys.s) iz = 1;
  let mag = Math.min(1, Math.hypot(ix, iz)), dirx = 0, dirz = 0;
  if (camMode() === 'back') {
    // Bakom pandan: åt sidan = sväng, upp/ner = fram/bak
    if (Math.abs(ix) > 0.15) heading -= ix * 2.4 * dt;
    mag = Math.abs(iz) > 0.15 ? Math.min(1, Math.abs(iz)) : 0;
    const sgn = iz < 0 ? 1 : -0.6; dirx = Math.sin(heading) * sgn; dirz = Math.cos(heading) * sgn;
  } else if (mag > 0.15) {
    const want = Math.atan2(ix, iz);
    let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += d * Math.min(1, dt * 12);
    dirx = ix / mag; dirz = iz / mag;
  }
  const target = mag > 0.15 ? 3.8 * mag : 0;
  speed += (target - speed) * Math.min(1, dt * 10);
  if (mag > 0.15) {
    const vx = dirx * speed * dt, vz = dirz * speed * dt;
    if (!hits(pos.x + vx, pos.z, RAD)) pos.x += vx;
    else if (!hits(pos.x + vx, pos.z + 0.05, RAD)) { pos.x += vx; pos.z += 0.05; } // glid förbi hörn
    else if (!hits(pos.x + vx, pos.z - 0.05, RAD)) { pos.x += vx; pos.z -= 0.05; }
    if (!hits(pos.x, pos.z + vz, RAD)) pos.z += vz;
    else if (!hits(pos.x + 0.05, pos.z + vz, RAD)) { pos.z += vz; pos.x += 0.05; }
    else if (!hits(pos.x - 0.05, pos.z + vz, RAD)) { pos.z += vz; pos.x -= 0.05; }
  }
  if (hop > 0) { hop += dt; if (hop > 0.45) { hop = 0; if (hopsLeft > 1) { hopsLeft--; hop = 0.001; } else hopsLeft = 0; } }
  if (jumpT > 0) { jumpT += dt; if (jumpT > 0.6) jumpT = 0; }
  const jy = jumpT > 0 ? Math.sin(jumpT / 0.6 * Math.PI) * 0.9 : 0;
  panda.position.set(pos.x, Math.max(hop > 0 ? Math.sin(hop / 0.45 * Math.PI) * 0.35 : 0, jy) + level * UP_Y, pos.z);
  panda.rotation.y = heading;
  const k = Math.min(1, speed / 3.8);
  walkT += dt * (4 + speed * 2.6);
  // Fotsteg och vinka när hon står still en stund
  if (k > 0.3) { const ph = Math.floor(walkT / Math.PI); if (ph !== stepPh) { stepPh = ph; sfx.step(); } idleT = 0; } else idleT += dt;
  wave(idleT > 7 && idleT % 9 < 2.2);
  animatePanda(dt, t, playAs ? 0 : k, walkT);

  ROOMS.forEach(r => {
    const b = roomBits[r.id], ph = t * 3 + r.id;
    b.icon.position.y = 1.95 + Math.sin(t * 2 + r.id) * 0.12;
    const sc = 1.7 * (1 + Math.max(0, Math.sin(ph)) * 0.12); b.icon.scale.set(sc, sc * 230 / 400, 1);
    b.icon.material.rotation = Math.sin(t * 1.7 + r.id) * 0.08;
    b.pulse.visible = b.icon.visible;
    const pp = (t * 0.8 + r.id * 0.3) % 1; b.pulse.scale.setScalar(1 + pp * 0.6); b.pulse.material.opacity = 0.7 * (1 - pp);
  });
  if (camMode() === 'back') {
    // Bakom pandan: skyltar nära kameran skymmer, göm dem
    ROOMS.forEach(r => { const b = roomBits[r.id]; if (b.icon.visible && Math.hypot(pos.x - r.mat[0], pos.z - r.mat[1]) < 2.6) { b.icon.visible = false; b.pulse.visible = false; b.icon.userData.hid = true; } else if (b.icon.userData.hid && Math.hypot(pos.x - r.mat[0], pos.z - r.mat[1]) >= 2.6) { b.icon.visible = House.isOpen(r.id); b.icon.userData.hid = false; } });
    labels.forEach(l => { l.visible = !level && camera.position.distanceTo(l.position) > 4.5; });
  } else { labels.forEach(l => { l.visible = !level; }); ROOMS.forEach(r => { const b = roomBits[r.id]; if (b.icon.userData.hid) { b.icon.visible = House.isOpen(r.id); b.icon.userData.hid = false; } }); }
  updateInteractives(dt, t);
  updateOpenables(dt); updateCarry(); syncAvatar(dt, t, k);
  updateCards(dt, t);
  updateConfetti(dt); updateNature(dt, t); updateMarkers(t);
  animatePrizes(items, t);
  if (outfitG) animateClothes(outfitG, t, Math.min(1, speed / 3.8));
  const greet = updateFamily(dt, t, level ? 1e4 : pos.x, pos.z); if (greet && !plc) { showToast(greet, 4000); sfx.pop(); }
  if (plc) updatePlace();

  // Väggar mellan kameran och pandan blir genomskinliga
  for (const f of Object.values(fades)) {
    if ((f.lvl || 0) !== level) continue;
    const hide = camMode() === 'back'
      ? f.z > Math.min(pos.z, camera.position.z) - 0.3 && f.z < Math.max(pos.z, camera.position.z) + 0.3 && f.x2 > Math.min(pos.x, camera.position.x) - 0.5 && f.x1 < Math.max(pos.x, camera.position.x) + 0.5
      : f.z > pos.z + 0.25 && f.z < pos.z + 9 && f.x2 > pos.x - 6.5 && f.x1 < pos.x + 6.5;
    const want = hide ? 0.14 : 1;
    if (Math.abs(f.op - want) < 0.005) continue;
    f.op += (want - f.op) * Math.min(1, dt * 7);
    if (Math.abs(f.op - want) < 0.005) f.op = want;
    f.mats.forEach(m => { m.opacity = f.op; m.depthWrite = f.op > 0.95; });
  }

  followCamera(dt);
}
const camV = new Vector3();
function followCamera(dt) {
  if (camMode() === 'back' && !debug.camOff) {
    // Kameran bakom pandan, men aldrig inne i en vägg
    let dist = 3.4; const bx = -Math.sin(heading), bz = -Math.cos(heading);
    for (let d = 0.4; d <= 3.4; d += 0.2) if (hits(pos.x + bx * d, pos.z + bz * d, 0.12)) { dist = Math.max(0.6, d - 0.3); break; }
    // Nära en vägg: lyft kameran över huvudet och titta ner, så att den aldrig hamnar inne i pandan
    const close = Math.max(0, 1.6 - dist) / 1.0;
    camV.set(pos.x + bx * dist, 1.5 + dist * 0.28 + close * 1.9 + level * UP_Y, pos.z + bz * dist);
    camera.position.lerp(camV, Math.min(1, dt * 6));
    camera.lookAt(pos.x - bx * (1.6 - close * 0.6), 1.0 - close * 0.5 + level * UP_Y, pos.z - bz * (1.6 - close * 0.6));
    // Är kameran ändå inne i pandan: göm pandan en stund i stället för att visa huvudet inifrån
    const hx = camera.position.x - pos.x, hz = camera.position.z - pos.z, hy = camera.position.y - (panda.position.y + 1.4);
    panda.visible = Math.hypot(hx, hz, hy * 0.8) > 0.85;
    sun.position.set(pos.x - 6, 15, pos.z + 5); sun.target.position.set(pos.x, 0, pos.z - 1);
    return;
  }
  panda.visible = true;
  const portrait = camera.aspect < 1;
  const off = debug.camOff || (portrait ? [0, 14.5, 9.8] : [0, 9.2, 6.6]);
  const f = Math.min(1, dt * 4);
  camera.position.x += (pos.x + off[0] - camera.position.x) * f;
  camera.position.y += (off[1] + level * UP_Y - camera.position.y) * f;
  camera.position.z += (pos.z + off[2] - camera.position.z) * f;
  camera.lookAt(camera.position.x - off[0], 0.6 + level * UP_Y, camera.position.z - off[2] - 0.4);
  // Solen följer pandan så att skuggorna blir skarpa där hon är
  sun.position.set(pos.x - 6, 15, pos.z + 5); sun.target.position.set(pos.x, 0, pos.z - 1);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  renderer.domElement.style.width = w + 'px'; renderer.domElement.style.height = h + 'px';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
// Om plattan inte orkar: sänk upplösningen och sedan skuggorna
const perf = { frames: 0, time: 0, level: 0 };
function adapt(dt) {
  if (perf.level >= 2) return;
  perf.frames++; perf.time += dt;
  if (perf.time < 3) return;
  const fps = perf.frames / perf.time; perf.frames = 0; perf.time = 0;
  if (fps > 26) { perf.level = perf.level || 0; return; }
  perf.level++;
  if (perf.level === 1) { renderer.setPixelRatio(1); resize(); }
  if (perf.level === 2) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
  console.info('Pandahuset: enklare grafik, nivå', perf.level, Math.round(fps), 'fps');
}
function loop(now) {
  if (!running) return;
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  if (!debug.noAdapt) adapt(dt);
  step(dt, now / 1000);
  nearby();
  renderer.render(scene, camera);
}

let firstShow = true;
const seen = {};
export function show(box) {
  if (!built) { build(); built = true; }
  if (!box.querySelector('canvas')) makeHud(box);
  refresh(); resize();
  camera.position.set(pos.x, 9.2, pos.z + 6.6);
  if (firstShow) { firstShow = false; showToast('🐼 Välkommen hem! Dra med fingret för att gå. Ställ dig på en lysande matta för att öva, och leta efter de 10 gömda sifferkorten 🃏', 8000); }
  else { const fresh = ROOMS.find(r => House.isOpen(r.id) && !seen[r.id]); if (fresh) showToast(`🎉 ${fresh.name} är öppet nu!`); }
  ROOMS.forEach(r => { if (House.isOpen(r.id)) seen[r.id] = true; });
  setTimeout(checkNewPrizes, 600);
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
}
export const debug = { openables, get camera() { return camera; }, get carried() { return carried; }, pos, input, keys, camOff: null, noAdapt: false, perf, solids, interactives, items, members, startPlace, confirmPlace, openShop, get plc() { return plc; }, get level() { return level; }, setLevel, openWardrobe, applyOutfit, get act() { return act; }, get playAs() { return playAs; }, home };
export function hide() { if (plc) cancelPlace(); running = false; cancelAnimationFrame(raf); input.x = input.z = 0; }
