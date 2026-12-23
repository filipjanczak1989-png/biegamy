# Tabela retencji BiegaMy One

> **PROJEKT z 23.12.2026.** Kolumna „Dziś w kodzie" opisuje RC3. Kolumna „Propozycja" czeka na zatwierdzenie. Pełna lista tabel z decyzją dla każdej kolumny leży w `one/convergence/mapa-danych.mjs`. Nowa tabela bez decyzji zatrzymuje testy.

## Dopóki konto istnieje

| Dane | Dziś w kodzie | Propozycja |
|---|---|---|
| Treningi, plany, oceny, wiadomości, posiłki, wizyty, społeczność, awatar | do usunięcia konta albo wpisu | bez zmian |
| Przyjęcie regulaminu: numer konta, skrót treści i data | tak długo jak historia zgód | bez zmian |
| Poprzednie wersje poprawionego treningu | razem z treningiem | bez zmian: zawodnik widzi, co się zmieniło |
| Token zegarka | do rozłączenia, zaszyfrowany | bez zmian |
| Żeton do odwołania po rozłączeniu | do potwierdzenia przez intervals.icu, najwyżej 30 dni, bez wskazania osoby | bez zmian |
| Sesje | w pamięci serwera, 30 minut bez odnowienia, najwyżej 12 godzin | bez zmian |
| Jednorazowe kody zaproszeń | skrót kodu bezterminowo | bez zmian: skrót niczego nie zdradza |
| Dziennik usługi | bez nazw, adresów i numerów kont, 30 dni | bez zmian |

## Po usunięciu konta

| Dane | Kiedy znikają |
|---|---|
| Dostęp, sesje, powiązanie z logowaniem, nazwa, treść osobowa z dziennika tożsamości | od razu, w jednej transakcji |
| Dane w bazach One i Heritage, zdjęcia | od razu, a po awarii przy najbliższym przebiegu lub starcie |
| Kopie na serwerze | zaraz potem, zwykle w kilka minut |
| Zaszyfrowane kopie w drugiej lokalizacji | przy najbliższej wysyłce, zwykle w ciągu godziny |
| Automatyczna kopia całego serwera u dostawcy | wyłączona albo najwyżej doba. Leży poza naszym zasięgiem |

## Co zostaje mimo usunięcia

| Co | Dziś w kodzie | Propozycja | Po co |
|---|---|---|---|
| Rejestr usunięć: zaszyfrowany skrót losowego numeru i dzień | 90 dni | **90 dni, do zatwierdzenia** | żeby stara kopia nie przywróciła konta. Najstarsza kopia ma 14 dni, reszta to zapas na kopie odłączone |
| Role, relacje i zgody z datami, pod losowym numerem | bezterminowo | **3 lata od usunięcia konta, do potwierdzenia przez prawnika** | dowód, że zgoda istniała i została uszanowana |
| Fakt usunięcia w dzienniku tożsamości: numer i czas | bezterminowo | razem z powyższym | żeby numer nie wrócił do obiegu |
| Plan i oceny, które usunięty trener dał zawodnikowi | do usunięcia konta zawodnika | bez zmian | należą do historii zawodnika |
| Zgłoszenia i decyzje o cudzych treściach | bezterminowo | **1 rok od decyzji** | bezpieczeństwo innych, możliwość odwołania |

Skracanie dwóch bezterminowych pozycji wymaga jeszcze kodu. Dziennik tożsamości jest łańcuchem, więc zostałyby w nim puste miejsca, a nie przerwany łańcuch. Zrobię to, gdy okresy będą zatwierdzone.

## Kopie zapasowe

Co 6 godzin. Wszystkie z ostatnich dwóch dób, potem jedna na dobę do 14 dni. Bazy odłożone przy aktualizacji: 7 dni.

## Czego brakuje przed pierwszą prawdziwą osobą

1. **Wyraźna zgoda na dane o zdrowiu.** One jej nie zbiera, a przyjmuje tętno z pliku FIT, samopoczucie i posiłki. Są dwie drogi:
   - osobny ekran zgody przy pierwszym takim zapisie (Genesis zapisuje zgodę i jej cofnięcie, One bez niej nie przyjmuje tych danych). **Polecam tę**, bo tętno i samopoczucie to sedno pracy z trenerem;
   - w pierwszej Becie One odrzuca tętno z pliku i ukrywa posiłki oraz samopoczucie.
2. **Zatwierdzona treść regulaminu i polityki.** Ekran jest gotowy (RC3): bez przyjętego regulaminu nie powstaje profil i nie otwiera się One, a wersję i datę pamięta dziennik tożsamości. Zmiana treści pyta każdego jeszcze raz. Dopóki w plikach zostaje oznaczenie projektu albo nawias do uzupełnienia, serwer nie uruchomi Bety.
3. **Umowy powierzenia** z dostawcą serwera i drugiej lokalizacji.
4. **Rejestr czynności przetwarzania** i krótka ocena ryzyka. Dane o zdrowiu mogą wymagać pełnej oceny skutków. Rozstrzyga prawnik.
5. **Kto odpowiada na wnioski**, gdy Filip nie może. Termin z RODO to miesiąc.
