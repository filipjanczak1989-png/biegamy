# CP-04 • odbiór międzyczasów w WWW

Pierwszy import b1f2feb547d2473924b5104b2cec89100f516ef3. Odbiór po poprawce prywatności wyłącznie od 77c65285afcc6cd5609e61eb452cf66afdefa431. Konta testowe i instalacja według FABLE_HANDOFF.md. W PowerShell w katalogu kopii odbiorowej po przygotowaniu zależności wykonaj

```powershell
node --test one/lapy.test.mjs
node one/odbior-restart.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
node one/proba.mjs --biegi --fit
```

Próba Chrome tworzy plan w edytorze i przekazuje plik przez kontrolkę przeglądarki. Automatyzacja korzysta z przełączania ról. Niezależne konta solo i s1 oraz dwa żądania HTTP równolegle sprawdza odbior-restart.mjs.

## Odbiór ręczny na pustej bazie testowej

W lokalnej kopii odbiorowej użyj pliku cp04-syntetyczny.fit obok WERSJA.txt. W świeżym klonie po instalacji wygeneruj go poleceniem poniżej. Flaga wx chroni przed nadpisaniem. Oczekiwany rozmiar 384 B, SHA-256 dc0218c5845970be70e9114dfd738c2f3a4fa81f68a655932398ca279f046afa.

```powershell
node --input-type=module -e "import {probaFit} from './one/syntetyczny-fit.mjs';import {writeFileSync} from 'node:fs';writeFileSync('cp04-syntetyczny.fit',probaFit(),{flag:'wx'})"
node one/start.mjs
```

1. W roli trenera solo wybierz s1 i zaplanuj 3 marca 2026 interwały z rozgrzewką 3000 m, sześcioma odcinkami po 1000 m w 3:25–3:30/km, 120 s truchtu między nimi i schłodzeniem 2000 m. Wersja zależy od historii konta.
2. Jako s1 otwórz odcinki tego biegu, rozwiń Importuj okrążenia FIT i wybierz plik. W [podglądzie](widoki/cp04-import.jpg) przypisz dwa okrążenia do rozgrzewki. Oczekuj odmowy. Przywróć drugiemu okrążeniu pierwszy interwał i zatwierdź.
3. [Wynik](widoki/cp04-wynik.jpg) obejmuje 8 etapów oraz 5 przerw. Czasy w sekundach wynoszą 205, 206, 207, 208, 210, 212. Suma 1248 s na 6 km daje 3:28/km. Ostatni odcinek jest o 2 s/km za wolny. Bez przerw 11 km i 2798 s. Pięć przerw to osobne 600 s i łącznie 1000 m truchtu.
4. Sprawdź najpierw brak pomiarów po stronie trenera. Dodaj ocenę i świadomie [udostępnij bieżące okrążenia wraz z oceną](widoki/cp04-zgoda.jpg) trenerowi. Na koncie trenera otwórz [analizę](widoki/cp04-trener.jpg) i odpowiedz. W skrzynce zawodnika otwórz [odpowiedź](widoki/cp04-odpowiedz.jpg). Sprawdź spadek licznika i właściwą wersję.
5. Ponów zapis. Historia nie powinna urosnąć. Popraw przypisanie pierwszego interwału na brak dopasowania. Sprawdź 7 z 8, prywatną ocenę i archiwalną odpowiedź. Przesuń plan na kolejny tydzień. Po ponownym uruchomieniu z tego samego katalogu i ponownym logowaniu sprawdź wcześniejszą wersję i pusty nowy plan.

6. Otwórz [bibliotekę](widoki/cp04-biblioteka.jpg) w kalendarzu biegów tego podopiecznego. Wyszukaj 3:25, użyj jednostki i wybierz nową datę. Po zatwierdzeniu przejdź jako zawodnik do [miesiąca](widoki/cp04-miesiac.jpg) i wskaż dzień. Nowa jednostka powinna mieć cele, bez pomiarów i oceny. Biblioteka wynika z aktywnych jednostek danej osoby. Odwołanie ostatniego wystąpienia usuwa wzór z listy, historia decyzji pozostaje.

## Granice kontraktu

- Źródłem jest ograniczony podzbiór [FIT Activity](https://developer.garmin.com/fit/articles/file-types/activity.html) według [profilu](https://github.com/garmin/fit-javascript-sdk/blob/main/src/profile.js). Jedna sesja biegowa, rekordy Lap, nagłówek 12 lub 14, kontrola CRC, 4 MiB, do 40 okrążeń. Brak obsługi skompresowanych znaczników czasu, multisportu i wyprowadzania granic z Record. [GPX](https://www.topografix.com/GPX/1/1/) może zawierać ślad bez semantyki interwałów. Ten import go odrzuca. Próbka jest syntetyczna, bez GPS. Odbiór pliku zegarka pozostaje otwarty.
- Serwer otrzymuje skrót klienta, propozycję zatwierdzoną przez zawodnika i pola Lap bez lokalizacji. Początek w sekundach FIT, czasy elapsed i timer w ms, dystans w cm, tętno w ud./min, moc w W, kadencja w cyklach/min, intensity i lap_trigger. Ręczne i automatyczne granice pochodzą z trigger. Nie wyliczamy kroków z cykli. Skrót służy wykrywaniu zmian i rozpoznaniu próbki. Nie weryfikuje prawdziwości pomiarów.
- Porządek i zgodność rodzaju pracy z przerwą ograniczają dopasowanie. Punktacja 1 minus bezwzględny błąd względny do 15%, luka 0. Remisy preferują bieżącą parę. Brak pewności co do numeru identycznych powtórzeń. Zawodnik może zostawić lukę albo ręcznie wskazać etap poza tolerancją. Braku wymaganej miary nie uzupełniamy. Czas pracy to timer, przerwy to elapsed. Tempo serii w s/km wynosi 1000 × suma sekund / suma metrów dla pełnych par.
- Klucz pomiaru to organizacja, zawodnik, trener, wersja planu i numer wpisu. Partia wiąże kolejne numery z decyzją o przypisaniu. Poprawka z tym samym początkiem dodaje partię, aktualny raport czyta ostatnią. Nie łączymy ręcznej serii z FIT. Zmieniony początek wymaga wyjaśnienia. Brak globalnej deduplikacji między dostawcami. Pomiary są adnotacją do planu. Nie domykają dziennika automatycznie, nie przyznają odznak ani kilometrów. Historyczny import dostawców przez plan-importu.mjs pozostaje osobny.

## Podział kilometrowy w oryginalnym BiegaMy

W pakiecie odbiorowym po commicie 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba uruchom node one/odbior-zrodel.mjs. Wspólny moduł supabase/functions/_shared/szczegol-treningu.mjs jest używany przez intervals-activity-detail. Funkcja splityKm wyznacza granice kilometrów przez interpolację czasu z dystansu. Na syntetycznych granicach okrążeń daje 12 kilometrów z truchtem i 13 okrążeń FIT. Kilometr 5 obejmuje 120 s przerwy i 80% drugiego powtórzenia, stąd po zaokrągleniu 285 s. Czas samego drugiego powtórzenia to 206 s. Brak tętna w strumieniu pozostaje brakiem. Wyniki kilometrowe nie są przyjmowane jako okrążenia. Nie łączono się z Intervals.icu.

Druga część odbior-zrodel.mjs wykorzystuje syntetyczny dziennik, aktywny kalendarz i pomiary. Zapis lapów sam nie potwierdza wykonania 10 km. Rozstrzygnięcie duplikatu importu telefonu, korekta do 4999 m i wycofanie zmieniają podgląd domknięcia w obu rolach bez naruszenia ręcznie wybranej partii FIT. To dwa osobne źródła, próbka ma inną datę. Nie ma jeszcze automatycznego powiązania identyfikatora pliku z logiem dostawcy.

## Kiedy brakuje okrążenia

W rozszerzeniu 44b9f9d492a0229bb2bde6ed23127698ae13404c porównaj [plik skrócony](widoki/cp04-warianty.jpg) z [pełną serią](widoki/cp04-seria.jpg). W PowerShell przygotuj drugi plik w nowym katalogu odbiorowym bez nadpisywania danych.

```powershell
node --input-type=module -e "import {probaFit} from './one/syntetyczny-fit.mjs';import {writeFileSync} from 'node:fs';writeFileSync('krotszy.fit',probaFit({czasy:[205,206,207,208,210]}),{flag:'wx'})"
```

To również próbka syntetyczna. Nie zatwierdzaj niepewnych numerów bez sprawdzenia. Krótszy plik ma 11 okrążeń, w tym 9 z kilkoma możliwościami. Liczba możliwości dotyczy jednego okrążenia w różnych optymalnych ścieżkach, także pominięcia. Nie można dowolnie łączyć ich między sobą. Jedyna propozycja oznacza jedno rozwiązanie przy przyjętej tolerancji, bez gwarancji zgodności z intencją biegacza. Po zmianie ręcznej opis porównuje wybór z pierwotną analizą.

Wybierz pełny plik zamiast krótszego. Ostrzeżenie znika. Po potwierdzeniu rozstęp tempa to maksymalne minus minimalne sekundy na kilometr z pełnych pomiarów w tej samej serii, tu 212 − 205 = 7 s/km. Poniżej dwóch pomiarów brak rozstępu. Porównujemy tętno tylko dla dwóch kolejnych numerów powtórzeń z pomiarami. Łączny czas przerw dotyczy wyłącznie przypisanych przerw. Usuń przypisanie jednej przerwy, sprawdź 480 s i 4 z 5. W [raporcie](widoki/cp04-raport.jpg) wróć bezpośrednio do tej wersji, sprawdź zachowanie niewysłanego szkicu przy niezmienionym stanie oraz ponowną kontrolę dostępu po wycofaniu udostępnienia.

Aktualizacja Tea Spill • [historia plików, wycofanie przypisania i GPX](TEA_SPILL.md). Wcześniejsze ograniczenia GPX zastępuje częściowy import segmentów bez obliczania tempa i bez wysyłania trasy.
