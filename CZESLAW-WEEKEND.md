# Czesław | podsumowanie weekendu

Oba PR-y czekają na przegląd. Zawierają wyłącznie nowe pliki. Stanowisko i produkcja działają bez tych zmian.

## Co powstało

**[PR #7 | Czesław Next](https://github.com/filipjanczak1989-png/biegamy/pull/7)**

- **Vision** lokalnie analizuje obraz bez nagrywania i wysyłania. Rozpoznaje fazy ruchu, strony i przerwy. W 8 ćwiczeniach liczy powtórzenia, w 3 mierzy czas utrzymania pozycji.
- **Run i Race** symulują GPS, tętno, strefy, siedem rodzajów treningu i zawody od 5 do 100 km. Liczą międzyczasy i prognozę wyniku. Przypomnienia o jedzeniu i piciu wynikają z zatwierdzonego planu.
- **Robot** symuluje cztery gesty ramion. Audyt, wspólna architektura i zasady pamięci są opisane w dokumentacji. Nie uruchomiono zapisu danych uczestników.

**[PR #8 | Ćwiczenia w ruchu](https://github.com/filipjanczak1989-png/biegamy/pull/8)**

Galeria `cwiczenia-animacje-demo.html` pokazuje wszystkie 16 ćwiczeń. Ilustracje można powiększyć i zatrzymać. Przy ograniczonym ruchu pokazują statyczną pozycję. Mają służyć do czasu przygotowania nagrań.

## Co potwierdziły testy

| Zakres | Zaliczone testy | Wykryte celowo wprowadzone błędy (mutacje) |
|---|---:|---:|
| #7 Czesław i zgody, w tym 119 testów Next | 384/384 | 93/93 (60 + 33) |
| #8 Galeria i wcześniejsze testy 622 oraz 622b | 39/39 | 11/11 |

Zakresy częściowo się pokrywają. Nie uruchomiono pełnego zestawu aplikacji. Parser odczytał 32/32 warianty SVG. Klatki obejrzano poza przeglądarką.

## Czego nie sprawdzono ręcznie

- **Przeglądarka i kamera.** Nie uruchamiano przeglądarki podczas pracy łańcucha zespołu. Do sprawdzenia pozostają płynność, czytelność z 3 metrów, tryb offline, rzeczywiste liczenie ruchów i wyłączenie kamery po Stop. Przyczyna szarego obrazu z kłódką nadal jest nieznana.
- **Sprzęt.** Brak pomiarów wydajności na docelowym PC i Chromebooku oraz prób na telefonie z GPS, pulsometrem i wygaszonym ekranem. Nie testowano fizycznego robota.

## Decyzje dla właściciela i CC

1. Czy przyjąć kolejność prac od oceny ilustracji przez trenera, przez pilotaż galerii na stanowisku, po osobny test Vision i dopiero potem integrację kamery?
2. Czy w `czeslaw-demo.html` zastąpić najpierw 10 pojedynczych zdjęć, czy także 6 sekwencji klatek? Kiedy wracać do obecnych obrazów?
3. Które ćwiczenia dopuścić do pilotażu Vision? Jakie błędy liczenia i opóźnienie są akceptowalne? Czy pozostawić ręczne liczenie jako opcję?
4. Czy kolejnym etapem Run będzie próba na Androidzie? Które preferencje wolno zapamiętać, na jak długo i jak użytkownik cofnie zgodę?
