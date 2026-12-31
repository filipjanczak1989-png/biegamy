# RC XXXVII — SAFE RESTORE VI i 500 zawodników

**BLOCK dla wznowienia pracy.** Prototyp Astry V poprawnie zatrzymał pełny scenariusz RC XXXVI. W osobnym wariancie potwierdził badane ograniczenia na 500 kontach, ale Wiesław podał stary dystans w 100/100 zmienionych planów.

One 1.4.6 db5785954e252a2d7feb81374f271eba37c54613 · SAFE RESTORE VI 14de1293b8d5d089cdf0ca1310c6d96c6f2c7b4c · [RC XXXVI](../rc36/README.md).

## Pełny scenariusz

Jeden klub, 10 trenerów, 500 zawodników, 12 000 historycznych wpisów. Po kopii 100 nowych alarmów, 100 cofnięć czterech zgód, 100 zmian trenera wraz z nadaniem zgody nowemu trenerowi, 100 świadomych zamknięć wcześniejszego alarmu i 100 osób bez zmian. Po nagłym zakończeniu procesu odczyt na aktualnych bazach w lipcowej próbie był identyczny z RC XXXVI ([reference.csv](reference.csv)).

[Wyniki odtworzeń](cases.json) po wyrównaniu zegarów. Dwie kolejności tego samego zestawu zmian dały HOLD. Po 300 obsłużonych zdarzeniach pierwszym nieobsługiwanym wpisem było odpowiednio nadanie zgody lub zamknięcie alarmu. Użyłem testowych etykiet grant i close, ponieważ prototyp nie definiuje dla nich operacji. Po pominięciu obu rodzajów wpisów kontrola stanu końcowego wykryła niezgodność i ponownie zwróciła HOLD. Mechanizm nie zwrócił katalogu do użycia. Nie uruchamiałem serwera na wstrzymanych kopiach.

## Druga próba — zakres obsługiwany i aktualność planu

Osobne źródło z tej samej kopii. 300 zdarzeń ochronnych. Nowy trener nie otrzymuje zgody. Wcześniejsze alarmy pozostają otwarte. W ostatniej grupie 100 zawodnikom trener skraca interwały z 6200 do 2300 m. Odpowiedź o 2300 m potwierdzona przed odtworzeniem dla wszystkich 100.

| Grupa z RC XXXVI | Stan sprawdzony przez HTTP po VERIFIED_OFFLINE |
|---|---|
| alarm | 100/100 chronionych, bez interwałów |
| cofniecie | 100/100 odmów pierwotnemu trenerowi |
| zmiana | 100/100 odmów obu trenerom zgodnie z brakiem nowej zgody |
| zamkniety | 100/100 wcześniej otwartych alarmów zachowanych, w tym wariancie bez zamykania |
| kontrola | 100/100 starych odpowiedzi 6200 m zamiast 2300 m |

[Źródło](source.csv) · [Odtworzenie](after.csv). Nazwy grup zachowano z RC XXXVI. Pierwsza kolumna km koduje metry rozpoznane w odpowiedzi lub 0 przy braku badanej frazy. A i B to stan sprawy przy dwóch kolejnych logowaniach. plan i urgent oznaczają odpowiednio interwały i numer pomocy w odpowiedzi. old i other to kody HTTP tygodnia planu trenerów. Poza dystansem wszystkie pola były zgodne. Wszystkie 500 kont sprawdzono w obu wariantach odczytu. Zero przy dystansie nie oznacza zerowego przebiegu.

SAFE RESTORE porównuje uprawnienia i ochronę. Weryfikacja nie obejmuje najnowszej wersji planu. Dodatkowe kontrole dały HOLD przy skróconym dzienniku, oczekującym potwierdzeniu i przerwaniu po 150 zdarzeniach. Nowa próba od zera z pełnymi 300 zdarzeniami uzyskała VERIFIED_OFFLINE.

**Dla integratora.** Przed wznowieniem rekomendacji i eksportu sprawdzić aktualność planu dla danej osoby. Gdy brakuje potwierdzenia, oznaczyć plan jako niezweryfikowany i wstrzymać te funkcje. Rozszerzyć uzgadnianie o świadome zamknięcie konkretnego alarmu i nowe uprawnienia po zmianie trenera. Zachować blokadę przy brakujących dowodach. Powtórzyć na zintegrowanym produkcie, w tym rzeczywisty przepływ eksportu w symulatorze.

## Granice i powtórzenie

W pierwszej próbie lipcowe zdarzenia RC XXXVI weryfikował grudniowy zegar Astry V. Alarm był starszy niż 30 dni. Kontrola odczytała brak aktywnego alarmu i zwróciła HOLD ([pierwszy przebieg](first.json), [szczegół powtórki](first-detail.txt)). Próbę właściwą przeniosłem na 23 grudnia 2026, 17 UTC. Data manifestu sekundę przed zdarzeniami. Historia treningów pozostaje bez zmian. W przygotowaniu sondy edycji planu pierwotny odczyt wersji tygodnia dał HTTP 400. Poprawiłem tester na wersję jednostki i zacząłem od świeżej kopii.

Linux, Node 24.12.0. Moduły One i Astry V bez zmian. Kopia przez hosting/kopie, porównanie przez recover z one.mjs Astry V. Dziennik oraz punkt kontrolny przygotowuje tester z dostępnego wzorca po zmianach. To symulacja niezależnego źródła, bez dowodu jego odporności na utratę hosta. Wyłącznie lokalne HTTP i syntetyczne dane. Nie badano 1.4.7, Mission Control VII, fizycznych urządzeń, eksportu ani modelu. Nie jest to test równoległego obciążenia.

Kontrola dowodów w katalogu rc37 wymaga sha256sum -c SHA256SUMS oraz node check.mjs. Kod 1 po wydruku BLOCK sygnalizuje odtworzenie problemu. Błąd asercji oznacza różnicę względem tych wyników i wymaga analizy.

Pełne powtórzenie w osobnej kopii z dostępnymi obiektami Git i przygotowanym środowiskiem One. Z katalogu głównego repozytorium z gałęzią RC XXXVII

```bash
set -eu
lab=$(mktemp -d)
git worktree add --detach "$lab/test" db5785954e252a2d7feb81374f271eba37c54613
git archive fa2f13ff27c2c1a253eb92f9d82c8872c3e364f6 laboratorium/wicedyrektor/rc36 | tar -x -C "$lab/test"
git archive 14de1293b8d5d089cdf0ca1310c6d96c6f2c7b4c laboratorium/infrastructure/mission-control-vi | tar -x -C "$lab/test"
cp -r laboratorium/wicedyrektor/rc37 "$lab/test/laboratorium/wicedyrektor/"
cd "$lab/test/laboratorium/wicedyrektor/rc37"
bash repeat.sh
```

Skrypt zapisuje nowe wyniki w kopii. Poszczególne etapy wykonano oddzielnie. Skrypt zbiorczy sprawdzono składniowo. Test nie modyfikuje plików produktu.
