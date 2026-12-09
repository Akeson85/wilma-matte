# Pandamatte

En webbapp för matte i åk 2 enligt Lgr22, byggd för att visa *varför* uträkningar fungerar. Den körs i webbläsaren på en surfplatta och fungerar utan internet när den väl är installerad.

## Vad appen gör

- **7 områden × 3 nivåer** (Brons, Silver, Guld): Tal och tiotal, Plus och minus, Gånger och delat, Bråk och delar, Likheter och mönster, Form/mätning/tid, Tabeller och chans.
- **Bilder som visar tänkandet:** tioramar, buntar om tio, tallinjer med hopp, rutnät, balansvåg, pizzor, klocka, linjal och stapeldiagram.
- **Fel svar:** Pandan Mix (som barnet kan döpa om) gör samma misstag i en rolig scen, och sedan blir det ett nytt försök. Vid andra felet går man igenom lösningen steg för steg.
- **Startkoll:** 14 uppgifter som visar var i varje område barnet ska börja.
- **Prov:** 10 uppgifter, minst 8 rätt. Ett av dem är en "hur kan man tänka?"-fråga. Ett klarat prov ger en medalj och visar priset som föräldern har skrivit in.
- **Föräldravy (PIN-kod):** aktivitet per dag, säkerhet per område, de vanligaste felen med tips från föräldraguiden, priser och säkerhetskopia.
- **Utskrifter:** A4-blad med 12 nya uppgifter och facit.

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
- `sw.js`: offline-läge (höj `VERSION` när filer ändras)
