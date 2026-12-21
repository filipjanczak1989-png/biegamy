# FIT Approval Gate • APP-005 • One

Odbiór `aecfd19b4903791e6ebd63c31889fd326d17b320`. Stan początkowy 00a782ae. Rekonstrukcja telefonu 816ccf4a, kod aplikacji dc517309, zmiany wyłącznie w dwóch skryptach mutacji aecfd19b. [Widok po zatwierdzeniu](widoki/fit-zatwierdzony.jpg).

## Podłączenie dla Klaudiusza

Porównanie z Convergence `518171eabe4c1d05ff9cc68d16f654b2f47b6cc2`. Zachowaj jeden obiekt usług klubu i jedno połączenie SQLite. Przekaż `uslugi.importy.odczyt` po `uslugi.wyniki` do platforma i `import:uslugi.importy.port(p)` obok portu pojedynków. Zachowaj wspólną projekcję obrazImportu oraz sprawdzanie rewizji One także przy korektach. Po połączeniu uruchom na docelowym SHA oryginalny odbiór z flagą wymagającą zapisu. Ten checkpoint nie zmienia Convergence.

1. Zawodnik zapisuje przypisanie okrążeń przez importFit. Osobno w historii wybiera „Moje wpisy FIT i GPX”, „Sprawdź zapis FIT w dzienniku” i „Potwierdzam dodanie FIT do dziennika”. Anulowanie pozostawia sam pomiar.
2. Port udostępnia kontekst, wykonaj i `zatwierdz(sesja,{id,plan,wersja,klucz},potwierdz)`. Id pochodzi z rejestrFit i wiąże format, organizację, zawodnika, trenera i plan. Plan jest numerem wersji zlecenia. Wersja oznacza kolejność partii w tym planie. Klucz to 1–64 znaków ASCII z zestawu liter, cyfr, podkreślenia i łącznika. Kontrola potwierdz jest synchroniczna i w razie utraty uprawnień ma rzucić wyjątek przed COMMIT.
3. Serwer odtwarza partię i porównuje etapy z historią. Wymaga aktualnego planu, czynnej współpracy i przypisania, zamknięcia sesji i kompletu pomiarów dystansu i stopera. Czas to odstęp od początku pierwszego do końca ostatniego okrążenia, łącznie z przerwami. Stoper w ms pozostaje osobno, ruch jest nieznany. Sumy w niepełnych metrach lub sekundach blokują zapis. Dzień według Europe/Warsaw. Brak przypisania na podstawie kilometrażu. Wejście stanowią znormalizowane okrążenia lokalnego importera biegowego. Serwer nie potwierdza autentyczności pliku, dyscypliny urządzenia ani pochodzenia GPS. GPX pozostaje poza bramką.
4. Przyjęcie i pokwitowanie są zapisywane razem w BEGIN IMMEDIATE. Odpowiedź portu obejmuje id, plan, wersja, stan (zatwierdzona lub duplikat), dostawca, wpis i dziennik. Ten ostatni numer to rewizja przy decyzji. Klucz obejmuje też organizację, zawodnika i operację. Powtórzenie nie zwiększa wyniku. Korekta wymaga ponownej decyzji z nowym kluczem. Do niej obowiązuje poprzedni zatwierdzony wpis. Wycofanie przypisania FIT dopisuje wycofanie wpisu w jednej transakcji z pomiarami. Nie usuwa źródłowej aktywności telefonu.
5. Lokalny POST /v1 w One ma pola sesja, rewizja, typ „heritage” i q zawierające typ „zatwierdzImport” oraz cztery pola referencji. Zwraca tylko stan i dziennik. Dodatkowe pola pomiaru są odrzucane (400), wygasła sesja wymaga logowania (401), niewłaściwa rola lub brak prawa do danych daje odmowę (403), nieaktualna wersja, kolizja lub inny podpis to konflikt (409). W Convergence stosuj kontrakt odpowiedzi jego routera.
6. Operacja podgladFit przyjmuje id, plan i wersja. Nakładające się czasy lub początki w granicach 120 s wymagają rozstrzygnięcia. Przy jednej kolizji rozstrzygnijFit przyjmuje cztery pola referencji, bieżącą rewizję dziennik, pole wybor równe duplikat albo osobny oraz dostawca i wpis wskazujące drugi rekord. Przy kilku kolizjach brak automatycznej decyzji. Nie obsługujemy automatycznej zamiany już zatwierdzonego wpisu w duplikat.
7. Adapter telefonu jest dostępny dla zaufanego hosta przez `k.importy.telefon(p,s,dane)`. Id proba pozostaje zarezerwowane. Zdarzenia są odtwarzane w kolejności wersji według organizacji, zawodnika, dostawcy i ID. Ponowienie pierwotnego importu nie cofa korekty. Po zmianie zgody raport trenera pomija całą historię wpisu zawierającą wcześniejszy zakres zgody.

## Odtworzenie w osobnym klonie

Windows, Node 24.12.0, Git, tar, Chrome. W pełnym czystym klonie przygotuj zależności zgodnie z ODBIOR.md. W tej próbie kopiowano przypięte zależności przez kopiujZaleznosci do lokalnego klonu git clone --shared i weryfikowano je przez przygotuj.mjs.

```powershell
git fetch --no-tags origin codex/biegamy-one-integration codex/biegamy-convergence-lab
git switch --detach aecfd19b4903791e6ebd63c31889fd326d17b320
node one/przygotuj.mjs
node one/odbior-portu-fit.mjs
node one/odbior-restart.mjs
node --test --test-concurrency=1 one/bramka-fit.test.mjs one/rejestr-fit.test.mjs one/korekta-importu.test.mjs one/korekty.test.mjs one/plan-importu.test.mjs one/pomiar-biegu.test.mjs one/terminy.test.mjs
node --test --test-concurrency=1 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs
node one/mutacje.mjs
node one/mutacje-ix.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node one/proba.mjs --biegi --fit
```

odbior-portu-fit tworzy osobny katalog TEMP. W nim umieszcza router Convergence, dodaje powyższe dwa połączenia i oryginalną funkcję wynikiPojedynku do platformy One. Sprawdza zgodność kodu odbioru z Git i uruchamia `node one/heritage/odbior.mjs --wymagaj-zatwierdzenia`. To test połączenia przed scaleniem. W adapterze heritage/one.mjs sprawdzić przed szerszym odbiorem ograniczenia okresu, typu Spokojny oraz podpisu obejmującego poprzedni czas i dzień. Korekt czasu w One nie należy automatycznie uznawać za obsłużone w projekcji Heritage. Próbne cele i odznaki nie kwalifikują wyników produkcyjnych.

## Dowody i ograniczenia

- dc517309 i aecfd19b • osobno po 5186 zaliczonych, 0 błędów, 1 pominięcie (bonus gry z zegarka, migracja poza commitem). Czas 930 i 1888 s. Po 27 składników bez błędów, restart SQLite przez trzy procesy. Celowane 63/63 na dc517309, także w pełnym zestawie aecfd19b.
- Obie wersje • oryginalny scenariusz Heritage 1–17 w TEMP z wymaganym zatwierdzeniem, HTTP 200, jeden bieg 12 km, cel i próbna odznaka. Test HTTP One obejmuje dwie sesje, restart, starą sesję i powtórzenie. Testy portu obejmują też odmowę innej organizacji, błąd przed COMMIT, zmianę zgody, duplikat telefonu, korektę 12000 → 12003 m i wycofanie.
- Pierwsze próby wymagały uzupełnienia plików próby w TEMP i oczekiwania na widok po odświeżeniu w Chrome. Test wykrył ujawnienie liczby dawnych wersji po odnowieniu zgody. Naprawiono projekcję trenera. Na dc517309 mutacje przerwał nieaktualny wzorzec kontroli rewizji. Na aecfd19b wykryto 32/32 i 138/138, w tym sześć nowych mutacji bramki i prywatności.
- Zakres lokalny i syntetyczny. Bez zmian kwalifikacji Androida, Samsunga, fizycznego World, OBS, głosu i zegarka.
- Chrome na obu SHA • anulowanie, jawny zapis, ponowny odczyt, wycofanie, dwie karty. Na aecfd19b przed pierwszym startem zatrzymał nas próg wolnej pamięci. Próba po zwolnieniu RAM przeszła.
