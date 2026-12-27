# Odbiór mobilny · kontrolowane wydania Git

Gałąź codex/one-alpha-mobile, wyłącznie laboratorium Director. Tożsamość wersji z pliku wydanie.json uzupełnia przy uruchomieniu start-git.mjs. Stary egzamin.py bada warianty jednego commitu. Do odbioru między wydaniami służy osobny pakiet Stanowisko z kopiami Git i próbami Playwright.

| Wersja | SHA źródła | Zmiana |
|---|---|---|
| A 1.0.0 | ccc26bc6492629102e46b06c006058515df03911 | Identyfikacja klienta i trwały motyw profilu |
| B 1.0.1 | 5582146885e3f6e00339c2d8d6b0404c67ad31f2 | Porównanie wersji, ochrona formularza biegu |
| C 1.0.2 | 8c900171b0430738111e4053f6c24bf13cff017e | Kontrola kolejności i sum pakietu Git, adapter telefonu |
| B 1.0.1 | 5582146885e3f6e00339c2d8d6b0404c67ad31f2 | Zatwierdzony w próbie powrót, sekwencja 4 |

Każdy checkout da się sprawdzić osobno po odtworzeniu zależności One. Użyj `node one/alpha/mobile/start-git.mjs PEŁNY_SHA KATALOG_TESTOWY` na czystej kopii z Node 24 i Git. Tylko dla B dodatkowy argument powrot uruchamia sekwencję 4. Domyślny adres pozostaje lokalny. Nie przekazuj katalogu danych użytkownika. Laboratorium zawiera demonstracyjny wybór osoby.

## Publikacja bez przerwania pracy

Z każdego procesu pobierz /alpha/release i bajty /alpha/v/{build}{ścieżka} ze spisu files, sprawdź SHA-256 i zachowaj JSON z release i contents. Contents to mapa ścieżek do tekstów UTF-8. Nie umieszczaj tam HTML sesji, API, nagłówków ani danych osób. Katalog BM_ALPHA_PAKIETY zawiera pliki {sha}-{sequence}.json z dostępem tylko operatora. BM_ONE_ALPHA wskazuje opis bieżącego wydania, wymieniany atomowo. Używaj wspólnego serwera C z API 1. Podmiana serwera unieważnia próbną sesję. Powrót do B zmienia wyłącznie zasoby klienta. Nie cofaj bazy ani katalogu użytkowników.

Nie wolno na tej podstawie ogłaszać wydania Personal Alpha. Operator kanału odpowiada za uwierzytelnienie wydawcy, dokładne przypięcie treści do zatwierdzonego artefaktu, trwały rejestr numerów, sprawdzenie migracji i odmowę uruchomienia niezgodnej wersji. Klient C dodatkowo sprawdza ostatnią kolejność w profilu podczas kontroli. Nie chroni to przed uruchomieniem starego klienta z obcego źródła.

## JAN-003 · propozycja kontraktu dla Astry I i II

- UI wywołuje szkic(pole,pola,api) tylko dla wpisu ręcznego. Kolejność pól v1 to data, godzina, dystans w kilometrach, minuty, sekundy i rodzaj biegu. Ostatnie pole to prywatna notatka robocza, poza zapisem dziennika. Po potwierdzeniu zapiszReczny formularz wywołuje zwróconą funkcję zakończenia. Nie zmieniaj znaczenia pól bez wersjonowania.
- Wymagany aktualny kontekst zawodnika z kontem i organizacją z API przed otwarciem i powtórnie przed wstawieniem wartości. Decyzja o dalszym dostępie do konta i członkostwa należy do One. Szkic nie uruchamia synchronizacji. Sprawdź dziennik przed powtórką nieznanego zapisu.
- Ochrona wymaga działania użytkownika online. Losowy klucz 128 bitów jest pokazywany raz. Aplikacja nie przechowuje go trwale. Web Crypto stosuje AES-GCM, osobne IV na zapis i dane uwierzytelniane powiązane z kontekstem. W lokalnym magazynie pozostaje zaszyfrowana kopia i termin. Upływ 48 h blokuje odczyt, sprzątanie następuje przy kolejnym otwarciu formularza. Zmiana czasu systemowego wpływa na termin. Nie ma gwarancji odtworzenia po wyczyszczeniu danych, utracie klucza ani zamknięciu przed potwierdzeniem zapisu.
- Nie rozciągaj tego na inne formularze. Nie przechowuj klucza ani sesji w paczkach testowych. Przed prawdziwym wdrożeniem wymagane są przegląd bezpieczeństwa origin, właściwe logowanie, ochrona przed przejęciem konta i ustalenie polityki unieważniania kopii. Posiadacz kopii i klucza może odczytać ją poza aplikacją. Cofnięcie dostępu online nie kasuje zdalnie urządzenia.
- Głos wykorzystuje jeden BM_GLOS_LOKALNY. Opcjonalne mikrofon i opcje pochodzą z widoku Astry II. Lokalny adapter nie uruchamia rozpoznawania, nie wysyła głosu, a syntezę proponuje jedynie po wybraniu lokalnego głosu PL i potwierdzeniu krótkiej próby. Przerwanie i ukrycie zatrzymują odczyt.
