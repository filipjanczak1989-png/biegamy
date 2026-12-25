# Wygląd BiegaMy One: co jest nowe, co zostało, co jest prototypem

Stan na złożeniu z 25 grudnia 2026. Zestawienie powstało z przejścia każdego ekranu w Chromium, a nie z opisu.
Powtarza je `convergence/proba-wygladu.py jasny|ciemny`: 91 ekranów w pięciu rolach, około 11 200 tekstów w każdym motywie.

## Najkrócej

1. **Nowy wygląd działa na wszystkich ekranach One.** To Design System 3.0 Astry II (`design3/`, gałąź `codex/astra-total-design-transformation`, `bf211008`),
   czyli wersja V2 przełożona na prawdziwe ekrany: krój Stride, podpis z trzech kresek, nowa paleta i dwa motywy, ciemny i jasny.
2. **76 z 91 ekranów ma też własny projekt.** Pozostałe 15 ma nowe barwy, krój i kontrolki, ale układ treści nadal z Signature.
3. **Sam checkpoint V2 (`7b94e8e6`, `one/astra/v2`) to trzy pokazowe strony z wymyślonymi danymi.** One ich nie uruchamia i nie ma ich w tym wydaniu.
   Co z nich przeszło do produktu, a co nie, jest w części „Prototypy”.

„Własny projekt” oznacza, że ekranu dotyczą reguły ponad fundament `design3/one.css`, czyli z `sport.css`, `obszary.css` albo `wejscie.css`. Liczy to próba.

## 1. Nowy wygląd, własny projekt

| Obszar | Ekrany |
| --- | --- |
| Wejście i strony publiczne | wybór osoby, konto, logowanie, powrót z zegarka, `/witaj`, `/o-biegamy`, `/dla-zawodnikow`, `/dla-trenerow`, `/dla-klubow`, `/trenerzy` i wizytówki, `/czeslaw`, `/world`, `/miasto-dobra`, `/aktualnosci`, `/pomoc`, `/kontakt`, `/zacznij`, `/stanowisko` |
| Zawodnik | Mój dzień, Plan i wykonanie z miesiącem, Dziennik, Forma i analiza, Cele, Profil, Profil sportowy, Dziennik żywieniowy, Ból i dyskomfort, Odznaki, Wyzwania, Społeczność, Miasto Dobra, Czesław |
| Trener | Pulpit, Zespół z tabelą i filtrem, Kalendarz z miesiącem, Warsztat planów |
| Studio OS | wszystkie zakładki klienta, trenera, recepcji i właściciela oraz ekran stanowiska |
| World | menu przed startem, w obu motywach (scena i pulpit biegu należą do Astry III i zostały bez zmian) |

## 2. Układ Signature w nowych barwach

| Rola | Ekrany |
| --- | --- |
| Zawodnik | Moje wizyty, Kalendarz (tydzień w ramce, plik przypięty ze starej aplikacji), Generator planu, Starty, Historia, Porównywarka, Jedzenie, Wiadomości, Powiadomienia, Pojedynki |
| Trener | Rozmowy, Zawody |
| Właściciel i recepcja | ekran startowy |
| Publiczne | `/ograniczenia` |

Działają, mieszczą się na telefonie i mają poprawny kontrast w obu motywach. Brakuje im tylko projektu na miarę reszty.

Poza nowym wyglądem zostają z wyboru: strona „bez internetu” (nie może wymagać żadnego dodatkowego pliku, dostała jasny wariant),
wyniki zamkniętych ulic Miasta Dobra (zapisane na stałe takie, jakie były w dniu zamknięcia), samodzielna gablota Heritage i Centrum odbioru na komputerze.
Pilnuje tego `wyglad.test.mjs`: nowy dokument bez wspólnego arkusza zatrzyma testy.

## 3. Prototypy

| Co | Stan |
| --- | --- |
| V2, „Centrum dnia” | W One: zdjęcia, etapy treningu z kreskami, podgląd dnia tygodnia. Zostało w prototypie: szerokość etapu według czasu i wysokość według intensywności |
| V2, „Analiza biegu” | Prototyp. W One są międzyczasy, tętno i sprzężone wykresy z prawdziwych importów. Mapa z odtwarzaniem biegu wymaga zapisywania tras GPS, a tego One celowo nie robi |
| V2, „Studio udostępniania” (obrazek z biegu w trzech rozmiarach) | Prototyp. Do podłączenia bez mapy, na liczbach z dziennika |
| V2, strona główna z telefonem i przejściem w góry World | Prototyp. `/witaj` ma nowy wygląd, ale prostszą opowieść |
| Czesław Live (postać na żywo) | Niedopuszczony. W One rozmawia i prowadzi zwykły Czesław |
| Android | Pakiet zawiera już nowy wygląd. Na telefonie nikt go w tej postaci nie odebrał |

## 4. Do dalszej pracy Astry II

1. Piętnaście ekranów z części 2. Najwięcej dają: ekran startowy właściciela, Rozmowy trenera, Wiadomości zawodnika i Zawody.
2. Kalendarz trenera powstał po jej pakiecie. Korzysta z jej kart, miesiąca i filtrów, ale konflikty terminów i karta „Twój dzień” na pulpicie czekają na projekt.
3. Nagłówek na telefonie zajmuje trzy wiersze. Na ekranie 390 × 844 to około jedna szósta wysokości.
4. Menu World 4: profil trasy (jasna linia na jasnym tle) i układ pól, gdy lista wypraw jest otwarta.
5. Zdjęcia w tle są ilustracjami, częściowo generowanymi. Przed otwarciem dla ludzi potrzebne są prawdziwe zdjęcia od Filipa i Kasi (lista w `design3/BRAKI.md`).

## Co zmieniło się przy łączeniu

- Arkusze i skrypt motywu idą zawsze z serwera (`no-store`). W pakiecie miały dobę pamięci w przeglądarce, więc po aktualizacji albo powrocie do
  poprzedniego wydania ktoś mógł oglądać nowe ekrany w starych barwach.
- Numer wydania liczy się także z arkuszy. Wcześniej sama zmiana wyglądu nie zmieniała numeru i telefon nie wiedział, że jest nowsza wersja.
- Miesiąc jest jednym elementem (`widok-miesiaca.mjs`) dla zawodnika i dla trenera, na tych samych danych `mojKalendarz`.
- Jasny motyw objął pola własnej trasy World 4, wiersz posiłku, liczbę wejść karnetu, dni w Historii i godziny w kalendarzu trenera. Najechany przycisk menu nie udaje wybranego.
- Pakiet Androida ma komplet plików wyglądu. Usunięto nieużywane zdjęcie `sport.webp`.

## Granice tego sprawdzenia

Chromium na Linuksie, dane zmyślone. Próba nie liczy kontrastu tekstu leżącego na zdjęciu. Nie zastępuje czytnika ekranu, prawdziwego telefonu, telewizora w studiu
ani Windows, gdzie krój systemowy jest inny. Odbiór Astry II (147 wejść, obrazy przed i po) opisuje `DESIGN-PARYTET.md` i `design3/DOSTEPNOSC.md`.
