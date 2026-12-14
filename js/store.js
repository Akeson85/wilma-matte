// Allt sparas lokalt på surfplattan (localStorage). Inget skickas någonstans.
// Flera spelare: varje spelare har egna framsteg. PIN-koden är gemensam.
(function () {
  const META = 'wm_meta_v1';
  const keyFor = id => id === 'p1' ? 'wm_state_v1' : `wm_state_${id}`; // p1 = den ursprungliga spelaren
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fresh = () => ({
    name: '', mascot: '', startDone: false, placement: {}, levels: {}, stars: 0,
    log: [], prizes: ['', '', ''], earned: [], sessions: {}, skills: {}, focus: []
  });
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } };

  // Metadata (med flytt från första versionen, där allt låg i en enda spelare)
  let M = read(META, null);
  if (!M) {
    const old = read('wm_state_v1', {});
    M = { active: 'p1', pin: old.pin || null, profiles: [{ id: 'p1', name: old.name || 'Spelare 1', test: false }] };
    localStorage.setItem(META, JSON.stringify(M));
  }
  const saveMeta = () => localStorage.setItem(META, JSON.stringify(M));
  if (!M.profiles.find(p => p.id === M.active)) M.active = M.profiles[0].id;

  let S;
  function load() { S = Object.assign(fresh(), read(keyFor(M.active), {})); delete S.pin; }
  load();
  const save = () => { if (S.log.length > 6000) S.log = S.log.slice(-6000); localStorage.setItem(keyFor(M.active), JSON.stringify(S)); };

  const lv = (area, level) => (S.levels[`${area}-${level}`] = S.levels[`${area}-${level}`] || { practice: 0, best: 0, passed: false, passedAt: null, lastFail: null });
  const profile = () => M.profiles.find(p => p.id === M.active);

  const api = {
    get s() { return S; },
    get pin() { return M.pin; },
    set pin(v) { M.pin = v; saveMeta(); },
    get profiles() { return M.profiles; },
    get profile() { return profile(); },
    get isTest() { return !!profile().test; },
    today, save, lv,
    switchTo(id) { if (!M.profiles.find(p => p.id === id)) return; M.active = id; saveMeta(); load(); },
    addProfile(name, test) {
      const id = 'p' + Date.now().toString(36);
      M.profiles.push({ id, name: name || 'Ny spelare', test: !!test });
      localStorage.setItem(keyFor(id), JSON.stringify(Object.assign(fresh(), { name: name || '' })));
      saveMeta(); return id;
    },
    updateProfile(id, fields) {
      const p = M.profiles.find(x => x.id === id); if (!p) return;
      Object.assign(p, fields); saveMeta();
      if (id === M.active && fields.name !== undefined) { S.name = fields.name; save(); }
    },
    removeProfile(id) {
      if (M.profiles.length < 2) return false;
      M.profiles = M.profiles.filter(p => p.id !== id);
      localStorage.removeItem(keyFor(id));
      if (M.active === id) { M.active = M.profiles[0].id; load(); }
      saveMeta(); return true;
    },
    logAnswer(t, ok, firstTry, mode, won) {
      S.log.push({ d: today(), a: t.area, l: t.level, ok, f: firstTry, tag: t.tag, ty: t.ty, m: mode });
      if (ok) S.stars += won !== undefined ? won : 2;
      S.sessions[today()] = (S.sessions[today()] || 0) + 1;
      save();
    },
    // Arbetsgång per uppgiftstyp: stage 0 = visa, 1 = tillsammans, 2 = själv
    skill(type) { return (S.skills[type] = S.skills[type] || { stage: 0, ok: 0, miss: 0 }); },
    examUnlocked(area, level) {
      const L = lv(area, level);
      if (L.passed) return { ok: true, again: true };
      if (profile().test) return { ok: true };
      const prevOk = level === 0 || lv(area, level - 1).passed || (S.placement[area] || 0) >= level;
      if (!prevOk) return { ok: false, why: `Klara ${Tasks.LEVELS[level - 1]}-provet först` };
      if (L.practice < 1) return { ok: false, why: 'Öva en runda först' };
      if (L.lastFail === today()) return { ok: false, why: 'Nytt försök i morgon' };
      return { ok: true };
    },
    passExam(area, level) {
      const L = lv(area, level);
      const first = !L.passed;
      L.passed = true; L.passedAt = today();
      if (first) S.earned.push({ area, level, date: today(), given: false });
      save(); return first;
    },
    failExam(area, level) { lv(area, level).lastFail = today(); save(); },
    practiceDone(area, level, score) { const L = lv(area, level); L.practice++; L.best = Math.max(L.best, score); save(); },
    streak() {
      let n = 0; const d = new Date();
      for (;;) {
        const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        if (S.sessions[k]) { n++; d.setDate(d.getDate() - 1); } else if (n === 0 && k === today()) { d.setDate(d.getDate() - 1); } else break;
      }
      return n;
    },
    exportData() { return JSON.stringify({ meta: M, states: Object.fromEntries(M.profiles.map(p => [p.id, read(keyFor(p.id), {})])) }); },
    importData(txt) {
      const d = JSON.parse(txt);
      if (d.meta && d.states) { M = d.meta; Object.entries(d.states).forEach(([id, st]) => localStorage.setItem(keyFor(id), JSON.stringify(st))); saveMeta(); }
      else { S = Object.assign(fresh(), d); delete S.pin; save(); } // kopia från första versionen
      load();
    },
    reset() { const keep = { name: S.name, mascot: S.mascot, prizes: S.prizes }; S = Object.assign(fresh(), keep); save(); }
  };
  window.Store = api;
})();
