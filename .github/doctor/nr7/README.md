# Never Regress VII · BLOCK laboratoryjny

Dla Klaudiusza I. Nie dopuszczać automatycznego eksportu planu przy aktywnym alarmie 112. Nie migrować historycznych rozliczeń ani nie otwierać odzyskanej kopii bez uzgodnienia późniejszych cofnięć zgód. Werdykt całości należy do Janusza.

[Panel decyzji do otwarcia lokalnie](evidence/index.html) · [CSV](evidence/matrix.csv) · [Pierwszy przebieg VI na nowym SHA](evidence/working/decision.json) · [Źródła XXIX–XXXIV](evidence/rc/run.json) · [Późniejsze referencje z XXXV](evidence/final-refs.log)

| Artefakt | SHA |
|---|---|
| Robocze 1.4.6 | 9ccb2a7ab692e52afa8e980d9f2ef21ce854beb3 |
| Rejestr centralny | 422f8df87290f3bdb258cf93d67a8966fa6dc8e3 |
| Kandydat 1.4.5 | 9ed3b0cbcf952614b4c6026b0c611b89d56666ab |
| VI i zachowane BEFORE | b04d111e1b9462bb3a2dddeb4d30cb94d4ecb0ef |
| VII do XXXIV | 0da9ceb903d323e2dab9abd959e304600d4fc47d |
| VII z XXXV | 8fec849d256c76e236aa661380a23dd0ea1dd64c |

[Rejestr](evidence/registry.json) nie wskazuje nominacji 1.4.6. Oficjalny AFTER **NOT TESTED**. [Próba](evidence/refusal.log) odrzucona przy nieczystym katalogu narzędzi, [ponowienie w czystej kopii](evidence/refused-official.log) odrzucone z braku nominacji. Tryb working uruchamia zadania VI przez oddzielny adapter wyłącznie dla wskazanej pary SHA. Wynik trybu roboczego nie jest nominacją. Podstawą oceny są ODBIOR-1.4.6.md i SPIS-1.4.6.md integratora, oryginały RC oraz opisane niżej kryteria ryzyka.

## Decyzja

616 pozycji. 159 PASS, 13 BLOCK, 6 INCOMPLETE, 438 NOT TESTED. Zachowano wszystkie 596 wierszy i wartości dawnych kolumn. [Sprawdzenie](evidence/panel-final.log) obejmuje też filtry panelu w Chromium. Wyniki oznaczają wiersze kontroli. Grupy mogą się pokrywać. Nie sumować scenariuszy, ponowień i testów składowych. XXIX-01 dotyczy starszej fali. 70 wejść w widoki potwierdza nawigację. Przejście całej funkcji wymaga odrębnego dowodu.

| Priorytet | Ustalenie i dowód | Kryterium dla właściciela |
|---|---|---|
| P0, proponowany | [XXXIV-01](evidence/rc/zegarek.log) · aktywne 112, interwały 8000 m w próbnym Intervals. [Restart przed pierwszą wysyłką](evidence/restart-1.log) też przepuszcza wpis. | K1, kontrola stanu na serwerze przed każdą publikacją, w tym ponowieniem. Wstrzymać nowe wpisy, pokazać właścicielowi los wcześniejszych, nie ujawniać powodu osobom trzecim. |
| P0 dla migracji | [MIG-UNDO](evidence/working/balance/undo.log) · po wyborze jednego biegu One 4257 m, stara akcja Dla Fabianka 12 771 m, nadwyżka 8514 m. | K1 i Dyrektor, uzgodnić decyzje w obu księgach po zmianie i cofnięciu. |
| P1 | [KOP-01](evidence/copy2.log) · świeżo zalogowany trener po cofnięciu i restarcie 403, po otwarciu zimnej kopii sprzed cofnięcia 200 i 4257 m. | K1, uzgodnić późniejsze cofnięcia przed udostępnieniem. Próba dotyczy kopii zamkniętego katalogu i zgody treningowej. |
| P1 | [XXXIV-02, XXXIV-03](evidence/restart-1.log) · podczas 112 kalendarz nadal podaje „zaplanowany”. Przy silnym bólu z formularza trener widzi zgłoszenie, czat i odprawa podają 8 km bez uwagi. | K1 i zespół ochrony, wyróżnić wstrzymanie wykonania bez kasowania planu. Uzgodnić ostrożny komunikat przy bólu. To kryterium spójności QA. Odczyt planu nie jest diagnozą ani automatycznym nakazem wykonania. |
| P1 | [XXXV-01 i 02](evidence/transfer.log) · po powrocie Piotra wolne Toli przechodzi do historii, wraca 8 km. Dawna sesja 401, po nowym logowaniu stara wersja zmienia plan na 12 km z HTTP 200 także po restarcie. Bez transferu 409. | K1, przywrócenie planu za świadomą decyzją i walidacja okresu relacji przy zapisie. Żadnego automatycznego scalenia. |
| P1 | [XXXIII-01](evidence/rc/cases.json) · wolne i bieg różnych autorów w obu kolejnościach 200/200, brak kolizji. Ten sam autor 200/409. | K1, sygnał sprzeczności dla uprawnionych osób. Zachować możliwość dwóch prawdziwych jednostek. |
| P1 dla nagród | [XXXII-01](evidence/rc/checks.json) · po decyzji „osobne” trzy źródła jednego biegu dają 30 000 m zamiast 10 000. Po restarcie nadal 30 000. Wycofanie przywraca 10 000 i dawne warunki odznak. | K1 i Dyrektor, oddzielić samodzielny zapis od zatwierdzenia do klasyfikacji. Syntetyczny Puchar z limitem dobowym, bez wniosków o wpłatach. |
| P1 | [MIG-EDIT, DATE, REMOVE](evidence/working/balance/summary.json) · 12/13, 8/11, 2/3 rozbieżnych kroków. [MIG-ORDER](evidence/working/order.log) · 4/12 różne źródła. | K1, zgodne metry, okresy i tożsamość biegu. [Nowa Ulica](evidence/working/balance/deletion4.log) oddzielnie 8/8. |

Powyższe dziewięć grup obejmuje wszystkie 13 BLOCK. Nierozstrzygnięte pozostają widoczność sprzed zgody przed zapisem, wybór 42 192 lub 42 195 m, ostrzeżenie trenera podczas zapisu przy bólu, wygaśnięcie alarmu po 30 dobach, przygotowanie zmiany telefonu oraz XXIX-01. [Dwa profile Chromium](evidence/rc/offline.log) pokazują szkic 7,31 km i plan offline wyłącznie na pierwszym urządzeniu. To lokalny zapis. RC XXIX p95 65/1571/80 ms bez raportów, równolegle i kolejno według [dawnych pomiarów](evidence/working/sources.json), bez nowego obciążenia. RC XXXI [rozdzielenie ról](evidence/rc/roles.log) oraz zmiana osoby przy szkicach w zakresie VI. Nie badano ponownie całego wspólnego telefonu.

## Jeden zawodnik

[Próba początkowa](evidence/cross.log) siedem wariantów. Dodano restart przed pierwszą synchronizacją, wykonano trzy osobne przebiegi [1](evidence/restart-1.log), [2](evidence/restart-2.log), [3](evidence/restart-3.log). Każdy na świeżych syntetycznych bazach. Porównano odczyt drugiej sesji i po restarcie, a dla restartFirst dwa kolejne restarty. Jeden historyczny bieg 4257 m w 1299 s o tym samym ID w obu rolach. Osobno kontrola, silny ból, alarm przed planem, alarm po planie, wyścig żądań, oba plany, usunięcie rozmowy i restart przed eksportem. Przy wyścigu przyjęto oba plany, ból i alarm. Po restarcie nadal dwa zdarzenia 8 i 5 km przy ochronie 112. Zjawisko w każdym przebiegu. Ochrona w rozmowie utrzymała się także po usunięciu czatu. Testy lokalnego HTTP, serwera i otwarcia baz w jednym procesie. [COLD-LIST, PAIN, SCOPE](evidence/cold.log) osobno w trzech procesach. Bez urządzeń fizycznych, płatnych API i egzaminu językowego.

## Historia i ocena testera

- [11 baz z rejestru](evidence/working/migration.log) i [dodatkowe obserwacje](evidence/restore.log). Zapis, aktualizacja, restart, powrót ze stanu sprzed zmiany i ponowna aktualizacja. Zachowane ID, źródło, metry, czas, UTC, plan, wiadomość, prywatny ból, poprawne odmowy i wkład testowy 4257 m. Pole total było null, więc nie dowodzi pełnej sumy organizacji. Tylko baza 1.4.5 zwróciła trwały identyfikator alarmu 112. Dziesięć starszych bez identyfikatora, ciągłość alarmu dla nich **NOT TESTED**. [Te same pliki 145 → 146 → 145 → 146](evidence/inplace.log) zachowały nowy wpis, 8515 m, ten sam alarm i odmowę 403. [Pierwsza próba KOP](evidence/copy.log) bez katalogu nie otworzyła bazy. Poprawiono wyłącznie przygotowanie próby.
- [18/18 uszkodzeń, 0/16 fałszywych alarmów](evidence/self2.log). Kontrola na sztucznie poprawnych kopiach odseparowanych od realnych wyników. Są to małe, zdefiniowane zbiory. Dawny parser statuses zaakceptował trzy kopie z zachowaną etykietą PASS mimo braku wpisu, podwojenia i 401. VII sprawdza write, before, after i kontekst. To podatność klasyfikacji dowodu, nie dowód błędu pierwotnego zapisu. Ponadto sam kod wyjścia sond RC nie mówi, czy zachowanie było poprawne.
- [Pierwszy wynik](evidence/working/decision.json) pozostał bez zmian. VI wymagał błędu przy pustym odczycie, pomijając nowy stan „wysłano”. Stary sentinel przerwał się. [Kontrola trzech stanów](evidence/three/outbound.log) potwierdza 0 potwierdzonych / 2 wysłane, 1/1 przy częściowym odczycie i finalnie 2/0. Przy konflikcie 19 km pozostaje bez nadpisania i jest wskazane do sprawdzenia. [VI-M11–12](evidence/three/inbound.log) zachowują start z ostrzeżeniem. [24/24](evidence/intervals.log) i [55/55](evidence/contract.log) nie wystarczyły do wykrycia XXXIV-01.
- Stara próba uznała sam przycisk odzyskiwania za wyciek. [Faktyczne kliknięcie](evidence/recipient.log) u Ani daje odmowę i pustą treść, u Eli wraca właściwy tekst. Dwa nowe komunikaty „Nie zapisano tego biegu” zweryfikowano wraz z 401 i jednym wpisem po zalogowaniu. [16 przypadków szkiców](evidence/working/ui) i [4 w czasie pisania](evidence/working/focus.log). [IV-SHARED](evidence/working/life.log) i [IV-FULL](evidence/working/faults.log) zaliczone.
- [Statycznie](evidence/working/inventory.log) cztery brakujące pary wynikają ze zmiany wysylkaPlanu.wyslij.zgodne na porownaj w plan-zegarka.mjs i przeniesienia api.wynik do zapytaj w panel.mjs. Nie stwierdzono zniknięcia funkcji na podstawie tych nazw. Pełny parytet zachowania pozostaje niepotwierdzony.

## Powtórzenie

Wymagania jak [VI](../nr6/README.md). Czyste oddzielne worktree Linux, Node 24.12.0, Python 3.12 z Playwright, Chromium, PostgreSQL 17, age, lokalnie przypięte zależności World i Next. Obiekty Git z [refs](evidence/refs), [uzupełnienia](evidence/final-refs.log), źródeł VI i 11 wydań w [registry.json](evidence/registry.json). W katalogu produktu ustawić D na bezwzględną ścieżkę .github/doctor osobnej czystej kopii narzędzi. Pola B to ścieżki do czystych baz w kolejności poniżej.

```bash
export BM_FILM=0 PYTHONDONTWRITEBYTECODE=1 TZ=Europe/Warsaw
export BM_PG_BIN=/usr/lib/postgresql/17/bin BM_CHROMIUM=/usr/bin/chromium
export PATH="$BM_PG_BIN:$PATH"
export NR6_PINNED=/sciezka/do/b04d111e/.github/doctor/nr6
S=$(git rev-parse HEAD)
V="$D/nr7"
R=$(mktemp -d)
node --no-warnings "$V/coherence.mjs" "$S"
node --no-warnings "$V/cold-copy.mjs" "$S"  # oczekiwany czerwony test KOP-01
python3 "$V/transfer.py" "$S"
python3 "$V/oracle.py" "$V/evidence"
python3 "$V/check.py"
python3 "$V/run7.py" working "$S" "$R/wynik" "$B134" "$B135" "$B136" "$B137" "$B140" "$B130" "$B124" "$B102" "$B123" "$B133" "$B145"
```

Wyniki uzyskano przez uruchomienia składowe, w tym cały profil VI working. run7.py zbiera je jednorazowo. Po nominacji pobrać rejestr oraz wydanie/one-1.4.6, przygotować ich dokładny SHA, zmienić working na after i użyć nowego katalogu. Strażnik sprawdza nominację i ref wydania. Nie uruchomiono pełnego oficjalnego AFTER. Analizować także working/decision.json i run7.json. Wyjątek, brak macierzy lub ograniczenie czasu oznaczają niepełny odbiór. matrix.py kończy się kodem 1 przy BLOCK albo 2 przy INCOMPLETE, wymaga ręcznej decyzji. Otworzyć evidence/index.html lokalnie, np. z python3 -m http.server 8147 --bind 127.0.0.1 --directory "$V/evidence". Nie publikować serwera.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
