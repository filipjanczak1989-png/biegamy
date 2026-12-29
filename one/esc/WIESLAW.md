# Kontrakt danych o tempie dla Wiesława (wersja 2)

Moduł `one/kontrakt-wieslawa.mjs`, funkcja `daneOTempie({wpisy,dzis})`. Wejście to aktywne wpisy dziennika jednej osoby (tak jak zwraca je polecenie `treningi`)
i dzisiejszy dzień. Wyjście to same liczby z nazwaną podstawą. Moduł nie ma modelu językowego, dialogu, głosu, interfejsu ani wywołań sieciowych.
Nie jest podłączony do `czeslaw/` (pliki zamknięte): podłączenie należy do Klaudiusza I.

## Kształt

```
{wersja:2, dzis,
 okresy:{ostatnie7dni, biezacyTydzien, poprzedniTydzien, ostatnie30dni, poprzednie30dni},   // każdy: {od, do, treningow, ...pomiarTempa}
 miesiacDoMiesiaca:{calkowite, wRuchu},          // ostatnie 30 dni wobec 30 dni wcześniejszych
 udzialWAnalizie:{<okres>:{biegow, wTempie, bezDystansu, bezCzasu, odrzucone, wszystkie}},
 roznicaOdZegarka:{<okres>:[{kod, ...liczby}]}}
```

`pomiarTempa` (z `one/rodzaje.mjs`, ten sam obiekt niosą `profil.pomiarSpokojnych`, `trendy.okresy[].pomiarSpokojnych` i `raportOkresu.okres.pomiar`):

| Pole | Znaczenie |
|---|---|
| `biegow` | wszystkie biegi w zbiorze, także te bez dystansu albo czasu |
| `calkowite {biegow, metry, sekundy, tempo}` | tempo z czasu całkowitego: biegi z dystansem i czasem |
| `wRuchu {biegow, metry, sekundy, sekundyCalkowite, tempo}` | tempo w ruchu: tylko biegi z pomiarem czasu ruchu, na ich własnym dystansie |
| `postoje {stan, biegow, sekundy, zPomiarem, bezPomiaru}` | czas całkowity minus czas ruchu biegów z pomiarem; `stan` mówi, co wolno z tego wyczytać (niżej); bez pomiaru `sekundy` to `null` |
| `zastepcze {biegow, metry, sekundy, tempo, podstawa}` | dotychczasowe tempo One (ruch tam, gdzie zmierzony, reszta z czasu całkowitego); `podstawa`: `ruch`, `calosc`, `mieszana` albo `null` |
| `bezPomiaruRuchu {biegow, metry}` | biegi bez pomiaru czasu ruchu |
| `kompletnosc {biegowZPomiarem, biegow, metryZPomiarem, metry, pelna}` | ile biegów i metrów ma pomiar |
| `pominiete {bezDystansu, bezCzasu}` | biegi poza tempem |
| `odrzucone {ile, pola{dystans, czas, ruch}}` | biegi z polem odrzuconym przez walidację |

Tempo jest w całych sekundach na kilometr, zaokrąglone raz, z sum. `null` znaczy „nie ma z czego policzyć” i nigdy nie jest zerem.
Porównanie okresów rozstrzyga iloczyn sum, więc 4:59,6 wobec 5:00,4 to „szybciej”, choć oba zaokrąglają się do 5:00. Iloczyn jest dokładny (całkowite setne sekundy i milimetry), więc równe tempa na różnych dystansach dają zawsze „bez zmiany”. Pole `widoczna` mówi, czy różnicę widać po zaokrągleniu do sekundy; przy `widoczna:false` nie należy ogłaszać poprawy ani pogorszenia.

## Pytania i pola

| Pytanie | Pola |
|---|---|
| Średnie tempo z ostatniego tygodnia | `okresy.ostatnie7dni.calkowite` (albo `poprzedniTydzien` dla tygodnia kalendarzowego), obok `wRuchu` i `kompletnosc` |
| Czas faktycznie w ruchu | `wRuchu.sekundy`, `wRuchu.biegow`, `bezPomiaruRuchu` |
| Czas stracony na postojach | `postoje`, `bezPomiaruRuchu.biegow` |
| Tempo bez postojów | `wRuchu.tempo`, `wRuchu.metry`, `kompletnosc` |
| Czy szybciej niż miesiąc temu | `miesiacDoMiesiaca.calkowite.kierunek`, `miesiacDoMiesiaca.wRuchu`, `pelnyPomiar` |
| Ile kilometrów ma pełny pomiar ruchu | `kompletnosc.metryZPomiarem`, `kompletnosc.metry` |
| Czy wszystkie treningi weszły do analizy | `udzialWAnalizie.<okres>` |
| Dlaczego tempo różni się od zegarka | `roznicaOdZegarka.<okres>` |

## Wzorcowe odpowiedzi

Dane przykładu (dziś 23.12.2026): trzy biegi po 10 km w 55:00 (dwa z ruchem 50:00, trzeci bez pomiaru), bieg 30 min bez dystansu, rower,
a miesiąc wcześniej 10 km w 56:40 (ruch 55:50) i 8 km w 46:40 bez pomiaru. Zdania składa `one/esc/wieslaw-wzorce.mjs` wyłącznie z pól kontraktu.

| Nr | Pytanie | Wzorcowa odpowiedź |
|---|---|---|
| 1 | Jakie było moje średnie tempo w ostatnim tygodniu? | Ostatnie 7 dni: średnie tempo całkowite, z postojami, 5:30/km z 3 biegów, 30 km w 2:45:00. W ruchu 5:00/km. Pomiar czasu ruchu mają 2 z 3 biegów (20 km z 30 km). |
| 2 | Ile czasu byłem faktycznie w ruchu? | W ruchu 1:40:00 w 2 biegach z pomiarem. Biegi bez pomiaru (1, 10 km) nie wchodzą do tej sumy. |
| 3 | Ile czasu straciłem na postojach? | Na 2 z 3 treningów zarejestrowano 10 minut postojów. Dla jednego brakuje pomiaru. |
| 4 | Jakie było moje tempo bez postojów? | Tempo w ruchu: 5:00/km z 20 km. Pomiar czasu ruchu mają 2 z 3 biegów (20 km z 30 km). |
| 5 | Czy jestem szybszy niż miesiąc temu? | Tak. Tempo całkowite z ostatnich 30 dni: 5:30/km teraz wobec 5:44/km wcześniej (3 biegi i 2 biegi). W ruchu: 5:00/km teraz wobec 5:35/km wcześniej (2 biegi i 1 bieg), ale nie każdy bieg ma pomiar czasu ruchu. |
| 6 | Ile kilometrów ma pełny pomiar czasu ruchu? | 20 km z 30 km (2 z 3 biegów). |
| 7 | Czy wszystkie treningi zostały uwzględnione w analizie? | Nie. Do tempa weszły 3 z 4 biegów. Bez dystansu: 1. |
| 8 | Dlaczego średnie tempo różni się od tego na zegarku? | One podaje osobno tempo całkowite, a zegarek zwykle tempo w ruchu. Postoje w tym okresie: 10:00. Biegi bez pomiaru czasu ruchu (1, 10 km) nie wchodzą do tempa w ruchu. Biegi bez dystansu (1) nie wchodzą do tempa. Średnie tempo to łączny czas przez łączny dystans, a nie średnia z temp poszczególnych biegów, więc dłuższe biegi ważą więcej. |

## Czego Wiesławowi nie wolno

- Nazwać tempa zastępczego „tempem w ruchu” ani „tempem całkowitym”, gdy `podstawa` to `mieszana`.
- Podać czasu postojów albo tempa w ruchu dla biegów bez pomiaru. Wtedy mówi, ilu biegów to dotyczy.
- Zamienić `null` na zero.
- Liczyć średniej z temp pojedynczych biegów.

## Testy zgodności

`node --test one/esc/wieslaw.test.mjs`: granice okresów, zgodność każdego okresu z kalkulatorem, porównanie miesięcy, powody z liczbami, osiem wzorcowych odpowiedzi,
zachowanie bez danych. W symulacji (`one/esc/symulacja.test.mjs`) kontrakt liczony z dziennika serwera jest porównany z kalkulatorem dla obu kont.

## Zmiany w wersji 2 (dogrywka: ESC-20, ESC-21)

Stan wiedzy o postojach, pole `postoje.stan`. Liczone z biegów z dystansem i czasem.

| Stan | Kiedy | `sekundy` | Wzorcowe zdanie |
|---|---|---|---|
| `bez postojów` | każdy bieg ma pomiar czasu ruchu i ruch równa się czasowi | 0 | Biegłeś bez postojów. |
| `postoje` | każdy bieg ma pomiar, czas całkowity jest dłuższy | suma | Łącznie zatrzymałeś się na 5 minut. |
| `częściowy pomiar` | pomiar ma część biegów (`zPomiarem` z `zPomiarem + bezPomiaru`) | suma tylko ze zmierzonych, może być 0 | Na 2 z 3 treningów zarejestrowano 5 minut postojów. Dla jednego brakuje pomiaru. |
| `brak pomiaru` | żaden bieg nie ma pomiaru czasu ruchu | `null` | Nie mam wystarczających danych, żeby policzyć czas postojów. |
| `brak biegów` | w okresie nie ma biegów z dystansem i czasem | `null` | W tym okresie nie ma biegów z dystansem i czasem, więc nie ma czego liczyć. |

Zdanie o braku postojów wolno powiedzieć tylko przy stanie `bez postojów`. Zero sekund przy stanie `częściowy pomiar` dotyczy wyłącznie zmierzonych biegów.

Zgodność wstecz: pola `postoje.biegow` i `postoje.sekundy` zostają. Jedyna zmiana wartości: bez żadnego pomiaru `sekundy` było 0, jest `null`. `miesiacDoMiesiaca.*` dostało pole `widoczna`. Reszta kontraktu bez zmian.

Wzorce zdań (`wieslaw-wzorce.mjs`: `POSTOJE`, `trwanie`) są materiałem dla integratora. Rodzaj gramatyczny („Biegłeś”) i zapis liczb słowami zostają po stronie Wiesława.

## Wersja 3 kontraktu (integracja, 29.12.2026)

- `postoje` obejmuje wszystkie biegi z czasem, także bez dystansu. Bieg bez dystansu z 5 minutami postoju nie może dać odpowiedzi „bez postojów”.
- `postoje` niesie też `wRuchu` i `razem` (sekundy z biegów z pomiarem), a `wRuchu.zPostojem` mówi, ile biegów z dystansem miało postój.
- Tempo liczy się nadal tylko z biegów z dystansem i czasem.
- Wiesław korzysta z tego przez odczyty `okres` i `zakres` (`czeslaw/narzedzia.mjs`), a zdanie układa `czeslaw/tempo.mjs` (`zdanieOPostojachOkresu`).
