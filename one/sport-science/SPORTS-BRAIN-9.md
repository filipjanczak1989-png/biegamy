# Sports Brain IX: odbiór One 1.4.7

Badane: `4a26efa24c374c6832dfd71c248f0777e93240ae`. Następca: `ff9cbce1dd59786f9cfadcd83802fadee67cdf19`. Dane tylko syntetyczne. Nominacji, `main` ani produkcji nie zmieniano.

## Werdykt sportowy

Sumy, tygodnie, miesiące, lata, sezon, rekordy, monotonia, plan, buty, odcinki i przewyższenia liczą się **dobrze**. Słaby punkt to **pomiar sprzeczny**: w 1.4.7 mógł zostać rekordem, dać odznakę i wynik akcji.

| Próba | Wynik na 4a26efa2 |
|---|---|
| Niezależny wzorzec w Pythonie: 75 osób, sezon i 5 lat | 269 678 liczb, 0 różnic |
| Celowe błędy we wzorcu | wykryte 19 z 20; niewykryty „późniejszy rekord przy remisie”, bo w próbie nie było remisu |
| 500 zawodników, 20 zdarzeń, 256 kolejności importu | 1062 zapisy źródłowe, 650 wysiłków, 637 wpisów |
| Droga pomiaru, przypadki kontraktowe | 31 z 31 |
| Katalog odznak | 144: działa 105, bez reguły i ukryte 31, wstrzymane 4, pominięte 2, tylko przeniesione 2 |

Pierwsze przebiegi wzorca: 44 z 90 osób miało różnicę w odznakach. Przyczyna leżała w danych próby (dwa biegi nakładały się w czasie, a One słusznie liczy je jako jeden wysiłek). Dane poprawiono, próg nie. Trzy próby przerwał brak pamięci w moim skrypcie, nie w One.

Z 500 zawodników 15 ma inną liczbę wpisów niż wysiłków:

- 6: telefon nagrał rozgrzewkę, zawody i schłodzenie jednym ciągiem, więc jest jeden wpis na trzy części. To prawda o zapisie, nie błąd.
- 9: wpis z ręki z datą następnego dnia. One nie pyta, bo dni się nie stykają.

## Usterki i łatki

Łatki leżą w `dostawa-ix/` i pasują do `ff9cbce1`. Kolejność: 09, 10, 13, 14, 15, 12, 16. Bez 13 i 14 pozostałe też się nakładają (16 pomiń albo nałóż po 12).

| Nr | Usterka w 1.4.7 | Naprawa |
|---|---|---|
| 08, 11 | plik przypisany do planu dostawał rekord; nie było przycisku potwierdzenia | **zrobił to już integrator** w `ff9cbce1`; moje wersje wycofane |
| 09 | znak „do wyjaśnienia” ginął, gdy nowy pomiar miał te same liczby albo plik wgrano ponownie | znak zostaje |
| 10 | przerwa 40 s w pliku wyłączała porównanie śladu z licznikiem | porównanie pomija samą przerwę |
| 12 | TCX nie był sprawdzany wcale | to samo sprawdzenie co FIT |
| 15 | po zamianie na dłuższy pomiar One nie znało jego pory i przyjmowało drugi raz części tego samego biegu (13,5 km dawało 25,7 km, 4 z 24 kolejności) | One pamięta porę pomiaru |
| 13 | odznaka z niepewnego pomiaru zostaje na zawsze | **przyjęta przez Dyrektora**: odznaka czeka na potwierdzenie |
| 14 | niepewny pomiar liczy się w akcji | **przyjęta przez Dyrektora**: czeka jak drugi pomiar |

Proponowana jedna zasada: *pomiar do wyjaśnienia liczy się w dzienniku i sumach, ale nie tworzy niczego trwałego (rekordu, odznaki, wyniku akcji), dopóki osoba go nie potwierdzi*. Odznaka zdobyta wcześniej zostaje.

Testy łatek na następcy: 35 zaliczonych, 0 błędów w ośmiu plikach. Seria 80 plików na kopii 1.4.7: 76 dobrych; `hosting-kopie` i `convergence-duchy` są czerwone także bez łatek, `privacy-odbior` przekroczył czas (wcześniej z dłuższym limitem przeszedł), `universe-podstawy` padł przez zły katalog i powtórzony przechodzi.

## Własne dostawy w nominacji

| Dostawa | Stan w kodzie i na ekranie |
|---|---|
| Łatki 01–07 | wszystkie przyjęte |
| Wybór pomiaru, zmiana czasu, podróż | działa; One pyta i podpowiada, wybiera osoba |
| 26 odznak okresowych | działa dopiero po włączeniu przez operatora (`przelicz-odznaki.mjs`); wtedy nic nie przepada po miesiącach bez aplikacji |
| Prywatność samopoczucia | 4 odznaki wstrzymane, ich tabele nie są czytane |
| CSV, ponowny import, korekty | działa, z usterkami 09 i 12 |
| Fair Play | częściowo: sprzeczny ślad i zasady Dyrektora są; prędkość, rower i przeliczanie zamkniętych akcji czekają na decyzję |
| Sports Brain (rozmowa, statystyki, lata) | nie ma w 1.4.7; są tylko jednostki, źródło liczby, zasady wysiłku i odznaki okresowe |

Pięć z sześciu odznak działa, bo szósta (`pierwszy_koment`) czyta także słowa z oceny treningu, a to dane z osobną zgodą. Dwie odznaki wrześniowe 2026 wymagają otwarcia aplikacji w terminie.

## Decyzje Dyrektora

Dyrektor przyjął obie 2 stycznia 2027:

1. Łatka 13: odznaka z niepewnego pomiaru czeka na wyjaśnienie. Zdobyta wcześniej zostaje.
2. Łatka 14: wynik akcji z niepewnego pomiaru czeka na wyjaśnienie.

## Powtórzenie

```bash
TZ=Europe/Warsaw ONE=<katalog one> node odbior/zawodnicy-500.mjs wynik.json
```

```bash
TZ=Europe/Warsaw ONE=<katalog one> node odbior/wzorzec-sezonu.mjs sezon.jsonl 75 && python3 -I odbior/wzorzec-sezonu.py sezon.jsonl
```
