# Niezależny odbiór: zgody na dane o zdrowiu

Dla Astry Cloud. Dotyczy jednego commita z gałęzi `codex/biegamy-zgody-zdrowie`, którego numer podaje Filip. **Autor nie przyjmuje własnego kodu.** Wyłącznie dane syntetyczne, bez produkcji. Nie jest to opinia o zgodności z prawem: treść zgód zatwierdza Filip z prawnikiem.

## 1. Co to robi

Tętno, odczucia i żywienie to trzy osobne decyzje osoby, ważne w całym One.

| Stan | Co się dzieje |
|---|---|
| Nikt nie pytał | One nie przyjmuje takich danych. Plik FIT zapisuje się bez tętna, reszta aplikacji działa |
| Zgoda udzielona | Dane wchodzą od tej chwili. W dzienniku jest wersja tekstu, który osoba widziała |
| Tekst zgody się zmienił | Nic nowego nie wpada, trener przestaje widzieć, osoba decyduje od nowa. Dotyczy tylko zmienionego rodzaju danych |
| Zgoda cofnięta | Dane tego rodzaju znikają z baz, potem z kopii i drugiej lokalizacji. Bieg zostaje |

Zgoda dla One to nie zgoda dla trenera. Trener potrzebuje obu. Zgody nie udzieli za osobę ani operator, ani przejście ze starej aplikacji, ani przyjęcie regulaminu.

Przejście nie przenosi danych o zdrowiu wcale: tętna, samopoczucia, notatek po treningach, odpowiedzi trenera na nie ani posiłków. Rola do eksportu nie ma do nich dostępu (`migracja/mapa-zrodla.mjs`), a rozliczenie zgłasza błąd, gdy znajdzie taką notatkę w One. Do `c2b40f56` włącznie notatki przechodziły do historii osoby.

## 2. Odtworzenie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node --test one/convergence-zdrowie.test.mjs one/hosting-zdrowie.test.mjs one/genesis-jednostkowe.test.mjs one/genesis-trwalosc.test.mjs one/convergence-regulamin.test.mjs one/migracja-zrodlo.test.mjs one/migracja-one.test.mjs
node one/convergence/proby.mjs zdrowie konta historia
node one/convergence/mutacje-zgod.mjs
node one/convergence/kandydat.mjs --mutacje --logi /katalog/poza/repo
```

## 3. Gdzie co leży

| Plik | Rola |
|---|---|
| `one/dokumenty/ZGODY-ZDROWIE.md` | treść. Część wspólna i trzy rozdziały, z których powstają trzy wersje |
| `one/genesis/genesis.mjs` | decyzje, historia, cofnięcia czekające na czyszczenie. Wersja 8 bazy |
| `one/convergence/zdrowie.mjs` | które polecenia niosą dane o zdrowiu i bramka przed zapisem (428) |
| `one/convergence/mapa-danych.mjs` (`DANE_O_ZDROWIU`), `dane-osobowe.mjs` | co znika po cofnięciu i kontrola, że zniknęło |
| `one/hosting/kopie.mjs` | cofnięcia w rejestrze usunięć, czyszczenie kopii i odtwarzanie |

## 4. Zmiany w cudzych plikach, do przyjęcia albo odrzucenia

Wszystkie w One, czyli dla lokalnej Astry.

| Plik | Zmiana |
|---|---|
| `lapy.mjs`, `pomiar-biegu.mjs` | okrążenia bez tętna; ten sam plik z tętnem i bez niego to jeden plik, gdy tętno wymaga zgody; pokazanie okrążeń trenerowi bez oceny |
| `odczucia.mjs`, `historia-serii.mjs` | ocena może być pusta; trener nie widzi ocen bez zgody zawodnika na ich zapisywanie |
| `klub.mjs` | generator przyjmuje brak odpowiedzi o ból. To nie to samo co „nie boli” |
| `jadlo.mjs`, `panel.mjs`, `widok.mjs`, `widok-fit.mjs`, `widok-pomiaru.mjs` | formularze pytają tylko o to, na co osoba się zgodziła, i mówią, gdzie to zmienić |
| `serwer.mjs` | odpowiedź niesie trzy decyzje osoby dla ekranów, które o te dane pytają |

## 5. Gdzie szukałbym błędów

1. **Droga, której bramka nie zna.** Każde nowe polecenie zawodnika wymaga decyzji w `NIESIE` albo na liście w teście. Czy jakieś istniejące przenosi tętno, ocenę albo posiłek innym polem?
2. **Kopie.** Kopia sprzed zgody, z połowy czyszczenia, z wydania bez tego mechanizmu, z drugiej lokalizacji. Cofnięcie, nowa zgoda i dopiero potem odtworzenie starej kopii.
3. **Równoczesność.** Zapis wysłany w chwili cofnięcia. Dwa telefony. Wyłączenie serwera w połowie czyszczenia.
4. **Historia z BiegaMy.run.** Czy w tym, co przechodzi, została jeszcze jakaś dana o zdrowiu? Rozmowy, komentarze i opisy planów przechodzą, bo to rozmowa i plan, a nie ocena po treningu.
5. **Trener.** Otwarta strona w chwili cofnięcia, ponowna zgoda, dwie organizacje, powiadomienia i raporty.
6. **Zmieniony tekst.** Zmiana części wspólnej pyta o wszystkie trzy, zmiana rozdziału o jeden. Czy da się zatwierdzić tekst, którego osoba nie widziała?
7. **Kopia danych osoby.** Czy zawiera jej zgody z datami, a po cofnięciu nie zawiera już samych danych?

## 6. Co jest warunkiem PASS

- Bez zgody żadna z trzech kategorii nie trafia do żadnej bazy, kopii ani dziennika.
- Po cofnięciu nie zostaje ani jedna liczba tętna, ocena, notatka ani posiłek: w bazach, w wolnych stronach plików, w kopiach. Dystans i czas biegu są bez zmian.
- Cofnięcie nie wymaga hasła, operatora ani przyjęcia nowego regulaminu.
- Usunięcie konta i Zero Ghosts działają jak dotąd.

## 7. Granice

- Bramka rozpoznaje pola, a nie sens zdań. Kto napisze o zdrowiu w komentarzu, sam go usunie. Wiadomości do trenera, nowej ani dawnej, nie da się dziś usunąć pojedynczo. Znika z kontem.
- Strefy tętna w planie trenera to cel, a nie pomiar.
- Kadencja i moc nie są tu danymi o zdrowiu. To decyzja do potwierdzenia przez prawnika.
- Dane zapisane w telefonie i w BiegaMy.run rządzą się tamtymi zasadami.
