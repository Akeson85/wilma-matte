// Talsyntes: läser upp frågor och förklaringar med svensk röst (plattans inbyggda röst, inget skickas till någon server).
// Android/Samsung: rösterna laddas sent, cancel() direkt före speak() kan svälja talet, och långa texter kan tystna.
(function () {
  const ok = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  let voice = null, voices = [], lastFail = null, warned = false;
  function pickVoice() {
    if (!ok) return;
    voices = speechSynthesis.getVoices() || [];
    const sv = voices.filter(v => /^sv([-_]|$)/i.test(v.lang));
    voice = sv.find(v => /google/i.test(v.name)) || sv.find(v => v.localService) || sv[0] || null;
  }
  if (ok) {
    pickVoice();
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pickVoice); else speechSynthesis.onvoiceschanged = pickVoice;
    // Vissa plattor skickar aldrig voiceschanged: fråga igen en stund
    let n = 0; const iv = setInterval(() => { pickVoice(); if (voices.length || ++n > 20) clearInterval(iv); }, 250);
  }

  const FR = { '1/2': 'en halv', '1/3': 'en tredjedel', '2/3': 'två tredjedelar', '1/4': 'en fjärdedel', '2/4': 'två fjärdedelar', '3/4': 'tre fjärdedelar', '1/5': 'en femtedel', '1/6': 'en sjättedel', '1/8': 'en åttondel', '1/10': 'en tiondel' };
  // Gör om matte-tecken till ord som rösten läser rätt
  function toWords(html) {
    let s = String(html || '').replace(/<br\s*\/?>/gi, '. ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ');
    s = s.replace(/\b(\d+)\/(\d+)\b/g, (m) => FR[m] || m.replace('/', ' delat med '));
    s = s.replace(/(\d)\s*[×·*]\s*(?=\d)/g, '$1 gånger ').replace(/(\d)\s*[÷]\s*(?=\d)/g, '$1 delat med ');
    s = s.replace(/(\d)\s*:\s*(?=\d)/g, '$1 delat med ');
    s = s.replace(/\s[−-]\s/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' är ').replace(/</g, ' är mindre än ').replace(/>/g, ' är större än ');
    // ? som tom plats i en uträkning blir "något", sista "är något" blir "är hur mycket?"
    s = s.replace(/(^|\s)\?(?=\s|$|[.,])/g, '$1 något ').replace(/_{2,}/g, ' något ');
    s = s.replace(/är\s+något\s*(?=$|[.,])/g, 'är hur mycket?');
    return s.replace(/\s+/g, ' ').trim();
  }
  // Dela långa texter i meningar (Chrome på Android tystnar ibland efter ca 200 tecken)
  const chunks = t => (t.match(/[^.!?]+[.!?]*/g) || [t]).map(x => x.trim()).filter(Boolean)
    .reduce((a, x) => { if (a.length && (a[a.length - 1] + ' ' + x).length < 160) a[a.length - 1] += ' ' + x; else a.push(x); return a; }, []);
  let seq = 0;
  function say(html) {
    if (!ok) { fail('nosupport'); return false; }
    if (!voice) pickVoice();
    const my = ++seq, parts = chunks(toWords(html));
    const go = () => {
      if (my !== seq) return;
      try { speechSynthesis.resume(); } catch (e) {}
      let started = false;
      parts.forEach((t, i) => {
        const u = new SpeechSynthesisUtterance(t);
        u.lang = voice ? voice.lang.replace('_', '-') : 'sv-SE'; if (voice) u.voice = voice; u.rate = .88; u.pitch = 1.05;
        u.onstart = () => { started = true; lastFail = null; };
        u.onerror = e => { if (e && /interrupted|canceled/.test(e.error)) return; fail(e && e.error || 'error'); };
        speechSynthesis.speak(u);
      });
      setTimeout(() => { if (my === seq && !started && !speechSynthesis.speaking) fail(voice ? 'silent' : 'novoice'); }, 2500);
    };
    // cancel() precis före speak() tappar talet på en del Android-plattor: vänta en kort stund
    if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(go, 120); } else go();
    return true;
  }
  function fail(why) {
    lastFail = why;
    if (warned) return; warned = true;
    const d = document.createElement('div'); d.className = 'tts-toast';
    d.textContent = why === 'nosupport' ? 'Den här webbläsaren kan inte läsa upp text.' : 'Plattan hittar ingen svensk röst. Be en vuxen titta i föräldravyn under Inställningar → Uppläsning.';
    document.body.appendChild(d); setTimeout(() => d.remove(), 6000);
  }
  const stop = () => { seq++; if (ok) speechSynthesis.cancel(); };
  const info = () => { pickVoice(); return { ok, count: voices.length, sv: voices.filter(v => /^sv([-_]|$)/i.test(v.lang)).map(v => v.name), using: voice && voice.name, lastFail }; };
  window.Speak = { ok, say, stop, toWords, info };
})();
