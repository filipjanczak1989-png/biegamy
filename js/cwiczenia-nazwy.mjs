// NAZWY ćwiczeń, programów i technik oddechu (M3c, 1.11.2026) — JEDNO źródło dla zawodnik.html (zakładka Ćwiczenia,
// obwód, oddech) i EF okienko (katalog: „core" → karta programu). Tylko nazwy i klucze; obrazki, opisy i dawki
// zostają w zawodnik.html. Plik BEZ import/export, żeby działał i jako zwykły <script src> (synchronicznie, przed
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
  }
};
