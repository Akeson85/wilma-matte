// Allt sparas lokalt på surfplattan (localStorage). Inget skickas någonstans.
(function () {
  const KEY = 'wm_state_v1';
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const fresh = () => ({
    name: '', pin: null, startDone: false, placement: {}, levels: {}, stars: 0,
    log: [], prizes: ['', '', ''], earned: [], sessions: {}
  });
  let S;
  try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = fresh(); }
  const save = () => { if (S.log.length > 6000) S.log = S.log.slice(-6000); localStorage.setItem(KEY, JSON.stringify(S)); };

  const lv = (area, level) => (S.levels[`${area}-${level}`] = S.levels[`${area}-${level}`] || { practice: 0, best: 0, passed: false, passedAt: null, lastFail: null });

  const api = {
    get s() { return S; },
    today, save, lv,
    logAnswer(t, ok, firstTry, mode) {
      S.log.push({ d: today(), a: t.area, l: t.level, ok, f: firstTry, tag: t.tag, m: mode });
      if (ok) S.stars += firstTry ? 2 : 1;
      S.sessions[today()] = (S.sessions[today()] || 0) + 1;
      save();
    },
    examUnlocked(area, level) {
      const L = lv(area, level);
      if (L.passed) return { ok: true, again: true };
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
    exportData() { return JSON.stringify(S); },
    importData(txt) { S = Object.assign(fresh(), JSON.parse(txt)); save(); },
    reset() { const keep = { pin: S.pin, name: S.name, prizes: S.prizes }; S = Object.assign(fresh(), keep); save(); }
  };
  window.Store = api;
})();
