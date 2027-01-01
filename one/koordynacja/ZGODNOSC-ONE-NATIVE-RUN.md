# Zgodność One i Native Run

| | One 1.4.7 | One 1.4.8 |
|---|---|---|
| Numer | `4a26efa24c374c6832dfd71c248f0777e93240ae` | `986074e320be967f803512fb0b6ddd200b6694f2` |
| Native Run 0.3-lab, `9ff22dfc83342cc5f27809fb4989ec464fb867cd` | zgodne: plik z podsumowaniem | zgodne |
| Native Run 0.4-lab, `d75030df1a11b1eead0da2c422651236a174d4a6`, plik „Bez trasy” | zgodne, ten sam format `biegamy-podsumowanie` | zgodne |
| Native Run 0.4-lab, plik „Z trasą” | **nie**: One 1.4.7 odmówi pliku | zgodne, format `biegamy-trening` |
| Gdzie wczytać | „Moje konto” → „Telefon” | „Dziennik” → „Wczytaj plik treningu” albo jak w 1.4.7 |
| Łączenie kodem | wyłączone: aplikacja nie ma internetu | bez zmian |

Identyfikator aplikacji: `run.biegamy.bieg.lab`, w obu wydaniach ten sam. 0.4-lab aktualizuje 0.3-lab, gdy obie podpisze ten sam klucz. Uprawnienia: dokładna i przybliżona lokalizacja, usługa pierwszoplanowa, powiadomienia, blokada uśpienia. Brak internetu, mikrofonu i lokalizacji w tle.

## Ostatnia wspólna próba

`native-run/zgodnosc/plik-one.test.mjs`: plik z telefonu → zapis, analiza, plan, ponowne wczytanie, poprawka dystansu, usunięcie. Na emulatorze ta sama droga z plikiem zapisanym przez aplikację.

## Zatrzymany pierwszy pomiar

| | Przed, kod nominacji `9ff22dfc` | Po, 0.4-lab |
|---|---|---|
| Android zamyka proces ekranu razem z Usługami Google Play | pomiar staje | pomiar biegnie, ekran wraca po otwarciu |
| Układ kluczy odmawia zaraz po starcie | pomiar staje po dwóch wpisach | pomiar biegnie |
| Ekran bez sygnału GPS | „Szukam GPS” | „Szukam GPS” albo „Lokalizacja w telefonie jest wyłączona” |
| Ekran przy zawieszonym pomiarze | wyglądał jak zwykły trening | „Pomiar nie odpowiada od … s” |

Dowód „przed”: Actions 53123362902, 24 z 27. Dowód „po”: Actions 53152040800, pięć z pięciu zadań: odbiór 30 z 30, pomiar 29 z 29, aktualizacja 20 z 20. Niepodpisana paczka ma SHA-256 `b8e26df28d9a62f053aeb89279c7349aced405d1bba7f323a8b0a9619ee76823`. To emulator. Prawdziwego telefonu nikt nie sprawdził, a pracy z wygaszonym ekranem w kieszeni nie ogłaszam.

Pierwsze nieudane przebiegi nowej wersji zostają w historii: 53123359713, 53124719315, 53128778663, 53130657979, 53132988056, 53138966520 i 53144382844. Sześć z nich zatrzymała próba albo Usługi Google Play. W siódmym ekran otwarty w trakcie pomiaru raz nie pokazał treningu w 20 sekund, choć pomiar biegł. Przyczyny nie znam. Dołożona próba otwiera ekran cztery razy i przeszła. Na prawdziwym telefonie trzeba na to patrzeć.
