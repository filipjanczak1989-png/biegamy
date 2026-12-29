# Rejestr problemów

P0: utrata danych, cudze dane albo zagrożenie zdrowia. P1: blokuje codzienne używanie. P2: przeszkadza. „Naprawione” czeka na odbiór Astry Cloud IV.

| ID | Waga | Stan | Opis | Właściciel | Dowód |
|---|---|---|---|---|---|
| ALFA-01 | P1 | otwarte, decyzja Dyrektora | One na telefonie działa tylko przy włączonym domowym komputerze, w domowej sieci, przez certyfikat domowy i w sesji 60 minut. Na treningu nie ma czego otworzyć | Klaudiusz I | `zywe/brama.mjs`, `hosting/HOSTING.md` |
| ALFA-02 | P1 | otwarte | Na prawdziwym serwerze działa inny produkt niż ten, który ocenia Dyrektor: bez Wiesława, bez Dzisiaj jako ekranu startowego i z osobnym mechanizmem aktualizacji | Klaudiusz I | `serwer.mjs` (`profilDnia`, `mostCzeslawa`), `moduly.mjs` |
| ALFA-03 | P1 | otwarte | Bez sieci osobista Alfa nie pokazuje planu. Pierwsza aplikacja pokazuje Dziś i Plan z ostatniego odczytu | Astra Cloud III | `convergence/bez-internetu.mjs`, `js/dzis-offline.js` |
| ALFA-04 | P1 | otwarte | Dwa fizyczne telefony, instalacja, restart i odsłuch polskiego głosu bez odbioru | Astra Lokalna | `NOT TESTED` w odbiorze Janusza |
| ALFA-05 | P1 | otwarte | Centrum ma numery wydań wpisane w kodzie. Główny przycisk uruchamia 6dc69308 (1.0.2), osobny przycisk 1.2.3, a zespół ocenia nowsze | Astra Lokalna | `REJESTR-WYDAN.json`, `wydanie.mjs sprawdz` |
| JAN-003 | P1 | naprawione, czeka na odbiór | Wpisany bieg znikał po 5 minutach bez sieci | Klaudiusz I | `alpha/mobile/proba-szkicu.py` |
| GC2-01 | P0 w 1.2.4 i 6dc69308 | naprawione, czeka na odbiór | „Boli mnie w klatce”, potem „co mam robić?”: 1.2.4 odpowiada „Dziś w planie: Spokojny bieg 8 km”. Tak samo po słowach o niechęci do życia, gorączce i ciąży. Sprawdzone też na 6dc69308, czyli na wydaniu, które dziś otwiera główny przycisk Centrum. Poprawka istniała od 27 grudnia i nie weszła do wydania | Klaudiusz I | `czeslaw-objawy.test.mjs`, `czeslaw-kryzys.test.mjs`, `human/rozmowa.test.mjs` |
| UPD-01 | P1 | naprawione, czeka na odbiór | Powód nieudanej aktualizacji znikał, puste pole rozmowy wstrzymywało wydanie, otwarta aplikacja nie dowiadywała się o powrocie | Klaudiusz I | `alpha/mobile/egzamin.py` z awariami |
| J2-006, 007, 008 | P2 | naprawione, czeka na odbiór | Data startu, rekord po poprawce, sens skipów | Klaudiusz I | `janusz/blind.mjs`, `czeslaw-poczatek.test.mjs` |
| CHR-01 | P2 | naprawione | `trasa-tydzien` zakładała inny dzień niż poniedziałek, `--pokaz` ginął po zerwanym połączeniu przeglądarki z pośrednikiem prób | Klaudiusz I | `convergence/siec.mjs`, `proba-trasy.py` |
| UX-01 | P2 | otwarte | 26 ekranów zawodnika. Trening ma 27 przycisków na jednym ekranie | Astra Cloud II | pomiar w `AUDYT.md` |
| UX-02 | P2 | otwarte | Ekran Ja ma inną paletę niż reszta | Astra Cloud II | |
| JAN-001 | P2 | nie odtwarza się na Linuksie | Mignięcie starego układu przed Dzisiaj. Sprawdzić na Windows | Astra Lokalna | film |
| PERF-01 | P2 | otwarte | Układ UHD 605 i World. Pomiar tylko na urządzeniu | Astra Lokalna | |
| DOC-01 | P2 | otwarte | 216 dokumentów i 262 tysiące słów w `one/`. Nikt tego nie przeczyta | Klaudiusz I | |
| LAN-01 | P1 | otwarte, zamyka je serwer | Domowa brama telefonów jest przypięta do adresu IP. Po zmianie adresu certyfikat słusznie odmawia i telefony tracą dostęp. Nie obchodzić, nie wydawać kodów dla starego adresu | Astra Lokalna, docelowo ALFA-01 | raport Astry Lokalnej 7e5ca93f |
| JAN-T1 | P2 | otwarte, próba Janusza | `journey` czeka na „Dzień dobry”, a wieczorem One wita „Dobry wieczór”, więc po południu próba zawsze kończy się BLOCKED | Astra Cloud IV | `janusz/journey.py` wiersz 174, `pierwsze.mjs` |
| JAN-T2 | P2 | otwarte, próba Janusza | `private` i `recovery` szukają przycisku „To moje prywatne urządzenie”, którego od 1.3.0 nie ma | Astra Cloud IV | PA3-01 |
| WIE-01 | P2 | naprawione po kandydacie, wejdzie do 1.3.1 | Pożegnanie ze słowem na początku, na przykład „no to na razie”, dostaje pusty dymek | Klaudiusz I | `czeslaw-objawy.test.mjs` |
| TEST-01 | P2 | naprawione po kandydacie, wejdzie do 1.3.1 | Cztery celowe usterki w rozmowie nie były wykrywane. Jedna wyłączała ochronę po objawie na drugim urządzeniu. Aplikacja działa tam poprawnie, brakowało testu. Druga wskazała WIE-01, a dwie dotyczyły zbędnego kodu | Klaudiusz I | `mutacje-wieslawa.mjs` |
| TEST-04 | P2 | otwarte | `niezawodnosc.test.mjs` raz padł na GitHubie bez zapisanego powodu. Powtórka przeszła, 110 powtórzeń lokalnych też. Od teraz sterowniki usterek zapisują powód | Klaudiusz I | GitHub Actions 52452906449, próba 1, grupa 15 |
| HOST-01 | P2 | otwarte | Nadzór serwera raz na siedem przebiegów testu odpowiedział „uwaga” tuż po starcie. Prawdopodobna przyczyna: chwilowe opóźnienie powolnej maszyny. Nie odtworzyło się w sześciu próbach pod obciążeniem | Klaudiusz I | GitHub Actions 52380623157, regresja +106 h |
| GC-08 | P2 | otwarte, decyzja Dyrektora | Czy bieg należy do osoby, czy do organizacji | Dyrektor | |
| RC2-12 | P1 | naprawione po stronie aplikacji, Windows niesprawdzony | Cały ekran gasł, gdy system zgłosił „okno zasłonięte”, choć człowiek na nie patrzył | Klaudiusz I, pomiar Astra Lokalna | `convergence/proba-migania.py` |
| RC1-STRAVA | P1 | czeka na decyzję Dyrektora | Treningi ze źródłem Strava po przejściu nie liczą się osobie do niczego. Wariant prywatny jest gotowy i sprawdzony | Dyrektor | `migracja-porownanie.test.mjs` |
| RC1-ZDROWIE | P1 | czeka na treść zgody | Notatki, samopoczucie, ręczne tętno i kalorie, dawna historia żywienia nie przechodzą. Wpisanych z ręki nie da się pobrać drugi raz | Dyrektor, prawnik | `migracja/porownanie.mjs` |
| RC1-PLIKI | P2 | czeka na decyzję Dyrektora | Zdjęcia przy treningach i nagrania z rozmów zostają w starej bazie | Dyrektor | `migracja/wiadomosc.mjs` |
| RC2-01 do 07, S28, RD-OFFLINE-01 | P1 | naprawione, czeka na odbiór | Opis w `TASKS.md` | Klaudiusz I | `integralnosc-sportowa.test.mjs`, `migracja-porownanie.test.mjs`, próba `offline` |
| WYM-01 | P2 | otwarte | World nie korzysta ze wspólnej wymowy, bo jego pliki są zamrożone | właściciel World | `dokumenty/WYMOWA.md` |
| WIE-02 | P2 | otwarte | Po ponownym uruchomieniu serwera Wiesław nie pamięta, że przed chwilą ostrzegał o zdrowiu | Klaudiusz I | `czeslaw/alarmy.mjs` |
| PWA-02 | P2 | znane zachowanie | Strona „bez internetu” z nowego wydania czeka na zamknięcie wszystkich okien One, czasem do drugiego otwarcia | Klaudiusz I | `alpha/mobile/proba-wydan.py` |
| SZK-02 | P2 | otwarte | Szkic biegu nie pamięta wpisanego tempa i odcinków | Astra Cloud III | `wpis-biegu.mjs` |
| TEST-02 | P2 | naprawione w 1.3.3, czeka na odbiór | Osiem celowych usterek pierwszej linii ochrony zdrowia nie było wykrywanych, bo zasłaniała je druga linia. Aplikacja odpowiadała dobrze, brakowało testu | Klaudiusz I | GitHub Actions 52434527582, `czeslaw-bezpieczenstwo.test.mjs` |
| TEST-03 | P2 | otwarte | `migracja-przejscie` raz na dwa przebiegi pod dużym obciążeniem wycofał przełączenie, bo strona nie odpowiedziała na czas. Sam przechodzi. Wycofanie jest bezpieczną stroną błędu | Klaudiusz I | test uruchomiony razem z innymi próbami |
