# Rejestr problemów

P0: utrata danych, cudze dane albo zagrożenie zdrowia. P1: blokuje codzienne używanie. P2: przeszkadza. „Naprawione” czeka na odbiór Astry Cloud IV.

| ID | Waga | Stan | Opis | Właściciel | Dowód |
|---|---|---|---|---|---|
| ALFA-01 | P1 | otwarte, decyzja Dyrektora | One na telefonie działa tylko przy włączonym domowym komputerze, w domowej sieci, przez certyfikat domowy i w sesji 60 minut. Na treningu nie ma czego otworzyć | Klaudiusz I | `zywe/brama.mjs`, `hosting/HOSTING.md` |
| ALFA-02 | P1 | otwarte | Na prawdziwym serwerze działa inny produkt niż ten, który ocenia Dyrektor: bez Wiesława, bez Dzisiaj jako ekranu startowego i z osobnym mechanizmem aktualizacji | Klaudiusz I | `serwer.mjs` (`profilDnia`, `mostCzeslawa`), `moduly.mjs` |
| ALFA-03 | P1 | naprawione, czeka na odbiór | Plan bez sieci: po osobnej zgodzie zaszyfrowana kopia na 14 dni, z porą dnia, także po awarii przeglądarki. Bez zgody planu bez sieci nie ma | Astra Cloud III | próby `offline` i `plan-awaria` |
| ALFA-04 | P1 | otwarte | Dwa fizyczne telefony, instalacja, restart i odsłuch polskiego głosu bez odbioru | Astra Lokalna | `NOT TESTED` w odbiorze Janusza |
| ALFA-05 | P1 | naprawione po stronie Centrum, czeka na odbiór | Centrum na gałęzi Astry Lokalnej ma przycisk „Kandydat do oceny”, który czyta rejestr. Główny przycisk nadal otwiera `biezace`, czyli 1.0.2 | Astra Lokalna | `codex/local-one-personal-alpha` 54704040 |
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
| WIE-02 | P2 | naprawione, czeka na odbiór | Po restarcie serwera otwarta karta przywraca ostrożność Wiesława. Po zamknięciu karty i restarcie nadal zaczyna od nowa, bo poziomu ostrożności nie zapisujemy na dysku | Klaudiusz I | `czeslaw-nagle.test.mjs` |
| PWA-02 | P2 | znane zachowanie | Strona „bez internetu” z nowego wydania czeka na zamknięcie wszystkich okien One, czasem do drugiego otwarcia | Klaudiusz I | `alpha/mobile/proba-wydan.py` |
| SZK-02 | P2 | naprawione, czeka na odbiór | Szkic biegu pamięta tempo, odcinki i czas w ruchu | Klaudiusz I, Astra Cloud III | `alpha/mobile/proba-szkicu.py` |
| TEST-02 | P2 | naprawione w 1.3.3, czeka na odbiór | Osiem celowych usterek pierwszej linii ochrony zdrowia nie było wykrywanych, bo zasłaniała je druga linia. Aplikacja odpowiadała dobrze, brakowało testu | Klaudiusz I | GitHub Actions 52434527582, `czeslaw-bezpieczenstwo.test.mjs` |
| TEST-03 | P2 | otwarte | `migracja-przejscie` raz na dwa przebiegi pod dużym obciążeniem wycofał przełączenie, bo strona nie odpowiedziała na czas. Sam przechodzi. Wycofanie jest bezpieczną stroną błędu | Klaudiusz I | test uruchomiony razem z innymi próbami |
| STA-01 | P1 | naprawione, czeka na odbiór | Dwanaście sekund ciszy serwera zabierało cały ekran, a w osobistej Alfie nie wracał on sam. Aplikacja pytała serwer 453 razy na kwadrans | Klaudiusz I | próba `lacze` |
| V-01 | P0 w 1.3.3 | naprawione, czeka na odbiór i przegląd lekarza | Ciąża z krwawieniem i silnym bólem brzucha dostawała odpowiedź jak przy bolącym kolanie | Klaudiusz I | `czeslaw-nagle.test.mjs` |
| V-05 | P0 w 1.3.3 | naprawione, czeka na odbiór i przegląd psychologa | Po słowach o niechęci do życia „Jak zrobić interwały?” dostawało instrukcję. Teraz cała rozmowa o treningu czeka, a powrót wymaga rozmowy z człowiekiem | Klaudiusz I | tamże |
| WIE-03 | P1 w 1.3.3 | naprawione, czeka na odbiór | Zdanie ostrożności przed odpowiedzią złożoną z części dawało pusty dymek | Klaudiusz I | tamże |
| RC1-DUP | P1 | naprawione, czeka na odbiór | Ten sam bieg z zegarka i z ręki liczył się po przejściu dwa razy | Klaudiusz I | `rc3-kilometry.test.mjs` |
| RC3-AKCJA | P0 przed przejściem | częściowo, decyzja Dyrektora | Stara baza sumuje w akcji każdy zapis tego samego biegu. Audyt tylko do odczytu jest gotowy i nieuruchomiony. Korekta wymaga zgody | Klaudiusz I, Dyrektor | `migracja/MIGRACJA.md`, `migracja-audyt.test.mjs` |
| RC1-PWA | P2 | naprawione, czeka na odbiór | Zamknięcie okna aplikacji gubiło ekran, filtr i przewinięcie | Klaudiusz I | próba `powrot` |
| RC3-06 | P1 w 1.3.3 | naprawione, czeka na odbiór | Ponowiony bieg z innym rodzajem był po cichu ignorowany. Teraz różnica wraca, a zmianę potwierdza osoba | Klaudiusz I | `RC3.md`, próba `rc3` |
| RC3-07 | P1 w 1.3.3 | naprawione, czeka na odbiór | Z „Dodaj aktywność” plik dało się tylko przeanalizować, a TCX zależał od skanera. Teraz zapis i analiza to dwa wybory, FIT, TCX i GPX zapisują się bez skanera | Klaudiusz I | `RC3.md`, próba `rc3` |
| R15 | P1 przed przejściem | naprawione, czeka na odbiór | Poprawny zapis wśród przesuniętych godzin trafiał do poprzedniego dnia i tygodnia. Teraz dzień zmienia się tylko z dowodem albo po decyzji. Godzina bez dowodu może się różnić o godzinę lub dwie | Klaudiusz I | `migracja-godziny.test.mjs` |
| DEL4, DEL5 | P0 w 1.3.5 | naprawione, czeka na odbiór | Usunięte konto zostawiało w Ulicy Fabianka dawny wkład albo gubiło go po awarii | Klaudiusz I | `ulica-odejscie.test.mjs` |
| MIG-02 | P1 | naprawione, Windows niesprawdzony | Wejście w „Ja” pokazywało pusty środek przez 200–360 ms | Klaudiusz I, pomiar Astra Lokalna | próba `odczyt` |
| MIG-03 | P2 | otwarte | Ekran trenera rysuje się w miejscu, więc na wolnym komputerze widać wypełnianie | Klaudiusz I | próba `odczyt` |
| RC6-02, RC6-03 | P1 | naprawione, czeka na odbiór | Wiesław mylił ostatnie 7 dni, ostatni tydzień i ostatni bieg, a w styczniu nie widział zeszłego roku | Klaudiusz I | `czeslaw-okresy.test.mjs` |
| GLOS-01 | P1 | naprawione w kodzie, fizycznie niesprawdzone | Dyktowanie na połączonym telefonie działa pod adresem podpisanym przez bramę, jeśli przeglądarka ma polski pakiet na urządzeniu | Klaudiusz I, Astra Cloud III, pomiar Astra Lokalna | próba `telefony`, `zywe/brama.test.mjs` |
| GLOS-02 | P1 | otwarte, wymaga komputera Dyrektora | Dyktowanie odmówiło mimo pobranego pakietu. 1.3.5 nie mówiła, dlaczego. Od 1.4.0 napis nazywa powód | Astra Lokalna | `KONTRAKT-GLOSU.md` |
| WIE-06 | P1 | otwarte, decyzja Dyrektora | Wiesław rozumie mniej więcej co trzecie nowe, potoczne zdanie. Dalsze reguły tego nie zmienią | Klaudiusz I, Dyrektor | `dokumenty/WIESLAW-WARIANTY.md` |
| WIE-07 | P2 | przekazane 30.12: bezpieczeństwo rozmowy prowadzi Cloud III | Po zdaniu, którego nie zrozumiał, następna odpowiedź zaczyna się od ostrzeżenia o zdrowiu. Bezpieczne, ale w zwykłej rozmowie dziwne | Klaudiusz Cloud III | `silnik.mjs`, `PO_NIEJASNEJ` |
| ZDE-01 | P1 | naprawione, czeka na odbiór | „Wróć” cofało o jeden krok, a Wstecz działało osobno | Klaudiusz I | próba `nawigacja` |
| ZDE-02 | P2 | otwarte | Ekrany trenera mają „Wróć” do ekranu, z którego się przyszło, ale bez wspólnej historii z przeglądarką dla World i Studia | Klaudiusz I | `panel.mjs` |
| FORM-500 | P1 w 1.3.7 | naprawione, czeka na odbiór | Jeden błąd 500 w nasłuchu dostępu był brany za odebrany dostęp i usuwał otwarty formularz biegu | Klaudiusz I | próba `odczyt` |
| E-02 | P1 w 1.4.0 | naprawione po 1.4.0 | Trening złożony z dwóch części pokazywał tempo dwa razy za szybkie, 2:25 zamiast 4:50 | Klaudiusz Cloud | `esc/USTERKI.md` |
| TEST-05 | P2 | naprawione po 1.4.0 | Próba „szkic” ścigała się z ochroną urządzenia wspólnego. Trzy czerwone zadania odbioru 1.4.0 | Klaudiusz I | `alpha/mobile/proba-szkicu.py` |
| ESC-NODIST | P2 w 1.4.0 | naprawione w 1.4.1, czeka na odbiór | Bieg bez dystansu z postojem nie wchodził do postojów, więc odpowiedź mogła brzmieć „bez postojów” | Klaudiusz I | `esc/dogrywka.test.mjs` |
| E-14 | P2 | naprawione po 1.4.1, czeka na odbiór | Analiza interwałów liczy tempo serii z czasu całkowitego odcinków, a powtórzenia z czasu ruchu | Klaudiusz I | `esc/USTERKI.md` |
| LIC-01 | P1 w 1.4.0 | naprawione po 1.4.1, czeka na odbiór | Nieprzeczytana wiadomość trenera znikała z licznika i z listy rozmów, gdy po niej przyszło trzydzieści innych. Licznik pokazywał zero. To samo okno mówiło trenerowi „dawno nie pisałeś” | Klaudiusz I | `liczniki-rozmow.test.mjs` |
| LIC-02 | P2 w 1.4.0 | naprawione po 1.4.1, czeka na odbiór | Każdą wiadomość trenera trzeba było potwierdzać osobno. Teraz potwierdzenie obejmuje też wcześniejsze z tej samej strony, a ekran mówi, ile czeka na starszych | Klaudiusz I | tamże |
| NR02-03 | P2 | naprawione przed wydaniem | Pierwsza poprawka NR02-01 dopisywała plan także plikowi GPX, który człowiek dodał bez planu. Dotyczy teraz tylko biegu z telefonu | Klaudiusz I | `rc3-wspolne.test.mjs` |
| TEST-08 | P1 do wyjaśnienia | otwarte | Próba `beta-relacje` na 1.4.2: po utracie sieci w czasie przerysowania ekranu przez 24 sekundy nie ma ani „Odśwież”, ani „Odśwież widok”. Dwa razy na siedem na GitHubie, dwa razy na osiem lokalnie pod obciążeniem, potem zero na osiemnaście. Nie wiadomo, czy zawodzi próba, czy aplikacja: możliwy jest ekran ze „Spróbuj ponownie”, którego próba nie zna. Od teraz próba zapisuje treść ekranu | Klaudiusz I | GitHub Actions 52664222944, `heritage/beta-relacje.py` |
| TEST-09 | P2 | otwarte | Część 6 usterek Convergence na 1.4.2 zgłosiła na GitHubie jedną niewykrytą, a log nie pokazał, którą. Lokalnie wszystkie 134 z tej części są wykrywane | Klaudiusz I | tamże, `usterki 6` |
| WIE-08 | P1 | otwarte, czeka na decyzję o próbie modelu | Wiesław z samych reguł rozumie około 19 z 49 nowych, potocznych zdań. Dopisywanie przykładów tego nie zmieni | Klaudiusz I | `dokumenty/WIESLAW-WARIANTY.md` |
| TEST-06 | P2 | naprawione po 1.4.1 | Próba „czeslaw” ścigała się z ochroną urządzenia wspólnego, jak TEST-05. Jeden czerwony wynik na siedem godzin startu. Pytanie nie ginęło, chowało się pod „Odzyskaj formularz” | Klaudiusz I | GitHub Actions 52617160349, `convergence/proba-czeslawa.py` |
| TEST-07 | P2 | naprawione po 1.4.1 | Celowa usterka 39 u Wiesława stała się martwa, bo zaokrąglanie tempa przeszło do wspólnej reguły porównań. Usterka jest teraz w tamtym miejscu | Klaudiusz I | `mutacje-wieslawa.mjs` |
