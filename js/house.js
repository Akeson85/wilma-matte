// Pandahuset: regler för rum och upplåsning, och laddning av 3D-delen (js/house3d.js).
// Mattedelen är oförändrad. Huset är bara ett annat sätt att välja område.
(function () {
  const OPEN_FROM_START = [1, 2, 3];
  // Medaljer (klarade prov, alla områden) som behövs innan nyckeluppgiften till rummet kan göras.
  const NEED = { 4: 1, 5: 2, 6: 3, 7: 4 };
  const ORDER = [4, 5, 6, 7];

  let mod = null, loading = null;
  const el = () => document.getElementById('house');

  function medals() {
    let n = 0;
    Tasks.AREAS.forEach(a => [0, 1, 2].forEach(l => { if (Store.lv(a.id, l).passed) n++; }));
    return n;
  }

  const H = {
    active: false,
    NEED, medals,
    isOpen(id) { return Store.isTest || OPEN_FROM_START.includes(id) || (Store.s.rooms || []).includes(id); },
    // { open } | { ready } | { why }
    lockState(id) {
      if (H.isOpen(id)) return { open: true };
      const next = ORDER.find(r => !H.isOpen(r));
      if (id !== next) return { why: 'Ett annat rum ska låsas upp först.', first: next };
      const m = medals();
      if (m < NEED[id]) return { why: `Dörren öppnas med en nyckel. För att hitta nyckeln behöver du ${NEED[id]} ${NEED[id] === 1 ? 'medalj' : 'medaljer'} från prov. Du har ${m}.` };
      return { ready: true };
    },
    unlock(id) {
      Store.s.rooms = [...new Set([...(Store.s.rooms || []), id])];
      Store.save();
    },
    enter() {
      H.active = true;
      Store.s.useHouse = true; Store.save();
      H.show();
    },
    exit() {
      H.active = false;
      Store.s.useHouse = false; Store.save();
      H.hide();
      App.go('home');
    },
    show() {
      const box = el();
      box.hidden = false;
      document.body.classList.add('in-house');
      window.scrollTo(0, 0);
      if (mod) return mod.show(box);
      box.innerHTML = '<div class="hloading"><div>🐼</div><p>Pandan går hem…</p></div>';
      loading = loading || import('./house3d.js');
      loading.then(m => { mod = m; if (H.active && !box.hidden) mod.show(box); })
        .catch(err => {
          console.error(err);
          box.innerHTML = '<div class="hloading"><div>😿</div><p>Pandahuset gick inte att öppna på den här enheten.</p><button class="btn primary big" id="hback">Till menyn</button></div>';
          document.getElementById('hback').onclick = () => H.exit();
        });
    },
    hide() {
      const box = el();
      if (mod) mod.hide();
      box.hidden = true;
      document.body.classList.remove('in-house');
    },
    // Från 3D-delen
    practice(id) { H.hide(); App.go('area:' + id); },
    key(id) { H.hide(); App.startKey(id); }
  };
  window.House = H;
})();
