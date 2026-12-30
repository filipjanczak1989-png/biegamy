# Zewnętrzne zależności

Plik powstaje z `zewnetrzne.json` poleceniem `node one/koordynacja/laboratorium.mjs`. Sprawdzono 2026-12-30. To przegląd techniczny, nie porada prawna.

Żadna pozycja ze stanem laboratorium albo wstrzymane nie jest częścią produktu. Przełącznik działa tylko w laboratorium i domyślnie jest wyłączony.

| Co | Stan | Opiekun | Licencja | Rozmiar | Przełącznik |
|---|---|---|---|---|---|
| three.js 0.180.0 | w One | Astra Cloud III | MIT | biblioteka w przeglądarce | brak |
| tesseract.js 7 z danymi pl i en | w One | Klaudiusz I | Apache-2.0 | osobny pakiet one/skan | brak |
| Vosk 0.3.45 z modelem small-pl-0.22 | w One | Astra Cloud III | Apache-2.0, kod i model | model około 50 MB, 272 MiB pamięci w próbie Astry III | brak |
| PMTiles 4.5.0 z podkładem Protomaps | laboratorium | Cloud II | BSD-3-Clause, dane mapy ODbL | biblioteka 380 KB po rozpakowaniu, mapa zależy od wycinka | `BM_LAB_MAPY` |
| Free Exercise DB, a304abf2 | laboratorium | Astra Cloud I | Unlicense dla kodu i JSON, prawa do zdjęć niepotwierdzone | JSON bez zdjęć | `BM_LAB_CWICZENIA` |
| sherpa-onnx 2.0.4 | laboratorium | Astra Cloud III | Apache-2.0 | biblioteka na Androida około 50 MB dla wszystkich procesorów, na komputer kilka MB | `BM_LAB_MOWA` |
| Parakeet TDT 0.6B v3, wersja INT8 | laboratorium | Astra Cloud III | CC-BY-4.0, wymagany podpis NVIDIA i autora konwersji | 776 do 924 MiB pamięci w próbach | `BM_LAB_MOWA` |
| Piper 1.9.3 z głosem pl_PL-darkman-medium | wstrzymane | Astra Cloud III | silnik i eSpeak NG: GPL-3.0; głos: zależy od wydania pliku | głos 63 MB | `BM_LAB_LEKTOR` |
| sqlite-vec 0.1.9 | wstrzymane | Cloud III | MIT albo Apache-2.0 | 160 do 290 KB na system | `BM_LAB_PAMIEC` |

## Vosk 0.3.45 z modelem small-pl-0.22

- Miejsce w One: one/glos-lokalny.
- Sieć: nie.
- Utrzymanie: suma archiwum zapisana w one/glos-lokalny/README.md.
- Wycofanie: bez modelu dyktowanie znika, pisanie zostaje.
- Otwarte:
  - model nie leży w repozytorium, instaluje go osobno właściciel komputera.

## PMTiles 4.5.0 z podkładem Protomaps

- Miejsce w One: one/mapy, za istniejącym źródłem podkładu.
- Sieć: nie, gdy wycinek leży na naszym serwerze albo w telefonie.
- Utrzymanie: nowy wycinek mapy kilka razy w roku.
- Wycofanie: mapa wraca do samego kształtu trasy.
- Otwarte:
  - podpis OpenStreetMap musi być widoczny na mapie i na obrazku do udostępnienia.
  - MapLibre GL 6.23.1 (BSD-3-Clause) to druga, większa zależność: 28 MB pakietu po rozpakowaniu.
  - rozmiar wycinka i miejsce jego trzymania.
  - aplikacja pomiaru nie ma internetu, więc wycinek musi trafić do niej z komputera.

## Free Exercise DB, a304abf2

- Miejsce w One: katalog ćwiczeń Studia, łączenie po identyfikatorach.
- Sieć: nie.
- Utrzymanie: przypięty numer i suma, bez automatycznych aktualizacji.
- Wycofanie: 44 obecne ćwiczenia Studia nie zmieniają identyfikatorów, nowe znikają z listy.
- Otwarte:
  - zdjęć nie wolno użyć.
  - wszystkie 130 pozycji czeka na ocenę fizjoterapeuty.
  - opis i podpowiedzi są po polsku nasze, a nie tłumaczeniem maszynowym do publikacji.

## sherpa-onnx 2.0.4

- Miejsce w One: one/glos-lokalny, drugi silnik za tym samym kontraktem głosu.
- Sieć: nie.
- Utrzymanie: częste wydania, wersję przypinamy.
- Wycofanie: wraca Vosk.
- Otwarte:
  - nie sprawdzono na Samsungu M12 ani na Windowsie.
  - w biegu nie działa obok pomiaru bez próby pamięci.

## Parakeet TDT 0.6B v3, wersja INT8

- Miejsce w One: tylko Studio, szkic do poprawienia przez człowieka.
- Sieć: nie.
- Utrzymanie: sumy czterech plików w models.json Astry III.
- Wycofanie: wraca Vosk.
- Otwarte:
  - zatrzymanie rozpoznane w 5 z 18 prób, ból w 3 z 18: nie może sterować treningiem ani wykrywać objawów.
  - za duży na komputer z 4 GB obok One i na telefon.
  - wyniki pochodzą z mowy syntetycznej.

## Piper 1.9.3 z głosem pl_PL-darkman-medium

- Miejsce w One: gotowe nagrania w pakiecie aplikacji albo istniejący adapter one/piper.mjs.
- Sieć: nie.
- Utrzymanie: nagrania powstają raz, silnik nie trafia do aplikacji.
- Wycofanie: zostaje głos telefonu albo komputera i napisy.
- Otwarte:
  - starsze wydanie tego głosu powstało na bazie Lessac, której licencja obejmuje tylko badania.
  - nowsze wydanie uczono od nowa na innej bazie, ale pliku z próby nie przypisano do żadnego z nich.
  - do wyjaśnienia: rewizja i karta modelu pliku o sumie cf757ee3.

## sqlite-vec 0.1.9

- Miejsce w One: pamięć Wiesława, dopiero przy setkach wpisów na osobę.
- Sieć: nie.
- Utrzymanie: wersja przed 1.0, autor zapowiada zmiany niezgodne wstecz.
- Wycofanie: indeks jest pochodny, źródłem zostają wpisy w bazie.
- Otwarte:
  - Cloud III zmierzył: przy dziesiątkach wpisów zwykła pętla jest równie szybka.
  - nie ma gotowej wersji na Androida.
  - potrzebny byłby jeszcze osobny model językowy do porównywania znaczeń.
