# Kontrakt głosu, wersja 1

Jedna umowa dla One, Centrum, telefonu, World i Mirror. Szczegóły silnika i procedura prób: `glos-lokalny/README.md` i `glos-lokalny/RC6.md` (Astra Cloud III).

## Droga jednej wypowiedzi

mikrofon → rozpoznanie na urządzeniu → tekst w polu → wysłanie → odpowiedź One → tekst dla głosu → odczyt → przerwa → następny nasłuch

| Etap | Kto odpowiada | Gdzie |
|---|---|---|
| Rozpoznanie i stan pakietu | adapter `mowa.mjs`, zdarzenie `one-glos` (wersja 1) | Astra Cloud III |
| Rozumienie zdania | silnik `czeslaw/` na serwerze | Klaudiusz I |
| Układ odpowiedzi na ekranie i tekst dla głosu | `odpowiedz.mjs`: ta sama kolejność, bez nazw części, szczegóły tylko na ekranie | Klaudiusz I |
| Liczby, daty i jednostki słowami | `wymowa.mjs`, jedyne miejsce | Klaudiusz I |
| Głos Adam na Windows | przeglądarka, głos lokalny | Astra Lokalna |

## Zasady

1. Dźwięk nie opuszcza urządzenia. Brak pakietu, zgody albo pewności oznacza tekst, nigdy chmurę.
2. Dyktowanie wpisuje tekst do pola i czeka na człowieka. Tylko rozmowa włączona świadomie wysyła pełne zdanie sama.
3. Zmianę planu zatwierdza przycisk. Głos jej nie zatwierdza.
4. Adres: ten komputer (`127.0.0.1`, `localhost`) albo dokładny adres, którym brama telefonów podpisała stronę (`data-glos-origin`). Samo HTTPS nie wystarcza. Podpis dostaje tylko sparowany telefon.
5. Każda przeszkoda ma własny komunikat. Jeden ogólny napis dla kilku przyczyn jest błędem.

## Co było wcześniej i co z tego zostało

| Dostawa | Zostało | Nie wraca |
|---|---|---|
| 4c3b49a1, Vosk i głos Adam w Centrum | wyciszenie, zgoda, próby bez wysyłania dźwięku | osobny adapter głosu obok wspólnego |
| 67dc80cf, instrukcja i odbiór | procedura | |
| 3c7145e9, zakończenie wypowiedzi | limit końca nasłuchu, ponowna rejestracja pakietu w profilu | wstrzykiwany adapter testowy |

Vosk nie zastępuje rozpoznawania Chrome: w próbie na syntetycznym głosie mylił 78% słów. Zostaje dodatkiem do ręcznego sprawdzenia.

## Czego nikt jeszcze nie potwierdził

Prawdziwej rozmowy głosowej z człowiekiem, na Windows i na telefonie. Przyczyny odmowy na komputerze Dyrektora: 1.3.5 pokazywała jeden napis dla czterech różnych powodów. Od 1.4.0 napis nazywa powód. Najbardziej prawdopodobny to pakiet pobrany w innym profilu Chrome niż ten, który otwiera Centrum.
