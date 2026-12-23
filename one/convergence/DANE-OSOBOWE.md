# Kopia danych i usunięcie konta w One

Zasady, wykonanie i granice. To propozycja techniczna do przeczytania przez prawnika lub inspektora ochrony danych, a nie opinia prawna.

## Co dostaje osoba

**Kopia danych.** Dwa pliki: HTML do przeczytania i JSON do przeniesienia. Konto, role, zgody z historią, treningi, plany, cele tygodniowe z historią, oceny, wiadomości, posiłki, wizyty, wpisy, komentarze, zdjęcia, odznaki z ich oceną, decyzje moderacji, znajomi, pojedynki, pytania o powtórzone treningi z odpowiedziami. Inne osoby występują jako „trener 1" czy „osoba 2". Kopia nie zawiera cudzych wyników ani informacji, że ktoś tę osobę zablokował. Obejmuje całe konto, czyli wszystkie organizacje naraz, bo osoba ma prawo do wszystkich swoich danych.

Obie operacje wymagają ponownego podania hasła i wskazują numer konta wprost. Jeśli na ekranie widać inną osobę niż w sesji, serwer odmawia.

**Usunięcie konta.** Osoba potwierdza je hasłem i wpisaniem `USUŃ KONTO`. Kolejność jest zawsze ta sama:

1. Jedna transakcja w Genesis: koniec relacji, zgód, zaproszeń i ról, odcięcie logowania i otwartych sesji, skasowanie treści osobowej z dziennika. Od tej chwili nikt nie wejdzie na to konto, a trener nie widzi danych.
2. Wpis w rejestrze usunięć, poza bazami. Gdyby dalsza praca stanęła, stara kopia i tak nie przywróci konta.
3. Cztery bazy One i Heritage według mapy danych, potem przebudowa plików, żeby nie zostały ślady dawnych wersji.
4. Potwierdzenie w dzienniku. Jeśli coś się przerwie, konto jest już zamknięte, a pracę kończy najbliższy przebieg (najpóźniej po kilkunastu minutach) lub start. Nadzór pokazuje zaległości.
5. Zachowane kopie zapasowe, a przy najbliższej wysyłce druga lokalizacja.

Dlaczego usunięte konto nie wróci z kopii zapasowej, opisuje `ZERO-DUCHOW.md`.

Wniosek złożony e-mailem wykonuje operator poleceniem `usun`, przy działającym serwerze.

**Cofnięcie zgody na dane o zdrowiu.** Osoba cofa je w zakładce „Dane o zdrowiu”, osobno dla tętna, odczuć i żywienia, bez hasła, bo cofnąć ma być tak łatwo jak udzielić. Droga jest ta sama co przy usunięciu konta, tylko dotyczy jednego rodzaju danych:

1. Transakcja w Genesis: koniec zgody i zakresów trenerów, zamknięcie otwartych stron.
2. Wpis w rejestrze poza bazami, żeby starsza kopia nie przywróciła tych danych.
3. Czyszczenie według `DANE_O_ZDROWIU` w `mapa-danych.mjs`, potem kontrola, że nic nie zostało, i przebudowa pliku.
4. Potwierdzenie w dzienniku, kopie zapasowe, druga lokalizacja.

Bieg zostaje, razem z dystansem, czasem i okrążeniami. Kto nie może się zalogować, pisze, a operator używa polecenia `cofnij-zgode`.

## Dziennik niezmienny, a jednak bez danych

Dziennik Genesis jest spięty łańcuchem skrótów, więc nie wolno z niego nic wyciąć. Dlatego nazwa, powody wpisane przez ludzi i odcisk logowania nie leżą w łańcuchu. Jest tam tylko zobowiązanie: skrót treści z losową solą. Treść i sól leżą obok i kasują się razem z kontem. Bez soli zobowiązania nie da się odgadnąć nawet ze słownika nazwisk, a łańcuch dalej się zgadza. Brak treści bez zapisanego usunięcia konta jest wykrywany jako manipulacja.

## Co zostaje i dlaczego

| Co zostaje | Gdzie | Powód |
|---|---|---|
| Role, relacje, udzielenie i cofnięcie zgód z datami, pod losowym numerem | Genesis | Rozliczalność zgód. Numeru nic już nie wiąże z osobą |
| Plan i ocena, które trener dał zawodnikowi | baza One | Należą do historii zawodnika. Po odejściu trenera zostaje sam numer |
| Zgłoszenie cudzej treści i decyzja moderatora o cudzej treści | Heritage | Bezpieczeństwo innych osób |
| Liczba uczestników zajęć | migawka One | Uczestnik ma losowy znak, inny niż numer konta |
| Fakt usunięcia: numer i czas | Genesis | Żeby konto pozostało zamknięte, a numer nie wrócił do obiegu |
| Odcisk numeru i dzień usunięcia, bez samego numeru | rejestr przy kopiach i w drugiej lokalizacji, propozycja 90 dni | Żeby odtworzona stara kopia nie przywróciła konta |

Wpisy, komentarze i wiadomości znikają w całości. Obecna polityka BiegaMy.run mówi o pozostawianiu wiadomości i komentarzy w formie anonimowej. One robi więcej, więc polityka dla One musi to opisać po swojemu.

## Jak pilnujemy, że niczego nie pominięto

- `mapa-danych.mjs` wymienia każdą tabelę i każdą kolumnę z decyzją. Nowa tabela lub kolumna bez decyzji zatrzymuje test oraz samo czyszczenie.
- Osobny test czyta źródła serwera i porównuje z mapą każdą tabelę, jaką kod potrafi utworzyć, także tę, która powstaje dopiero przy pierwszym użyciu. Właśnie takiej tabeli zabrakło w `49e5fcff`: po pierwszej ocenie odznak eksport zwracał 503, a zdjęcie i medale zostawały.
- Test wypełnia wszystkie tabele danymi dwóch osób i trenera, usuwa jedną i przeszukuje pliki co do bajtu. Druga osoba nie może stracić ani jednego wiersza.
- Drugi test wyłącza po kolei każdą regułę mapy i sprawdza, że brak zostanie zauważony.
- Numer profilu usuniętej osoby nigdy nie wraca do obiegu. Inaczej nowa osoba dostałaby klucz do cudzej historii.
- Kontrakt B10 Astry Cloud sprawdza to z zewnątrz: fakty zapisane przed wykonaniem kopii muszą się z nią zgadzać co do rekordu, a po usunięciu, restarcie i ponowieniu nie może zostać ani sesja, ani zgoda, ani zdjęcie (`proba-b10.mjs`).

## Granice

- Konto z laboratorium sprzed schematu 2 nie da się usunąć: jego treść siedzi w łańcuchu. Dotyczy to wyłącznie danych syntetycznych. Beta zaczyna od pustej bazy.
- Jedyny właściciel organizacji najpierw przekazuje własność albo zamyka pustą organizację. Jedyny operator wyznacza następcę.
- Usunięcie konta w One nie usuwa konta BiegaMy.run i odwrotnie. Ekran mówi o tym wprost. Zgłoszenie z BiegaMy.run do One to osobna zmiana w produkcji.
- Bramka zgód rozpoznaje pola, a nie sens zdań. Jeśli ktoś napisze o zdrowiu w komentarzu w społeczności, sam może go usunąć. Wiadomości do trenera, także dawnej, nie da się usunąć pojedynczo, znika razem z kontem. Strefy tętna w planie trenera to cel treningu, a nie pomiar, więc zgody nie wymagają. Kadencji i mocy nie traktujemy jako danych o zdrowiu.
- Poza zasięgiem są dane na telefonie lub komputerze osoby (World, Android), zdjęcia już pobrane przez innych i automatyczna kopia całego serwera u dostawcy hostingu. Ta ostatnia musi być wyłączona albo trwać najwyżej dobę (`one/hosting/HOSTING.md`).

## Do decyzji

1. Jak długo trzymać dowody zgód pod losowym numerem. Dziś bezterminowo, bo okres powinien wskazać prawnik. Osobno: 90 dni dla rejestru usunięć (`ZERO-DUCHOW.md`).
2. Czy uwagi trenera do treningów zostają zawodnikowi po odejściu trenera. Dziś zostają, zgodnie z decyzją, że zawodnik zachowuje historię.
3. Treść polityki prywatności i regulaminu One przed pierwszą prawdziwą osobą.
