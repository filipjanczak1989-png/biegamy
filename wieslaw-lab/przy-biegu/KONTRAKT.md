# Umowa: Wiesław przy biegu

Jeden plik `gotowe/wiechu.mjs` i jeden `gotowe/wiechu.css`. `gotowe/` powstaje ze źródeł poleceniem `ONE=<One> node zlacz.mjs`; `--sprawdz` potwierdza, że plik jest aktualny.

## Wejście

```js
const {rozmowa}=await import('/wiechu/wiechu.mjs')
rozmowa({api,k,signal,wybrany,model})
```

| Pole | Co to jest |
| --- | --- |
| `api` | funkcja zapytań One tej samej sesji. `null` oznacza sam plik, bez sieci (tryb zawodów) |
| `k` | `{rola,nazwa}` z One |
| `signal` | koniec ekranu albo wylogowanie. Zamyka okno, przerywa liczenie i usuwa rozmowę |
| `wybrany` | `{wpis,plik,pokaz,odtworz}` z karty biegu, czyli `detail` zdarzenia `one-wiechu`. Bez niego Wiesław pyta, o który bieg chodzi |
| `model` | poziom C. Nieobecny w tej dostawie, więc wyłączony |

Kształt jest ten sam, którego używa już wydanie Wicedyrektora (`4ea4f9fa`). Powtórne wywołanie z tym samym `api` przełącza bieg w otwartym oknie.

## Co czyta

Tylko istniejące odczyty One: `kontekst`, `treningi`, `tydzienPlanu`, `raportOkresu`, `ochrona` i przebieg trzymany przez panel biegu. Niczego nie zapisuje. Treść rozmowy nie wychodzi z urządzenia.

Przed każdą odpowiedzią sprawdza konto, relację i wersję biegu. Po zmianie zaczyna od nowa i mówi o tym.

**Uwaga dla integratora:** `rewizja` w odpowiedzi `treningi` zmienia się przy zmianie rodzaju biegu, ale nie po poprawce dystansu. Kto trzyma po niej analizę, pokaże stare tempo. Ten moduł liczy wersję z treści wpisu (`dane.mjs`, `naWpis`).

## Skąd są liczby

Wszystkie liczą funkcje Cloud II (`/sport-science/*`). Każda odpowiedź przechodzi przed pokazaniem przez jego walidator. Odpowiedź z liczbą bez źródła nie jest pokazywana.

## Trzy poziomy

| Poziom | Kiedy | Sieć | Koszt |
| --- | --- | --- | --- |
| A. Jeden plik | „Analizuj na urządzeniu”, tryb zawodów | żadnych zapytań | 0 |
| B. Dziennik i plan | bieg otwarty w prywatnym One | tylko własne One | 0 |
| C. Model z zewnątrz | wyłączony, nie jest podłączony | opis niżej | wymaga osobnej zgody Filipa |

Poziom C (`zewnetrzny.mjs`) może tylko zmienić słowa gotowej odpowiedzi. Zgoda na model i zgoda na tętno są osobne. Wychodzi pakiet Cloud II: gotowe liczby, bez trasy, próbek i numeru biegu, oraz treść pytania. Zła liczba, dopisana przyczyna, błąd albo czas ponad 8 s oznaczają tekst lokalny.

Stronę serwera pokazuje `zaplecze.mjs`: rezerwacja w kasie przed wywołaniem, przerwanie bez kosztu przed wysłaniem, a po awarii procesu kwota zostaje policzona i czeka na potwierdzenie. Jest sprawdzona tylko na atrapie i nie jest podłączona do One.

## Obsługiwane pytania

- ocena biegu, tempo, czas, dystans, połowy, początek i końcówka, równość tempa
- najszybszy i najwolniejszy kilometr, kilometr o podanym numerze, „i następny?”, zwolnienie
- powtórzenia i przerwy, także na stadionie; postoje; podbiegi; tętno; wiarygodność śladu
- „pokaż” (mapa i wykres), „odtwórz”
- porównanie: miesiąc temu, poprzedni, podobny, konkretny dzień, „z tamtym”
- gdybanie: inny dystans w tym tempie, utrzymane tempo z początku, bieg bez postojów
- suma tygodnia i miesiąca; co jest jutro w planie
- zmiana biegu i powrót; krócej, po ludzku, dokładniej; skąd liczby; dlaczego
- „na siódmym zdechłem”, „odcięło mnie” i podobne: odpowiedź o liczbach z tego miejsca, bez rozpoznań
- „zapomnij ten bieg”, „zapomnij wszystko”

## Ochrona

Działa bez modelu i przed wszystkim innym. Reguły słów w `zdrowie.mjs` są przepisane bez zmian z wydania Wicedyrektora. Przy 112 rozmowa staje do świadomego zamknięcia i ponownego otwarcia okna. Aktywna ochrona w One wstrzymuje gdybanie o starcie i zapowiedź planu; gdy stanu ochrony nie da się odczytać, jest tak samo. Żadne zdanie nie zdejmuje ochrony, a moduł nie ma polecenia, które by to robiło.

## Ograniczenia

- Nie doradza, co biegać, i nie zmienia planu.
- Nie zna pogody, trasy po nazwie ani samopoczucia.
- Rozumie zdania regułami, więc część nietypowych pytań kończy się dopytaniem. Wyniki na niezależnych zestawach są w [ODBIOR.md](ODBIOR.md).
- Podobny bieg sprzed miesiąca musi być w dzienniku. Gdy go nie ma, mówi to wprost i podaje zmianę tempa spokojnych biegów.
- Rozmowa o samym pliku działa bez internetu dopiero wtedy, gdy moduł zdążył się wczytać przy otwarciu analizy. Gdy sieć zniknie wcześniej, pojawia się „Wiesław jest chwilowo niedostępny”, a analiza działa dalej.
- Głosu i mikrofonu nie ma.
