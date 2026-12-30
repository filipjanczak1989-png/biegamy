> Aktualna dostawa i sposób budowy Coach z biblioteką są opisane w [RC XVI](RC-XVI.md). Poniżej zachowano wyniki poprzedniego odbioru.

# BiegaMy · Bring Wiesław to Life

Otwórz Coach.html, Studio-World.html lub Studio-World-Lite.html w przeglądarce. Pliki działają samodzielnie. Galeria.html zawiera 26 zrzutów. Nagrania MP4 pokazują automatyczną obsługę stron. Biały okrąg wskazuje kliknięcie. Dane, zgłoszenia i wypowiedzi są przykładami. Demonstrator nie włącza kamery, mikrofonu, GPS ani audio.

## Coach · poranek przy 100 zawodnikach

W Chromium przy 1366 × 584 i skali 100% po wyborze 100 osób przed przewinięciem mieścił się 1 pełny wiersz w RC XIV (d1102331). Teraz mieści się 8. Na małej wysokości pierwszeństwo mają lista, liczniki i działania. Wysoki ekran zachowuje szerszy nagłówek.

1. Wybierz 100 osób i wyszukaj „a”. Przewiń listę. Wybierz „+ Zgłoszenie”, aby zasymulować wpływ prośby.
2. Licznik „Nowe” pozostaje na górze. Osoba otrzymuje znacznik bez zmiany kolejności. Czytnik ekranu dostaje komunikat bez nakładki na wiersz. Zgłoszenia spoza filtra są dostępne w tym samym liczniku.
3. Otwórz „Nowe” i wybierz osobę. Oznaczenie jako przeczytane nie zamyka potrzeby kontaktu. Z listy do podglądu prowadzi jedno kliknięcie, dalej jeden przycisk na kolejnego zawodnika w filtrze. Escape zamyka podgląd.
4. Zamknij i otwórz ponownie. W próbie po odczytaniu zgłoszenia i po otwarciu nowej karty w tym samym profilu uzyskano identyczne 1250 px, „a” i 100 osób. Rozmiar zespołu, tydzień, filtry i pozycja są lokalne. Zapis zależy od polityki pamięci przeglądarki, zwłaszcza dla file://. Tylko dane fikcyjne. W produkcie wymagana izolacja profilu i weryfikacja uprawnień po stronie serwera.

Zakres RC XV oparto na zgłoszeniu Dyrekcji. Osobnego protokołu RC XV nie odnaleziono. Brak podstaw do zamknięcia całej listy RC XV.

## Studio i World

Wiesław prowadzi rozmowę i bieg, Czesław pokazuje ruch. Obie ilustracje to autorskie koncepcje SVG. Filip i Kasia mają zarezerwowane miejsca bez przypisanych wizerunków. „Porozmawiaj” uruchamia próbkę dla wybranej sceny. Ten sam przycisk lub Escape przerywa ją. Cisza pomija fazę mówienia i zostawia odpowiedź na ekranie. Klawiatura otwiera próbne pytanie. Inne pytanie dostaje informację o granicach pokazu. Przełączenie sceny anuluje oczekującą odpowiedź. Ukrycie karty wstrzymuje pokaz.

World, Lustro i Oddech mają po 24 sekundy, pauzę, wznowienie i potwierdzenie zakończenia. To prezentacja interakcji. Nie ocenia ruchu, nie mierzy tempa i nie udziela zaleceń. Przy integracji zdarzenia słuchania, odpowiedzi, przerwania i błędu powinny pochodzić z adapterów zespołu. Przerwanie musi anulować również odtwarzanie i odrzucić spóźnione odpowiedzi. Pokaz używa wyłącznie lokalnych zegarów i tekstów.

## Analiza materiałów

- [TalkingHead](https://github.com/met4citizen/TalkingHead) rozdziela ruch głowy, kierunek spojrzenia, słuchanie i animację mowy. W demonstratorze niewielkie zmiany pozy i mimiki towarzyszą napisom. Bez renderera 3D i bez synchronizacji ust z dźwiękiem.
- [OpenFit](https://github.com/ionflarelabs/openfit) zestawia widok trasy, parametry i podpowiedzi trenera na tablecie. W World na pierwszym planie pozostają bieżący etap, następne zadanie i dwie liczby. Panorama jest rysunkiem. Sterowanie sprzętem pozostaje poza zakresem.
- [Ava](https://huggingface.co/spaces/townbox/ava) pozwala przerwać odpowiedź głosem. Stosuje VAD w WASM i model WebGPU z pobraniem ok. 1,6 GB. W Studio przerwanie jest jawne, dostępne także klawiaturą i niezależne od detekcji głosu. Nie pobieramy modelu.

Analiza dokumentacji publicznej, bez uruchamiania tych systemów i bez importu ich postaci, kodu lub nagrań.

## Pomiary

Chromium headless, lokalnie podstawiony dokument HTML. Mediany z trzech przeładowań przed wstrzyknięciem axe-core. FCP wskazuje pierwsze wyświetlenie treści. Sterta JS obejmuje wyłącznie pamięć używaną przez JavaScript tuż po FCP.

| Widok | CPU | FCP | Sterta JS | Animacje na starcie |
|---|---|---:|---:|---:|
| 1366 × 584 | normalny | 64 ms | 3,27 MiB | 2 |
| 1366 × 584 Lite | spowolnienie 4× | 116 ms | 3,11 MiB | 0 |
| 360 × 800 | normalny | 52 ms | 3,27 MiB | 2 |
| 360 × 800 Lite | spowolnienie 4× | 96 ms | 3,11 MiB | 0 |
| 1920 × 1080 | normalny | 88 ms | 3,27 MiB | 2 |

Różne warunki CPU nie pozwalają wyliczyć przyspieszenia. Lite usuwa panoramę i ciągłe animacje, zachowuje statyczne fazy ruchu oraz napisy. Rozmiar zmienia się nieznacznie (150 do 148 KiB) z powodu wspólnej osadzonej czcionki. W pełnym pliku sygnał deviceMemory ≤ 4 lub identyfikator SM-M127 włącza lekki wygląd. Jest też przełącznik ręczny. Wersja Lite wymusza ten wariant. Podstawiona wartość deviceMemory nie ogranicza pamięci fizycznej. Brakuje pomiarów na Samsungu M12 oraz komputerze z 4 GB RAM. Do odbioru sprzętowego pozostają płynność, temperatura i zachowanie po powrocie z tła.

- 5 scen × 2 warianty × 7 rozmiarów (320 × 568, 360 × 800, 390 × 844, 412 × 915, 1366 × 584, 1366 × 768, 1920 × 1080). W 70 próbach bez przewijania poziomego i z widoczną dolną krawędzią przycisku rozmowy. Sprawdzono przerwanie, ciszę, tekst, zamknięcie okna, pauzę i zakończenie.
- 20 skanów Studio i World przy 320 × 568 oraz 1366 × 584 i 20 skanów Coach bez zgłoszeń axe-core. Coach objął 99 prób układu i zespoły 5, 15, 50, 100. Automatyzacja nie potwierdza pełnej zgodności WCAG ani intuicyjności u ludzi.
- studio.json zawiera rozmiar, plik, próbki [FCP ms, sterta B, liczba animacji] i sceny z nadmiarem szerokości, pozycją dołu przycisku względem dolnej krawędzi oraz wynikiem axe (null bez skanu). uklad.json i poranek.json dotyczą Coach.

## Odtworzenie w repozytorium

Z katalogu laboratorium/bring-to-life, po ustawieniu OUT na bezwzględną ścieżkę katalogu wyników i AXE na plik axe.min.js. Wymagane Python, Playwright, Chromium i FFmpeg.

```sh
python build.py "$OUT"
(cd ../coach-experience && python pakuj.py "$OUT/Coach.html" && python proby.py)
python odbior.py "$OUT"
python film.py
```

Galeria wymaga też przed.png z RC XIV i po.png z bieżącego Coach (100 osób, 1366 × 584). Następnie uruchom `python galeria.py "$OUT"`.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
