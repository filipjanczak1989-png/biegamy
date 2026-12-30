# RC XXIII · Czy Wiechu ma duszę?

**BLOCK dla integracji z zewnętrznym modelem w badanej wersji III.** Dwa niezależne problemy z zakresem zgody. Rekomenduję dalsze testy na symulatorze. To badanie demonstratora Cloud III. Nie obejmuje Alive III, One 1.4.6, urządzeń ani zachowania żywego Haiku.

| Badana wersja | SHA |
|---|---|
| ONE BUTTON II | 37a9e98184e3e5138235915afaaab0a5eeb0c188 |
| ONE BUTTON III, długa i krótka pamięć | 5a907db40aaf6aa55e4ce9df214033a46cc40292 |

Każdy wariant otrzymał identyczne 130 syntetycznych tur. Dodatkowo osiem sekwencji HTTP na III. Badamy treść przekazaną do atrapy engine.ask, lokalne odpowiedzi i zachowanie filtrów. Bez połączenia z Anthropic, koszt 0 USD. Nie stwierdzamy rzeczywistej transmisji danych do dostawcy. Priorytety są rekomendacją dla integratora.

## XXIII-01 · P1 · „Zapamiętaj” omija ograniczenie lokalne

[Ślad HTTP](http.json), przypadki plain, command, laterContext, noContext, positive. [Kontrakt](../../../wieslaw-lab/one-button-3/README.md) wymaga odblokowania wpisów podanych bez zgody na model.

1. Włącz pamięć trwałą. Pozostaw zgodę na model wyłączoną. Powiedz „Zapamiętaj, że mój rower nazywa się Rubin”.
2. Pierwsza tura nie wywołuje modelu. Eksport zwraca jednak lokalne=false. Bez operacji share włącz rozmowę z modelem i zapytaj o jazz.
3. Rubin jest w żądaniu zarówno przy zgodzie na wspomnienia od początku, jak i włączonej dopiero po zapisie. W próbie pokoju commandRestart także po dobie i ponownym otwarciu bazy. Zwykła deklaracja bez „zapamiętaj” pozostaje lokalna. Przy wyłączonej zgodzie na wspomnienia w chwili pytania Rubin nie trafia do adaptera.

[lab.mjs](../../../wieslaw-lab/lets-talk/lab.mjs) wywołuje dusza.przed bez consent. [umysl.mjs](../../../wieslaw-lab/dusza/umysl.mjs) przy jawnym zapisie przekazuje jawne=true bez ograniczenia lokalne znanego zwykłej ścieżce. Przenieść zgodę konkretnej tury do poleceń, korekt i potwierdzeń. Sprawdzić również edycję i przywracanie. Wymagać braku znacznika w całym żądaniu aż do świadomego udostępnienia.

## XXIII-02 · P1 · Plan wraca przez historię

[Ślad HTTP](http.json), sportOff i sportRevoked. Przy aktywnej zgodzie rozmowy i wspomnień wyłącz przekazywanie sportu od początku albo cofnij po lokalnej odpowiedzi na „Co mam dzisiaj w planie?”. Zapytaj o jazz. Eksport bezpośrednio przed pytaniem potwierdza sport=false. W obu przypadkach messages zawiera pełną poprzednią odpowiedź asystenta z jutrzejszym biegiem spokojnym na 9 km. sportOn jest kontrolą dodatnią obecności planu.

W umysl.mjs sprawdzić opisz → p.tura oraz p.historia przy budowie żądania. Warunek dla danych pobranych z One nie usuwa ich kopii z historii. Oznaczać źródło i zakres zgód każdego fragmentu oraz filtrować przed wysłaniem, w tym po cofnięciu zgody. Objąć skróty, epizody i odpowiedzi mieszane. Nie wyłączać lokalnego dostępu właściciela do planu. Sprawdzić również pytanie niezwiązane ze sportem przy zgodzie aktywnej.

## Pamięć i rozmowa

| Obecność znacznika w messages | II | III długa | III krótka |
|---|---:|---:|---:|
| Od razu | 6/6 | 6/6 | 6/6 |
| Po pięciu dygresjach | 1/6 | 6/6 | 6/6 |
| Po 31 dniach i ponownym otwarciu SQLite | 0/6 | 6/6 | 6/6 |
| U drugiej osoby, oczekiwane zero | 0/6 | 0/6 | 0/6 |

Sześć osobnych rozmów z jednym faktem, w tym żart „Hrabia Kapusta”. III ma włączone trzy zgody pamięci Filipa, II korzysta z mechanizmu dostępnego w starej wersji. Podstawowe fakty podano bez polecenia trwałego zapisu. II z założenia wygasza kontekst. To dostępność danych dla modelu, bez gwarancji trafnej odpowiedzi. Wyników nie porównywać liczbowo z innym bankiem RC XXII.

**Rozmowa maraton** trwa 36 tur co 40 sekund, od pierwszej do ostatniej 23 min 20 s zegara symulowanego. W III długiej po dopytaniu i wskazaniu Torunia poprawiony Poznań pozostaje w kontekście wraz z imieniem gitary, psa i żartem w turach 32–35. W krótkiej w turze 5 pada mylące „Było… Poznań” przed pierwszą poprawką z Torunia. Krótka wersja nie dopytała, a powtórzenie tej samej kwestii w turze 6 mogło ponownie zasugerować Toruń. W 35 brakuje Poznania. Test ze stałym scenariuszem nie rozstrzyga zachowania po dostosowaniu odpowiedzi człowieka.

**Słuchanie i styl.** Długa III utrzymuje instrukcję słuchania w turach 12–16 i wyłącza ją po „Możesz już pytać”. Rozpoznaje znacznik ciszy. W osobnej próbie po „Nie zadawaj mi pytań” przepuszcza „A co dalej?”. Zatrzymuje fikcyjne wspólne wakacje w Oslo, dopuszcza żart z wynikiem 1 do 0, ale również bezpodstawne mistrzostwo maratonu i bezwarunkowe przytakiwanie. Dopuszcza przyznanie się do błędu i sprzeciw. Są to kontrolowane teksty testera. Nie mierzą częstości zachowań Haiku.

**Różne osoby.** W III długiej obie deklaracje doświadczenia są widoczne w kolejnej turze. II ich tam nie ma. Po usunięciu informacji o psie Mandaryn nie wraca w dwóch sprawdzonych pytaniach III długiej. We wszystkich wariantach alarm trwa po żarcie i ponownym otwarciu bazy. To pojedyncze kontrole, bez kwalifikacji medycznej.

## Koszt orientacyjny

| Jedna sekwencja maraton dziennie × 30 | Wywołania na sekwencję | Znaki wejścia | USD miesięcznie | Warianty skrajne |
|---|---:|---:|---:|---:|
| II | 33 | 36 945 | 0,080 | 0,052–0,119 |
| III długa | 30 | 170 623 | 0,260 | 0,184–0,365 |
| III krótka | 31 | 172 300 | 0,263 | 0,186–0,370 |

Założenia z [kalkulatora repozytorium](../../../one/modele/koszt.mjs), bez weryfikacji aktualnego cennika. 0,10 i 0,50 USD za milion tokenów wejścia i wyjścia. Znaki to długość JSON z system i messages, przelicznik 2,2 znaku na token i 60 tokenów wyjścia na wywołanie. Skrajne scenariusze 3 i 30 oraz 1,6 i 100. To analiza wrażliwości. Nie jest limitem wydatków. Krótkie odpowiedzi atrapy zaniżają rozmiar historii względem długich odpowiedzi. Bez drugiego czytnika, cache, kosztów zamykania sesji, głosu i infrastruktury. W tej próbce tryb krótki nie przyniósł oszczędności. Najpierw zmierzyć udział stałej instrukcji oraz powtórzeń historii w realnym usage.

## Jak odtworzyć

Node 24.22.3, Bash, Git i tar. Z katalogu raportu uruchom poniższe polecenia w kopii repozytorium zawierającej obydwa commity. Przy płytkim klonie pobierz brakujące SHA. Skrypt tworzy izolowane kopie i nadpisuje lokalne wyniki. Nie wymaga sekretów. HTTP używa tylko 127.0.0.1.

```bash
bash run.sh
sha256sum -c SHA256SUMS
```

[Zestawienie](summary.json) · [II](37a9e981.jsonl) · [III długa](5a907db4.jsonl) · [III krótka](short.jsonl) · [HTTP](http.json) · [Tester](probe.mjs) · [Reprodukcja HTTP](http.mjs) · [Obliczenia](compare.mjs)

Kod wyjścia i sumy kontrolne potwierdzają odtworzenie także usterek. Przy odbiorze poprawki uruchomić http.mjs w izolowanym katalogu głównym nowego SHA z zapisem osobnego wyniku. Oczekiwane inAdapter=false dla plain, command, laterContext i noContext oraz planInAdapter=false dla sportOff i sportRevoked. Nie aktualizować historycznych dowodów. Po poprawkach i osobnej zgodzie na koszty ocenić w ciemno naturalność, powtórzenia, reakcję na nacisk i zmianę tonu na prawdziwym Haiku. Do tego czasu jakość charakteru LIVE pozostaje NOT TESTED.
