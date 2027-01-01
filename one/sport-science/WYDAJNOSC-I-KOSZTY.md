# Wydajność i koszty

Zmierzone na komputerze z 4 rdzeniami, Node 24. Telefon będzie wolniejszy. Nie mierzyłem go. Polecenie: `node one/sport-science/egzamin/wydajnosc-biegu.mjs`.

## Zmierzone

| Bieg | Próbek | Odczyt pliku | Analiza |
|---|---|---|---|
| 5 km | 1 802 | 20 ms | 15 ms |
| 10 km | 3 601 | 25 ms | 25 ms |
| półmaraton | 7 596 | 41 ms | 55 ms |
| maraton | 15 190 | 96 ms | 126 ms |
| ultra 83 km | 29 986 | 193 ms | 302 ms |

| Co jeszcze | Wynik |
|---|---|
| pięć lat dziennika, 780 wpisów | 25 ms |
| jedno pytanie, gdy raport jest gotowy | 0,13 ms |
| kontrola odpowiedzi modelu | 0,4 ms |
| 22 pytania z rzędu | 3 liczenia, 19 z pamięci |

| Osób, jedna po drugiej | Czas | Pamięć na skróty |
|---|---|---|
| 1 | 0,02 s | — |
| 10 | 0,3 s | 1 MB |
| 100 | 4,9 s | 7 MB |
| 500 | 25 s | 32 MB |

W One liczy przeglądarka każdej osoby. Serwer podaje tylko 15 małych plików, więc 500 osób nie obciąża go analizą.

## Koszt

Analiza, odpowiedzi, mapa i powtórka: **0 USD**, bez sieci.

Wiesław z modelem jest dodatkiem. Tu są tylko liczby do przemnożenia przez cenę z umowy. **To prognoza, a nie pomiar.** Płatnego modelu nie uruchamiałem.

| Poziom | Wejście na pytanie (środek / najwięcej) | 500 osób po 3 pytania dziennie, 30 dni |
|---|---|---|
| szybki | 212 / 498 tokenów | 9,5 mln tokenów |
| standardowy | 502 / 773 | 22,6 mln |
| pogłębiony | 1845 / 2253 | 83 mln |

Do tego dochodzi stałe polecenie Wiesława i odpowiedź modelu. Ich rozmiar należy do Cloud III. Rozmiar pakietu to szacunek: znaki podzielone przez 2,2.

Oszczędność: najpierw odpowiedź bez modelu. Model ma sens dopiero przy prośbie o dłuższą rozmowę.
