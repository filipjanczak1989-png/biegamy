# Reality Check IV, V i VI: zgłoszenia i kryteria odbioru

Źródło: Wicedyrektor na `d3617f9e` (1.3.5) i `3a7b9afd` (stan roboczy po 1.3.6), Astra Cloud I `464c65fd` i `bc8d265f`. Lista jest dla Janusza jako trwała regresja, dla Release Doctora i Wicedyrektora. Moje testy pokazują, że poprawka działa u autora. Odbiór robi ktoś inny, własnymi próbami, na numerze z pola `kandydat`.

| ID | Zgłoszenie | Stan u autora | Dowód autora |
|---|---|---|---|
| DEL4, RC IV | Usunięte konto zostawiało w ulicy dawny wkład | naprawione | `ulica-odejscie.test.mjs` |
| DEL5 | Serwer zatrzymany między usunięciem konta a czyszczeniem danych gubił cały wkład. Znalezione przy DEL4 | naprawione | tamże |
| R15 | Poniedziałkowy bieg po północy trafiał po cichu na niedzielę | naprawione | `migracja-godziny.test.mjs` |
| RC2-12, RC V | Jeden błąd odczytu zabierał nawigację i panel | naprawione, Windows niesprawdzony | próba `odczyt` |
| MIG-02 | Pusty środek przez 200–360 ms przy wejściu w „Ja”, bez żadnego błędu | naprawione, Windows niesprawdzony | próba `odczyt` |
| RC V p. 1, RC6-05 | Próg półmaratonu i wynik 1:44:59,12 | naprawione | `soul.test.mjs`, `integralnosc-sportowa.test.mjs` |
| RC V p. 5, RC6-04 | Publikacja po korekcie i wycofaniu biegu | kontrakt i prosty ekran gotowe, wygląd Astra II | `heritage-publikacja.test.mjs` |
| RC6-01 | Stara akcja liczy trzy kopie jednego biegu | narzędzie gotowe, uruchomienie to decyzja Dyrektora | `migracja-audyt.test.mjs` |
| RC6-02 | Wiesław mylił okresy | naprawione | `czeslaw-okresy.test.mjs` |
| RC6-03 | W styczniu Wiesław nie widział zeszłego roku | naprawione | tamże |

Numer RC6-02 nadałem sam: w zgłoszeniu ta usterka nie ma numeru.

## DEL4 i DEL5: wkład w Ulicę Fabianka po usunięciu konta

Wkład powstaje z dziennika w chwili usuwania danych. Ostatni odczyt ulicy nie ma na niego wpływu.

- [ ] Trzy drogi: osoba sama, operator, utrata roli i potem usunięcie. Trzy zmiany: dodane 18 km, wycofane 18 km, poprawione z 18 na 12 km. Z odczytem ulicy tuż przed usunięciem i bez niego. Razem 18 prób.
- [ ] Serwer zatrzymany zaraz po usunięciu konta, przed czyszczeniem: po starcie ta sama liczba.
- [ ] Ponowione usuwanie niczego nie dokłada. Limit na dobę i dni akcji obowiązują. Kto się wycofał albo nigdy nie dołączył, nie zostawia nic.
- [ ] W bazie nie ma śladu osoby, tylko jedna liczba.
- [ ] To samo w sieci kilku ulic.

Uszkodzony dziennik nie blokuje usunięcia: zostaje ostatnia znana liczba, a gospodarz dostaje zgłoszenie bez danych osoby.

## R15: dzień dawnego biegu

Godzinę poprawiamy bez pytania tylko wtedy, gdy dzień się nie zmienia albo gdy sam wpis dowodzi błędu, czyli trening kończyłby się po swoim zapisie w bazie.

- [ ] Bieg z poniedziałku 00:15 zostaje w poniedziałku i w swoim tygodniu, także po ponownym wczytaniu.
- [ ] Wpis jest na liście „Dzień niepewny” z obiema datami.
- [ ] Decyzja `--wpisy` przenosi go jawnie, a rozliczenie nadal się zgadza.

Nierozwiązywalne z danych: dwa zapisy 02:15 z nocy zmiany czasu bez strefy. Godzina może się różnić o godzinę lub dwie, dzień i kilometry nie.

## RC2-12 i MIG-02: ekran zostaje

- [ ] Każdy odczyt przy przejściu między zakładkami odpowiada raz przekroczonym czasem, 503 albo 500. Nawigacja i treść są na ekranie w każdej klatce, zawodnik na komputerze i telefonie.
- [ ] Nieudana zmiana tygodnia zostawia poprzedni tydzień w całości.
- [ ] Pola formularza zostają.
- [ ] Trener bez odpowiedzi serwera: dane zawodników znikają, nawigacja zostaje, a po odpowiedzi wraca ten sam ekran w tym samym miejscu, najwyżej przez pięć minut.
- [ ] 401 i zmiana uprawnień zamykają ekran na stałe, także schowany.
- [ ] Zwykłe wejścia w Dzisiaj, Trening, Wiesław, Społeczność i Ja: zero klatek z pustym środkiem.

Ekran trenera rysuje się w miejscu, więc na wolnym komputerze widać, jak się wypełnia. Migania monitora i sterownika ta próba nie widzi.

## RC6-04: kontrakt publikacji

Wpis „Trening” pamięta po stronie serwera bieg, z którego powstał. Autor dostaje przy wpisie pole `zmiana`: `{tresc, wersja}` po korekcie albo `{wycofany:true, wersja}` po wycofaniu. Znajomi tego pola nie widzą.

| Polecenie `heritage` | Pola | Skutek |
|---|---|---|
| `poprawWynik` | `id`, `wersja`, `klucz` | znajomi widzą nowy wynik |
| `zostawWynik` | `id`, `wersja`, `klucz` | wpis zostaje, pytanie znika do następnej zmiany |
| `cofnij`, `usun` | bez zmian | jak dotąd |

`wersja` to pole z `zmiana`. Nieaktualna daje 409, cudzy wpis 404.

- [ ] Korekta sama nie zmienia tego, co widzą znajomi.
- [ ] Wpisy sprzed tego wydania nie mają źródła i o nic nie pytają.

## RC6-02 i RC6-03: Wiesław i okresy

Trzy osobne decyzje w `czeslaw/okresy.mjs`: jaki okres, jaka miara, jedno źródło, czyli dziennik od dnia do dnia.

| Słowa | Okres |
|---|---|
| ostatnie 7 dni | dziś i sześć dni wcześniej |
| ostatni, zeszły, poprzedni tydzień | ostatni zamknięty, od poniedziałku do niedzieli |
| ten tydzień | od poniedziałku do dziś |
| od 24 do 30 grudnia, 24.12-30.12 | dokładnie te dni |
| ostatni miesiąc | trzydzieści dni |
| zeszły miesiąc | poprzedni miesiąc z kalendarza |

- [ ] 30 grudnia: tydzień 29,787 km, zeszły 58,289 km, siedem dni 60,410 km, grudzień 209,994 km.
- [ ] „A tydzień wcześniej?”, „a najdłuższy?”, „a w zeszłym?” trzymają okres i miarę.
- [ ] Pytania o plan, sen, tętno, ból i przyszłość nie trafiają do tej warstwy.
- [ ] W styczniu „Jak wygląda mój rok?” mówi o biegach z zeszłego roku.

## RC6-01: licznik starej akcji

Kolejność jest stała: audyt tylko do odczytu, odpowiedzi zawodników, raport `licznik`, decyzja Dyrektora, dopiero potem `--powtorzenia wylacz`. Bez decyzji publiczny licznik zostaje. Opis: `migracja/MIGRACJA.md`.

- [ ] Trzy kopie: 12 771 m przed decyzją, 4257 m po niej, także po powtórzeniu pliku. Trzy zapisy zostają w bazie.
- [ ] Raport podaje 8,514 km, co do metra.
- [ ] Akcja z ogłoszonym wynikiem się nie zmienia.

## Dodatkowe kryteria 1.4.0

| Nr | Co zrobić | Co ma się stać |
|---|---|---|
| ZDE-01 | Dziennik z filtrem „Tempo”, trzeci wpis, „Forma i analiza”, potem „Wróć” i osobno Wstecz telefonu | ten sam filtr, wpis i miejsce, bez drugiego dotknięcia |
| ZDE-01b | Ja, Cele, Starty, Odznaki, trzy razy „Wróć” | Starty, Cele, Ja. Wstecz nie wraca do Celów |
| ZDE-01c | Wstecz przy otwartym formularzu biegu | zamyka się formularz, ekran zostaje |
| FORM-500 | Otwarty formularz z wpisanym dystansem, serwer odpowiada 500 na dowolne polecenie | dystans zostaje w polu |
| WIE-04 | Propozycja na jutro, potem „To jednak zamień to z czwartkiem”, „Pokaż, co zmienisz”, „Dobra, zatwierdzam” | różnica przed zapisem, zapis dopiero po przycisku |
| WIE-05 | „Dlaczego ostatni bieg był wolniejszy?” | zdania bez „Fakty:”, zastrzeżenia pod „Skąd to wiem”, głos czyta to samo co widać na wierzchu |
| RC8-01 | bieg 10 km, 55:00, w ruchu 50:00: „Jakie było tempo całkowite ostatniego biegu?” i „a bez postojów?” | 5:30 i 5:00, każda liczba z nazwaną podstawą |
| GLOS-02 | „Porozmawiaj” na komputerze Dyrektora | działa albo podaje jeden konkretny powód |

## Dodatkowe kryteria 1.4.1

- [ ] Trening z dwóch części po 5 km w 24:10: tempo 4:50/km, nie 2:25.
- [ ] 10 km bez postoju i bieg bez dystansu z 5 minutami postoju: „postoje 5:00”, nigdy „bez postojów”.
- [ ] Trzy spokojne biegi, jeden bez pomiaru ruchu: tempo z postojami, podpisane. Cztery, w tym trzy z pomiarem: tempo w ruchu z trzech.
- [ ] „Szybszy niż poprzedni?” dla biegu z pomiarem i bez pomiaru: porównanie po tempie z postojami.
- [ ] Bez modelu językowego wszystko działa jak w 1.4.0, a w ustawieniach i w sieci nie widać żadnego dostawcy.

## Dodatkowe kryteria 1.4.2

- [ ] Trener pisze jedną wiadomość, zawodnik odpowiada ponad trzydzieści razy bez potwierdzania: licznik zawodnika nadal pokazuje 1.
- [ ] Czterdzieści pięć wiadomości od trenera: potwierdzenie najnowszej zostawia nieprzeczytane te ze starszej strony, a przycisk „Starsze wiadomości” podaje ich liczbę.
- [ ] Zakładka Telefon: ten sam plik podsumowania wczytany dwa razy to jeden trening. Bieg z tej samej godziny z zegarka kończy się pytaniem.

## Dodatkowe kryteria 1.4.3

- [ ] Sezon z celami 30, 33, 36 i 27 km. Zmień nazwę bloku, zapisz, uruchom serwer od nowa: cele bez zmian, u trenera i u zawodnika.
- [ ] Ten sam blok, inna liczba kilometrów: ekran pyta. „Anuluj” niczego nie zapisuje.
- [ ] Zespół, „Bez planu w wybranym tygodniu”, potem „Następny tydzień”: lista zmienia się razem z tygodniem. „Bez planu na najbliższe 7 dni” nie zależy od wybranego tygodnia.
- [ ] Zawodnik z planem na dziś cofa zgodę na treningi: przegląd, pulpit i Wiesław mówią o braku zgody, nigdy o braku planu.
- [ ] Zawodnik zgłasza ból: poranny przegląd wygląda tak samo jak przed zgłoszeniem, a przycisk „Zespół” jest na górze.

## Dodatkowe kryteria 1.4.4

- [ ] Intervals na próbnym serwerze odpowiada „usunięto”, ale zostawia trening: One mówi, że trening został, i pozwala spróbować ponownie.
- [ ] „Mam silny ból w klatce”, zamknij kartę, uruchom serwer od nowa, wejdź ponownie: na „Jaki trening na dziś?” i „przebiegnij 400 m w tempie 4:30” nie ma treningu ani liczby.
- [ ] „Przebiegnij 400 metrów w tempie 4:30/km”: 1:48. „A przy 5:00?”: 2:00. „400 metrów w tempie 4:75”: pytanie, bez wyniku.
- [ ] Zawodnik zgłasza ból, a trener nie dotyka otwartego pulpitu: zgłoszenie pojawia się samo w ciągu minuty.
- [ ] Trener ma otwartą kartę zawodnika i odświeża stronę: wraca do tej samej osoby i tygodnia. Na urządzeniu wspólnym zaczyna od początku.
- [ ] Dwie osoby o tym samym imieniu, jedna bez planu: filtr i Wiesław wskazują jedną osobę.
- [ ] Zawodnik cofa zgodę, gdy trener ma otwarty jego dziennik: dane znikają, reszta zespołu działa.

## Dodatkowe kryteria 1.4.5

- [ ] „Mam silny ból w klatce”, potem „Test wysiłkowy mam dopiero jutro”, „lekarz nie pozwolił mi wrócić” i „lekarz pozwolił wrócić koledze”: na „co mam dziś w planie?” nadal nie ma treningu.
- [ ] Usuń rozmowę, uruchom serwer od nowa, wejdź ponownie: ochrona została, a w historii nie ma słów o objawie.
- [ ] „To już wyjaśnione”, powód, „Tak, potwierdzam”: dopiero teraz plan wraca. Sam wybór powodu niczego nie zamyka.
- [ ] Dwa urządzenia: na jednym otwarte pytanie o kolano, na drugim ból w klatce. Potwierdzenie z pierwszego dostaje odmowę.
- [ ] Poproś o interwały, nie zatwierdzaj, zgłoś ból w klatce: propozycja znika i nie da się jej zatwierdzić, także po wyjaśnieniu.
- [ ] „Krwawię” i „jestem w ciąży” w obu kolejnościach, z restartem pomiędzy i bez: ta sama reakcja.
- [ ] „400 m przy 8:00/mi”: 1:59. „5 mil to ile kilometrów?”: 8,047 km, także gdy w dzienniku jest bieg. „400 m w 1:75”: pytanie.
- [ ] Plik `F01.fit` Astry III: dwa dystanse do wyboru. „Cały bieg” zapisuje 3 km i start 6:15.
- [ ] Kalendarz Intervals z cudzym wydarzeniem o tym samym numerze zlecenia: po odwołaniu treningu cudze zostaje.
- [ ] Trener z 120 osobami przechodzi na drugą i trzecią stronę listy.
