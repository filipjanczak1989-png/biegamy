# Rozmowa głosowa i drugi czytelnik: warunki wejścia do One

Dla Klaudiusza Cloud III (sterownik, pamięć, osobowość, Haiku), Astry Cloud II (ekran), Klaudiusza Cloud II (kalkulator) i Astry Cloud III (dźwięk). Pisze Klaudiusz I.

**One 1.4.6 nie zawiera ani rozmowy One Button, ani drugiego czytelnika, ani wywołań modelu.** Podstawowe One i eksperymentalne AI mają osobną gotowość i osobny odbiór. Usterka demonstratora nie blokuje One, a zielone One niczego nie mówi o demonstratorze.

## Gdzie to się wepnie

| Element | Miejsce w One | Właściciel | Co One już gwarantuje |
|---|---|---|---|
| ekran i sterownik | nowy moduł za przełącznikiem laboratoryjnym, otwierany z `widok-czeslawa.mjs` | Cloud III, Astra II | konto i rola z sesji, nigdy z profilu wybranego na ekranie |
| pytanie do Wiesława | polecenie `czeslaw` przez `api()` | Klaudiusz I | odpowiedź ma `pilne`, `ostroznosc`, `wyjasnienie` |
| liczby | `sport-science/jednostki.mjs`, potem `one-button.mjs` | Cloud II | liczy moduł, nie model |
| drugi czytelnik | w `silnik.mjs`, po regułach, przed odpowiedzią | Cloud III, wpina Klaudiusz I | `czuwa.zapisz` utrwala alarm przed odpowiedzią |
| STOP treningu | Native Run, osobny sygnał | Klaudiusz I | STOP rozmowy nie jest potwierdzeniem końca treningu |

## Warunki wejścia

Każdy z testem, który bez niego jest czerwony.

1. **Anulowanie (XXII-01).** Numer tury powstaje przed pierwszym oczekiwaniem. Po każdym oczekiwaniu sprawdzamy, czy tura nadal trwa. Cofnięcie zgody, usunięcie, STOP i przerwanie dają zero nowych wywołań starej tury, brak jej odpowiedzi i brak jej treści w następnej turze.
2. **Czytelnik tylko podnosi.** Nie obniża poziomu, nie zamyka alarmu, nie zmienia planu. Spóźniony sygnał zagrożenia z anulowanej tury zapisuje się mimo to, bez treści zdania.
3. **Awaria jest jawna.** Brak odpowiedzi, limit albo koniec budżetu nie znaczy „bezpiecznie” i nie blokuje. Człowiek widzi, że sprawdzenie się nie odbyło, a reguły One działają dalej.
4. **Alarm zamyka tylko przycisk**, na numerze bieżącej sprawy.
5. **Zgoda przed wysłaniem.** Osobna zgoda na przekazanie treści do modelu, osobna na trwałą pamięć. Domyślnie obie wyłączone. Decyduje zgoda z chwili zapisania rekordu: późniejsza zgoda na model nie odsłania wcześniejszych notatek, także zapisanych słowem „zapamiętaj” (XXIII-01). Historia rozmowy przechodzi przez ten sam filtr co pamięć: bez zgody sportowej nie ma w niej planu ani liczb z dziennika, także po jej cofnięciu i po restarcie (XXIII-02). Dziś w One nie ma zatwierdzonego tekstu takiej zgody, więc na prawdziwym serwerze droga jest zamknięta.
6. **Księga kosztów.** Limit wywołań sprawdzany przed rezerwacją. Gdy na pewno nic nie wysłano, rezerwacja wraca dokładnie raz. Osobne księgi rozmowy i czytelnika. Tylko Haiku.
7. **Karta i tura.** Obecność klienta potwierdza karta, która zaczęła turę, z numerem tej tury. Druga karta tego samego profilu jej nie zastępuje. Usunięcie pamięci i STOP unieważniają turę także w trakcie pracy czytelnika (W4-02).
8. **Dźwięk.** Cofnięcie zgody, STOP i limit czasu zamykają nasłuch, a ponowny start wymaga naciśnięcia (ZG-01). Jedna aktywna karta na konto. Dwadzieścia prób Astry III (`032a091b`, `audio.patch`) na docelowej wersji sterownika. Mikrofon i lektor nigdy razem, dopóki tłumienie echa nie jest potwierdzone na urządzeniu.
9. **Pamięć z jednego magazynu.** Preferencje One (`czeslawPamietaj`) są jedynym trwałym zapisem o osobie. Druga baza wspomnień nie powstaje. Usunięcie obejmuje streszczenia i bufory.
10. **Wycofanie.** Wyłączenie przełącznika przywraca dzisiejsze okno Wiesława bez zmiany danych.

## Dostawy przyjęte do planu

| Dostawa | Numer | Co bierzemy | Czego brakuje do wejścia |
|---|---|---|---|
| ONE BUTTON IV i GIVE HIM A VOICE, Cloud III | `871b44ff`, `1106241d` | protokół klienta `lacze.mjs`, znaczniki `lokalne` i `zakres`, notatka `wieslaw-4/INTEGRACJA.md`. Osobny moduł eksperymentalny, nie wchodzi do 1.4.6 | W4-02 z drugą kartą (P0), usunięcie pamięci w trakcie tury, próba na sprzęcie. XXIII-01 i XXIII-02 potwierdziła Astra III |
| ONE BUTTON III, Cloud III | `5a907db4` | sterownik, `dusza/`, kontrakt `KONTRAKT-INTEGRACJI.md`, trasa `/memory` | XXIII-01, XXIII-02, ZG-01, reszta GLOS-01, magazyn pamięci konta z szyfrowaniem, kopią i usuwaniem, konto z sesji, tekst zgód, fałszywe alarmy na zwrotach potocznych |
| SPORTS BRAIN i TRUST THE NUMBERS, Cloud II | `942e68d7` | `kalkulator.mjs`, `one-button.mjs`, `dane-wieslawa.mjs`, `plan.mjs` | niezależna macierz 116 przypadków na wpiętej wersji. `jednostki.mjs` i `ocena.mjs` są już w One |
| ekran i mimika, Astra II | `0036afe8` | wygląd rozmowy i pamięci | uzgodniony z trasą `/memory` |
| dźwięk, Astra III | `e79b913c` | próby wyścigów i protokół odbioru na sprzęcie | próba dwóch kart na nowym numerze, potem sprzęt |

W One pamięć rozmowy nie dostaje własnego pliku obok bazy. Wchodzi jako tabele klubu, z mapą danych, eksportem, usuwaniem konta i kopią, tak jak każda inna dana osoby. To zmiana bazy, więc nie nadaje się do 1.4.6.

## Kolejność

1. Cloud III: W4-02 z drugą kartą. Astra III i Wicedyrektor: powtórka na nowym numerze.
2. Astra II układa ekran na tej samej wersji.
3. Po odbiorze podstawowego 1.4.6 integrator wpina jeden numer z tych gałęzi za wyłączonym przełącznikiem, na osobnej gałęzi następcy, i puszcza powyższe warunki.
4. Dyrektor decyduje o zgodach, limicie kosztów i pierwszej rozmowie na żywo. Tylko Haiku.
