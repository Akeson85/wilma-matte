// Fler saker att göra i rummen: små lekar där pandan gör något och barnet räknar med.
// Varje lek har en plats (x, z) där den startar, en intro, och update() som körs varje bildruta
// tills den returnerar true. api kommer från house3d.js (stand, say, big, sfx, burst, sit, hip).
import { Group, BoxGeometry, CylinderGeometry, SphereGeometry, MeshLambertMaterial } from 'three';
import { B, C, S, mesh, solid } from './kit.js';

export const ROOMPLAY = {};
const lerp = (a, b, f) => a + (b - a) * f;
const ease = f => f * f * (3 - 2 * f);
// Låt en sak "poppa" fram
function popIn(o) { o.visible = true; o.userData.grow = 0; o.scale.setScalar(0.01); }
function grow(list, dt) { for (const o of list) if (o.visible && o.userData.grow < 1) { o.userData.grow = Math.min(1, o.userData.grow + dt * 4); const g = o.userData.grow; o.scale.setScalar(g < 1 ? g * (1.3 - 0.3 * g) : 1); } }
function group(root, x, y, z) { const g = new Group(); g.position.set(x, y, z); root.add(g); return g; }
const lam = c => new MeshLambertMaterial({ color: c });

export function buildRoomPlays(root, interactives) {
  const add = (id, x, z, r, def) => { ROOMPLAY['p_' + id] = def; interactives.push({ kind: 'p_' + id, x, z, r, cool: 0, t: 0 }); };

  // ---------- Barnrummet: bygg ett torn av 10 klossar (10 ental = 1 tiotal) ----------
  {
    const X = 8.6, Z = 9.6, g = group(root, X, 0, Z), COLS = [0xe63946, 0xf77f00, 0xffd166, 0x52b788, 0x4ea8de, 0x9b5de5, 0xff8fab, 0x2a9d8f, 0xe76f51, 0x8ecae6];
    // Klossarna ligger utspridda på golvet (inga klossar i varandra) när man inte leker
    const pile = i => { const a = -1.75 + i * (3.5 / 9), r = 0.5 + (i % 3) * 0.24; return [Math.sin(a) * r, 0.1, Math.cos(a) * r - 0.05, a]; };
    const blocks = COLS.map((c, i) => { const b = mesh(new BoxGeometry(0.2, 0.2, 0.2), lam(c), 0, 0, 0, g); const p = pile(i); b.position.set(p[0], p[1], p[2]); b.rotation.y = p[3]; return b; });
    solid(X - 0.25, X + 0.25, Z - 0.25, Z + 0.25);
    add('tower', X, Z - 0.75, 0.6, {
      intro: '🧱 Vi bygger ett torn! Räkna klossarna med mig…', exit: [X, Z - 1.6],
      start(s) { s.n = 0; blocks.forEach(b => { b.rotation.x = 0; }); s.from = blocks.map(b => b.position.clone()); },
      update(dt, s, api, t) {
        api.stand(X, Z - 0.75, 0);
        const P = 0.75, i = Math.floor((t - 0.4) / P);
        if (s.n < 10 && i >= s.n && t > 0.4) { s.n++; api.sfx.count(s.n - 1); api.big(s.n, s.n === 10 ? '10 ental = 1 tiotal! 🎉' : ''); if (s.n === 10) { api.sfx.win(); api.burst(X, 2.2, Z, 40); s.endT = t; } }
        blocks.forEach((b, k) => {
          if (k >= s.n) return;
          const f = Math.min(1, (t - 0.4 - k * P) / 0.45), e = ease(Math.max(0, f)), A = s.from[k];
          b.position.set(lerp(A.x, 0, e), lerp(A.y, 0.1 + k * 0.205, e) + Math.sin(e * Math.PI) * 0.5, lerp(A.z, 0, e)); b.rotation.y = lerp(b.rotation.y, 0, e);
        });
        if (s.endT !== undefined && t > s.endT + 1.6) {
          // Krasch! Klossarna faller ut på golvet igen
          const f = Math.min(1, (t - s.endT - 1.6) / 0.6);
          if (!s.crash) { s.crash = true; api.sfx.boing(); api.say('🧱 Krasch! 10 klossar på golvet. Vill du bygga igen?', 3000); s.top = blocks.map(b => b.position.clone()); }
          blocks.forEach((b, k) => { const p = pile(k), A = s.top[k]; b.position.set(lerp(A.x, p[0], f), lerp(A.y, 0.1, f) + Math.sin(f * Math.PI) * 0.3, lerp(A.z, p[2], f)); b.rotation.y = p[3] * f; b.rotation.x = Math.sin(f * Math.PI) * 1.5; });
          return f >= 1 && t > s.endT + 2.6;
        }
        return false;
      },
    });
  }

  // ---------- Vardagsrummet: dansmatta, 4 steg i varje takt ----------
  {
    const X = 24.0, Z = 10.25, g = group(root, X, 0, Z);
    B(g, 1.7, 0.02, 1.7, 0xf6efe4, 0, 0.005, 0, { cast: false });
    const tiles = [[0xe63946, -1, -1], [0x4ea8de, 1, -1], [0x52b788, 1, 1], [0xffd166, -1, 1]].map(([c, a, b]) => {
      const m = new MeshLambertMaterial({ color: c, emissive: 0x000000 }); mesh(new BoxGeometry(0.72, 0.03, 0.72), m, a * 0.4, 0.02, b * 0.4, g, { cast: false }); return { m, a, b };
    });
    S(g, 0.08, 0xffffff, 0, 0.03, 0, 1, 0.3, 1, 10);
    add('dance', X, Z, 0.55, {
      intro: '💃 Dansa på mattan! 4 steg i varje takt. Räkna takterna i 4-steg…', exit: [X + 1.3, Z - 1.0],
      start(s) { s.beat = -1; s.n = 0; },
      update(dt, s, api, t) {
        const P = 0.45, b = Math.floor((t - 0.6) / P), ph = ((t - 0.6) / P) % 1;
        if (t > 0.6 && b > s.beat && s.n < 20) {
          s.beat = b; const tile = tiles[b % 4]; tiles.forEach(x => x.m.emissive.setHex(0)); tile.m.emissive.setHex(0x666666); s.tile = tile; api.sfx.pop();
          if (b % 4 === 3) { s.n += 4; api.sfx.count(s.n / 4 - 1); api.big(s.n, s.n === 20 ? '5 takter med 4 steg = 20 steg! 💃🎉' : ''); if (s.n === 20) { api.sfx.win(); api.burst(X, 1.5, Z, 40); s.endT = t; } }
        }
        const tl = s.tile || { a: 0, b: 0 }, done = s.endT !== undefined;
        const hop = done ? 0 : Math.abs(Math.sin(ph * Math.PI)) * 0.25;
        api.stand(X + (done ? 0 : tl.a * 0.25), Z + (done ? 0 : tl.b * 0.25), done ? 0 : t * 2.2, hop);
        if (done && t > s.endT + 1.6) { tiles.forEach(x => x.m.emissive.setHex(0)); return true; }
        return false;
      },
    });
  }

  // ---------- Köket: fruktsallad till 10 ----------
  {
    const X = 31.65, Z = 1.05, g = group(root, X, 0.94, Z);
    C(g, 0.21, 0.13, 0.13, 0xffafcc, 0, 0, 0, 18); C(g, 0.18, 0.18, 0.01, 0xfff0f5, 0, 0.12, 0, 18);
    const ADD = [[3, 0xe63946, '🍓', 'jordgubbar'], [2, 0xffd166, '🍌', 'bananbitar'], [4, 0x4361ee, '🫐', 'blåbär'], [1, 0x80b918, '🥝', 'kiwi']];
    const fruit = []; let k = 0;
    ADD.forEach(([n, c]) => { for (let j = 0; j < n; j++, k++) { const a = k * 2.4, r = 0.04 + (k % 4) * 0.035; const f = S(g, 0.045, lam(c), Math.cos(a) * r, 0.15 + Math.floor(k / 5) * 0.05, Math.sin(a) * r, 1, 1, 1, 8); f.visible = false; f.userData.home = f.position.clone(); fruit.push(f); } });
    add('fruit', 30.85, Z, 0.55, {
      intro: '🥗 Vi gör fruktsallad! Hur många frukter blir det?', exit: [30.0, Z],
      start(s) { s.step = 0; s.sum = 0; fruit.forEach(f => { f.visible = false; }); },
      update(dt, s, api, t) {
        api.stand(30.85, Z, Math.PI / 2);
        const P = 1.6, i = Math.floor((t - 0.5) / P);
        if (t > 0.5 && i >= s.step && s.step < ADD.length) {
          const [n, , em, name] = ADD[s.step], prev = s.sum; s.sum += n; s.step++; s.flyT = 0; s.fly = fruit.slice(prev, s.sum);
          s.fly.forEach(f => { f.visible = true; });
          api.sfx.count(s.step - 1);
          api.big(s.sum, prev ? `${em} ${n} ${name}: ${prev} + ${n} = ${s.sum}` : `${em} ${n} ${name}`);
          if (s.sum === 10) s.endT = t + 0.6;
        }
        if (s.fly) { s.flyT += dt; const f = Math.min(1, s.flyT / 0.5); s.fly.forEach((o, j) => { const h = o.userData.home; o.position.set(lerp(-0.8, h.x, f), h.y + Math.sin(f * Math.PI) * 0.4 + (1 - f) * 0.1, lerp(0, h.z, f) + (j - 1) * 0.04 * (1 - f)); }); }
        if (s.endT !== undefined && t > s.endT && !s.won) { s.won = true; api.sfx.win(); api.burst(X, 1.3, Z, 40); api.say('🥗 10 frukter i skålen! 3 + 2 + 4 + 1 = 10. Mums! 🎉', 3500); }
        return s.won && t > s.endT + 1.8;
      },
    });
  }

  // ---------- Matsalen: duka bordet, 6 tallrikar och 6 glas ----------
  {
    const g = group(root, 0, 0.75, 0), spots = [];
    [15.0, 16.0, 17.0].forEach(x => [-9.93, -8.87].forEach(z => spots.push([x, z])));
    const plates = spots.map(([x, z]) => { const p = C(g, 0.11, 0.09, 0.02, 0xffffff, x, 0, z, 16); p.visible = false; return p; });
    const glasses = spots.map(([x, z]) => { const m = mesh(new CylinderGeometry(0.035, 0.03, 0.12, 10), new MeshLambertMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.7 }), x + 0.17, 0.06, z + (z < -9.4 ? 0.06 : -0.06), g); m.visible = false; return m; });
    add('table', 17.75, -9.4, 0.55, {
      intro: '🍽️ Hjälp till att duka! En tallrik och ett glas till varje stol…', exit: [18.6, -9.4],
      start(s) { s.n = 0; plates.concat(glasses).forEach(o => { o.visible = false; }); },
      update(dt, s, api, t) {
        api.stand(17.75, -9.4, -Math.PI / 2);
        const P = 0.8;
        if (t > 0.5 && s.n < 12 && Math.floor((t - 0.5) / P) >= s.n) {
          s.n++; api.sfx.count((s.n - 1) % 6);
          if (s.n <= 6) { popIn(plates[s.n - 1]); api.big(s.n, s.n === 6 ? '🍽️ 6 tallrikar! Nu glasen…' : ''); }
          else { popIn(glasses[s.n - 7]); api.big(s.n, s.n === 12 ? '6 tallrikar + 6 glas = 12! Dubbelt så många 🎉' : `6 + ${s.n - 6}`); if (s.n === 12) { s.endT = t; api.sfx.win(); api.burst(16, 1.5, -9.4, 40); } }
        }
        grow(plates, dt); grow(glasses, dt);
        return s.endT !== undefined && t > s.endT + 1.8;
      },
    });
  }

  // ---------- Badrummet: bubbelbad, räkna ner från 10 ----------
  {
    const g = group(root, 2.1, 0, -3.15), bubbles = [];
    for (let i = 0; i < 10; i++) { const m = mesh(new SphereGeometry(0.11, 12, 9), new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, emissive: 0x334455 }), -1.2 + (i % 5) * 0.55 + (i > 4 ? 0.25 : 0), 0.62, i > 4 ? 0.28 : -0.28, g, { cast: false }); m.visible = false; m.userData.base = m.position.y; bubbles.push(m); }
    add('bath', 1.2, -2.0, 0.6, {
      intro: '🛁 Bubbelbad! 10 bubblor. Vi räknar hur många som är kvar när de spricker…', exit: [1.3, -1.5],
      start(s) { s.left = 10; s.popAt = 2.2; bubbles.forEach(popIn); },
      update(dt, s, api, t) {
        if (!s.sat) { api.sit(true); s.sat = true; s.hip = api.hip(); }
        api.stand(1.4, -3.15, 0, 0.12 - s.hip);
        grow(bubbles, dt); bubbles.forEach((b, i) => { if (b.visible && b.userData.grow >= 1) b.position.y = b.userData.base + Math.sin(t * 2 + i) * 0.04; });
        if (t > 1.0 && !s.told) { s.told = true; api.big(10, '🫧 10 bubblor!'); }
        if (t > s.popAt && s.left > 0) {
          s.popAt = t + 0.9; const b = bubbles[10 - s.left]; b.visible = false; api.sfx.pop(); api.burst(2.1 - 1.2 + ((10 - s.left) % 5) * 0.55, 0.7, -3.15, 6);
          s.left--; api.big(s.left, `10 − ${10 - s.left} = ${s.left}${s.left === 0 ? ' 🎉 Alla bubblor har spruckit!' : ''}`);
          if (s.left === 0) { s.endT = t; api.sfx.win(); api.sfx.splash(); }
        }
        return s.endT !== undefined && t > s.endT + 1.6;
      },
    });
  }

  // ---------- Verkstaden: bygg en fågelholk, 2 spikar per bräda ----------
  {
    const g = group(root, 3.1, 0.93, -11.7), parts = [];
    const part = build => { const p = new Group(); g.add(p); build(p); p.visible = false; parts.push(p); };
    part(p => B(p, 0.32, 0.03, 0.26, 0xd4a373, 0, 0, 0));
    part(p => { B(p, 0.03, 0.26, 0.26, 0xe9c46a, -0.145, 0.03, 0); B(p, 0.03, 0.26, 0.26, 0xe9c46a, 0.145, 0.03, 0); B(p, 0.26, 0.26, 0.03, 0xe9c46a, 0, 0.03, -0.115); });
    part(p => { B(p, 0.32, 0.26, 0.03, 0xf4a261, 0, 0.03, 0.12); C(p, 0.045, 0.045, 0.01, 0x3d2b1f, 0, 0.16, 0.135, 12).rotation.x = Math.PI / 2; });
    part(p => { const a = B(p, 0.24, 0.025, 0.34, 0xe76f51, -0.09, 0.3, 0); a.rotation.z = 0.6; const b = B(p, 0.24, 0.025, 0.34, 0xe76f51, 0.09, 0.3, 0); b.rotation.z = -0.6; });
    const bird = new Group(); g.add(bird); S(bird, 0.06, 0x4ea8de, 0, 0.45, 0.02, 1.2, 1, 1, 10); S(bird, 0.04, 0x4ea8de, 0.06, 0.5, 0.02, 1, 1, 1, 8); mesh(new BoxGeometry(0.03, 0.015, 0.015), 0xf4a261, 0.11, 0.5, 0.02, bird); bird.visible = false;
    add('birdhouse', 3.4, -10.45, 0.6, {
      intro: '🔨 Vi bygger en fågelholk! Varje bräda behöver 2 spikar. Räkna i 2-steg…', exit: [3.4, -9.6],
      start(s) { s.n = 0; s.hit = -1; parts.forEach(p => { p.visible = false; }); bird.visible = false; },
      update(dt, s, api, t) {
        const P = 0.6, b = Math.floor((t - 0.5) / P), ph = ((t - 0.5) / P) % 1;
        api.stand(3.4, -10.55, Math.PI, s.endT === undefined ? Math.max(0, Math.sin(ph * Math.PI * 2)) * 0.06 : 0);
        if (t > 0.5 && b > s.hit && s.n < 8) {
          s.hit = b; api.sfx.knock(); if (b % 2 === 0) popIn(parts[b / 2]);
          if (b % 2 === 1) { s.n += 2; api.sfx.count(s.n / 2 - 1); api.big(s.n, s.n === 8 ? '4 brädor med 2 spikar = 8 spikar. Fågelholken är klar! 🐦' : '🔨 2 spikar till'); if (s.n === 8) { s.endT = t; popIn(bird); api.sfx.win(); api.burst(3.1, 1.6, -11.7, 40); } }
        }
        grow(parts, dt); grow([bird], dt);
        if (bird.visible) bird.position.y = Math.abs(Math.sin(t * 6)) * 0.03;
        return s.endT !== undefined && t > s.endT + 2.0;
      },
    });
  }

  // ---------- Spelrummet: bowling med 10 käglor ----------
  {
    const PX = 27.3, PZ = -9.6, pins = [], g = group(root, 0, 0, 0);
    for (let row = 0; row < 4; row++) for (let j = 0; j <= row; j++) {
      const p = new Group(); p.position.set(PX + row * 0.34, 0, PZ + (j - row / 2) * 0.34); p.scale.setScalar(1.4); g.add(p);
      C(p, 0.035, 0.055, 0.24, 0xffffff, 0, 0, 0, 10); C(p, 0.037, 0.037, 0.03, 0xe63946, 0, 0.2, 0, 10); S(p, 0.045, 0xffffff, 0, 0.29, 0, 1, 1, 1, 10);
      p.userData.home = p.position.clone(); pins.push(p);
    }
    const ball = group(root, 24.3, 0.14, PZ); S(ball, 0.14, 0x3a0ca3, 0, 0, 0, 1, 1, 1, 16); S(ball, 0.025, 0x111111, 0.05, 0.1, 0.07, 1, 1, 1, 6);
    const knock = (p, f) => { const h = p.userData.home, a = p.userData.a || 0; p.rotation.set(Math.cos(a) * 1.45 * f, 0, -Math.sin(a) * 1.45 * f); p.position.set(h.x + Math.sin(a) * 0.15 * f + 0.1 * f, 0, h.z + Math.cos(a) * 0.15 * f); };
    add('bowling', 23.9, PZ, 0.6, {
      intro: '🎳 Bowling! Hur många käglor står kvar efter varje slag?', exit: [23.9, PZ + 1.0],
      start(s) { s.k = Math.random() < 0.12 ? 10 : 3 + (Math.random() * 6 | 0); pins.forEach(p => { p.userData.down = 0; p.userData.a = Math.random() * 6.28; p.rotation.set(0, 0, 0); p.position.copy(p.userData.home); }); s.roll = 0; },
      update(dt, s, api, t) {
        api.stand(23.9, PZ, Math.PI / 2);
        // Två slag: rulla 0,6–1,8 s och 3,8–5,0 s
        const rolls = s.k === 10 ? [0.6] : [0.6, 3.8];
        rolls.forEach((r0, ri) => {
          const f = (t - r0) / 1.2;
          if (f < 0 || f > 1.6) return;
          ball.visible = true; ball.position.set(lerp(24.3, PX + 1.0, Math.min(1, f)), 0.14, PZ); ball.rotation.z = -f * 20;
          if (f >= 0.8 && s.roll === ri) {
            s.roll++; api.sfx.boing();
            const fall = ri === 0 ? s.k : 10 - s.k, before = ri === 0 ? 10 : 10 - s.k, left = before - fall;
            let c = 0; for (const p of pins) { if (c >= fall) break; if (!p.userData.down) { p.userData.down = t; c++; } }
            api.big(left, `${fall} käglor föll. ${before} − ${fall} = ${left}${left ? ' står kvar!' : ri === 0 ? '. STRIKE! 🎉' : '. Alla föll! 🎉'}`);
            if (!left) { s.endT = t; api.sfx.win(); api.burst(PX + 0.4, 1.0, PZ, 40); }
          }
          if (f > 1.2) ball.position.set(24.3, 0.14, PZ); // nytt klot
        });
        pins.forEach(p => { if (p.userData.down) knock(p, Math.min(1, (t - p.userData.down) / 0.35)); });
        if (s.endT !== undefined && t > s.endT + 2.2) { pins.forEach(p => { p.userData.down = 0; p.rotation.set(0, 0, 0); p.position.copy(p.userData.home); }); ball.position.set(24.3, 0.14, PZ); return true; }
        return false;
      },
    });
  }
}
