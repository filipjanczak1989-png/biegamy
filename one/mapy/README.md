# Mapy i dane sportowe (`one/mapy/`)

Niezależny moduł: interaktywna mapa jednego treningu, wspólna podstawa danych do analizy, prywatność tras i kontrakty pod przyszłe karty, prezentacje i Replay. Baza integratora: `277c9c2f51330092a27adbdbd421142354cfafcf` (`codex/native-run-integration`). Gałąź: `claude-cloud/maps-and-sports-intelligence`.

Wszystko działa w przeglądarce, na danych zmyślonych. Moduł niczego nie pobiera, nie wysyła i nie zapisuje. Nie zmienia żadnego pliku poza `one/mapy/`.

## Pliki

| Plik | Co robi | Ekran |
| --- | --- | --- |
| `zrodla.mjs` | FIT, GPX, TCX, strumienie Intervals.icu i dziennik native-run-v1 do jednej postaci (`przebieg.mjs`) | nie |
| `analiza.mjs` | miary ze źródłem, jednostką i kompletnością; luki położenia; tempo na płaskim; strefy tętna; plan a wykonanie; porównanie treningów | nie |
| `geometria.mjs` | rzut, odcinki ciągłe, upraszczanie, znaczniki kilometrów, klasy barw | nie |
| `prywatnosc.mjs` | strefy prywatne, udostępnienie, miniatura, eksport GPX | nie |
| `kontrakty.mjs` | scena, klatka, karta sportowa, prezentacja, opis animacji | nie |
| `mapa.mjs`, `mapa.css` | mapa na płótnie: przybliżanie, przesuwanie, barwienie, zaznaczenie, luki, postoje, motyw jasny i ciemny | tak |
| `trasy-probne.mjs`, `scenariusze.mjs` | zmyślone trasy i 12 scenariuszy odbiorczych | nie |
| `demo/` | demonstrator z własnym serwerem | tak |
| `mapy.test.mjs` | 17 testów | |
| `odbior/kalkulator.py` | niezależny kalkulator w Pythonie | |
| `odbior/przegladarka.mjs` | odbiór w Chromium i galeria | |
| `galeria/` | `przed/` (16 zrzutów pierwszej dostawy), `po/`, `style/`, plansze przed/po | |

## Uruchomienie

```bash
node one/mapy/demo/serwer.mjs 4780
```

Potem `http://127.0.0.1:4780/`. Parametry adresu: `s` (scenariusz), `barwa` (`jednolita`, `tempo`, `tetno`, `wysokosc`, `nachylenie`), `widok` (`wlasciciel`, `inni`), `motyw=jasny`, `km`, `t`, `podklad=probny`.

```bash
node --test one/mapy/mapy.test.mjs
```

```bash
node one/mapy/odbior/przegladarka.mjs /tmp/galeria
```

## Zasady, których moduł pilnuje

- **Nie liczy drugi raz.** Czytniki plików, średnie, kilometry, najlepsze odcinki i interwały pochodzą z `przebieg.mjs` i `interwaly.mjs`. Dystans natywnego biegu liczy silnik `native-run/wzorzec/silnik.mjs`.
- **Brak to nie zero.** Każda miara: `{wartosc, jednostka, zrodlo, kompletnosc:{stan, pokrycie, powod}}`. Bez pomiaru `wartosc` jest `null`, a `stan` to `brak`.
- **Luka to nie postój i nie kreska.** Mapa rysuje lukę linią przerywaną, tabela podaje jej rodzaj: `brak położenia`, `brak zapisu`, `przeskok`.
- **Trasa jest prywatna.** `doUdostepnienia` bez `zgoda:true` nie oddaje ani jednego punktu.
- **Bez dostawców.** Mapa nie ma podkładu, dopóki ktoś nie poda go z zewnątrz. Rysuje siatkę metryczną i podziałkę.

## Miary

| Miara | Jednostka | Skąd |
| --- | --- | --- |
| dystans | m | licznik urządzenia, ślad GPS albo silnik Native Run |
| czas całkowity, czas ruchu | s | zapis; stoper i brak ruchu (0,5 m/s przez 10 s) |
| tempo w ruchu, tempo z postojami | s/km | dystans i czas |
| tempo na płaskim | s/km | model Minettiego (2002), nachylenie z odcinka co najmniej 40 m, ucięte do ±30% |
| tętno średnie i najwyższe, kadencja | ud./min, kroki/min | zapis, średnia ważona czasem |
| podejścia, zejścia, wysokość | m | suma zmian od 2 m |
| ślad GPS | % czasu | udział czasu ze znanym położeniem |

Do tego: kilometry z tempem na płaskim, okrążenia, powtórzenia, postoje z miejscem, luki, strefy tętna (granice od osoby), najlepsze odcinki (400 m do maratonu), plan natywnego biegu a wykonanie, porównanie dwóch treningów.

## Odbiór

Stan przy przekazaniu, wszystko na danych zmyślonych:

- `mapy.test.mjs`: 17 z 17. Dwanaście scenariuszy (spacer 2 km, bieg 10 km, stadion 400 m, 6 × 800 m, półmaraton, maraton, trasa górska, nawroty i pętle, utrata GPS, postoje, aktywność bez GPS, 100 km) przez pięć źródeł, do tego prywatność, kontrakty, serwer.
- Kalkulator w Pythonie (`odbior/kalkulator.py`) na ośmiu scenariuszach: dystans do 0,05%, czas ruchu do 6 s, każdy kilometr do 1,5 s, podejścia do 1%, tętno do 0,6 ud./min, najszybszy kilometr do 1 s.
- Przeglądarka (`odbior/przegladarka.mjs`): 89 z 89. Wszystkie scenariusze na 1440 px i 390 px w obu motywach, bez błędów konsoli, bez naruszeń polityki treści i bez żadnego połączenia poza serwer demonstratora.
- Wydajność: 100 km i 36 tys. próbek: analiza 0,33 s, geometria z trzema poziomami uproszczenia 37 ms, na ekran idzie 105–427 punktów; przerysowanie po zmianie przybliżenia mieści się w dwóch klatkach (33 ms). Maraton, 12,9 tys. próbek: analiza 0,18 s.
- Regresja One (`one/**/*.test.mjs`) na bazie i na gałęzi: te same nazwy niepowodzeń, zero nowych.

Granice i rzeczy niesprawdzone: `PROBLEMY.md`.

Dokumenty: `ROZPOZNANIE.md` (macierz, stare BiegaMy a One, biblioteki i źródła map), `INTEGRACJA.md` (dla Klaudiusza I), `PROBLEMY.md` (nierozwiązane).

## Dogrywka: podkład online i styl BiegaMy Map Signature

Decyzja Dyrektora: podkład OpenFreeMap przez MapLibre, dwa tryby, domyślnie prywatny.

| Wariant | Co widać | Połączenia |
|---|---|---|
| Prywatna (domyślna) | sama trasa na siatce | żadne; biblioteka map nie jest nawet pobierana |
| BiegaMy Night | grafit, ciemnoszare drogi, stonowana zieleń, głęboki niebieski wód, jasne nazwy ulic | kafle i fonty od dostawcy, po zgodzie |
| BiegaMy Day | jasne naturalne tło, wyraźne drogi i ścieżki, ciemny obrys trasy | jak wyżej |
| BiegaMy Minimal | tylko geometria terenu, bez etykiet; do kart i prezentacji | jak wyżej, bez fontów |

Nowe pliki: `podklad.mjs` (style, zgoda, tło MapLibre, przełącznik), `podklad/openfreemap.json` (jedyny plik z adresem dostawcy),
`package.json` (MapLibre GL 5.24.0, BSD-3; `npm ci` w `one/mapy`), `odbior/galeria-stylow.mjs`, `odbior/szum-gpx.mjs`, `propozycje/`.

Trasa: adaptacyjna grubość 3,4–7 px, jasna poświata i ciemny obrys, strzałki kierunku, start i meta, kilometry, okrążenia, postoje,
kolor według tempa, tętna, wysokości, nachylenia albo odcinków (praca i przerwa), legenda z jednostkami, luki GPS przerywane.
Skale są jednobarwne od jasnego do ciemnego (nachylenie: dwie barwy z szarym środkiem), więc czyta je też osoba nierozróżniająca kolorów;
odcinki pracy różnią się od przerw także grubością i kolejnością rysowania.

Sterowanie: dotknięcie trasy pokazuje dane miejsca (przy wielu przejściach kolejne dotknięcia przechodzą po nich), wykres i mapa wskazują to samo
w obie strony, pełny ekran (przycisk, `f`, Escape), powrót do całej trasy, warstwy, uszczypnięcie, podwójne dotknięcie, bezwład. Na dotyku
przyciski są na dole, w zasięgu kciuka. Wybrany styl i widok wracają po powrocie do treningu (`pamiec`, `klucz`).

Galeria: `galeria/style/` (osiem scen × cztery warianty, komputer i telefon, prawdziwe kafle pobrane w chwili zrzutu),
`galeria/przed/` i `galeria/po/` oraz plansze `galeria/przed-po-*.png`. Raport: `PRYWATNOSC-WYDAJNOSC.md`. Szum GPX: `propozycje/SZUM-GPX.md`.

## Laboratorium: The Science of Running

`one/sport-science/` korzysta z tej samej miary kompletności co `analiza.mjs` (`miara`) i przyjmuje podział treningu oraz okrążenia z otwartego pliku jako `pomiary` i `odcinki`. Opis: `one/sport-science/INTEGRACJA.md`.

## Laboratorium: mapy offline (RC XVI)

Regiony PMTiles w magazynie urządzenia, te same style Night, Day i Minimal, bez żadnego połączenia. Moduł `offline.mjs`, laboratorium i pomiary: `offline/README.md`.
