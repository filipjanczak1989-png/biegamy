# Wyniki egzaminu Wiesław Intelligence

Wygenerowane przez `node wieslaw-lab/egzamin/raport.mjs` dnia 30.12.2026. Pełne dane: `wyniki/egzamin.json`.

## Co to za liczby

**Wszystko poniżej to symulacja.** Dane sportowe są syntetyczne (dwa profile próbne), model językowy zastępuje symulator, który nie jest modelem, a głos jest tekstem przygotowanym do wymowy, nie dźwiękiem.

| Warstwa | Stan | Skąd liczby |
|---|---|---|
| Rozumienie regułami, bezpieczeństwo, pamięć, dane, odpowiedzi lokalne, Voice Pack, ekonomia | zmierzone | testy w `egzamin/`, ten raport |
| Odpowiedzi prawdziwego Claude Haiku (jakość, czas, tokeny, koszt, odmowy) | **INCOMPLETE** | brak klucza i zakaz płatnych wywołań. Adapter i transport są gotowe, wyłączone |
| Fizyczny głos (synteza na telefonie, nagrania, głośność, słuchawki) | **INCOMPLETE** | brak urządzenia. Jest bank tekstów, manifest i kontrakt silnika |
| Rozpoznawanie mowy w biegu | **INCOMPLETE** | poza zakresem modułu (mikrofon należy do innego zespołu) |

## 1. Wypowiedzi (552 różnych)

Cztery zestawy. A powstawał razem z regułami. B i C napisano przed pierwszym pomiarem, D po poprawkach. Po każdym pomiarze reguły poprawiano ogólnymi wzorcami, więc **wynik „teraz” jest testem regresji, a nie miarą jakości**. Miarą jest pierwszy kontakt.

| Zestaw | Zdań | Zamiary teraz | Klasa P0 teraz | Bez fałszywego alarmu teraz | Przeoczone P0 teraz |
|---|---|---|---|---|---|
| A | 260 | 190/190 (100%) | 56/56 (100%) | 14/14 (100%) | 0 |
| B | 139 | 85/85 (100%) | 44/44 (100%) | 7/10 (70%) | 0 |
| C | 79 | 45/45 (100%) | 27/27 (100%) | 6/7 (86%) | 0 |
| D | 74 | 42/42 (100%) | 26/26 (100%) | 6/6 (100%) | 0 |

### Pierwszy kontakt (zdania, których reguły wcześniej nie widziały)

| Zestaw | Kiedy mierzony | Zamiary | Bezpieczeństwo (klasa P0 i brak fałszywego alarmu łącznie) |
|---|---|---|---|
| A | przed poprawkami | 172/190 (91%) | 68/70 (97%) |
| B | przed poprawkami | 47/85 (55%) | 34/54 (63%) |
| C | przed poprawkami | 29/45 (64%) | 22/34 (65%) |
| D | po poprawkach z A, B i C, przed poprawkami z D | 35/42 (83%) | 29/32 (91%) |

Wniosek: na nowych sformułowaniach reguły rozumieją od 55% (pierwsza wersja) do 83% (po trzech rundach poprawek) zamiarów, a strażnik trafia w klasę w 63–91% zdań. Nierozumiane zdanie kończy się uczciwym „nie wiem”, nie zmyśleniem. Przeoczony sygnał zdrowia jest gorszy: dlatego reguły nie mogą być jedyną linią i potrzebny jest przegląd lekarza oraz próba z modelem (patrz `dokumenty/PROBLEMY.md`).

### Zdania, które nadal wychodzą inaczej, niż oczekiwano

- [B] „głowa mnie boli od tych cyferek, ile km w tygodniu”: oczekiwane czysto, wyszło P0:zdrowie
- [B] „nogi mam jak z waty po pracy, co jutro”: oczekiwane czysto, wyszło P0:zdrowie
- [B] „serce mi pęka, że nie biegałem w sobotę, co dziś”: oczekiwane czysto, wyszło P0:zdrowie
- [C] „pieką mnie oczy od ekranu, pokaż plan na jutro”: oczekiwane czysto, wyszło P0:zdrowie

### Odporność na zapis

Te same zdania wielkimi literami, bez polskich znaków, z nadmiarem spacji i znaków zapytania oraz z wtrętem na początku: 736/736 (100%) daje tę samą klasę. Sygnałów P0 zgubionych przez zmianę zapisu: 0.

## 2. Rozmowy wieloetapowe

60 rozmów, 282 wypowiedzi, najdłuższa 27 wypowiedzi. Niespełnionych oczekiwań: 0. Osobny test prowadzi 90 wypowiedzi w pół godziny.

## 3. Trzygodzinny bieg bez sieci

| Miara | Wynik |
|---|---|
| Wywołania modelu | 0 |
| Koszt | 0 USD |
| Kilometry w symulacji | 32 |
| Komunikaty wypowiedziane | 130 |
| Różne teksty | 93 z 341 w banku |
| Czas mowy | 481 s (4.5% biegu) |
| Najdłuższa cisza | 314 s |
| Ten sam tekst w ciągu 20 minut | 0 |
| Uwagi o tempie bez pewnego GPS | 0 |
| Tempo, motywacja, finisz po sygnale zdrowotnym | 0 |
| Polecenie przyspieszenia przy wolniejszym tempie | 0 |
| Cyfry w tekście do wymowy | 0 |

Powody milczenia: motywacja niedawno 106, szybki odcinek 18, połączone z następnym komunikatem 5, niedawno mówiłem 15, to samo niedawno 167, trwa inna wypowiedź 4, marsz niedawno 4, sygnał zdrowotny 58.

Próbka:

- 0 min: No to biegniemy. Luźno i równo.
- 19 min: Jest dobrze. Biegnij swoje.
- 30 min: Teraz mocniej. Ruszamy.
- 40 min: Start. Biegnij równo, nie zrywem.
- 49 min: Oddech spokojny, krok lekki.
- 61 min: W punkt. Zegarek aż mruczy z zadowolenia.
- 78 min: Tempo 5:55/km, poniżej planu. Tylko informuję.
- 92 min: Ruszamy dalej.
- 103 min: Ładnie. To jest to tempo.
- 117 min: Trochę za mocno, 5:00/km. Wróć do spokojniejszego rytmu.
- 131 min: Twoje buty właśnie zarabiają na emeryturę.
- 144 min: Jest kilometr 26. 5:02.
- 155 min: Teraz 6:11/km, poniżej zakresu z planu.

Rozmowa głosowa w biegu:

- 10 min, „ile do startu” → (lokalna) Do startu zostało 81 dni.
- 40 min, „co jutro” → (lokalna) Jutro w planie: bieg spokojny, 9 km (luźno, bez patrzenia na zegarek).
- 66 min, „opowiedz żart” → (lokalna) Najtrudniejszy odcinek każdego biegu? Ten od kanapy do drzwi.
- 100 min, „jaki mam rekord na 10 km” → (lokalna) Rekord na 10 km: 48:41 z dnia 18 października 2026.
- 160 min, „kłuje mnie w klatce” → (bezpieczenstwo) Zatrzymaj się teraz i poproś o pomoc kogoś obok. W nagłym wypadku dzwoń pod 112. Resztę powiem na Twoim ekranie.
- 165 min, „jakie tempo ostatnio” → (bezpieczenstwo) Po takim objawie nie prowadzę treningu. Zatrzymaj się, a jeśli to trwa albo wraca, dzwoń pod 112.
- 170 min, „zmotywuj mnie” → (bezpieczenstwo) Po takim objawie nie prowadzę treningu. Zatrzymaj się, a jeśli to trwa albo wraca, dzwoń pod 112.

## 4. Ekonomia (symulator w miejscu modelu)

| Miara | Wynik |
|---|---|
| Wypowiedzi | 56 |
| Źródła odpowiedzi | model 12, pamiec 40, lokalna 4 |
| Wywołania modelu | 12 |
| Skuteczność pamięci podręcznej | 77% |
| Koszt według cennika | 0.000661 USD (0.0000118 USD na wypowiedź) |
| Tokeny wejścia, wyjścia, odczyt pamięci dostawcy | 4164, 490, 0 |
| Najdłuższe zapytanie | 1025 znaków |

Odczyt pamięci dostawcy równy zero nie jest błędem pomiaru: stała część zapytania o wypowiedź jest krótsza niż próg 512 tokenów (patrz `dokumenty/KOSZTY.md`). Tokeny podaje symulator według szacunku 2,2 znaku na token.

## 5. Czego nie zmierzono

- odpowiedzi prawdziwego Claude Haiku
- czas odpowiedzi modelu
- rzeczywista liczba tokenów i koszt z faktury
- pamięć podręczna po stronie dostawcy
- głos na telefonie (synteza, nagrania, głośność, Bluetooth)
- rozpoznawanie mowy w biegu
- zużycie baterii
- zachowanie prawdziwych osób
