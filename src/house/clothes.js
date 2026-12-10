// Kläder till pandan. Vinns med bambu (Store.s.stars räknas upp vid rätt svar) och finns i garderoben.
// En sak per plats: huvud, ögon, hals, rygg.
import { Group, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, SphereGeometry, PlaneGeometry, MeshBasicMaterial, MeshLambertMaterial, DoubleSide } from 'three';
import { B, C, S, mesh } from './kit.js';

export const CLOTHES = [
  { id: 'rosett', at: 20, slot: 'head', icon: '🎀', name: 'Rosett' },
  { id: 'halsduk', at: 50, slot: 'neck', icon: '🧣', name: 'Halsduk' },
  { id: 'sol', at: 90, slot: 'eyes', icon: '🕶️', name: 'Solglasögon' },
  { id: 'krona', at: 140, slot: 'head', icon: '👑', name: 'Krona' },
  { id: 'ryggsack', at: 200, slot: 'back', icon: '🎒', name: 'Ryggsäck' },
  { id: 'mantel', at: 270, slot: 'back', icon: '🦸', name: 'Supermantel' },
  { id: 'hatt', at: 350, slot: 'head', icon: '🎩', name: 'Hög hatt' },
  { id: 'keps', at: 440, slot: 'head', icon: '🧢', name: 'Keps' },
  { id: 'runda', at: 540, slot: 'eyes', icon: '👓', name: 'Runda glasögon' },
  { id: 'fluga', at: 650, slot: 'neck', icon: '🎗️', name: 'Fluga' },
  { id: 'horn', at: 770, slot: 'head', icon: '🦄', name: 'Enhörningshorn' },
  { id: 'vingar', at: 900, slot: 'back', icon: '🪽', name: 'Vingar' },
];
export const SLOT_NAME = { head: 'huvudet', eyes: 'ögonen', neck: 'halsen', back: 'ryggen' };

// a = mått från panda.js (top, eyeY, front, headW, neckY, backZ)
export function buildCloth(id, a) {
  const g = new Group(), hw = a.headW / 2;
  const head = new Group(); head.position.y = a.top; g.add(head);
  switch (id) {
    case 'rosett': S(head, hw * 0.28, 0xff5d8f, -hw * 0.3, 0.02, hw * 0.1, 1, 0.65, 0.5, 10); S(head, hw * 0.28, 0xff5d8f, hw * 0.3, 0.02, hw * 0.1, 1, 0.65, 0.5, 10); S(head, hw * 0.12, 0xe63946, 0, 0.02, hw * 0.12, 1, 1, 1, 8); break;
    case 'krona': {
      C(head, hw * 0.42, hw * 0.42, hw * 0.22, 0xffc300, 0, -0.03, 0, 16);
      for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; mesh(new ConeGeometry(hw * 0.09, hw * 0.22, 4), 0xffc300, Math.cos(t) * hw * 0.38, hw * 0.29, Math.sin(t) * hw * 0.38, head); S(head, hw * 0.05, [0xe63946, 0x4ea8de, 0x52b788][i % 3], Math.cos(t) * hw * 0.43, hw * 0.08, Math.sin(t) * hw * 0.43, 1, 1, 1, 6); }
      break;
    }
    case 'hatt': C(head, hw * 0.7, hw * 0.7, 0.03, 0x222222, 0, -0.04, 0, 18); C(head, hw * 0.42, hw * 0.45, hw * 0.75, 0x222222, 0, -0.03, 0, 16); C(head, hw * 0.455, hw * 0.455, hw * 0.12, 0xe63946, 0, 0.02, 0, 16); break;
    case 'keps': S(head, hw * 0.6, 0x4ea8de, 0, -0.06, 0, 1, 0.55, 1, 14); B(head, hw * 0.9, 0.025, hw * 0.6, 0x4ea8de, 0, -0.06, hw * 0.7); S(head, hw * 0.08, 0xffffff, 0, hw * 0.27, 0, 1, 1, 1, 6); break;
    case 'horn': { const hg = new Group(); hg.position.set(0, -hw * 0.12, hw * 0.55); hg.rotation.x = 0.45; head.add(hg); mesh(new ConeGeometry(hw * 0.17, hw * 0.95, 12), 0xffd6ff, 0, hw * 0.45, 0, hg); for (let i = 0; i < 3; i++) { const r = mesh(new TorusGeometry(hw * (0.15 - i * 0.04), 0.012, 5, 14), 0xb388eb, 0, hw * (0.12 + i * 0.25), 0, hg); r.rotation.x = Math.PI / 2; } break; }
    case 'sol': case 'runda': {
      const eyes = new Group(); eyes.position.set(0, a.eyeY, a.front - 0.02); g.add(eyes);
      const r = hw * 0.26, col = id === 'sol' ? 0x111111 : 0x7f5539;
      [-1, 1].forEach(s => {
        const ring = mesh(new TorusGeometry(r, 0.012, 6, 18), col, s * hw * 0.38, 0, 0, eyes);
        if (id === 'sol') mesh(new CylinderGeometry(r, r, 0.01, 18), 0x222222, s * hw * 0.38, 0, 0, eyes).rotation.x = Math.PI / 2;
        void ring;
      });
      B(eyes, hw * 0.24, 0.02, 0.02, col, 0, 0, 0);
      break;
    }
    case 'halsduk': {
      const n = new Group(); n.position.y = a.neckY; g.add(n);
      const t = mesh(new TorusGeometry(hw * 0.62, hw * 0.12, 8, 20), 0xe63946, 0, 0, 0, n); t.rotation.x = Math.PI / 2;
      B(n, hw * 0.22, hw * 0.7, 0.04, 0xe63946, hw * 0.25, -hw * 0.75, hw * 0.55); B(n, hw * 0.22, 0.03, 0.045, 0xffffff, hw * 0.25, -hw * 0.5, hw * 0.55);
      break;
    }
    case 'fluga': { const n = new Group(); n.position.set(0, a.neckY - 0.02, a.front * 0.75); g.add(n); [-1, 1].forEach(s => { const w = mesh(new ConeGeometry(hw * 0.16, hw * 0.3, 4), 0x2a9d8f, s * hw * 0.15, 0, 0, n); w.rotation.z = s * Math.PI / 2; }); S(n, hw * 0.07, 0x264653, 0, 0, 0.01, 1, 1, 1, 6); break; }
    case 'ryggsack': { const bk = new Group(); bk.position.set(0, a.neckY - hw * 0.55, a.backZ); g.add(bk); B(bk, hw * 0.8, hw * 0.9, hw * 0.35, 0xf4a261, 0, -hw * 0.45, -hw * 0.15); B(bk, hw * 0.6, hw * 0.3, hw * 0.1, 0xe76f51, 0, -hw * 0.35, -hw * 0.37); break; }
    case 'mantel': {
      const bk = new Group(); bk.position.set(0, a.neckY, a.backZ - 0.05); g.add(bk); bk.userData.cape = true;
      mesh(new PlaneGeometry(hw * 1.4, a.neckY * 0.9), new MeshLambertMaterial({ color: 0xe63946, side: DoubleSide }), 0, -a.neckY * 0.45, 0, bk);
      S(bk, hw * 0.1, 0xffc300, -hw * 0.5, 0, hw * 0.2, 1, 1, 0.5, 8); S(bk, hw * 0.1, 0xffc300, hw * 0.5, 0, hw * 0.2, 1, 1, 0.5, 8);
      break;
    }
    case 'vingar': {
      const bk = new Group(); bk.position.set(0, a.neckY - hw * 0.25, a.backZ - 0.03); g.add(bk);
      const m = new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide, transparent: true, opacity: 0.9 });
      [-1, 1].forEach(s => { const w = new Group(); w.position.x = s * hw * 0.15; bk.add(w); const p = mesh(new SphereGeometry(hw * 0.55, 10, 8), m, s * hw * 0.5, hw * 0.2, -0.05, w); p.scale.set(1, 0.6, 0.12); w.userData.wing = s; });
      break;
    }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
export function animateClothes(g, t, k) {
  g.traverse(o => {
    if (o.userData.wing) o.rotation.y = o.userData.wing * (0.25 + Math.sin(t * 6) * 0.25);
    if (o.userData.cape) o.rotation.x = 0.3 + k * 0.5 + Math.sin(t * 7) * 0.05 * (0.3 + k);
  });
}
