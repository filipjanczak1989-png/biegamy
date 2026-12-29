# Rejestr czynności 1.3.3

**Every Meter** · [odbiór 1.3.6 i kontrola 1.3.5](METRY4.md). Zmienione R15, S23, U02, U06, U07, U09, T15, E12. Pozostałe oceny historyczne 1.3.3.

**Aktualizacja Reality Check III** · [dowody, źródła i rozstrzygnięcia](HISTORIA3.md). RC1-DUP jest własną reprodukcją. V i RC1-PWA/UI/POLA oraz uwagi do RC2 to ustalenia Janusza lub komentarze do wcześniejszych raportów Wicedyrektora. Oceny dotyczą wskazanej czynności. W D06 zmierzono wejście, nie jakość odpowiedzi.

[Wyniki i granice](ODBIOR133.md) · [Dziennik](DOWODY133.txt) · [Decyzje o polach](POLA133.md) · [Starsze tropy](REALITY.md)

Kolejność pomiarów to stare / One. ? oznacza NIE SPRAWDZONO. 390 oznacza Chromium 390 × 844. W i D mierzą samo wejście, nie wykonanie całej operacji. Częściowy dowód otwarcia nie wystarcza do potwierdzenia parytetu funkcji. Przy migracji „zostaje” oznacza pozostanie po starej stronie. Ścieżki One względem one/, zwykle .mjs. Kolumny obu aplikacji też wskazują źródła. P0 przed przełączeniem, P1 codzienne, P2 decyzja.


## Trening

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
R01 | zawodnik.html:2870, zrzut do ocr-training-screen | wpis-biegu 60–80, skan/panel pod BM_OCR_LAB. Podgląd przekazuje dzień, godzinę, km, czas. Brak dowodu pełnego odczytu zdjęcia na telefonie | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 A3 | zrzut → popraw pola → jeden wpis
R02 | kalendarz.html:3957 odczyt zdjęcia treningu | widok-kalendarza, brak potwierdzenia importu z obrazu | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 A3 | sprawdź edycję i anulowanie przed zapisem
R03 | zawodnik.html:3256 dystans i czas | wpis-biegu 252+, kalkulator beta. 5 km w 24:59 daje 5:00 zamiast starego 4:60 | 2/2 | fragmenty obu | ? | lokalne obliczenia | nie dotyczy | calc133 | LEPIEJ | 1 K3 | 5 km, 24:59 lub 4:30. Sprawdź dopełnienie
R04 | zawodnik.html:3300 dystans i tempo | wpis-biegu 252+, 5 km przy 4:30 daje 22:30 | 2/2 | fragmenty obu | ? | lokalne obliczenia | nie dotyczy | calc133 | RÓWNOWAŻNIE | 1 K3 | 5 km, 24:59 lub 4:30. Sprawdź dopełnienie
R05 | zawodnik.html:2008,3097,3133 ręczne odcinki i suma | wpis-biegu 252+, powtórzenia, przerwy, suma i zapis w beta. Ograniczenie szkicu X03 | ? | ? | ? | ? | dawne splits poza paczką | POLA133 + kod | CZĘŚCIOWO | 1 K3 | 2 × 400 m, dwa różne czasy. Dawny kod wypełnia pusty dystans, trwałości listy nie potwierdzono
R06 | zawodnik.html:1995,9531 luźny start | widok-teczki 64 osobna edycja. Brak dowodu równoważnego wpływu na prognozy casual_effort obecne w eksporcie zgodnie z mapą v3. Sama obecność klucza nie dowodzi wycieku. | ? | ? | ? | ? | casual_effort → luzno | POLA133 + kod + RC1-POLA | CZĘŚCIOWO | 1 K3 | parkrun treningowy odróżnialny od próby maksymalnej również przy analizie Potwierdzić regułę znacznika z K1.
R07 | zawodnik.html:9520 tętno z ręki | rozszerzony-trening POLA.tetno czeka na zgodę dla wpisu ręcznego | ? | ? | ? | ? | ? | kod | BRAK | 1 K1 + A2 | odczyt własny i odmowa trenerowi bez zgody
R08 | zawodnik.html:9521 suma podejść | widok-teczki:52–69 osobny opis, migracja/przeklad wznios zachowany | ? | ? | ? | ? | wznios → wGore, zaokrąglenie do m | POLA133 + kod | CZĘŚCIOWO | 1 K3 | 230 m widoczne po imporcie i korekcie
R09 | zawodnik.html:9522 kcal treningu | rozszerzony-trening POLA.kalorie czeka, brak zatwierdzonej zgody | ? | ? | ? | ? | ? | kod | BRAK | 1 K1 + A2 | nie zastępować wartości z pomiaru bilansem posiłków
R10 | zawodnik.html:9524 odnośnik Strava | teczka.link tylko dla autora. KONTRAKT-TRENINGU i wpis-biegu bez równoważnego pola. Patrz X01 | ? | ? | ? | ? | tylko bezpieczny HTTPS bez parametrów | POLA133 + kod | CZĘŚCIOWO | 1 K1 + A2 | zachować prywatność linku, wskazać źródło
R11 | zawodnik.html:2069,9514 obrazy i filmy treningu | rozszerzony-trening POLA.zalacznik czeka na reguły retencji. Zdjęcie posta nie jest plikiem biegu | ? | ? | ? | ? | ? | kod | BRAK | 1 K1 + A2 | odczyt pliku tylko za zgodą, usuń z kontem
R12 | zawodnik.html:9525 feel wraz z zapisem | wpis-biegu i beta-odczucia.test i miasto/kronika:113 osobne zatwierdzenie Późniejsza ocena wymaga osobnego kroku. | ? | ? | ? | ? | feel wyłączone | POLA133 + kod + RC1-POLA | CZĘŚCIOWO | 1 A2 | zamknięcie po samym biegu nie sugeruje zapisania oceny Porównaj formularz przed zapisem i po nim.
R13 | zawodnik.html:9523 uwaga i odpowiedź trenera | odczucia, beta-odczucia.test. Cofnięcie usuwa również odpowiedź, stare comment i coach_comment pominięte | ? | ? | ? | ? | oba komentarze wyłączone | POLA133 + kod | CZĘŚCIOWO | 1 K3 | ponowny odczyt po zgodzie, korekta, odmowa po cofnięciu
R14 | zawodnik.html:4865 i kalendarz.html:3206 prognoza na siedem dni | pierwsze 456 mówi o niedostępności prognozy. Pogoda po biegu w teczce | ? | ? | ? | ? | ? | kod | BRAK | 2 A2 | sprawdzić dzień, lokalizację, odmowę GPS
R15 | training_logs.logged_at, dzień i możliwa godzina zapisu zamiast startu | Mieszane UTC przenosi 3200 m do niedzieli. NULL zachowany poza dziennikiem. 15 prawidłowych startów zachowuje daty. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P1 K1 | Porównaj poniedziałek i oba 02:15.
R16 | zawodnik.html:8754 wykres splits, trening ręczny i importowany | training_logs.splits, details, gap_pace, cadence pominięte | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | wykazać ponowny odczyt osobno bez zegarka i po utracie dostawcy
R17 | kalendarz.html przypisanie wykonania do planu | training_logs.planned_training_id wchodzi, training_id pomijane | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | rozliczyć stare wpisy z samym drugim identyfikatorem

## Trener, administracja i konto

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
T01 | kalendarz.html:1430 tydzień, typ, km, czas i opis | migracja/plan-dawny i przeklad, test tygodnia i pierwszeństwa późniejszej zmiany One | ? | ? | ? | ? | plan i późniejsze korekty One | POLA133 + kod | CZĘŚCIOWO | 1 K3 | odczyt obu stron również dla wolnego dnia
T02 | trenerskie coach_workout_templates | historia tylko do odczytu | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | wczytanie starej jednostki do nowego planu bez przepisywania
T03 | coach_week_templates i coach_week_template_workouts | historia, brak gwarancji kopiowania tygodnia | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | rozkład siedmiu dni po zmianie daty
T04 | approve-training-plan, korekta planu przed publikacją | training_plan_workouts pomija edited_by_coach, target_hr_min/max/zone. Kroki trainings mogą nieść strefę | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | porównać zakresy HR i autora w obu źródłach
T05 | kalendarz.html:1290–1348 powiązanie ćwiczenia | trainings.exercise_ref i steps_version pominięte | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K3 | otworzyć wskazane ćwiczenie, porównać interpretację kroków
T06 | js/plan-prosby.mjs:67 otwarty wniosek | plan_prosby zostaje u starego trenera | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 0 K1 | kolejka rozliczona przed zamknięciem
T07 | js/plan-zmiany.mjs ustalenie kto przełożył | plan_zmiany pozostaje | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K3 | zapewnić odczyt autora i terminu sprzed zmiany lub opisać granicę
T08 | trener.html:7468 prywatne tagi i uwagi | coach_athlete_notes poza paczką | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | nie ujawniać następcy, ścieżka dostępu autora
T09 | trener.html tp-screens-input oraz tp-coach-note | widok-planu i plan-dawny nie dowodzą przepisania zdjęcia do planu | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 K3 | porównać ekran, korektę, publikację i przypisanie
T10 | zawodnik.html komunikacja po treningu | training_logs.read_by_coach, coach_gif poza paczką | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | uniknąć fałszywych nieprzeczytanych i utraty kontekstu
T11 | ankieta.html, wellness, injuries | athlete_intake_forms i stan zdrowia pozostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | nowa zgoda, brak informacji nie oznacza zdrowia
T12 | profil.html:2283 moderator usuwa wpis | moderatorzy i moderacja_dziennik zostają. convergence-moderacja.test dla nowej roli | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 0 K1 | wyznaczyć ponownie, odrzucić starą sesję
T13 | zgloszenia i komentarze_zgloszenia | trwające postępowania zostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 0 K1 | potwierdzić właściciela, zamknięcie i dostęp do dowodu
T14 | supabase/functions/storage-zajetosc-raport oraz wpisy-zdjecia-sprzatanie | migracja/obrazy weryfikuje import, nie dowodzi administrowania limitami | ? | ? | ? | ? | jak obok | POLA133 + kod | NIE SPRAWDZONO | 1 K1 | raport zajętości i bezpieczne usuwanie osieroconych plików
T15 | js/usun-dane.js i zgody | Usunięcie przez operatora bez odświeżenia utrwala poprzedni wkład. Także po odebraniu roli. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P0 K1 | Powtórzyć deletion4 dla dodania i wycofania.
T16 | profil.html linki Strava, Instagram, Garmin, Facebook i miasto | athletes pomija kontakty, is_public wchodzi | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | porównać widoki gościa, znajomego i zablokowanego
T17 | profil.html publiczność HR i tras | hr_public, trasy_publiczne, trasy i trasy_mapa wyłączone | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 0 K1 | dawny profil publiczny nie udostępnia nowych danych zdrowotnych
T18 | profil.html awatar, galeria i okładka | osobna paczka obrazów i kontrola braków, profile_posts zostają, okladka_scena wyłączona | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | rozliczyć pliki niezależnie od rekordów
T19 | trener.html specjalizacja, zdjęcie i bio | coaches przenosi id, nazwę i datę | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K1 | zweryfikować ponowny wybór właściwego trenera
T20 | js/mfa.mjs, login.html | auth.users nie kopiuje haseł i materiału logowania | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 1 K1 | sprawdzić odzyskanie właściwej tożsamości i ponowną konfigurację MFA
T21 | js/okienko.js pamięć rozmów | okienko_pamiec i okienko_v2_rozmowa pozostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K2 | powiadomić o granicy pamięci, bez importu niejawnego

## Starty, społeczność i pomoc

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
S01 | races.html:304,917 filtr województwa, miesiąca i wyszukiwanie | zawody.test kalendarz organizacji z dodawaniem przez trenera, nie dowodzi ogólnopolskiego wyszukiwania | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K3 | porównać zakres katalogu i uprawnienia dodającego
S02 | races.html:561,565 organizator i regulamin | races.url_organizer wchodzi, godzina i url_regulamin odpadają | ? | ? | ? | ? | jak obok | POLA133 + kod | GORZEJ | 1 K1 | dotrzeć do regulaminu i godziny ze starego startu
S03 | supabase/functions/race-image zdjęcia wydarzenia | races pomija obie okładki i signup_count | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 2 A2 | nie wyświetlać zera jako potwierdzonej frekwencji
S04 | race_signups rejestracja i cel | zawody.test rozróżnia zapis, ukończenie i czas. Przyszły zapis bez dystansu czeka na decyzję | ? | ? | ? | ? | ? | kod | RÓWNOWAŻNIE | 1 K3 | brak fikcyjnego wyniku
S05 | js/wynik-zgloszony.mjs:135 porównanie oficjalnego wyniku | wyniki_zgloszone w paczce oba czasy i źródło. Przekład:324 zachowuje czasy i stan, nie odwzorowuje wprost zrodlo. Mapa pomija uwagi, oficjalny_result_id, różnicę i autora wpisu | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | zachować możliwość wyjaśnienia rozbieżności
S06 | js/moje-wyniki.mjs:44–53 podpowiedź po nazwie i roczniku z listą odrzuconych | brak f6_klucze_odrzucone w mapie, data urodzenia i f6_runner_key wyłączone. Tabela opcjonalna już u źródła | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 K1 | dwóch imienników, odmowa i ponowna synchronizacja bez przypisania cudzego wyniku
S07 | prs.html i athletes cztery rekordy z latami | migracja/przeklad obsługuje cztery dystanse 2550,12 s → 2551 s w skrócie. Oba źródła uznają 21097 m, próg 21098 w testerze wymaga decyzji. | ? | ? | ? | ? | 4 dystanse | POLA133 + kod + RC2-03/05 | CZĘŚCIOWO | 1 K3 | oddzielić dawny deklarowany rekord od wyliczonego i zweryfikować rok Uzgodnić tolerancję i sposób prezentacji czasu.
S08 | js/spolecznosc-nowa.mjs relacja, obserwowanie i blokada | friendships, follows i blokady w paczce, heritage-spolecznosc.test ogranicza profil po blokadzie | ? | ? | ? | ? | relacje i blokady w mapie | POLA133 + kod | CZĘŚCIOWO | 0 K1 | po imporcie zablokowany znajomy nie czyta przez historyczny link
S09 | profil.html:2283 i wpisy_komentarze | wpisy, stan zdjęcia, ukrycie i komentarze w paczce, obrazy oddzielnie | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | ukryte nie mogą wrócić po drugim imporcie
S10 | log_comments i log_reactions pod treningiem | reakcje historyczne sumowane po typie (przeklad i reakcjeZa), spolecznosc_brawa przechodzi inaczej | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | nie dublować licznika, wyjaśnić możliwość cofnięcia starej reakcji
S11 | messages i peer_messages prywatna korespondencja | migracja/wiadomosc, historia tekstu i opis mediów, bez odtwarzania plików. komunikacja.test chroni nowy wątek | ? | ? | ? | ? | opis zamiast pliku, brak read | POLA133 + kod | CZĘŚCIOWO | 1 K1 | sprawdzić wątek i licznik po migracji
S12 | trener.html:3649,5374 i zawodnik.html:11289 GIF i pliki | widok-rozmow, komunikacja.test zdjęcia ze zgodą, messages.attachments poza historią | ? | ? | ? | ? | załączniki zostają | POLA133 + kod | CZĘŚCIOWO | 1 K1 | oddzielnie JPEG, GIF, film i plik, odmowa obcemu, wycofanie
S13 | supabase/functions/send-push telefon | komunikacja.test potwierdza pobranie po sygnale. Fizyczny push niepotwierdzony | ? | ? | ? | ? | wymaga ponownego powiązania | POLA133 + kod | CZĘŚCIOWO | 1 K1 | odbiór sprzętowy po aktywacji, wyciszenie i odpięcie konta
S14 | morning-brief-cron pora porannego komunikatu | athletes.morning_push_hour i enabled pominięte | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | ponowny opt-in z godziną w strefie użytkownika
S15 | trener.html:993,5741 raport za okres | ai_reports pozostają, bez dowodu odzyskania treści w One | ? | ? | ? | ? | jak obok | POLA133 + kod | NIE SPRAWDZONO | 1 K3 | eksport własny przed zamknięciem
S16 | trener.html:6153 wysyłka raportu e-mailem | athletes.email_reports_enabled poza paczką | ? | ? | ? | ? | jak obok | POLA133 + kod | NIE SPRAWDZONO | 1 K1 | kontrolowany odbiorca testowy, zgoda, błąd i ponowienie
S17 | miesiac-cron i harmonogram tygodniowy | athletes auto_report_day_of_week oraz godziny i daty ostatniej wysyłki pominięte | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | uniknąć dwóch wysyłek przy przełączeniu
S18 | wyzwania.html:85 pojedynek | duels oba wyniki, okres i zwycięzca w paczce, heritage testuje archiwum | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | porównać zamrożony remis po korekcie
S19 | radio.html:196,366,448,533,752 słuchanie, lajki, top, komentarz i playlista | sześć tabel radio pozostaje. podcast nie jest dowodem zachowania list | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 2 D | podać sposób dostępu do własnych list
S20 | gra.html:15,882,1502 Wyzwanie dnia, wynik i ranking | game_scores, gra_konto, gra_rundy i gra_wyniki pozostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 2 D | decyzja o historii wyników niezależnie od pojedynków i Biegusia
S21 | zawodnik.html:9535 warm-up mentalny po grze | brak game_scores w paczce | ? | ? | ? | ? | jak obok | POLA133 + kod | NIE SPRAWDZONO | 2 K3 | rozliczyć wpływ na starą ocenę bez generowania biegu
S22 | konkursy i konkurs_zgloszenia | oba poza paczką | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 1 K1 | zamknąć konkurs i udostępnić wynik przed archiwizacją
S23 | js/akcja.mjs i akcja-licznik, rzeczywiste km | Dla Fabianka, trzy źródła dają 12 771 m wobec 4257 m. Wybór w One nie zmienia domyślnego salda starej akcji. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | GORZEJ | P0 K1 + Dyrektor | Oddziel zatwierdzenie zawodnika od zgody na wyłączenie.
S24 | js/wyniki-biegu.mjs zamrożony wynik | akcja_bieg_uczestnicy pomija wynik_zamrozony i metadane weryfikacji | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 0 K1 | porównać gotowy wynik sprzed i po wycofaniu treningu. Brak pola nie dowodzi zmiany wyniku
S25 | js/firmy-panel.mjs i firma-zgloszenie | firmy i zgłoszenia zostają, akcja_sponsorzy tylko stawka w historii | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 1 K1 | osobno deklaracja, potwierdzenie i kwota publiczna
S26 | js/cegielki-konto.js, js/ulica.mjs | akcja_cegielki i akcja_ulica pozostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 1 K1 | anonimowa suma nie zastępuje dostępu do własnych podziękowań
S27 | odznaki.html nagrody z datą | achievements id i czas, migracja/przeklad dawne znaczniki. Test katalogu 144 ID nie dowodzi dostępności każdego pliku | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 0 K1 | porównać znane i nieznane ID, daty i grafiki bez ponownego przyznania

## Jedzenie

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
N01 | nutrition.html:628,3349 skan kodu kamerą | widok-zywienia i biblioteka-jedzenia bez potwierdzenia skanera produktów | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 A2 | znany kod, brak kamery i ręczna korekta
N02 | nutrition.html:3384 EAN przez food-search-off | lokalna biblioteka nie dowodzi odczytu Open Food Facts | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 K3 | zgodność produktu i jednostki na 100 g
N03 | nutrition.html:4441–4446 równoległe OFF i USDA | widok-zywienia:223–234 kopia lokalna bez dowodu obu dostawców | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 K3 | jeden niedostępny, drugi poprawny, deduplikacja
N04 | nutrition.html:4895 food-recognize | brama-ai:50 ma instrukcję zdjęcia, bez potwierdzonego przejścia do dziennika | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K2 | zasymulować odpowiedź portu i poprawić porcję przed zapisem
N05 | nutrition.html:2518 generate-recipe z dostępnych składników | widok-zywienia:223 biblioteka, nie dowód generowania | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 2 K2 | odróżnić gotowy przepis od nowego
N06 | nutrition.html:1969–1989 moderator publikujący przepisy | przepisy_reczne zostają | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | CZĘŚCIOWO | 1 K1 | prawo autora i moderatora, publikacja oraz wycofanie
N07 | nutrition.html:2639 ulubione | widok-zywienia 329 obsługuje nowe ulubione, stary wybór poza paczką | ? | ? | ? | ? | stare ulubione zostają | POLA133 + kod | CZĘŚCIOWO | 1 K3 | odczyt własnych receptur i zapisanych porcji
N08 | nutrition.html:1491,1602 profil i dziennik | nutrition_meals, nutrition_profiles i kopia celu deficytu wyłączone | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 0 K1 | poinformować o luce w bilansie, udostępnić uprawniony eksport
N09 | nutrition.html:750 mikroelementy | mikro:1–20 brak składnika nie jest zerem. Test receptury i zmiany etykiety | ? | ? | ? | ? | ? | kod | RÓWNOWAŻNIE | 1 K3 | nie zmieniać spożycia wstecz
N10 | nutrition.html dziennik dnia | dziennik-jedzenia.test, zywienie.test własny produkt, waga, historia siedmiu dni | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K3 | nie mylić historii utworzonej w One z importem dawnego dziennika
N11 | supabase/functions/food-micronutrients uzupełnianie danych | mikro potrafi sumować znane pola | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 K3 | osobno sprawdzić wzbogacanie danych, tolerancję nieznanych

## Urządzenia

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
U01 | intervals-oauth i intervals-status | convergence/intervals:377–426 własna sesja, zakres odczytu i osobna zgoda planu, dwa źródła sekretów zostają | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 0 K1 | ponowne połączenie wyłącznie właściwego zawodnika i organizacji
U02 | intervals-sync i intervals-activity-detail | 4257 m raz dla zegarka i kopii. Dwa prawdziwe starty o identycznych parametrach wymagają decyzji. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P1 K1 | Sprawdzić rano i wieczorem przed i po decyzji.
U03 | intervals-webhook odświeżenie bez otwierania aplikacji | test pobierania nie rozstrzyga czasu dostarczenia zdarzenia | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 AL | opóźnienie, cofnięcie i brak przeglądarki
U04 | intervals-push przekazanie planu | plan-na-zegarek.test zapis kroków i ponowienia na porcie testowym | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K3 | czytelność treningu i jego odwołania na fizycznym zegarku
U05 | intervals-odlacz oraz uprawnienia | convergence/intervals i testy zakresów, ponowna zgoda bez starych raportów FIT | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 0 K1 | porównać każdą organizację i ponowne logowanie
U06 | strava_activities i athletes.strava_connected_at | Prywatna Strava, ręczny i zegarek dają w One 4257 m, w starej akcji 12 771 m. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P0 K1 | Porównać obie księgi i uprawnienia.
U07 | js/zrodlo-zegarka.mjs identyfikacja źródła | W 4 z 6 kolejności źródło widoczne po imporcie etapowym różne od paczki. Po decyzjach zgodne salda 30 par z One, w tym TCX. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P1 K1 | Uzgodnić pierwszeństwo i identyfikator wpisu.
U08 | integracja z zegarkiem w starym systemie | mirror/*.test bada inne urządzenia i dane testowe | ? | ? | ? | ? | ? | kod | NIE SPRAWDZONO | 1 AL | odrębny odbiór fizyczny BLE, sprzętu i utraty sygnału
U09 | przywrócenie po przełączeniu | Ponowna migracja respektuje zmianę odpowiedzi raz, dwa, raz. Powrót do starej aplikacji nieoceniony ponownie. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P1 K1 | Oddzielić ponowienie od powrotu.

## Starty, społeczność i pomoc

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
S28 | zawodnik.html:4108–4135 i sb.js:4805 zapisują miejscowość i klucz imprezy | Cele w dwóch miastach rozróżnione po dwukrotnym imporcie, cele.mjs | ? | ? | ? | ? | 2 → 2 → 2 | cele | RÓWNOWAŻNIE | 0 K1 | zachować dwa różne cele, powtórka bez duplikatu, rozliczenie musi wykryć zgubienie celu również bez race_id
S29 | akcja_bieg_uczestnicy informacja o regulaminie i zgodzie rankingowej | regulamin_at, regulamin_wersja, ranking_zgoda_at pominięte | ? | ? | ? | ? | poza zakresem transferu opisanego pola lub stanu | POLA133 + kod | BRAK | 0 K1 | nie publikować nazwiska ani dziecka na podstawie samego numeru startowego
S30 | wyzwania.html zaproszenie i przyjęcie | migracja/przeklad przenosi zakończone obsługiwane typy, przyjęte do historii, oczekujące klasyfikuje osobno | ? | ? | ? | ? | jak obok | POLA133 + kod | CZĘŚCIOWO | 1 K1 | uzgodnić zamknięcie lub ponowienie zaproszeń przed przełączeniem
S31 | compare.html:273 porównanie zawodników | profil-porownanie.test wzajemna zgoda znajomych, tylko wspólne kategorie | ? | ? | ? | ? | ? | kod | CZĘŚCIOWO | 1 K1 | utrzymać odmowę dla obcego po migracji

## Warsztat i rozmowy

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
CN1 | trener.html:7464 Start | zespol-trenera:86–100 tekst i dzień, bez tagu. Start w kalendarzu nie zastępuje prywatnej uwagi o nim | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N1 + kod | BRAK | 1 K3 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN2 | trener.html:7464 prywatny tag Cel | brak osobnego tagu. Cel zawodnika to inny zakres widoczności | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N2 + kod | BRAK | 1 K3 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN3 | trener.html:7464 prywatny tag Kontuzja | brak bezpiecznego odpowiednika w zwykłej notatce. widok-trenera:437 wprost zabrania danych zdrowotnych. Nie kopiować bez rozstrzygnięcia uprawnień | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N3 + kod | BRAK | 0 K1 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN4 | trener.html:7464 prywatny tag Samopoczucie | brak tagu. Odczucia udostępniane przez zawodnika nie są prywatną obserwacją trenera | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N4 + kod | BRAK | 0 K1 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN5 | trener.html:7464 prywatny tag Życie | brak tagu, zakaz danych innych osób, konieczna polityka historycznego dostępu | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N5 + kod | BRAK | 1 K1 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN6 | trener.html:7464 prywatny tag Strategia | tekst, brak tagu. Bloki sezonu nie zachowują automatycznie prywatnej strategii | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N6 + kod | BRAK | 1 K3 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN7 | trener.html:7676–7681,7970–7998 lista 20, najpierw aktywne, termin zdarzenia, zamknięcie i ponowne otwarcie | One do 500 notatek w danej relacji, edycja wersjonowana i usuwanie, bez pól is_resolved/resolved_at. Wersja chroni zapis, nie jest historią zmian treści. Pełnego audytu edycji w starym systemie także nie potwierdzono | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N7 + kod | CZĘŚCIOWO | 1 K1 i K3 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CN8 | prywatne coach_athlete_notes poza migracją | na ekranie One dostęp autora. convergence/mapa-danych:56–59 daje kopię zawodnikowi i trenerowi, również nazwy grup. UI informuje o notatkach. Nie stwierdzam nieautoryzowanego wycieku. Wymagana świadoma decyzja przed przeniesieniem | ? | ? | ? | ? | coach_athlete_notes zostaje | SPOJNOSC N8 + kod | CZĘŚCIOWO | 0 K1 | Otwórz prywatną kartę, odtwórz kategorię i stan po zmianie trenera, porównaj eksport
CM1 | trener.html:5407–5451 i zawodnik.html:4408–4418,13211–13276 nagranie obu stron, format zależy od urządzenia, odczyt z prywatnego magazynu | widok-rozmow tekst i zdjęcie, bez potwierdzenia nagrywania głosówki do rozmówcy. Asystent głosowy nie zastąpi nagrania | ? | ? | ? | ? | opis, bez pliku | SPOJNOSC M1 + kod | CZĘŚCIOWO | 1 A2 i K1 | Wyślij w obu kierunkach, odbierz po przejściu, sprawdź po cofnięciu
CM2 | trener.html:5454–5476,6592 wiele zdjęć, osobne ścieżki, GIF :5374 | widok-rozmow JPEG. migracja/wiadomosc zastępuje znaczniki opisem | ? | ? | ? | ? | opis, bez pliku | SPOJNOSC M2 + kod | CZĘŚCIOWO | 1 A2 i K1 | Wyślij w obu kierunkach, odbierz po przejściu, sprawdź po cofnięciu
CP1 | trener.html:2578–2604 ruchome okna 7/30/90 od chwili odczytu | porownywarka:16 tydzień, cztery pełne tygodnie i rok. zestawienieZespolu dopuszcza do 93 dat włącznie, UI zespołu 7/14/28. Ruchome 30 dni to inny zbiór niż miesiąc i 28 dni | ? | ? | ? | ? | ? | SPOJNOSC P1 + kod | CZĘŚCIOWO | 1 K3 | Porównaj na granicy miesiąca, dwa różne dystanse i jeden dzień wolny
CP2 | trener.html:2578 najlepsze tempo = minimum z 30 dni, średnie arytmetyczne po wpisach mających tempo. Filtr biegania jest przy km, nie przy tej liście | forma minimum trzy spokojne biegi, pełne tygodnie, suma czasu ruchu podzielona przez sumę dystansu. Brak dowodu równoważnego minimum 30 dni. Nie mieszać z rekordem dystansu | ? | ? | ? | ? | ? | SPOJNOSC P2 + kod | CZĘŚCIOWO | 1 K3 | Porównaj na granicy miesiąca, dwa różne dystanse i jeden dzień wolny
CP3 | trener.html:1171–1207 raporty 1/7/30 z datą końca. zawodnik.html:5251 oraz compare.html dotyczą znajomych. Dwóch niezależnych dowolnych okien A/B nie potwierdzono | analiza tydzień/miesiąc wobec poprzedniego, widok-kalendarza-zespolu poprzedni równy zakres. Nie klasyfikuję dowolnego A/B jako dowiedzionej regresji | ? | ? | ? | ? | ? | SPOJNOSC P3 + kod | NIE SPRAWDZONO | 2 D i K3 | Porównaj na granicy miesiąca, dwa różne dystanse i jeden dzień wolny
CG1 | trener.html:3863,4238–4306 zaznacz wszystkich, rozesłanie tygodnia i powiadomienia | coach-pro.test, szkic dla wielu, kolizje, ponowienie i cofnięcie. Powiadomienia rzeczywistych urządzeń niesprawdzone Nie przenoś wyniku kopii indywidualnej na cały zespół. | ? | ? | ? | ? | ? | SPOJNOSC G1 + kod + RC2-08 | CZĘŚCIOWO | 1 K3 | Powtórz dla dwóch grup, jednej kolizji i odebranej zgody Sprawdź sumy po kopiowaniu dla każdej osoby.
CG2 | trener.html:3212,5144 przegląd aktywności i zbliżających się startów | zespol-trenera:18 strony 12 i 25 osób, starty 14 dni, panel ma grupy, filtry i wyszukiwanie. Porownywarka do sześciu osób. widok-rozmow wysyłka do wielu w oddzielnych rozmowach. Brak zgody nie jest zerem | ? | ? | ? | ? | ? | SPOJNOSC G2 + kod | CZĘŚCIOWO | 2 K3 | Powtórz dla dwóch grup, jednej kolizji i odebranej zgody

## Nawigacja tygodniowa

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
W01 | kalendarz.html tydzień | Otwórz Kalendarz w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 1 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W02 | js/dzis-nowy.mjs 9 lista ostatnich | Otwórz Dziennik treningów w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 2 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W03 | races.html lista imprez | Otwórz Starty w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 3 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W04 | js/forma-zakladka.mjs obciążenie i km | Otwórz Forma i analiza w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 4 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W05 | profil.html życiówki | Otwórz Profil sportowy w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 5 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W06 | compare.html:273 wybór do porównania | Otwórz Porównywarka w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 6 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W07 | odznaki.html gablota | Otwórz Odznaki w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 7 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W08 | nutrition.html cel posiłku | Otwórz Jedzenie w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 8 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W09 | zawodnik.html rozmowa z trenerem | Otwórz Wiadomości w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 9 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W10 | zawodnik.html plan i wykonanie tygodnia | Otwórz Historia w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 10 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W11 | js/okienko.js asystent | Otwórz Wiesław w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 11 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W12 | js/dzis-nowy.mjs 65 licznik wykonania | Otwórz Plan i wykonanie w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 12 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W13 | js/zrodlo-zegarka.mjs identyfikacja urządzenia, osobna ewidencja sprzętu ? | Otwórz Sprzęt w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 13 | NIE SPRAWDZONO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W14 | nutrition.html:1491 posiłki | Otwórz Dziennik żywieniowy w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | stare posiłki nie wchodzą | mobile133 wiersz 14 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W15 | zawodnik.html:1704 cel startowy, osobny cel objętości ? | Otwórz Cele w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 15 | NIE SPRAWDZONO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W16 | wyzwania.html:85 rywalizacja | Otwórz Wyzwania w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 16 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W17 | js/dzis-nowy.mjs:49 zgłoszenie bólu | Otwórz Ból i dyskomfort w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 17 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W18 | zawodnik.html:1479 push, osobna skrzynka ? | Otwórz Powiadomienia w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 18 | NIE SPRAWDZONO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W19 | zawodnik.html:1144 wzmacnianie | Otwórz Siła w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 19 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji
W20 | zawodnik.html:1738 generator planu | Otwórz Generator planu w układzie tygodnia | ?/1 | ?/390 | ?/tydzień | ?/bez nagłówka | ? | mobile133 wiersz 20 | CZĘŚCIOWO | 2 A2 | Sprawdź ten sam ekran z przywróconej sesji

## Układ dnia

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
D01 | js/dzis-nowy.mjs:1253 plan widoczny na karcie | Otwórz trening → dzień planu | ?/1 | karta/390 | ?/zachowany | ? | ? | day133 1 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D02 | js/forma-zakladka.mjs obciążenie | Forma i analiza → forma | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 2 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D03 | zawodnik.html:2579 jutro | Jutro → następny dzień planu | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 3 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D04 | js/dzis-nowy.mjs:9 ostatni trening | Ostatni bieg → dziennik F5 różni się od zamknięcia PWA. Po ponownym wejściu zniknęły filtr Tempo, zaznaczenie i pozycja 957 px. | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 4 + RC1-PWA | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek Sprawdź wznowienie na tym samym koncie oraz odmowę innemu.
D05 | js/miasto.mjs ulice | Miasto Dobra → ulica | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 5 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D06 | js/okienko.js pytanie | Wiesław → rozmowa P0 pilna pomoc przegrywa z rutyną treningową. P1 zaprzeczenie gorączki blokuje plan. P2 utrata tematu rozmowy. | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 6 + V-01/02/03 | CZĘŚCIOWO | 0 K2 + K1 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek Odtworzyć osobno trzy dialogi z rejestru Janusza.
D07 | js/spolecznosc-nowa.mjs znajomi | Społeczność → treningi znajomych | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 7 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D08 | profil.html profil | Ja → konto | ?/1 | ?/390 | ?/zachowany | ? | ? | day133 8 | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek
D09 | js/dzis-nowy.mjs:46 Zaloguj wynik | Dodaj aktywność → wybór rodzaju 1366 × 584 wymaga przewijania do Sprawdź bieg. Przycisk zapisu później jest widoczny. | ?/1 | karta/390 | ?/Dzisiaj | ? | ? | day133 9 + RC1-UI | CZĘŚCIOWO | 1 A2 | Kliknij z Dzisiaj, odśwież bez czekania. Sprawdź konto i nagłówek Porównaj z wysokością 584 px.

## Dalsze ścieżki

ID | Pierwsze BiegaMy | One 1.3.3 | Czynności | Telefon | F5 | Offline | Migracja | Dowód | Ocena | Priorytet i właściciel | Próba odbiorowa
---|---|---|---|---|---|---|---|---|---|---|---
E01 | js/riegel.js predykcja z wyniku i wykładnika | forma.prognozy po kwalifikacji wyniku | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K3 | Porównaj wejściowe czasy i wiek rekordu
E02 | js/forma-zakladka.mjs CTL ATL TSB | forma.punkty i analiza, 38 pkt w ruchu wobec 42 bez ruchu | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K3 | Sprawdź 5 km 1670 s w tym 1500 w ruchu
E03 | js/dzis-nowy.mjs 65 większa z liczb wykonanych lub wpisów | warsztat i plan mają różne mianowniki. Zobacz calendar133 Oddzielny cel 8000 i wykonanie 5000. Wymaga kontroli etykiety, nie zamiany pól. | ? | ? | ? | ? | ? | kod i próby wg rejestru + RC2-01 | CZĘŚCIOWO | 1 K3 | Wykonaj 1 z 7, reszta w przyszłości Porównaj wykonanie z celem w obu kalendarzach.
E04 | js/dzis-nowy.mjs 55 wczoraj nie zrobiłem i cofnięcie | operacje-planu ogranicza rozliczone dni, brak dowodu identycznego cofnięcia | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 A2 | Oznacz wczoraj i przywróć
E05 | js/plan-zmiany.mjs przekładanie | operacje-planu.test zamiana obu dni albo żadnego, konflikt dwóch kart Kopia 110% daje 8800 + 5800 = 14600 m zamiast 15180 m. Interwały nie są skalowane. | ? | ? | ? | ? | ? | kod i próby wg rejestru + RC2-08 | CZĘŚCIOWO | 2 K3 | Zmień równolegle tydzień Ostrzec przed kopią i pokazać końcową sumę.
E06 | kalendarz.html powtórzenia w planie | plan-na-zegarek.test zapisuje kroki, tekst oddzielnie | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K3 | Przenieś serię i sprawdź liczbę przerw
E07 | js/dzis-offline.js migawka Dziś po awarii sieci | convergence/bez-internetu i hosting/proba-offline.py plan na życzenie | ? | ? | ? | migawka/plan na życzenie | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 A3 | Zgoda, brak internetu, powrót, wylogowanie
E08 | js/dzis-offline.js bez zapisu z migawki | alpha/mobile/szkic szyfruje szkic, ograniczenie X03 | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 A3 | Wznów po przerwaniu wpisu
E09 | privacy.html:286 przenoszenie danych, stary zakres CSV ? | eksport.mjs czas i ruch w osobnych kolumnach. checks133 | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Odtwórz 7199 i 7200 s
E10 | js/usun-dane.js żądanie usunięcia | convergence-usuwanie i migracja, ponowny import pomija usunięte konto | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Po usunięciu spróbuj ponowić paczkę
E11 | js/mfa.mjs drugi składnik | próba konta, ponowne wejście i unieważnienie | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Sprawdź odmowę starej sesji
E12 | js/akcja.mjs limity dzienne | Audyt SQL wykrył dwie kopie. Kwota 8,51 km przy 8514 m. Dokładność do metra wymaga surowych kwot. | ? | ? | ? | ? | jak obok | [METRY4](METRY4.txt) | CZĘŚCIOWO | P2 K1 | Sprawdzić zaokrąglenie na granicy limitu.
E13 | js/sezon.mjs zmiana dekoracji ulic z datą | miasto/kronika nie potwierdza tych samych sezonów | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K1 | Sprawdź datę graniczną na archiwalnej ulicy
E14 | miasto-druzyny.html Ulica Szkolna | brak dowodu mapowania drużyn szkolnych | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K1 | Otwórz tę samą szkołę i sumę po migracji
E15 | gra-cegielki.html gra Cegiełki | brak dowodu kontynuacji rozgrywki | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 2 D | Ustal los punktów bez zmiany historii
E16 | wieza.html:1420 Wieża | brak dowodu odpowiednika w One | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 2 D | Sprawdź dostęp i odczyt wyniku
E17 | js/wiedza-panel.mjs kolejka trenera i poprawianie odpowiedzi | czeslaw/wiedza sama obecność bazy nie dowodzi kolejki | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K2 | Sprawdź rolę i korektę wpisu
E18 | js/brief-dnia.js raz na dzień trenera | czeslaw-glos.test odprawa z planem i startami, cykliczność ? | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K2 | Przeładuj dwa razy i sprawdź po zmianie dnia
E19 | js/czeslaw-oddech.mjs stanowisko z prowadzeniem oddechu | nie potwierdzono identycznego prowadzenia zajęć | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K2 | Sprawdź przemiany faz bez sprzętu
E20 | js/wyszukiwarka-wynikow.js wyszukiwanie wyniku | zawody.test obejmuje potwierdzenie czasu, dostępność indeksu ? | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K1 | Wyszukaj zgłoszony i oficjalny wynik
E21 | js/dzis-nowy.mjs:13 zachęta do oceny zegarka do 48 h | beta-odczucia.test rozdziela zgodę, okno 48 h ? | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 A2 | Sprawdź 47 i 49 h
E22 | js/zrodlo-zegarka.mjs źródła zegarka | convergence-fit.test podgląd FIT, zgoda, odznaki i skrzynka | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Wgraj dwa razy i porównaj licznik
E23 | zawodnik.html:1704 powiązanie celu i zapisu | zawody.test zgłoszenie i wynik osobno, automatyzm ? | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Przypisz cel przy zapisanej osobie
E24 | js/odznaki-katalog.js kolekcja | miasto/kronika i odznaki.test, brak oględzin wszystkich ilustracji | ? | ? | ? | ? | ? | kod i próby wg rejestru | CZĘŚCIOWO | 1 K1 | Sprawdź identyfikator po zmianie grafiki
E25 | js/trasa-svg.mjs przebieg trasy | mapa v3 pomija publiczne trasy, brak dowodu widoku archiwalnego | ? | ? | ? | ? | ? | kod i próby wg rejestru | NIE SPRAWDZONO | 1 K1 | Otwórz trasę jako autor i obcy
E26 | zawodnik.html:9524 dotychczasowy link | podziel pomija odrzucony adres bez ostrzeżenia | ? | ? | ? | ? | ? | gaps133 | CZĘŚCIOWO | 1 K1 | X01
E27 | training_logs.details zegarek, odtworzenie czasu ruchu ? | podziel gubi ruch wejściowy | ? | ? | ? | ? | ? | gaps133 | CZĘŚCIOWO | 1 K1 | X02
E28 | zawodnik.html:2008 odcinki, dawny szkic ? | wpis-biegu:54 zakres szkicu pomija tempo i odcinki Po zamknięciu znika wyliczone tempo 7,31 km w 43 min. W obrębie karty odzyskano wszystkie wartości. | ? | ? | ? | ? | ? | gaps133 + V-04 | CZĘŚCIOWO | 1 A3 | X03 Porównaj osiem pól po zmianie konta i wznowieniu.
