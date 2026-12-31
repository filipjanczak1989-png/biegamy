> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Kontrakt: wykonanie jednostki a realizacja dystansu

Dla Klaudiusza I. Kontrakt `biegamy-rozliczenie-planu-v1`, moduł `one/sport-science/plan.mjs` (`rozliczJednostke`, `rozliczenie`). Przykład czytelny maszynowo: `przyklady/realizacja-5-z-8.json`, odtwarza go `node przyklady/generuj-realizacje.mjs`.

## Zasada

To są dwa osobne fakty i żaden nie zastępuje drugiego:

1. **Wykonanie jednostki** odpowiada na pytanie „czy trening się odbył”. Wartości: `wykonany`, `niewykonany`, `brak danych`, `zaplanowany`. Ustala je One (`wykonanie.mjs`) i kontrakt ich nie zmienia.
2. **Realizacja dystansu** odpowiada na pytanie „ile z zaplanowanych metrów zostało przebiegniętych”. To liczba w procentach, z jednym miejscem po przecinku.

## Przykład: 5 km z planowanych 8 km

| Fakt | Wartość | Jak powstaje |
|---|---|---|
| stan jednostki | `wykonany` | One dopasował bieg do jednostki |
| dystans zaplanowany | 8000 m | `cel.metry` |
| dystans wykonany | 5000 m | `wykonanie.metry` |
| realizacja dystansu jednostki | 62,5% | 5000 ÷ 8000 |
| brakuje | 3000 m | 8000 − 5000 |

Zdanie, które wolno powiedzieć: „Trening zrobiony, 5 km z 8 km, czyli 62,5% dystansu.” Zdania, których nie wolno: „plan zrobiony” oraz „zrobione 63%”.

## Tydzień z tym treningiem

Plan: 8 km (zrobione 5 km), 10 km (zrobione 10 km), 6 km (jeszcze przed biegiem).

| Fakt | Wartość | Jak powstaje |
|---|---|---|
| jednostki, które minęły | 2 | bez jednostki zaplanowanej na później |
| jednostki wykonane | 2 | stan `wykonany` |
| w tym z niepełnym dystansem | 1 | realizacja dystansu poniżej 100% |
| realizacja jednostek | 100% | 2 ÷ 2 |
| dystans zaplanowany | 18 000 m | 8000 + 10 000, tylko jednostki, które minęły |
| dystans wykonany | 15 000 m | 5000 + 10 000, metry z biegów |
| realizacja dystansu | 83,3% | 15 000 ÷ 18 000 |
| przed nami | 1 jednostka | nie wchodzi do żadnej sumy |

## Reguły

1. Realizacja jednostek = jednostki wykonane ÷ jednostki, które minęły. Jednostka zaplanowana na później nie jest w mianowniku.
2. Realizacja dystansu = metry przebiegnięte ÷ metry zaplanowane. Liczą się jednostki biegowe, które minęły i miały cel w metrach.
3. Metry wykonane to metry z biegu (`wykonanie.metry`), nigdy metry planu. Jednostka niewykonana daje 0 m i zostaje w mianowniku.
4. Jednostka wykonana bez zapisanego dystansu wypada z licznika i mianownika dystansu. Jest policzona osobno w `bezPomiaruDystansu`.
5. Jednostka w stanie `brak danych` wypada z sum dystansu i obniża pokrycie realizacji jednostek.
6. Procent ma jedno miejsce po przecinku: 62,5%, nie 63%. Wynik powyżej 100% zostaje (10 km z 8 km to 125%).
7. Gdzie pada liczba wykonanych jednostek, a `wTymNiepelnyDystans` jest większe od zera, pada też realizacja dystansu.
8. Próg 70% z `rodzaje.mjs` (`CZESC`) zostaje jako etykieta „częściowo” na ekranach. Nie zmienia stanu jednostki ani żadnej sumy.
9. Jednostka zadana czasem ma `czas.procentCalosci` zamiast procentu dystansu. Do sumy metrów tygodnia nie wchodzi.

## Pola

`rozliczJednostke(j)`:

| Pole | Znaczenie |
|---|---|
| `stan` | stan z One, bez zmian |
| `dystans.plan`, `dystans.wykonano` | metry |
| `dystans.procent` | realizacja dystansu jednostki, `null` bez celu w metrach albo bez biegu |
| `czas.plan`, `czas.wykonano`, `czas.procentCalosci` | to samo dla jednostek zadanych czasem |

`rozliczenie(jednostki, od, do)`:

| Pole | Znaczenie |
|---|---|
| `jednostki.minelo`, `wykonane`, `niewykonane`, `brakDanych`, `przedNami` | liczby jednostek |
| `jednostki.wTymNiepelnyDystans` | wykonane z realizacją dystansu poniżej 100% |
| `jednostki.realizacja` | fakt w procentach, ze źródłem i pokryciem |
| `dystans.plan`, `dystans.wykonano` | metry z reguł 2 do 5 |
| `dystans.realizacja` | fakt w procentach, ze źródłem i pokryciem |
| `dystans.bezCeluWMetrach`, `dystans.bezPomiaruDystansu` | ile jednostek wypadło z sumy i dlaczego |
| `wiersze` | każda jednostka po `rozliczJednostke` |

Wejście to jednostki w postaci, którą oddaje `tydzienPlanu` po rozliczeniu. Sprawdziłem to na zamrożonym `9ed3b0cb…`: wynik z tabeli wyżej wychodzi wprost z danych One (`odbior/realizacja-145.mjs`).

## Gdzie 1.4.5 łamie to rozróżnienie

| Miejsce | Co jest | Co powinno być |
|---|---|---|
| `czeslaw/proaktywny.mjs`, przypomnienie o treningu | „W tym tygodniu wykonane 18 km z 24 km planu” | „wykonane 15 km z 24 km planu”: sumować `wykonano.metry`, a nie `metry` planu jednostek wykonanych (reguła 3) |
| podsumowanie tygodnia i „realizacja planu w tym tygodniu” | „Z planu zrobione 2 z 2”, „wykonane 2” | dodać „15 km z 18 km, 83,3%” (reguła 7) |
| zdanie o jednym dniu | „zrobione 63%” | „62,5%” (reguła 6) |

Zdanie „Spokojny bieg 8 km, zrobione częściowo, 5 km” jest zgodne z kontraktem.

Funkcja `plan_wykonanie` w kalkulatorze Wiesława oddaje te same liczby z jednostką, źródłem i podstawą.
