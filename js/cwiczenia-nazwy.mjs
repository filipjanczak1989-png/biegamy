// NAZWY ćwiczeń, programów i technik oddechu (M3c, 1.11.2026) — JEDNO źródło dla zawodnik.html (zakładka Ćwiczenia,
// obwód, oddech) i EF okienko (katalog: „core" → karta programu). Od blizna-622 także skład programów, ich opis „po co”,
// ćwiczenia na jedną nogę albo stronę i ustawienia obwodu: czyta je też trening prowadzony przez Czesława na stanowisku
// (czeslaw-demo.html, js/czeslaw-trening.mjs). Od blizna-622b tu są też obrazki ćwiczeń (obrazy); opisy zostają w zawodnik.html.
// Od blizna-637 także fazy oddechu (oddechFazy) dla oddechu z Czesławem na stanowisku (js/czeslaw-oddech.mjs).
// Plik BEZ import/export, żeby działał i jako zwykły <script src> (synchronicznie, przed
// głównym skryptem strony), i jako moduł (EF/testy: `import "…/js/cwiczenia-nazwy.mjs"` → globalThis).
// Klucze = deep linki istniejące w zawodnik.html: ?tab=cwiczenia&prog=<programy> / &breath=<oddech>.
globalThis.BM_CWICZENIA_NAZWY = {
  "cwiczenia": {
    "przysiad": "Przysiady",
    "wykrok": "Wykroki",
    "wykrokRotacja": "Wykrok z rotacją",
    "mostek": "Mostek",
    "mostekJednonoz": "Mostek jednonóż",
    "plank": "Deska",
    "plankBok": "Deska bokiem",
    "deadBug": "Martwy robak",
    "jaskolka": "Jaskółka",
    "wspiecia": "Wspięcia na palce",
    "pompki": "Pompki",
    "pompkiKolana": "Pompki na kolanach",
    "superman": "Superman",
    "pompkiDiament": "Pompki diamentowe",
    "brzuszki": "Brzuszki",
    "russianTwist": "Skręty tułowia"
  },
  "programy": {
    "rozgrzewka": "Rozgrzewka biegacza",
    "core": "Core dla biegacza",
    "nogi": "Siła nóg",
    "gora": "Góra ciała",
    "stabilizacja": "Stabilizacja i równowaga",
    "pelny": "Pełny zestaw"
  },
  "oddech": {
    "478": "4-7-8",
    "box": "Box",
    "wim": "Oddech mocy"
  },
  // blizna-628: dawne nazwy. Strona ich nie pokazuje; katalog Okienka szuka także po nich, żeby pytanie „plank”
  // albo „dead bug” dalej trafiało. Klucze = klucze z "cwiczenia" albo z "oddech" (blizna-628b: dawna nazwa techniki wim).
  "synonimy": {
    "mostek": ["Glute bridge"],
    "plank": ["Plank"],
    "plankBok": ["Side plank"],
    "deadBug": ["Dead bug"],
    "russianTwist": ["Russian twist"],
    "wim": ["Wim Hof", "Wim Hofa"]
  },
  // blizna-622: jedna lista dla zakładki Wzmacnianie (zawodnik.html) i treningu Czesława na stanowisku. Skład = kolejność ćwiczeń
  // w programie; poCo = zdanie pod nazwą programu; strony = ćwiczenia, przy których w połowie pracy pada „zmień nogę/stronę”;
  // obwod = czasy w sekundach i rundy, zakres = [od, do, krok] jak suwaki w oknie obwodu.
  "sklad": {
    "rozgrzewka": ["przysiad", "wykrok", "wykrokRotacja", "mostek"],
    "core": ["plank", "plankBok", "deadBug", "mostek", "brzuszki", "russianTwist"],
    "nogi": ["przysiad", "wykrok", "mostekJednonoz", "wspiecia"],
    "gora": ["pompki", "pompkiKolana", "pompkiDiament", "superman"],
    "stabilizacja": ["jaskolka", "plankBok", "mostekJednonoz", "deadBug"],
    "pelny": ["przysiad", "wykrok", "wykrokRotacja", "mostek", "mostekJednonoz", "plank", "plankBok", "deadBug", "jaskolka", "wspiecia", "pompki", "pompkiKolana", "pompkiDiament", "superman", "brzuszki", "russianTwist"]
  },
  "poCo": {
    "rozgrzewka": "Aktywacja przed biegiem: obudź mięśnie i stawy.",
    "core": "Mocny środek to stabilny bieg i mniej kontuzji.",
    "nogi": "Moc i wytrzymałość nóg, lepsza ekonomia biegu.",
    "gora": "Klatka, ramiona, plecy: siła górnej połowy.",
    "stabilizacja": "Równowaga i kontrola, ochrona przed urazami.",
    "pelny": "Kompletny trening, wszystkie ćwiczenia."
  },
  "strony": { "wykrok": "noga", "wykrokRotacja": "strona", "mostekJednonoz": "noga", "plankBok": "strona", "jaskolka": "noga" },
  "obwod": {
    "praca": 40, "przerwa": 20, "rundy": 2, "przygotowanie": 10,
    "zakres": { "praca": [20, 60, 5], "przerwa": [10, 40, 5], "rundy": [1, 5, 1] }
  },
  // blizna-622b: obrazki ćwiczeń, pliki w biegamy-assets (adres jak EX_BASE w zawodnik.html). img = jedno zdjęcie, frames = klatki
  // przełączane co 700 ms, opcjonalnie anim = film w pętli (zdjęcie zostaje w zapasie). Czytają je karta ćwiczenia i obwód w zawodnik.html
  // (blok M3c) oraz trening Czesława na stanowisku (duży obrazek w trakcie, miniatury na liście przed treningiem).
  "obrazy": {
    "przysiad": { "img": "exercise-przysiad.webp" },
    "wykrok": { "img": "exercise-wykrok.webp" },
    "wykrokRotacja": { "img": "exercise-wykrok-rotacja.webp" },
    "mostek": { "img": "exercise-mostek.webp" },
    "mostekJednonoz": { "img": "exercise-mostek-jednonoz.webp" },
    "plank": { "img": "exercise-plank.webp" },
    "plankBok": { "img": "exercise-plank-bok.webp" },
    "deadBug": { "img": "exercise-dead-bug.webp" },
    "jaskolka": { "img": "exercise-jaskolka.webp" },
    "wspiecia": { "img": "exercise-wspiecia.webp" },
    "pompki": { "frames": ["exercise-pompki-1.webp", "exercise-pompki-2.webp", "exercise-pompki-3.webp"] },
    "pompkiKolana": { "frames": ["exercise-pompki-kolana-1.webp", "exercise-pompki-kolana-2.webp", "exercise-pompki-kolana-3.webp"] },
    "superman": { "frames": ["exercise-superman-1.webp", "exercise-superman-2.webp", "exercise-superman-3.webp"] },
    "pompkiDiament": { "frames": ["exercise-pompki-diament-1.webp", "exercise-pompki-diament-2.webp", "exercise-pompki-diament-3.webp"] },
    "brzuszki": { "frames": ["exercise-brzuszki-1.webp", "exercise-brzuszki-2.webp", "exercise-brzuszki-3.webp"] },
    "russianTwist": { "frames": ["exercise-russian-twist-1.webp", "exercise-russian-twist-2.webp", "exercise-russian-twist-3.webp"] }
  },
  // blizna-637: fazy technik oddechu (cykle, [rodzaj, sekundy]) dla oddechu prowadzonego przez Czesława na stanowisku (js/czeslaw-oddech.mjs).
  // Te same liczby co BREATH_TECHNIQUES w zawodnik.html (test blizna-637 pilnuje równości). Oddechu mocy tu nie ma: na stanowisku go nie prowadzimy.
  "oddechFazy": {
    "478": { "cykle": 4, "fazy": [["wdech", 4], ["zatrzymanie", 7], ["wydech", 8]] },
    "box": { "cykle": 6, "fazy": [["wdech", 4], ["zatrzymanie", 4], ["wydech", 4], ["zatrzymanie", 4]] }
  }
};
