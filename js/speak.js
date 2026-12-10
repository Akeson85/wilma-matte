// Talsyntes: läser upp frågor och förklaringar med svensk röst (webbläsarens inbyggda, inget skickas till någon server).
(function () {
  const ok = 'speechSynthesis' in window;
  let voice = null;
  function pickVoice() {
    if (!ok) return;
    const vs = speechSynthesis.getVoices().filter(v => /^sv/i.test(v.lang));
    voice = vs.find(v => /google/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
  }
  if (ok) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }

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
  function say(html) {
    if (!ok) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(toWords(html));
    u.lang = 'sv-SE'; if (voice) u.voice = voice; u.rate = .88; u.pitch = 1.05;
    speechSynthesis.speak(u);
    return true;
  }
  const stop = () => { if (ok) speechSynthesis.cancel(); };
  window.Speak = { ok, say, stop, toWords };
})();
