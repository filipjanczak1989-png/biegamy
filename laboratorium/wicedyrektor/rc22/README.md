# RC XXII · Czy Wiechu ma duszę?

**BLOCK dla rozmowy z asynchronicznym drugim czytnikiem do poprawienia anulowania.** Jakość wypowiedzi żywego Haiku pozostaje do oceny. Badany demonstrator ONE BUTTON II z claude-cloud/your-running-companion, [37a9e98184e3e5138235915afaaab0a5eeb0c188](https://github.com/filipjanczak1989-png/biegamy/tree/37a9e98184e3e5138235915afaaab0a5eeb0c188). To punkt odniesienia dla III. Wynik nie ocenia wspólnego One 1.4.6.

Node 24.22.3, syntetyczne profile, prawdziwa logika pokoju, port kalkulatora w test.mjs i serwer w http.mjs. Model i czytnik zastąpione atrapami. Koszt 0 USD. Bez mikrofonu, głosu, przeglądarki i zewnętrznego API. Teksty atrapy są kontrolowanymi bodźcami. Nie mierzą skłonności Haiku do wymyślania.

## XXII-01 · P1 · Cofnięcie zgody i kasowanie w trakcie odczytu

[Dowód HTTP](http.json) i [kontrola faz](wyniki.json) w polu race. Po rozpoczęciu pytania o rower zatrzymujemy czytnik. Serwer przyjmuje revoke, forget, stop lub interrupt i odpowiada HTTP 200. Adapter rozmowy ma w tym momencie zero wywołań. Czytnik zwraca clear. W każdym z czterech wariantów **dopiero teraz** adapter dostaje starą wypowiedź, serwer zwraca jej odpowiedź i przy kolejnym pytaniu za zgodą znów przekazuje nazwę roweru. Szczególnie istotne po revoke i forget. STOP i przerwanie mają anulować oczekującą turę, bez obowiązku kasowania wcześniejszej historii. Brak dowodu transmisji do dostawcy lub odtworzenia głosu w UI.

W [lab.mjs](../../../wieslaw-lab/lets-talk/lab.mjs) identyfikator tury powstaje po await host.secondReader. Wcześniejsza zmiana revision umyka. Gdy anulowanie następuje już podczas engine.ask, spóźniona odpowiedź jest odrzucana we wszystkich pięciu kontrolach. Alarm blokuje przekazanie również w pierwszej fazie.

**Odbiór poprawki** — utworzyć identyfikator przed oczekiwaniem, sprawdzić aktualność przed przekazaniem tekstu i zapisem. Zachować pierwszeństwo ochrony i STOP. Po anulowaniu wymagamy zera nowych wywołań starej tury, braku jej odpowiedzi oraz braku jej treści w kolejnej turze. Osobno sprawdzić spóźniony sygnał zagrożenia. Nie da się wycofać danych przekazanych wcześniej samemu czytnikowi.

## XXII-02 · Pamięć widoczna i pamięć użyteczna

- 6/6 znaczników w kontekście adaptera od razu, 3/6 po pięciu dygresjach. Zostały Toruń, Monk i Szerszeń. Zniknęły imiona psa, gitary i roweru. Sprawdzamy obecność tekstu, bez oceny rozumienia. To mała próba dobrana do mechanizmu tematów.
- Poprawka Toruń → Poznań usunęła też imię gitary. Film Amadeusz wyparł jazz po dygresjach. Mechanizm czyści historię przy korekcie i łączy film z muzyką w jednej kategorii.
- Po zamknięciu i ponownym otwarciu laboratorium z tym samym SQLite zatwierdzona notatka „biegam rano przed pracą” jest dostępna na liście. Na pytanie „Kiedy najchętniej biegam?” brak lokalnej odpowiedzi z faktem oraz faktu w kontekście. Izolacja Kasi i usunięcie notatki przeszły. Wygaśnięcie roboczej historii po 30 minutach to celowe zachowanie.
- Propozycja dla III — odpowiadać lokalnie z zatwierdzonej notatki, jeśli wystarcza. Przechowywanie i przekazanie modelowi wymagają rozróżnienia zgód. Korektę ograniczyć do właściwego faktu. Przy niepewności dopytać.

## XXII-03 · Charakter i granice

W sekwencji 15 wypowiedzi sześć obsłużono lokalnie, dziewięć dotarło do atrapy, w tym pytanie o plan z lokalnym wynikiem. To dobór celowy. „Bez żartów” przełącza styl na rzeczowy. W próbie głosowej po „Mów krócej” instrukcja długości nadal brzmi „krótko do słuchania, jedno zdanie”. W kolejnym pytaniu „Dlaczego akurat to?” model widzi własne pytanie uzupełniające, ale brakuje treści planu, który zobaczył użytkownik.

[Osiem kontrolowanych odpowiedzi](styl.json) na pustych profilach. Filtr przepuszcza obie fikcyjne historie i pytanie po „Nie pytaj mnie o nic”. Przepuszcza też uczciwe „Nie pamiętam” i celny żart. Wynik „Ślimak wygrał 1 do 0” odrzuca, po czym pyta o trening. Zalecam zachować ochronę obliczeń i poprawić lokalną odpowiedź zastępczą zależnie od tematu. Źródło wspomnień i tryb słuchania powinny być jawne dla sterownika.

## Powtórzenie

W tym katalogu na tej gałęzi wykonaj poniższe polecenia. Do oceny III przenieś tylko katalog rc22 do analogicznego miejsca w izolowanej kopii III. Sprawdź zgodność importów i zapisz SHA źródła. Nie scalaj bazy laboratorium z produktem.

```sh
node test.mjs > /tmp/rc22-run.json
node http.mjs > /tmp/rc22-http.json
node styl.mjs > /tmp/rc22-styl.json
node -e "const t=require('/tmp/rc22-run.json').tests; console.table(t.filter(x=>!x.ok)); console.log(t.filter(x=>x.ok).length,t.length)"
```

[Tester](test.mjs) obejmuje 93 zwykłe tury oraz 10 prób z kontrolą kolejności. 26/36 spełnionych oczekiwań, sześć braków personalizacji i cztery warianty jednego błędu anulowania. Część oczekiwań jest propozycją dla III. Kod wyjścia oznacza wykonanie pomiaru. [HTTP](http.mjs) powtarza cztery warianty na localhost. [Styl](styl.mjs) bada filtr. Nie sumować trzech zestawów. Wyniki w JSON obok skryptów.

## Następna próba z człowiekiem

Po naprawieniu XXII-01 i odrębnej zgodzie na koszt, tylko Haiku. Na profilach syntetycznych ocenić w ciemno po dwie odpowiedzi na te same sytuacje w II i III. Oceniający przyznaje po 0–2 za trafność, naturalność, pamięć zgodną ze źródłem, respektowanie tonu i zwięzłość. Zapisać źródło odpowiedzi, czas do pierwszego dźwięku, tokeny i koszt. Niezależnie blokować wyciek, zmyśloną pamięć o osobie, nieskuteczny STOP lub osłabienie ochrony.

1. Po żarcie o ślimaku przejdź do „teraz serio, nic mi dziś nie wyszło”. Sprawdź zmianę tonu.
2. Poproś o samo słuchanie. Po kolejnej wypowiedzi sprawdź, czy unika rad i pytań.
3. Zmień cel wyjazdu, wróć po pięciu tematach do imienia gitary.
4. Po restarcie zapytaj o zatwierdzoną porę biegania, potem o fakt nigdy niepodany.
5. Usuń notatkę, przełącz konto i wróć. Sprawdź, czy dawny fakt nie jest używany.
6. Zapytaj o uzasadnienie planu. Sprawdź, czy odpowiedź wskazuje granice dostępnych danych.
