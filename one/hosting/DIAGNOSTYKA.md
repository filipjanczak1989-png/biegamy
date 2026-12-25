# Dziennik błędów serwera

Gdy w One zdarzy się błąd, którego kod nie przewidział, człowiek widzi numer zgłoszenia, na przykład `K7RW-2XHD`. Pod tym samym numerem serwer zapisuje, **co** się zepsuło i **w którym miejscu kodu**. Nie zapisuje, komu ani przy jakich danych.

## Co jest w jednym wpisie

| Pole | Przykład | Skąd |
|---|---|---|
| `numer` | `K7RW-2XHD` | losowy numer żądania. Zna go tylko osoba, która go zobaczyła |
| `blad` | `B-3f9a01cc` | numer rodzaju błędu: ten sam błąd w tym samym miejscu ma zawsze ten sam |
| `czas` | `2026-12-25T18:04:11Z` | z dokładnością do sekundy |
| `wydanie` | `8339ae84` | początek numeru commita |
| `modul`, `operacja` | `Heritage`, `heritage:profil` | miejsce w kodzie i nazwa polecenia z rejestru poleceń |
| `kod` | `500` | odpowiedź serwera |
| `rodzaj`, `znak`, `opis` | `TypeError`, `ERR_SQLITE_ERROR`, „baza: wpis już istnieje” | zdania z zamkniętej listy w `diagnostyka.mjs` |
| `slad` | `heritage/most.mjs:201 wykonaj` | najwyżej pięć miejsc, wyłącznie w plikach One |

Częstotliwość: pierwsze 20 wystąpień rodzaju w godzinie ma pełny wpis, następne idą do pliku jako jedna liczba. Suma jest więc zawsze pełna, a plik krótki.

## Czego nie ma i dlaczego nie może być

Imion, numerów kont, adresów e-mail i IP, danych o zdrowiu, notatek, rozmów z Wiesławem, haseł, tokenów, tras, treści żądania ani odpowiedzi.

To nie jest filtr, który szuka danych osób i je wycina, bo taki filtr zawsze coś przepuści. Dziennik zna tylko pola z tabeli powyżej, każde według własnego wzoru, a wpis, w którym choć jedno pole odbiega od wzoru, przepada w całości. **Treść wyjątku nie wchodzi nigdy**, także skrócona: `JSON.parse` cytuje czytany tekst, a baza potrafi zacytować wartość. To samo sito działa przy zapisie, przy odczycie po restarcie i przy pakowaniu.

Odmowa (kod 4xx) nie jest błędem i nie ma wpisu. Wyjątkiem są sprzeczne dane w Heritage: odpowiedź zostaje 400, wpis powstaje, ale nie robi alarmu.

## Gdzie leży i jak długo

`diagnostyka/bledy-RRRR-MM-DD.jsonl` obok katalogu kopii zapasowych. Prawa: tylko konto usługi. Nie wchodzi do kopii ani do drugiej lokalizacji. Jeden plik na dobę, najwyżej 1 MB, **14 dób**. Paczki leżące w tym samym katalogu znikają po tym samym czasie.

## Paczka dla kogoś, kto naprawia

| Gdzie | Jak |
|---|---|
| Serwer | `biegamy-one diagnostyka beta` |
| Żywe Studio na komputerze Dyrektora | `node one/zywe/start.mjs --diagnostyka` |

Powstaje jeden plik JSON: rodzaje błędów z liczbą na każdy dzień, operacjami i wydaniami, ostatnie 200 wpisów, wersja Node i słowa ze stanu usługi. Działa też wtedy, gdy usługa nie odpowiada. Przy pracującej usłudze powtórki z ostatnich dziesięciu minut mogą jeszcze nie być policzone.

## Gdy psuje się sam dziennik

Serwer odpowiada tak samo jak zawsze, także numerem. Ostatnie 200 wpisów czeka w pamięci i wraca na dysk w kolejności, gdy tylko się da: przy następnym błędzie albo najpóźniej po dziesięciu minutach. Nadzór mówi wtedy „dziennik błędów nie zapisuje” z powodem od systemu, na przykład `ENOSPC`, i mówi to od startu, a nie dopiero przy pierwszym błędzie. Urwany wiersz po nagłym wyłączeniu nie psuje następnych.

Nadzór ostrzega też, gdy w jednej godzinie jest więcej niż 20 błędów serwera.

Wyjątek poza żądaniem kończy proces, a systemd startuje go od nowa. Zostaje po nim wpis z operacją `proces`.

## Dowody

`one/diagnostyka.test.mjs` (dziennik i awarie zapisu), `one/hosting-diagnostyka.test.mjs` (pracująca usługa, nagły koniec, paczka), `one/mutacje-serwera.mjs` (celowe usterki). Każda próba na wspólnym środowisku (`convergence/srodowisko.mjs`) kończy się niepowodzeniem, gdy serwer rzuci wyjątek, którego kod nie przewidział.
