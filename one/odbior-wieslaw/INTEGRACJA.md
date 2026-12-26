# Wiesław • pakiet dla Astry Cloud I

Baza codex/one-grand-convergence-ii • 53731dd56ee90b3c89309cd3be11bf143a3f4ece. Zawiera już checkpoint osobowości 2d00ed02f2fc73c3e7212a9c34fd165eadbd8f54 i Signature c5b3ea90b1e5bebd5f515e67936add6ee2864652. Źródło audytu codex/astra-independent-audit-gc2 • 4c17ada0b24aac571b04910218f78c0bc68101d5, KARTA-WIESLAW.md i pytania z egzamin2.md.

Przejmij commit z codex/astra-wieslaw-intelligence lub zastosuj One.patch na podstawie w oddzielnej gałęzi integracyjnej. Użyj tylko jednej metody. Git nie zawiera ignorowanych zależności Next i Three. Użyj przypiętych kopii zgodnych z one/wersje.json, jak w dotychczasowym One. Są również w archiwum laboratoryjnym. Nie aktywuj BM_POSTAC. Bez migracji danych, połączeń z modelem i zmian architektury routera czy zgód. Wycofanie przez revert commitu na gałęzi integracyjnej.

## Przepływ danych

- Istniejący czat, most i silnik. Okno wysyła powierzchnia=one oraz tylkoRozmowa=true. To opcjonalne zawężenie dla ustawień stylu. Pozostałe klienty zachowują dotychczasowy kontrakt zapisu. Ręczne zatwierdzenie preferencji w panelu czyści tymczasowy styl. Nie usuwa ciszy po trudnej sytuacji. Pole wartosci w czeslawPamiec udostępnia zamknięte listy z preferencji.
- Nowe pole karta trafia jedynie do prywatnego okna One, poza obiektem prezentacji. To plan z datami przed i po albo para wartości z opisami. Poprzednie odpowiedzi w historii wracają w formie tekstowej. Poprawiono też odrzucono, które wcześniej unieważniało kopertę odpowiedzi po odmowie słownej. Brak zapisu stanu projektu w bazie.
- Szkic zamiany dwóch zaplanowanych jednostek w aktualnym tygodniu korzysta z istniejącego stanu rozmowy. Wygasa po 30 minutach bezczynności zegara serwera lub przy utracie wątku. Przed propozycją ponowne odczyty i kontrola wersji. Podpis, uprawnienia, potwierdzenie i wykonanie należą do obecnego mechanizmu. Nie ma obejścia trenera. Puste terminy i zmiany w innych tygodniach pozostają w zwykłym mechanizmie.
- Dystans przed ukończonym startem obejmuje siedem pełnych dni kalendarzowych bez zawodów. Obsługiwane dystanse 5 i 10 km, półmaraton, maraton. Odczyt do 100 ostatnich wpisów. Brak danych nie oznacza zera. Porównanie dwóch tygodni oddziela bieżący, częściowy tydzień od poprzedniego. Plan liczy jednostki z dystansem z bieżącego odczytu One. W planach mieszanych należy jeszcze sprawdzić nietypowe nazwy dyscyplin i tygodnie powyżej limitu 21 jednostek.
- 43 puenty sytuacyjne i 20 dowcipów na prośbę. Dotychczasowy licznik odstępu i pamięć ostatnich 20 identyfikatorów. Wstępy reagują na motywowanie i bezpośredniość przy analizach zawierających fakty. Nie każda odpowiedź zmienia brzmienie. Dopytania o możliwość wysiłku po ostrzeżeniu nie są traktowane jak zwykłe pytania kalendarzowe. To ograniczona ochrona regułowa.
- Centrum dnia korzysta z dnia zwróconego przez plan, aby zapytanie o żywienie nie dotyczyło przyszłości w laboratorium. Zachowano dotychczasową ilustrację z One i mechanizm ustawień ruchu. Nie dodano innej twarzy ani odrzuconego modelu 3D. Nie było oddzielnego pliku wzorca do porównania.

## Odtworzenie

Z katalogu repozytorium z kompletem składników i Node 24. Scenariusze testowe używają tylko syntetycznych, tymczasowych baz.

```sh
node one/odbior-wieslaw/proba.mjs
node one/odbior-wieslaw/dialogi.mjs dialogi.jsonl
node one/odbior-wieslaw/egzamin.mjs audyt final-audyt.jsonl
node one/odbior-wieslaw/egzamin.mjs proba final-proba.jsonl
node one/odbior-wieslaw/egzamin.mjs kontrola final-kontrola.jsonl
node --test --test-concurrency=2 one/czeslaw*.test.mjs one/wieslaw*.test.mjs
```

Do odtworzenia bazy skopiuj katalog odbior-wieslaw do katalogu one osobnego checkoutu bazy i usuń wyłącznie parametr tylkoRozmowa:true z egzamin.mjs. Zapisz pliki przed-a.jsonl, przed-proba.jsonl i przed-kontrola.jsonl. W katalogu z sześcioma logami utwórz folder Wieslaw i uruchom Pythonem 3 plik ocena.py. Kodowanie audytu dotyczy tej sesji. Zmiana treści wymaga ponownego przeglądu.
