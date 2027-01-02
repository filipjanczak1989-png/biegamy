# BiegaMy One | Inwentaryzacja przed integracją

Punkt odniesienia 08ee2340. [Indeks kodu, zależności, testów i migawek uprawnień](INDEKS.md) powstał przed pracą nad panelem. Obejmuje wszystkie strony głównego katalogu, skrypty js oraz kod JS i TS funkcji serwerowych. Jedna funkcja użytkownika może przechodzić przez kilka tych plików. Powiązania statyczne wymagają ręcznej kontroli kodu dynamicznego. Nie badano wdrożonej bazy, prywatnych danych ani aktywnych umów dostawców.

W tabeli kod oznacza istniejącą implementację w repozytorium. Numery to identyfikatory blizn w tests. Scenariusze odbioru są wymaganiami, bieżące wyniki podaje TEST_RESULTS.md. Wspólny wymóg dla każdego wiersza to utrzymanie adresów, dotychczasowych decyzji serwera i testów starej ścieżki do czasu porównania.

| Funkcja i lokalizacja | Dane i zależności | Zakres dostępu | Stan i sposób zachowania | Próba odbiorowa |
|---|---|---|---|---|
| Konto, powrót, MFA, usunięcie • login.html, sb.js, js/mfa.mjs, usun-dane.html | Supabase Auth, profiles, delete-account | własne konto po uwierzytelnieniu | kod, użyć istniejącego identyfikatora | 545, 611, wylogowanie i powrót po MFA |
| Dzień, samopoczucie, notatki, przypomnienia • zawodnik.html, js/dzis-dane.mjs, js/dzis-nowy.mjs | wellness, trainings, messages, notifications | własny dzień | kod, zachować dzień lokalny i znaczenie braków | 223, 594, dwa konta offline |
| Kalendarz, trening ręczny, odczucia • kalendarz.html, js/kalendarz-lista.mjs | training_logs, trainings | właściciel lub uprawniony trener | kod, zachować rozdział wykonania i planu | dzień bez logu, dwa treningi jednego dnia |
| Generator, prośby i zmiany • js/generator-planu.js, js/plan-zmiany.mjs, js/plan-prosby.mjs | training_plans, training_plan_workouts, approve-training-plan | zgoda właściwego trenera | kod, zachować historię i wersje | 606, 608, wyścig decyzji |
| Zegarki, synchronizacja • intervals-callback.html, js/zrodlo-zegarka.mjs, functions/intervals-* | OAuth, intervals_status, training_logs | użytkownik po połączeniu | kod, nie odtwarzać starej Stravy i kluczy | 627a i 627b, duplikat i cofnięcie |
| GPX, FIT, Garmin • docs/fit-upload-projekt*, docs/garmin*, js/trasa-svg.mjs | pliki i metadane pochodzenia | zgoda na import | istnieją projekty i prezentacja trasy, bez potwierdzenia pełnego importu | ponowne wczytanie jednego wysiłku |
| Forma, rekordy, tempo i tętno • js/forma-zakladka.mjs, profil.html, prs.html | forma_statystyki, public_training_logs | własne albo opublikowana projekcja | zachować stare wejścia i filtry | 543, 600, brak tętna |
| Jedzenie, cele, dziennik • nutrition.html, js/jedzenie-paliwo.mjs | nutrition_profiles, nutrition_meals, trainings | własne, osobna zgoda dla trenera | kod, bez przeliczenia porcji i jednostek | 560, 561, 562, 567, 568, 569 |
| Produkty, zdjęcia, przepisy • js/przepisy-szukaj.mjs, functions/food-*, generate-recipe | recipes, przepisy_reczne, przepisy_ulubione | prywatny dziennik i jawnie dostępny katalog | kod, zachować źródła i porcje | brak produktu, cofnięcie dostępu, ulubione |
| Feed, wpisy, zdjęcia, reakcje, moderacja • js/spolecznosc-nowa.mjs, js/moderacja.mjs | profile_posts, log_comments, log_reactions, wpisy-zdjecia | widoczność wpisu oraz blokady | kod, pozostawić wspólną projekcję publiczną | blokada przed i po publikacji |
| Relacje, zaproszenia, wiadomości, pojedynki • zawodnik.html, profil.html, wyzwania.html | friendships, follows, peer_messages, duels | strony relacji | kod, odseparować od czatu studia | 514, obcy uczestnik i wycofanie |
| Profil, zdjęcie, prywatność i powiązanie z trenerem • profil.html, ankieta.html, trener.html | athletes, coaches, prosby_trenera, athlete_intake_forms | konto, zatwierdzone powiązanie | kod, public_athletes oddzielnie | 609 i cofnięcie relacji |
| Planowanie trenera • trener.html, raporty.html | coach_week_templates, coach_athlete_notes, messages, daily_briefs | przypisany trener | kod, nowe szkice osobno | 608, kopiowanie bez uwag i parametrów źródła |
| Czesław i rozmowa • czeslaw-demo.html, js/czeslaw-*, js/okienko*, js/zgoda-analizy.mjs | zgody, czeslaw-analiza, czeslaw-glos | odpowiedni zakres zgody | kod, zachować oryginalną postać, oddech, trening i odmowę | 624, 634, 635, przerwanie sesji |
| Odznaki, wyzwania i cele • js/odznaki-katalog.js, odznaki.html, wyzwania.html | achievements, assets/odznaki, funkcje SQL i kopia Edge | odczyt własny, nadawanie według istniejących reguł | jeden katalog i historia bez ponownego naliczania | 40, 326, 327, 432, 455, 484 |
| Gra i Bieguś • gra.html, biegus.html, gra-cegielki.html, js/cegielki-* | game_scores, gra_konto, gra_kup, assets/gra | konto gry, publiczne wyniki w dozwolonej projekcji | biegus.html przekierowuje, zachować sklep, plecak, stroje, tła i monety w dotychczasowych modułach | 38, 41, 154, 167, 179 |
| Miasto Dobra, firmy, drużyny • miasto*.html, js/miasto*, js/ulica*, js/sezon.mjs | assets/miasto, assets/ulica, akcja_firmy | publiczna prezentacja i oddzielne zarządzanie | kod, zachować animacje i historyczne przypisania | 206, 217, 240 |
| Dla Fabianka, 12 500 km, Wirtualny Bieg Mikołajkowy i pozostałe wydarzenia • dla-fabianka.html, start-akcji.html, js/akcja*, js/bieg.mjs | deklaracje, cegiełki, ranking, akcja-licznik, regulaminy i adresy zbiórek | samodzielny zapis i odrębne uprawnienia organizatora | nie odtwarzać wpłat, nie zmieniać statusów, nie importować migawek uczestników do demo | 99, 100, 105, 106, 329 i próba zapisu po zamknięciu |
| Starty, wyniki, wyszukiwarka • races.html, wyniki*.html, js/wyniki-api.js | races, race_signups, zgłoszone wyniki | własne zgłoszenia i publikacja regulaminowa | kod, zachować rozróżnienie deklaracji i wyników | zgodność po zmianie sezonu |
| Radio, powiadomienia i praca offline • radio.html, sw.js, manifest.json, offline.html, sb.js | radio_top_weekly, push_subscriptions, cache | urządzenie i konto | kod, osobne przestrzenie pamięci | 374, 399, ponowne wejście bez internetu |
| Next • gałąź codex/czeslaw-next-1.0, 1b1c0a40 | Core, Brain, Alive, Voice, Studio, Vision, Body, Breath, Mirror, Coach, Run, Race, Ultra, Replay, Morning, Challenge, Robot, Live | odizolowana Alpha | dołączyć przez kontrakt po audycie, HTML zachować osobno | 284 testy gałęzi, osobny odbiór sprzętu |
| World • codex/biegamy-world-0.1 | logika toru, ruchu i symulatorów, Three.js | tylko lokalna gra | w budowie, brak kompletnej sceny, wykluczyć wynik z celów sportowych i dobroczynnych | zatrzymanie, ponowna kalibracja, fałszywe pochodzenie |

## Decyzje historyczne

5678ad3d i 05c2c521 konsolidują odznaki i przypisania grafik. 717de40e wprowadza wniosek o zmianę planu. 7e066897 dotyczy pochodzenia treningu i wycofywania dostępu. af3ab2cb łączy motyw sezonowy Miasta i gry. Wskazówki wdrożeniowe CLAUDE.md należy zestawiać z aktualnymi workflow deploy.yml i rollback.yml. Kod w gałęzi nie dowodzi zastosowania migracji. Nie uruchamiać hurtowego odtwarzania migracji.

## Zakres do ręcznego domknięcia

Wymagają przeglądu dynamiczne wywołania, aktualne ACL kolumn i zasobników, historia konkretnych akcji, źródła zewnętrzne, nieaktywne gałęzie i równoważność każdego scenariusza. Indeks nie jest potwierdzeniem parytetu funkcji ani upoważnieniem do odczytu danych.
