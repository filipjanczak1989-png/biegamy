# Audyt 144 odznak po integracji

Stan z 31.12.2026, One `0106a71b`. Każdą odznakę przepuściłem przez prawdziwą historię odznak One na bazie danych: przyznanie, próg, poprawka, restart, powtórka i przeniesienie ze starej aplikacji. Dane są zmyślone, zasad zdobywania nie zmieniałem.

## Wynik

| | Liczba |
|---|---|
| Odznaki w katalogu | 144 |
| Da się dziś zdobyć w One | 103 |
| Wrześniowe 2026, okno zamknięte | 2 |
| Wstrzymane do odbioru prywatności | 4 |
| Pominięte decyzją Dyrektora (urodziny, klikanie logo) | 2 |
| Nadawała baza starej aplikacji | 2 |
| Bez reguły, nikt ich nie zdobędzie | 31 |

| Sprawdzenie | Wynik |
|---|---|
| Przyznana poniżej progu | 0 |
| Przyznana za rower albo za World | 0 |
| Utracona po poprawce treningu | 0 |
| Zmieniona po restarcie | 0 |
| Przyznana dwa razy | 0 |
| Przeniesiona ze starej aplikacji ze swoją datą | 144 z 144 |
| Przepada bez otwarcia aplikacji w terminie | 2, tylko wrześniowe (przed przeliczeniem: 28) |

## Co wymaga decyzji

1. **Data w gablocie.** 26 odznak tygodniowych i miesięcznych ma datę treningu. Pozostałe 79 ma chwilę otwarcia aplikacji, choć przyznaje je ten sam trening. Zasada „decyduje data treningu” brzmi ogólnie, a zgoda na przeliczenie objęła 26.
2. **31 odznak bez reguły widać w galerii One**, choć nikt ich nie zdobędzie. Dyrektor zatwierdził ukrycie (łatka 05). Kto już ma taką odznakę, nadal ją widzi.
3. **Odznaki, które nagradzają brak odpoczynku:** `14_dni_challenge`, `30_dni_challenge`, `bez_dnia_przerwy`, `maraton_dni`, `streak_30`, `streak_50`, `streak_100`, `streak_365`. Działają i nikomu ich nie odbieram. Do oceny jest dalsze przyznawanie. Osobno `po_kontuzji`: nagradza powrót po przerwie, ale nazwa mówi o urazie.

## Bezpieczny wariant domyślny

- Odznaki z samopoczucia (`kiepski_dzien`, `7_usmiechow`, `wieczny_optymista`) i `pierwszy_koment` są wstrzymane. Serwer nie czyta dla nich ocen ani komentarzy. Zdobyte wcześniej zostają.
- Odznaki bez reguły są ukryte i nigdy nie są przyznawane.
- `silna_glowa`, `upal`, `mroz`, `lodowy_biegacz`, `snieg`, `deszcz` i `nie_ma_wymowek` radzę zostawić wyłączone na stałe: zachęcają do biegu mimo złych warunków albo zmęczenia. To opinia, a nie wynik badania.

## 31 odznak bez reguły

| Grupa | Ile | Co z nimi |
|---|---|---|
| Powtarzają działającą odznakę: `2000km_total`, `wczesny_ptak`, `sowa` | 3 | zostają ukryte |
| Wystarczy sam bieg: `maratonczyk`, `poranek_5`, `noc_marathon`, `ultra_mindset` | 4 | można uruchomić z istniejących danych; propozycja jest wyłączona |
| One ma dane, trzeba je podłączyć: równe tempo, rekord, wpisy, wiadomości, brawa, ukończone zawody | 11 | można uzupełnić po decyzji |
| Pogoda i temperatura | 6 | radzę nie uruchamiać |
| Brak definicji: `plan_ukonczony`, `silna_glowa`, `lider`, `cytat_dnia`, trzy za wyzwania | 7 | ukryte, dopóki nie ma definicji |

## Prywatność

- Gablotę widzi osoba. Inni widzą najwyżej trzy odznaki i tylko po włączeniu kolekcji w publicznym profilu.
- **Znaleziony przeciek:** wśród tych trzech mogła być wcześniej zdobyta odznaka z samopoczucia, na przykład `kiepski_dzien` („Trening po oznaczeniu nastroju jako źle”), albo `pierwszy_koment`. Łatka 07 pokazuje je tylko właścicielowi. Test najpierw padał bez łatki.
- Powiadomienie i podsumowanie odzyskanych trafiają tylko do osoby.

## Każda odznaka po integracji

<!-- po integracji -->
| Id | Dane | Przyznana | Data w gablocie | Bez otwarcia w terminie | Zostaje po poprawce | Restart i powtórka | Ze starej aplikacji | Wariant domyślny |
|---|---|---|---|---|---|---|---|---|
| pierwszy_krok | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| wracam_do_gry | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 3_z_rzedu | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pierwsze_10km | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| plan_ukonczony | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| streak_7 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| streak_30 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| streak_100 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| nie_zatrzymuje | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| rutyna_mistrza | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_50 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_100 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_250 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_500 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_1000 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_2000 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dystans_5000 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tempo_killer | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| interwalowiec | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| nowy_rekord | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| negative_split | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| nocny_wojownik | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| early_bird | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| nie_ma_wymowek | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| lodowy_biegacz | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| silna_glowa | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| bez_wymowek | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| powrot_silniejszy | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tydzien_mocy | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 5_dni_ruchu | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| weekend_runner | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| szybki_tydzien | biegi: dystans, czas, rodzaj, data | tak | data treningu | zostaje | tak | tak | tak | działa |
| interwalowy_tydz | biegi: dystans, czas, rodzaj, data | tak | data treningu | zostaje | tak | tak | tak | działa |
| mieszany_ogien | biegi: dystans, czas, rodzaj, data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 20km_tydzien | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 40km_tydzien | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 60km_tydzien | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 80km_tydzien | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| bez_skipa | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 3_dni_pod_rzad | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| forma_rosnie | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 50km_miesiaca | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 100km_miesiaca | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 200km_miesiaca | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 300km_miesiaca | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 15_treningow | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 20_treningow | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| 25_treningow | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| maraton_m | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| ultra_m | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| pierwszy_koment | słowa przy treningu | nie | — | — | — | — | tak | wstrzymana, tabele nieczytane; zdobyta wcześniej zostaje |
| motywator | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| lider | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| wsparcie | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| bez_dnia_przerwy | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| ultra_mindset | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| granice | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| swiateczny | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| nowy_rok | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| letnia_forma | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| zimowy_wojownik | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 7_dni_challenge | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 14_dni_challenge | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 30_dni_challenge | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_5min_km | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_4min_km | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_3_30_km | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tempo_negatyw | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| mistrz_tempa | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pierwsza_5tka | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dwucyfrowy | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| half_marathon | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| maratonczyk | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| ultra | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 2000km_total | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| wczesny_ptak | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| sowa | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| poranek_5 | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| noc_marathon | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| mroz | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| upal | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| deszcz | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| snieg | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| pierwszy_kumpel | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| krag_5 | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| krag_25 | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| krag_50 | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pierwsza_wiad | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| gadula | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| pierwszy_post | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| 10_postow | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| cytat_dnia | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| tydzien_50km | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tydzien_100km | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tydzien_150km | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| streak_50 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| streak_365 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 4_w_tygodniu | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 6_w_tygodniu | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| po_kontuzji | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| kiepski_dzien | samopoczucie | nie | — | — | — | — | tak | wstrzymana, tabele nieczytane; zdobyta wcześniej zostaje |
| 7_usmiechow | samopoczucie | nie | — | — | — | — | tak | wstrzymana, tabele nieczytane; zdobyta wcześniej zostaje |
| pierwsze_wyzwanie | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| 5_wyzwan | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| 10_wyzwan | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| 100km_wrzesien_2026 | biegi: dystans i data | tak | chwila otwarcia aplikacji | przepada | tak | tak | tak | tylko zdobyta wcześniej |
| razem_wrzesien_2026 | biegi: dystans i data | tak | chwila otwarcia aplikacji | przepada | tak | tak | tak | tylko zdobyta wcześniej |
| pierwszy_start | starty | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| 5_startow | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| pb_run | — | nie, brak reguły | — | — | — | — | tak | ukryta, dopóki nie ma reguły |
| gorace_tempo | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_25 | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_50 | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_2 | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| sub_4 | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| maszyna_biegania | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pierwszy_fan | obserwowani | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| stary_druh | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| coach_whisperer | liczba wiadomości | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| spam_friend | liczba wiadomości | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pliszka | znajomi | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pierwszy_pojedynek | pojedynki | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| zwyciezca_pojedynku | pojedynki | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| mistrz_pojedynkow | pojedynki | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| maraton_dni | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| mr_13 | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| pi_day | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| maraton_tygodnia | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| polmaraton_tydz | biegi: dystans i data | tak | data treningu | zostaje | tak | tak | tak | działa |
| setka_dokladna | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| easy_rider | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| rakieta | biegi: dystans, czas, rodzaj, data | tak | data treningu | zostaje | tak | tak | tak | działa |
| czterolistna_koniczyna | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| solo_artist | biegi: dystans, czas, rodzaj, data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| tylko_jeden | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dzien_kobiet | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| walentynki_solo | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| urodzinowy_run | data urodzin | nie | — | — | — | — | tak | pominięta decyzją Dyrektora; zdobyta wcześniej zostaje |
| easter_egg | kliknięcia logo | nie | — | — | — | — | tak | pominięta decyzją Dyrektora; zdobyta wcześniej zostaje |
| pierwsza_z_pierwszych | — | nie, brak reguły | — | — | — | — | tak | tylko zdobyta wcześniej |
| pionier_biegamy | — | nie, brak reguły | — | — | — | — | tak | tylko zdobyta wcześniej |
| wieczny_optymista | samopoczucie | nie | — | — | — | — | tak | wstrzymana, tabele nieczytane; zdobyta wcześniej zostaje |
| swiety_mikolaj | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
| dzien_biegacza | biegi: dystans i data | tak | chwila otwarcia aplikacji | zostaje | tak | tak | tak | działa |
<!-- koniec po integracji -->

## Reguły i opisy

Warunek, miejsce reguły w starym kodzie i uwagi. Kolumna „Dostępna w One” wynika z uruchomienia.

<!-- tabela -->
| Id | Nazwa | Warunek z katalogu | Reguła w kodzie | Dostępna w One | Co wykazał audyt | Propozycja (do decyzji) |
|---|---|---|---|---|---|---|
| pierwszy_krok | Pierwszy krok | Zapisz pierwszy trening | zawodnik.html:15230 | tak | zgodna z opisem | bez zmian |
| wracam_do_gry | Wracam do gry | Powrót po 7 dniach przerwy | zawodnik.html:15373 | tak | zgodna z opisem | bez zmian |
| 3_z_rzedu | 3 z rzędu | 3 dni treningów z rzędu | zawodnik.html:15276 | tak | zgodna z opisem | bez zmian |
| pierwsze_10km | Pierwsze 10 km | 10 km łącznie | zawodnik.html:15233 | tak | zgodna z opisem | bez zmian |
| plan_ukonczony | Plan ukończony | Ukończ swój pierwszy plan | **brak** | nie: brak reguły | Nie ustalono, kiedy plan jest ukończony. | Najpierw ustalić, jaka część planu wystarcza. |
| streak_7 | Streak 7 | 7 dni treningów z rzędu | zawodnik.html:15277 | tak | zgodna z opisem | bez zmian |
| streak_30 | Streak 30 | 30 dni treningów z rzędu | zawodnik.html:15278 | tak | zgodna z opisem | bez zmian |
| streak_100 | Streak 100 | 100 dni treningów z rzędu | zawodnik.html:15279 | tak | zgodna z opisem | bez zmian |
| nie_zatrzymuje | Nie zatrzymuję się | 10 zapisanych treningów | zawodnik.html:15280 | tak | zgodna z opisem | bez zmian |
| rutyna_mistrza | Rutyna mistrza | 4 treningi/tydzień przez 4 tygodnie | zawodnik.html:15595 | tak | zgodna z opisem | bez zmian |
| dystans_50 | 50 km | 50 km łącznie | zawodnik.html:15234 | tak | zgodna z opisem | bez zmian |
| dystans_100 | 100 km | 100 km łącznie | zawodnik.html:15235 | tak | zgodna z opisem | bez zmian |
| dystans_250 | 250 km | 250 km łącznie | zawodnik.html:15236 | tak | zgodna z opisem | bez zmian |
| dystans_500 | 500 km | 500 km łącznie | zawodnik.html:15237 | tak | zgodna z opisem | bez zmian |
| dystans_1000 | 1000 km | 1000 km łącznie | zawodnik.html:15238 | tak | zgodna z opisem | bez zmian |
| dystans_2000 | 2000 km | 2000 km łącznie | zawodnik.html:15239 | tak | zgodna z opisem | bez zmian |
| dystans_5000 | 5000 km — LEGEND | 5000 km łącznie | zawodnik.html:15240 | tak | zgodna z opisem | bez zmian |
| tempo_killer | Tempo killer | Ukończ trening tempowy | zawodnik.html:15265 | tak | zgodna z opisem | bez zmian |
| interwalowiec | Interwałowiec | 5 treningów interwałowych | zawodnik.html:15266 | tak | zgodna z opisem | bez zmian |
| nowy_rekord | Nowy rekord | Pobij rekord życiowy | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma rekordy z podziałem na zawody, trening i bieżnię. | Uruchomić najwyżej jedną z pary, najlepiej „nowy_rekord”; drugą zostawić w archiwum. Ustalić, czy tylko zawody. Pierwszy wynik nie jest poprawą. |
| negative_split | Negative split | Druga połowa szybciej | **brak** | nie: brak reguły | Obie mają ten sam warunek. One zna przebieg biegu tylko z pliku zegarka. | Uruchomić najwyżej jedną z pary, najlepiej „negative_split”; drugą zostawić w archiwum. Tylko biegi z przebiegiem z zegarka. |
| nocny_wojownik | Nocny wojownik | Trening po 22:00 (z zegarka) | zawodnik.html:15366 | tak | Liczy się od 22:00 do 1:59. Trening o 0:30 daje też „early_bird”. | Do decyzji, czy trening o 0:30 ma dawać obie. |
| early_bird | Early bird | Trening przed 6:00 (z zegarka) | zawodnik.html:15367 | tak | Liczy się od północy. Trening o 0:30 daje też „nocny_wojownik”. | Do decyzji, czy trening o 0:30 ma dawać obie. |
| nie_ma_wymowek | Nie ma wymówek | Trening w deszczu | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma pogodę wpisaną przez zawodnika przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „deszcz”; drugą zostawić w archiwum. |
| lodowy_biegacz | Lodowy biegacz | Trening poniżej 0°C | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma temperaturę wpisaną przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „mroz”; drugą zostawić w archiwum. |
| silna_glowa | Silna głowa | Trening mimo zmęczenia | **brak** | nie: brak reguły | Nie ustalono, czym jest „mimo zmęczenia”. | Raczej nie uruchamiać: zachęca do biegu mimo zmęczenia. |
| bez_wymowek | Bez wymówek | 5 dni bez pominięcia | zawodnik.html:15560 | tak | zgodna z opisem | bez zmian |
| powrot_silniejszy | Powrót silniejszy | Powrót po 14 dniach przerwy | zawodnik.html:15374 | tak | zgodna z opisem | bez zmian |
| tydzien_mocy | Tydzień mocy | 3 treningi w tygodniu | zawodnik.html:15308 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 5_dni_ruchu | 5 dni ruchu | 5 dni z treningiem w tygodniu | zawodnik.html:15309 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| weekend_runner | Weekend runner | 2 treningi w weekend | zawodnik.html:15311 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| szybki_tydzien | Szybki tydzień | 2 akcenty w tygodniu: tempo lub interwały | zawodnik.html:15318 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| interwalowy_tydz | Interwałowy tydzień | 2 treningi interwałowe | zawodnik.html:15319 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| mieszany_ogien | Mieszany ogień | Easy + tempo + interwał | zawodnik.html:15320 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 20km_tydzien | 20 km / tydzień | 20 km w jednym tygodniu | zawodnik.html:15321 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 40km_tydzien | 40 km / tydzień | 40 km w jednym tygodniu | zawodnik.html:15322 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 60km_tydzien | 60 km / tydzień | 60 km w jednym tygodniu | zawodnik.html:15323 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 80km_tydzien | 80+ km / tydzień | 80 km w jednym tygodniu | zawodnik.html:15324 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| bez_skipa | Bez skipa | 4 dni treningu w tygodniu, bez przerwy ponad 2 dni | zawodnik.html:15341 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 3_dni_pod_rzad | 3 dni pod rząd | 3 dni treningów z rzędu | zawodnik.html:15331 | tak | Ten sam warunek co „3_z_rzedu”. Tylko gdy otworzysz aplikację w tym okresie. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| forma_rosnie | Forma rośnie | 4 treningi w tygodniu | zawodnik.html:15310 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 50km_miesiaca | 50 km miesiąca | 50 km w jednym miesiącu | zawodnik.html:15352 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 100km_miesiaca | 100 km miesiąca | 100 km w jednym miesiącu | zawodnik.html:15354 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 200km_miesiaca | 200 km miesiąca | 200 km w jednym miesiącu | zawodnik.html:15357 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 300km_miesiaca | 300+ km miesiąca | 300 km w jednym miesiącu | zawodnik.html:15358 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 15_treningow | 15 treningów | 15 treningów w miesiącu | zawodnik.html:15359 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 20_treningow | 20 treningów | 20 treningów w miesiącu | zawodnik.html:15360 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 25_treningow | 25 treningów | 25 treningów w miesiącu | zawodnik.html:15361 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| maraton_m | Maraton miesiąca | 42 km łącznie w miesiącu | zawodnik.html:15351 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| ultra_m | Ultra miesiąca | 150 km w miesiącu | zawodnik.html:15355 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| pierwszy_koment | Pierwszy komentarz | Napisz swój pierwszy komentarz | zawodnik.html:15403 | nie: One nie podaje regułom danych (komentarz do treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Najpierw ustalić, co w One jest komentarzem do treningu. |
| motywator | Motywator | 10 reakcji od innych | **brak** | nie: brak reguły | One ma jeden rodzaj reakcji: brawo. Różni je tylko próg 10 i 20. | Można uruchomić po podłączeniu liczby braw od innych. |
| lider | Lider | Top tygodnia | **brak** | nie: brak reguły | Nie ustalono, w czym i wśród kogo. One nie ma tygodniowego rankingu. | Najpierw ustalić ranking albo zostawić w archiwum. |
| wsparcie | Wsparcie | 20 lajków od innych | **brak** | nie: brak reguły | One ma jeden rodzaj reakcji: brawo. Różni je tylko próg 10 i 20. | Można uruchomić po podłączeniu liczby braw od innych. |
| bez_dnia_przerwy | Bez dnia przerwy 30 | 30 dni bez przerwy | zawodnik.html:15378 | tak | Ten sam warunek co „streak_30”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| ultra_mindset | Ultra mindset | 6h biegu / ultra | **brak** | nie: brak reguły | Opis podaje dwa warunki: 6 godzin albo ultra. Ultra ma już własną odznakę. | Można uruchomić jako bieg od 6 godzin. |
| granice | Granice nie istnieją | 250 km w miesiącu | zawodnik.html:15356 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| swiateczny | Świąteczny biegacz | Trening w Święta | zawodnik.html:15390 | tak | zgodna z opisem | bez zmian |
| nowy_rok | Nowy rok — nowy ja | Trening 1 stycznia | zawodnik.html:15393 | tak | zgodna z opisem | bez zmian |
| letnia_forma | Letnia forma | Trening w lecie | zawodnik.html:15392 | tak | zgodna z opisem | bez zmian |
| zimowy_wojownik | Zimowy wojownik | Trening zimą | zawodnik.html:15391 | tak | zgodna z opisem | bez zmian |
| 7_dni_challenge | 7 dni challenge | 7 dni bez przerwy | zawodnik.html:15396 | tak | Ten sam warunek co „streak_7”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| 14_dni_challenge | 14 dni challenge | 14 dni bez przerwy | zawodnik.html:15397 | tak | zgodna z opisem | bez zmian |
| 30_dni_challenge | 30 dni challenge | 30 dni bez przerwy | zawodnik.html:15398 | tak | Ten sam warunek co „streak_30”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| sub_5min_km | Sub 5:00/km | Trening ze średnim tempem poniżej 5:00/km | zawodnik.html:15529 | tak | zgodna z opisem | bez zmian |
| sub_4min_km | Sub 4:00/km | Trening ze średnim tempem poniżej 4:00/km | zawodnik.html:15530 | tak | zgodna z opisem | bez zmian |
| sub_3_30_km | Sub 3:30/km | Trening ze średnim tempem poniżej 3:30/km | zawodnik.html:15531 | tak | zgodna z opisem | bez zmian |
| tempo_negatyw | Negative split | Druga połowa szybsza od pierwszej | **brak** | nie: brak reguły | Obie mają ten sam warunek. One zna przebieg biegu tylko z pliku zegarka. | Uruchomić najwyżej jedną z pary, najlepiej „negative_split”; drugą zostawić w archiwum. Tylko biegi z przebiegiem z zegarka. |
| mistrz_tempa | Mistrz tempa | 5 treningów tempo w miesiącu | zawodnik.html:15605 | tak | zgodna z opisem | bez zmian |
| pierwsza_5tka | Pierwsza piątka | Pierwsze 5 km w jednym treningu | zawodnik.html:15501 | tak | zgodna z opisem | bez zmian |
| dwucyfrowy | Dwucyfrowy | Pierwszy bieg 10 km+ | zawodnik.html:15502 | tak | zgodna z opisem | bez zmian |
| half_marathon | Półmaratończyk | 21 km w jednym treningu | zawodnik.html:15503 | tak | zgodna z opisem | bez zmian |
| maratonczyk | Maratończyk | 42 km w jednym treningu | **brak** | nie: brak reguły | Zatrzymana świadomie z powodu braku grafiki i polskiego znaku w dawnym id. Id już poprawiono. | Najprostsza do uruchomienia: bieg od 42 km albo 42,195 km, do wyboru. Potrzebna grafika. |
| ultra | Ultra | 50 km+ w jednym treningu | zawodnik.html:15504 | tak | zgodna z opisem | bez zmian |
| 2000km_total | 2000 km | 2000 km łącznie | **brak** | nie: brak reguły | Ten sam warunek co działająca „dystans_2000”. | Nie uruchamiać. Zostawić w archiwum. |
| wczesny_ptak | Wczesny ptak | Trening przed 6:00 | **brak** | nie: brak reguły | Ten sam warunek co działająca „early_bird”. | Nie uruchamiać. Zostawić w archiwum. |
| sowa | Sowa | Trening po 22:00 | **brak** | nie: brak reguły | Ten sam warunek co działająca „nocny_wojownik”. | Nie uruchamiać. Zostawić w archiwum. |
| poranek_5 | Poranek | 5 treningów przed 7:00 | **brak** | nie: brak reguły | Godzina jest pewna tylko z zegarka. Wpis ręczny dostaje umowną godzinę. | Można uruchomić z godziny zegarka. |
| noc_marathon | Nocny maratończyk | 10 treningów po 22:00 | **brak** | nie: brak reguły | Godzina jest pewna tylko z zegarka. Nazwa mówi „maratończyk”, warunek dotyczy 10 treningów. | Można uruchomić z godziny zegarka. |
| mroz | Lodowate stopy | Trening w temp. poniżej 0°C | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma temperaturę wpisaną przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „mroz”; drugą zostawić w archiwum. |
| upal | Wojownik upału | Trening w temp. powyżej 30°C | **brak** | nie: brak reguły | One ma temperaturę wpisaną przy treningu. | Raczej nie uruchamiać: zachęca do biegu w upale. |
| deszcz | Deszczowy bohater | Trening w deszczu | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma pogodę wpisaną przez zawodnika przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „deszcz”; drugą zostawić w archiwum. |
| snieg | Śnieżny żołnierz | Trening w śniegu | **brak** | nie: brak reguły | One ma pogodę wpisaną przy treningu. | Można uruchomić z pogody wpisanej przez zawodnika. |
| pierwszy_kumpel | Pierwszy kumpel | Pierwsza zaakceptowana znajomość | zawodnik.html:15612 | tak | zgodna z opisem | bez zmian |
| krag_5 | Krąg 5 | 5 znajomych | zawodnik.html:15613 | tak | zgodna z opisem | bez zmian |
| krag_25 | Krąg 25 | 25 znajomych | zawodnik.html:15614 | tak | zgodna z opisem | bez zmian |
| krag_50 | Krąg 50 | 50 znajomych | zawodnik.html:15615 | tak | zgodna z opisem | bez zmian |
| pierwsza_wiad | Pierwsza wiadomość | Pierwsza wiadomość do trenera | **brak** | nie: brak reguły | One ma rozmowy z trenerem. | Można uruchomić po podłączeniu liczby własnych wiadomości, bez treści. |
| gadula | Gaduła | 100 wiadomości łącznie | **brak** | nie: brak reguły | One ma rozmowy z trenerem. | Można uruchomić po podłączeniu liczby własnych wiadomości, bez treści. |
| pierwszy_post | Pierwszy post | Dodaj pierwszy post na profilu | **brak** | nie: brak reguły | One ma wpisy w społeczności. | Można uruchomić po podłączeniu wpisów. |
| 10_postow | 10 postów | 10 postów na profilu | **brak** | nie: brak reguły | One ma wpisy w społeczności. | Można uruchomić po podłączeniu wpisów. |
| cytat_dnia | Filozof | Dodaj 5 cytatów | **brak** | nie: brak reguły | One nie ma cytatów dodawanych przez zawodnika. | Zostawić w archiwum. |
| tydzien_50km | Tydzień 50 km | 50 km w jednym tygodniu | zawodnik.html:15553 | tak | zgodna z opisem | bez zmian |
| tydzien_100km | Tydzień 100 km | 100 km w jednym tygodniu | zawodnik.html:15554 | tak | zgodna z opisem | bez zmian |
| tydzien_150km | Tydzień 150 km | 150 km w jednym tygodniu | zawodnik.html:15555 | tak | zgodna z opisem | bez zmian |
| streak_50 | Streak 50 | 50 dni z rzędu | zawodnik.html:15561 | tak | zgodna z opisem | bez zmian |
| streak_365 | Rok bez przerwy | 365 dni z rzędu | zawodnik.html:15562 | tak | zgodna z opisem | bez zmian |
| 4_w_tygodniu | 4 razy w tygodniu | 4 treningi w jednym tygodniu | zawodnik.html:15556 | tak | Ten sam warunek co „forma_rosnie”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| 6_w_tygodniu | 6 razy w tygodniu | 6 treningów w jednym tygodniu | zawodnik.html:15557 | tak | zgodna z opisem | bez zmian |
| po_kontuzji | Phoenix | Powrót po 30 dniach przerwy | zawodnik.html:15585 | tak | Opis mówi o 30 dniach przerwy, reguła daje ją po 29 dniach bez treningu. | Poprawić opis albo próg. |
| kiepski_dzien | Mimo wszystko | Trening po oznaczeniu nastroju jako "źle" | zawodnik.html:15574 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| 7_usmiechow | Optymista | 7 treningów z nastrojem "dobrze" | zawodnik.html:15575 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| pierwsze_wyzwanie | Pierwsze wyzwanie | Ukończ pierwsze wyzwanie | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 5_wyzwan | Łowca wyzwań | Ukończ 5 wyzwań | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 10_wyzwan | Mistrz wyzwań | Ukończ 10 wyzwań | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 100km_wrzesien_2026 | 100 km dla Kasi | 100 km między 1 a 20 września 2026 | zawodnik.html:15254 | tylko historia, okno zamknięte 20.09.2026 | zgodna z opisem | bez zmian |
| razem_wrzesien_2026 | Razem | Przebiegnij choć 1 km dla Kasi | zawodnik.html:15254 | tylko historia, okno zamknięte 20.09.2026 | zgodna z opisem | bez zmian |
| pierwszy_start | Pierwszy start | Zapisz się na pierwsze zawody | zawodnik.html:15621 | tak | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Źródło: starty zawodnika. |
| 5_startow | Bywalec startów | Ukończ 5 zawodów | **brak** | nie: brak reguły | Stara aplikacja znała tylko zapisy. One ma stan „ukończenie” dla startów z historii. | Można uruchomić dla startów z potwierdzonym ukończeniem. |
| pb_run | Nowy rekord | Pobicie życiówki | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma rekordy z podziałem na zawody, trening i bieżnię. | Uruchomić najwyżej jedną z pary, najlepiej „nowy_rekord”; drugą zostawić w archiwum. Ustalić, czy tylko zawody. Pierwszy wynik nie jest poprawą. |
| gorace_tempo | Gorące tempo | Bieg 5+ km poniżej 5:00/km | zawodnik.html:15422 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| sub_25 | Sub-25 | 5 km poniżej 25 minut | zawodnik.html:15431 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 5 do 5,99 km: 10 km w 40 minut jej nie da. | Ograniczyć do biegów. Do decyzji, czy liczyć 5 km wewnątrz dłuższego biegu. |
| sub_50 | Sub-50 | 10 km poniżej 50 minut | zawodnik.html:15438 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 10 do 10,99 km. | Ograniczyć do biegów. Do decyzji, czy liczyć 10 km wewnątrz dłuższego biegu. |
| sub_2 | Sub-2 | Półmaraton poniżej 2 godzin | zawodnik.html:15445 | tak | Liczy się tylko bieg od 21 do 22,09 km. | bez zmian |
| sub_4 | Sub-4 | Maraton poniżej 4 godzin | zawodnik.html:15452 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 42 do 43,69 km. | W starej aplikacji ograniczyć regułę do biegów. |
| maszyna_biegania | Maszyna do biegania | 10 treningów < 5:00/km | zawodnik.html:15459 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| pierwszy_fan | Pierwszy fan | Pierwszy follow | zawodnik.html:15701 | tak | Nazwa sugeruje, że ktoś obserwuje Ciebie. Reguła daje ją, gdy Ty obserwujesz kogoś. | Poprawić opis: zacznij kogoś obserwować. |
| stary_druh | Stary druh | 1 rok obserwacji znajomego | zawodnik.html:15721 | tak | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. One zna datę znajomości. |
| coach_whisperer | Coach Whisperer | 50 wiadomości do trenera | zawodnik.html:15730 | tak | Opis mówi o wiadomościach do trenera, reguła liczy całą rozmowę, także odpowiedzi trenera. | Podłączyć dane w One, reguła bez zmian. Liczyć tylko własne wiadomości albo poprawić opis. |
| spam_friend | Spam Friend | 100 wiadomości do znajomego | zawodnik.html:15743 | tak | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Sama liczba, bez treści. |
| pliszka | Pliszka | Pierwsza akceptacja zaproszenia | zawodnik.html:15710 | tak | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. One zna przyjęte zaproszenia. |
| pierwszy_pojedynek | Pierwszy pojedynek | Wyzwij znajomego 1v1 | zawodnik.html:13827 | tak | zgodna z opisem | bez zmian |
| zwyciezca_pojedynku | Zwycięzca pojedynku | Wygraj 1v1 | zawodnik.html:13668 | tak | zgodna z opisem | bez zmian |
| mistrz_pojedynkow | Mistrz pojedynków | Wygraj 10 razy 1v1 | zawodnik.html:13672 | tak | zgodna z opisem | bez zmian |
| maraton_dni | Maraton dni | 1 trening dziennie 26 dni | zawodnik.html:15463 | tak | zgodna z opisem | bez zmian |
| mr_13 | Mr/Ms 13 (ukryta) | 13 km w piątek 13. | zawodnik.html:15469 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| pi_day | Pi day (ukryta) | 3.14 km dokładnie | zawodnik.html:15474 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| maraton_tygodnia | Maraton tygodnia | 42 km w tygodniu | zawodnik.html:15476 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| polmaraton_tydz | Półmaratoński tydzień | 21 km w tygodniu | zawodnik.html:15478 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| setka_dokladna | Setka (ukryta) | Dokładnie 100 km łącznie ±0.5 | zawodnik.html:15480 | tak | Tylko gdy otworzysz aplikację przy sumie od 99,5 do 100,5 km. Kto przeskoczy, nie dostanie jej nigdy. | Do decyzji: zostawić jako rzadką albo sprawdzać całą historię. |
| easy_rider | Easy Rider | 20 treningów typu "Spokojny" | zawodnik.html:15483 | tak | zgodna z opisem | bez zmian |
| rakieta | Rakieta | Szybsze tempo niż w poprzednim tygodniu | zawodnik.html:15641 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. Tylko gdy otworzysz aplikację w tym okresie. | W starej aplikacji ograniczyć regułę do biegów. |
| czterolistna_koniczyna | Czterolistna koniczyna (ukryta) | 4 treningi 4 dni z rzędu | zawodnik.html:15643 | tak | zgodna z opisem | bez zmian |
| solo_artist | Solo Artist | Trening dłuższy niż 2 godziny | zawodnik.html:15650 | tak | zgodna z opisem | bez zmian |
| tylko_jeden | Tylko jeden (ukryta) | Trening dokładnie 1 km | zawodnik.html:15655 | tak | Opis mówi „dokładnie”, reguła przyjmuje od 0,95 do 1,05 km. | Poprawić opis: około 1 km. |
| dzien_kobiet | Dzień Kobiet (ukryta) | Bieg 8 marca | zawodnik.html:15660 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| walentynki_solo | Walentynki solo (ukryta) | Bieg 14 lutego | zawodnik.html:15665 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| urodzinowy_run | Urodzinowy run (ukryta) | Bieg w dniu urodzin | zawodnik.html:15675 | nie: One nie podaje regułom danych (data urodzin) | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | One nie zna daty urodzin. Nie zbierać jej tylko dla odznaki: zostawić zdobyte. |
| easter_egg | Easter Egg (ukryta) | Kliknij logo BiegaMy 7 razy w 5 sekund | zawodnik.html:13858 | nie: One nie podaje regułom danych (kliknięcia logo) | zgodna z opisem | One celowo odrzuca to polecenie. Zostawić zdobyte. |
| pierwsza_z_pierwszych | Pierwsza z pierwszych (ukryta) | Konto z pierwszych miesięcy BiegaMy | nadaje baza | tylko przeniesiona ze starej aplikacji | Przyznana jednorazowo w bazie starej aplikacji. | bez zmian |
| pionier_biegamy | Pionier BiegaMy (ukryta) | Konto założone w 2026 — pierwszym roku BiegaMy | nadaje baza | tylko przeniesiona ze starej aplikacji | Przyznana jednorazowo w bazie starej aplikacji. Brak grafiki. | bez zmian |
| wieczny_optymista | Wieczny optymista (ukryta) | 10 treningów oznaczonych "good feel" | zawodnik.html:15682 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| swiety_mikolaj | Święty Mikołaj (ukryta) | Bieg 6 grudnia | zawodnik.html:15687 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| dzien_biegacza | Dzień Biegacza (ukryta) | Bieg 1 czerwca | zawodnik.html:15692 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
<!-- koniec tabeli -->

## Czego nie sprawdziłem

- Prawdziwych kont ani liczby osób z daną odznaką.
- Obecności grafik w internetowym magazynie.
- Wyglądu galerii na telefonie.
- Odznak akcji spoza katalogu 144 (`akcja-…`, `bieg-…`): po przeniesieniu są w historii zawodnika w One.

Powtórzenie: `TZ=Europe/Warsaw node one/sport-science/odbior/audyt-odznak.mjs`, potem `odznaki-po-integracji.mjs`.
