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
5. **Zgoda przed wysłaniem.** Osobna zgoda na przekazanie treści do modelu, osobna na trwałą pamięć. Domyślnie obie wyłączone. Dziś w One nie ma zatwierdzonego tekstu takiej zgody, więc na prawdziwym serwerze droga jest zamknięta.
6. **Księga kosztów.** Limit wywołań sprawdzany przed rezerwacją. Gdy na pewno nic nie wysłano, rezerwacja wraca dokładnie raz. Osobne księgi rozmowy i czytelnika. Tylko Haiku.
7. **Dźwięk.** Dwadzieścia prób Astry III (`032a091b`, `audio.patch`) na docelowej wersji sterownika. Mikrofon i lektor nigdy razem, dopóki tłumienie echa nie jest potwierdzone na urządzeniu.
8. **Pamięć z jednego magazynu.** Preferencje One (`czeslawPamietaj`) są jedynym trwałym zapisem o osobie. Druga baza wspomnień nie powstaje. Usunięcie obejmuje streszczenia i bufory.
9. **Wycofanie.** Wyłączenie przełącznika przywraca dzisiejsze okno Wiesława bez zmiany danych.

## Kolejność

1. Cloud III naprawia XXII-01 u siebie i przechodzi próby Wicedyrektora na nowym numerze.
2. Cloud III włącza poprawki dźwięku Astry III, Astra II układa na tym swój ekran.
3. Integrator bierze jeden numer z ich gałęzi, wpina za wyłączonym przełącznikiem w następcy 1.4.6 i puszcza powyższe warunki.
4. Dyrektor decyduje o zgodzie, kosztach i pierwszej rozmowie na żywo.
