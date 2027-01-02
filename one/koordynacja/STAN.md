# Stan na 2 stycznia 2027

Jedyna strona, którą Dyrektor musi czytać. Funkcje i ich stany: `PODSTAWY.md`. Zadania: `TASKS.md`. Gotowe polecenia: `ZLECENIA.md`. Usterki: `KNOWN-ISSUES.md`. Kto nad czym pracuje: `PRZYDZIALY.md`. Głos: `KONTRAKT-GLOSU.md`. Wyniki odbioru całego zespołu: `ODBIOR.md`.

## Które wydanie

- **Cały zespół, stan dostaw i decyzje:** `FINAL-ASSEMBLY.md`. Uruchomienie i powrót: `WYDANIE-1.4.7.md`.
- **BIEGAMY LIVE, prywatny serwer i telefon:** 1.5.0, sekwencja 30, `a1470702f3254e52e7adea29d4da28c8311a8a46`, gałąź `wydanie/one-1.5.0`, paczka na gałęzi `dostawa/live-1.5.0`. Wszystko dla Astry Lokalnej: `LIVE-HANDOFF.md`. Bez niezależnego odbioru.
- **Nominowane, z pozytywnym odbiorem kodu domowego przez Wicedyrektora** (`96ec3c8c`, bez ZIP-a na Windows)**:** 1.4.11, `c93432821928fc604b80aa902c8b082ca67629ef`, gałąź `wydanie/one-1.4.11`, One w domu dla dwóch osób, Wiesław wyłączony. Dowody i czerwone wyniki: `ODBIOR-1.4.11.md`. Stan wszystkich zespołów: `MOVE-IN.md`. 1.4.8, 1.4.9 i 1.4.10 nie były nominowane.
- **Nominowane wcześniej, zastąpione przez 1.4.11:** 1.4.7, `4a26efa24c374c6832dfd71c248f0777e93240ae`, gałąź `wydanie/one-1.4.7`, podstawowe One bez Wiesława. Odbiór: `ODBIOR-1.4.7.md`. Wiesław: BLOCK (J17-01), nienominowany.
- **Wersja robocza:** gałąź `codex/claudius-stabilizacja-133`. Nie jest wydaniem, nie oceniamy jej.
- **1.4.6, sekwencja 23:** odrzucone, werdykt BLOCK (Janusz XVII, Wicedyrektor, Astra I). Zamrożone `db578595` jako wersja BEFORE.
- **1.4.5, sekwencja 22, SAFETY & INTEGRITY:** zastąpione przez 1.4.6, zamrożone `9ed3b0cb`, gałąź `wydanie/one-1.4.5`. Regresja bez błędów, Linux 36 z 36, Windows 10 z 10. Alarm oddzielony od rozmowy i zamykany tylko świadomym potwierdzeniem, propozycje sprzed alarmu nieważne, Intervals i FIT bez cichych pomyłek, mile i prędkości. Lista: WIE-11 do WIE-16, XVII, XV-05, INT-04 do INT-07, FIT-01, SER-01 w `KNOWN-ISSUES.md`. Wyniki i instrukcja: `ODBIOR.md`. Wicedyrektor: XVII-01 do XVII-05, 23 z 23 PASS. Astra III: odbiór częściowy. Otwarte: werdykt Janusza, rozpoznawanie objawów bez słów kluczowych (WIE-19, WIE-21) i cztery ustalenia RC XV dla trenera (RC15-02 do RC15-05). Bez werdyktu Janusza nie jest gotowe.
- **1.4.4, sekwencja 21:** zamrożone `e7702923`, wynik wspólny BLOCK, zastępuje je 1.4.5. 1.4.3 oraz potwierdzenia Intervals, trwały alarm, poprawki trenera z RC XV i liczenie odcinków. Lista: INT, WIE-02, WIE-08, WIE-09, XV i TEST-11 w `KNOWN-ISSUES.md`. Wyniki dokładnego numeru dopiszę po próbach.
- **1.4.3, sekwencja 20:** kandydat do prób, nienominowany. 1.4.2 oraz poprawki z Reality Check XIV (XIV-01 do XIV-04) i trwalsze dowody w zestawie usterek (TEST-09). Numer zamrożony `65bf4e3e`: regresja 2282 z 2283, zero błędów, jeden test tylko dla Windows pominięty. Linux 35 z 36, jedyne czerwone zadanie to TEST-11, po stronie próby. Windows 9 z 10, po jednej powtórce 10 z 10 (TEST-10).
- **1.4.2, sekwencja 19:** kandydat do prób, nienominowany. Numer zamrożony: gałąź `wydanie/one-1.4.2`. Zawiera 1.4.1, naprawione liczniki rozmów (LIC-01, LIC-02) i zakładkę Telefon do biegów z Native Run. Regresja na `7b716f83`, czyli na tym samym kodzie bez numeru wersji: 2272 z 2273, zero błędów, jeden test tylko dla Windows pominięty. Zamrożony numer `8298b089`: Windows bez błędów, Linux trzy czerwone zadania po stronie prób (TEST-08 dwa razy, naprawiona próba; TEST-09 niewyjaśnione). Nominacja po niezależnym werdykcie.
- **1.4.1 (`ddc1007e`), sekwencja 18:** kandydat do prób, nienominowany. Pełna regresja 2255 z 2255, Windows 10 z 10, aktualizacja z 1.4.0 i powrót działają. Linux: dwa czerwone zadania, oba po stronie prób (TEST-06, TEST-07 w `KNOWN-ISSUES.md`), poprawione po zamrożeniu. Zawiera poprawki czasu i tempa po 1.4.0 (E-02, postoje, jedna podstawa) i wyłączoną architekturę modelu dla Wiesława. Nominacja dopiero po werdykcie dla 1.4.0, żeby nie podmieniać numeru w trakcie odbioru.
- **1.3.3 (`50cdf1cc`):** odrzucone przez Janusza V. Zostaje zamrożone na gałęzi `wydanie/one-1.3.3` jako punkt odniesienia.
- **1.3.4 do 1.3.7:** zamrożone do prób, nienominowane. 1.3.7 przeszło cały odbiór na Windows, a na Linuksie próba wykryła utratę otwartego formularza po błędzie 500. Poprawka jest w 1.4.0.
- **Dziś w Centrum:** główny przycisk otwiera 1.0.2 (`6dc69308`), z błędem w rozmowie o zdrowiu. Tylko do danych przykładowych. Kandydata otwiera „Kandydat do oceny”.
- **Pierwsza aplikacja BiegaMy.run:** bez zmian. Zostaje codziennym narzędziem.

Wersja w aplikacji: dół ekranu, „BiegaMy · 1.4.0”, a w diagnostyce telefonu pełny numer Git. Zasady wydania: `KONTRAKT-WYDANIA.md`. Decyzje sportowe: `DECYZJE-SPORTOWE.md`. Kryteria odbioru: `RC3.md` i `RC4.md`.

## Aktualizacja i powrót

Sprawdzone na prawdziwych wydaniach z Git, na dwóch profilach przeglądarki z dwoma osobami. Dawne i nowe wpisy zostają, niczego nie instaluje się ponownie. Próba: `one/alpha/mobile/proba-wydan.py`. Nie sprawdzono tego na fizycznych telefonach.

1. W aplikacji: „Dostępna jest nowa wersja BiegaMy.”, potem „Aktualizuj teraz”.
2. Przed aktualizacją aplikacja sama zatrzyma się, gdy jest niezapisany formularz.
3. Powrót wygląda tak samo: przycisk „Przywróć wersję”. Dane zostają.

## Niesprawdzone

Dwa fizyczne telefony. Safari. Dźwięk i mikrofon na Windows. Miganie na komputerze Dyrektora po poprawce. Prawdziwy serwer. Prawdziwe połączenie z zegarkiem. Zdania o zdrowiu i kryzysie przez lekarza i psychologa. Dokumenty przez prawnika. Treść RC3-01, RC3-05 i zdań Janusza V.1, bo nie ma ich w repozytorium.

## Decyzje, na które czekają prace

| Decyzja | Skutek braku |
|---|---|
| Zapis ostrożności Wiesława na serwerze (rodzaj sprawy i godzina, bez słów, do 30 dni): podstawa prawna i czas. Usunięcie rozmowy go zostawia, osobny przycisk usuwa | na prawdziwym serwerze nie wolno go włączyć |
| Pora dnia treningu w zegarku: nowy tekst zgody Intervals | zegarek nie wie, czy trening jest rano, czy wieczorem |
| Spokojny powrót po zgodzie lekarza (WIE-17): lekarz ustala, czy i jak długo | po zgodzie plan wraca od razu |
| Biegi dopisane po przywróceniu zgody, a sprzed jej przywrócenia (RC15-04): czy trener ma je widzieć | dziś widzi, zawodnik może o tym nie wiedzieć |
| Silny ból z formularza: czy ma wstrzymywać trening (XXXIV-03), decyzja z lekarzem | dziś ból stoi przed planem, ale niczego nie blokuje |
| Ciąża i dolegliwość: czy mają zatrzymywać wysyłkę na zegarek, decyzja z lekarzem | dziś nie zatrzymują |
| Trening wysłany przed 112: zdejmować samemu czy zostawić przycisk | dziś zdejmuje osoba |
| Trwała odznaka z biegu, którego ślad GPS przeczy licznikowi | dziś się przyznaje i zostaje |
| Kiedy i komu włączyć Wiesława | podstawowe One wychodzi bez niego. Rekomendacje mają nadal osobny wyłącznik (`czeslaw/REKOMENDACJE.md`) |
| Cztery odznaki z danych o samopoczuciu: treść zgody | nie da się ich zdobyć w One, dawne zostają |
| Reguły rozpoznania zagrożeń: lekarz i psycholog | blokuje Wiesława, nie One |
| Fizjoterapeuta do przeglądu 130 ćwiczeń | biblioteka Astry I nie wejdzie do Studia |
| Jak Wiesław ma rozumieć zwykłą mowę (`dokumenty/WIESLAW-WARIANTY.md`) | bez modelu rozumie mniej więcej co trzecie nowe zdanie |
| Uruchomienie audytu liczników akcji, tylko odczyt (`migracja/MIGRACJA.md`) | nie wiadomo, czy i o ile publiczny licznik jest zawyżony |
| Korekta licznika trwającej akcji po audycie | stara baza dalej liczy powtórzone zapisy |
| Treningi ze Stravy: liczyć prywatnie czy zostawić w historii | tej osobie po przejściu znikną kilometry, rekordy i forma |
| Dawne notatki, samopoczucie, ręczne tętno, historia żywienia | bez zgody i jej treści zostaną w starej bazie |
| Zdjęcia przy treningach i nagrania | jak wyżej |
| Prywatny serwer | telefon działa tylko przy włączonym domowym komputerze |
| Kody kreskowe, e-mail, pogoda | każda z tych funkcji potrzebuje zewnętrznej usługi |
| Radio i gra Wyzwanie | nie wiadomo, czy mają powstać w One |
