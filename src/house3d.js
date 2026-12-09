// Pandahuset i 3D (Three.js). Bygg om efter ändringar:  npm run build:house
// Delar: house/kit.js (byggklossar), house/world.js (villan, möbler, saker att leka med), house/panda.js (pandan).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, HemisphereLight, DirectionalLight, Group, SRGBColorSpace, PCFShadowMap
} from 'three';
import { solids, fades, merge, sprite } from './house/kit.js';
import { buildWorld, ROOMS, DOORS, START, interactives, cards, roomBits, swing, tramp } from './house/world.js';
import { createPanda, animatePanda } from './house/panda.js';

let built = false, running = false, raf = 0, last = 0;
let renderer, scene, camera, root, sun, hud, card, cardKey = '', toast;
let panda, hopsLeft = 0;
const pos = { x: START.x, z: START.z }; let heading = Math.PI, walkT = 0, speed = 0, hop = 0;
const input = { x: 0, z: 0 }, keys = {};
const area = id => Tasks.AREAS.find(a => a.id === id);

// ---------- Skyltar ----------
const FONT = '"Nunito","Segoe UI",Roboto,system-ui,sans-serif';
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function label(text, color) {
  return sprite((g, w, h) => {
    rr(g, 6, 6, w - 12, h - 12, 40); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 10; g.strokeStyle = color; g.stroke();
    g.fillStyle = '#1f2a24'; g.font = `800 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  }, 640, 130, 2.6);
}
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

  panda = createPanda(root);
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
  hud.innerHTML = `<div class="htop"><button class="btn hmenu">📋 Meny</button><span class="pill hbam"></span><span class="pill hmed"></span><button class="pill hcards"></button></div>
    <div class="hcard" hidden></div><div class="htoast" hidden></div>
    <div class="joy" hidden><div class="knob"></div></div>`;
  box.appendChild(hud);
  card = hud.querySelector('.hcard'); toast = hud.querySelector('.htoast');
  hud.querySelector('.hmenu').onclick = () => House.exit();
  hud.querySelector('.hcards').onclick = () => showToast(`🃏 Det finns 10 sifferkort gömda i huset. Du har hittat ${found().length ? found().slice().sort((a, b) => a - b).join(', ') : 'inga än'}. Några ligger i rummen som är låsta!`, 6000);

  const joy = hud.querySelector('.joy'), knob = joy.querySelector('.knob'), R = 60;
  let pid = null, ox = 0, oy = 0;
  const cv = renderer.domElement;
  cv.style.touchAction = 'none';
  cv.onpointerdown = e => { pid = e.pointerId; ox = e.clientX; oy = e.clientY; cv.setPointerCapture(pid); joy.hidden = false; joy.style.left = ox + 'px'; joy.style.top = oy + 'px'; knob.style.transform = ''; };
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
function nearby() {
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
  setCard('');
}

// ---------- Rörelse ----------
function hits(nx, nz, rad) {
  for (const s of solids) {
    if (s.off) continue;
    const cx = Math.max(s.x1, Math.min(nx, s.x2)), cz = Math.max(s.z1, Math.min(nz, s.z2));
    if ((nx - cx) ** 2 + (nz - cz) ** 2 < rad * rad) return true;
  }
  return false;
}
const RAD = 0.46;

// ---------- Gunga och studsmatta: pandan räknar ----------
let act = null; // { kind, t, n, lastCycle }
function bigToast(n, text) { showToast(`<span class="bignum">${n}</span>${text ? '<br>' + text : ''}`, 2500); }
function startActivity(kind) { act = { kind, t: 0, n: 0, cycle: 0 }; setCard(''); showToast(kind === 'swing' ? '🌈 Nu gungar vi! Räkna med mig i 2-steg…' : '🤸 Studsa! Vi räknar tiotal för varje hopp…', 2000); }
function updateActivity(dt) {
  act.t += dt;
  if (act.kind === 'swing') {
    const P = 1.5, ramp = Math.min(1, act.t / 1.5), end = act.n >= 20;
    const a = Math.sin(act.t * Math.PI * 2 / P) * 0.75 * (end ? Math.max(0, 1 - (act.t - act.endT) / 1.2) : ramp);
    swing.seat.rotation.x = -a; // rotation kring x flyttar sitsen mot -z, därför minus
    const sy = swing.pivotY - Math.cos(a) * swing.len, sz = swing.z + Math.sin(a) * swing.len;
    pos.x = swing.x; pos.z = sz; heading = 0;
    panda.position.set(pos.x, sy - 0.72, pos.z); panda.rotation.y = heading;
    const c = Math.floor(act.t / P);
    if (!end && c > act.cycle && act.t > 1.5) { act.cycle = c; act.n += 2; bigToast(act.n, act.n >= 20 ? 'Du räknade i 2-steg hela vägen till 20! 🎉' : ''); if (act.n >= 20) act.endT = act.t; }
    if (end && act.t - act.endT > 1.4) { swing.seat.rotation.x = 0; pos.z = swing.z + 2.0; act = null; hop = 0.001; }
    return;
  }
  // Studsmatta
  const P = 0.8, end = act.n >= 100;
  const ph = (act.t % P) / P, h = Math.sin(ph * Math.PI) * (end ? 0 : 1.7);
  pos.x = tramp.x; pos.z = tramp.z;
  panda.position.set(pos.x, 0.58 + h, pos.z); panda.rotation.y = heading += dt * 1.5;
  tramp.bed.position.y = 0.56 - (h < 0.15 && !end ? 0.12 : 0);
  const c = Math.floor(act.t / P);
  if (!end && c > act.cycle) { act.cycle = c; act.n += 10; bigToast(act.n, act.n >= 100 ? 'Tio hopp, tio tiotal: 100! 🎉' : ''); if (act.n >= 100) act.endT = act.t; }
  if (end && act.t - act.endT > 1.0) { tramp.bed.position.y = 0.56; pos.z = tramp.z + 2.0; act = null; hop = 0.001; }
}

// ---------- Saker att leka med ----------
function trigger(it) {
  it.cool = 3.5; it.t = 0; hop = 0.001;
  const o = it.obj;
  switch (it.kind) {
    case 'tv': it.on = !it.on; showToast(it.on ? it.msg : '📺 Tv:n är avstängd.', 3500); if (!it.on) it.screen.material.color.set(0x111111); break;
    case 'lamp': it.on = !it.on; o.material.emissive.set(it.on ? 0x5a4a20 : 0x000000); o.material.color.set(it.on ? 0xfff3c4 : 0xcfc6b0); showToast(it.on ? '💡 Lampan är tänd!' : '💡 Lampan är släckt.', 2500); break;
    case 'clock': it.hour = it.hour % 12 + 1; showToast(`🕒 Visarna snurrar… nu är klockan ${it.hour}!`); break;
    case 'dice': { const a = 1 + (Math.random() * 6 | 0), b = 1 + (Math.random() * 6 | 0); showToast(`🎲 Du slog ${a} och ${b}. ${a} + ${b} = ${a + b}!`); break; }
    case 'bounce': hopsLeft = 3; showToast(it.msg, 3500); break;
    case 'swing': case 'tramp': it.cool = 1e9; startActivity(it.kind); it.done = () => { it.cool = 2.5; }; break;
    default: if (it.msg) showToast(it.msg, 4000);
  }
}
const HOME = { x: 0, y: 0, z: 0 };
function updateInteractives(dt, t) {
  for (const it of interactives) {
    it.cool -= dt; it.t += dt;
    const d = Math.hypot(pos.x - it.x, pos.z - it.z);
    if (it.kind === 'ball') {
      if (d < it.r && speed > 0.5) { const nx = (it.x - pos.x) / (d || 1), nz = (it.z - pos.z) / (d || 1); it.vx = nx * (speed + 1.5); it.vz = nz * (speed + 1.5); }
      const v = Math.hypot(it.vx, it.vz);
      if (v > 0.01) {
        const nx = it.x + it.vx * dt, nz = it.z + it.vz * dt;
        if (hits(nx, it.z, 0.28)) it.vx *= -0.7; else it.x = nx;
        if (hits(it.x, nz, 0.28)) it.vz *= -0.7; else it.z = nz;
        const f = Math.max(0, 1 - dt * 0.9); it.vx *= f; it.vz *= f;
        it.obj.position.set(it.x, 0.28, it.z);
        it.obj.rotation.z -= it.vx * dt / 0.28; it.obj.rotation.x += it.vz * dt / 0.28;
      }
      continue;
    }
    if (d < it.r && it.cool <= 0) trigger(it);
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
// Sifferkort
function updateCards(dt, t) {
  for (const c of cards) {
    if (!c.sprite.visible) continue;
    c.sprite.position.y = 0.6 + Math.sin(t * 2.5 + c.n) * 0.1;
    const s = 0.55 * (1 + Math.sin(t * 4 + c.n) * 0.05); c.sprite.scale.set(s, s * 1.25, 1);
    if (Math.hypot(pos.x - c.x, pos.z - c.z) < 0.85) {
      found().push(c.n); Store.save(); c.sprite.visible = false; hop = 0.001; updatePills();
      const all = found().length >= 10;
      showToast(all ? '🎉 Du har hittat alla 10 sifferkorten! Du är en riktig mattedetektiv!' : `🃏 Sifferkort ${c.n}! Tiokamraten är ${10 - c.n}: ${c.n} + ${10 - c.n} = 10.`, 5000);
    }
  }
}

function step(dt, t) {
  if (act) {
    const kind = act.kind; updateActivity(dt);
    if (!act) interactives.forEach(it => { if (it.kind === kind) it.cool = 2.5; });
    animatePanda(dt, t, 0, walkT); followCamera(dt); return;
  }
  let ix = input.x, iz = input.z;
  if (keys.arrowleft || keys.a) ix = -1; if (keys.arrowright || keys.d) ix = 1;
  if (keys.arrowup || keys.w) iz = -1; if (keys.arrowdown || keys.s) iz = 1;
  const mag = Math.min(1, Math.hypot(ix, iz));
  const target = mag > 0.15 ? 3.8 * mag : 0;
  speed += (target - speed) * Math.min(1, dt * 10);
  if (mag > 0.15) {
    const want = Math.atan2(ix, iz);
    let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
    heading += d * Math.min(1, dt * 12);
    const vx = (ix / mag) * speed * dt, vz = (iz / mag) * speed * dt;
    if (!hits(pos.x + vx, pos.z, RAD)) pos.x += vx;
    else if (!hits(pos.x + vx, pos.z + 0.05, RAD)) { pos.x += vx; pos.z += 0.05; } // glid förbi hörn
    else if (!hits(pos.x + vx, pos.z - 0.05, RAD)) { pos.x += vx; pos.z -= 0.05; }
    if (!hits(pos.x, pos.z + vz, RAD)) pos.z += vz;
    else if (!hits(pos.x + 0.05, pos.z + vz, RAD)) { pos.z += vz; pos.x += 0.05; }
    else if (!hits(pos.x - 0.05, pos.z + vz, RAD)) { pos.z += vz; pos.x -= 0.05; }
  }
  if (hop > 0) { hop += dt; if (hop > 0.45) { hop = 0; if (hopsLeft > 1) { hopsLeft--; hop = 0.001; } else hopsLeft = 0; } }
  panda.position.set(pos.x, hop > 0 ? Math.sin(hop / 0.45 * Math.PI) * 0.35 : 0, pos.z);
  panda.rotation.y = heading;
  const k = Math.min(1, speed / 3.8);
  walkT += dt * (4 + speed * 2.6);
  animatePanda(dt, t, k, walkT);

  ROOMS.forEach(r => {
    const b = roomBits[r.id], ph = t * 3 + r.id;
    b.icon.position.y = 1.95 + Math.sin(t * 2 + r.id) * 0.12;
    const sc = 1.7 * (1 + Math.max(0, Math.sin(ph)) * 0.12); b.icon.scale.set(sc, sc * 230 / 400, 1);
    b.icon.material.rotation = Math.sin(t * 1.7 + r.id) * 0.08;
    b.pulse.visible = b.icon.visible;
    const pp = (t * 0.8 + r.id * 0.3) % 1; b.pulse.scale.setScalar(1 + pp * 0.6); b.pulse.material.opacity = 0.7 * (1 - pp);
  });
  updateInteractives(dt, t);
  updateCards(dt, t);

  // Väggar mellan kameran och pandan blir genomskinliga
  for (const f of Object.values(fades)) {
    const hide = f.z > pos.z + 0.25 && f.z < pos.z + 9 && f.x2 > pos.x - 6.5 && f.x1 < pos.x + 6.5;
    const want = hide ? 0.14 : 1;
    if (Math.abs(f.op - want) < 0.005) continue;
    f.op += (want - f.op) * Math.min(1, dt * 7);
    if (Math.abs(f.op - want) < 0.005) f.op = want;
    f.mats.forEach(m => { m.opacity = f.op; m.depthWrite = f.op > 0.95; });
  }

  followCamera(dt);
}
function followCamera(dt) {
  const portrait = camera.aspect < 1;
  const off = debug.camOff || (portrait ? [0, 14.5, 9.8] : [0, 9.2, 6.6]);
  const f = Math.min(1, dt * 4);
  camera.position.x += (pos.x + off[0] - camera.position.x) * f;
  camera.position.y += (off[1] - camera.position.y) * f;
  camera.position.z += (pos.z + off[2] - camera.position.z) * f;
  camera.lookAt(camera.position.x - off[0], 0.6, camera.position.z - off[2] - 0.4);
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
  if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
}
export const debug = { pos, input, keys, camOff: null, noAdapt: false, perf, solids };
export function hide() { running = false; cancelAnimationFrame(raf); input.x = input.z = 0; }
