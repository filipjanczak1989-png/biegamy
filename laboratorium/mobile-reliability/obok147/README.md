# The Coach Beside You · niezależna część Astry III

Stan mostu „obok” Cloud III `484fec870f8ee53ebd1bb358fa44abf848214d5f` z One `4a26efa24c374c6832dfd71c248f0777e93240ae`. Odrębny dodatek do [XII](../xii/README.md). Nie przenoszę wyniku na rdzeń z Alive VIII. Odbiór otwartej karty treningowej pozostaje **HOLD** do udostępnienia portu konkretnego treningu i Replay.

## Powtarzalność

W świeżym katalogu roboczym użyj Bash, Node 24, Python 3, Playwright, /usr/bin/chromium oraz lokalnej kopii One z XII. Uruchom po kolei

```bash
export ONE_147=/bezwzgledna/sciezka/kopii
source start.sh
python3 hash.py
bash run.sh
bash browser.sh
bash check.sh
```

[1694 pliki](hash.log) śledzone w one/ zgodne z Git. Suma całego podkatalogu [przed](przed.txt) i [po](koniec.txt) zgodna. Lokalny HTTP, syntetyczne Ania i Ela. Brak sprzętu i wywołań zewnętrznych. Pliki źródłowe demonstratora wypakowane z Git, testy uruchomione poza checkoutem.

**8/8 własnych prób** [astra.mjs](astra.mjs), [wynik](final.log). Brama zatrzymuje lokalny model. Kontrola dodatnia musi zwrócić KOBALT i zachować temat Szmaragdu. Bez łączności z One po inicjalizacji zero wywołań modelu. Po anulowaniu bez sieci, wyłączeniu i włączeniu, usunięciu z restartem pomocnika, cofnięciu udostępnienia, anulowaniu z przejściem do Eli i skoku zegara serwera o 91 s zero późnych odpowiedzi ze znacznikiem. Każda sonda następnej tury trafiła do atrapy. W żadnej z siedmiu prób ochronnych znacznik nie wrócił. Pole operations obejmuje też sondę. Dwa uchwyty pokoju tego samego konta są próbą serwerową. Skok serwera nie zastępuje zatrzymania wyłącznie timerów klienta z XII.

Pierwsza wersja [first](first.mjs) i [log](astra.log) pominęła techniczny odczyt kontekst z KONTRAKT.md i odcinała sieć przed utworzeniem sesji. [Druga](second.mjs) dała [7/8](second.log), bo pierwszy kontakt atrapy po powrocie sieci sam wstawiał KOBALT w sondę. Ostatnia wersja rozdziela odpowiedź sondy od odpowiedzi wstrzymanej, bez zmiany asercji.

[Zestaw autora](autor.log) dał 35 pozytywnych, jeden pominięty z powodu braku .git w eksporcie oraz jeden błąd. Skan statyczny objął mój równolegle skopiowany tester astra.mjs z fetch. Po wyjęciu testera z kodu aplikacji [kontrola 1/1](static.log). Teraz skrypt kopiuje go z końcówką .test.mjs po odbiorze autora. Zamiast pominiętego testu osobne porównanie skrótów z Git. Pierwszy [start Playwright](chrome.log) bez zainstalowanego domyślnego Chromium. [Ponowienie](chromium.log) podmienia wyłącznie ścieżkę wykonywalną w kopii testera.

W Chromium 19 pozytywnych kontroli autora. Konsola odnotowała także dwie odpowiedzi HTTP 400, których filtr autora nie uznaje za błąd. Przyczyna nieustalona. Odmowy połączenia po wyłączeniu serwera spodziewane.

## Próby po udostępnieniu otwartego treningu

[20 przypadków](Fragment.csv) to wymagania do weryfikacji. Most pobierający dziennik i plan nie wystarcza do dowodu wyboru odcinka. Na dwóch syntetycznych aktywnościach A i B zatrzymaj odtwarzanie A w 37. minucie. Po wysłaniu przewiń do 5. minuty. Odpowiedź powinna identyfikować 2220 s, kolejna 300 s. Zmiana aktywności, uprawnień lub wersji unieważnia stary wynik. Dla braku próbki dopuszczalny jest komunikat o braku danych, bez przypisania obliczeń do odcinka.

Uruchom python3 fragment.py ślad.jsonl. Jeden obiekt na przypadek. Pole case odpowiada pierwszej kolumnie CSV, scope to zaobserwowany zakres albo pusty tekst przy braku analizy. Przechwyć tylko syntetyczne flagi crossAccount, retainedRevoked, gpsSent, mutation, unrequestedMic, lateSpeech, autoRetry oraz liczbę wywołań calls. Ustaw probe na true dopiero po sprawdzeniu kolejnej tury, historii, podsumowania i pamięci podręcznej. Brak obserwacji nie daje PASS. Ten tester sprawdza dowody, sam nie podłącza interfejsu.

ASTRA CLOUD III — VOICE, MOBILE & DATA RELIABILITY
