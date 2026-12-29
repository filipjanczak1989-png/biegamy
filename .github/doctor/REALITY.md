# NOTHING LEFT BEHIND • Reality Check 02 • rejestr dla Klaudiusza I

[Stare BiegaMy](https://github.com/filipjanczak1989-png/biegamy/tree/51cdcf41e515ffefafd384bf5efecb4c2ace77b0) → [One](https://github.com/filipjanczak1989-png/biegamy/tree/2e62810f67c4f9eda99bddf24d446ed650d0fc73/one). Ścieżki w prawej kolumnie względem one/, nazwy modułów bez rozszerzenia oznaczają .mjs. [Pola i powody wyłączeń](POLA.md) są częścią rejestru. Nazwa tabeli wskazuje dokładny wiersz tego załącznika. [Wyniki i reprodukcje](#próby). Nie otrzymałam numerowanej listy 19 pozycji. Identyfikatory poniżej są własne.

**Decyzja robocza • wstrzymać wyłączanie poprzedniej aplikacji.** Przed zmianą systemu rozliczyć otwarte sprawy, uprawnienia, historię ręczną i dostęp do archiwum. Bez automatycznego przenoszenia zgód, sekretów, zdrowia i prywatnych plików. Brak danych w paczce nie oznacza skasowania ich u źródła.

Priorytet 0 warunkuje przełączenie lub odbiór, 1 dotyczy istotnej utraty pracy lub kontekstu, 2 wymaga decyzji o parytecie. Proponowany właściciel odpowiedzialny za zamknięcie, bez zmiany przydziału prac. K1 integracja i migracja, K2 asystent, K3 domena treningu i żywienia po uzgodnieniu z K1, A3 mobilność i offline, A2 interfejs, AL urządzenia, A1 automatyzacja, D decyzja produktowa. Z oznacza zachowane w opisanej granicy, C częściowe lub warunkowe, L różnicę w konkretnym przebiegu, W świadome wyłączenie, ? brak dowodu równoważności, F odtworzony błąd. Tylko F oznacza niezaliczony test. Zwykłe wiersze to przegląd kodu i mapy. T oznacza dodatkową próbę syntetyczną danego fragmentu One, B izolowany Chromium. Kryterium w ostatniej kolumnie jest zadaniem odbiorowym.

## Zapis, ocena i analiza

ID | P / kto | Stan | 51cdcf41 czynność | 2e62810f dowód i skutek | Warunek zamknięcia
---|---|---|---|---|---
R01 | 1 A2 | ? | zawodnik.html:2870, zrzut do ocr-training-screen | wpis-biegu:24–42 nie przyjmuje obrazu | zrzut → popraw pola → jeden wpis
R02 | 1 A2 | ? | kalendarz.html:3957 odczyt zdjęcia treningu | widok-kalendarza, brak potwierdzenia importu z obrazu | sprawdź edycję i anulowanie przed zapisem
R03 | 1 K3 | Z B | zawodnik.html:3256 dystans i czas | wpis-biegu:63 podgląd po sprawdzeniu | 5 km w 25 min → 5:00/km
R04 | 1 K3 | L B | zawodnik.html:3300 dystans i tempo | brak edytowalnego tempa w tym formularzu | 5 km po 4:30 → 22:30. Wyliczania dystansu z dwóch pozostałych pól nie potwierdzono w starym
R05 | 1 K3 | L | zawodnik.html:2008,3097,3133 ręczne odcinki i suma | odcinki:76 dotyczy planu. Wpis biegu nie daje listy wykonanych odcinków | 2 × 400 m, dwa różne czasy. Dawny kod wypełnia pusty dystans, trwałości listy nie potwierdzono
R06 | 1 K3 | L B | zawodnik.html:1995,9531 luźny start | rodzaje ma Start, brak flagi przy dodawaniu. training_logs.casual_effort wyłączone | parkrun treningowy odróżnialny od próby maksymalnej również przy analizie
R07 | 1 K3 | C | zawodnik.html:9520 tętno z ręki | wpis-biegu nie ma pola, training_logs.heart_rate nie wchodzi. Tętno celu w trainings to inna dana | odczyt własny i odmowa trenerowi bez zgody
R08 | 1 K3 | C | zawodnik.html:9521 suma podejść | widok-teczki:52–69 osobny opis, migracja/przeklad:218 wznios zachowany | 230 m widoczne po imporcie i korekcie
R09 | 1 K3 | L | zawodnik.html:9522 kcal treningu | brak w formularzu i paczce training_logs | nie zastępować wartości z pomiaru bilansem posiłków
R10 | 1 K3 | L | zawodnik.html:9524 odnośnik Strava | strava_link pominięty, ręczny trening bez zegarka nie ma skąd go pobrać | zachować prywatność linku, wskazać źródło
R11 | 1 K1 | L | zawodnik.html:2069,9514 obrazy i filmy treningu | attachment_url wyłączone. migracja/obrazy:7–11 dotyczy wpisów i awatarów | odczyt pliku tylko za zgodą, usuń z kontem
R12 | 1 A2 | C T | zawodnik.html:9525 feel wraz z zapisem | wpis-biegu:124,145 i miasto/kronika:113 osobne zatwierdzenie | zamknięcie po samym biegu nie sugeruje zapisania oceny
R13 | 1 K3 | C T | zawodnik.html:9523 uwaga i odpowiedź trenera | odczucia, beta-odczucia.test. Cofnięcie usuwa również odpowiedź, stare comment i coach_comment pominięte | ponowny odczyt po zgodzie, korekta, odmowa po cofnięciu
R14 | 2 A2 | ? | zawodnik.html:4865 i kalendarz.html:3206 prognoza na siedem dni | widok-teczki temperatura wpisana po fakcie nie dowodzi prognozy | sprawdzić dzień, lokalizację, odmowę GPS
R15 | 0 K1 | C T | training_logs.logged_at, dzień i możliwa godzina zapisu zamiast startu | migracja/przeklad:88–103 ręczne mogą dostać południe, zegarek ma konkretny start | konflikt przy północy do decyzji, bez dodatkowych km
R16 | 1 K1 | W | zawodnik.html:8754 wykres splits, trening ręczny i importowany | training_logs.splits, details, gap_pace, cadence pominięte | wykazać ponowny odczyt osobno bez zegarka i po utracie dostawcy
R17 | 1 K1 | C T | kalendarz.html przypisanie wykonania do planu | training_logs.planned_training_id wchodzi, training_id pomijane | rozliczyć stare wpisy z samym drugim identyfikatorem

## Trener, administrator i profil

ID | P / kto | Stan | Dawna czynność | One i skutek | Warunek
---|---|---|---|---|---
T01 | 1 K3 | C T | kalendarz.html:1430 tydzień, typ, km, czas i opis | migracja/plan-dawny i przeklad:254, test tygodnia i pierwszeństwa późniejszej zmiany One | odczyt obu stron również dla wolnego dnia
T02 | 1 K3 | C | trenerskie coach_workout_templates | historia tylko do odczytu | wczytanie starej jednostki do nowego planu bez przepisywania
T03 | 1 K3 | C | coach_week_templates i coach_week_template_workouts | historia, brak gwarancji kopiowania tygodnia | rozkład siedmiu dni po zmianie daty
T04 | 1 K3 | C | approve-training-plan, korekta planu przed publikacją | training_plan_workouts pomija edited_by_coach, target_hr_min/max/zone. Kroki trainings mogą nieść strefę | porównać zakresy HR i autora w obu źródłach
T05 | 1 K3 | C | kalendarz.html:1290–1348 powiązanie ćwiczenia | trainings.exercise_ref i steps_version pominięte | otworzyć wskazane ćwiczenie, porównać interpretację kroków
T06 | 0 K1 | W | js/plan-prosby.mjs:67 otwarty wniosek | plan_prosby zostaje u starego trenera | kolejka rozliczona przed zamknięciem
T07 | 1 K3 | W | js/plan-zmiany.mjs ustalenie kto przełożył | plan_zmiany pozostaje | zapewnić odczyt autora i terminu sprzed zmiany lub opisać granicę
T08 | 1 K1 | W | trener.html:7468 prywatne tagi i uwagi | coach_athlete_notes poza paczką | nie ujawniać następcy, ścieżka dostępu autora
T09 | 1 K3 | ? | trener.html tp-screens-input oraz tp-coach-note | widok-planu i plan-dawny nie dowodzą przepisania zdjęcia do planu | porównać ekran, korektę, publikację i przypisanie
T10 | 1 K3 | C | zawodnik.html komunikacja po treningu | training_logs.read_by_coach, coach_gif poza paczką | uniknąć fałszywych nieprzeczytanych i utraty kontekstu
T11 | 1 K1 | W | ankieta.html, wellness, injuries | athlete_intake_forms i stan zdrowia pozostają | nowa zgoda, brak informacji nie oznacza zdrowia
T12 | 0 K1 | W | profil.html:2283 moderator usuwa wpis | moderatorzy i moderacja_dziennik zostają. convergence-moderacja.test dla nowej roli | wyznaczyć ponownie, odrzucić starą sesję
T13 | 0 K1 | W | zgloszenia i komentarze_zgloszenia | trwające postępowania zostają | potwierdzić właściciela, zamknięcie i dostęp do dowodu
T14 | 1 K1 | ? | supabase/functions/storage-zajetosc-raport oraz wpisy-zdjecia-sprzatanie | migracja/obrazy weryfikuje import, nie dowodzi administrowania limitami | raport zajętości i bezpieczne usuwanie osieroconych plików
T15 | 0 K1 | W T | js/usun-dane.js i zgody | zgody pozostają, migracja odrzuca wskrzeszenie usuniętej osoby | utrzymać odmowę ponownego importu i dostępu trenera
T16 | 1 K1 | C | profil.html linki Strava, Instagram, Garmin, Facebook i miasto | athletes pomija kontakty, is_public wchodzi | porównać widoki gościa, znajomego i zablokowanego
T17 | 0 K1 | W | profil.html publiczność HR i tras | hr_public, trasy_publiczne, trasy i trasy_mapa wyłączone | dawny profil publiczny nie udostępnia nowych danych zdrowotnych
T18 | 1 K1 | C T | profil.html awatar, galeria i okładka | osobna paczka obrazów i kontrola braków, profile_posts zostają, okladka_scena wyłączona | rozliczyć pliki niezależnie od rekordów
T19 | 1 K1 | C | trener.html specjalizacja, zdjęcie i bio | coaches przenosi id, nazwę i datę | zweryfikować ponowny wybór właściwego trenera
T20 | 1 K1 | W | js/mfa.mjs, login.html | auth.users nie kopiuje haseł i materiału logowania | sprawdzić odzyskanie właściwej tożsamości i ponowną konfigurację MFA
T21 | 1 K2 | W | js/okienko.js pamięć rozmów | okienko_pamiec i okienko_v2_rozmowa pozostają | powiadomić o granicy pamięci, bez importu niejawnego

## Zawody, relacje, komunikacja i dobroczynność

ID | P / kto | Stan | Dawna czynność | One i skutek | Warunek
---|---|---|---|---|---
S01 | 1 K3 | C T | races.html:304,917 filtr województwa, miesiąca i wyszukiwanie | zawody.test kalendarz organizacji z dodawaniem przez trenera, nie dowodzi ogólnopolskiego wyszukiwania | porównać zakres katalogu i uprawnienia dodającego
S02 | 1 K1 | L | races.html:561,565 organizator i regulamin | races.url_organizer wchodzi, godzina i url_regulamin odpadają | dotrzeć do regulaminu i godziny ze starego startu
S03 | 2 A2 | C | supabase/functions/race-image zdjęcia wydarzenia | races pomija obie okładki i signup_count | nie wyświetlać zera jako potwierdzonej frekwencji
S04 | 1 K3 | Z T | race_signups rejestracja i cel | zawody.test rozróżnia zapis, ukończenie i czas. Przyszły zapis bez dystansu czeka na decyzję | brak fikcyjnego wyniku
S05 | 1 K1 | C | js/wynik-zgloszony.mjs:135 porównanie oficjalnego wyniku | wyniki_zgloszone w paczce oba czasy i źródło. Przekład:324 zachowuje czasy i stan, nie odwzorowuje wprost zrodlo. Mapa pomija uwagi, oficjalny_result_id, różnicę i autora wpisu | zachować możliwość wyjaśnienia rozbieżności
S06 | 1 K1 | ? | js/moje-wyniki.mjs:44–53 podpowiedź po nazwie i roczniku z listą odrzuconych | brak f6_klucze_odrzucone w mapie, data urodzenia i f6_runner_key wyłączone. Tabela opcjonalna już u źródła | dwóch imienników, odmowa i ponowna synchronizacja bez przypisania cudzego wyniku
S07 | 1 K3 | C | prs.html i athletes cztery rekordy z latami | migracja/przeklad:329 obsługuje cztery dystanse | oddzielić dawny deklarowany rekord od wyliczonego i zweryfikować rok
S08 | 0 K1 | C T | js/spolecznosc-nowa.mjs relacja, obserwowanie i blokada | friendships, follows i blokady w paczce, heritage-spolecznosc.test ogranicza profil po blokadzie | po imporcie zablokowany znajomy nie czyta przez historyczny link
S09 | 1 K1 | C T | profil.html:2283 i wpisy_komentarze | wpisy, stan zdjęcia, ukrycie i komentarze w paczce, obrazy oddzielnie | ukryte nie mogą wrócić po drugim imporcie
S10 | 1 K1 | C | log_comments i log_reactions pod treningiem | reakcje historyczne sumowane po typie (przeklad:172 i reakcjeZa), spolecznosc_brawa przechodzi inaczej | nie dublować licznika, wyjaśnić możliwość cofnięcia starej reakcji
S11 | 1 K1 | C T | messages i peer_messages prywatna korespondencja | treść i czas w historii, bez stanu read. komunikacja.test nowa wiadomość przy ponowieniu raz | sprawdzić wątek i licznik po migracji
S12 | 1 K1 | C T | trener.html:3649,5374 i zawodnik.html:11289 GIF i pliki | widok-rozmow, komunikacja.test zdjęcia ze zgodą, messages.attachments poza historią | oddzielnie JPEG, GIF, film i plik, odmowa obcemu, wycofanie
S13 | 1 K1 | W T | supabase/functions/send-push telefon | klub:194, push, komunikacja.test port próbny działa, w Becie brak rejestracji i pracownika | odbiór sprzętowy po aktywacji, wyciszenie i odpięcie konta
S14 | 1 K1 | W | morning-brief-cron pora porannego komunikatu | athletes.morning_push_hour i enabled pominięte | ponowny opt-in z godziną w strefie użytkownika
S15 | 1 K3 | ? | trener.html:993,5741 raport za okres | ai_reports pozostają, bez dowodu odzyskania treści w One | eksport własny przed zamknięciem
S16 | 1 K1 | ? | trener.html:6153 wysyłka raportu e-mailem | athletes.email_reports_enabled poza paczką | kontrolowany odbiorca testowy, zgoda, błąd i ponowienie
S17 | 1 K1 | W | miesiac-cron i harmonogram tygodniowy | athletes auto_report_day_of_week oraz godziny i daty ostatniej wysyłki pominięte | uniknąć dwóch wysyłek przy przełączeniu
S18 | 1 K3 | C T | wyzwania.html:85 pojedynek | duels oba wyniki, okres i zwycięzca w paczce, heritage testuje archiwum | porównać zamrożony remis po korekcie
S19 | 2 D | W | radio.html:196,366,448,533,752 słuchanie, lajki, top, komentarz i playlista | sześć tabel radio pozostaje. podcast nie jest dowodem zachowania list | podać sposób dostępu do własnych list
S20 | 2 D | W | gra.html:15,882,1502 Wyzwanie dnia, wynik i ranking | game_scores, gra_konto, gra_rundy i gra_wyniki pozostają | decyzja o historii wyników niezależnie od pojedynków i Biegusia
S21 | 2 K3 | ? | zawodnik.html:9535 warm-up mentalny po grze | brak game_scores w paczce | rozliczyć wpływ na starą ocenę bez generowania biegu
S22 | 1 K1 | W | konkursy i konkurs_zgloszenia | oba poza paczką | zamknąć konkurs i udostępnić wynik przed archiwizacją
S23 | 0 K1 | C T | js/akcja.mjs i akcja-licznik, rzeczywiste km | akcje, akcja_progi i startujący w paczce. heritage-akcje.test limit, korekty i zamknięcie | porównać sumę na granicy dnia i cap_km_doba_wyprawa, który nie wchodzi
S24 | 0 K1 | C | js/wyniki-biegu.mjs zamrożony wynik | akcja_bieg_uczestnicy pomija wynik_zamrozony i metadane weryfikacji | porównać gotowy wynik sprzed i po wycofaniu treningu. Brak pola nie dowodzi zmiany wyniku
S25 | 1 K1 | W | js/firmy-panel.mjs i firma-zgloszenie | firmy i zgłoszenia zostają, akcja_sponsorzy tylko stawka w historii | osobno deklaracja, potwierdzenie i kwota publiczna
S26 | 1 K1 | W | js/cegielki-konto.js, js/ulica.mjs | akcja_cegielki i akcja_ulica pozostają | anonimowa suma nie zastępuje dostępu do własnych podziękowań
S27 | 0 K1 | C T | odznaki.html nagrody z datą | achievements id i czas, migracja/przeklad:186–188 dawne znaczniki. Test katalogu 144 ID nie dowodzi dostępności każdego pliku | porównać znane i nieznane ID, daty i grafiki bez ponownego przyznania

## Żywienie i urządzenia

ID | P / kto | Stan | Dawna czynność | One i skutek | Warunek
---|---|---|---|---|---
N01 | 1 A2 | ? | nutrition.html:628,3349 skan kodu kamerą | widok-zywienia i biblioteka-jedzenia bez potwierdzenia skanera produktów | znany kod, brak kamery i ręczna korekta
N02 | 1 K3 | ? | nutrition.html:3384 EAN przez food-search-off | lokalna biblioteka nie dowodzi odczytu Open Food Facts | zgodność produktu i jednostki na 100 g
N03 | 1 K3 | ? | nutrition.html:4441–4446 równoległe OFF i USDA | widok-zywienia:223–234 kopia lokalna bez dowodu obu dostawców | jeden niedostępny, drugi poprawny, deduplikacja
N04 | 1 K2 | C | nutrition.html:4895 food-recognize | brama-ai:50 ma instrukcję zdjęcia, bez potwierdzonego przejścia do dziennika | zasymulować odpowiedź portu i poprawić porcję przed zapisem
N05 | 2 K2 | ? | nutrition.html:2518 generate-recipe z dostępnych składników | widok-zywienia:223 biblioteka, nie dowód generowania | odróżnić gotowy przepis od nowego
N06 | 1 K1 | W | nutrition.html:1969–1989 moderator publikujący przepisy | przepisy_reczne zostają | prawo autora i moderatora, publikacja oraz wycofanie
N07 | 1 K3 | W | nutrition.html:2639 ulubione | przepisy_ulubione, recipes i recipe_favorites pozostają | odczyt własnych receptur i zapisanych porcji
N08 | 0 K1 | W | nutrition.html:1491,1602 profil i dziennik | nutrition_meals, nutrition_profiles i kopia celu deficytu wyłączone | poinformować o luce w bilansie, udostępnić uprawniony eksport
N09 | 1 K3 | Z T | nutrition.html:750 mikroelementy | mikro:1–20 brak składnika nie jest zerem. Test receptury i zmiany etykiety | nie zmieniać spożycia wstecz
N10 | 1 K3 | C T | nutrition.html dziennik dnia | dziennik-jedzenia.test, zywienie.test własny produkt, waga, historia siedmiu dni | nie mylić historii utworzonej w One z importem dawnego dziennika
N11 | 1 K3 | ? | supabase/functions/food-micronutrients uzupełnianie danych | mikro potrafi sumować znane pola | osobno sprawdzić wzbogacanie danych, tolerancję nieznanych
U01 | 0 K1 | C T | intervals-oauth i intervals-status | convergence/intervals:377–426 własna sesja, zakres odczytu i osobna zgoda planu, dwa źródła sekretów zostają | ponowne połączenie wyłącznie właściwego zawodnika i organizacji
U02 | 0 K1 | Z T | intervals-sync i intervals-activity-detail | convergence-intervals.test pobranie historii, identyfikator, urządzenie i ponowienie laboratoryjne | zachować jeden trening. Rzeczywisty dostawca niesprawdzony
U03 | 1 AL | ? | intervals-webhook odświeżenie bez otwierania aplikacji | test pobierania nie rozstrzyga czasu dostarczenia zdarzenia | opóźnienie, cofnięcie i brak przeglądarki
U04 | 1 K3 | C T | intervals-push przekazanie planu | plan-na-zegarek.test zapis kroków i ponowienia na porcie testowym | czytelność treningu i jego odwołania na fizycznym zegarku
U05 | 0 K1 | C T | intervals-odlacz oraz uprawnienia | convergence/intervals i testy zakresów, ponowna zgoda bez starych raportów FIT | porównać każdą organizację i ponowne logowanie
U06 | 1 K1 | W | strava_activities i athletes.strava_connected_at | surowe dane i tokeny poza migracją | rozróżnić własną integrację od kopii przez Intervals, bez przenoszenia sekretów
U07 | 0 K1 | Z T | js/zrodlo-zegarka.mjs identyfikacja źródła | convergence-fit.test zgoda, zapis, kolizja, korekta, cele, odznaki i skrzynka | dwie decyzje o podobnym biegu, jeden skutek każdej
U08 | 1 AL | ? | integracja z zegarkiem w starym systemie | mirror/*.test bada inne urządzenia i dane testowe | odrębny odbiór fizyczny BLE, sprzętu i utraty sygnału
U09 | 0 K1 | C T | przywrócenie po przełączeniu | migracja/powrot:10–20,144–170 tworzy SQL oraz wykaz wyjątków | ocenić listę niewracających wpisów, nie wykonywać SQL w ramach audytu

## Próby

ID | P / kto | Stan | Przebieg | Dowód | Warunek
---|---|---|---|---|---
S28 | 0 K1 | F | zawodnik.html:4108–4135 i sb.js:4805 zapisują miejscowość i klucz imprezy | migracja/przeklad:334–344 grupuje po nazwie i dacie. W rozliczenie:333–338 weryfikacja startów wymaga rozpoznanego race_id | zachować dwa różne cele, powtórka bez duplikatu, rozliczenie musi wykryć zgubienie celu również bez race_id
H01 | 1 K1 | F | samodzielny serwer Heritage | heritage-http.test:126–134 wymaga HTTP 200, /polski.mjs zwraca 404. serwer.mjs głównej aplikacji ma tę ścieżkę | test wszystkich importów, osobno sprawdzić samodzielne logowanie
O01 | 0 A3 + K1 | F | utrata i powrót sieci | [próba offline](OFFLINE.md) i [Actions](WYNIKI.md) | automatyczny powrót bez utraty szkicu
Q01 | 0 K1 + A1 | F | kandydat.mjs pomija dwa z 62 scenariuszy | [kontrola kompletności](coverage.mjs) | zgodność list i wykonanie każdej próby raz na danym zegarze
S29 | 0 K1 | W | akcja_bieg_uczestnicy informacja o regulaminie i zgodzie rankingowej | regulamin_at, regulamin_wersja, ranking_zgoda_at pominięte | nie publikować nazwiska ani dziecka na podstawie samego numeru startowego
S30 | 1 K1 | C | wyzwania.html zaproszenie i przyjęcie | migracja/przeklad:405–412 przenosi zakończone obsługiwane typy, przyjęte do historii, oczekujące klasyfikuje osobno | uzgodnić zamknięcie lub ponowienie zaproszeń przed przełączeniem
S31 | 1 K1 | C T | compare.html:273 porównanie zawodników | profil-porownanie.test wzajemna zgoda znajomych, tylko wspólne kategorie | utrzymać odmowę dla obcego po migracji

**S28 jest kontrprzykładem do kompletności rozliczenia.** Wygenerowałam dwa cele „Bieg Parkowy” na 1 maja 2027, Poznań test-a i Opole test-b, bez race_id, tak jak pozwala ręczny zapis. Paczka wyeksportowana z tymczasowego PostgreSQL zawiera oba obiekty. Po pierwszym i drugim imporcie SQLite zawiera jeden cel tej osoby. Za każdym razem ROZLICZENIE: ZGODNE. Dwa różne dni przechodzą jako dwa cele. Dwa identyczne wpisy dają jeden. Test sprawdza paczkę i historię, nie dowodzi usunięcia rekordu ze starej bazy. Priorytetem jest wykrycie straty przed przełączeniem. [Próba](cele.mjs) i [wyciągi z logów](PROBY.txt).

### Wyniki rozłączne

Linux, Node 24.12.0, zegar Warszawa, PostgreSQL 17, Caddy 2.10.2. Wyłącznie dane syntetyczne. Stara aplikacja bez uruchamiania usług. Przejrzano jej HTML, JS, funkcje Edge i wybrane migracje. Przy badaniu One pominięto kopie starych ekranów poza one/ jako dowód dostępności w One. W punktach ? i C potrzebny odbiór z konkretnego konta lub urządzenia. Nie porównano całej produkcji. Nie uruchomiono OCR online, poczty, urządzeń, dostawców ani modeli.

- 2e62810f, pierwsza seria migracji i dziennika 85/86, 53,541 s. Walidacja Caddy odrzuciła konfigurację, zamiast oczekiwanej odmowy DNS. Powtórzenie oddzielnie również nie przeszło. Po izolacji HOME, XDG_CONFIG_HOME i XDG_DATA_HOME 9/9. Różnica środowiskowa, nie ustalono pojedynczej przyczyny. Pierwsze wywołanie zawierało też nieistniejący wzorzec rozmowy.test.mjs, bez dowodu jego wykonania. Komunikację potwierdza dopiero komunikacja.test.mjs niżej.
- 2e62810f, rozszerzony zestaw 261/262, 81,629 s, bez pominięć, H01 FAIL. Obejmuje również przypadkowo dopasowany czeslaw-poczatek.test.mjs. Dodatkowy zestaw FIT, Mirror, profil, moderacja, teczka, role, zgody 104/104, 31,289 s. Bez pominięć. Oddzielny Chromium 156.0.8078.79 o szerokości 390 px, wyizolowane stare funkcje i komponent One z pomocnikami DOM bez zapisu sieciowego. Wyniki R03–04 powtarzalne.
- Osobne reprodukcje na 2e62810f67c4f9eda99bddf24d446ed650d0fc73 oraz fdf36cc1a31b864748af8bf22c36c0add7f13149. Na każdym S28 dwa testy kontrolne zaliczone i dwa czerwone, H01 pojedynczo 0/1. Zmiany po 2e62810f dotyczyły m.in. mobilnego offline, CSS i pierwszego ekranu. Nie przenoszę całej macierzy na nowy SHA.
- Sześć nazw poza mapą z [inwentaryzacji](POLA.md) wymaga interpretacji. public_athletes i public_training_logs to widoki w supabase/migrations/20261252_blokada_poza_tablica.sql. radio_top i radio_comments_view dotyczą radia. f6_klucze_odrzucone oraz okienko_wiedza (js/wiedza-panel.mjs:82) wymagają decyzji o źródle i właścicielu. Nie są sześcioma dowiedzionymi stratami tabel.

### Reprodukcja z dwóch odłączonych kopii

DOCTOR wskazuje katalog tego dokumentu, OLD i ONE katalogi repozytorium z podanymi pełnymi SHA. Node 24.12.0, zależności wg README. Skrypt wpis.py wymaga Playwright. Skrypty nie uruchamiają baz użytkowników. Ustawienie katalogów dotyczy jedynie podpowłoki testowej.

```bash
node "$DOCTOR/reality.mjs" "$OLD" "$ONE" | diff -u "$DOCTOR/POLA.md" -
python3 "$DOCTOR/wpis.py" "$OLD" "$ONE"
(
 cd "$ONE" || exit 1
 export TZ=Europe/Warsaw BM_FILM=0
 export HOME=$(mktemp -d) XDG_DATA_HOME=$(mktemp -d) XDG_CONFIG_HOME=$(mktemp -d)
 node "$DOCTOR/cele.mjs" 2e62810f67c4f9eda99bddf24d446ed650d0fc73
 node --test --test-name-pattern='strona demonstracyjna' one/heritage-http.test.mjs
 node --test --test-timeout=180000 --test-concurrency=2 one/migracja*.test.mjs one/convergence-migracja.test.mjs one/beta-{odczucia,dziennik}.test.mjs one/zawody.test.mjs one/{zywienie,dziennik-jedzenia,convergence-intervals}.test.mjs one/heritage-*.test.mjs one/{czeslaw-poczatek,komunikacja,odznaki,plan-na-zegarek}.test.mjs
 node --test --test-timeout=180000 --test-concurrency=2 one/mirror/*.test.mjs one/{bramka-fit,convergence-fit-kontrakt,convergence-fit,convergence-moderacja,genesis-fit,profil-porownanie,rejestr-fit,teczka,uprawnienia-polecen,zgody-osoby}.test.mjs
)
```

Dla kontroli nowej wersji przekaż jej pełny SHA jako argument cele.mjs w czystej kopii tej wersji. Ręczne próby odbiorowe nie są częścią zielonego wyniku QUICK.

🔵 ASTRA CLOUD I — RELEASE ENGINEERING & AUTOMATED QUALITY
