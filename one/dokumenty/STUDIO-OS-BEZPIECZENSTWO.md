# Studio OS: bezpieczeństwo i lista dla specjalistów

Stan na 25 grudnia 2026. Mówi, co jest sprawdzone testem, czego nie ma i o co zapytać prawnika, księgową i specjalistę od urządzeń. **Przejście testów nie jest potwierdzeniem zgodności z prawem.**

## Co jest sprawdzone

| Temat | Jak działa | Dowód |
|---|---|---|
| Izolacja organizacji | organizację daje sesja, nigdy treść żądania; każde polecenie próbowane z obcego klubu | `izolacja-polecen.test.mjs`, `studio-os-dostep.test.mjs`, pomiar przy 20 klubach |
| Role | rejestr wszystkich poleceń i ról w `convergence/uprawnienia-studio.json`; nowe polecenie bez wpisu zatrzymuje testy | `studio-os-dostep.test.mjs` |
| Dziennik zmian | kto, co i kiedy; widzi go właściciel, operator bez nazwisk | `studio-os-obiekt.test.mjs` |
| Dostęp wsparcia | prośba operatora, zgoda właściciela, 15–240 minut, ślad każdego odczytu, bez danych klientów | `studio-os-silownia-rozwoj.test.mjs` |
| Dane o zdrowiu | kontrakt urządzeń odrzuca tętno, masę i skład ciała; zapytania odrzucają słowa o zdrowiu | `convergence-zdrowie.test.mjs`, `studio-os-silownia-recepcja.test.mjs` |
| Kopia danych osoby i usunięcie konta | każda tabela ma opis kolumn i sposób usunięcia; nowa tabela bez opisu zatrzymuje testy | `convergence-usuwanie.test.mjs`, `studio/mapa.mjs` |
| Karty i opaski | w bazie leży skrót numeru, nie numer | `studio-os-silownia-recepcja.test.mjs` |
| Rozrachunki | dopisywane; pomyłkę poprawia korekta, nie edycja; klucz chroni przed podwójną wpłatą | `studio-os-silownia-kasa.test.mjs` |
| Wyłączenie prądu | proces zabity w trakcie pracy: wejścia i zapisy te same po starcie | `hosting/pomiar-studia.mjs` |
| Skuteczność testów | celowe psucie 57 zabezpieczeń | `studio/mutacje.mjs` |

## Kopie i odtworzenie

Całą instalację chronią mechanizmy One: `hosting/HOSTING.md` (kopie, druga lokalizacja, usunięte konto nie wraca) i `hosting/POWROT.md`. Tabele Studio OS leżą w bazie klubu, więc są w tej samej kopii. **Nie da się odtworzyć jednego klubu bez cofania pozostałych.**

## Koniec współpracy i przenoszenie danych

| Kto | Co dostaje dziś | Czego brakuje |
|---|---|---|
| Klient | pełną kopię swoich danych i usunięcie konta | — |
| Klub | raporty CSV i PDF | jednej paczki z całą organizacją; zadanie 4 w `hosting/WIELE-ORGANIZACJI.md` |
| Klub, zamknięcie | organizację zamyka Genesis | terminu i zasad usunięcia danych klubu |

## Retencja danych Studio OS: propozycja

| Dane | Dziś | Propozycja do zatwierdzenia |
|---|---|---|
| Wejścia i wizyty | do usunięcia konta | 24 miesiące, potem same liczby |
| Zapytania | znikają same po roku od ostatniej zmiany, klub może wcześniej | bez zmian |
| Identyfikatory | do odpięcia | do odpięcia albo 30 dni po ostatnim karnecie |
| Rozrachunki | zostają bez wskazania osoby po usunięciu konta | okres ustala księgowa, gdy przestaną być symulacją |
| Pomiary maszyn | ostatni stan i suma treningu | bez zmian |
| Ślad wsparcia | bezterminowo | 24 miesiące |

Kolumna „Dziś” jest faktem. Poza zapytaniami nic nie usuwa się samo po terminie.

## Znane słabości

- Dawne polecenia recepcji w One traktują każdego pracownika tak samo. Technik i księgowość nie mają ich na ekranach, ale serwer One rozróżnia ich dopiero w poleceniach Studio OS. To do zamknięcia przed prawdziwymi danymi.
- Wolny tekst (uwaga, powód, opis usterki) może zawierać dane, których nie powinien. Blokujemy oczywiste słowa, reszta zależy od ludzi.
- Wartości z maszyn przyjmujemy od sparowanego urządzenia na słowo. Sparowany, ale przejęty tablet może kłamać o metrach, nie o tożsamości.
- Sesje są w pamięci serwera, a otwartych logowań może być naraz 1000 na całej instalacji. Dwadzieścia pełnych klubów wymaga podniesienia tej granicy.
- Nie było testów penetracyjnych ani zewnętrznego audytu.

## Dla prawnika

1. Umowa powierzenia: klub administratorem, BiegaMy podmiotem przetwarzającym. Kto odpowiada za konto osoby wspólne dla kilku klubów?
2. Polityka prywatności: rozrachunki, zapytania, identyfikatory, wejścia, pomiary maszyn, dostęp wsparcia.
3. Czy przypisanie wyniku z maszyny do osoby jest daną o zdrowiu, skoro nie ma tętna.
4. Podstawa kontaktu z osobą po zapytaniu i po dłuższej nieobecności. System przygotowuje podpowiedź i nic nie wysyła.
5. Regulamin studia i karnetów: odnowienie, wypowiedzenie, zwrot niewykorzystanych usług, odstąpienie od umowy na odległość.
6. Osoby niepełnoletnie w klubie i karnet rodzinny.
7. Lustro z kamerą: obraz przetwarzany na miejscu, bez zapisu i bez rozpoznawania osoby. Jaka informacja na sali?
8. Czy potrzebna jest ocena skutków dla ochrony danych.
9. Koniec współpracy: terminy, format, usunięcie.

## Dla księgowej

1. Które usługi wymagają kasy fiskalnej i kiedy.
2. Stawki VAT dla wstępu, zajęć, treningu z trenerem i wynajmu.
3. Moment przychodu przy karnecie z góry, bonie i pakiecie wejść. Raport pokazuje osobno sprzedaż, wpłaty i prognozę.
4. Korekty i zwroty: dokument i numeracja.
5. KSeF: kto wystawia, tryb awaryjny, uprawnienia.
6. Rozliczenie trenerów: u nas liczone z ustawionych stawek, bez umów i składek.

## Dla specjalisty od bezpieczeństwa maszyn

1. Montaż tabletu przy bieżni: nie zasłania wyłącznika i klucza bezpieczeństwa.
2. Czytanie Bluetooth a gwarancja producenta.
3. „Stop” na ekranie kończy zapis, **nie zatrzymuje pasa**. Ekran mówi: „To kończy zapis. Maszynę zatrzymaj jej własnym przyciskiem.” Czy to wystarcza?
4. Kto i na jakiej podstawie dopuszcza maszynę po naprawie. System wymaga innej osoby niż naprawiająca, a właściciel może dopuścić sam.
5. Arena i sztafety: zmiana osoby na bieżni w ruchu.
6. Lustro: wskazówki o ruchu nie są poradą medyczną. Jakie ostrzeżenie jest potrzebne?
