# Tabela retencji BiegaMy One

> **PROJEKT z 23.12.2026.** Kolumna „Dziś w kodzie" opisuje RC3 z mechanizmem zgód na dane o zdrowiu. Kolumna „Propozycja" czeka na zatwierdzenie. Pełna lista tabel z decyzją dla każdej kolumny leży w `one/convergence/mapa-danych.mjs`. Nowa tabela bez decyzji zatrzymuje testy.

## Dopóki konto istnieje

| Dane | Dziś w kodzie | Propozycja |
|---|---|---|
| Treningi, plany, wiadomości, wizyty, społeczność, awatar | do usunięcia konta albo wpisu | bez zmian |
| Tętno, odczucia z notatkami, posiłki | do cofnięcia zgody na ten rodzaj danych, usunięcia wpisu albo konta | bez zmian |
| Zgody na dane o zdrowiu: rodzaj, skrót treści, daty udzielenia i cofnięcia | tak długo jak historia zgód | bez zmian |
| Przyjęcie regulaminu: numer konta, skrót treści i data | tak długo jak historia zgód | bez zmian |
| Poprzednie wersje poprawionego treningu | razem z treningiem | bez zmian: zawodnik widzi, co się zmieniło |
| Token zegarka | do rozłączenia, zaszyfrowany | bez zmian |
| Żeton do odwołania po rozłączeniu | do potwierdzenia przez intervals.icu, najwyżej 30 dni, bez wskazania osoby | bez zmian |
| Sesje | w pamięci serwera, 30 minut bez odnowienia, najwyżej 12 godzin | bez zmian |
| Jednorazowe kody zaproszeń | skrót kodu bezterminowo | bez zmian: skrót niczego nie zdradza |
| Dziennik usługi | bez nazw, adresów i numerów kont, 30 dni | bez zmian |
| Dziennik błędów | rodzaj błędu, miejsce w kodzie, nazwa polecenia, czas i losowy numer zgłoszenia, bez wskazania osoby, 14 dni | bez zmian |

## Po usunięciu konta

| Dane | Kiedy znikają |
|---|---|
| Dostęp, sesje, powiązanie z logowaniem, nazwa, treść osobowa z dziennika tożsamości | od razu, w jednej transakcji |
| Dane w bazach One i Heritage, zdjęcia | od razu, a po awarii przy najbliższym przebiegu lub starcie |
| Kopie na serwerze | zaraz potem, zwykle w kilka minut |
| Zaszyfrowane kopie w drugiej lokalizacji | przy najbliższej wysyłce, zwykle w ciągu godziny |
| Automatyczna kopia całego serwera u dostawcy | wyłączona albo najwyżej doba. Leży poza naszym zasięgiem |

## Po cofnięciu zgody na tętno, odczucia albo żywienie

| Co | Kiedy |
|---|---|
| Dane tego rodzaju w bazach One | od razu, a po awarii przy najbliższym przebiegu lub starcie |
| Zgody na pokazywanie tych danych trenerowi | od razu, we wszystkich organizacjach. Otwarte strony osoby i trenera się zamykają |
| Kopie na serwerze i w drugiej lokalizacji | tak samo jak po usunięciu konta |
| Bieg, okrążenia, dystans, tempo, plan, wiadomości | zostają |
| Odpowiedzi trenera na oceny samopoczucia | znikają razem z ocenami |

## Co zostaje mimo usunięcia

| Co | Dziś w kodzie | Propozycja | Po co |
|---|---|---|---|
| Rejestr usunięć kont i cofniętych zgód na dane o zdrowiu: zaszyfrowany skrót i dzień | 90 dni | **90 dni, do zatwierdzenia** | żeby stara kopia nie przywróciła konta ani danych, na które nie ma już zgody. Najstarsza kopia ma 14 dni, reszta to zapas na kopie odłączone |
| Świadek decyzji i planów, poza bazami: zgody, relacje i wersje planów z ostatnich 90 dni, rodzaj alarmu i godzina do 30 dni | 90 i 30 dni. Po usunięciu konta znikają plany i alarmy, a z decyzji zostaje to samo, co w rejestrze usunięć | **jak obok, do zatwierdzenia przez prawnika** | żeby starsza kopia nie cofnęła zgody, alarmu ani planu |
| Świadek wpisów, poza bazami: treningi (w tym tętno, jeśli jest w pomiarze) i wiadomości zapisane w ostatnich 90 dniach. Bez ocen, notatek, bólu, jedzenia i zdjęć | 90 dni. Po usunięciu konta nic, po cofnięciu zgody to, co zostało w bazie | **jak obok, do zatwierdzenia przez prawnika** | żeby starsza kopia nie zabrała treningów, które serwer potwierdził |
| Pamięć alarmu na urządzeniu osoby: numer i rodzaj sprawy, bez słów | tylko dopóki serwer nie potwierdzi zapisu, najwyżej 30 dni | bez zmian | żeby alarm przeżył awarię serwera |
| Role, relacje i zgody z datami, pod losowym numerem | bezterminowo | **3 lata od usunięcia konta, do potwierdzenia przez prawnika** | dowód, że zgoda istniała i została uszanowana |
| Fakt usunięcia w dzienniku tożsamości: numer i czas | bezterminowo | razem z powyższym | żeby numer nie wrócił do obiegu |
| Plan i oceny, które usunięty trener dał zawodnikowi | do usunięcia konta zawodnika | bez zmian | należą do historii zawodnika |
| Zgłoszenia i decyzje o cudzych treściach | bezterminowo | **1 rok od decyzji** | bezpieczeństwo innych, możliwość odwołania |

Skracanie dwóch bezterminowych pozycji wymaga jeszcze kodu. Dziennik tożsamości jest łańcuchem, więc zostałyby w nim puste miejsca, a nie przerwany łańcuch. Zrobię to, gdy okresy będą zatwierdzone.

## Kopie zapasowe

Co 6 godzin. Wszystkie z ostatnich dwóch dób, potem jedna na dobę do 14 dni. Bazy odłożone przy aktualizacji: 7 dni.

## Czego brakuje przed pierwszą prawdziwą osobą

1. **Zatwierdzona treść trzech zgód na dane o zdrowiu** (`ZGODY-ZDROWIE.md`). Mechanizm jest gotowy: osobna decyzja na tętno, odczucia i żywienie, historia z wersją tekstu, odmowa zapisu bez zgody i usunięcie danych po jej cofnięciu. Zmiana jednego rozdziału pyta ponownie tylko o ten rodzaj danych.
2. **Zatwierdzona treść regulaminu i polityki.** Ekran jest gotowy (RC3): bez przyjętego regulaminu nie powstaje profil i nie otwiera się One, a wersję i datę pamięta dziennik tożsamości. Zmiana treści pyta każdego jeszcze raz. Dopóki w plikach zostaje oznaczenie projektu albo nawias do uzupełnienia, serwer nie uruchomi Bety.
3. **Umowy powierzenia** z dostawcą serwera i drugiej lokalizacji.
4. **Rejestr czynności przetwarzania** i krótka ocena ryzyka. Dane o zdrowiu mogą wymagać pełnej oceny skutków także wtedy, gdy każdy wyraził zgodę. Rozstrzyga prawnik.
5. **Kto odpowiada na wnioski**, gdy Filip nie może. Termin z RODO to miesiąc.
6. **Zdanie o danych z BiegaMy.run w polityce.** Dziś opisuje ona Betę, w której wszystko powstaje w One. Przed pierwszym wczytaniem ze starej aplikacji trzeba dopisać, co przechodzi i na jakiej podstawie. Dane o zdrowiu nie przechodzą.
