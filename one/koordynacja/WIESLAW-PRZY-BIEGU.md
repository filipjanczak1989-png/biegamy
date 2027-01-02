# Wiesław przy biegu (Cloud III): decyzja integratora

Dostawa: `claude-cloud/your-running-companion`, `3a721e02`. Sprawdzałem ją na One 1.5.1 `b26cf77fc1295951f2a79a15546d48c20e9585e1`, 2 stycznia 2027.

**To jest właściwy następca obecnego okna i powinien je zastąpić.** Rozumie więcej pytań, pamięta wątek i działa przy samym pliku. W 1.5.0 i 1.5.1 zostaje jednak proste okno z liczbami Cloud II. Do włączenia brakuje czterech rzeczy po stronie Cloud III:

| Nr | Czego brakuje | Dlaczego |
|---|---|---|
| 1 | Osobnej odpowiedzi w kryzysie psychicznym | Dziś „nie chcę żyć” dostaje zdanie o przerwaniu wysiłku i 112. One 1.5.0 podaje już telefony wsparcia i „Pomoc i bezpieczeństwo”. Nie cofamy tego |
| 2 | Przejścia do „Pomoc i bezpieczeństwo” przy objawach | ochrona działa tam bez Wiesława, więc osoba musi mieć do niej drogę z rozmowy |
| 3 | Łatki na 1.5.1 | obecna pasuje do 1.4.11 i 1.4.12. Na 1.5.1 adapter kończy się na `one/pierwsze.mjs`, bo miejsca na Wiesława już tam są: `otworzWieslawa`, zdarzenie `one-wieslaw-pytanie` i włącznik „Moje konto, Aplikacja” |
| 4 | Włącznika i wyglądu z One | domyślnie wyłączony, ustawienie `one-wieslaw-<konto>`. Portret, STOP i Lite Astry II (`d67f789a`) |

Uwaga Cloud III o `rewizja` jest słuszna i poprawiona w 1.5.1: otwarta analiza liczy wersję z treści wpisu.

„Zawaliłem końcówkę” nadal daje fałszywe 112. Nie zwężam tej reguły sam. Decyzja: Janusz i lekarz.

Analiza biegu dla trenera (Science of Running, `651942f7`, łatka 21) czeka na następną wersję. Nie dotyczy dwóch kont zawodników na prywatnym serwerze.
