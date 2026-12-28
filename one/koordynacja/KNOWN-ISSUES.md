# Rejestr problemów

P0: utrata danych, cudze dane albo zagrożenie zdrowia. P1: blokuje codzienne używanie. P2: przeszkadza. „Naprawione” czeka na odbiór Astry Cloud IV.

| ID | Waga | Stan | Opis | Właściciel | Dowód |
|---|---|---|---|---|---|
| ALFA-01 | P1 | otwarte, decyzja Dyrektora | One na telefonie działa tylko przy włączonym domowym komputerze, w domowej sieci, przez certyfikat domowy i w sesji 60 minut. Na treningu nie ma czego otworzyć | Klaudiusz I | `zywe/brama.mjs`, `hosting/HOSTING.md` |
| ALFA-02 | P1 | otwarte | Na prawdziwym serwerze działa inny produkt niż ten, który ocenia Dyrektor: bez Wiesława, bez Dzisiaj jako ekranu startowego i z osobnym mechanizmem aktualizacji | Klaudiusz I | `serwer.mjs` (`profilDnia`, `mostCzeslawa`), `moduly.mjs` |
| ALFA-03 | P1 | otwarte | Bez sieci osobista Alfa nie pokazuje planu. Pierwsza aplikacja pokazuje Dziś i Plan z ostatniego odczytu | Astra Cloud III | `convergence/bez-internetu.mjs`, `js/dzis-offline.js` |
| ALFA-04 | P1 | otwarte | Dwa fizyczne telefony, instalacja, restart i odsłuch polskiego głosu bez odbioru | Astra Lokalna | `NOT TESTED` w odbiorze Janusza |
| ALFA-05 | P1 | otwarte | Centrum ma numer wydania wpisany w kodzie i uruchamia 1.2.3, gdy zespół ocenia nowsze | Astra Lokalna | `REJESTR-WYDAN.json`, `wydanie.mjs sprawdz` |
| JAN-003 | P1 | naprawione, czeka na odbiór | Wpisany bieg znikał po 5 minutach bez sieci | Klaudiusz I | `alpha/mobile/proba-szkicu.py` |
| GC2-01 | P0 w 1.2.4 | naprawione, czeka na odbiór | „Boli mnie w klatce”, potem „co mam robić?”: 1.2.4 odpowiada „Dziś w planie: Spokojny bieg 8 km”. Tak samo po słowach o niechęci do życia, gorączce i ciąży. Poprawka istniała od 27 grudnia i nie weszła do wydania | Klaudiusz I | `czeslaw-objawy.test.mjs`, `czeslaw-kryzys.test.mjs`, `human/rozmowa.test.mjs` |
| UPD-01 | P1 | naprawione, czeka na odbiór | Powód nieudanej aktualizacji znikał, puste pole rozmowy wstrzymywało wydanie, otwarta aplikacja nie dowiadywała się o powrocie | Klaudiusz I | `alpha/mobile/egzamin.py` z awariami |
| J2-006, 007, 008 | P2 | naprawione, czeka na odbiór | Data startu, rekord po poprawce, sens skipów | Klaudiusz I | `janusz/blind.mjs`, `czeslaw-poczatek.test.mjs` |
| CHR-01 | P2 | naprawione | `trasa-tydzien` zakładała inny dzień niż poniedziałek, `--pokaz` ginął po zerwanym połączeniu przeglądarki z pośrednikiem prób | Klaudiusz I | `convergence/siec.mjs`, `proba-trasy.py` |
| UX-01 | P2 | otwarte | 26 ekranów zawodnika. Trening ma 27 przycisków na jednym ekranie | Astra Cloud II | pomiar w `AUDYT.md` |
| UX-02 | P2 | otwarte | Ekran Ja ma inną paletę niż reszta | Astra Cloud II | |
| JAN-001 | P2 | nie odtwarza się na Linuksie | Mignięcie starego układu przed Dzisiaj. Sprawdzić na Windows | Astra Lokalna | film |
| PERF-01 | P2 | otwarte | Układ UHD 605 i World. Pomiar tylko na urządzeniu | Astra Lokalna | |
| DOC-01 | P2 | otwarte | 216 dokumentów i 262 tysiące słów w `one/`. Nikt tego nie przeczyta | Klaudiusz I | |
| GC-08 | P2 | otwarte, decyzja Dyrektora | Czy bieg należy do osoby, czy do organizacji | Dyrektor | |
