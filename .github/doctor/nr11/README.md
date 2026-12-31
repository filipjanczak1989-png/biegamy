# Czego jeszcze brakuje BiegaMy One?

**Nie wyłączać pierwszej aplikacji.** Stan roboczy 37a8c607edd7fa7e181346180ee07abf129f47ae. Rejestr 0e238c274fb0aeb5de69ba3fc8b09de04668524f wskazuje starsze 1.4.6, gałąź stabilizacji nie nominuje żadnej wersji. Brak wydanie/one-1.4.7 w badanym zestawie. **Pełny AFTER NOT TESTED.** Zachować dotychczasowe blokady do odbioru złożenia.

[20 spraw dla Dyrektora](dyrektor.csv) · [panel do pobrania](index.html) · [mapa](mapa.csv) · [bramki](bramki.csv) · [wyłączenia](migracja.csv) · [menu](kontekst.csv) · [materiały](dostawy.csv) · [JSON](pakiet.json). Otwórz pobrany HTML lokalnie. Odnośniki do logów i CSV wymagają pozostałych plików katalogu.

1. **Codziennie**. Dwa zegary pokazują 02:10. One zapisało 24 zamiast 12 km bez pytania. Kod testu RC39 zwraca 0 również wtedy, gdy decyzja w ogóle się nie pojawiła. XI sprawdza HTTP, saldo i obie decyzje. Łatka 03 na innym drzewie nie zamyka tej próby. Bez Wiesława udało się zgłosić i świadomie wyjaśnić alarm. J17-01 pozostaje poza zgodą na włączenie rozmowy.
2. **Przejście**. Pięć osób, po 15 biegów w całym zespole po każdym uzupełnieniu, 115 020 m i 45 pozycji odznak. Najstarsza kopia dała 5 wpisów. Pozostałe 10 dodał tester. Sprawdzono uprawnienia, bieżące plany i alarm przy zachowanym świadku. Nie dowodzi to odzyskania całego komputera. Zachować archiwum klasyfikacji. Zbadany zamknięty Bieg Mikołajkowy pozostał zgodny, pełna kolejność wszystkich historycznych startów niezweryfikowana. Odznaka po korekcie zostaje, aktualny warunek oceniany osobno.
3. **Utrudnienia**. Ochrona znika w 30. dobie. Potrzebna decyzja o retencji i wcześniejszych wysyłkach. Nadal wymagane próby urządzeń. Bez przywracania zgód na podstawie dawnego stanu.
4. **Później**. Zachować dawne listy radia, wyniki gry i okładki zgodnie z prawami do treści.
5. **Eksperyment**. Native Run ma osobny kod. Testy Arena, World i wydarzeń nie dowodzą dostępności publicznej.

## Dla Klaudiusza I

Dane syntetyczne. 29 grup XI, 24 PASS w opisanym zakresie, 2 BLOCK, 3 INCOMPLETE. Brak zgody na migrację bez uzgodnienia licznika. Stara akcja Dla Fabianka przed wyrównaniem 12 771 zamiast 4257 m. Po świadomym wyłączeniu, cofnięciu decyzji i ponownym wyborze oba wyrównania każdego stanu dały 4257 → 12 771 → 4257. Po korekcie 5021 m, po ukryciu w One stara akcja nadal 5021 m. BLOCK dotyczy parytetu przed decyzją Dyrektora. Ulica osobno, bez oceny wpłat. Surowe meter5 zwraca 1 we wszystkich czterech scenariuszach, obejmuje też stan przed uzgodnieniem. PASS undo i edit dotyczy wyłącznie określonych w verdict.py punktów po wyrównaniu. Data w paczce zmieniona z 18 na 13 grudnia przy identycznych 4257 m, a One pozostaje przy 18. Po usunięciu u źródła nadal 4257 m w One. Potwierdzono wybór dla synchronizacji zegarka, brak takiego dowodu dla powtórki paczki.

Wyniki first, second, third, fourth zachowują kolejność. Pierwsze pominięcia PostgreSQL oraz błędy uruchomienia poza Europe/Warsaw zostały w logach. Patrz heritage/reguly.mjs:124 i postep.mjs:12. Powtórki z PostgreSQL 17 oraz wymaganym TZ są osobne. Pierwsza nawigacja zakładała stałe menu po wejściu w kalendarz, druga współdzieliła stan karty. Ostatnia otwiera nową kartę, używa widocznych przycisków i odczytuje powrót w 18 przypadkach. Wykorzystanie pakietu działa w miejscu. Zmiana nagłówka nie jest dla niego właściwym kryterium. Wersje testera zachowane pod nazwami first_, second_ i third_. Dziennik w laboratoryjnym selektorze kont po F5 wymagał logowania. Po nim jeden wpis 5427 m i 2160 s z właściwym CSV. Nie potwierdzono martwego przycisku na podstawie samego timeoutu.

historia.csv zachowuje treść 675 wierszy X. Pozostałe warstwy nakładają się. mapa.csv łączy 675 + 206 + 29, bez sumowania funkcji. Pierwsze BiegaMy 51cdcf41 i materiały 1.4.2 są dowodami historycznymi. Przypisanie obszaru i proponowane wejście są heurystyczne, 108 pozycji wymaga przypisania. Spośród 901 etykiet 157 ma dosłowny odpowiednik, 744 wymagają przeglądu, to nie liczba braków. Analiza statyczna pomija m.in. dynamiczne etykiety. Źródła dowodów X względem ../nr10/evidence. 51 obszarów uzupełniono o mobilność, rekomendacje i Native Run. Stan manifestu opisuje dopuszczenie w kodzie. Dotychczasowe FAIL nie otrzymują automatycznego PASS. Raporty RC34–39 pod laboratorium/wicedyrektor/rcNN/README.md na SHA w dostawy.csv. Bez powtórki testów 500 osób i banków Janusza.

## Jeden pełny AFTER

1. Użyć dwóch czystych kopii repozytorium i pełnej historii, także obiektów RC, 51cdcf41 i SHA z nr8/versions.txt. Wymagania jak w ../nr10/README.md. Node 24.12.0, Python z Playwright, Chromium, Chrome, PostgreSQL 17, Caddy, Tesseract, rsync. W kopii narzędzi sprawdzić SHA256SUMS. QA oznacza absolutną ścieżkę do nr11.
2. Z katalogu głównego kopii produktu po nominacji wykonać poniższe polecenia. Wymagany pusty, jeszcze nieistniejący katalog wyników poza repozytorium.

```bash
git fetch origin
git worktree add --detach /tmp/odbior-one "$SHA"
cd /tmp/odbior-one
export TZ=Europe/Warsaw BM_FILM=0 BM_CHROMIUM=/usr/bin/chromium
export BM_PG_BIN=/usr/lib/postgresql/17/bin NR10_CHROME=/usr/bin/google-chrome
export PATH="$BM_PG_BIN:$PATH"
node one/instaluj.mjs
python3 -B "$QA/after.py" "$SHA" /tmp/wyniki-XI
```

3. Odczytać receipt.json, XI/decision.json oraz X/decision.json. Kod 1 z BLOCK wymaga analizy, 2 oznacza niepełność. Brak receipt lub finished różne od true oznacza brak pełnego przebiegu. Pierwszy czerwony wynik nie wyłącza drugiej grupy. Odmowa bieżącego SHA w evidence/refusal.log. Historyczne kryteria X pozostawić jawne także przy zmianie umowy produktu. Opis dla Dyrektora i materiał dostaw dotyczy 37a8c607, po nowym złożeniu ocenić go ponownie. Nie wdrażać automatycznie.
4. Lokalnie bez badania produktu: python3 -B verify.py . sprawdza pakiet i panel. rebuild.py odtwarza tylko decyzję roboczą z zapisanych logów, w prywatnej kopii narzędzia. verify.py wykrył 5/5 kontrolowanych uszkodzeń, 0 fałszywych alarmów w 5 sparowanych porównaniach. Nie jest to miara wszystkich bramek.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
