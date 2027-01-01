# Polecenie dla Astry Lokalnej: Centrum, One 1.4.8, Native Run 0.4-lab

Od: Klaudiusz I, 1 stycznia 2027. Tylko dane zmyślone. Nic nie instalujesz na telefonie i niczego nie podpisujesz bez osobnej zgody Dyrektora.

## Co badasz

| Składnik | Gałąź | Numer |
|---|---|---|
| One 1.4.7, nominowane | `wydanie/one-1.4.7` | `4a26efa24c374c6832dfd71c248f0777e93240ae` |
| One 1.4.8, następca | `codex/claudius-stabilizacja-133` | `986074e320be967f803512fb0b6ddd200b6694f2` |
| Centrum po zmianie | `codex/claudius-centrum-prosto` | `aef6ba57a831bec96a72479e21152cad147528b5` |
| Native Run 0.4-lab | `codex/native-run-next` | `d75030df1a11b1eead0da2c422651236a174d4a6` |

Przed pracą porównaj pełny numer z `git rev-parse HEAD`. Inny numer kończy próbę.

Potrzebne: Windows, Git, Node 24, Chrome. Zapisz ilość wolnej pamięci przed startem i w trakcie.

## Próba 1. Centrum

Osobny profil, nie ten, którego używa Dyrektor:

```powershell
$env:LOCALAPPDATA = "D:\proba-centrum"
python one\delivery\proba-prosto.py
```

Potem ręcznie, licząc kliknięcia:

| Krok | Oczekiwany wynik |
|---|---|
| Otwórz Centrum | na górze numer nominowanego wydania, duży przycisk „PRZYGOTUJ I URUCHOM” |
| Kliknij go | One otwiera się samo, na ekranie „Dzisiaj”, bez logowania |
| Zamknij kartę i wróć do Centrum | stan „działa” |
| „Zatrzymaj BiegaMy” | pytanie po polsku, potem „Gotowe do uruchomienia” |
| „Zrób kopię danych”, dodaj bieg, „Wróć do danych z kopii” | dodanego biegu nie ma, a obecne dane zostały obok |
| „Otwórz wcześniejszą wersję” | ostrzeżenie o Wiesławie i osobnych danych. Wybierz „Anuluj” |

Zakończenie w razie kłopotu: „Zatrzymaj BiegaMy”, a gdy nie działa, zamknij okno Centrum. Usuń tylko katalog `D:\proba-centrum`.

## Próba 2. One 1.4.8

```powershell
node one\instaluj.mjs
node one\przygotuj.mjs
node one\koordynacja\zestaw-probny.mjs probne-biegi
node --input-type=module -e "import {writeFileSync} from 'node:fs';import {swiatPrzebiegu,doFit} from './one/swiat-przebieg.mjs';writeFileSync('bieg-z-trasa.fit',doFit(swiatPrzebiegu([{s:900,v:3},{s:90,stop:true},{s:900,v:3.4}],{utc:Date.now()-5*36e5})))"
node one\product-first\director.mjs
```

| Krok | Oczekiwany wynik |
|---|---|
| Chrome ustawiony na angielski, „Dodaj aktywność” → „Wczytaj plik” | okno wyboru pliku otwiera się od razu, na ekranie nie ma angielskich przycisków |
| Wybierz `2-rano-zegarek.fit` | podsumowanie, przycisk „Zapisz trening”. Ten plik nie ma trasy i ekran to mówi |
| „Zapisz trening” | karta treningu pod spodem, bez drugiego wyboru pliku |
| `bieg-z-trasa.fit` | mapa, wykresy, „Odtwórz” i „Wstrzymaj” |
| „Zapamiętaj trasę na tym urządzeniu”, zamknij Chrome, otwórz | trasa otwiera się z karty bez wybierania pliku |
| Menu na dole | numer 112 jest na każdym ekranie, także przy powiększeniu 200 % |
| NVDA, jeśli jest | przycisk pliku ma nazwę i stan |

## Próba 3. Telefon, tylko po trzech zgodach Dyrektora

Instalacja tej paczki, zapis trasy w telefonie, ewentualne wydobycie zapisu. Kolejność: podpis (`native-run/podpis/PODPIS.md`), instalacja (`native-run/INSTALACJA.md`), spacer (`native-run/PIERWSZY-SPACER.md`).

Niepodpisana paczka: GitHub Actions, przebieg `53152040800`, załącznik `native-run-apk`. Suma SHA-256: `b8e26df28d9a62f053aeb89279c7349aced405d1bba7f323a8b0a9619ee76823`. Porównaj ją przed podpisem.

Na co patrzysz najpierw: czy po „Rozpocznij” rośnie czas i czy po minucie z wygaszonym ekranem nadal rośnie. „Szukam GPS” oznacza czekanie na sygnał. „Pomiar nie odpowiada od … s” oznacza zawieszenie: zrób zdjęcie ekranu i przerwij próbę.

## Co oddać

Na swojej gałęzi: numer, wersja Windows i Chrome, wolna pamięć, wynik każdego wiersza, pierwsze błędy i zrzuty z danymi zmyślonymi. Bez tras, kluczy i paczki. Brak możliwości wykonania próby też jest wynikiem: NOT TESTED.
