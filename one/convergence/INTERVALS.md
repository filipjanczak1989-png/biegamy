# Zegarek w One: intervals.icu

Intervals.icu to podstawowa integracja obecnych użytkowników BiegaMy.run. **Stara integracja zostaje bez jednej zmiany i nie wolno jej wyłączać.** One ma własne połączenie, które działa obok niej. Osoba może używać obu naraz.

Sprawdziłem wszystko na próbnym intervals.icu na tym komputerze, ze zmyślonymi treningami. **Z prawdziwym intervals.icu ani z produkcją nic się nie łączyło.**

## Dlaczego osobna aplikacja w intervals.icu

Rozłączenie w intervals.icu odwołuje dostęp całej aplikacji. Gdyby One używał tej samej rejestracji co BiegaMy.run, osoba rozłączająca zegarek w One straciłaby go też w BiegaMy.run. Dlatego One potrzebuje własnego zgłoszenia:

| Pole | Wartość |
|---|---|
| Adres powrotu | `https://one.biegamy.run/zegarek` (dla środowiska testowego osobne zgłoszenie z `https://test.one.biegamy.run/zegarek`) |
| Adres powiadomień | `https://one.biegamy.run/v1/zegarek` |
| Zakres | `ACTIVITY:READ` przy łączeniu zegarka, a `ACTIVITY:READ,CALENDAR:WRITE` dopiero wtedy, gdy osoba włączy plan na zegarek |

Zgłoszenie czeka na zatwierdzenie po stronie intervals.icu, więc warto wysłać je wcześnie. Składa je Filip po swojej zgodzie. Ja tego nie zrobiłem. Potem na serwerze wystarczy `biegamy-one zegarek beta`.

## Co dzieje się z treningiem

Źródłem prawdy jest API intervals.icu, czytane tokenem tej osoby. Powiadomienie mówi tylko „zajrzyj". Niczego nie wpisuje, więc nawet wyciek sekretu nie pozwala dodać komuś treningu.

| Sytuacja | Zachowanie |
|---|---|
| Ten sam identyfikator drugi raz, powiadomienie w trakcie pobierania, restart | jeden wpis |
| Dwa treningi o tych samych kilometrach i różnych identyfikatorach | dwa wpisy. Kilometry niczego nie łączą |
| Trening nakłada się w czasie na FIT, telefon albo drugi zegarek | czeka na decyzję zawodnika: osobny albo duplikat |
| Zmiana dystansu lub czasu w intervals.icu | kolejna wersja tego samego wpisu, poprzednia zostaje w historii |
| Zawodnik sam poprawił albo ukrył wpis | jego decyzja wygrywa z późniejszą zmianą u źródła |
| Zmiana godziny startu, zmiana na rower, zniknięcie u źródła | uwaga na liście, wpis zostaje. Decyduje zawodnik |
| Garmin oddaje „zaślepkę" bez danych | trening na liście z opisem, bez zerowania tego, co już mamy |
| Rower, siłownia, spacer | na liście w zegarku, poza dziennikiem biegów |

Odsiew, chwila startu, dzień w strefie zegarka, rodzaj i nazwa urządzenia pochodzą z tych samych plików, których używa produkcja (`supabase/functions/_shared`, `js/zrodlo-zegarka.mjs`). To import, a nie kopia, więc obie aplikacje nie mogą się rozjechać po cichu.

Zapis prowadzi bramka importów One w sesji zawodnika. Trener widzi trening tylko w zakresie zgód, a po ponownym udzieleniu zgody nie widzi tego, co przyszło wcześniej.

## Połączenie, tokeny, rozłączenie

- Przed połączeniem osoba widzi cztery zdania o danych i potwierdza je. Wersja tekstu zapisuje się przy połączeniu.
- One zapisuje datę, rodzaj, dystans, czas, nazwę źródła i urządzenia. **Nie pobiera do siebie tętna, tras, snu ani notatek.**
- Znak łączenia jest jednorazowy, żyje 10 minut i należy do jednej osoby. Jedno konto intervals.icu nie połączy się z dwiema osobami.
- Token leży w bazie zaszyfrowany kluczem spoza bazy. Rozłączenie i usunięcie konta odwołują go u źródła, w razie awarii ponawiając przez 30 dni.
- Rozłączenie nie kasuje treningów. Usunięcie konta kasuje wszystko.
- Kluczy API nie ma. Stare konta z kluczem API w BiegaMy.run kończą działanie 31.12.2026 niezależnie od One.

## Plan na zegarek

Osobna zgoda na ekranie Zegarek, z własną wersją tekstu, i osobne prawo do kalendarza w intervals.icu. Samo połączenie zegarka niczego nie wysyła.

| Sytuacja | Zachowanie |
|---|---|
| Co wysyłamy | biegi z planu trenera i z własnego, od dziś na 14 dni: dzień, rodzaj, dystans albo czas, odcinki i opis. Siły, roweru i odpoczynku nie |
| Trener poprawia plan | minutę po ostatniej zmianie idzie jedna wysyłka. Bez zmian w planie nie ma żadnego zapytania |
| Zmiana, inny dzień, odwołanie | ten sam wpis w kalendarzu się zmienia albo znika. Drugi nie powstaje. Trening przełożony poza 14 dni znika i wraca w swoim czasie |
| intervals.icu odpowiada „zapisane” | trening jest **wysłany**. **Potwierdzony** staje się dopiero wtedy, gdy odczyt kalendarza pokaże nasz wpis z tym samym dniem i treścią, jaką oddało przy zapisie |
| Wpisu jeszcze nie widać | zostaje „wysłany”. Czytamy kalendarz co 3 minuty, po 10 minutach co kwadrans. Drugi zapis najwcześniej po kwadransie i pod tym samym numerem. Po godzinie „wymaga sprawdzenia” |
| Ktoś zmienił albo usunął wpis w kalendarzu | „wymaga sprawdzenia”. Nie nadpisujemy i nie odtwarzamy, także gdy trener poprawi plan. Osoba może wysłać jeszcze raz. Jedna pusta odpowiedź nie wystarcza: rozstrzyga drugi odczyt |
| Wiesław ma otwartą sprawę, która wstrzymuje trening (112, kryzys, przerwij, choroba, odżywianie) | nic nowego ani zmienionego nie wychodzi, także ponowienie i wysyłka po restarcie. Sprawdzamy to przed każdą paczką. Odwołany trening nadal usuwamy |
| Co wyszło wcześniej | zostaje. Osoba widzi listę i może ją zdjąć przyciskiem. Cudzego i ręcznie zmienionego wpisu nie ruszamy. Trening, który był w drodze, też jest na liście, choćby jako „niepewny” |
| Sprawa wyjaśniona albo wygasła | wysyłka dalej stoi. Osoba przegląda najbliższe biegi i wznawia. Gdy plan zmienił się po przejrzeniu, prosimy o to jeszcze raz |
| Kto wie o wstrzymaniu | tylko ta osoba i bez podania powodu. Trener i intervals.icu nie dostają nic |
| Pierwszy pusty odczyt | trening przestaje być „potwierdzony” i zapisujemy to w bazie, więc częsty restart serwera tego nie kasuje |
| Uzgadnianie bez zmian w planie | jeden odczyt co 12 godzin i pierwszy po restarcie serwera |
| Odpowiedź zginęła w drodze | numer treningu zapisujemy przed wysłaniem, więc wpis, którego nikt nie potwierdził, też potrafimy poprawić albo usunąć |
| Koniec współpracy z trenerem | jego przyszłe treningi schodzą z zegarka najpóźniej po godzinie, własne zostają |
| Wyłączenie, rozłączenie, usunięcie konta | przyszłe treningi znikają z kalendarza, dopiero potem odwołujemy dostęp. Po awarii ponawiamy to jak samo odwołanie. Gdy osoba odebrała nam prawo do kalendarza w intervals.icu, ekran mówi, że wpisy trzeba usunąć tam samodzielnie |
| Własne wpisy osoby i treningi z innych aplikacji | nietknięte |
| Trening wysłany dawniej z BiegaMy.run | po przejściu usuwamy go, bo to samo wysyła już One. Rozpoznajemy go po numerze dawnego treningu, a intervals.icu nadpisuje wpisy tylko w obrębie jednej aplikacji |

Zapis kroków (`plan-zegarka.mjs`) używa składni, którą stara aplikacja sprawdziła na zegarku: metry to `mtr`, a `m` to minuty. Słowa trenera stoją nad krokami i nie mogą udawać kroku.

**Czego ta próba nie mówi:** jak trening wygląda na tarczy, ile dni naprzód pobiera go dany zegarek i czy intervals.icu pozwoli usunąć wpis dawnej aplikacji po jego numerze. To jest do sprawdzenia przy B11, na testowym koncie i prawdziwym zegarku: bieg na dystans, bieg na czas, interwały z przerwą w metrach i w sekundach, zmiana dnia, odwołanie.

## Limity

Limit intervals.icu jest wspólny dla całej aplikacji. Według forum usługi (stan z 23.10.2026, opisany tam jako projekt): 100 zapytań na osobę i dobę, 10 na sekundę z jednego adresu, a przy 429 nagłówek `Retry-After`. O opóźnieniu widoczności wpisów dokumentacja milczy. One bierze mniej: 60 zapytań na osobę i 4000 na dobę, jedno pobieranie naraz. Odpowiedź 429 zatrzymuje wszystkich na czas podany przez serwer. Pojedyncza odmowa 401 nikogo nie rozłącza, dopiero druga po godzinie. Seria powiadomień to jedno pobranie najwcześniej po dziesięciu minutach.

Pierwsze połączenie pobiera okno 90 dni i osiem lat wstecz (dziewięć zapytań). Przerwane wraca od miejsca, w którym stanęło.

## Warunki lokalnej Astry (`one/INTERVALS_RC2.md`)

| Warunek | Dowód w `convergence-intervals.test.mjs` |
|---|---|
| Bez sesji 401, obca osoba niczego nie zapisze | „uprawnienia". Polecenia nie mają pola z cudzym numerem, więc nie ma kogo podstawić |
| Bez nowych kluczy API i bez poświadczeń w dziennikach | tylko OAuth, token nieobecny w pliku bazy jawnym tekstem („łączenie") |
| Równe kilometry i różne identyfikatory, powiadomienie przed, w trakcie i po, restart | „odbiór według INTERVALS_RC2" |
| Kolizja telefonu, FIT i zegarka, w obu kolejnościach | ten sam scenariusz oraz `convergence-fit-kontrakt.test.mjs` |
| Druga osoba i druga organizacja nic nie dostają | ten sam scenariusz |
| Granica doby w Warszawie, zmiana czasu | „odsiew i chwila startu takie jak w produkcji" |
| Dwie wersje biegu, korekty | „korekty" |
| Właściwy plan dnia | „bieg z zegarka przy planie dnia, jak w produkcji" |
| Błędy częściowe i całkowite, 429, wygasły token | „limity i awarie", „sekret powiadomień nieustawiony" i końcówka scenariusza |
| Po odłączeniu dane zostają | „rozłączenie i usunięcie konta" |

Czego ten odbiór nie obejmuje: prawdziwego konta intervals.icu i porównania obu aplikacji na tych samych treningach. Do tego potrzebne jest zatwierdzone środowisko testowe. Dopóki go nie ma, One nie zastępuje starej synchronizacji.

## Znalezisko w produkcji (tylko zgłoszenie, niczego nie zmieniłem)

`supabase/functions/_shared/intervals-zapytanie.mjs` ostrzega o kończącym się limicie, gdy nagłówek `X-RateLimit-Remaining` jest jedną liczbą. Intervals.icu podaje dwie, dla kwadransa i doby, więc ostrzeżenie nigdy się nie pojawi. Same pobrania działają poprawnie, brakuje tylko wczesnego sygnału. Poprawka to jedna linijka w starej aplikacji, do osobnej decyzji.

## Uruchomienie próbne

```bash
node --test one/convergence-intervals.test.mjs one/plan-na-zegarek.test.mjs
node one/convergence/proby.mjs zegarek            # cała droga w Chromium
```
