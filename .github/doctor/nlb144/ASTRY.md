# Astra II i Cloud III · wspólny kontrakt RADAR XVI

Pobierzcie [katalog JSON](https://github.com/filipjanczak1989-png/biegamy/blob/6d738578253f775de64ea98342b461d739162903/.github/doctor/radar/xvi/wynik/katalog.json) i [dokumentację kwalifikacji](https://github.com/filipjanczak1989-png/biegamy/blob/6d738578253f775de64ea98342b461d739162903/.github/doctor/radar/xvi/README.md) z repozytorium filipjanczak1989-png/biegamy. Użyjcie pliku Raw bez konwersji końców linii.

- Rewizja `6d738578253f775de64ea98342b461d739162903`
- Ścieżka `.github/doctor/radar/xvi/wynik/katalog.json`
- SHA-256 `9dc436c06849e44e00ccfb3e468eb60e30016ba605da77d29103186a1a07abb6`
- Tablica JSON UTF-8. 130 unikalnych kluczy tekstowych `id`. Zachowajcie dokładne brzmienie i polskie znaki. Bez generowania klucza z nazwy. `etap` dzieli zbiór na 30 TOP30 i 100 K100. Pozycja oznacza kolejność redakcyjną.
- Astra II — do przeglądu użyj pól `nazwa_pl`, `opis_pl`, `rodzina`, `sprzet`, `miejsce`, `asekuracja`, `opcjonalnie`. Teksty `latwiej` i `trudniej` są przeznaczone dla TOP30. Brak wariantu pozostaw pusty.
- Cloud III — `powiazany_id` oznacza pokrewieństwo. Może wskazywać poza listę 130, do pierwotnego katalogu 53 ID w `.github/doctor/radar/wyniki/katalog.json`. Nie scalać historii, nie zakładać identycznych obciążeń. Sprzęt, podparcie i opcje interpretować osobno. K100 obejmuje także trening zastępczy.
- Obie integracje wyłącznie w laboratorium. `fizjo` i `do_oceny` wyznaczają przegląd. Wszystkie rekordy mają `zatwierdzenie=oczekuje`, `publikacja=false`, `media=wyłączone`. Nie pobierać zdjęć. W razie niezgodności sumy, ID lub flag zatrzymać import.

[Weryfikacja](kontrola.txt) · [skrypt](check.py). Katalog bez zmian. Pakiet służy do przekazania, nie potwierdza odbioru przez zespoły.
