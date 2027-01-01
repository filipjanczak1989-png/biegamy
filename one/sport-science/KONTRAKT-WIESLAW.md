# Wiesław i jeden bieg — kontrakt i instrukcja dla Cloud III

Jedna zasada: **Sports Brain liczy, Wiesław mówi.** Wiesław nie dodaje, nie przelicza i nie zaokrągla.

## Co przekazuje ekran

Pytanie zadane przy biegu niesie kontekst z `nowyKontekst(...)` w `kontekst-biegu.mjs`: osoba, kto patrzy, klucz biegu `dostawca/id`, wersja biegu, zgody. Dlatego Wiesław nie pyta o dystans, datę, tempo ani o plik.

Przed każdą odpowiedzią wywołaj `sprawdzKontekst(kontekst,stan)`. Gdy bieg poprawiono, usunięto albo cofnięto zgodę, starej analizy nie wolno użyć.

## Kolejność

1. `temat` z `pytania-biegu.mjs`. Nieznane pytanie daje `null` — wtedy idź zwykłą drogą Wiesława.
2. `odpowiedzBiegu({...analiza,pytanie,watek,zgody})`. To gotowa i prawdziwa odpowiedź. Wystarcza bez modelu.
3. Model tylko wtedy, gdy osoba go włączyła i są zgody: `pakietBiegu(analiza,{poziom,zgody,pytanie})`.
4. `sprawdzOdpowiedz(...)` z `walidator-biegu.mjs`. Odrzucona odpowiedź nie wychodzi. W jej miejsce idzie punkt 2.

Przypinanie do obecnej koperty: `tresc` ← `odpowiedz.tresc`, `czesci[{rodzaj,tekst}]` ← `odpowiedz.czesci`, `zrodlo` ← „Sports Brain”. `puenta` zostaje bez liczb.

## Poziomy pakietu

| Poziom | Kiedy | Środkowy rozmiar | Największy |
|---|---|---|---|
| szybki | jedno pytanie o jedną rzecz | 212 tokenów | 498 |
| standardowy | „co sądzisz o tym biegu?” | 502 | 773 |
| pogłębiony | plan, historia i przyczyny | 1845 | 2253 |

Rozmiar to szacunek: znaki podzielone przez 2,2. Nie był mierzony licznikiem modelu.

## Czego w pakiecie nie ma

Współrzędnych, adresu, trasy, pliku FIT, całego dziennika, nazwiska i komentarzy. Tętno jest tylko ze zgodą na zdrowie. Historia tylko ze zgodą na historię. Bez zgody na model pakiet nie powstaje. Cofnięcie zgody usuwa zapamiętane analizy.

## Co masz zmienić u siebie

1. `czeslaw/trening.mjs`, funkcja `ktory(d,t,slowa)` (wywołania w wierszach 235 i 372) wybiera bieg ze słów i bierze ostatni pasujący. Gdy pytanie ma kontekst biegu, ma wziąć **ten** bieg. Bez tego dwa biegi jednego dnia się pomylą.
2. Przyjmij `klucz` i `wersja` w żądaniu rozmowy i oddaj je w odpowiedzi.
3. Dołącz `INSTRUKCJA_BIEGU` z `pakiet-biegu.mjs` do polecenia modelu. Nie przepisuj jej.
4. „A wcześniej?”, „A to drugie?” — podaj poprzedni `watek`. Inny bieg zaczyna wątek od nowa.
5. Pytanie o zdrowie zostaje po Twojej stronie. Sports Brain tylko je rozpoznaje.

## Czego kontrola nie złapie

Walidator sprawdza liczby i ich nazwy. Nie złapie wymyślonej przyczyny bez liczby, złej oceny przy prawdziwej liczbie ani pominiętego ostrzeżenia o pomiarze. To trzeba sprawdzić Twoim egzaminem rozmowy.
