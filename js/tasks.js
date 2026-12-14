// Uppgiftsgeneratorer för 7 områden x 3 nivåer.
// Varje uppgift: { area, level, prompt, visual, answer, choices?, scene, steps:[{text,visual}], tag }
(function () {
  const V = window.Vis;
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniqChoices = (right, wrongs) => shuffle([right, ...[...new Set(wrongs.filter(w => w !== right))].slice(0, 3)]).map(String);

  const AREAS = [
    { id: 1, name: 'Tal och tiotal', icon: '🔢', color: '#ff8a5b' },
    { id: 2, name: 'Plus och minus', icon: '➕', color: '#4ea8de' },
    { id: 3, name: 'Gånger och delat', icon: '✖️', color: '#2a9d8f' },
    { id: 4, name: 'Bråk och delar', icon: '🍕', color: '#e76f51' },
    { id: 5, name: 'Likheter och mönster', icon: '⚖️', color: '#52b788' },
    { id: 6, name: 'Form, mätning och tid', icon: '⏰', color: '#f4a261' },
    { id: 7, name: 'Tabeller och chans', icon: '📊', color: '#43aa8b' }
  ];
  const LEVELS = ['Brons', 'Silver', 'Guld'];

  // Feltyper som föräldravyn visar, med tips från föräldraguiden.
  const TAGS = {
    tiokamrat: ['Tiokamrater sitter inte än', 'Kör tiokamrat-pingis: du säger 7, hon säger 3. Använd äggkartong med 10 platser.'],
    uppdelning: ['Delar upp tal osäkert', 'Lägg 8 knappar, göm några under handen: hur många gömde jag?'],
    tiotal: ['Blandar ihop tiotal och ental', 'Bygg talet med buntar om tio och lösa pinnar. Hur många pinnar finns i buntarna?'],
    tallinje: ['Placerar tal osäkert på tallinjen', 'Spela brädspel med siffror. Rita en linje 0–100 och gissa var talet bor.'],
    jamfora: ['Jämför tal osäkert', 'Jämför först tiotalen: flest buntar vinner.'],
    familj: ['Ser inte att plus och minus hör ihop', 'Skriv tal-familjen: 3 + 5 = 8, 5 + 3 = 8, 8 − 5 = 3, 8 − 3 = 5.'],
    via10: ['Tiotalsövergång (8 + 5)', 'Hoppa via 10: 8 + 2 = 10, sedan 3 till. Två tioramar hjälper.'],
    tiotalsplus: ['Plus och minus med tiotal', 'Räkna tiotal som saker: 4 tior och 3 tior blir 7 tior.'],
    minus2: ['Minus med tiotalsövergång (52 − 27)', 'Tom tallinje: hoppa från 27 till 30, till 50, till 52. Lägg ihop hoppen.'],
    plus2: ['Plus med tiotalsövergång (38 + 25)', 'Dela upp: 38 + 20 = 58, sedan 58 + 2 + 3.'],
    dubbelt: ['Dubbelt och hälften', 'Dubbelt = lika många igen. Hälften = dela i två lika högar.'],
    skutt: ['Hoppa 2, 5, 10', 'Räkna högt i hopp medan ni går i trappan.'],
    ganger: ['Blandar ihop gånger och plus', 'Säg "3 grupper med 4 i varje" och lägg i muffinsformar.'],
    delat: ['Delat som rättvis delning', 'Dela ut godis ett i taget till skålar.'],
    brak_lika: ['Bråkdelar måste vara lika stora', 'Vik papper exakt på mitten. Är bitarna lika stora?'],
    brak_namn: ['Namnge bråk', 'Räkna delarna: 4 delar heter fjärdedelar.'],
    brak_jamfor: ['Tror 1/4 är större än 1/2', 'Dela en pannkaka i 2 och en i 4. Vilken bit vill du ha?'],
    brak_antal: ['Del av ett antal', 'Dela kulorna i lika många högar som nämnaren säger.'],
    oppen: ['Öppna utsagor (17 = 15 + ___)', 'Likhetstecknet betyder lika mycket på båda sidor, inte \"svaret kommer\". Rita en våg och räkna ut den sida som är klar först.'],
    likhet: ['Tror att = betyder "svaret kommer"', 'Galgevåg: båda sidor ska väga lika. Skriv uppgifter med svaret till vänster.'],
    monster: ['Ser inte regeln i mönster', 'Fråga: hur mycket hoppar det varje gång?'],
    instruktion: ['Följer stegvisa instruktioner', 'Lek robot: hon ger dig instruktioner i köket.'],
    form: ['Former och begrepp', 'Leta former hemma: vad är cirkel, rektangel, klot?'],
    klocka: ['Klockan', 'Börja med bara timvisaren. Halv fyra = halvvägs till fyra.'],
    matta: ['Mäta med linjal', 'Fingret på nollan, alltid.'],
    enheter: ['Måttenheter', 'Häll 10 dl vatten i en literflaska tillsammans.'],
    diagram: ['Läsa diagram och "hur många fler"', 'Ställ klosstaplar bredvid varandra: hur många sticker upp?'],
    chans: ['Säker, möjlig, omöjlig', 'Lek med tärning: kan det bli 7? Kan det bli 3?'],
    talsort: ['Addition talsort för sig (45 + 27 = 60 + 12 = 72)', 'Skolans metod: tiotal för sig, ental för sig, skriv mellanledet. Bygg talen med buntar och lösa pinnar.'],
    skillnad: ['Subtraktion som skillnad (100 − 74 = 6 + 20 = 26)', 'Skolans metod: räkna upp på tallinjen, först till helt tiotal, sedan tiohopp.'],
    strategi: ['Förklara hur man tänker', 'Fråga "hur tänkte du?" och låt henne visa med saker.']
  };

  const tior = n => `${n} ${n === 1 ? 'tia' : 'tior'}`;
  const T = (o) => Object.assign({ choices: null, visual: '', steps: [] }, o);

  // ---------- 1. Tal och tiotal ----------
  const a1 = [
    [ // Brons
      () => { const n = R(1, 9); return T({ prompt: `Hur många prickar till behövs för att fylla alla 10 rutor?`, sub: `Räkna de tomma rutorna.`, visual: V.tenFrames(n), answer: 10 - n, tag: 'tiokamrat',
        scene: `Mix skulle fylla äggkartongen med 10 ägg men räknade fel och fick ett ägg på huvudet! 🥚 Titta på de tomma rutorna, de visar hur många som fattas.`,
        steps: [{ text: `Fyll de tomma rutorna och räkna: 1, 2, 3 …`, visual: V.fillAnim(n, 10 - n, 1) }, { text: `Det behövs ${10 - n} till.`, visual: V.tenFrames(n, 10 - n) }, { text: `${n} och ${10 - n} är tiokamrater. Skriv ${10 - n}!` }] }); },
      () => { const n = R(4, 10), a = R(1, n - 1); return T({ prompt: `Här finns ${n} prickar. ${a} är orange. Hur många är grå?`, sub: `${a} + ? = ${n}`, visual: V.tenFrames(a, n - a, V.C.grey), answer: n - a, tag: 'uppdelning',
        scene: `Mix räknade alla prickar, både orange och grå, och trodde att det var svaret. Bambun ramlade ur famnen! 🎋 Räkna bara de grå: de är den andra delen av ${n}.`,
        steps: [{ text: `Alla prickar tillsammans är ${n}. ${a} av dem är orange.`, visual: V.fillAnim(a, n - a, 1, V.C.grey) }, { text: `Räkna de grå: ${n - a}. Alltså ${a} + ${n - a} = ${n}.` }] }); },
      () => { const n = R(5, 18); return T({ prompt: `Vilket tal kommer precis före ${n}?`, sub: `Ett steg bakåt på tallinjen.`, answer: n - 1, tag: 'tallinje', visual: V.numberLine({ min: n - 4, max: n + 4, labels: [n], arrow: n }),
        scene: `Mix gick baklänges på tallinjen men tittade åt fel håll och krockade med en lyktstolpe! 🙈 Före betyder ett steg bakåt.`,
        steps: [{ text: `Ett steg bakåt från ${n}.`, visual: V.numberLine({ min: n - 4, max: n + 4, labels: [n], hops: [[n, n - 1, '−1']] }) }] }); }
    ],
    [ // Silver
      () => { const t = R(2, 9), o = R(0, 9); return T({ prompt: `Hur många pinnar är det?`, sub: `En bunt = 10 pinnar. Här är ${t} buntar och ${o} lösa.`, visual: V.bundles(0, t, o), answer: t * 10 + o, tag: 'tiotal',
        scene: `Mix skulle köpa ${t * 10 + o} bullar men skrev ${t}0${o} på lappen. Bagaren kom med en hel lastbil bullar! 🚚 ${t} buntar är ${t} tior, och de bor på tiotalsplatsen.`,
        steps: [{ text: `Räkna buntarna: 10, 20, 30 … sedan de lösa pinnarna.`, visual: V.bundles(0, t, o, true) }, { text: `${t} buntar med 10 = ${t * 10}.`, visual: V.bundles(0, t, 0) }, { text: `${t * 10} och ${o} lösa blir ${t * 10 + o}.` }] }); },
      () => { const n = R(12, 98); return T({ prompt: `Hur många tiotal finns i ${n}?`, sub: `Tiotal = hela buntar med 10. Titta på bilden.`, answer: Math.floor(n / 10), tag: 'tiotal', visual: V.bundles(0, Math.floor(n / 10), n % 10),
        scene: `Mix trodde att alla siffror var ental och försökte räkna ${n} pinnar en och en. Mix somnade efter halva! 😴 Den första siffran säger hur många buntar om tio.`,
        steps: [{ text: `Räkna buntarna: 10, 20 … Hur många hela buntar?`, visual: V.bundles(0, Math.floor(n / 10), n % 10, true) }, { text: `Titta på buntarna: det är ${Math.floor(n / 10)} st. Siffran ${Math.floor(n / 10)} står först i ${n}.` }] }); },
      () => { const t = R(1, 9) * 10 + pick([0, 5]); return T({ prompt: `Vilket tal pekar pilen på?`, sub: `Varje långt streck är 10 mer.`, visual: V.numberLine({ min: 0, max: 100, step: 5, bigStep: 10, labels: [0, 50, 100], arrow: t }), answer: t, tag: 'tallinje',
        scene: `Mix hoppade längs tallinjen med långa tiohopp men tappade räkningen och landade i en vattenpöl! 💦 Räkna strecken från 0 eller 50: varje långt streck är 10.`,
        steps: [{ text: `Hoppa 10 i taget från 0 till pilen.`, visual: V.numberLine({ min: 0, max: 100, step: 5, bigStep: 10, labels: [0, 100], arrow: t, hops: [...Array(Math.floor(t / 10))].map((_, i) => [i * 10, i * 10 + 10, '+10']).concat(t % 10 ? [[t - 5, t, '+5']] : []) }) }, { text: `Pilen pekar på ${t}.` }] }); },
      () => { let a = R(11, 99), b = R(11, 99); if (Math.random() < .3) b = Number(String(a).split('').reverse().join('')) || b; const right = a > b ? '>' : a < b ? '<' : '='; return T({ prompt: `Vilket stämmer?`, sub: `< betyder mindre än, > betyder större än. Gapet pekar mot det största talet.`, choices: [`${a} < ${b}`, `${a} = ${b}`, `${a} > ${b}`], answer: `${a} ${right} ${b}`, tag: 'jamfora',
        scene: `Mix tittade bara på entalen och trodde att 29 var mer än 41. Mix bytte till sig 29 kronor mot 41 och blev lurad! 😅 Krokodilen gapar alltid mot det största talet.`,
        steps: [{ text: `Jämför tiotalen först: ${Math.floor(a / 10)} tiotal mot ${Math.floor(b / 10)} tiotal.`, visual: V.bundles(0, Math.floor(a / 10), a % 10) + V.bundles(0, Math.floor(b / 10), b % 10) }, { text: `Rätt tecken: ${a} ${right} ${b}.` }] }); }
    ],
    [ // Guld
      () => { const h = R(1, 9), t = R(0, 9), o = R(0, 9); return T({ prompt: `Vilket tal är ${h} hundratal, ${t} tiotal och ${o} ental?`, sub: `Gul platta = 100, bunt = 10, pinne = 1.`, visual: V.bundles(h, t, o), answer: h * 100 + t * 10 + o, tag: 'tiotal',
        scene: `Mix byggde ett torn av hundraplattor, tiobuntar och pinnar, men satte plattorna längst bak. Tornet ramlade! 🏗️ Hundratalen står först, sedan tiotal, sist ental.`,
        steps: [{ text: `Räkna hundratalen först, sedan tiotalen, sist entalen.`, visual: V.bundles(h, t, o, true) }, { text: `${h} hundra = ${h * 100}. ${t} tior = ${t * 10}. ${o} ental.` }, { text: `${h * 100} + ${t * 10} + ${o} = ${h * 100 + t * 10 + o}.` }] }); },
      () => { const n = R(11, 99) * 10; return T({ prompt: `Hur många tiotal finns i ${n}?`, sub: `En hundraplatta är 10 tiotal.`, answer: n / 10, tag: 'tiotal', visual: V.bundles(Math.floor(n / 100), (n / 10) % 10, 0),
        scene: `Mix räknade bara tiotalen som inte satt ihop i hundraplattor och fick ${(n / 10) % 10}. Men en hundraplatta är ju 10 tiobuntar som limmats ihop! 🧩`,
        steps: [{ text: `Varje hundraplatta är 10 tiotal.`, visual: V.bundles(Math.floor(n / 100), (n / 10) % 10, 0, true) }, { text: `Varje hundraplatta är 10 tiotal: ${Math.floor(n / 100)} plattor = ${Math.floor(n / 100) * 10} tiotal.` }, { text: `Plus ${(n / 10) % 10} tiotal = ${n / 10} tiotal.` }] }); },
      () => { const t = R(1, 9) * 100 + pick([0, 50]); return T({ prompt: `Vilket tal pekar pilen på?`, sub: `Här är varje långt streck 100.`, visual: V.numberLine({ min: 0, max: 1000, step: 50, bigStep: 100, labels: [0, 500, 1000], arrow: t }), answer: t, tag: 'tallinje',
        scene: `Mix trodde att varje streck var 1 och kom bara till 9. Mix väntade på bussen vid fel hållplats! 🚌 Här är varje stort streck 100.`,
        steps: [{ text: `Hoppa 100 i taget från 0.`, visual: V.numberLine({ min: 0, max: 1000, step: 50, bigStep: 100, labels: [0, 1000], arrow: t, hops: [...Array(Math.floor(t / 100))].map((_, i) => [i * 100, i * 100 + 100, '+100']).concat(t % 100 ? [[t - 50, t, '+50']] : []) }) }, { text: `Stora streck = 100, små streck = 50.`, visual: V.numberLine({ min: 0, max: 1000, step: 50, bigStep: 100, labels: 'all', arrow: t }) }] }); }
    ]
  ];

  // ---------- Skolans strategier (lärarens mejl dec 2026) ----------
  // Addition talsort för sig med mellanled: 45 + 27 = 60 + 12 = 72
  function talsortPlus(cross) {
    let a, b;
    for (;;) { a = R(12, 68); b = R(11, 89 - a); const os = a % 10 + b % 10; if (a % 10 && b % 10 && (cross ? os >= 10 : os < 10) && a + b <= 99) break; }
    const ta = a - a % 10, tb = b - b % 10, oa = a % 10, ob = b % 10;
    return T({ prompt: `${a} + ${b} = ? + ? = ?`, sub: `Räkna tiotal för sig och ental för sig.`, answer: a + b, tag: 'talsort',
      eq: [`${a} + ${b}`, '=', 0, '+', 1, '=', 2],
      parts: [{ answer: ta + tb, hint: `Lägg ihop tiotalen: ${ta} + ${tb}` }, { answer: oa + ob, hint: `Lägg ihop entalen: ${oa} + ${ob}` }, { answer: a + b, hint: `Lägg ihop: ${ta + tb} + ${oa + ob}` }],
      scene: `Mix lade ihop ${ta / 10} och ${oa} och fick allt huller om buller. Tiorna och entalen började bråka! 🥊 Håll isär dem: tiotal med tiotal, ental med ental.`,
      steps: [{ text: `Tiotal för sig: ${ta} + ${tb} = ${ta + tb}. Ental för sig: ${oa} + ${ob} = ${oa + ob}.`, visual: V.talsort(a, b) }, { text: `${a} + ${b} = ${ta + tb} + ${oa + ob} = ${a + b}.` }] });
  }
  // Subtraktion från 50 eller 100 som skillnad: 100 − 74 = 6 + 20 = 26
  function diffFrom() {
    const M = pick([50, 100, 100]);
    let b; do { b = R(M - 45 < 11 ? 11 : M - 45, M - 11); } while (b % 10 === 0);
    const up = Math.ceil(b / 10) * 10, p1 = up - b, p2 = M - up;
    const hops = [[b, up, '+' + p1, V.C.fill]]; for (let x = up; x < M; x += 10) hops.push([x, x + 10, '+10', V.C.fill2]);
    return T({ prompt: `${M} − ${b} = ? + ? = ?`, sub: `Räkna upp från ${b} till ${M} på tallinjen.`, answer: M - b, tag: 'skillnad',
      eq: [`${M} − ${b}`, '=', 0, '+', 1, '=', 2],
      parts: [{ answer: p1, hint: `Från ${b} upp till helt tiotal (${up})` }, { answer: p2, hint: `Tiohopp från ${up} till ${M}` }, { answer: M - b, hint: `Lägg ihop hoppen: ${p1} + ${p2}` }],
      scene: `Mix försökte ta bort ${b} saker en och en och höll på hela dagen! 😴 Det går snabbare att se det som en skillnad: hoppa från ${b} upp till ${M}.`,
      steps: [{ text: `Först ${p1} upp till ${up}, sedan tiohopp till ${M}.`, visual: V.numberLine({ min: b - 2, max: M + 2, labels: [b, M], hops, sum: [[p1, V.C.fill], [p2, V.C.fill2]] }) }, { text: `${M} − ${b} = ${p1} + ${p2} = ${M - b}.` }] });
  }

  // ---------- 2. Plus och minus ----------
  const a2 = [
    [
      () => { const a = R(1, 8), b = R(1, 9 - a); return T({ prompt: `${a} + ${b} = ?`, visual: V.tenFrames(a, b), answer: a + b, tag: 'uppdelning',
        scene: `Mix lade ${a} röda och ${b} blå kulor i en låda men räknade de röda två gånger. Lådan sprack! 📦 Räkna alla prickar i ramen.`,
        steps: [{ text: `Börja på ${a} och räkna vidare: ${a + 1}, ${a + 2} …`, visual: V.fillAnim(a, b, a + 1) }] }); },
      () => { const a = R(1, 8), b = R(1, 9 - a), s = a + b; return T({ prompt: `Om ${a} + ${b} = ${s}, vad är då ${s} − ${b}?`, sub: `Plus och minus hör ihop.`, answer: a, tag: 'familj', visual: V.tenFrames(a, b),
        scene: `Mix räknade om allt från början fast svaret redan fanns! Mix svettades som en isglass i solen. 🍦 Plus och minus är samma familj: tar man bort de ${b} blå finns ${a} kvar.`,
        steps: [{ text: `${s} är ${a} och ${b}. Ta bort ${b}.`, visual: V.tenFrames(a, b) }, { text: `Kvar blir ${a}.` }] }); },
      () => { const a = R(11, 18), b = R(1, a - 10); return T({ prompt: `${a} − ${b} = ?`, answer: a - b, tag: 'familj', visual: V.numberLine({ min: a - b - 2, max: a + 2, labels: [a], arrow: a }),
        scene: `Mix hoppade framåt i stället för bakåt och hamnade i grannens trädgård! 🌻 Minus betyder hopp bakåt på tallinjen.`,
        steps: [{ text: `Börja på ${a}, hoppa ${b} steg bakåt.`, visual: V.numberLine({ min: a - b - 2, max: a + 2, labels: [a], hops: [[a, a - b, '−' + b]] }) }] }); }
    ],
    [
      () => { const a = R(6, 9), b = R(11 - a, 9); return T({ prompt: `${a} + ${b} = ?`, visual: V.tenFrames(a, b), answer: a + b, tag: 'via10',
        scene: `Mix byggde ett torn av ${a} klossar och ${b} till, men tappade en under bordet. Hunden hittade den! 🐶 Fyll tioramen först: ${a} + ${10 - a} = 10, sedan ${b - (10 - a)} till.`,
        steps: [{ text: `Hoppa till 10: ${a} + ${10 - a} = 10.`, visual: V.numberLine({ min: a - 1, max: a + b + 1, labels: [a], hops: [[a, 10, '+' + (10 - a)], [10, a + b, '+' + (b - 10 + a)]] }) }, { text: `10 + ${b - (10 - a)} = ${a + b}.` }] }); },
      () => { const a = R(11, 17), b = R(a - 9, 9); return T({ prompt: `${a} − ${b} = ?`, answer: a - b, tag: 'via10', visual: V.numberLine({ min: a - b - 1, max: a + 1, labels: [a], arrow: a }),
        scene: `Mix åt ${b} kakor av ${a} men tappade räkningen och åt en extra. Magont! 🤢 Hoppa ner till 10 först, sedan resten.`,
        steps: [{ text: `Först ${a - 10} ner till 10, sedan ${b - (a - 10)} till.`, visual: V.numberLine({ min: a - b - 1, max: a + 1, labels: [a], hops: [[a, 10, '−' + (a - 10)], [10, a - b, '−' + (b - a + 10)]] }) }, { text: `Svaret är ${a - b}.` }] }); },
      () => { const a = R(1, 8) * 10, b = R(1, (10 - a / 10)) * 10, op = Math.random() < .5; const ans = op ? a + b : (a + b) - b; const q = op ? `${a} + ${b}` : `${a + b} − ${b}`; return T({ prompt: `${q} = ?`, answer: ans, tag: 'tiotalsplus', visual: op ? V.bundles(0, a / 10, 0) + '<span class="plus">+</span>' + V.bundles(0, b / 10, 0) : V.bundles(0, (a + b) / 10, 0),
        scene: `Mix räknade tiokronorna som enkronor och trodde att hen var fattig. Men tior är ju värda tio var! 💰 Räkna buntarna: ${op ? `${a / 10} + ${b / 10}` : `${(a + b) / 10} − ${b / 10}`} buntar.`,
        steps: [{ text: `Räkna tiorna: 10, 20, 30 …`, visual: V.bundles(0, (a + b) / 10, 0, true) }, { text: `${op ? `${tior(a / 10)} + ${tior(b / 10)}` : `${tior((a + b) / 10)} − ${tior(b / 10)}`} = ${tior(ans / 10)}.` }, { text: `${tior(ans / 10)} = ${ans}.` }] }); },
      () => talsortPlus(false),
      () => oe.minusMiss(), () => oe.sumSum(),
      () => diffFrom()
    ],
    [
      () => talsortPlus(true),
      () => diffFrom(),
      () => { const a = R(15, 68), b = R(11, 89 - a); const ob = (a % 10) + (b % 10) < 10 ? b + (10 - (a % 10) - (b % 10)) : b; const B = Math.min(ob, 99 - a); return T({ prompt: `${a} + ${B} = ?`, answer: a + B, tag: 'plus2', visual: '',
        scene: `Mix lade ihop entalen men glömde flytta över tian. En tia blev ledsen och gick hem! 😢 Dela upp: först tiotalen, sedan entalen.`,
        steps: [{ text: `Tiotal för sig: ${a - a % 10} + ${B - B % 10} = ${a - a % 10 + B - B % 10}. Ental för sig: ${a % 10} + ${B % 10} = ${a % 10 + B % 10}.`, visual: V.talsort(a, B) }, { text: `${a} + ${B} = ${a - a % 10 + B - B % 10} + ${a % 10 + B % 10} = ${a + B}.` }] }); },
      () => { const b = R(13, 48), a = R(b + 6, 95); let A = a; if (A % 10 >= b % 10) A = Math.min(99, A - (A % 10) + R(0, Math.max(0, b % 10 - 1))); if (A <= b) A = b + 11; const d = A - b; const up = Math.ceil(b / 10) * 10; const hops = []; let p = b; if (up > b && up <= A) { hops.push([b, up, '+' + (up - b)]); p = up; } const t = Math.floor((A - p) / 10) * 10; if (t > 0) { hops.push([p, p + t, '+' + t]); p += t; } if (A > p) hops.push([p, A, '+' + (A - p)]);
        return T({ prompt: `${A} − ${b} = ?`, answer: d, tag: 'minus2', visual: '',
        scene: `Mix försökte ta ${b % 10} kakor från en tallrik med ${A % 10} och tog ${A % 10} från ${b % 10} i stället. Kakorna protesterade! 🍪 Tänk minus som avståndet mellan talen på tallinjen.`,
        steps: [{ text: `Hoppa från ${b} upp till ${A}.`, visual: V.numberLine({ min: b - 2, max: A + 2, labels: [], hops, sum: true }) }, { text: `Lägg ihop hoppen: ${hops.map(h => h[2].slice(1)).join(' + ')} = ${d}.` }] }); },
      () => { const a = R(21, 79), b = R(11, 99 - a), est = Math.round(a / 10) * 10 + Math.round(b / 10) * 10; const right = a + b; const wrong = [right + 10, right - 10, right + 100].filter(x => x > 0); return T({ prompt: `Vad blir ${a} + ${b}?`, sub: `Tänk först ungefär: ${Math.round(a / 10) * 10} + ${Math.round(b / 10) * 10}. Välj sedan rätt svar.`, choices: uniqChoices(right, wrong), answer: String(right), tag: 'plus2',
        scene: `Mix gissade på måfå och sa att det blev hundra till. Mix fick bära så många äpplen att armarna blev långa som spagetti! 🍝 Gör ett överslag: ungefär ${Math.round(a / 10) * 10} + ${Math.round(b / 10) * 10} = ${est}.`,
        steps: [{ text: `Avrunda: ${a} ≈ ${Math.round(a / 10) * 10}, ${b} ≈ ${Math.round(b / 10) * 10}. Ungefär ${est}.` }, { text: `Det svar som ligger närmast ${est} och slutar rätt är ${right}.` }] }); }
    ]
  ];

  // ---------- 3. Gånger och delat ----------
  const a3 = [
    [
      () => { const n = R(2, 10); return T({ prompt: `Vad är dubbelt av ${n}?`, sub: `Dubbelt = lika många en gång till.`, answer: 2 * n, tag: 'dubbelt', visual: V.dots(n, V.C.fill) + V.dots(n, V.C.fill2),
        scene: `Mix skulle baka dubbelt så många bullar men bakade bara ${n + 1}. Kalaset fick dela på smulor! 🧁 Dubbelt betyder lika många en gång till.`,
        steps: [{ text: `${n} och lika många till.`, visual: V.dotsAnim(n, n) }, { text: `${n} + ${n} = ${2 * n}.` }] }); },
      () => { const n = R(1, 10) * 2; return T({ prompt: `Vad är hälften av ${n}?`, sub: `Dela i två lika stora högar.`, answer: n / 2, tag: 'dubbelt', visual: V.dots(n),
        scene: `Mix delade ${n} kulor med sin kompis men gav kompisen bara en. Det var inte så snällt! 😬 Hälften är två lika stora högar.`,
        steps: [{ text: `Dela ut en i taget till två skålar.`, visual: V.share(n, 2, 'bowl') }, { text: `${n / 2} i varje.` }] }); },
      () => { const s = pick([2, 5, 10]), st = R(1, 5) * s; return T({ prompt: `Vilket tal kommer sedan? ${st}, ${st + s}, ${st + 2 * s} …`, sub: `Talen hoppar lika långt varje gång.`, answer: st + 3 * s, tag: 'skutt', visual: V.numberLine({ min: st, max: st + 3 * s, step: s, labels: [st, st + s, st + 2 * s] }),
        scene: `Mix hoppade ${s}-hopp i trappan men tog plötsligt ett pyttesteg och snubblade! 🪜 Hoppen är alltid ${s} långa.`,
        steps: [{ text: `Varje hopp är +${s}.`, visual: V.numberLine({ min: st, max: st + 3 * s, step: s, labels: [st], hops: [[st, st + s, '+' + s], [st + s, st + 2 * s, '+' + s], [st + 2 * s, st + 3 * s, '+' + s]] }) }] }); }
    ],
    [
      () => { const r = R(2, 5), c = R(2, 6); return T({ prompt: `${r} · ${c} = ?`, sub: `· betyder gånger: ${r} rader med ${c} i varje.`, visual: V.grid(r, c), answer: r * c, tag: 'ganger',
        scene: `Mix bjöd på kalas: ${r} tallrikar med ${c} jordgubbar på varje. Mix räknade ${r} + ${c} och några gäster blev utan! 🍓 ${r} · ${c} betyder ${r} rader med ${c} i varje.`,
        steps: [{ text: `${r} rader med ${c} i varje. Räkna rad för rad.`, visual: V.grid(r, c, null, true) }, { text: `${Array(r).fill(c).join(' + ')} = ${r * c}.` }] }); },
      () => { const t = pick([2, 5, 10]), n = R(1, 10); return T({ prompt: `${n} · ${t} = ?`, sub: `${n} grupper med ${t} i varje.`, answer: n * t, tag: 'skutt', visual: n <= 5 && t <= 5 ? V.groups(n, t) : '',
        scene: `Mix skulle räkna ${n} högar med ${t} i varje men räknade bara en hög. Var är resten? 🔍 Hoppa ${t} i taget ${n} gånger.`,
        steps: [{ text: `Hoppa ${t}-hopp ${n} gånger.`, visual: V.numberLine({ min: 0, max: n * t, step: t, labels: 'all', hops: Array.from({ length: n }, (_, i) => [i * t, (i + 1) * t, '']) }) }, { text: `Du landar på ${n * t}.` }] }); },
      () => { const g = R(2, 4), e = R(2, 5), n = g * e; return T({ prompt: `${n} godisar delas lika på ${g} pandor. Hur många får varje panda?`, answer: e, tag: 'delat', visual: V.share(n, g, 'panda', false),
        scene: `Mix delade ut godisen men åt upp några själv på vägen. De andra pandorna blev sura! 😠 Dela ut ett i taget tills det är slut.`,
        steps: [{ text: `Dela ut ett godis i taget, varvet runt.`, visual: V.share(n, g, 'panda') }, { text: `Varje skål får ${e}.` }] }); }
    ],
    [
      () => { const a = R(2, 9), b = R(2, 9); return T({ prompt: `${a} · ${b} = ${b} · ?`, sub: `Vrid rutnätet: blir det fler prickar?`, answer: a, tag: 'ganger', visual: V.grid(a, b),
        scene: `Mix vred på rutnätet och trodde att det blev fler prickar. Men inga prickar ramlade av! 🔄 Samma rutnät åt andra hållet.`,
        steps: [{ text: `${a} rader med ${b} = ${b} kolumner med ${a}.`, visual: V.grid(a, b, null, true) }, { text: `Svaret är ${a}.` }] }); },
      () => { const t = pick([2, 5, 10, 3, 4]), b = R(2, 10); return T({ prompt: `${t} · ? = ${t * b}`, sub: `Hur många grupper med ${t} behövs för att få ${t * b}?`, answer: b, tag: 'delat', visual: '',
        scene: `Mix gissade ${t * b - t} och kastade sedan tärningen i soptunnan. 🗑️ Hur många ${t}-hopp behövs för att nå ${t * b}?`,
        steps: [{ text: `Räkna ${t}-hopp till ${t * b}.`, visual: V.numberLine({ min: 0, max: t * b, step: t, labels: 'all', hops: Array.from({ length: b }, (_, i) => [i * t, (i + 1) * t, '']) }) }, { text: `Det blev ${b} hopp.` }] }); },
      () => { const n = R(2, 5), e = pick([2, 3, 4, 5]); const ctx = pick([['bilar', 'hjul', 4], ['spindlar', 'ben', 8], ['händer', 'fingrar', 5], ['cyklar', 'hjul', 2]]); return T({ prompt: `Hur många ${ctx[1]} har ${n} ${ctx[0]}?`, answer: n * ctx[2], tag: 'ganger', visual: V.groups(n, ctx[2]),
        scene: `Mix räknade bara ${ctx[1]} på en av ${ctx[0]}na. Resten fick gå barfota! 🦶 ${n} grupper med ${ctx[2]} i varje.`,
        steps: [{ text: `${n} · ${ctx[2]} = ${Array(n).fill(ctx[2]).join(' + ')}.` }, { text: `= ${n * ctx[2]}.` }] }); }
    ]
  ];

  // ---------- 4. Bråk och delar ----------
  const fn = { 2: 'halvor', 3: 'tredjedelar', 4: 'fjärdedelar', 5: 'femtedelar', 6: 'sjättedelar', 8: 'åttondelar' };
  const a4 = [
    [
      () => { const eq = Math.random() < .5; return T({ prompt: `Är pizzan delad i halvor?`, visual: V.pizza(2, 1, !eq), choices: ['Ja', 'Nej'], answer: eq ? 'Ja' : 'Nej', tag: 'brak_lika',
        scene: `Mix delade en kaka med sin kompis men tog själv den stora biten. "Det där var inte rättvist!" ropade kompisen. 🍰 Halvor måste vara lika stora.`,
        steps: [{ text: `Halvor = 2 lika stora delar. Är delarna lika stora här?`, visual: V.pizza(2, 1, !eq) }, { text: eq ? 'Ja, de är lika stora.' : 'Nej, den ena är större.' }] }); },
      () => { const p = pick([2, 3, 4, 6, 8]); return T({ prompt: `Hur många lika delar är pizzan delad i?`, visual: V.pizza(p, 0), answer: p, tag: 'brak_namn',
        scene: `Mix räknade samma bit två gånger och lovade bort fler bitar än det fanns. Pizzakaos! 🍕 Räkna varje bit en gång, gärna med fingret.`,
        steps: [{ text: `Räkna bitarna: 1, 2, 3 …`, visual: V.pizzaAnim(p, 0) }, { text: `Det är ${p} delar. De heter ${fn[p]}.` }] }); },
      () => { const n = R(2, 6); return T({ prompt: `Det finns ${n * 2} prickar. Hälften ska färgas. Hur många?`, sub: `Hälften = två lika stora högar.`, visual: V.dots(n * 2, V.C.soft), answer: n, tag: 'brak_antal',
        scene: `Mix målade nästan alla rutor och fick färg i öronen! 🎨 Halva är lika många färgade som ofärgade.`,
        steps: [{ text: `Dela ut en i taget till två skålar.`, visual: V.share(n * 2, 2, 'bowl') }, { text: `${n} i varje hög.` }] }); }
    ],
    [
      () => { const p = pick([2, 3, 4]); return T({ prompt: `Hur stor del av pizzan är färgad?`, sub: `Räkna hur många lika bitar pizzan har.`, visual: V.pizza(p, 1), choices: ['1/2', '1/3', '1/4'], answer: `1/${p}`, tag: 'brak_namn',
        scene: `Mix trodde att alla bitar hette "en bit" och beställde fel tårta till kalaset. 🎂 Räkna alla delar: ${p} delar heter ${fn[p]}, och en är färgad.`,
        steps: [{ text: `Räkna alla bitarna. En av dem är färgad.`, visual: V.pizzaAnim(p, 1) }, { text: `Pizzan har ${p} lika delar. 1 är färgad = 1/${p}.` }] }); },
      () => { const d = pick([2, 3, 4]), e = R(2, 5), n = d * e; const nm = { 2: 'Hälften', 3: 'En tredjedel', 4: 'En fjärdedel' }[d]; return T({ prompt: `${nm} av ${n} kulor är hur många?`, visual: V.dots(n), answer: e, tag: 'brak_antal',
        scene: `Mix delade kulorna i ${d} högar men gjorde en hög jättestor. Den högen rullade iväg! 🎱 Alla ${d} högar ska vara lika stora.`,
        steps: [{ text: `Dela ut kulorna en i taget till ${d} skålar.`, visual: V.share(n, d, 'bowl') }, { text: `En hög = ${e}.` }] }); },
      () => { const p = pick([2, 3, 4]); return T({ prompt: `Hur många ${fn[p]} blir en hel pizza?`, sub: `Räkna bitarna.`, visual: V.pizza(p, p), answer: p, tag: 'brak_namn',
        scene: `Mix trodde att en hel pizza alltid har 8 bitar och väntade på bitar som aldrig kom. 🕰️ Räkna delarna i den här pizzan.`,
        steps: [{ text: `Räkna bitarna i hela pizzan.`, visual: V.pizzaAnim(p, p) }, { text: `${p} ${fn[p]} fyller hela pizzan.` }] }); }
    ],
    [
      () => { const [a, b] = shuffle([2, 3, 4, 6, 8]).slice(0, 2); const big = Math.min(a, b); return T({ prompt: `Vilken bit är störst?`, sub: `Båda pizzorna är lika stora.`, visual: V.pizza(a, 1) + V.pizza(b, 1), choices: [`1/${a}`, `1/${b}`], answer: `1/${big}`, tag: 'brak_jamfor',
        scene: `Mix valde 1/${Math.max(a, b)} "för ${Math.max(a, b)} är mer än ${big}!" och fick en pytteliten bit. Mix magen kurrade hela dagen! 🍕 Ju fler som delar, desto mindre bit.`,
        steps: [{ text: `Räkna bitarna. Fler bitar betyder mindre bitar.`, visual: V.pizzaAnim(a, 1) + V.pizzaAnim(b, 1) }, { text: `1/${big} = pizzan delad i ${big}. 1/${Math.max(a, b)} = delad i ${Math.max(a, b)}.`, visual: V.pizza(big, 1) + V.pizza(Math.max(a, b), 1) }, { text: `Färre delar ger större bitar: 1/${big}.` }] }); },
      () => { const d = pick([3, 4]), e = R(2, 4), n = d * e, k = R(2, d - 1); return T({ prompt: `${k}/${d} av ${n} prickar är hur många?`, sub: `Dela i ${d} lika högar och ta ${k} av dem.`, visual: V.dots(n), answer: k * e, tag: 'brak_antal',
        scene: `Mix tog bara en hög fast det stod ${k}/${d}. Mix kompisar fick vänta! ⏳ Dela i ${d} högar och ta ${k} av dem.`,
        steps: [{ text: `Dela ut i ${d} skålar. Sedan tar vi ${k} skålar.`, visual: V.share(n, d, 'bowl') }, { text: `${k} högar = ${k} · ${e} = ${k * e}.` }] }); },
      () => { const p = pick([2, 4, 3]); const k = R(1, p - 1); return T({ prompt: `Hur många ${fn[p]} fattas för att pizzan ska bli hel?`, sub: `Räkna de vita bitarna.`, visual: V.pizza(p, k), answer: p - k, tag: 'brak_namn',
        scene: `Mix trodde att pizzan var hel och bjöd in alla. Men det fattades bitar! 😮 Räkna de vita bitarna.`,
        steps: [{ text: `Räkna alla bitar. Hur många är vita?`, visual: V.pizzaAnim(p, k) }, { text: `${k} av ${p} är färgade, ${p - k} fattas.` }] }); }
    ]
  ];

  // ---------- Öppna utsagor inom 0–20 (lärarens önskemål 2026-12-10) ----------
  // Termer: [tal, minus?, saknas?]. Vänster och höger sida kring =. Svaret är det tal som saknas.
  function openEq(Ls, Rs, why) {
    const term = ([n, minus, missing]) => ({ n, minus: !!minus, missing: !!missing });
    const L = Ls.map(term), R2 = Rs.map(term);
    const txt = side => side.map((t, i) => `${i ? (t.minus ? ' − ' : ' + ') : ''}${t.missing ? '#' : t.n}`).join('');
    const full = `${txt(L)} = ${txt(R2)}`, [pre, post] = full.split('#');
    const ans = [...L, ...R2].find(t => t.missing).n;
    const val = side => side.reduce((n, t) => n + (t.minus ? -t.n : t.n), 0), v = val(L);
    const known = side => side.filter(t => !t.missing);
    const twoSided = L.length > 1 && R2.length > 1;
    const other = L.some(t => t.missing) ? R2 : L, mine = L.some(t => t.missing) ? L : R2;
    const otherTxt = other.length > 1 ? `${txt(other)} = ${v}` : `Ena sidan är ${v}`;
    // Vanligt fel: räkna ihop alla tal som syns, eller skriva summan av ena sidan
    const seen = [...known(L), ...known(R2)].map(t => t.n);
    let wrong = twoSided ? v : seen.reduce((n, x) => n + x, 0);
    if (!twoSided && wrong === ans) wrong = Math.abs(seen[0] - seen[1]);
    const hint = twoSided ? `Räkna ut ${txt(other)} först. Sedan: ${txt(mine).replace('#', '?')} ska också bli ${v}.`
      : why || `${txt(mine).replace('#', '?')} ska bli ${v}. Vilket tal fattas?`;
    return T({ prompt: full.replace('#', '___'), sub: `= betyder att det är lika mycket på båda sidor.`, answer: ans, tag: 'oppen',
      eq: [pre.trim(), 0, post.trim()].filter(x => x !== ''), parts: [{ answer: ans, hint }],
      visual: V.balanceEq(L, R2, false),
      scene: `Mix skrev ${wrong} på tomraden. Då blev det inte lika mycket på båda sidor, vågen tippade och Mix gled ner i bambuskogen! 🎋 Båda sidor ska vara ${v}.`,
      steps: [{ text: `Vågen ska väga lika. ${otherTxt}, så ${txt(mine).replace('#', '?')} ska också bli ${v}.`, visual: V.balanceEq(L, R2, true) },
        { text: `${full.replace('#', ans)}. Båda sidor är ${v}.` }] });
  }
  const oe = {
    // 17 = 15 + ___
    resPlus: () => { const c = R(8, 20), a = R(Math.max(1, c - 9), c - 1); return openEq([[c]], [[a], [c - a, 0, 1]], `Hur många fattas från ${a} till ${c}?`); },
    // ___ + 6 = 14 / 9 + ___ = 15
    plusMiss: () => { const c = R(8, 20), a = R(Math.max(1, c - 9), c - 1); return Math.random() < .5 ? openEq([[a], [c - a, 0, 1]], [[c]], `Hur många fattas från ${a} till ${c}?`) : openEq([[c - a, 0, 1], [a]], [[c]], `Vilket tal och ${a} blir ${c} tillsammans?`); },
    // 19 − ___ = 16
    minusMiss: () => { const a = R(9, 20), c = R(Math.max(0, a - 9), a - 1); return openEq([[a], [a - c, 1, 1]], [[c]], `Hur många ska bort från ${a} för att det ska bli ${c}? Räkna från ${c} upp till ${a}.`); },
    // ___ − 3 = 12
    minusFirst: () => { const b = R(1, 9), c = R(1, 20 - b); return openEq([[b + c, 0, 1], [b, 1]], [[c]], `Vilket tal blir ${c} när du tar bort ${b}? Tänk ${c} + ${b}.`); },
    // 16 = 19 − ___
    resMinus: () => { const a = R(9, 20), c = R(Math.max(1, a - 9), a - 1); return openEq([[c]], [[a], [a - c, 1, 1]], `Hur många ska bort från ${a} för att det ska bli ${c}?`); },
    // 12 + 3 = 8 + ___
    sumSum: () => { const S = R(9, 20), a = R(2, S - 2), b = S - a; let c = R(1, S - 1); if (c === a || c === b) c = c === 1 ? 2 : c - 1; if (c === a || c === b) c = Math.min(S - 1, c + 2); return openEq([[a], [b]], [[c], [S - c, 0, 1]]); },
    // 12 − 9 = 10 − ___
    diffDiff: () => { const a = R(10, 20), b = R(1, a - 1), D = a - b; let c = R(D + 1, 20); if (c === a) c = c > D + 1 ? c - 1 : Math.min(20, c + 1); return openEq([[a], [b, 1]], [[c], [c - D, 1, 1]]); },
    // 12 − 9 = ___ − 4
    diffFirst: () => { const a = R(10, 20), b = R(2, a - 1), D = a - b, d = R(1, Math.min(9, 20 - D)); return openEq([[a], [b, 1]], [[D + d, 0, 1], [d, 1]]); },
    // 8 + 7 = 20 − ___   /   15 − 6 = 4 + ___
    mixed: () => { if (Math.random() < .5) { const S = R(6, 18), a = R(1, S - 1), c = R(S + 1, 20); return openEq([[a], [S - a]], [[c], [c - S, 1, 1]]); } const a = R(10, 20), b = R(1, a - 2), D = a - b, c = R(1, D - 1); return openEq([[a], [b, 1]], [[c], [D - c, 0, 1]]); }
  };

  // ---------- 5. Likheter och mönster ----------
  const a5 = [
    [
      oe.resPlus, oe.plusMiss, oe.minusMiss,
      () => { const a = R(1, 6), b = R(1, 6), c = R(1, 6), d0 = a + b - c; const eq = Math.random() < .5 && d0 > 0; const d = eq ? d0 : Math.max(1, d0 + pick([1, 2, -1])); const isEq = c + d === a + b; return T({ prompt: `Väger båda sidorna lika mycket?`, sub: `Räkna ut varje sida.`, visual: V.balance(`${a} + ${b}`, `${c} + ${d}`, isEq ? 0 : (a + b > c + d ? -1 : 1)), choices: ['Ja', 'Nej'], answer: isEq ? 'Ja' : 'Nej', tag: 'likhet',
        scene: `Mix satte sig på gungbrädan utan att räkna och flög upp i ett träd! 🌳 Räkna båda sidorna: ${a + b} och ${c + d}.`,
        steps: [{ text: `Vänster: ${a} + ${b} = ${a + b}. Höger: ${c} + ${d} = ${c + d}.` }, { text: isEq ? 'Lika mycket, så våg är rak.' : 'Inte lika mycket.' }] }); },
      () => { const n = R(4, 10), a = R(1, n - 1); return T({ prompt: `${n} = ${a} + ?`, sub: `= betyder att båda sidorna är lika mycket. Vad ska stå i rutan?`, visual: V.balance(`${n}`, `${a} + ?`), answer: n - a, tag: 'likhet',
        scene: `Mix trodde att svaret alltid står sist och skrev ${n + a}. Vågen tippade och Mix landade i blåbärssylten! 🫐 Likhetstecknet betyder "väger lika mycket".`,
        steps: [{ text: `Vänster väger ${n}. Höger har ${a}. Fyll på tills det blir ${n}.`, visual: V.fillAnim(a, n - a, 1) }, { text: `${n - a}.` }] }); }
    ],
    [
      oe.minusFirst, oe.resMinus, oe.sumSum, oe.diffDiff,
      () => { const a = R(3, 9), s = R(a + 2, a + 9); return T({ prompt: `${a} + ? = ${s}`, sub: `Hur många fattas från ${a} till ${s}?`, visual: V.balance(`${a} + ?`, `${s}`), answer: s - a, tag: 'likhet',
        scene: `Mix lade ihop ${a} och ${s} och fick ${a + s}. Vågen tippade så kraftigt att Mix flög till månen! 🌙 Hur mycket fattas från ${a} till ${s}?`,
        steps: [{ text: `Hoppa från ${a} till ${s}.`, visual: V.numberLine({ min: a - 1, max: s + 1, labels: [a, s], hops: [[a, s, '?']] }) }, { text: `Avståndet är ${s - a}.` }] }); },
      () => { const a = R(3, 10), b = R(2, 8), c = R(1, a + b - 1); return T({ prompt: `${a} + ${b} = ? + ${c}`, sub: `Båda sidorna ska bli lika mycket. Räkna vänster sida först.`, visual: V.balance(`${a} + ${b}`, `? + ${c}`), answer: a + b - c, tag: 'likhet',
        scene: `Mix skrev ${a + b} i rutan och stod på gungbrädan. ${a + b} + ${c} på ena sidan och bara ${a + b} på andra. Mix flög upp i luften! 🎈 Båda sidor ska vara ${a + b}.`,
        steps: [{ text: `Räkna ut vänster sida först.`, visual: V.balanceAnim(`${a} + ${b}`, `? + ${c}`, a + b) }, { text: `Vänster: ${a} + ${b} = ${a + b}.` }, { text: `Höger ska också bli ${a + b}: ? + ${c} = ${a + b}, så ? = ${a + b - c}.` }] }); },
      () => { const s = pick([2, 5, 10, 3]), st = R(0, 20); const seq = [0, 1, 2, 3].map(i => st + i * s); return T({ prompt: `Vilket tal kommer sedan? ${seq.join(', ')}, ?`, answer: st + 4 * s, tag: 'monster',
        scene: `Mix hoppade på stenar över en bäck, alltid ${s} stenar i taget. Men nu tog Mix bara ett litet steg och plaskade i vattnet! 💦`,
        steps: [{ text: `Titta hur långt talen hoppar varje gång.`, visual: V.numberLine({ min: seq[0], max: seq[3] + s, step: s, labels: [seq[0]], hops: [[seq[0], seq[1], '+' + s], [seq[1], seq[2], '+' + s], [seq[2], seq[3], '+' + s]] }) }, { text: `Varje gång ökar det med ${s}.` }, { text: `${seq[3]} + ${s} = ${st + 4 * s}.` }] }); }
    ],
    [
      oe.sumSum, oe.diffDiff, oe.diffFirst, oe.mixed,
      () => { const s = pick([3, 4, 5, 6, 10]), st = R(1, 10), down = Math.random() < .3; const seq = [0, 1, 2, 3].map(i => down ? st + 40 - i * s : st + i * s); const right = (down ? '−' : '+') + s; return T({ prompt: `Hur ändras talen varje gång? ${seq.join(', ')} …`, sub: `+ betyder att talen växer, − att de minskar.`, choices: uniqChoices(right, ['+' + (s + 1), '−' + s, '+' + s, '+' + (s - 1)]), answer: right, tag: 'monster',
        scene: `Mix gissade en regel utan att titta och byggde en trappa där stegen var olika höga. Mix ramlade! 🪜 Räkna skillnaden mellan två tal i rad.`,
        steps: [{ text: `Titta hur talen hoppar.`, visual: V.numberLine({ min: Math.min(...seq) - s, max: Math.max(...seq) + s, step: s, labels: [seq[0]], hops: [[seq[0], seq[1], '?'], [seq[1], seq[2], '?'], [seq[2], seq[3], '?']] }) }, { text: `${seq[1]} − ${seq[0]} = ${seq[1] - seq[0]}.` }, { text: `Regeln är ${right}.` }] }); },
      () => { const a = R(10, 30), b = R(5, 15), c = R(2, b - 1); return T({ prompt: `${a} + ${b} − ${c} = ${a} + ?`, sub: `Titta: ${a} finns på båda sidorna.`, answer: b - c, tag: 'likhet', visual: V.balance(`${a}+${b}−${c}`, `${a} + ?`),
        scene: `Mix räknade ut ${a + b - c} och skrev det i rutan. Men ${a} står redan på högra sidan! Vågen gungade som en båt i storm. ⛵ Titta: ${a} finns på båda sidor.`,
        steps: [{ text: `Räkna ut vänster sida först.`, visual: V.balanceAnim(`${a}+${b}−${c}`, `${a} + ?`, a + b - c) }, { text: `Båda sidor har ${a}. Kvar på vänster: ${b} − ${c} = ${b - c}.` }] }); },
      () => { const moves = [[R(1, 3), 'höger'], [R(1, 3), 'upp']]; const x = moves[0][0], y = moves[1][0]; const others = [[y, x], [x + 1, y], [x, y + 1], [x + 1, y + 1]].filter(p => p[0] <= 4 && p[1] <= 4 && !(p[0] === x && p[1] === y)).filter((p, i, arr) => arr.findIndex(q => q[0] === p[0] && q[1] === p[1]) === i); const spots = shuffle([[x, y], ...others.slice(0, 2)]); const labels = ['A', 'B', 'C']; const marks = spots.map((p, i) => [p[0], p[1], labels[i]]); const right = labels[spots.findIndex(p => p[0] === x && p[1] === y)]; return T({ prompt: `Roboten går ${x} steg höger och sedan ${y} steg upp. Var hamnar den?`, visual: V.robotGrid(0, 0, marks), choices: labels.slice(0, spots.length), answer: right, tag: 'instruktion',
        scene: `Mix programmerade roboten men blandade ihop höger och upp. Roboten körde in i kylskåpet! 🤖 Gör ett steg i taget och peka.`,
        steps: [{ text: `Först ${x} steg höger, sedan ${y} steg upp. Där står ${right}.` }] }); }
    ]
  ];

  // ---------- 6. Form, mätning och tid ----------
  const timeName = (h, m) => { const nx = h % 12 + 1; if (m === 0) return `${h}`; if (m === 30) return `halv ${nx}`; if (m === 15) return `kvart över ${h}`; if (m === 45) return `kvart i ${nx}`; return `${h}:${m}`; };
  const a6 = [
    [
      () => { const s = pick(['cirkel', 'triangel', 'kvadrat', 'rektangel']); return T({ prompt: `Vilken form är det?`, visual: V.shape(s), choices: shuffle(['cirkel', 'triangel', 'kvadrat', 'rektangel']), answer: s, tag: 'form',
        scene: `Mix försökte rulla en ${s === 'cirkel' ? 'kvadrat' : 'triangel'} nerför backen. Den stod bara still och glodde! 😐 Räkna hörnen och titta på sidorna.`,
        steps: [{ text: { cirkel: 'Inga hörn, helt rund: cirkel.', triangel: '3 hörn: triangel.', kvadrat: '4 hörn och alla sidor lika långa: kvadrat.', rektangel: '4 hörn, två långa och två korta sidor: rektangel.' }[s] }] }); },
      () => { const a = R(2, 9), b = R(2, 9); if (a === b) return a6[0][1](); return T({ prompt: `Vilken orm är längst?`, visual: V.twoBars(a, b, 'Orm A', 'Orm B'), choices: ['Orm A', 'Orm B'], answer: a > b ? 'Orm A' : 'Orm B', tag: 'form',
        scene: `Mix valde den tjockaste ormen och trodde den var längst. Ormen skrattade så den knöt sig! 🐍 Titta på var ormarna slutar.`,
        steps: [{ text: `Båda börjar på samma ställe. Den som slutar längst bort är längst.` }] }); },
      () => { const s = pick([['triangel', 3], ['kvadrat', 4], ['rektangel', 4]]); return T({ prompt: `Hur många hörn har en ${s[0]}?`, visual: V.shape(s[0]), answer: s[1], tag: 'form',
        scene: `Mix räknade samma hörn två gånger och fick ${s[1] + 1}. Formen blev alldeles snurrig! 💫 Peka på varje hörn en gång.`,
        steps: [{ text: `Peka och räkna: ${s[1]} hörn.` }] }); }
    ],
    [
      () => { const h = R(1, 12), m = pick([0, 30]); const right = timeName(h, m); const wrongs = [timeName(h, m === 0 ? 30 : 0), timeName(h % 12 + 1, m), timeName((h + 10) % 12 + 1, m)]; return T({ prompt: `Vad är klockan?`, visual: V.clock(h, m), choices: uniqChoices(right, wrongs), answer: right, tag: 'klocka',
        scene: `Mix skulle till kalaset ${right} men kom en timme för sent. All tårta var slut! 🎂 Den korta visaren visar timmen. Står den mitt emellan två tal är det halv.`,
        steps: [{ text: `Titta hur visarna går runt. Den korta visar timmen.`, visual: V.clockAnim(h, m) }, { text: m === 0 ? `Långa visaren pekar på 12: hel timme. Korta pekar på ${h}.` : `Långa visaren pekar på 6: halv. Korta står mellan ${h} och ${h % 12 + 1}: halvvägs till ${h % 12 + 1}.`, visual: V.clock(h, m) }, { text: `Klockan är ${right}.` }] }); },
      () => { const L = R(3, 11); return T({ prompt: `Hur många cm lång är pennan?`, visual: V.ruler(0, L), answer: L, tag: 'matta',
        scene: `Mix började räkna på 1 och fick ${L + 1}. "Wow, min penna växte!" 📏 Pennan börjar vid 0, så läs av där den slutar.`,
        steps: [{ text: `Räkna centimetrarna från 0.`, visual: V.rulerAnim(0, L) }, { text: `Pennan börjar vid 0 och slutar vid ${L}.` }] }); },
      () => { const d = ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag']; const i = R(0, 6); return T({ prompt: `Vilken dag kommer efter ${d[i]}?`, choices: shuffle([d[(i + 1) % 7], d[(i + 6) % 7], d[(i + 2) % 7]]), answer: d[(i + 1) % 7], tag: 'form',
        scene: `Mix trodde att det var lördag och gick till skolan i pyjamas! 🩳 Säg veckodagarna i ordning.`,
        steps: [{ text: d.join(', ') + '.' }, { text: `Efter ${d[i]} kommer ${d[(i + 1) % 7]}.` }] }); },
      () => { const o = pick([['en fotboll', 'klot'], ['en konservburk', 'cylinder'], ['en tärning', 'kub'], ['en glasstrut', 'kon']]); return T({ prompt: `Vilken form har ${o[0]}?`, choices: shuffle(['klot', 'cylinder', 'kub', 'kon']), answer: o[1], tag: 'form',
        scene: `Mix försökte spela fotboll med en tärning. Den studsade åt alla håll! 🎲 Tänk på hur saken ser ut från alla håll.`,
        steps: [{ text: `${o[0][0].toUpperCase() + o[0].slice(1)} är formad som en ${o[1]}.` }] }); }
    ],
    [
      () => { const h = R(1, 12), m = pick([15, 45, 30]); const right = timeName(h, m); const wrongs = [timeName(h, m === 15 ? 45 : 15), timeName(h % 12 + 1, m), timeName(h, 30)]; return T({ prompt: `Vad är klockan?`, visual: V.clock(h, m), choices: uniqChoices(right, wrongs), answer: right, tag: 'klocka',
        scene: `Mix blandade ihop "kvart i" och "kvart över" och kom en halvtimme fel till simhallen. Bassängen var tom! 🏊 Långa visaren på 3 = kvart över. På 9 = kvart i.`,
        steps: [{ text: `Titta hur visarna går runt. Var står den långa?`, visual: V.clockAnim(h, m) }, { text: m === 15 ? `Långa visaren på 3: kvart över ${h}.` : m === 45 ? `Långa visaren på 9: kvart i ${h % 12 + 1}.` : `Långa visaren på 6: halv ${h % 12 + 1}.`, visual: V.clock(h, m) }] }); },
      () => { const h = R(1, 10), start = pick([[0, 30, 30], [15, 0, 45], [30, 0, 30], [45, 0, 15], [15, 45, 30]]); const sm = start[0], em = start[1], dur = start[2]; const eh = em === 0 ? h + 1 : h; return T({ prompt: `Hur många minuter är det från ${timeName(h, sm)} till ${timeName(eh, em)}?`, answer: dur, tag: 'klocka', visual: V.clock(h, sm),
        scene: `Mix trodde att det var en hel timme och väntade på busshållplatsen tills det snöade! ❄️ En kvart är 15 minuter och en halvtimme är 30.`,
        steps: [{ text: `Räkna kvartar: varje kvart är 15 minuter.` }, { text: `Det blir ${dur} minuter.` }] }); },
      () => { const q = pick([['dl', 'en liter', 10, 'enheter'], ['cm', 'en meter', 100, 'enheter'], ['minuter', 'en timme', 60, 'klocka'], ['g', 'ett kilo', 1000, 'enheter']]); return T({ prompt: `Hur många ${q[0]} är ${q[1]}?`, answer: q[2], tag: q[3],
        scene: `Mix skulle baka och hällde i ${q[0] === 'dl' ? '1 dl' : 'lite'} för lite. Kakan blev platt som en pannkaka! 🥞`,
        steps: [{ text: `${q[1][0].toUpperCase() + q[1].slice(1)} = ${q[2]} ${q[0]}.` }] }); },
      () => { const a = R(1, 4), L = R(3, 7); return T({ prompt: `Hur många cm lång är pennan?`, sub: `Pennan börjar inte vid 0. Räkna centimetrarna.`, visual: V.ruler(a, a + L), answer: L, tag: 'matta',
        scene: `Mix läste bara av där pennan slutade och fick ${a + L}. Men pennan börjar inte vid 0! 🤔 Räkna centimetrarna mellan start och slut.`,
        steps: [{ text: `Räkna centimetrarna från ${a}.`, visual: V.rulerAnim(a, a + L) }, { text: `Pennan går från ${a} till ${a + L}.` }, { text: `${a + L} − ${a} = ${L} cm.` }] }); }
    ]
  ];

  // ---------- 7. Tabeller och chans ----------
  const animals = [['hund', '🐶'], ['katt', '🐱'], ['häst', '🐴'], ['kanin', '🐰']];
  const a7 = [
    [
      () => { const n = R(3, 14); return T({ prompt: `Hur många streck är det?`, sub: `En bunt med ett snedstreck är 5.`, visual: V.tally(n), answer: n, tag: 'diagram',
        scene: `Mix räknade varje streck ett och ett och tappade bort sig vid åtta. Mix fick börja om tre gånger! 😵 En bunt med ett snedstreck är 5.`,
        steps: [{ text: `Räkna 5 i taget, sedan de lösa.`, visual: V.tallyAnim(n) }, { text: `Varje bunt är 5. Räkna 5, 10 ... och sedan de lösa.` }, { text: `Det blir ${n}.` }] }); },
      () => { const n = R(3, 9), m = R(2, 8); return T({ prompt: `Det finns ${n} orange och ${m} blå knappar. Hur många knappar är det tillsammans?`, visual: V.dots(n, V.C.fill) + V.dots(m, V.C.fill2), answer: n + m, tag: 'diagram',
        scene: `Mix räknade bara de röda och lät de blå rulla under soffan! 🛋️ Totalt betyder alla tillsammans.`,
        steps: [{ text: `${n} + ${m} = ${n + m}.` }] }); }
    ],
    [
      () => { const [A, B] = shuffle(animals).slice(0, 2); const a = R(2, 8), b = R(2, 8); return T({ prompt: `Barnen fick välja favoritdjur. Hur många valde ${A[0]}?`, visual: V.bars([[A[0], a, A[1]], [B[0], b, B[1]]], 9), answer: a, tag: 'diagram',
        scene: `Mix läste av fel stapel och köpte ${b} hundkex till ${b} katter. Katterna var inte glada! 😾 Följ stapelns topp rakt till vänster.`,
        steps: [{ text: `Stapeln för ${A[0]} slutar vid ${a}.` }] }); },
      () => { const [A, B] = shuffle(animals).slice(0, 2); let a = R(3, 9), b = R(1, 8); if (a <= b) [a, b] = [b + 1, a]; return T({ prompt: `Hur många fler valde ${A[0]} än ${B[0]}?`, sub: `Jämför staplarna: hur mycket högre är den ena?`, visual: V.bars([[A[0], a, A[1]], [B[0], b, B[1]]], 10), answer: a - b, tag: 'diagram',
        scene: `Mix lade ihop ${A[0]}arna och ${B[0]}arna och fick ett jättedjur som skrämde alla! 👹 "Fler" betyder skillnaden: biten som sticker upp.`,
        steps: [{ text: `Jämför staplarna. Hur mycket högre är den ena?`, visual: V.barsDiff([[A[0], a, A[1]], [B[0], b, B[1]]], 10, 0, 1) }, { text: `${A[0]}: ${a}, ${B[0]}: ${b}.` }, { text: `${a} − ${b} = ${a - b} fler.` }] }); }
    ],
    [
      () => { const q = pick([['Kan man slå en 7:a med en vanlig tärning?', 'omöjligt'], ['Blir det en siffra mellan 1 och 6 när man slår en tärning?', 'säkert'], ['Får man en sexa när man slår en tärning?', 'möjligt'], ['Kommer solen upp i morgon?', 'säkert'], ['Får man krona när man singlar slant?', 'möjligt'], ['Kan en katt bli en elefant?', 'omöjligt']]); return T({ prompt: q[0], choices: ['säkert', 'möjligt', 'omöjligt'], answer: q[1], tag: 'chans',
        scene: `Mix trodde fel och väntade hela natten vid tärningen. Mix somnade med näsan på bordet! 😴 Fråga dig: händer det alltid, ibland eller aldrig?`,
        steps: [{ text: `Alltid = säkert. Ibland = möjligt. Aldrig = omöjligt. Svaret är ${q[1]}.` }] }); },
      () => { const d = shuffle(animals).slice(0, 3).map(x => [x[0], R(1, 7), x[1]]); const tot = d.reduce((s, x) => s + x[1], 0); return T({ prompt: `Barnen valde favoritdjur. Hur många barn svarade sammanlagt?`, sub: `Lägg ihop alla staplar.`, visual: V.bars(d, 8), answer: tot, tag: 'diagram',
        scene: `Mix räknade bara den högsta stapeln och bjöd in för få till kalaset. Gästerna fick stå i kö! 🎉 Totalt = alla staplar ihop.`,
        steps: [{ text: d.map(x => x[1]).join(' + ') + ` = ${tot}.` }] }); },
      () => { const fav = pick(animals); return T({ prompt: `Klassen ska ta reda på vilket djur som är mest omtyckt. Vad gör man först?`, choices: shuffle(['Frågar alla och streckar', 'Ritar staplar direkt', 'Gissar']), answer: 'Frågar alla och streckar', tag: 'diagram',
        scene: `Mix ritade ett diagram utan att fråga någon. Det visade att alla älskade ${fav[0]}ar ${fav[1]}, men ingen hade sagt det! Först samlar man svar.`,
        steps: [{ text: `1. Fråga och strecka. 2. Räkna. 3. Rita diagram.` }] }); }
    ]
  ];

  // ---------- "Hur kan man tänka?" (förklaringsuppgift i prov) ----------
  const strategy = {
    1: [() => ({ prompt: 'Hur kan man snabbt se att 47 är 4 tiotal och 7 ental?', choices: shuffle(['4 buntar med 10 och 7 lösa', '4 + 7 pinnar', 'Räkna 47 pinnar en och en']), answer: '4 buntar med 10 och 7 lösa' })],
    2: [() => ({ prompt: 'Hur kan man räkna 8 + 5 smart?', choices: shuffle(['8 + 2 = 10, sedan 3 till', 'Räkna 1, 2, 3 ... från början', '8 − 5']), answer: '8 + 2 = 10, sedan 3 till' }),
        () => ({ prompt: 'Hur kan man räkna 52 − 27?', choices: shuffle(['Hoppa från 27 till 30, till 50, till 52', 'Ta 2 − 7 och 5 − 2', 'Lägga ihop 52 och 27']), answer: 'Hoppa från 27 till 30, till 50, till 52' })],
    3: [() => ({ prompt: 'Vad betyder 3 · 4?', choices: shuffle(['3 grupper med 4 i varje', '3 + 4', '34']), answer: '3 grupper med 4 i varje' })],
    4: [() => ({ prompt: 'Varför är 1/2 större än 1/4 av samma pizza?', choices: shuffle(['Färre delar ger större bitar', 'För att 4 är mer än 2', 'De är lika stora']), answer: 'Färre delar ger större bitar' })],
    5: [() => ({ prompt: 'Vad betyder = ?', choices: shuffle(['Båda sidor är lika mycket värda', 'Här kommer svaret', 'Plus']), answer: 'Båda sidor är lika mycket värda' })],
    6: [() => ({ prompt: 'Var ska linjalen börja när man mäter?', choices: shuffle(['Vid 0', 'Vid 1', 'Var som helst']), answer: 'Vid 0' })],
    7: [() => ({ prompt: 'Hur tar man reda på "hur många fler"?', choices: shuffle(['Jämför och räknar skillnaden', 'Lägger ihop', 'Väljer den högsta']), answer: 'Jämför och räknar skillnaden' })]
  };
  function strategyTask(area, level) {
    const s = pick(strategy[area])();
    return T(Object.assign(s, { area, level, tag: 'strategi', kind: 'strategi',
      scene: `Mix valde fel sätt att tänka och fick tankeknut i hjärnan! 🧠 Det smarta sättet är: "${s.answer}".`,
      steps: [{ text: `Rätt sätt: ${s.answer}.` }] }));
  }

  // ---------- Fler uppgifter, så att varje uppgiftstyp finns på flera nivåer (dec 2026) ----------
  // Läggs sist i varje nivå så att gamla index (och sparad arbetsgång per typ) inte flyttas.
  function via10Plus(a, b) {
    const up = a - a % 10 + 10, r = a + b - up;
    return T({ prompt: `${a} + ${b} = ?`, sub: `Hoppa först upp till ${up}.`, answer: a + b, tag: 'via10', visual: a < 10 ? V.tenFrames(a, b) : '',
      scene: `Mix glömde att det blev ett nytt tiotal och skrev ${a + b - 10}. Tian rymde ut genom fönstret! 🪟 Hoppa först upp till ${up}, sedan resten.`,
      steps: [{ text: `Hoppa till ${up}: ${a} + ${up - a} = ${up}.`, visual: V.numberLine({ min: a - 1, max: a + b + 1, labels: [a, up], hops: [[a, up, '+' + (up - a)], [up, a + b, '+' + r]] }) }, { text: `${b} är ${up - a} och ${r}. ${up} + ${r} = ${a + b}.` }] });
  }
  function fracCompare(pairs) {
    const [a, b] = shuffle(pick(pairs)), big = Math.min(a, b), small = Math.max(a, b);
    return T({ prompt: `Vilken bit är störst?`, sub: `Båda pizzorna är lika stora.`, visual: V.pizza(a, 1) + V.pizza(b, 1), choices: [`1/${a}`, `1/${b}`], answer: `1/${big}`, tag: 'brak_jamfor',
      scene: `Mix valde 1/${small} "för ${small} är mer än ${big}!" och fick en pytteliten bit. Mix mage kurrade hela dagen! 🍕 Ju fler som delar, desto mindre bit.`,
      steps: [{ text: `Räkna bitarna. Fler bitar betyder mindre bitar.`, visual: V.pizzaAnim(a, 1) + V.pizzaAnim(b, 1) }, { text: `Färre delar ger större bitar: 1/${big}.` }] });
  }
  function skipSeq(s, st) {
    const seq = [0, 1, 2, 3].map(i => st + i * s);
    return T({ prompt: `Vilket tal kommer sedan? ${seq.join(', ')}, ?`, sub: `Talen hoppar lika långt varje gång.`, answer: st + 4 * s, tag: 'monster',
      scene: `Mix hoppade på stenar över en bäck, alltid ${s} i taget. Men nu tog Mix ett för kort hopp och plaskade i vattnet! 💦`,
      steps: [{ text: `Titta hur långt talen hoppar varje gång.`, visual: V.numberLine({ min: seq[0], max: seq[3] + s, step: s, labels: [seq[0]], hops: [[seq[0], seq[1], '+' + s], [seq[1], seq[2], '+' + s], [seq[2], seq[3], '+' + s]] }) }, { text: `${seq[3]} + ${s} = ${st + 4 * s}.` }] });
  }

  // 1. Tal och tiotal
  a1[0].push(
    // 3: jämföra 0–20
    () => { const a = R(2, 20); let b = R(2, 20); if (a === b) b = a < 20 ? a + 1 : a - 1; const big = Math.max(a, b), sm = Math.min(a, b); return T({ prompt: `Vilket tal är störst?`, sub: `Talet som ligger längst bort från 0 på tallinjen är störst.`, choices: [String(a), String(b)], answer: big, tag: 'jamfora',
      scene: `Mix valde ${sm} och fick den minsta glassen i hela glasskiosken! 🍦 Titta på tallinjen: ${big} ligger längre bort från 0.`,
      steps: [{ text: `Leta upp båda talen på tallinjen.`, visual: V.numberLine({ min: 0, max: 20, labels: [0, a, b, 20], hops: [[0, sm, sm], [sm, big, '+' + (big - sm)]] }) }, { text: `${big} ligger längre bort. ${big} är störst.` }] }); },
    // 4: tiotal och ental 11–19
    () => { const o = R(1, 9); return T({ prompt: `1 tiotal och ${o} ental. Vilket tal är det?`, sub: `En bunt = 10 pinnar.`, visual: V.bundles(0, 1, o), answer: 10 + o, tag: 'tiotal',
      scene: `Mix räknade bunten som en enda pinne och fick ${1 + o}. Men en bunt är ju 10 pinnar! 🥢`,
      steps: [{ text: `Bunten är 10. Räkna vidare med de lösa: 11, 12 …`, visual: V.bundles(0, 1, o, true) }, { text: `10 och ${o} är ${10 + o}.` }] }); },
    // 5: tiokamrater som likhet
    () => { const n = R(1, 9); return T({ prompt: `${n} + ___ = 10`, sub: `Vilket tal och ${n} blir 10 tillsammans?`, visual: V.tenFrames(n), answer: 10 - n, tag: 'tiokamrat',
      scene: `Mix lade i för många ägg och kartongen gick inte att stänga! 🥚 Räkna de tomma rutorna, de visar vad som fattas till 10.`,
      steps: [{ text: `Fyll de tomma rutorna och räkna.`, visual: V.fillAnim(n, 10 - n, 1) }, { text: `${n} + ${10 - n} = 10. De är tiokamrater.` }] }); }
  );
  a1[1].push(
    // 4: tiotal till 100
    () => { const t = R(1, 9) * 10; return T({ prompt: `${t} + ___ = 100`, sub: `Tänk tiokamrater: ${t / 10} tior och hur många tior blir 10 tior?`, visual: V.bundles(0, t / 10, 0), answer: 100 - t, tag: 'tiokamrat',
      scene: `Mix tänkte ${t / 10} + ${10 - t / 10} = 10 men skrev bara ${10 - t / 10}. Då kom Mix inte ens till ${t + 10}! 😮 Det är tior: ${10 - t / 10} tior = ${100 - t}.`,
      steps: [{ text: `${t / 10} + ${10 - t / 10} = 10, så ${t / 10} tior och ${10 - t / 10} tior blir 10 tior.`, visual: V.numberLine({ min: 0, max: 100, step: 10, labels: [0, t, 100], hops: [[t, 100, '+' + (100 - t)]] }) }, { text: `${t} + ${100 - t} = 100.` }] }); },
    // 5: dela upp ett tvåsiffrigt tal
    () => { let n = R(21, 98); if (n % 10 === 0) n++; const t = n - n % 10, o = n % 10, first = Math.random() < .5; return T({ prompt: first ? `${n} = ${t} + ___` : `${n} = ___ + ${o}`, sub: `Dela upp talet i tiotal och ental.`, visual: V.bundles(0, t / 10, o), answer: first ? o : t, tag: 'tiotal',
      scene: `Mix skrev ${first ? n - t + 10 : t / 10} och då blev det inte ${n}. Pinnarna rullade ner från bordet! 🥢 ${t / 10} buntar är ${t}, och de lösa pinnarna är ${o}.`,
      steps: [{ text: `${n} är ${t / 10} tiotal och ${o} ental.`, visual: V.bundles(0, t / 10, o, true) }, { text: `${n} = ${t} + ${o}.` }] }); }
  );
  a1[2].push(
    // 3: jämföra tresiffriga tal
    () => { const a = R(101, 989); let b = Math.random() < .5 ? a - a % 100 + R(0, 99) : R(101, 989); if (b === a) b = a + 10; const right = a > b ? '>' : '<'; return T({ prompt: `Vilket stämmer?`, sub: `Jämför hundratalen först. Är de lika, jämför tiotalen.`, choices: [`${a} < ${b}`, `${a} = ${b}`, `${a} > ${b}`], answer: `${a} ${right} ${b}`, tag: 'jamfora',
      scene: `Mix tittade bara på sista siffran och bytte bort ${Math.max(a, b)} kronor mot ${Math.min(a, b)}. Snopet! 😅 Börja alltid med hundratalen.`,
      steps: [{ text: `Hundratal: ${Math.floor(a / 100)} och ${Math.floor(b / 100)}.${Math.floor(a / 100) === Math.floor(b / 100) ? ` Lika! Tiotal: ${Math.floor(a / 10) % 10} och ${Math.floor(b / 10) % 10}.` : ''}`, visual: V.bundles(Math.floor(a / 100), Math.floor(a / 10) % 10, a % 10) + V.bundles(Math.floor(b / 100), Math.floor(b / 10) % 10, b % 10) }, { text: `${a} ${right} ${b}.` }] }); },
    // 4: dela upp ett tresiffrigt tal
    () => { const h = R(1, 9), t = R(1, 9), o = R(1, 9), n = h * 100 + t * 10 + o; return T({ prompt: `${n} = ${h * 100} + ___ + ${o}`, sub: `Hundratal, tiotal och ental för sig.`, visual: V.bundles(h, t, o), answer: t * 10, tag: 'tiotal',
      scene: `Mix skrev ${t} på tomraden, men ${t} betyder ju ${t} tior! Tornet blev ${n - t * 10 + t} högt i stället för ${n}. 🏗️`,
      steps: [{ text: `${n} är ${h} hundratal, ${t} tiotal och ${o} ental.`, visual: V.bundles(h, t, o, true) }, { text: `${t} tiotal = ${t * 10}. ${n} = ${h * 100} + ${t * 10} + ${o}.` }] }); },
    // 5: hundrakamrater
    () => { let a = R(11, 89); if (a % 10 === 0) a += 3; const up = a - a % 10 + 10, wrong = (10 - Math.floor(a / 10)) * 10 + (10 - a % 10); return T({ prompt: `${a} + ___ = 100`, sub: `Hoppa först upp till helt tiotal.`, answer: 100 - a, tag: 'tiokamrat', visual: V.numberLine({ min: 0, max: 100, step: 10, labels: [0, 100], arrow: a }),
      scene: `Mix tog tiokamrater på både tiotalen och entalen och fick ${wrong}. Då blev det 110! 🤯 Hoppa upp till ${up} först, sedan tiohopp till 100.`,
      steps: [{ text: `Först ${up - a} upp till ${up}, sedan ${100 - up} till 100.`, visual: V.numberLine({ min: a - 3, max: 100, labels: [a, up, 100], hops: [[a, up, '+' + (up - a), V.C.fill], [up, 100, '+' + (100 - up), V.C.fill2]] }) }, { text: `${up - a} + ${100 - up} = ${100 - a}.` }] }); }
  );

  // 2. Plus och minus
  a2[0].push(
    oe.resPlus, oe.plusMiss, // 3, 4: vad fattas
    // 5: hela tiotal (10 + 4, 14 − 4)
    () => { const o = R(1, 9), plus = Math.random() < .5; return T({ prompt: plus ? `10 + ${o} = ?` : `${10 + o} − ${o} = ?`, sub: `En bunt = 10.`, visual: V.bundles(0, 1, o), answer: plus ? 10 + o : 10, tag: 'tiotalsplus',
      scene: plus ? `Mix räknade bunten som en enda pinne och fick ${1 + o}. 🥢 En bunt är 10!` : `Mix tog bort bunten i stället för de lösa pinnarna och fick ${o}. 🙃 Ta bort de ${o} lösa, då är bunten kvar.`,
      steps: [{ text: plus ? `Bunten är 10, sedan ${o} lösa: ${10 + o}.` : `${10 + o} är en bunt och ${o} lösa. Ta bort de lösa.`, visual: V.bundles(0, 1, o, true) }, { text: plus ? `10 + ${o} = ${10 + o}.` : `${10 + o} − ${o} = 10.` }] }); },
    // 6: tiotalsövergång, lätt (9 + 4, 8 + 5)
    () => { const a = pick([8, 9]); return via10Plus(a, R(11 - a, 6)); }
  );
  a2[1].push(
    oe.plusMiss, oe.resMinus, oe.minusFirst, // 7, 8, 9: vad fattas
    // 10: tal-familj till 20
    () => { const a = R(5, 9), b = R(11 - a, 9), s = a + b, takeA = Math.random() < .5; return T({ prompt: `Om ${a} + ${b} = ${s}, vad är då ${s} − ${takeA ? a : b}?`, sub: `Plus och minus hör ihop. Du behöver inte räkna om.`, answer: takeA ? b : a, tag: 'familj', visual: V.tenFrames(a, b),
      scene: `Mix började räkna från noll fast svaret redan stod i uppgiften. Mix blev så trött att Mix somnade på bambun! 😴 ${s} är ${a} och ${b}. Tar man bort den ena delen finns den andra kvar.`,
      steps: [{ text: `${s} är ${a} och ${b}. Ta bort ${takeA ? a : b}.`, visual: V.tenFrames(a, b) }, { text: `Kvar blir ${takeA ? b : a}. ${a} + ${b} = ${s}, ${s} − ${a} = ${b}, ${s} − ${b} = ${a}.` }] }); }
  );
  a2[2].push(
    oe.diffDiff, oe.mixed, oe.diffFirst, // 5, 6, 7: vad fattas
    // 8: tiotalsövergång med tvåsiffriga (38 + 5)
    () => { const a = R(2, 8) * 10 + R(5, 9); return via10Plus(a, R(11 - a % 10, 9)); },
    // 9: tiotalsövergång bakåt (43 − 6)
    () => { const a = R(3, 9) * 10 + R(1, 5), b = R(a % 10 + 1, 9), down = a - a % 10; return T({ prompt: `${a} − ${b} = ?`, sub: `Hoppa först ner till ${down}.`, answer: a - b, tag: 'via10',
      scene: `Mix vände på det och räknade ${b} − ${a % 10} i stället. Då blev svaret för stort och Mix fick bära hem för många kakor! 🍪 Hoppa ner till ${down} först, sedan resten.`,
      steps: [{ text: `Först ${a % 10} ner till ${down}, sedan ${b - a % 10} till.`, visual: V.numberLine({ min: a - b - 1, max: a + 1, labels: [a, down], hops: [[a, down, '−' + a % 10], [down, a - b, '−' + (b - a % 10)]] }) }, { text: `${b} är ${a % 10} och ${b - a % 10}. ${down} − ${b - a % 10} = ${a - b}.` }] }); },
    // 10: hela tiotal till och från tvåsiffriga (56 + 30, 86 − 30)
    () => { const n = R(11, 69), t = R(1, 9 - Math.floor(n / 10)) * 10, plus = Math.random() < .5, m = n + t; return T({ prompt: plus ? `${n} + ${t} = ?` : `${m} − ${t} = ?`, sub: `${t} är ${tior(t / 10)}. Bara tiotalen ändras.`, answer: plus ? m : n, tag: 'tiotalsplus',
      visual: plus ? V.bundles(0, Math.floor(n / 10), n % 10) + '<span class="plus">+</span>' + V.bundles(0, t / 10, 0) : V.bundles(0, Math.floor(m / 10), m % 10),
      scene: `Mix ${plus ? 'lade till' : 'tog bort'} ${t / 10} från entalen och fick ${plus ? n + t / 10 : m - t / 10}. Men ${t} är ${tior(t / 10)}! 🧱`,
      steps: [{ text: `Hoppa tiohopp ${plus ? 'framåt' : 'bakåt'}.`, visual: V.numberLine({ min: Math.min(n, m) - 2, max: Math.max(n, m) + 2, labels: [plus ? n : m], hops: Array.from({ length: t / 10 }, (_, i) => plus ? [n + i * 10, n + i * 10 + 10, '+10'] : [m - i * 10, m - i * 10 - 10, '−10']) }) }, { text: `${plus ? `${n} + ${t}` : `${m} − ${t}`} = ${plus ? m : n}.` }] }); }
  );

  // 3. Gånger och delat
  a3[0].push(
    // 3: lika stora grupper
    () => { const g = R(2, 4), e = R(2, 3); return T({ prompt: `${g} skålar med ${e} jordgubbar i varje. Hur många jordgubbar är det?`, sub: `Räkna ${e} i taget.`, visual: V.groups(g, e), answer: g * e, tag: 'ganger',
      scene: `Mix räknade bara skålarna och fick ${g}. Men jordgubbarna ligger ju i skålarna! 🍓`,
      steps: [{ text: `${g} grupper med ${e} i varje: ${Array(g).fill(e).join(' + ')}.`, visual: V.groups(g, e) }, { text: `= ${g * e}.` }] }); }
  );
  a3[1].push(
    // 3: dubbelt och hälften av större tal
    () => { if (Math.random() < .5) { const n = R(11, 45); const t = n - n % 10, o = n % 10; return T({ prompt: `Vad är dubbelt av ${n}?`, sub: `Dubbelt av tiotalen och dubbelt av entalen.`, answer: 2 * n, tag: 'dubbelt', visual: V.bundles(0, t / 10, o),
        scene: `Mix tog bara dubbelt av tiotalen och fick ${2 * t + o}. Entalen kände sig bortglömda! 😢 Både tiotal och ental ska bli dubbelt.`,
        steps: [{ text: `Dubbelt av ${t} = ${2 * t}. Dubbelt av ${o} = ${2 * o}.`, visual: V.talsort(n, n) }, { text: `${2 * t} + ${2 * o} = ${2 * n}.` }] }); }
      const h = R(3, 9) * 2 + pick([0, 20]), n = h * 2 > 98 ? 40 : h * 2; return T({ prompt: `Vad är hälften av ${n}?`, sub: `Dela i två lika stora delar.`, answer: n / 2, tag: 'dubbelt',
        scene: `Mix delade ${n} bambuskott med sin kompis men gav bort nästan alla! 🎋 Hälften betyder lika mycket var.`,
        steps: [{ text: `Vilket tal blir ${n} om man tar det två gånger? ${n / 2} + ${n / 2} = ${n}.`, visual: V.numberLine({ min: 0, max: n, step: n / 2, labels: [0, n / 2, n], hops: [[0, n / 2, n / 2], [n / 2, n, n / 2]] }) }, { text: `Hälften av ${n} är ${n / 2}.` }] }); }
  );
  a3[2].push(
    // 3: dela lika, textuppgift
    () => { const g = pick([2, 3, 4, 5]), e = R(3, 8), n = g * e; return T({ prompt: `${n} kakor ska delas lika på ${g} tallrikar. Hur många kakor blir det på varje?`, sub: `Tänk: ${g} · ? = ${n}.`, answer: e, tag: 'delat',
      scene: `Mix lade alla kakor på en tallrik. De andra tallrikarna stod tomma och såg ledsna ut! 🍪 Dela ut lika många till alla.`,
      steps: [{ text: `Varje varv får alla ${g} tallrikar en kaka. Hur många varv blir det till ${n}?`, visual: V.numberLine({ min: 0, max: n, step: g, labels: 'all', hops: Array.from({ length: e }, (_, i) => [i * g, (i + 1) * g, '']) }) }, { text: `Det blev ${e} varv, så ${e} kakor på varje.` }] }); },
    // 4: hoppa 3 och 4
    () => { const s = pick([3, 4]); const r = skipSeq(s, s * R(0, 4)); r.tag = 'skutt'; return r; }
  );

  // 4. Bråk och delar
  a4[1].push(() => fracCompare([[2, 4], [2, 3], [3, 4]])); // 3: jämföra halvor, tredjedelar, fjärdedelar

  // 5. Likheter och mönster
  a5[0].push(() => { const s = pick([1, 2, 2, 10]); return skipSeq(s, s === 10 ? R(0, 9) : R(0, 10)); }); // 5: talmönster

  // 6. Form, mätning och tid
  a6[0].push(() => { const h = R(1, 12), right = `klockan ${h}`; const w = [`klockan ${h % 12 + 1}`, `klockan ${(h + 10) % 12 + 1}`, `halv ${h % 12 + 1}`]; return T({ prompt: `Vad är klockan?`, sub: `Den korta visaren visar timmen.`, visual: V.clock(h, 0), choices: uniqChoices(right, w), answer: right, tag: 'klocka',
    scene: `Mix läste av den långa visaren och trodde att klockan var 12. Mix åt lunch till frukost! 🥪 Den korta visaren visar timmen.`,
    steps: [{ text: `Titta hur visarna går runt. Den korta visar timmen.`, visual: V.clockAnim(h, 0) }, { text: `Långa visaren pekar på 12: hel timme. Korta pekar på ${h}: klockan ${h}.` }] }); }); // 3: hel timme

  // 7. Tabeller och chans
  a7[0].push(() => { const d = shuffle(animals).slice(0, 3).map(x => [x[0], R(1, 7), x[1]]); if (d[0][1] === d[1][1] || d[0][1] === d[2][1] || d[1][1] === d[2][1]) { d[0][1] = 8; } const top = d.reduce((m, x) => x[1] > m[1] ? x : m); return T({ prompt: `Vilket djur valde flest barn?`, sub: `Leta efter den högsta stapeln.`, visual: V.bars(d, 8), choices: d.map(x => x[0]), answer: top[0], tag: 'diagram',
    scene: `Mix valde det djur som stod först och köpte fel gosedjur till alla! 🧸 Flest = den högsta stapeln.`,
    steps: [{ text: `Jämför staplarnas höjd. ${top[0][0].toUpperCase() + top[0].slice(1)} har högst stapel: ${top[1]}.` }] }); }); // 2: flest i diagram
  a7[1].push(() => { const n = R(12, 24); return T({ prompt: `Hur många streck är det?`, sub: `En bunt med ett snedstreck är 5.`, visual: V.tally(n), answer: n, tag: 'diagram',
    scene: `Mix räknade varje streck ett och ett och tappade bort sig vid tolv. 😵 Räkna 5, 10, 15 … och sedan de lösa.`,
    steps: [{ text: `Räkna 5 i taget, sedan de lösa.`, visual: V.tallyAnim(n) }, { text: `Det blir ${n}.` }] }); }); // 2: fler streck

  // ---------- Uppgiftstyper: barnet (eller föräldern) kan välja en typ i stället för Blandat ----------
  // lv: index i a1..a7 per nivå. Typer utan index på en nivå visas inte på den nivån.
  const TYPES = {
    1: [
      { id: 'tiokamrat', icon: '🔟', name: 'Tiokamrater', ex: ['7 + ___ = 10', '60 + ___ = 100', '35 + ___ = 100'], lv: [[0, 5], [4], [5]] },
      { id: 'tiotal', icon: '🧱', name: 'Tiotal och ental', ex: ['1 tiotal och 4 ental', 'Hur många tiotal i 47?', '3 hundratal, 2 tiotal, 5 ental'], lv: [[4], [0, 1], [0, 1]] },
      { id: 'delaupp', icon: '✂️', name: 'Dela upp tal', ex: ['8 är 3 och ?', '47 = 40 + ___', '365 = 300 + ___ + 5'], lv: [[1], [5], [4]] },
      { id: 'tallinje', icon: '📏', name: 'Tallinjen', ex: ['Talet före 14', 'Vart pekar pilen? 0–100', 'Vart pekar pilen? 0–1000'], lv: [[2], [2], [2]] },
      { id: 'jamfora', icon: '🐊', name: 'Jämföra tal', ex: ['Vilket är störst?', '41 > 29', '512 < 521'], lv: [[3], [3], [3]] }
    ],
    2: [
      { id: 'vadfattas', icon: '❓', name: 'Vad fattas?', ex: ['17 = 15 + ___', '19 − ___ = 16', '12 − 9 = 10 − ___'], lv: [[3, 4], [4, 5, 7, 8, 9], [5, 6, 7]], star: true },
      { id: 'grund', icon: '➕', name: 'Plus och minus till 20', ex: ['4 + 3', '', ''], lv: [[0, 2], [], []] },
      { id: 'via10', icon: '🔟', name: 'Tiotalsövergång', ex: ['9 + 4', '8 + 5, 13 − 6', '38 + 5, 43 − 6'], lv: [[6], [0, 1], [8, 9]] },
      { id: 'tiotal', icon: '🧱', name: 'Hela tiotal', ex: ['10 + 4', '40 + 30', '56 + 30'], lv: [[5], [2], [10]] },
      { id: 'familj', icon: '👨‍👩‍👧', name: 'Plus och minus hör ihop', ex: ['3 + 5 = 8, 8 − 5 = ?', '8 + 7 = 15, 15 − 7 = ?', ''], lv: [[1], [10], []] },
      { id: 'talsort', icon: '🧮', name: 'Talsort för sig', ex: ['', '45 + 23 = 60 + 8', '45 + 27 = 60 + 12'], lv: [[], [3], [0, 2]] },
      { id: 'skillnad', icon: '↔️', name: 'Skillnad på tallinjen', ex: ['', '100 − 74 = 6 + 20', '52 − 27'], lv: [[], [6], [1, 3]] },
      { id: 'overslag', icon: '🤔', name: 'Ungefär (överslag)', ex: ['', '', '38 + 41 ≈ 40 + 40'], lv: [[], [], [4]] }
    ],
    3: [
      { id: 'dubbelt', icon: '👯', name: 'Dubbelt och hälften', ex: ['Dubbelt av 4', 'Dubbelt av 23', ''], lv: [[0, 1], [3], []] },
      { id: 'hopp', icon: '🐸', name: 'Hoppa 2, 5, 10', ex: ['5, 10, 15, ?', '4 · 5', '3, 6, 9, ?'], lv: [[2], [1], [4]] },
      { id: 'ganger', icon: '✖️', name: 'Gånger', ex: ['3 skålar med 2', '3 · 4 i rutnät', '4 · 6 = 6 · ?'], lv: [[3], [0], [0, 2]] },
      { id: 'delat', icon: '🍪', name: 'Dela lika', ex: ['', '12 godisar på 3 pandor', '24 kakor på 4 tallrikar'], lv: [[], [2], [1, 3]] }
    ],
    4: [
      { id: 'lika', icon: '🍰', name: 'Lika stora delar', ex: ['Är det halvor?', '', ''], lv: [[0], [], []] },
      { id: 'namn', icon: '🍕', name: 'Namnge delar', ex: ['Hur många delar?', '1/3 är färgad', 'Hur många fattas?'], lv: [[1], [0, 2], [2]] },
      { id: 'antal', icon: '🔴', name: 'Del av ett antal', ex: ['Hälften av 8', '1/4 av 12', '2/3 av 9'], lv: [[2], [1], [1]] },
      { id: 'jamfor', icon: '⚖️', name: 'Jämföra bråk', ex: ['', '1/2 eller 1/4?', '1/3 eller 1/8?'], lv: [[], [3], [0]] }
    ],
    5: [
      { id: 'vadfattas', icon: '❓', name: 'Vad fattas?', ex: ['17 = 15 + ___', '___ − 3 = 12', '12 − 9 = ___ − 4'], lv: [[0, 1, 2, 4], [0, 1, 4], [2]], star: true },
      { id: 'balans', icon: '⚖️', name: 'Lika på båda sidor', ex: ['Väger det lika?', '12 + 3 = 8 + ___', '8 + 7 = 20 − ___'], lv: [[3], [2, 3, 5], [0, 1, 3, 5]] },
      { id: 'monster', icon: '🔁', name: 'Talmönster', ex: ['2, 4, 6, ?', '5, 10, 15, ?', 'Hur ändras talen?'], lv: [[5], [6], [4]] },
      { id: 'robot', icon: '🤖', name: 'Robotinstruktioner', ex: ['', '', '2 höger, 3 upp'], lv: [[], [], [6]] }
    ],
    6: [
      { id: 'former', icon: '🔷', name: 'Former', ex: ['Vilken form?', 'Klot, kub, cylinder', ''], lv: [[0, 2], [3], []] },
      { id: 'klocka', icon: '⏰', name: 'Klockan', ex: ['Hel timme', 'Hel och halv', 'Kvart i, kvart över'], lv: [[3], [0], [0, 1]] },
      { id: 'mata', icon: '📏', name: 'Mäta längd', ex: ['Vilken är längst?', 'Mät med linjal', 'Linjalen börjar inte på 0'], lv: [[1], [1], [3]] },
      { id: 'tid', icon: '📅', name: 'Dagar och enheter', ex: ['', 'Veckodagar', 'dl, liter, cm, meter'], lv: [[], [2], [2]] }
    ],
    7: [
      { id: 'streck', icon: '✏️', name: 'Streck och räkna', ex: ['Räkna strecken', 'Fler streck', ''], lv: [[0, 1], [2], []] },
      { id: 'diagram', icon: '📊', name: 'Läsa diagram', ex: ['Vilket djur flest?', 'Hur många fler?', 'Hur många totalt?'], lv: [[2], [0, 1], [1]] },
      { id: 'chans', icon: '🎲', name: 'Säkert, möjligt, omöjligt', ex: ['', '', 'Kan man slå en 7:a?'], lv: [[], [], [0]] },
      { id: 'undersok', icon: '📝', name: 'Göra en undersökning', ex: ['', '', 'Vad gör man först?'], lv: [[], [], [2]] }
    ]
  };
  // Typerna som finns på en nivå
  const typesAt = (area, level) => TYPES[area].filter(t => t.lv[level].length);
  const typeOf = (area, id) => TYPES[area].find(t => t.id === id);

  const GEN = { 1: a1, 2: a2, 3: a3, 4: a4, 5: a5, 6: a6, 7: a7 };

  // typeId: en uppgiftstyp från TYPES, eller tomt för Blandat
  function make(area, level, typeId) {
    // level 0..2
    const ty = typeId && typeOf(area, typeId);
    const pool = ty && ty.lv[level].length ? ty.lv[level] : GEN[area][level].map((_, i) => i);
    const gi = pick(pool);
    const t = GEN[area][level][gi]();
    t.area = area; t.level = level; t.answer = String(t.answer);
    t.gi = gi; t.type = `${area}.${level}.${t.tag || gi}.${gi}`; // uppgiftstyp för arbetsgången visa -> tillsammans -> själv
    t.ty = ty ? ty.id : (TYPES[area].find(x => x.lv[level].includes(gi)) || {}).id; // vald uppgiftstyp (för föräldravyn)
    t.pick = ty ? ty.id : ''; // vad barnet valde, så att en liknande uppgift blir samma typ
    t.key = t.prompt + '|' + t.answer;
    return t;
  }
  // Ett annat tal av samma typ, att visa som exempel första gången
  function example(t) {
    let e = null;
    for (let k = 0; k < 12; k++) { e = GEN[t.area][t.level][t.gi](); if (e.prompt !== t.prompt) break; }
    return e;
  }
  function makeSet(area, level, n, opts = {}) {
    const out = [], seen = new Set();
    let guard = 0;
    while (out.length < n && guard++ < 200) {
      let lv = level;
      if (opts.review && out.length >= n - opts.review && level > 0) lv = R(0, level - 1);
      const t = make(area, lv, opts.type);
      if (seen.has(t.key) && guard < 150) continue;
      seen.add(t.key); out.push(t);
    }
    return out;
  }
  // Startkoll: en Brons- och en Silveruppgift per område
  function startCheck() {
    const out = [];
    AREAS.forEach(a => { out.push(make(a.id, 0)); out.push(make(a.id, 1)); });
    return out;
  }
  function examSet(area, level) {
    const set = makeSet(area, level, 9, { review: level === 2 ? 2 : 0 });
    set.splice(R(3, 8), 0, strategyTask(area, level));
    return set;
  }

  window.Tasks = { AREAS, LEVELS, TAGS, TYPES, typesAt, typeOf, make, example, makeSet, startCheck, examSet, strategyTask };
})();
