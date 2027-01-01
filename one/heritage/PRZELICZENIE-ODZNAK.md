# Przeliczenie historyczne odznak

Procedura Cloud II (`307a5c1a`), uzupełniona przez Klaudiusza I o powrót do 1.4.6. Decyzja Dyrektora z 31.12.2026: przeliczamy 26 odznak okresowych z całej dostępnej i uprawnionej historii. Zamknięte klasyfikacje, zamrożone wyniki akcji i rozstrzygnięcia organizatora zostają bez zmian, a zdobyte odznaki zostają. Samo wgranie 1.4.7 niczego nie przelicza: robi to dopiero polecenie `wlacz`.

Dla osoby, która prowadzi serwer. Każde polecenie wypisuje same liczby, bez kont i nazw. Uruchamiaj z `TZ=Europe/Warsaw`. `KATALOG` to katalog z bazami One.

## 1. Próba na kopii

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG proba
```

Robi kopię baz w katalogu tymczasowym i przechodzi na niej całą drogę: włączenie, przeliczenie, powtórkę i wycofanie. Potem usuwa kopię. Oryginał zostaje bez zmian.

Dalej idziemy tylko wtedy, gdy:

- `dobrze` ma wartość `true`,
- `wczesniejszeNienaruszone` i `powtorkaNicNieZmienia` mają wartość `true`,
- `zmienioneInneTabele` jest puste; są tu też tabele akcji i zamkniętych wyników,
- `odzyskanych`, `osob` i `najwiecej` wyglądają rozsądnie. Te liczby ogląda Dyrektor.

## 2. Włączenie

Zatrzymaj serwer.

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG wlacz --kopia PLIK_KOPII
```

Narzędzie najpierw robi kopię bazy odznak i sprawdza jej całość. Bez kopii nie zacznie i nigdy nie nadpisze istniejącej.

Uruchom serwer. Konto przelicza się, gdy osoba wejdzie do aplikacji. Można też przeliczyć wszystkich od razu, zanim serwer ruszy:

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG przelicz
```

Konto z nierozstrzygniętym importem czeka i przeliczy się samo po decyzji osoby. Konto zamknięte albo bez dostępu zostaje pominięte.

## 3. Przerwanie i ponowne uruchomienie

Powtórz to samo polecenie. Odznaki, rejestr i ocena konta zapisują się w jednej transakcji, więc konto jest albo przed przeliczeniem, albo po nim. Ponowne `wlacz` nie przesuwa granicy „sprzed włączenia”.

## 4. Co widzi osoba

Jedno zdarzenie „Odzyskane osiągnięcia” z listą odznak i dat oraz przycisk do gabloty. Odznaki z treningów po włączeniu przychodzą jak zwykle. Gdy ktoś później dogra stare treningi, dostanie za nie jedno kolejne podsumowanie.

## 5. Gdy coś jest nie tak

Najpierw wstrzymaj. Nic nie ginie, a nowe odznaki liczą się po staremu:

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG wstrzymaj
```

Pełne wycofanie jest tylko na wypadek błędnego przeliczenia. Usuwa odznaki, które ludzie mogli już zobaczyć, więc stoi w sprzeczności z zasadą „zdobyte zostają” i wymaga decyzji Dyrektora:

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG wycofaj --kopia NOWY_PLIK_KOPII --potwierdzam
```

| Znika | Zostaje |
|---|---|
| odznaki dopisane przez przeliczenie z dawnych treningów | odznaki z BiegaMy.run i sprzed włączenia |
| podsumowanie | odznaki zdobyte na bieżąco po włączeniu |
| | odznaki, które stara reguła i tak dałaby w tamtej chwili |
| | odznaki z decyzją rozjemcy |

Po wycofaniu można włączyć przeliczenie ponownie. Daje te same odznaki i te same daty.

## 6. Powrót do 1.4.6

Jeżeli przeliczenia nie włączono, nie trzeba nic robić: nowych tabel nie ma w bazie.

Jeżeli włączono, przed cofnięciem kodu, przy zatrzymanym serwerze:

```bash
TZ=Europe/Warsaw node one/przelicz-odznaki.mjs KATALOG przed-powrotem --kopia NOWY_PLIK_KOPII
```

Odznaki zostają w gablocie. Znika rejestr przeliczenia, a z nim podsumowanie i możliwość wycofania. Bez tego kroku usunięcie konta w starszym wydaniu nie wyczyściłoby nowych tabel. Po ponownej aktualizacji włącz przeliczenie od nowa: żadna odznaka nie zostanie przyznana drugi raz.
