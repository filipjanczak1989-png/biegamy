# Janusz V • kontrola wykrywalności

Wersja zamrożona 6b4eec8ca72972918c7e4eca69f34d2aca18863a, produkt 50cdf1ccb0f2f9414a4f47531252896050dcc9ca. Pierwsze uruchomienie controls.py kopiowało tylko folder one. Brakowało modułu supabase/functions/_shared/reguly-treningow.mjs. Test zapisu był INCOMPLETE na każdej kopii. Nie zaliczam awarii importu jako wykrycia. W drugiej serii przywróciłem zależności w otoczeniu katalogu, przy identycznym controls.mjs, sposobie wprowadzenia usterek i progach. Nominowany checkout pozostał czysty.

| Warstwa kopii | Kontrolowana zmiana | Detektor |
|---|---|---|
| lapy.mjs | Współczynnik 999 zamiast 1000 | Tempo inne niż 312 s/km |
| alpha/mobile/szkic.mjs | Pominięcie trzeciego pola przy odczycie | Utrata wartości dystansu |
| widok-kalendarza-zespolu.mjs | Prezentacja celu w miejscu wykonania | 8 km zamiast 5 km |
| alpha/mobile/kontrakt.mjs | Nieutrwalenie sekwencji 12 | Pozostaje 10 |
| serwer.mjs | Odjęcie metra przed przekazaniem zapisu | Odczyt po restarcie 7460 zamiast 7461 m |

Każdy z pięciu błędów wykryła właściwa asercja. W czystej kopii 0 fałszywych alarmów na 5, na pozostałych asercjach kopii z błędem 0 na 20. Kontrola aktualizacji mierzy trwałość sekwencji. Osobną próbą jest pełny przebieg przeglądarkowy.

W 12 kopiach syntetycznej strony kontrolnej wykryto wszystkie oczekiwane zdarzenia. Prawidłowy ciemny motyw nie wywołał alarmu. W próbie zniknięcia treści zgłoszono również utratę fokusu i pusty środek. To efekty jednej usterki. Nie wliczam ich jako kolejnych trafień.

Te proporcje nie są estymacją skuteczności na dowolnym produkcie. W rzeczywistych testach wykryłem fałszywe alarmy Janusza, m.in. dla zaokrąglenia czasu zawodów oraz źle przygotowanej próby o północy. Zmiany ekranu po opóźnionej odpowiedzi mogą wyjść poza czas ochronny 850 ms. Te przypadki wymagają sprawdzenia kolejności działań.

Dowody lokalne w mutations, fullCopies, calibration i diagnostic/provision.py. Żaden moduł kopii z usterką nie jest częścią wydania.

ASTRA CLOUD IV — JANUSZ V, INDEPENDENT QUALITY DIRECTOR.
