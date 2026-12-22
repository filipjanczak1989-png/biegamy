# Kopia danych i usunięcie konta w One

Zasady, wykonanie i granice. To propozycja techniczna do przeczytania przez prawnika lub inspektora ochrony danych, a nie opinia prawna.

## Co dostaje osoba

**Kopia danych.** Dwa pliki: HTML do przeczytania i JSON do przeniesienia. Konto, role, zgody z historią, treningi, plany, oceny, wiadomości, posiłki, wizyty, wpisy, komentarze, zdjęcia, znajomi, pojedynki. Inne osoby występują jako „trener 1" czy „osoba 2". Kopia nie zawiera cudzych wyników ani informacji, że ktoś tę osobę zablokował. Obejmuje całe konto, czyli wszystkie organizacje naraz, bo osoba ma prawo do wszystkich swoich danych.

Obie operacje wymagają ponownego podania hasła i wskazują numer konta wprost. Jeśli na ekranie widać inną osobę niż w sesji, serwer odmawia.

**Usunięcie konta.** Osoba potwierdza je hasłem i wpisaniem `USUŃ KONTO`. Kolejność jest zawsze ta sama:

1. Jedna transakcja w Genesis: koniec relacji, zgód, zaproszeń i ról, odcięcie logowania, skasowanie treści osobowej z dziennika. Od tej chwili nikt nie wejdzie na to konto, a trener nie widzi danych.
2. Cztery bazy One i Heritage według mapy danych, potem przebudowa plików, żeby nie zostały ślady dawnych wersji.
3. Zachowane kopie zapasowe i lustro w drugiej lokalizacji.
4. Potwierdzenie w dzienniku. Jeśli coś się przerwie, konto jest już zamknięte, a pracę kończy najbliższy przebieg lub start. Nadzór pokazuje zaległości.

Wniosek złożony e-mailem wykonuje operator poleceniem `usun`, przy działającym serwerze.

## Dziennik niezmienny, a jednak bez danych

Dziennik Genesis jest spięty łańcuchem skrótów, więc nie wolno z niego nic wyciąć. Dlatego nazwa, powody wpisane przez ludzi i odcisk logowania nie leżą w łańcuchu. Jest tam tylko zobowiązanie: skrót treści z losową solą. Treść i sól leżą obok i kasują się razem z kontem. Bez soli zobowiązania nie da się odgadnąć nawet ze słownika nazwisk, a łańcuch dalej się zgadza. Brak treści bez zapisanego usunięcia konta jest wykrywany jako manipulacja.

## Co zostaje i dlaczego

| Co zostaje | Gdzie | Powód |
|---|---|---|
| Role, relacje, udzielenie i cofnięcie zgód z datami, pod losowym numerem | Genesis | Rozliczalność zgód. Numeru nic już nie wiąże z osobą |
| Plan i ocena, które trener dał zawodnikowi | baza One | Należą do historii zawodnika. Po odejściu trenera zostaje sam numer |
| Zgłoszenie cudzej treści i decyzja moderatora o cudzej treści | Heritage | Bezpieczeństwo innych osób |
| Liczba uczestników zajęć | migawka One | Uczestnik ma losowy znak, inny niż numer konta |
| Fakt usunięcia: numer i czas | Genesis i rejestr przy kopiach | Żeby odtworzona stara kopia nie przywróciła konta |

Wpisy, komentarze i wiadomości znikają w całości. Obecna polityka BiegaMy.run mówi o pozostawianiu wiadomości i komentarzy w formie anonimowej. One robi więcej, więc polityka dla One musi to opisać po swojemu.

## Jak pilnujemy, że niczego nie pominięto

- `mapa-danych.mjs` wymienia każdą tabelę i każdą kolumnę z decyzją. Nowa tabela lub kolumna bez decyzji zatrzymuje test oraz samo czyszczenie.
- Test wypełnia wszystkie tabele danymi dwóch osób i trenera, usuwa jedną i przeszukuje pliki co do bajtu. Druga osoba nie może stracić ani jednego wiersza.
- Drugi test wyłącza po kolei każdą regułę mapy i sprawdza, że brak zostanie zauważony.
- Numer profilu usuniętej osoby nigdy nie wraca do obiegu. Inaczej nowa osoba dostałaby klucz do cudzej historii.
- Kontrakt B10 Astry Cloud sprawdza to z zewnątrz: fakty zapisane przed wykonaniem kopii muszą się z nią zgadzać co do rekordu, a po usunięciu, restarcie i ponowieniu nie może zostać ani sesja, ani zgoda, ani zdjęcie (`proba-b10.mjs`).

## Granice

- Konto z laboratorium sprzed schematu 2 nie da się usunąć: jego treść siedzi w łańcuchu. Dotyczy to wyłącznie danych syntetycznych. Beta zaczyna od pustej bazy.
- Jedyny właściciel organizacji najpierw przekazuje własność albo zamyka pustą organizację. Jedyny operator wyznacza następcę.
- Usunięcie konta w One nie usuwa konta BiegaMy.run i odwrotnie. Ekran mówi o tym wprost. Zgłoszenie z BiegaMy.run do One to osobna zmiana w produkcji.
- Poza zasięgiem są dane na telefonie lub komputerze osoby (World, Android), zdjęcia już pobrane przez innych i automatyczna kopia całego serwera u dostawcy hostingu. Ta ostatnia musi być wyłączona albo trwać najwyżej dobę (`one/hosting/HOSTING.md`).

## Do decyzji

1. Jak długo trzymać dowody zgód pod losowym numerem. Dziś bezterminowo, bo okres powinien wskazać prawnik.
2. Czy uwagi trenera do treningów zostają zawodnikowi po odejściu trenera. Dziś zostają, zgodnie z decyzją, że zawodnik zachowuje historię.
3. Treść polityki prywatności i regulaminu One przed pierwszą prawdziwą osobą.
