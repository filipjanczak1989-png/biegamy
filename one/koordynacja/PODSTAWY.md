# Podstawy: pierwsze BiegaMy a One

Stan na 29 grudnia 2026. Punkt odniesienia: `main` 51cdcf41. Numery R, T, S, N, U pochodzą ze spisu Astry Cloud I (`astra-cloud-i/PA3-09-proby`, `.github/doctor/REALITY.md`), w którym każda pozycja ma wskazane miejsce w kodzie. Starszy, szerszy `PARYTET.md` opisuje, jak powstawały funkcje. Ta lista mówi, czego brakuje do codziennego używania.

Dowód: **test** automatyczny na kodzie integracji, **przeglądarka** w Chromium na danych zmyślonych, **kod** sama lektura. Żaden wiersz nie był sprawdzony na fizycznym telefonie. „Świadomie wycofana” wymaga decyzji Dyrektora, więc przy każdej stoi, czy zapadła.

## Codzienne czynności

| Funkcja | Stan | Waga | Właściciel | Warunek zamknięcia | Dowód |
|---|---|---|---|---|---|
| Dzisiejszy trening i jego etapy | DZIAŁA LEPIEJ | P1 | Astra II | jedno spojrzenie po otwarciu, bez przewijania | przeglądarka |
| Tydzień planu | DZIAŁA LEPIEJ | P1 | Astra II | siedem dni na jednym ekranie telefonu | przeglądarka |
| Wpisanie biegu | DZIAŁA LEPIEJ | P1 | Astra III | dystans, czas i tempo liczą się z dowolnych dwóch (R03, R04), bieg przeżywa brak sieci | test, przeglądarka |
| Odcinki przy biegu (R05) | DZIAŁA LEPIEJ | P2 | Astra III | lista zostaje w dzienniku i widzi ją trener. Szkic jej jeszcze nie pamięta | test |
| Start treningowy (R06) | DZIAŁA TAK SAMO | P2 | Astra II | znacznik przy biegu, bez wpływu na prognozę. W formularzu dodawania jeszcze go nie ma | test |
| Podbiegi, teren, pogoda, sprzęt (R08) | DZIAŁA LEPIEJ | P2 | Klaudiusz I | przechodzą z dawnego konta | test |
| Skan zrzutu z zegarka (R01, R02) | DZIAŁA CZĘŚCIOWO | P1 | Astra III | włączony dla Filipa i Kasi, a nie tylko w laboratorium | przeglądarka, tylko laboratorium |
| Tętno i kalorie wpisane z ręki (R07, R09) | BRAK | P2 | Dyrektor, Klaudiusz I | treść zgody, która je obejmuje | kod |
| Odnośnik do Stravy (R10) | DZIAŁA CZĘŚCIOWO | P2 | Astra II | pole na ekranie. Zapis i przejście z dawnego konta już działają | test |
| Zdjęcie przy treningu (R11) | BRAK | P2 | Dyrektor, Klaudiusz I | decyzja o prywatnych plikach | kod |
| Samopoczucie i notatka razem z biegiem (R12, R13) | DZIAŁA GORZEJ | P1 | Astra II | jeden zapis zamiast dwóch kroków | przeglądarka |
| Prognoza pogody przy planie (R14) | BRAK | P2 | Dyrektor | decyzja o zewnętrznej usłudze pogody | kod |
| Dziennik, wyszukiwanie, poprawianie | DZIAŁA LEPIEJ | P1 | Astra II | powrót do tego samego wpisu po odświeżeniu | test, przeglądarka |
| Rekordy i prognozy | DZIAŁA LEPIEJ | P1 | Klaudiusz I | te same liczby na każdym ekranie | test |
| Forma | DZIAŁA TAK SAMO | P1 | Klaudiusz I | ta sama liczba dzień przed przejściem i dzień po nim | test |
| Zegarek przez Intervals.icu (U01, U02) | DZIAŁA CZĘŚCIOWO | P1 | Klaudiusz I | prawdziwe połączenie, dziś wyłącznie na danych próbnych | test |
| Plan na zegarek (U04) | DZIAŁA CZĘŚCIOWO | P2 | Astra Lokalna | trening czytelny na fizycznym zegarku | test |
| Powiadomienie na telefon (S13, S14) | BRAK | P1 | Dyrektor, Klaudiusz I | wymaga serwera i zgody. Kod czeka wyłączony | test portu |
| Praca bez internetu | DZIAŁA CZĘŚCIOWO | P1 | Astra III | plan z ostatniego odczytu działa po ustawieniu hasła. Pierwsza aplikacja nie pytała o hasło | przeglądarka |

## Trener

| Funkcja | Stan | Waga | Właściciel | Warunek zamknięcia | Dowód |
|---|---|---|---|---|---|
| Plan dla zawodnika (T01) | DZIAŁA LEPIEJ | P1 | Klaudiusz I | dwa podobne treningi jednego dnia przechodzą także przy dokładaniu | test |
| Kalendarz zespołu | DZIAŁA LEPIEJ | P1 | Astra II | widać wykonanie, a plan tylko wtedy, gdy wyszło inaczej | test |
| Długość ekranów Planowanie i Zespół | DZIAŁA GORZEJ | P1 | Astra II | najpotrzebniejsze czynności bez przewijania pięciu ekranów | przeglądarka |
| Dawne szablony i tygodnie (T02, T03) | DZIAŁA CZĘŚCIOWO | P2 | Klaudiusz I | dają się wstawić do planu. Dziś tylko do odczytu | test |
| Raport z dowolnego okresu (S15) | DZIAŁA CZĘŚCIOWO | P2 | Klaudiusz I | liczby są, słownego omówienia nie ma | test |
| Raport e-mailem i automatyczny (S16, S17) | BRAK | P2 | Dyrektor | wybór usługi pocztowej. One nie zna dziś adresów e-mail | kod |
| Prywatne notatki o zawodniku (T08) | DZIAŁA CZĘŚCIOWO | P2 | Klaudiusz I | nowe działają, dawne zostają w starej bazie | test |
| Ankieta i kontuzje (T11) | DZIAŁA CZĘŚCIOWO | P2 | Klaudiusz I | zgłoszenie bólu jest, ankiety nie ma | test |

## Ludzie, akcje, żywienie

| Funkcja | Stan | Waga | Właściciel | Warunek zamknięcia | Dowód |
|---|---|---|---|---|---|
| Wpisy, komentarze, brawa, znajomi | DZIAŁA TAK SAMO | P2 | Astra II | jeden profil jednym dotknięciem, bez powtórzonych odnośników | test, przeglądarka |
| Rozmowa z trenerem (S11, S12) | DZIAŁA CZĘŚCIOWO | P1 | Klaudiusz I | tekst i zdjęcia są, nagrań głosowych i GIF nie ma. Dawne nagranie jest opisane, ale nie do odsłuchania | test |
| Odznaki i Miasto Dobra (S23, S27) | DZIAŁA TAK SAMO | P1 | Klaudiusz I | te same daty i ta sama suma akcji po przejściu | test |
| Dawne cele i starty (S04, S28) | DZIAŁA TAK SAMO | P1 | Klaudiusz I | dwa biegi o tej samej nazwie zostają dwoma celami | test |
| Kalendarz zawodów w całej Polsce (S01, S02) | DZIAŁA GORZEJ | P2 | Klaudiusz I | wyszukiwanie po województwie i miesiącu, regulamin | kod |
| Dziennik posiłków (N10) | DZIAŁA TAK SAMO | P1 | Klaudiusz I | za zgodą na żywienie | test |
| Dawna historia żywienia (N08) | BRAK | P1 | Dyrektor, Klaudiusz I | osobna zgoda osoby na przeniesienie | kod |
| Kod kreskowy, wyszukiwarka marek (N01 do N03) | BRAK | P1 | Dyrektor | decyzja o zewnętrznej bazie produktów | kod |
| Rozpoznanie posiłku ze zdjęcia (N04) | BRAK | P2 | Dyrektor | wymaga modelu AI | kod |
| Dawne przepisy i ulubione (N06, N07) | BRAK | P2 | Klaudiusz I | odczyt własnych | kod |
| Radio, gra Wyzwanie (S19, S20) | ŚWIADOMIE WYCOFANA | P2 | Dyrektor | **decyzja jeszcze nie zapadła.** Zostają w pierwszej aplikacji | kod |
| Moderacja i zgłoszenia (T12, T13) | NIE SPRAWDZONO | P1 | Klaudiusz I | otwarte sprawy rozliczone przed wyłączeniem pierwszej aplikacji | kod |

## Co z tego wynika

Codziennego używania nie blokuje brak kolejnych ekranów. Blokują je: One dostępne tylko przy włączonym domowym komputerze, brak powiadomień, brak skanu i kodów kreskowych poza laboratorium oraz długie ekrany trenera. Pierwsza aplikacja ma działać dalej, dopóki wiersze P1 nie będą zamknięte przez odbierającego.
