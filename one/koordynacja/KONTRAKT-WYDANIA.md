# Kontrakt jednego wydania

Dla Centrum (Astra Lokalna), PWA i odbioru. Pilnują go testy podane obok, a nie ten opis.

| Co | Zasada | Gdzie | Sprawdzenie |
|---|---|---|---|
| Numer | Jeden pełny SHA, jedna wersja, jedna sekwencja. Nowy kod to nowa wersja i wyższa sekwencja. Numer wysłany do odbioru nie wraca przy innym kodzie, dlatego po 1.3.4 (`c80e41ce`), 1.3.5 (`d3617f9e`), 1.3.6 (`0b7b19c1`) i 1.3.7 (`e2dbe4ba`) kandydat ma numer 1.4.0 | `alpha/mobile/wydanie.json`, `REJESTR-WYDAN.json` | `koordynacja/wydanie.test.mjs` |
| Który uruchomić | Codziennie `biezace`, do oceny `kandydat`. Centrum czyta rejestr z czubka `codex/claudius-master-integration`, nie ma własnej listy | rejestr | `node one/koordynacja/wydanie.mjs` |
| Co naprawdę działa | Dół ekranu: „BiegaMy · wersja”. Diagnostyka telefonu: pełny SHA. Komputer: `node one/koordynacja/wydanie.mjs sprawdz <adres>` | `GET /alpha/release`, meta `one-alpha` | `koordynacja/wydanie.test.mjs` |
| Całość plików | Wykaz ze skrótem SHA-256 każdego pliku. Zestaw jest przyjęty w całości albo wcale | `/alpha/release`, `/alpha/v/{build}/` | `alpha/mobile/egzamin.py` z awariami |
| Zgodność | `api`, `minClient`, `maxClient`. Niezgodny telefon dostaje komunikat, a nie błąd | `wydanie.json` | tamże |
| Baza | 1.4.0 nie zmienia układu bazy (`migration: none`). Wydanie ze zmianą układu nie ma powrotu przez wymianę plików i musi mieć to napisane | `wydanie.json` | `alpha/mobile/proba-wydan.py` |
| Aktualizacja | „Aktualizuj teraz”. Aplikacja czeka, gdy trwa trening, zapis albo formularz ma niezapisane dane | `alpha/mobile/mobile.mjs` | `proba-wydan.py`, `proba-szkicu.py` |
| Powrót | Nowe wydanie z wyższą sekwencją i znacznikiem `rollback`. Dane zostają | `ZASADY.md` | `proba-wydan.py` |
| Skaner zdjęć | `node one/instaluj.mjs` pobiera silnik z przypiętych paczek. Bez silnika skaner znika z ekranu, reszta działa | `skan/serwer.mjs` | `skan/serwer.test.mjs` |

## Co zmienia powrót z 1.4.0 do 1.3.3

Baza i wpisy zostają. Niedokończony bieg z odcinkami, tempem wpisanym ręcznie albo czasem w ruchu zapisany w szkicu przez 1.4.0 nie otworzy się w 1.3.3. Zwykły szkic otworzy się. Aplikacja ostrzega o tym przed powrotem (Astra III, 36f50751). Przed powrotem dokończ niezapisane biegi.
