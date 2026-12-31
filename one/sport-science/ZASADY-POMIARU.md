> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `ZASADY-FAIR-PLAY.md`.

# Zasady pomiaru: do wdrożenia

Dyrektor przyjął cztery zasady 31.12.2026. Ten plik jest dla Klaudiusza I. One 1.4.6 jeszcze tak nie liczy i zamrożony produkt zostaje bez zmian. Wzorcem jest `wedlugZasad` w `pomiary.mjs`, dowody są w `SPORTS-BRAIN-4.md`.

## Zasady

1. **Jeden bieg z kilku urządzeń.** Zostaje pomiar pełniejszy, potem z lepszego źródła (urządzenie, GPS telefonu, wpis ręczny), potem najbliższy środkowemu. Osoba widzi oba i może wybrać inny. Kolejność importu nie ma znaczenia.
2. **Maraton.** Trening od pełnych 42 195 m, bez tolerancji. Oficjalny maraton tylko z wyniku zawodów.
3. **Akcje i klasyfikacje.** W jednym czasie liczy się jeden bieg. Pomiar oznaczony przez osobę jako osobny czeka na organizatora i wchodzi do sumy dopiero po jego zgodzie.
4. **Czas.** Rekordy i klasyfikacje według czasu całkowitego. Czas ruchu tylko do tempa spokojnego biegu.

## Co się zmienia w One

| Miejsce | Dziś | Ma być |
|---|---|---|
| `one/dziennik.mjs`, łączenie pomiarów | zostaje pierwszy | zostaje podpowiedziany, z wyborem osoby |
| `one/akcje.mjs` | każdy wpis uznany za osobny | jeden na czas, reszta czeka na organizatora |
| `one/rekordy.mjs` | próg 42 195 m, czas całkowity | bez zmian |

## Przypadki odbioru

| Dane | Wynik |
|---|---|
| zegarek 42 195 m i telefon 42 192 m, w obu kolejnościach | zostaje zegarek, maraton z treningu: tak |
| te same, osoba wybiera telefon | zostaje telefon, maraton: nie |
| zegarek 42 192 m, telefon 42 195 m | zostaje zegarek, maraton: nie |
| zegarek rozładowany na 35 020 m, telefon 42 260 m | zostaje telefon |
| telefon ze skokiem 45 100 m, zegarek 42 240 m | zostaje zegarek |
| trzy urządzenia po 10 km, dwa oznaczone jako osobne | akcja 10 010 m, dwa czekają |
| te same, organizator uznaje jeden | akcja 20 010 m |
| 10 km rano i 8 km wieczorem | akcja 18 000 m, nic nie czeka |

## Dawne dane

**Decyzja Dyrektora z 31.12.2026: „Przelicz także dawne”.** Nowe zasady obejmują też istniejące rekordy i zakończone akcje. Sposób przeliczenia, wzorzec i skutki: `ZASADY-FAIR-PLAY.md` i `SPORTS-BRAIN-5.md`.

**Doprecyzowanie Dyrektora z 31.12.2026.** BiegaMy nie wysyła nagród rzeczowych. Moje wcześniejsze pytania o „wydane nagrody” opierały się na błędnym założeniu i są nieaktualne. Zasady dotyczą tylko kilometrów, duplikatów, rekordów i klasyfikacji.

**Akcja zamknięta:** sporne pomiary nie wchodzą do końcowej sumy, z możliwością odwołania. Wyniki Wirtualnego Biegu Mikołajkowego są nienaruszalne. Każda korekta ma przyczynę, datę i autora, a regulamin akcji ma pierwszeństwo.

**Decyzja Dyrektora z 31.12.2026: „Odznaka zostaje”.**

1. Zdobyte odznaki i medale zostają w gablocie po korekcie treningu.
2. Korekta aktualizuje kilometry, statystyki, rekordy i klasyfikacje.
3. Wspólne kamienie milowe zostają zachowane.
4. Potwierdzone oszustwo wymaga osobnego rozstrzygnięcia organizatora.
5. Zamrożone wyniki Biegu Mikołajkowego są nietknięte.
6. Nie projektujemy nagród rzeczowych, wysyłek ani rekompensat.

Audyt 144 odznak: `ODZNAKI-AUDYT.md`. Nie wprowadza nowych zasad zdobywania.
