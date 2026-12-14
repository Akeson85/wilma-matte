# Pandamatte

En webbapp för matte i åk 2 enligt Lgr22, byggd för att visa *varför* uträkningar fungerar. Den körs i webbläsaren på en surfplatta och fungerar utan internet när den väl är installerad.

## Vad appen gör

- **7 områden × 3 nivåer** (Brons, Silver, Guld): Tal och tiotal, Plus och minus, Gånger och delat, Bråk och delar, Likheter och mönster, Form/mätning/tid, Tabeller och chans.
- **Bilder som visar tänkandet:** tioramar, buntar om tio, tallinjer med hopp, rutnät, balansvåg, pizzor, klocka, linjal och stapeldiagram.
- **Fel svar:** Pandan Mix (som barnet kan döpa om) gör samma misstag i en rolig scen, och sedan blir det ett nytt försök. Vid andra felet går man igenom lösningen steg för steg.
- **Välj vad du vill träna:** Under varje nivå kan man välja 🎲 Blandat eller en enda uppgiftstyp, till exempel ❓ Vad fattas? (17 = 15 + ___), 🔟 Tiotalsövergång eller ↔️ Skillnad på tallinjen. I föräldravyn (⭐ Välj träning) kan föräldern stjärnmärka typer. De syns då som knappar på startsidan och överst i valet, och där står också hur stor del barnet klarat direkt per typ. Utskrifterna kan också göras för en enda typ.
- **Startkoll:** 14 uppgifter som visar var i varje område barnet ska börja.
- **Prov:** 10 uppgifter, minst 8 rätt. Ett av dem är en "hur kan man tänka?"-fråga. Ett klarat prov ger en medalj och visar priset som föräldern har skrivit in.
- **Föräldravy (PIN-kod):** aktivitet per dag, säkerhet per område, de vanligaste felen med tips från föräldraguiden, priser och säkerhetskopia.
- **Utskrifter:** A4-blad med 12 nya uppgifter och facit.
- **Pandahuset (3D):** Barnet styr pandan genom en villa med hall, barnrum, vardagsrum, kök, matsal, badrum, verkstad och spelrum, ett rum per matteområde. Man drar med fingret var som helst på skärmen (eller piltangenter/WASD på dator). Ställer man sig på den lysande mattan i ett rum öppnas samma övningar och prov som i menyn. Barnrummet, vardagsrummet och köket är öppna från start. De andra fyra öppnas i tur och ordning med en nyckel: när barnet har 1, 2, 3 och 4 medaljer från prov kan hon lösa en nyckeluppgift (tre uppgifter från rummets område) vid dörren. Klarade prov syns som pokaler i rummen. I huset finns saker att leka med (boll, tv, lampa, badanka, klossar, tärningar, klocka m.m.) och 10 gömda sifferkort som visar sin tiokamrat. Genom ytterdörren kommer man ut i trädgården. Där, och i köket, finns lekar där pandan räknar i hopp: gungan (2-steg till 20), sandslottet (5-steg till 50), fiskdammen (3-steg till 30), studsmattan (10-steg till 100) och muffinsbaket i köket (4-steg till 20). En stjärna visar var lekarna finns. Ljudet (🔊) går att stänga av uppe i hörnet. **Vinster:** för varje medalj vinner barnet något nytt. Möbler och saker hamnar i 🏪 Affären, där hon väljer en sak och ställer ut den var hon vill (den kan vridas, flyttas och tas in igen, platserna sparas på plattan). Vissa vinster är familjemedlemmar som flyttar in och går omkring: pandabarn, partner, bebis, mormor och en kattunge, och barnet döper dem. Kläder till pandan vinns med bambu och finns i garderoben i entrén. 🎥-knappen växlar mellan vy ovanifrån och bakom pandan. **Övervåningen** är ett stort pris: vid 7 medaljer öppnas trappan i hallen till sovrummet, biblioteket, lekloftet med bollhav, musikrummet och en takterrass. Vinster kan ställas ut även där uppe. Väggar som skymmer pandan blir genomskinliga. Grafiken sänks automatiskt om plattan inte orkar. En testspelare har alla rum öppna. "📋 Meny" går tillbaka till det vanliga menyläget.

Allt sparas bara lokalt på surfplattan (localStorage). Barnets namn skrivs in i föräldravyn och finns inte i koden.

## Installera på en Android-surfplatta

1. Öppna appens adress i **Chrome** på plattan.
2. Tryck på menyn **⋮** och välj **Installera app** (eller **Lägg till på startskärmen**).
3. Starta appen från ikonen. Den öppnas i helskärm och fungerar utan internet.

## Utveckling

Det är ren HTML, CSS och JavaScript utan byggsteg. Starta lokalt med `python3 -m http.server` och öppna http://localhost:8000.

- `js/tasks.js`: uppgiftsgeneratorer, Mix-scener, steg-för-steg-hjälp och feltyper
- `js/svg.js`: alla bilder
- `js/app.js`: skärmar och flöden
- `js/store.js`: sparning
- `js/house.js`: pandahusets regler (vilka rum som är öppna, nycklar)
- `src/house3d.js`, `src/house/world.js` (villan, möbler, saker att leka med, sifferkort), `src/house/kit.js` (byggklossar, mönster, sammanslagning), `src/house/panda.js` (pandan): 3D-scenen med Three.js. Panda, möbler och rum är byggda av enkla former i koden, men läggs en fil `models/panda.glb` in används den som panda i stället (se `models/README.md`). Den byggs till `js/house3d.js` (det enda byggsteget): `npm install` och sedan `npm run build:house`.
- `sw.js`: offline-läge (höj `VERSION` när filer ändras)
