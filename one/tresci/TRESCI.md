# Treści publiczne BiegaMy

Tu zmieniasz teksty stron publicznych. Nie trzeba dotykać kodu ani wydawać nowej wersji aplikacji.

| Plik | Adres |
|---|---|
| `start.json` | `/witaj` |
| `o-biegamy.json`, `dla-zawodnikow.json`, `dla-trenerow.json`, `dla-klubow.json`, `trenerzy.json` | taki sam jak nazwa pliku |
| `czeslaw.json`, `world.json`, `miasto-dobra.json`, `aktualnosci.json`, `pomoc.json`, `kontakt.json` | taki sam jak nazwa pliku |
| `zacznij.json`, `powitanie.json` | wybór drogi na start i strona dla obecnych użytkowników |
| `profile/<nazwa>.json` | `/trenerzy/<nazwa>`, wizytówka trenera, klubu albo studia |

## Jak zmienić treść

1. Popraw plik. Tekst może mieć `**pogrubienie**` i `[link](/adres)`. Znaczniki HTML pokażą się jako zwykły tekst.
2. Sprawdź: `node one/publiczne.mjs one/tresci`. Program poda plik i miejsce błędu albo potwierdzi, że treść jest poprawna.
3. Zapisany plik działa od następnego wejścia na stronę. Plik z błędem nie trafia na stronę: zostaje ostatnia dobra wersja, a powód jest w dzienniku serwera.

Na serwerze treść może leżeć w osobnym katalogu poza wydaniem. Strony, której tam nie ma, serwis szuka w wydaniu. Wyjątek to `profile`: jeśli
własny katalog ma `profile`, liczą się tylko wizytówki z niego, więc usunięcie pliku naprawdę zdejmuje wizytówkę.

## Pola strony

`tytul`, `opis` (do 170 znaków, widać go w wyszukiwarce i przy udostępnianiu), `naglowek` i `wstep` są wymagane. `menu`, `nadtytul`, `akcje` i
`obraz` są opcjonalne. Wizytówka ma jeszcze `rodzaj`: `trener`, `klub` albo `studio`. `bloki` to kolejne części strony:

| `blok` | Co pokazuje |
|---|---|
| `karty`, `kroki`, `tekst`, `osoby`, `miary` | tekst w kartach, w krokach, zwykły, o ludziach, duże liczby |
| `obraz` | tekst obok zdjęcia lub ekranu aplikacji |
| `cytat` | prawdziwa wypowiedź z podpisem |
| `pytania` | pytania i odpowiedzi, także dla wyszukiwarki |
| `wpisy` | aktualności z datą `RRRR-MM-DD`, najnowsze na górze |
| `wybor`, `wezwanie` | wybór drogi, zachęta z przyciskami |
| `profile` | lista wizytówek z katalogu `profile` |
| `miejsce` | przypomnienie o brakującym materiale. Widać je tylko w podglądzie, nigdy na stronie dla wszystkich |

## Zasady

- Opinie, nazwiska, zdjęcia i loga tylko za zgodą tych osób i miejsc.
- Wynik, liczba i osiągnięcie tylko wtedy, gdy da się je potwierdzić.
- Nowe zdjęcie to plik WebP w `one/media` i wpis z wymiarami w `OBRAZY` w `one/publiczne.mjs`. To jedyna zmiana, która wymaga wydania.
