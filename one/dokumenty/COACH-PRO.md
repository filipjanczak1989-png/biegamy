# Coach Pro: praca z wieloma zawodnikami

Kod: `zespol-trenera.mjs`, `warsztat.mjs`, `terminy.mjs`, `operacje-planu.mjs`, `teczka.mjs`. Ekrany: „Zespół”, „Poranny przegląd”, „Warsztat planów”, „Plan i wykonanie”, „Rozmowy”.

## Co trener robi w jednym miejscu

| Potrzeba | Jak | Próba |
|---|---|---|
| Znaleźć osobę | Szukanie bez polskich znaków, siedem filtrów naraz, sześć kolejności. Działa na całym zespole, a nie na widocznej stronie | `narzedzia-sportowca.test.mjs` |
| Zobaczyć, kto wymaga uwagi | Sygnały z analizy, brak planu, zaległa odpowiedź, start, przerwa w treningu, brak zgody, ostatni kontakt | jw., `panel-zespolu.test.mjs` |
| Pogrupować | Grupy i „Ulubieni”, widoczne tylko dla tego trenera | jw. |
| Zmienić wiele treningów | Przesunięcie, kopiowanie, objętość w procentach, tempo w sekundach, zamiana rodzaju, usunięcie. Najpierw podgląd z powodami pominięcia, potem zatwierdzenie | `operacje-planu.test.mjs` |
| Cofnąć | Cała operacja jednym ruchem. Zostaje to, co ktoś zmienił później, i dni już rozliczone | jw. |
| Ułożyć plan grupy | Warsztat: szkic, szablony tygodni, wdrożenie po zatwierdzeniu, osobne zmiany dla osoby | `coach-pro.test.mjs` |
| Napisać do kilku osób | Ta sama wiadomość trafia do osobnych rozmów. Nikt nie widzi, kto jeszcze ją dostał | próba `narzedzia` |
| Odpowiadać szybciej | Szablony odpowiedzi, które można poprawić przed wysłaniem | jw. |

Podgląd ma podpis treści. Jeśli plan zmieni się między podglądem a zatwierdzeniem, serwer odmawia i pokazuje nowy podgląd. Nic nie zapisuje się bez decyzji człowieka.

## Skala

Pomiar `node --no-warnings convergence/pomiar-zespolu.mjs`, mediana z pięciu odpowiedzi przez HTTP, dane zmyślone, cztery treningi i dwie jednostki planu na osobę. Dysk i procesor kontenera, a nie serwera docelowego.

| Osób | Zespół | Szukanie | Filtr i kolejność | Poranny przegląd |
|---|---|---|---|---|
| 10 | 16 ms | 14 ms | 14 ms | 13 ms |
| 50 | 46 ms | 43 ms | 45 ms | 47 ms |
| 100 | 80 ms | 78 ms | 114 ms | 92 ms |
| 250 | 208 ms | 200 ms | 204 ms | 205 ms |
| 500 | 422 ms | 398 ms | 426 ms | 447 ms |

Czas rośnie wprost z liczbą osób. Wieloletnie dzienniki nie były mierzone. Serwer obsługuje żądania po kolei, więc pół sekundy przy 500 osobach czekają też inni.

## Granice

- Trener widzi wpisy z okresu obecnej zgody. Po zmianie trenera nowy nie dostaje dawnych planów ani teczki. Zawodnik zachowuje wszystko.
- Dieta, sen, HRV i ból zostają zamknięte na dotychczasowych zasadach.
- **Do decyzji Dyrektora:** notatki trenera nie są widoczne na ekranach zawodnika, w raportach ani u Wiesława, ale trafiają do kopii danych, o którą zawodnik prosi. Zlecenie mówi „niedostępne także przez eksporty”, a obecna treść dokumentów Bety obiecuje kopię. Zmiana wymaga prawnika, więc niczego tu nie ruszałem.
- Godziny pracy trenera, automatyczne wysyłanie szablonów i płatności: nie ma.
