// Appens skärmar: start, område, övning/prov/startkoll, resultat, förälder, utskrifter.
(function () {
  const $ = s => document.querySelector(s);
  const app = () => $('#app');
  const A = Tasks.AREAS, LV = Tasks.LEVELS;
  const MEDAL = ['🥉', '🥈', '🥇'];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kidName = () => Store.profile.name ? esc(Store.profile.name) : 'kompis';

  // ---------- Mix ----------
  // Pandan (heter Mix tills barnet döper om den i föräldravyn)
  const mascot = () => Store.s.mascot ? esc(Store.s.mascot) : 'Mix';
  const nm = txt => String(txt).replace(/\bMix\b/g, mascot());
  function mix(mood = 'happy', size = 120) {
    const mouth = { happy: 'M50,84 Q60,92 70,84', oops: 'M52,90 Q60,84 68,90', think: 'M53,88 L67,88', party: 'M47,82 Q60,100 73,82' }[mood];
    const pupil = mood === 'think' ? [-2, -4] : [0, 0];
    const brows = mood === 'oops' ? '<path d="M30,40 l14,6 M90,40 l-14,6" stroke="#1b1b1b" stroke-width="3" stroke-linecap="round"/>' : '';
    return `<svg class="mix mix-${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-label="${mascot()}">
      <circle cx="24" cy="28" r="17" fill="#1b1b1b"/><circle cx="96" cy="28" r="17" fill="#1b1b1b"/>
      <circle cx="24" cy="28" r="8" fill="#555"/><circle cx="96" cy="28" r="8" fill="#555"/>
      <ellipse cx="60" cy="66" rx="50" ry="46" fill="#fff" stroke="#1b1b1b" stroke-width="3"/>
      <ellipse cx="40" cy="58" rx="13" ry="17" transform="rotate(-25 40 58)" fill="#1b1b1b"/>
      <ellipse cx="80" cy="58" rx="13" ry="17" transform="rotate(25 80 58)" fill="#1b1b1b"/>
      <circle cx="${42 + pupil[0]}" cy="${58 + pupil[1]}" r="6" fill="#fff"/><circle cx="${78 + pupil[0]}" cy="${58 + pupil[1]}" r="6" fill="#fff"/>
      <circle cx="${43 + pupil[0]}" cy="${59 + pupil[1]}" r="3" fill="#1b1b1b"/><circle cx="${79 + pupil[0]}" cy="${59 + pupil[1]}" r="3" fill="#1b1b1b"/>
      ${brows}
      <ellipse cx="60" cy="76" rx="7" ry="5" fill="#1b1b1b"/>
      <path d="M60,80 L60,84" stroke="#1b1b1b" stroke-width="3"/>
      <path d="${mouth}" stroke="#1b1b1b" stroke-width="3.5" fill="${mood === 'party' ? '#ff8fab' : 'none'}" stroke-linecap="round"/>
      <ellipse cx="28" cy="80" rx="7" ry="4" fill="#ff8fab" opacity=".75"/><ellipse cx="92" cy="80" rx="7" ry="4" fill="#ff8fab" opacity=".75"/>
      ${mood === 'party' ? '<g transform="translate(92 6) rotate(20)"><rect x="0" y="0" width="6" height="30" rx="3" fill="#52b788"/><path d="M3,6 q12,-6 16,2 q-10,2 -16,0z M3,16 q-12,-6 -16,2 q10,2 16,0z" fill="#40916c"/></g>' : ''}
    </svg>`;
  }
  const PRAISE = ['Snyggt!', 'Rätt!', 'Toppen!', 'Wow!', 'Du tänkte smart!', 'Klockrent!', 'Bra jobbat!'];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function topbar(back) {
    return `<div class="topbar">${back ? `<button class="btn ghost" data-go="${back}">← Tillbaka</button>` : '<span></span>'}
      <span class="stars">🎋 ${Store.s.stars}</span></div>`;
  }

  // ---------- Start ----------
  function home() {
    const st = Store.streak();
    app().innerHTML = `
      <div class="home">
        <div class="hero">${mix('happy', 130)}
          <div class="bubble"><h1>Hej ${kidName()}!</h1><p class="hint">Jag är ${mascot()} 🐼 och jag älskar bambu och matte!</p><p>${Store.s.startDone ? 'Vilket område vill du träna i dag?' : 'Ska vi börja med en startkoll? Då vet jag var du ska börja.'}</p></div>
        </div>
        ${Store.isTest ? '<div class="testbar">🧪 Testläge: alla prov är upplåsta, och inget påverkar de andra spelarna.</div>' : ''}
        <div class="statrow"><button class="pill player" data-go="players">👤 ${kidName()} · byt spelare</button><span class="pill">🎋 ${Store.s.stars} bambu</span><span class="pill">🔥 ${st} ${st === 1 ? 'dag' : 'dagar'} i rad</span><span class="pill">🏅 ${Store.s.earned.length} av 21 prov</span></div>
        ${Store.s.startDone ? '' : '<button class="btn big primary" data-start>🚀 Gör startkollen</button>'}
        <button class="btn big house" data-house>🏠 Gå in i pandahuset</button>
        ${focusList().length ? `<div class="focusrow"><b>⭐ Träna extra:</b>${focusList().map(f => { const [ar, ty, l] = f.split('.'); const t = Tasks.typeOf(+ar, ty); return t ? `<button class="pill fbtn" data-practice="${ar}-${l}-${ty}">${MEDAL[l]} ${t.icon} ${t.name}</button>` : ''; }).join('')}</div>` : ''}
        <div class="areas">
          ${A.map(a => `<button class="area" style="--c:${a.color}" data-area="${a.id}">
            <span class="aicon">${a.icon}</span><span class="aname">${a.name}</span>
            <span class="medals">${[0, 1, 2].map(l => `<span class="${Store.lv(a.id, l).passed ? '' : 'dim'}">${MEDAL[l]}</span>`).join('')}</span>
          </button>`).join('')}
        </div>
        <div class="footer">
          ${Store.s.startDone ? '<button class="btn ghost" data-start>Gör om startkollen</button>' : ''}
          <button class="btn ghost" data-go="print">🖨️ Utskrifter</button>
          <button class="btn ghost" data-go="parent">🔒 Förälder</button>
        </div>
      </div>`;
    bind();
  }

  const LEVEL_DESC = {
    1: ['Tal till 20, tiokamrater', 'Tiotal och ental till 100', 'Hundratal till 1000'],
    2: ['Plus och minus till 20', 'Hoppa via 10, hela tiotal', 'Tvåsiffriga tal, rimlighet'],
    3: ['Dubbelt, hälften, hopp', 'Rutnät, 2-, 5-, 10-hopp, dela lika', 'Åt båda hållen, textuppgifter'],
    4: ['Halvor och lika delar', '1/2, 1/3, 1/4 av helhet och antal', 'Jämföra bråk'],
    5: ['= betyder lika mycket', 'Tomma rutan, talmönster', 'Regler och robotinstruktioner'],
    6: ['Former, längst och kortast', 'Hel och halv, cm, veckodagar', 'Kvart i/över, minuter, enheter'],
    7: ['Streck och räkna', 'Läsa stapeldiagram', 'Säkert, möjligt, omöjligt, totalt']
  };

  function area(id) {
    const a = A.find(x => x.id === id);
    const rec = Store.s.placement[id];
    app().innerHTML = `${topbar('home')}
      <h2 class="title" style="color:${a.color}">${a.icon} ${a.name}</h2>
      <div class="levels">
        ${[0, 1, 2].map(l => { const L = Store.lv(id, l), ex = Store.examUnlocked(id, l); return `
          <div class="level ${L.passed ? 'done' : ''}">
            <div class="lhead"><span class="medal ${L.passed ? '' : 'dim'}">${MEDAL[l]}</span><b>${LV[l]}</b>${rec === l && !L.passed ? '<span class="tag">Börja här</span>' : ''}</div>
            <p>${LEVEL_DESC[id][l]}</p>
            <button class="btn primary" data-go="types:${id}-${l}">Öva</button>
            <button class="btn ${ex.ok ? 'gold' : 'locked'}" ${ex.ok ? `data-exam="${id}-${l}"` : 'disabled'}>🏆 ${L.passed ? 'Gör provet igen' : 'Prov'}</button>
            ${ex.ok ? '' : `<small>${ex.why}</small>`}
          </div>`; }).join('')}
      </div>`;
    bind();
  }

  // ---------- Välj uppgiftstyp ----------
  // Blandat (som förut) eller en enda typ, t.ex. "Vad fattas?". Föräldern kan stjärnmärka typer i föräldravyn.
  const focusList = () => (Store.s.focus = Store.s.focus || []);
  const isFocus = (ar, l, ty) => focusList().includes(`${ar}.${ty}.${l}`);
  function types(ar, l) {
    const a = A.find(x => x.id === ar);
    const list = Tasks.typesAt(ar, l).slice().sort((x, y) => isFocus(ar, l, y.id) - isFocus(ar, l, x.id));
    app().innerHTML = `${topbar('area:' + ar)}
      <h2 class="title" style="color:${a.color}">${MEDAL[l]} ${a.icon} ${a.name}</h2>
      <p class="center hint">Vad vill du träna på?</p>
      <div class="types" style="--c:${a.color}">
        <button class="ttile mixed" data-practice="${ar}-${l}"><span class="ticon">🎲</span><span class="tname">Blandat</span><span class="tex">Lite av allt</span></button>
        ${list.map(t => `<button class="ttile ${isFocus(ar, l, t.id) ? 'focus' : ''}" data-practice="${ar}-${l}-${t.id}">
          ${isFocus(ar, l, t.id) ? '<span class="tbadge">⭐ Träna extra</span>' : t.star ? '<span class="tbadge soft">👩‍🏫 Fröken tipsar</span>' : ''}
          <span class="ticon">${t.icon}</span><span class="tname">${t.name}</span>${t.ex[l] ? `<span class="tex">${t.ex[l]}</span>` : ''}</button>`).join('')}
      </div>`;
    bind();
  }
  const typeName = (ar, ty) => { const t = ty && Tasks.typeOf(ar, ty); return t ? `${t.icon} ${t.name}` : ''; };

  // ---------- Spela ----------
  let P = null; // aktuell session
  function startSession(mode, tasks, area, level, type) {
    P = { mode, tasks, i: 0, area, level, type: type || '', attempt: 1, correct: 0, wrong: [], input: '', firstTryOk: 0, part: 0,
      scaf: mode === 'practice' || mode === 'key', stage: null, shown: false };
    renderTask();
  }

  function renderTask() {
    document.body.classList.add('playing');
    const t = P.tasks[P.i];
    // Arbetsgång: visa (animation direkt) -> tillsammans (mellanled med hjälp) -> själv
    if (P.stage === null) {
      P.stage = P.scaf && t.type && t.steps.length ? Store.skill(t.type).stage : 2;
    }
    // Visa-läget: ett annat tal av samma typ som exempel. "Hur gör jag?" visar hennes eget tal.
    const ex = P.stage === 0 && t.gi !== undefined ? (P.example = P.example || Tasks.example(t)) : null;
    const st = helpStep(t);
    const showVis = P.shown && st.visual;
    const parthint = t.parts ? (P.stage < 2 || P.shown ? `<div class="sub parthint">👉 ${t.parts[P.part].hint}</div>` : `<div class="sub parthint">${t.parts.length > 1 ? '💪 Skriv mellanleden själv' : t.sub || ''}</div>`) : '';
    const title = P.mode === 'exam' ? `🏆 ${LV[P.level]}-prov` : P.mode === 'start' ? '🚀 Startkoll' : P.mode === 'key' ? '🔑 Nyckeluppgift' : `Öva ${LV[P.level]}${P.type ? ` · ${typeName(P.area, P.type)}` : ''}`;
    const dots = P.tasks.map((_, k) => `<span class="dot ${k < P.i ? 'past' : k === P.i ? 'now' : ''}"></span>`).join('');
    app().innerHTML = `${topbar(P.mode === 'start' || P.mode === 'key' ? 'home' : 'area:' + P.area)}
      <div class="play">
        <div class="phead"><b>${title}</b>${Speak.ok ? '<button class="speakbtn" id="speakbtn" aria-label="Läs upp frågan">🔊 Läs upp</button>' : ''}<div class="dots">${dots}</div></div>
        <div class="qcol">
          ${P.scaf && t.steps.length ? `<div class="stagebadge s${P.stage}">${STAGE[P.stage]}</div>` : ''}
          ${t.kind === 'strategi' ? '<div class="tag big">💭 Hur kan man tänka?</div>' : ''}
          ${t.parts ? eqHtml(t) : `<div class="prompt">${t.prompt}</div>`}
          ${t.parts ? parthint : t.sub ? `<div class="sub">${t.sub}</div>` : ''}
          ${showVis ? `<div class="visual" id="mainvis">${st.visual}</div>` : t.visual ? `<div class="visual">${t.visual}</div>` : ''}
          ${P.mode !== 'exam' && P.mode !== 'start' && !P.shown && t.steps.length ? `<button class="btn ghost howbtn ${P.stage === 1 ? 'pulse' : ''}" id="howbtn">💡 Hur gör jag?</button>` : ''}
          <div id="hintbox">${P.shown ? helpCard(st) : ex ? `<div class="card soft hint-steps exrow">${mix('think', 36)}<div><b>Kom ihåg exemplet!</b> <button class="btn ghost" id="exagain">👀 Visa exemplet igen</button></div></div>` : P.stage === 1 && !t.parts ? togetherTip(t) : ''}</div>
        </div>
        <div class="answer ${t.choices ? 'has-choices' : 'has-keypad'}">${t.choices ? choicesHtml(t) : keypadHtml()}</div>
      </div>
      <div id="feedback"></div>`;
    bindAnswer(t);
    // Talsyntes: 🔊 läser frågan. Automatisk uppläsning kan slås på i föräldravyn.
    const sayQ = () => Speak.say(t.parts && P.stage < 2 ? `${t.prompt}. ${t.parts[P.part].hint}` : `${t.prompt}. ${t.sub || ''}`);
    const sb = $('#speakbtn'); if (sb) sb.onclick = sayQ;
    if (Store.s.tts && !(P.stage === 0 && P.example && !P.exShown) && P.saidFor !== P.i + '.' + P.part) { P.saidFor = P.i + '.' + P.part; setTimeout(sayQ, 250); }
    app().querySelectorAll('.hint-steps').forEach(c => addSay(c));
    // Animationen spelas bara första gången, sedan står bilden still (t.ex. när nästa ruta fylls i)
    if (P.played) app().querySelectorAll('#mainvis, #hintbox .visual').forEach(v => {
      v.classList.add('still'); const g = v.querySelector('svg'); if (g && g.pauseAnimations) { g.pauseAnimations(); g.setCurrentTime(60); }
    });
    if (P.shown) P.played = true;
    if (ex) { const ea = $('#exagain'); if (ea) ea.onclick = () => openExample(ex); if (!P.exShown) { P.exShown = true; openExample(ex); } }
    bindReplay(app());
  }
  // Liten 🔊 i ett kort som läser kortets text
  function addSay(card) {
    if (!Speak.ok || card.querySelector('.saybtn')) return;
    const b = document.createElement('button'); b.className = 'saybtn'; b.textContent = '🔊'; b.setAttribute('aria-label', 'Läs upp');
    b.onclick = () => { const c = card.cloneNode(true); c.querySelectorAll('svg,button').forEach(x => x.remove()); Speak.say(c.innerHTML); };
    card.appendChild(b);
  }
  const STAGE = ['👀 Titta först', '🤝 Vi gör tillsammans', '💪 Själv'];
  const helpStep = t => t.steps.find(x => x.visual) || t.steps[0] || {};
  // Visa-läget: ett annat tal av samma typ visas som exempel i en stor ruta, sedan provar hon själv
  function openExample(ex) {
    const st = helpStep(ex), last = ex.steps[ex.steps.length - 1];
    const text = last && last !== st && ex.steps.length > 1 ? `${st.text} ${last.text}` : st.text;
    const fb = $('#feedback');
    fb.innerHTML = `<div class="card example">${mix('happy', 70)}<div><h3>👀 Titta först! Så här gör man</h3>
      <p class="exq"><b>Exempel:</b> ${ex.eq && ex.parts.length > 1 ? ex.eq[0] : ex.prompt}</p>
      ${st.visual ? `<div class="visual replayable">${st.visual}</div><button class="btn ghost replay">▶ Visa igen</button>` : ''}
      <p>${text}</p><button class="btn primary big" id="extry">💪 Nu provar jag!</button></div></div>`;
    bindReplay(fb); addSay(fb.querySelector('.card'));
    if (Store.s.tts) Speak.say(`Titta först. Exempel: ${ex.eq && ex.parts.length > 1 ? ex.eq[0] : ex.prompt}. ${text}`);
    $('#extry').onclick = () => { fb.innerHTML = ''; Speak.stop(); const sb = $('#speakbtn'); if (Store.s.tts && sb) sb.click(); };
  }
  function helpCard(st) {
    const head = '';
    return st.visual ? `<div class="card soft hint-steps">${mix('think', 44)}<div>${head}${st.text} <button class="btn ghost replay" data-target="#mainvis">▶ Visa igen</button></div></div>`
      : `<div class="card soft hint-steps">${mix('think', 44)}<div>${head}${st.text || ''}</div></div>`;
  }
  // Tillsammans utan rutor: visa första tankesteget, om det inte avslöjar svaret
  function togetherTip(t) {
    const txt = (t.steps[0] || {}).text || '';
    if (!txt || new RegExp('(^|[^0-9])' + String(t.answer).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^0-9]|$)').test(txt.replace(/<[^>]+>/g, ''))) return '';
    return `<div class="card soft hint-steps together">${mix('happy', 40)}<div><b>Tänk så här:</b> ${txt}</div></div>`;
  }
  // Uppgift med mellanled: 45 + 27 = [60] + [12] = [72], en ruta i taget
  const eqHtml = t => `<div class="prompt eq">${t.eq.map(x => typeof x === 'number'
    ? (x < P.part ? `<span class="ebox done">${t.parts[x].answer}</span>` : x === P.part ? '<span class="ebox now">?</span>' : '<span class="ebox"></span>')
    : `<span>${x}</span>`).join(' ')}</div>`;
  const choicesHtml = t => `<div class="choices">${t.choices.map(c => `<button class="btn choice" data-choice="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  const keypadHtml = () => `<div class="display" id="disp">${P.input || '&nbsp;'}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-key="${n}">${n}</button>`).join('')}
      <button class="key" data-key="back">⌫</button><button class="key" data-key="0">0</button><button class="key ok" data-key="ok">OK</button></div>`;

  function bindAnswer(t) {
    const hb = $('#howbtn');
    if (hb) hb.onclick = () => {
      // Hjälp kostar inget: alltid 2 bambu. Animationen spelas stort i uppgiftens egen bild.
      P.hinted = true; P.shown = true; P.played = false;
      const keep = P.attempt; renderTask(); P.attempt = keep;
    };
    app().querySelectorAll('[data-choice]').forEach(b => b.onclick = () => check(t, b.dataset.choice));
    app().querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
      const k = b.dataset.key;
      if (k === 'back') P.input = P.input.slice(0, -1);
      else if (k === 'ok') { if (P.input !== '') check(t, P.input); return; }
      else if (P.input.length < 4) P.input += k;
      $('#disp').innerHTML = P.input || '&nbsp;';
    });
    bind();
  }

  // "Visa igen": lägg in bilden på nytt så att animationen börjar om
  function bindReplay(root) {
    root.querySelectorAll('.replay').forEach(b => b.onclick = () => {
      const v = b.dataset.target ? $(b.dataset.target) : b.previousElementSibling; if (!v) return;
      const html = v.innerHTML; v.innerHTML = ''; v.classList.remove('still'); requestAnimationFrame(() => { v.innerHTML = html; });
    });
  }

  function lockAnswer() { app().querySelectorAll('.answer button').forEach(b => b.disabled = true); }

  function check(t, given) {
    const target = t.parts ? String(t.parts[P.part].answer) : t.answer;
    const ok = String(given).trim() === target;
    if (ok && t.parts && P.part < t.parts.length - 1) {
      // Rätt mellanled: fyll i rutan och gå vidare till nästa
      P.part++; P.input = '';
      const keep = P.attempt, hinted = P.hinted; renderTask(); P.attempt = keep; P.hinted = hinted;
      const done = app().querySelectorAll('.ebox.done'); const last = done[done.length - 1]; if (last) last.classList.add('justdone');
      return;
    }
    if (P.hinted && P.attempt === 1) P.attempt = 1.5; // räknas inte som "helt själv" i statistiken
    lockAnswer();
    const fb = $('#feedback');
    if (ok) {
      if (P.attempt === 1) P.firstTryOk++;
      P.correct++;
      // Alltid 2 bambu. Bonus när hon klarar ett tal helt själv (själv-läget, första försöket, utan hjälp).
      const bonus = P.scaf && P.stage === 2 && P.attempt === 1 && !P.hinted ? 1 : 0;
      Store.logAnswer(t, true, P.attempt === 1, P.mode, 2 + bonus);
      skillResult(t, true);
      fb.innerHTML = `<div class="card good celebrate">${mix('party', 110)}<div><div class="praise">${pick(PRAISE)}</div>
        <div class="won">+2 🎋🎋${bonus ? ' <span class="bonus">+1 bonus! 💪 Helt själv</span>' : ''}</div><p>${mascot()} har nu <b>${Store.s.stars}</b> bambu!</p></div></div>`;
      const burst = document.createElement('div'); burst.className = 'burst';
      for (let i = 0; i < 14; i++) { const e = document.createElement('span'); e.textContent = pick(['🎋', '✨', '⭐', '🐼']); e.style.setProperty('--a', (i / 14 * 360) + 'deg'); burst.appendChild(e); }
      fb.appendChild(burst);
      setTimeout(next, 1800);
      return;
    }
    // Fel svar
    if (P.mode === 'start') {
      Store.logAnswer(t, false, true, P.mode); P.wrong.push(t);
      fb.innerHTML = `<div class="card soft">${mix('think', 70)}<p>Bra försökt! Den tränar vi på sen.</p></div>`;
      setTimeout(next, 1200); return;
    }
    if (P.mode === 'exam') {
      Store.logAnswer(t, false, true, P.mode); P.wrong.push(t);
      fb.innerHTML = `<div class="card soft">${mix('oops', 70)}<p>Oj! Den tittar vi på efter provet.</p></div>`;
      setTimeout(next, 1300); return;
    }
    skillResult(t, false);
    if (P.attempt < 2) {
      Store.logAnswer(t, false, true, P.mode);
      P.attempt = 2; P.input = '';
      const sv = (t.steps.find(x => x.visual) || {}).visual;
      fb.innerHTML = `<div class="card scene">${mix('oops', 100)}<div><h3>Hoppsan!</h3><p>${nm(t.scene)}</p>
        ${sv ? `<div class="visual small replayable">${sv}</div><button class="btn ghost replay">▶ Visa igen</button>` : ''}
        <div><button class="btn primary big" id="retry">Försök igen</button></div></div></div>`;
      bindReplay(fb); addSay(fb.querySelector('.card'));
      if (Store.s.tts) Speak.say(nm(t.scene));
      $('#retry').onclick = () => { const keepAttempt = P.attempt; renderTask(); P.attempt = keepAttempt; };
      return;
    }
    if (P.attempt === 2) {
      Store.logAnswer(t, false, false, P.mode);
      P.attempt = 3; P.input = '';
      showSteps(t, 0);
      return;
    }
    // Tredje fel: visa svaret och lägg till en liknande uppgift
    Store.logAnswer(t, false, false, P.mode);
    P.wrong.push(t);
    fb.innerHTML = `<div class="card scene">${mix('think', 80)}<div><p>Svaret är <b>${esc(target)}</b>${t.parts ? ` (${t.steps[t.steps.length - 1].text})` : ''}. Vi tar en liknande uppgift lite senare!</p>
      <button class="btn primary" id="cont">Fortsätt</button></div></div>`;
    P.tasks.push(Tasks.make(t.area, t.level, t.pick));
    $('#cont').onclick = next;
  }

  function showSteps(t, k) {
    const st = t.steps;
    const fb = $('#feedback');
    const shown = st.slice(0, k + 1).map((s, i) => `<li>${s.text}${s.visual ? `<div class="visual small">${s.visual}</div>` : ''}</li>`).join('');
    const last = k >= st.length - 1;
    fb.innerHTML = `<div class="card steps">${mix('think', 80)}<div><h3>Vi gör det tillsammans, steg för steg</h3><ol>${shown}</ol>
      <button class="btn primary" id="stepbtn">${last ? 'Nu skriver jag svaret!' : 'Nästa steg →'}</button></div></div>`;
    addSay(fb.querySelector('.card'));
    $('#stepbtn').onclick = () => {
      if (!last) return showSteps(t, k + 1);
      const keep = P.attempt; renderTask(); P.attempt = keep;
      $('#hintbox').innerHTML = `<div class="card soft hint-steps"><ol class="mini">${st.map(s => `<li>${s.text}</li>`).join('')}</ol></div>`;
    };
  }

  // Uppdatera arbetsgången för uppgiftstypen. 2 fel i rad = ett steg tillbaka.
  function skillResult(t, ok) {
    if (!P.scaf || !t.type || !t.steps.length) return;
    const sk = Store.skill(t.type);
    if (ok) {
      if (P.counted) return; P.counted = true;
      sk.miss = 0;
      const clean = P.attempt === 1;
      if (sk.stage === 0) { sk.stage = 1; sk.ok = 0; sk.clean = 0; }
      else if (sk.stage === 1) { sk.ok++; if (clean) sk.clean = (sk.clean || 0) + 1; if (sk.clean >= 2 || sk.ok >= 3) sk.stage = 2; }
    } else {
      sk.miss++;
      if (sk.miss >= 2) { sk.stage = Math.max(0, sk.stage - 1); sk.ok = 0; sk.clean = 0; sk.miss = 0; }
    }
    Store.save();
  }

  function next() {
    Speak.stop();
    P.i++; P.attempt = 1; P.input = ''; P.hinted = false; P.part = 0; P.stage = null; P.shown = false; P.played = false; P.counted = false; P.example = null; P.exShown = false;
    if (P.i < P.tasks.length) renderTask(); else finish();
  }

  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    for (let i = 0; i < 40; i++) { const s = document.createElement('span'); s.textContent = pick(['🐼', '🎋', '⭐', '✨', '💚', '🎉']); s.style.left = Math.random() * 100 + 'vw'; s.style.animationDelay = Math.random() * .8 + 's'; box.appendChild(s); }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3500);
  }

  function finish() {
    document.body.classList.remove('playing');
    const { mode, area: ar, level } = P;
    if (mode === 'start') return finishStart();
    if (mode === 'key') {
      House.unlock(ar);
      const a = A.find(x => x.id === ar);
      app().innerHTML = `${topbar('home')}<div class="result">${mix('party', 140)}<h2>Du hittade nyckeln! 🔑</h2>
        <p class="big">Nu är rummet för ${a.icon} ${a.name} öppet i pandahuset.</p>
        <button class="btn primary big" data-go="home">🏠 Gå dit</button></div>`;
      confetti(); return bind();
    }
    if (mode === 'practice') {
      const base = 10;
      const score = P.firstTryOk;
      Store.practiceDone(ar, level, score);
      const ex = Store.examUnlocked(ar, level);
      app().innerHTML = `${topbar('area:' + ar)}<div class="result">${mix('party', 140)}
        <h2>Bra kämpat!</h2><p class="big">${score} av ${base} rätt på första försöket</p>
        ${ex.ok && !Store.lv(ar, level).passed ? `<p>Du kan göra ${LV[level]}-provet nu om du vill!</p><button class="btn gold big" data-exam="${ar}-${level}">🏆 Gör provet</button>` : ''}
        <button class="btn primary big" data-practice="${ar}-${level}${P.type ? '-' + P.type : ''}">Öva igen${P.type ? ` (${typeName(ar, P.type)})` : ''}</button>
        <button class="btn ghost" data-go="types:${ar}-${level}">Välj annat att träna</button>
        <button class="btn ghost" data-go="home">Till start</button></div>`;
      if (score >= 8) confetti();
      return bind();
    }
    // Prov
    const pass = P.correct >= 8;
    let html;
    if (pass) {
      const first = Store.passExam(ar, level);
      const prize = Store.s.prizes[level];
      html = `<div class="result">${mix('party', 150)}<h2>Du klarade ${LV[level]}-provet! ${MEDAL[level]}</h2>
        <p class="big">${P.correct} av ${P.tasks.length} rätt</p>
        ${first ? `<div class="prize"><h3>🎁 Du har vunnit ett pris!</h3><p>${prize ? esc(prize) : 'Visa för pappa så bestämmer ni priset tillsammans!'}</p></div>` : ''}`;
      confetti();
    } else {
      Store.failExam(ar, level);
      html = `<div class="result">${mix('think', 140)}<h2>Nästan!</h2><p class="big">${P.correct} av ${P.tasks.length} rätt. Det behövs 8.</p>
        <p>Öva lite till på det som var svårt, så provar vi igen i morgon. Du fixar det!</p>`;
    }
    if (P.wrong.length) html += `<div class="review"><h3>Det här tittar vi på</h3>${P.wrong.map(t => `<div class="card scene small">${mix('oops', 50)}<div><p><b>${t.prompt}</b> Svar: ${esc(t.answer)}</p><p>${nm(t.scene)}</p></div></div>`).join('')}</div>`;
    html += `<button class="btn primary big" data-practice="${ar}-${level}">Öva</button><button class="btn ghost" data-go="home">Till start</button></div>`;
    app().innerHTML = topbar('area:' + ar) + html;
    bind();
  }

  function finishStart() {
    // Per område: båda rätt -> Silver, Brons rätt -> Brons klar-ish (börja Silver övning, prov Brons), annars Brons.
    const res = {};
    A.forEach(a => {
      const mine = P.tasks.filter(t => t.area === a.id);
      const okB = !P.wrong.includes(mine[0]), okS = !P.wrong.includes(mine[1]);
      res[a.id] = okB && okS ? 1 : 0;
    });
    Store.s.placement = res; Store.s.startDone = true; Store.save();
    app().innerHTML = `${topbar('home')}<div class="result">${mix('party', 130)}<h2>Startkollen är klar!</h2>
      <p>${P.correct} av ${P.tasks.length} rätt. Så här börjar vi:</p>
      <div class="placement">${A.map(a => `<div class="prow"><span>${a.icon} ${a.name}</span><b>${LV[res[a.id]]}</b></div>`).join('')}</div>
      ${Object.values(res).some(v => v === 1) ? `<p class="hint">Där det står ${LV[1]} får du göra ${LV[1]}-provet direkt efter en övningsrunda.</p>` : ''}
      <button class="btn primary big" data-go="home">Nu kör vi!</button></div>`;
    confetti(); bind();
  }

  // ---------- Spelare ----------
  function players() {
    app().innerHTML = `${topbar('home')}<div class="parent"><h2>👤 Vem spelar?</h2>
      <div class="players">${Store.profiles.map(p => `<button class="area playerbtn ${p.id === Store.profile.id ? 'on' : ''}" data-player="${p.id}">
        <span class="aicon">${p.test ? '🧪' : '🐼'}</span><span class="aname">${esc(p.name)}</span>${p.test ? '<small>Testläge</small>' : ''}</button>`).join('')}</div>
      <p class="hint">Nya spelare läggs till under 🔒 Förälder → Spelare.</p></div>`;
    app().querySelectorAll('[data-player]').forEach(b => b.onclick = () => { Store.switchTo(b.dataset.player); parentOk = false; home(); });
    bind();
  }

  // ---------- Förälder ----------
  let parentOk = false;
  function parentGate() {
    if (parentOk) return parent();
    const setting = !Store.pin;
    let code = '';
    app().innerHTML = `${topbar('home')}<div class="gate"><h2>🔒 Föräldravy</h2><p>${setting ? 'Välj en PIN-kod med 4 siffror.' : 'Skriv PIN-koden.'}</p>
      <div class="display" id="disp">&nbsp;</div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-k="${n}">${n}</button>`).join('')}
      <button class="key" data-k="back">⌫</button><button class="key" data-k="0">0</button><button class="key ok" data-k="ok">OK</button></div><p id="gmsg" class="hint"></p></div>`;
    app().querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'back') code = code.slice(0, -1);
      else if (k === 'ok') {
        if (code.length !== 4) { $('#gmsg').textContent = '4 siffror, tack.'; return; }
        if (setting) { Store.pin = code; parentOk = true; return parent(); }
        if (code === Store.pin) { parentOk = true; return parent(); }
        $('#gmsg').textContent = 'Fel kod.'; code = '';
      } else if (code.length < 4) code += k;
      $('#disp').textContent = '•'.repeat(code.length) || ' ';
    });
    bind();
  }

  function parent(tab = 'overview') {
    const s = Store.s, log = s.log;
    const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return [k, log.filter(x => x.d === k).length, d]; });
    const maxD = Math.max(10, ...days.map(d => d[1]));
    const since = new Date(); since.setDate(since.getDate() - 30);
    const sinceK = `${since.getFullYear()}-${String(since.getMonth() + 1).padStart(2, '0')}-${String(since.getDate()).padStart(2, '0')}`;
    const recent = log.filter(x => x.d >= sinceK);
    const areaStats = A.map(a => { const r = recent.filter(x => x.a === a.id && x.m !== 'start'); const firsts = r.filter(x => x.f); const ok = firsts.filter(x => x.ok).length; return { a, n: firsts.length, pct: firsts.length ? Math.round(ok / firsts.length * 100) : null }; });
    const tagCount = {}; recent.filter(x => !x.ok && x.f).forEach(x => tagCount[x.tag] = (tagCount[x.tag] || 0) + 1);
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const tabs = [['overview', 'Översikt'], ['focus', '⭐ Välj träning'], ['errors', 'Vanliga fel'], ['prizes', 'Priser'], ['players', 'Spelare'], ['settings', 'Inställningar']];
    let body = '';
    if (tab === 'overview') body = `
      <h3>Aktivitet senaste 14 dagarna</h3>
      <div class="chart">${days.map(([k, n, d]) => `<div class="bar" title="${k}: ${n} uppgifter"><div style="height:${n / maxD * 100}%"></div><small>${d.getDate()}/${d.getMonth() + 1}</small><span>${n || ''}</span></div>`).join('')}</div>
      <p class="hint">Antal besvarade uppgifter per dag. 🔥 ${Store.streak()} ${Store.streak() === 1 ? 'dag' : 'dagar'} i rad.</p>
      <h3>Områden (senaste 30 dagarna, rätt på första försöket)</h3>
      <table class="tbl"><tr><th>Område</th><th>Medaljer</th><th>Uppgifter</th><th>Rätt direkt</th></tr>
      ${areaStats.map(x => `<tr><td>${x.a.icon} ${x.a.name}</td><td>${[0, 1, 2].map(l => `<span class="${Store.lv(x.a.id, l).passed ? '' : 'dim'}">${MEDAL[l]}</span>`).join('')}</td><td>${x.n}</td>
        <td>${x.pct === null ? '–' : `<div class="pbar"><div style="width:${x.pct}%;background:${x.pct >= 80 ? '#2a9d8f' : x.pct >= 60 ? '#f4a261' : '#e76f51'}"></div><span>${x.pct}%</span></div>`}</td></tr>`).join('')}</table>
      <p class="hint">Grönt (80 % eller mer) betyder säker. Orange är på väg. Rött behöver mer konkret material och bilder vid köksbordet.</p>`;
    if (tab === 'errors') body = `<h3>Vanligaste felen senaste 30 dagarna</h3>
      ${topTags.length ? topTags.map(([tag, n]) => `<div class="card soft tip"><div><b>${Tasks.TAGS[tag][0]}</b> <span class="pill">${n} fel</span><p>💡 ${Tasks.TAGS[tag][1]}</p></div></div>`).join('') : '<p>Inga fel ännu. Snyggt!</p>'}
      <p class="hint">Tipsen kommer från föräldraguiden. Ett fel räknas när första svaret var fel.</p>`;
    if (tab === 'focus') {
      const tyStat = (ar, ty) => { const r = recent.filter(x => x.a === ar && x.ty === ty && x.f && x.m !== 'start'); const ok = r.filter(x => x.ok).length; return r.length ? `<span class="pill ${ok / r.length >= .8 ? 'good' : ok / r.length >= .6 ? 'mid' : 'low'}">${Math.round(ok / r.length * 100)} % rätt direkt (${r.length})</span>` : '<span class="pill dim">ej tränat</span>'; };
      body = `<h3>Välj vad ${kidName()} ska träna extra på</h3>
      <p class="hint">Tryck på en nivå för att stjärnmärka typen. Stjärnmärkta typer syns som knappar på startsidan (⭐ Träna extra) och överst när hon väljer vad hon vill öva. Siffrorna gäller de senaste 30 dagarna. 👩‍🏫 = det fröken pekat på.</p>
      ${A.map(a => `<div class="card soft fgroup"><h4>${a.icon} ${a.name}</h4>${Tasks.TYPES[a.id].map(t => `<div class="frow"><span class="fname">${t.icon} ${t.name}${t.star ? ' 👩‍🏫' : ''}</span>${tyStat(a.id, t.id)}<span class="flevels">${[0, 1, 2].map(l => t.lv[l].length ? `<button class="btn small ${isFocus(a.id, l, t.id) ? 'gold' : 'ghost'}" data-focus="${a.id}.${t.id}.${l}" title="${esc(t.ex[l])}">${MEDAL[l]} ${LV[l]}</button>` : '<span class="fempty"></span>').join('')}</span></div>`).join('')}</div>`).join('')}`;
    }
    if (tab === 'prizes') body = `<h3>Priser per nivå</h3><p class="hint">Visas för ${kidName()} när hon klarar ett prov för första gången.</p>
      ${[0, 1, 2].map(l => `<label class="field">${MEDAL[l]} ${LV[l]}-prov<input data-prize="${l}" value="${esc(s.prizes[l] || '')}" placeholder="t.ex. ${['välja middag', 'bio tillsammans', 'ett nytt spel'][l]}"></label>`).join('')}
      <button class="btn primary" id="saveprize">Spara priser</button>
      <h3>Vunna priser</h3>
      ${s.earned.length ? `<table class="tbl"><tr><th>Datum</th><th>Prov</th><th>Pris</th><th>Utdelat</th></tr>${s.earned.slice().reverse().map((e, i) => { const idx = s.earned.length - 1 - i; return `<tr><td>${e.date}</td><td>${MEDAL[e.level]} ${A.find(a => a.id === e.area).name}</td><td>${esc(s.prizes[e.level] || '–')}</td><td><input type="checkbox" data-given="${idx}" ${e.given ? 'checked' : ''}></td></tr>`; }).join('')}</table>` : '<p>Inga prov klarade ännu.</p>'}`;
    if (tab === 'players') body = `<h3>Spelare</h3><p class="hint">Varje spelare har egna framsteg, egen bambu och egna medaljer. En spelare i testläge har alla prov upplåsta, så att du kan prova allt utan att påverka någon annan.</p>
      ${Store.profiles.map(p => `<div class="prow2"><input data-pname="${p.id}" value="${esc(p.name)}">
        <label><input type="checkbox" data-ptest="${p.id}" ${p.test ? 'checked' : ''}> Testläge</label>
        ${p.id === Store.profile.id ? '<span class="pill">Spelar nu</span>' : `<button class="btn" data-pswitch="${p.id}">Byt hit</button>`}
        ${Store.profiles.length > 1 ? `<button class="btn danger" data-pdel="${p.id}">Ta bort</button>` : ''}</div>`).join('')}
      <button class="btn primary" id="psave">Spara ändringar</button>
      <h3>Lägg till spelare</h3>
      <div class="prow2"><input id="newp" placeholder="Namn, t.ex. Pappa"><label><input type="checkbox" id="newtest" checked> Testläge</label><button class="btn primary" id="padd">Lägg till</button></div>`;
    if (tab === 'settings') body = `<h3>Inställningar för ${kidName()}</h3>
      <label class="field">Pandans namn (${kidName()} får döpa den)<input id="mname" value="${esc(s.mascot || '')}" placeholder="Mix"></label>
      <button class="btn primary" id="savename">Spara namn</button>
      <h3>Uppläsning</h3><p class="hint">🔊-knappen finns alltid vid frågan. Med automatisk uppläsning läses varje fråga och förklaring upp direkt.</p>
      <label class="check"><input type="checkbox" id="ttsauto" ${s.tts ? 'checked' : ''}> Läs upp frågorna automatiskt</label>
      <button class="btn" id="ttstest">🔊 Testa rösten</button>
      <p class="hint" id="ttsinfo"></p>
      <details class="ttshelp"><summary>Hörs ingen röst? Så installerar du svensk röst</summary>
        <ol><li>Uppdatera eller installera <b>Speech Services by Google</b> (Talsyntes från Google) i Play Butik.</li>
        <li>Öppna plattans <b>Inställningar</b> och sök på <b>Text till tal</b>. På Samsung finns det under <b>Allmän hantering → Språk → Text till tal</b>.</li>
        <li>Välj <b>Google</b> som motor, i stället för Samsung, om den finns.</li>
        <li>Tryck på kugghjulet bredvid motorn → <b>Installera röstdata</b> → <b>Svenska</b>, och ladda ner rösten.</li>
        <li>Stäng appen helt (svep bort den) och öppna den igen. Tryck sedan på Testa rösten.</li></ol>
        <p>Kontrollera också att medievolymen är uppskruvad. Uppläsningen använder medievolymen, inte ringvolymen.</p></details>
      <h3>Säkerhetskopia</h3><p class="hint">Allt sparas bara på den här plattan. Spara en kopia ibland, särskilt innan du rensar webbläsaren.</p>
      <button class="btn" id="exp">⬇️ Ladda ner kopia</button>
      <label class="btn">⬆️ Läs in kopia<input type="file" id="imp" accept=".json" hidden></label>
      <h3>Övrigt</h3>
      <button class="btn" id="newpin">Byt PIN-kod</button>
      <button class="btn danger" id="reset">Nollställ framsteg</button>`;
    app().innerHTML = `${topbar('home')}<div class="parent"><h2>👨‍👧 Föräldravy</h2><p class="hint">Visar ${kidName()}${Store.isTest ? ' (testläge)' : ''}. Byt spelare under fliken Spelare.</p>
      <div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-ptab="${k}">${n}</button>`).join('')}</div>${body}</div>`;
    app().querySelectorAll('[data-ptab]').forEach(b => b.onclick = () => parent(b.dataset.ptab));
    const on = (id, f) => { const e = $('#' + id); if (e) e.onclick = f; };
    on('saveprize', () => { app().querySelectorAll('[data-prize]').forEach(i => s.prizes[+i.dataset.prize] = i.value.trim()); Store.save(); parent('prizes'); });
    app().querySelectorAll('[data-focus]').forEach(b => b.onclick = () => { const f = focusList(), k = b.dataset.focus, i = f.indexOf(k); if (i >= 0) f.splice(i, 1); else f.push(k); Store.save(); const y = window.scrollY; parent('focus'); window.scrollTo(0, y); });
    app().querySelectorAll('[data-given]').forEach(c => c.onchange = () => { s.earned[+c.dataset.given].given = c.checked; Store.save(); });
    const ta = $('#ttsauto'); if (ta) ta.onchange = () => { s.tts = ta.checked; Store.save(); };
    const showTts = () => { const el = $('#ttsinfo'); if (!el) return; const i = Speak.info();
      el.innerHTML = !i.ok ? '❌ Webbläsaren saknar talsyntes. Använd Chrome.' : i.sv.length ? `✅ Svensk röst hittad: ${esc(i.using || i.sv[0])}` : i.count ? `⚠️ Plattan har ${i.count} röster men ingen svensk. Följ stegen nedan.` : i.lastFail ? '⚠️ Ingen svensk röst hittades på plattan. Följ stegen nedan.' : '⏳ Inga röster laddade än. Tryck på Testa rösten. Hörs inget, följ stegen nedan.'; };
    showTts(); setTimeout(showTts, 1500);
    on('ttstest', () => { if (!Speak.say('Hej! 45 + 27 = 60 + 12 = 72. Bra jobbat!')) alert('Den här webbläsaren saknar talsyntes.'); setTimeout(showTts, 2800); });
    on('savename', () => { s.mascot = $('#mname').value.trim(); Store.save(); parent('settings'); });
    on('exp', () => { const b = new Blob([Store.exportData()], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `matte-kopia-${Store.today()}.json`; a.click(); });
    const imp = $('#imp'); if (imp) imp.onchange = () => { const f = imp.files[0]; if (!f) return; f.text().then(t => { try { Store.importData(t); alert('Kopian är inläst.'); parent('overview'); } catch (e) { alert('Filen gick inte att läsa.'); } }); };
    on('psave', () => { app().querySelectorAll('[data-pname]').forEach(i => Store.updateProfile(i.dataset.pname, { name: i.value.trim() || 'Spelare' })); app().querySelectorAll('[data-ptest]').forEach(c => Store.updateProfile(c.dataset.ptest, { test: c.checked })); parent('players'); });
    on('padd', () => { const n = $('#newp').value.trim(); if (!n) return; Store.addProfile(n, $('#newtest').checked); parent('players'); });
    app().querySelectorAll('[data-pswitch]').forEach(b => b.onclick = () => { Store.switchTo(b.dataset.pswitch); parent('players'); });
    app().querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => { const p = Store.profiles.find(x => x.id === b.dataset.pdel); if (confirm(`Ta bort ${p.name} och alla framsteg för den spelaren?`)) { Store.removeProfile(p.id); parent('players'); } });
    on('newpin', () => { Store.pin = null; parentOk = false; parentGate(); });
    on('reset', () => { if (confirm(`Nollställa alla framsteg, bambu och medaljer för ${Store.profile.name}? Priser, namn och PIN behålls.`)) { Store.reset(); parent('overview'); } });
    bind();
  }

  // ---------- Utskrifter ----------
  function printMenu() {
    app().innerHTML = `${topbar('home')}<div class="parent"><h2>🖨️ Utskrivbara blad</h2>
      <p>Välj område och nivå. Bladet får 12 nya uppgifter varje gång, och facit kommer på sista sidan.</p>
      <label class="field">Område<select id="parea">${A.map(a => `<option value="${a.id}">${a.icon} ${a.name}</option>`).join('')}</select></label>
      <label class="field">Nivå<select id="plevel">${LV.map((l, i) => `<option value="${i}">${MEDAL[i]} ${l}</option>`).join('')}</select></label>
      <label class="field">Typ av uppgifter<select id="ptype"></select></label>
      <button class="btn primary big" id="mk">Skapa blad</button></div>`;
    const fillTypes = () => { $('#ptype').innerHTML = `<option value="">🎲 Blandat</option>` + Tasks.typesAt(+$('#parea').value, +$('#plevel').value).map(t => `<option value="${t.id}">${t.icon} ${t.name}</option>`).join(''); };
    $('#parea').onchange = fillTypes; $('#plevel').onchange = fillTypes; fillTypes();
    $('#mk').onclick = () => printSheet(+$('#parea').value, +$('#plevel').value, $('#ptype').value);
    bind();
  }
  function printSheet(areaId, level, type) {
    const a = A.find(x => x.id === areaId);
    const tasks = Tasks.makeSet(areaId, level, 12, { type });
    const tn = type ? ` – ${Tasks.typeOf(areaId, type).name}` : '';
    const sheet = document.createElement('div'); sheet.id = 'print';
    sheet.innerHTML = `<div class="sheet"><div class="shead"><h1>${a.icon} ${a.name} – ${LV[level]}${tn}</h1><span>Namn: ____________ Datum: ________</span></div>
      <p class="sinfo">Rita gärna hur du tänker i rutan!</p>
      <div class="sgrid">${tasks.map((t, i) => `<div class="stask"><b>${i + 1}.</b> ${t.prompt}${t.sub ? `<div class="ssub">${t.sub}</div>` : ''}${t.visual ? `<div class="svis">${t.visual}</div>` : ''}
        ${t.choices ? `<div class="sch">${t.choices.map(c => `<span>☐ ${esc(c)}</span>`).join('')}</div>` : '<div class="sans">Svar: ________</div>'}</div>`).join('')}</div></div>
      <div class="sheet facit"><h2>Facit – ${a.name} ${LV[level]}${tn}</h2><ol>${tasks.map(t => `<li>${esc(t.answer)} <small>(${t.steps.map(s => s.text).join(' ')})</small></li>`).join('')}</ol>
      <p class="sinfo">Tips: Fråga "hur tänkte du?" på ett par uppgifter, även de rätta.</p></div>`;
    document.body.appendChild(sheet);
    document.body.classList.add('printing');
    const done = () => { sheet.remove(); document.body.classList.remove('printing'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(() => window.print(), 300);
  }

  // ---------- Navigering ----------
  function go(where) {
    document.body.classList.remove('playing');
    window.scrollTo(0, 0);
    if (where === 'home') return House.active ? House.show() : home();
    if (where === 'parent') return parentGate();
    if (where === 'print') return printMenu();
    if (where === 'players') return players();
    if (where.startsWith('area:')) return area(+where.slice(5));
    if (where.startsWith('types:')) { const [ar, l] = where.slice(6).split('-').map(Number); return types(ar, l); }
  }
  function bind() {
    app().querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    app().querySelectorAll('[data-area]').forEach(b => b.onclick = () => go('area:' + b.dataset.area));
    app().querySelectorAll('[data-house]').forEach(b => b.onclick = () => House.enter());
    app().querySelectorAll('[data-start]').forEach(b => b.onclick = () => startSession('start', Tasks.startCheck()));
    app().querySelectorAll('[data-practice]').forEach(b => b.onclick = () => { const [ar, l, ty] = b.dataset.practice.split('-'); startSession('practice', Tasks.makeSet(+ar, +l, 10, { type: ty }), +ar, +l, ty); });
    app().querySelectorAll('[data-exam]').forEach(b => b.onclick = () => { const [ar, l] = b.dataset.exam.split('-').map(Number); startSession('exam', Tasks.examSet(ar, l), ar, l); });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
    // När en ny version tagit över: ladda om en gång så att den syns direkt
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
  }
  // Pandahuset: nyckeluppgiften är tre övningsuppgifter (Brons) från rummets område
  window.App = { go, startKey: id => startSession('key', Tasks.makeSet(id, 0, 3), id, 0) };
  home();
  if (Store.s.useHouse) House.enter();
})();
