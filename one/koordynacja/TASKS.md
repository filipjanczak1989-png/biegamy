# Tablica zadań

Stan na 29 grudnia 2026. Stany: gotowe do wzięcia, w pracy (widać commity), zrobione i czeka na odbiór, zamknięte przez odbierającego. Autor nie zamyka własnej poprawki.
Baza dla wszystkich: najnowszy numer gałęzi `codex/claudius-master-integration`. Gotowe polecenia: `ZLECENIA.md`. Lista funkcji ze stanami: `PODSTAWY.md`.

„Potwierdzone” znaczy, że na gałęzi tej osoby są commity z tym zadaniem na nowej bazie. Innego potwierdzenia nie ma i nikt nie zakłada, że wiadomość dotarła.

| ID | Kto | Waga | Stan | Co ma być prawdą na końcu | Czeka na |
|---|---|---|---|---|---|
| B2B-01 | Astra Cloud I | P1 | w pracy, potwierdzone: 020f33bc | Spis funkcji pierwszego BiegaMy z dowodem. Każdy błąd z testem, który go pokazuje | |
| B2B-02 | Astra Cloud II | P1 | w pracy, potwierdzone: 4fab268a, włączone | Codzienne ekrany Filipa i Kasi. Kontekst ekranu po odświeżeniu, krótkie Planowanie i Zespół, pole na odnośnik i lista „niezapisane” według kontraktu treningu | |
| B2B-03 | Astra Cloud III | P1 | w pracy, potwierdzone: 5dc883ed, włączone | Skan i import oddają `podglad` wersja 1, a zapis idzie przez `rozszerzony-trening.mjs`. Szkic pamięta też tempo i odcinki | |
| B2B-04 | Astra Cloud IV | P1 | gotowe do wzięcia | Niezależny werdykt dla jednego nominowanego numeru i ponowny odbiór usterek z obu Reality Check | nominacja |
| B2B-05 | Astra Lokalna | P1 | gotowe do wzięcia | Windows, Centrum, głos, telefony, instalacja i aktualizacja dla tego samego numeru. Pomiar migania (RC2-12) według opisu niżej | nominacja |
| B2B-06 | Klaudiusz I | P1 | w pracy | Jedno wydanie dla Filipa i Kasi, zgodność danych, wspólne obliczenia, migracja z rozliczeniem | |
| B2B-07 | Wicedyrektor | P1 | dwa raporty przyjęte | Niezależne kontrole wydania i liczb | |
| B2B-08 | Klaudiusz I | P2 | po odbiorze wydania | Porządki z listy niżej, każdy osobnym, odwracalnym commitem | B2B-04 |

## Reality Check I i II: co stwierdzono

| Pozycja | Wynik sprawdzenia | Stan | Dowód |
|---|---|---|---|
| Strava tylko w historii | Potwierdzone. Znikają kilometry, rekord i forma tej osoby. Powód jest prawny, nie techniczny | wariant prywatny gotowy, wybór należy do Dyrektora | `migracja-porownanie.test.mjs` |
| Rodzaj biegu ginął przy przejściu | Znalezione przy okazji. Bez rodzaju forma nie liczyła się nikomu | naprawione, czeka na odbiór | tamże |
| Podbiegi, start treningowy, odnośnik | Podbiegi były tylko w historii, dwóch pozostałych nie było wcale | naprawione, czeka na odbiór | tamże |
| Komentarze, samopoczucie, tętno, kalorie | Zostają w starej bazie. Narzędzie liczy, ile ich jest i czego nie da się pobrać drugi raz | decyzja i treść zgody | `migracja/porownanie.mjs`, `migracja/policz-przed.sql` |
| Załączniki i nagrania | Zostają w starej bazie. Historia mówi to wprost, zamiast pokazywać znaczniki | decyzja o prywatnych plikach | RC2-07 |
| Raporty e-mail trenera | W One ich nie ma | brak, wymaga zewnętrznej usługi | `PODSTAWY.md` |
| Historia żywienia | One ma własny dziennik żywienia, dawny do niego nie przechodzi | brak, wymaga zgody | `PODSTAWY.md` |
| Kontekst ekranu po odświeżeniu | Zrobione przez Astrę II, włączone | czeka na odbiór | `basics.test.mjs` |
| RC2-01 do RC2-06 | Wszystkie potwierdzone na fdf36cc1 | naprawione, czeka na odbiór | `integralnosc-sportowa.test.mjs` |
| RC2-07 | Potwierdzone | naprawione, czeka na odbiór | `migracja-porownanie.test.mjs` |
| RC2-12 miganie | Aplikacja sama się nie przerysowuje: 25 s bez jednej ciemnej klatki. Gasła cała, gdy system zgłosił „okno zasłonięte”, nawet błędnie | przyczyna po stronie aplikacji usunięta, na Windows niesprawdzone | `convergence/proba-migania.py` |
| S28 zgubiony cel | Potwierdzone. Dwa biegi o tej samej nazwie i dniu zlewały się w jeden, a rozliczenie tego nie widziało | naprawione, czeka na odbiór | `migracja-porownanie.test.mjs` |
| RCII-01, 05, 08 (Astra Cloud I) | Te same błędy co RC2-05, RC2-07, RC2-04 | naprawione, czeka na odbiór | jak wyżej |
| RCII-02 tempo „4:60” | Potwierdzone, w trzech miejscach | naprawione, czeka na odbiór | `czeslaw-kontrakty.test.mjs` |
| RCII-03 tempo z czasu ruchu albo z całego | Potwierdzone | naprawione, czeka na odbiór. Jedna reguła `tempoBiegu` w `rodzaje.mjs`: czas w ruchu, gdy zegarek go podał, a obok widać oba czasy. Rekord zawsze z całego czasu | `integralnosc-sportowa.test.mjs` |
| RCII-04 eksport do 0,1 minuty | Potwierdzone | naprawione, czeka na odbiór. Czas co do sekundy i nowa kolumna „W ruchu (min)” | `integralnosc-sportowa.test.mjs` |
| RCII-06 trening poza planem w kalendarzu osoby | Potwierdzone | naprawione w danych i na ekranie, czeka na odbiór. Wygląd wpisu może poprawić Astra II | `integralnosc-sportowa.test.mjs` |
| RCII-07 „100%” obok „1 z 7” | Potwierdzone, liczby są dobre | otwarte, podpis „do dziś” i „cały tydzień”, Astra II | jak wyżej |
| Pierwsza linia ochrony zdrowia u Wiesława | Odbiór 1e3c2fc6 wykazał osiem celowych usterek, których nic nie wykrywało: od wejścia warstwy bezpieczeństwa zasłaniała je druga linia. Kod działał dobrze, brakowało testu | dopisany test, każda z ośmiu usterek jest wykrywana, czeka na odbiór | `czeslaw-bezpieczenstwo.test.mjs` |
| RD-OFFLINE-01 | Potwierdzone. Po przerwie strona nie wracała sama | naprawione, czeka na odbiór | próba `offline` |

**RC2-12, właściciel poprawki: Klaudiusz I** (`panel.mjs`). Astra Lokalna mierzy na komputerze Dyrektora: czy miganie zostało, i co godzinowo je poprzedza. W konsoli okna wystarczy `document.addEventListener('visibilitychange',()=>console.log(Date.now(),document.hidden))`. Jeżeli wpisy pojawiają się razem z mignięciem, przyczyną było zasłanianie. Jeżeli miga bez wpisów, przyczyna leży poza aplikacją (sterownik obrazu, nakładka, okno konsoli) i zostaje u Astry Lokalnej. Sprawdź też liczbę otwartych okien jednej osoby: konto ma najwyżej dziesięć sesji, więc jedenaste okno zamyka najstarsze, a ono wraca samo i wczytuje się od nowa.

## Granice plików

| Obszar | Pliki | Kto zmienia |
|---|---|---|
| Obliczenia i zasady | `analiza`, `rekordy`, `forma`, `nauka*`, `warsztat`, `zespol-trenera`, `terminy`, `teczka` | Klaudiusz I |
| Dziennik i bramki zapisu | `bramka-fit`, `dziennik*`, `rozszerzony-trening`, `platforma`, `serwer` | Klaudiusz I. Inni proponują zmianę na swojej gałęzi z testem |
| Migracja | `migracja/` | Klaudiusz I |
| Ekrany | `pierwsze`, `widok-*`, `design3/`, `heritage/wspolny` | Astra Cloud II |
| Formularz biegu | `wpis-biegu` | wspólny: układ Astra II, obliczenia i skan Astra III. Kto pierwszy, ten uprzedza na tablicy |
| Import i skan | `skan/`, `wartosci-treningu`, `przebieg`, `widok-przebiegu`, `widok-fit` | Astra Cloud III |
| Próby odbiorowe | `janusz/` | Astra Cloud IV, nikt inny |
| Centrum i Windows | `delivery/`, `centrum*` | Astra Lokalna |
| Zapis polski, wymowa, telefony | `polski`, `polskie-pola`, `wymowa`, `zywe/` | Klaudiusz I |

Kolejność łączenia: zmiana zasad i zapisu, potem import, na końcu ekrany. Każdy łączy najpierw moją gałąź do swojej, a ja łączę dopiero po zielonych testach na jego numerze.

## Porządki po odbiorze wydania (B2B-08)

Każdy punkt to osobny commit, który da się cofnąć. Przed usunięciem sprawdzam, kto importuje plik.

| Co | Dlaczego przeszkadza | Kiedy |
|---|---|---|
| Dawny układ jednego trenera obok Dzisiaj, Planu i Ja | dwa menu i dwa miejsca tych samych funkcji | po przeniesieniu ostatniej funkcji z `PODSTAWY.md` |
| Osobny produkt na serwerze i osobny w laboratorium (ALFA-02) | Dyrektor ocenia co innego, niż trafi na serwer | PA3-04a, przed serwerem |
| Dwa mechanizmy aktualizacji (`convergence/pwa.mjs` i `alpha/mobile`) | różne napisy i różne zasady | razem z PA3-04a |
| Funkcje widoczne tylko z `BM_OCR_LAB` | skan ma zostać włączony dla wszystkich albo zniknąć z menu | po odbiorze B2B-03 |
| Dokumenty, których nikt nie czyta (DOC-01) | trudno znaleźć aktualny | na końcu |

Starych wydań i gałęzi nie usuwam.
