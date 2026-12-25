# RC3: jeden produkt, jeszcze bez nominacji

> Ten dokument opisuje zamrożonego kandydata `3e2d6845`. Następne wydanie, ze Studio OS, World 3, stronami publicznymi i aplikacją na telefon: `GRAND-CONVERGENCE.md`.

Gałąź `codex/biegamy-rc3-zlozenie`: **jedno wspólne wydanie One do odbioru** (Grand Convergence, 25.12.2026). Rozwój funkcji jest zamrożony decyzją Dyrektora. Od tego commita zmienia się tylko to, co zatrzyma odbiór. **RC3 nie jest nominowany.** Nominowany RC2 to nadal `a6ebcaa7`.

| Dla kogo | Od czego zacząć |
|---|---|
| Astra Cloud, niezależny odbiór | `ODBIOR-RC3.md`, a dla kilometrów `ODBIOR-KILOMETRY.md` i zgód `ODBIOR-ZGODY.md` |
| lokalna Astra, Windows i Centrum II | `PAKIET-WINDOWS.md` |
| Filip | braki i ich właściciele: `../PARYTET.md`. Warunki Bety: `KANDYDAT-BETA.md` |

Wcześniejsze złożenia zostają bez zmian: `1d0ff4d3` (BLOCK od Astry Cloud za K1, K2, K3 i H1), `30755e3e` (poprawki, tydzień trenera i zgody na dane o zdrowiu) i kolejne wspólne `35a00f30`, `03967916`, `f796a42f`, `56d0ecc9`. Poza katalogiem `one` doszedł jeden plik: bramka `.github/workflows/one-izolacja.yml`, włączona decyzją Dyrektora z 25.12.2026. Wyniki dla dokładnego SHA podaje raport, bo commit nie może zawierać wyniku własnego odbioru.

## Skład

| Składnik | Gałąź | Commit | Odbiór |
|---|---|---|---|
| RC2 | codex/biegamy-convergence-lab | `a6ebcaa7` | nominowany, bez zmian |
| Poprawki po audycie RC2 | codex/biegamy-rc2-poprawki | `686d5060` | zakresowo, Astra Cloud |
| Przejście z BiegaMy.run | codex/biegamy-migration-ready | `10d65d1d` | zakresowo, Astra Cloud |
| Heritage Complete | codex/heritage-complete | `cdb18c33` | w całym RC3 |
| Real Athlete II i III | codex/real-athlete-iii | `f9314960` | w całym RC3 |
| Testy Real Athlete III na Windows | codex/real-athlete-iii-tests | `234374c3` | w całym RC3 |
| Poprawki K1, K2, K3 i H1 | codex/biegamy-rc3-kilometry | `91ca7723` | w całym RC3 |
| Tydzień trenera i ręczny bieg | codex/ra3-tydzien | `827e8972` | w całym RC3 |
| Osobne zgody na tętno, odczucia i żywienie | codex/biegamy-zgody-zdrowie | `30755e3e` | w całym RC3 |
| Wybór biegu i stabilność Windows | codex/rc3-windows-stability | `42a2a66c`, zawiera `2792ae53` | w całym RC3 |
| Mutacje: limit czasu nie jest wykryciem | codex/rc3-mutacje-asercje | `d791b6ed` | w całym RC3 |
| Feature Parity II: rozmowa pod treningiem, jeden plan, inne aktywności | claude/sweet-hamilton-fh9lie | `6ca7f980` | w całym RC3 |
| Wspólna nawigacja Signature i World 2.0 | codex/world-2 | `c00d8326`, zawiera `bb0d0302` | w całym RC3 |
| Operation One, etap 1: pełny dziennik, własny plan zawodnika, wykonanie wszystkich treningów | claude/sweet-hamilton-fh9lie | `d0ca79d0` | w całym RC3 |
| Operation One, etap 2: Coach Pro | claude/sweet-hamilton-fh9lie | `da12efda` | w całym RC3 |
| Operation One, etapy 3 i 4: Forma i analiza, dziennik żywieniowy | claude/sweet-hamilton-fh9lie | `052fe703` | w całym RC3 |
| Operation One, etap 5: plan bez trenera, kopia tygodnia, cele startowe | claude/sweet-hamilton-fh9lie | `6da44a52`, zbudowany już na wspólnym `35a00f30` | w całym RC3 |
| Operation One, etapy 6 i 7: rozmowy, ustawienia powiadomień, zawody i statystyki | claude/sweet-hamilton-fh9lie | `1451e249` | w całym RC3 |
| Operation One, etap 8: 303 produkty, 34 przepisy, jadłospis i lista zakupów | claude/sweet-hamilton-fh9lie | `7c20967c` | w całym RC3 |
| Niezależny odbiór prywatności, fazy II i III: zakres odczuć jako warunek dla trenera, akcja odporna na usunięcie konta także w kopiach, zgoda na regenerację i na AI w Genesis (zamknięte bez zatwierdzonego tekstu), brama AI na atrapach | codex/one-privacy-security | `861c4d58` | w całym RC3 |
| Final Functional Polish: zgłaszanie bólu, profil sportowy, porównywarka, poranny przegląd, szybki panel dużej grupy | claude/sweet-hamilton-fh9lie | `05b62087`, przekazanie `e54a6032` | w całym RC3 |
| Finalizacja bezpieczeństwa: rejestr 320 poleceń z bramką izolacji, kontrola środowiska odbioru, pakiet prawny | codex/one-privacy-security | `e4053bc9` | w całym RC3 |
| Cykl życia zgód zdrowotnych: okres każdego zakresu liczony w Genesis, odbiór 15 do 15d, jeden projekt zgody na ból | codex/one-privacy-security | `d1763979`, zawiera dwa wiersze wyżej | w całym RC3 |
| Dokładna granica zgody na żywienie i próba „historia” w czterech stałych chwilach | claude/sweet-hamilton-fh9lie | `10e1fdae`, na checkpoincie `56d0ecc9` | w całym RC3 |
| Dawny plan, rower, siła, zapisy i cele przy przejściu, plan na zegarek | to złożenie | commity po `35a00f30` | w całym RC3 |

Rozliczone maszynowo 25.12.2026 na tym wydaniu: z 304 gałęzi repozytorium 274 są w całości w tym wydaniu. Poza nim świadomie zostają:

| Gałęzie | Co to jest | Dlaczego obok |
|---|---|---|
| `codex/delivery-real-athlete-iii` (`ca8678c0`) i wcześniejsze `one-delivery-center`, `delivery-rc2`, `delivery-real-athlete-ii`, `delivery-real-athlete-ii-world2`, `world-2-centrum` | Centrum uruchamiania na Windows | uruchamia gotowe, przypięte wersje. To wydanie dostaje w nim własny przycisk (`PAKIET-WINDOWS.md`) |
| `codex/one-pwa`, `codex/czeslaw-live-pwa` | One i Czesław Live jako pokazy bez serwera | demonstratory otwierane z Centrum. Wydanie ma własną instalację na telefonie |
| `codex/czeslaw-next-1.0` (`1b1c0a40`) | Czesław Next | pobiera go `instaluj.mjs` z przypiętego commita i sprawdza sumy |
| `codex/biegamy-cloud-lab` (`7c65c761`) | zestaw odbiorowy Astry Cloud | narzędzie niezależnego audytu nie może być częścią tego, co audytuje |
| `codex/rc3-audyt-k1-k3-h1`, `codex/real-athlete-ii-audit`, `codex/audyt-k2-46102326`, `codex/odbior-danych-karta` | raporty i dowody | dokumenty, bez kodu produktu |
| `czeslaw/636-kamera`, `639-wykresy`, `640-zamiar`, `641-oddech`, `czeslaw/cwiczenia-animacje` | moduły Czesława pisane dla starej aplikacji | materiał na etap Czesława |
| `codex/biegamy-run-k2`, `-k2-skala`, `-powtorki`, `-prywatnosc-ai`, `codex/biegamy-privacy-shield`, `codex/sw-druga-prosba` | poprawki starego BiegaMy.run | mają osobny odbiór i osobną zgodę na wdrożenie. One bierze z nich lekcje (`../PARYTET.md`, część 9), nie kod |
| `main` | dwa nocne raporty | bez kodu |
| `test`, `fix/noc-xss-theme`, `v2/fazy`, `feat/zawodnik-asset-ur` | prace nad starą aplikacją sprzed One | poza zakresem |

## Pliki zmieniane przez kilka zespołów

W `1d0ff4d3` od RC2 zmieniło się 115 plików czterech dostaw, 27 z nich przez więcej niż jeden zespół. Scalenia miały 8 konfliktów: jeden z Real Athlete II, zero z Heritage Complete, siedem z Real Athlete III, bo ta gałąź miała ręczne kopie plików z `10d65d1d`.

| Pliki | Kto | Rozstrzygnięcie |
|---|---|---|
| `serwer.mjs` | poprawki, przejście, RA II, RA III | **konflikt.** Lista stron z obu stron. Od RA: czuwanie na kartę, zakresy trenera pilnowane w One, `zapiszGpx`, `generator` |
| `centrum.mjs`, `centrum.css`, `dawne.mjs`, `widok-historii.mjs` | przejście, RA III, Heritage | **konflikt z kopią.** U RA III bez zmian, więc zostaje oryginał i to, co doszło później |
| `mapa-danych.mjs` | poprawki, przejście, RA III | **konflikt.** Wersja 5 RA III: treść i wątek rozmowy. Do tego awatary i autorzy wiadomości |
| `heritage/wspolny.mjs` | wszyscy | **konflikt.** Awatary z Heritage, powód braku publikacji z RA III, zmniejszanie zdjęć na urządzeniu, żywy licznik akcji |
| `styl.css` | wszyscy | **konflikt.** Wszystkie zmiany |
| `klub.mjs`, `bramka-fit.mjs`, `genesis.mjs`, `logowanie.mjs`, `dostawca-biegamy.mjs`, `media.mjs`, `aparat.mjs`, `wydawca-probny.mjs` | po dwa lub trzy | bez konfliktu, przejrzane |
| `migracja/przeklad.mjs`, `rozliczenie.mjs`, `wczytaj.mjs`, `serwer-probny.mjs` | przejście, Heritage | bez konfliktu. Nieznany wynik pojedynku zostaje nieznany, trening znany z One nie wchodzi drugi raz |
| 7 plików testów i prób | po dwa lub trzy | wszystkie testy obu stron |

RA3-tydzien zmienia 13 plików, z czego pięć zmieniły także poprawki licznika. Konflikty były dwa:

| Plik | Rozstrzygnięcie |
|---|---|
| `bramka-fit.mjs` | `reczny` lokalnej Astry zostaje. Podobny trening zamiast odmowy bez wyjścia dostaje to samo pytanie co GPX i FIT |
| `migracja/powrot.mjs` | pełna lista rodzajów treningów i opis od Astry, zasady zakończonej akcji i niepewnych treningów ode mnie |
| `migracja/wczytaj.mjs` | bez konfliktu, ale z błędem na styku: następne wczytanie nadpisywało wskazówkę, którą trener dodał już w One. Teraz jego zmiana ma pierwszeństwo, tak jak zmiana dystansu |

W złożeniu Feature Parity II z wyborem biegu konfliktów nie było. World 2.0 i Signature miały ich siedem:

| Plik | Rozstrzygnięcie |
|---|---|
| `world/swiat.mjs` | bez karty graficznej każda jakość rysuje się jak Low (poprawka po audycie RC2). Z World 2.0 zostaje płynne schodzenie z rozdzielczości, a limit 500 ms się nie zmienia |
| `panel.mjs`, `widok.mjs` | układ Signature, a w nim plan z kalendarza trenera i odpowiedzi pod treningami. Czesław Next i World otwiera wyłącznie sekcja Laboratorium |
| `styl.css`, `tydzien.css`, `centrum.css` | style obu stron. Pola ręcznego wpisu mieszczą się w telefonie 390 px |
| `wersje.json` | sumy plików World policzone od nowa, doszedł `world/portret.mjs` |

Na styku wyszło siedem rzeczy, których żadna dostawa sama nie widziała. Wszystkie są poprawione, a testy są w `wspolne-one.test.mjs`, `wspolne-granice.test.mjs` i `migracja-powrot.test.mjs`:

| Co było źle | Skutek dla ludzi |
|---|---|
| „Plan i wykonanie” i Historia liczyły wykonanie osobno | ten sam bieg był na jednym ekranie wykonany, a na drugim bez wyniku, także u trenera |
| odpowiedź trenera znikała zawodnikowi razem z wycofanym treningiem | słowa trenera przepadały po uznaniu biegu za powtórzenie |
| raport powrotu do starej aplikacji milczał o tym, co zna tylko One | dyrektor nie wiedziałby, że aktywności, decyzje, rozmowy i notatki trenera zostają w One |
| cofnięcie albo zastąpienie całego planu odwoływało też treningi, które zawodnik już zrobił | zrobiony trening tracił swój plan, a trener widział dzień bez wykonania |
| polecenie trenera z nieaktualnej strony zapisywało się, a dopiero potem dostawało odmowę | ekran pisał „nic nie zapisano”, a plan był już u zawodnika |
| start trenera pokazywał jako puste dni, które zawodnik zaplanował sam | trener dokładał trening tam, gdzie zawodnik już coś miał |
| polecenia trenera z etapu 2 omijały spis, z którego korzystają próby prywatności | nowe polecenie mogło oddać dane o zdrowiu, a testy byłyby zielone |

Na stykach etapów 5–8, prywatności i przejścia wyszło sześć kolejnych. Też są poprawione i mają próby:

| Co było źle | Skutek dla ludzi |
|---|---|
| formularz oceny mówił „Trener widzi ten wpis” także wtedy, gdy zawodnik nie dał mu zgody na odczucia | zawodnik czekałby na odpowiedź na słowa, których trener nigdy nie zobaczył |
| trener bez tej zgody widział puste miejsce, a nie powód | trener uznałby, że zawodnik nic nie napisał |
| zawodnik mógł dać tę zgodę tylko w innej zakładce niż zgodę na zapisywanie | zapis bez pokazania trenerowi, wbrew zamiarowi |
| trening wysłany na zegarek przy zerwanym połączeniu i potem odwołany zostawał w kalendarzu zegarka | bieg na zegarku, którego nie ma w planie |
| rozłączenie zegarka w trakcie wysyłki zostawiało trening, o którym One już nie wiedziało | jak wyżej, bez możliwości usunięcia z One |
| zapis i cel na te same zawody ze starej aplikacji były w historii, a lista startów One o nich nie wiedziała | dwa miejsca, dwie prawdy o jednym starcie |

Zasada „zgoda obejmuje nowe dane” (`CYKL-ZGODY.md`) spotkała się z czterema miejscami, które jeszcze jej nie znały. Próby: `pierwsze-nadanie.test.mjs`, `zdrowie` i `dziennik` w Chrome, `proba-aktualizacji.mjs`:

| Co było źle | Skutek dla ludzi |
|---|---|
| trener dostawał od serwera cele kaloryczne i makro z dni sprzed zgody na żywienie | dawna historia wychodziła bez decyzji zawodnika |
| przy biegu z planu jedno zaznaczenie pokazuje okrążenia i ocenę, a ekran nie mówił, że oceny sprzed zgody trener nie widzi | zawodnik czekałby na odpowiedź, której nie będzie |
| dzień zakryty zgodą wyglądał u trenera jak dzień bez posiłków | trener uznałby, że zawodnik nie prowadzi dziennika |
| Moje konto po zgodzie dla trenera pisało „Trener widzi te dane” | nieprawda o wszystkim, co powstało wcześniej |

Sprawdzone maszynowo linia po linii, dla `1d0ff4d3`: **żadna linia usunięta przez którykolwiek zespół nie wróciła.** Linie, które zespół dodał, a których w RC3 nie ma w tej samej postaci, mają następcę: późniejszą wersję tej samej linii albo nowe miejsce w kodzie.

### Scalenia po `35a00f30`

Siedem scaleń, konflikty w czterech. Policzone ponownie z historii (`git merge-tree`). Końcowa dostawa weszła jednym scaleniem, bo gałąź prywatności miała już w sobie dostawę funkcjonalną.

| Dostawa | Pliki w konflikcie | Rozstrzygnięcie |
|---|---|---|
| etap 5 | `PARYTET.md`, `klub.mjs`, `terminy.mjs`, `migracja-powrot.test.mjs` | plan własny zawodnika i plan przeniesiony ze starej aplikacji wchodzą do tego samego kalendarza, próby obu stron |
| etapy 6 i 7 | `PARYTET.md`, `OPERATION-ONE.md`, `klub.mjs` | skład klubu ma moduły obu stron |
| etap 8 | `PARYTET.md`, `OPERATION-ONE.md`, `klub.mjs`, `migracja/powrot.mjs`, `migracja-powrot.test.mjs`, `mutacje-wspolne.mjs`, `zawody.test.mjs` | przy testach i usterkach wersje autora. Raport powrotu liczy posiłki i tylko nowe starty |
| prywatność, faza III | `kandydat.mjs`, `mutacje-zgod.mjs`, `proba-zdrowia.py`, `tozsamosc.mjs`, `migracja-powrot.test.mjs` | podpowiedź o wglądzie trenera korzysta z listy dostępnych kategorii, próba przechodzi obie drogi nadania zgody |
| prywatność, faza II; końcowa dostawa bezpieczeństwa i funkcji; granica zgody na żywienie | brak | poprawki na styku są w osobnych commitach po scaleniu |

## Uprawnienia

Listy tego, co wolno poszczególnym rolom w One, są takie same jak w RC2. Żadna rola niczego nie zyskała. Doszły:

| Nowe | Kto | Warunek |
|---|---|---|
| `zapiszGpx` | tylko zawodnik, tylko swój dziennik | operator dopuścił organizację |
| `generator` | tylko zawodnik | niczego nie zapisuje |
| `etykietaPorcji`, ulubione przepisy | tylko zawodnik, tylko swoje | |
| `dawne` (historia, jedna decyzja o trenerze) | tylko zawodnik | |
| własny tekst w `wiadomosc` | zawodnik i jego obecny trener | relacja i zgoda. Nowy trener nie widzi rozmowy ze starym |
| awatar | tylko zawodnik, tylko swój | moderator przed publikacją |
| `przyjmij` (regulamin) | tylko ta osoba | operator, serwer ani przejście nie zrobią tego za nią |
| `zapiszReczny` | tylko zawodnik, tylko swój dziennik | zalogowany kontem. Bieg nie może kończyć się w przyszłości |
| `zlecBieg` z całym tygodniem i opisem | tylko obecny trener tego zawodnika | relacja i zgoda na plan |
| `historiaBiegow` z kalendarzem | tylko obecny trener tego zawodnika | relacja i zgoda na plan. Pokazuje sam plan, bez wykonanych biegów |
| pytania o powtórzone treningi w `dawne` | tylko zawodnik, tylko swoje | najpierw jego decyzja o trenerze |
| `treningi`, `ocenaTreningu`, `odpowiedzTreningu` | zawodnik swoje, obecny trener czyta i odpowiada | relacja, zgoda na treningi, a dla ocen i notatek także zakres `odczucia` |
| `zapiszAktywnosc`, `przyjmijZZegarka`, `wycofajAktywnosc`, `rodzajBiegu`, `wykonanieTreningu` | tylko zawodnik, tylko swój dziennik | |
| `wlasnyTrening`, `przesunTrening`, `decyzjaWlasna`, `podgladPlanu`, `zapiszPlan`, `kopiujTydzien`, `cofnijPlan`, `mojePlany` | tylko zawodnik, tylko swój plan | trening trenera można tylko przesunąć, do 31 dni, i trener to widzi |
| szkice, szablony, wdrożenia, grupy, notatki i bloki (`warsztat`, `wdrozPlan`, `panelTrenera`, `zapiszNotatke` i pozostałe) | tylko trener | plan trafia wyłącznie do osób, które dały mu zgodę na plan. Notatkę widzi jej autor |
| `analiza`, `raportOkresu`, `zapiszRekord` | zawodnik swoje, trener czyta | okres obecnej zgody. Rekord wpisuje tylko zawodnik |
| `regeneracja`, `zapiszRegeneracje` | tylko zawodnik | w Becie zamknięte do czasu osobnej zgody |
| `zywienie`, `wpisPosilku`, `usunPosilek` | zawodnik swoje, trener czyta | trener tylko z zakresem `zywienie`. W Becie zamknięte, dopóki nie zapowie tego treść zgody |
| `planPosilkow`, `zapiszWJadlospisie`, `kopiujJadlospis`, `usunZJadlospisu`, `listaZakupow`, `odhaczZakup`, `zapiszZakupy` | tylko zawodnik, tylko swoje | zapis za zgodą na żywienie. Trener nie widzi ich także z zakresem `zywienie` |
| `rozmowy`, `rozmowa`, `napisz`, `odczytRozmowy`, `wycofajWiadomosc`, `zglosWiadomosc` | dwaj zawodnicy | obecna znajomość, bez blokady, oba profile widoczne |
| `wyslijZdjecie`, `zdjecieRozmowy`, `usunZdjecieRozmowy` | strony rozmowy | prawo do rozmowy przy każdym odczycie |
| `zgloszoneWiadomosci`, `zdjecieZgloszone`, `rozstrzygnijZgloszenie` | moderator pełny | jedna zgłoszona wiadomość bez nazw, nigdy we własnej sprawie |
| `ustawieniaPowiadomien` | zawodnik i trener, tylko swoje | `telefon`, `dodajTelefon` i `usunTelefon` są nieaktywne |
| `kalendarzZawodow`, `zapiszZawody` | zapis: trenerzy organizacji. Odczyt: zawodnicy i trenerzy | zapisanych podopiecznych widzi tylko ich trener ze zgodą na plan |
| `zapiszSie`, `zapiszWynik`, `przyjmijTermin`, `zapiszStart`, `usunStart`, `mojeStarty`, `statystykiStartow`, `porownajStarty` | zawodnik swoje, trener czyta | okres obecnej zgody na plan |
| `planWlacz`, `planWylacz` w `zegarek` | tylko zawodnik, tylko swój zegarek | osobna zgoda i osobne prawo do kalendarza w intervals.icu |
| `zapiszBol`, `usunBol`, `bol`, `odczytBolu`, `noweBole` | zapis i usunięcie: tylko zawodnik. Odczyt: on i jego trener | trener tylko z zakresem `bol`, ze zgodą na treningi i gdy zawodnik zaznaczył to przy zgłoszeniu. W Becie zamknięte do zatwierdzenia tekstu |
| `profilSportowy`, `zapiszProfilSportowy` | zawodnik swoje, trener czyta | relacja oraz zgoda na plan i treningi |
| `porownanie`, `ustawPorownania` | dwaj zawodnicy | znajomość i kategorie włączone przez obie strony. Domyślnie wyłączone |
| `porownajOsoby`, `porannyBrief` | tylko trener | wyłącznie podopieczni ze zgodą na treningi, plan tylko ze zgodą na plan. Bez danych o zdrowiu |

Każdy zakres zdrowotny (tętno, odczucia, żywienie, ból) obejmuje dane zapisane od chwili zgody. Zasady i ograniczenia: `CYKL-ZGODY.md`.

Dowód: siedem ról i dziewięć poleceń w `rc3-wspolne.test.mjs`. Dopuszczenie organizacji nie daje nikomu cudzego dziennika.

## Historia danych

| Co | RC2 | RC3 | Podniesienie |
|---|---|---|---|
| Baza Genesis | 6 | 8: przyjęte regulaminy, zgody na dane o zdrowiu i ich cofnięcia. Rodzaje zgód: także regeneracja, ból i siedem celów AI, w wydaniu zamknięte | sama się dodaje, dziennik bez zmian, nikt nie dostaje zgody. Przejście ze starej aplikacji liczy na zamrożonej liście sześciu zakresów (`ZAKRESY_MIGRACJI`) |
| `klub.zdarzenia` | 8 kolumn | dochodzą `tresc`, `watek` i `zapisano`, czyli chwila zapisu posiłku | sama się dodaje. Posiłki sprzed niej są dla trenera zakryte |
| Mapa danych osobowych | 3 | 5 | konta usunięte wcześniej są czyszczone jeszcze raz według nowej mapy |
| `hv_media` | zdjęcia wpisów | także awatary | bez zmiany budowy |
| `klub.dawne_pytania` | nie było | pytania o powtórzone treningi i odpowiedzi | nowa tabela, jest w mapie danych, w kopii danych i w usuwaniu konta |
| `klub.odcinki_biegu` | same odcinki | także opis trenera i minuty | dawne wiersze czytane bez zmian. Wydanie sprzed RA3-tydzien nie otworzy planu z opisem. Żadne nie zostało nigdzie wdrożone |
| Tabele w `klub` | 19 | 51: dziennik innych aktywności, oceny i odpowiedzi, warsztat trenera, własne plany, żywienie, rozmowy, zawody i starty, ból, profil sportowy, porównywarka, plan na zegarek, historia ze starej aplikacji | nowe tabele, powstają puste. Każda jest w mapie danych, a tabela spoza mapy zatrzymuje testy |
| Tabele w `heritage` | 26 | 29: suma zamkniętej akcji i anonimowy wkład osób, które usunęły konto | powstają puste, bez danych osób. Licznik nie jest jeszcze podłączony |

- Bazy zapisane przez RC2 i trzy starsze wersje otwiera bieżący kod, a dziennik, plany, zgody, wizyty, karnety, odznaki i rozmowy są bez zmian (`proba-aktualizacji.mjs`).
- Zero Ghosts obowiązuje w całym RC3. Usunięte konto znika z pięciu baz, z kopii, także zrobionych przed aktualizacją, trafia do rejestru usunięć i nie wraca z kopii, z powrotu do starego wydania ani z następnego przejścia.

## Zależności i brakujące zasoby

Od RC2 nie doszedł żaden pakiet npm, biblioteka Pythona ani program systemowy. Przejście potrzebuje klienta PostgreSQL, tak jak w `10d65d1d`. Repozytorium nie zawiera wszystkiego, czego One potrzebuje do pracy:

| Zasób | Skąd | Bez niego |
|---|---|---|
| Node 24.12.0, dokładnie ta wersja | nvm albo npm | One nie startuje i mówi dlaczego |
| Czesław Next i sumy składników | `node one/instaluj.mjs` z przypiętych commitów `1b1c0a40` i `08ee2340` na GitHubie | One nie startuje. 28 składników sprawdza ta sama komenda |
| Three.js 0.180.0 | `npm ci` w `one/world`, suma z lockfile | World się nie otworzy |
| Python 3 z Pillow | pakiet systemu, na Windows `python.exe` widoczny w PATH | zdjęcia i awatary dostają odmowę 415. Reszta działa |
| polski głos Piper | lokalna usługa z wagami, których w repozytorium nie ma | podcast mówi głosem systemu |
| PostgreSQL 16, Caddy 2.10, age, rsync | serwer i odbiór na Linuksie | bez nich próby się pomijają, dlatego `odbior-srodowisko.mjs` unieważnia taki wynik |
| pakiet Android | budowany i podpisywany u lokalnej Astry | pierwsza Beta działa w przeglądarce i jako ikona na telefonie |

Tego nie da się doinstalować, bo czeka na decyzję albo na świat zewnętrzny:

| Brakuje | Na kogo czeka |
|---|---|
| zatwierdzonych tekstów zgód: regeneracja, ból i dyskomfort, wgląd trenera w żywienie, AI | prawnik, potem Filip (`PAKIET-PRAWNY.md`) |
| prawdziwego logowania, serwera, subdomeny, drugiej lokalizacji kopii | Filip (B3, B4) |
| zgłoszenia One w intervals.icu z dwoma zakresami | Filip, po zgodzie na serwer testowy |
| prawdziwego telefonu, zegarka i Windows | Filip i lokalna Astra (B11) |

## 47 testów z Windows

Lokalna Astra zapisała je jeden po drugim (`codex/delivery-real-athlete-iii`, `odbior-iii/BLEDY.md`). Ten sam commit `f9314960` na Linuksie: **5574 testy, 5572 zaliczone, 0 niezaliczonych, 2 pominięte.** Potem odtworzyłem na Linuksie pięć ograniczeń Windows, każde osobno. Niezaliczonych było dokładnie tych samych 47 testów, ani jednego więcej.

| Ile | Przyczyna | Czyja sprawa | Co zrobione |
|---|---|---|---|
| 31 | Windows nie wymusza zapisu na dysk przez uchwyt tylko do czytania ani dla katalogu | system | Plik jest otwierany z prawem zapisu, więc wymuszenie działa. Katalogu na Windows nie da się wymusić wcale, więc trwałej kopii tam nie ma. Dlatego poza próbą serwer rusza tylko na Linuksie i mówi to wprost. Zabezpieczeń na Linuksie nie ruszałem |
| 12 | Windows nie usuwa otwartej bazy, a testy sprzątały w złej kolejności | testy | poprawione przez lokalną Astrę (`234374c3`) |
| 2 | brak powłoki `sh` i `/proc` w izolacji prób przeglądarki | system | pominięte na Windows, z podanym powodem |
| 1 | brak numeru uruchomienia maszyny z `/proc` | test | przechodzi także na Windows |
| 1 | dowiązania wydań wymagają uprawnień | system | pominięte na Windows, z podanym powodem |

Usterki produktu nie było żadnej. Przy okazji wyszły trzy rzeczy, które następny przebieg na Windows pokazałby jako nowe błędy: baza niezamykana po czyszczeniu odłożonych danych, kilka niezamykanych baz w testach i kolejność sprzątania w testach serwera. Są poprawione. Cały zestaw One pod tymi samymi ograniczeniami (`73d4ba6e`): 709 testów, 700 zaliczonych, 6 pominiętych z powodem, 3 niezaliczone. Te trzy wymagają Postgresa, więc na tamtym komputerze i tak się nie uruchamiają.

To naśladowanie, a nie Windows. **Odbiór na Windows należy do lokalnej Astry.**

## Współpraca modułów

`rc3-tydzien.test.mjs` prowadzi jedną zawodniczkę i jej trenera przez pierwszy tydzień po przejściu, na prawdziwym serwerze i przeniesionych danych.

| Moduł | Co sprawdzone |
|---|---|
| Przejście | to samo hasło, regulamin, jedno pytanie o trenera, dawne biegi i odznaki od pierwszego wejścia |
| Kalendarz | plan ze starej aplikacji czeka, trener dodaje interwały z tempem, bieg z zegarka i ze starej aplikacji zalicza je tak samo u obojga |
| Generator planu | propozycja na 12 tygodni nie rusza kalendarza ani dziennika |
| GPX | dopiero po decyzji operatora, raz, od razu w społeczności. Dodany bez planu zostaje bez planu |
| Wiadomości | własne słowa w obie strony. Dawna rozmowa jest w historii, a nie w nowej skrzynce |
| Heritage | wpis, odznaki bez powtórek, trwająca akcja prowadzi do żywego licznika |
| Studio | rezerwacja i obecność zdejmują wejście z karnetu. Kilometry stoją, a właściciel nie czyta treningów |
| Restart i dogrywka | wszystko na miejscu. Bieg znany obu aplikacjom liczy się raz |
| Usunięcie konta | wszystkie moduły i kopie naraz, wpis w rejestrze, ponowne przejście niczego nie przywraca |
| Ręczny bieg | ta sama zasada „ten sam trening” co dla zegarka, GPX i FIT, w dzienniku, liczniku i powrocie |
| Tydzień trenera | siedem dni naraz albo wcale, siła, rower, regeneracja i dzień wolny, opis widoczny w tygodniu zawodnika. Trening bez biegu nie dodaje kilometrów |

Ekrany kalendarza, generatora, GPX, wiadomości i studia od lokalnej Astry oraz dziennik treningów z Feature Parity II przechodzą w Chrome i należą do wspólnej bramki (31 prób).

## Licznik „Dla Fabianka”

Licznik jest jeden, w starej bazie, i liczy go jej własna funkcja. Zegarek połączony w starej aplikacji zasila go bez otwierania strony, bo trening zgłasza serwer intervals.icu. One nie prowadzi drugiego.

- `biegamy-one przejscie beta licznik` pisze plik SQL z biegami i marszami, które zna samo One: z telefonu, z pliku GPX, z zegarka połączonego wyłącznie w One. Niczego nie kasuje i niczego nie wykonuje.
- Trening z obu aplikacji liczy się raz. Łączy go numer, start i czas trwania z dwóch urządzeń albo odpowiedź zawodnika. Sam dzień i dystans nie łączą nigdy, więc dwa równe biegi jednego dnia liczą się oba.
- O niepewny trening pytamy zawodnika w Moim koncie. Do odpowiedzi liczy się zapis ze starej aplikacji, a polecenie podaje, ile treningów i kilometrów czeka.
- Kolejność nie ma znaczenia. Gdy zegarek dośle do starej aplikacji bieg, który licznik już dopisał, następne uruchomienie wyłącza dopisany wiersz. Zostaje w bazie ze znacznikiem, którego licznik akcji nie liczy.
- Poprawka dystansu w One idzie do licznika, a bieg schowany w One przestaje się liczyć. Gdy ktoś poprawił bieg po obu stronach, decyduje człowiek.
- Wynik zakończonej akcji się nie zmienia. Ostatnia chwila na `licznik` to dzień po jej końcu.
- Trening, który stara baza liczy podwójnie sama z siebie, na przykład zegarek i jego kopia z ręki, jest w raporcie. Tego nie poprawia automat.
- Limit 100 km na osobę i dobę pilnuje stara baza.

## Błędy znalezione i naprawione przy składaniu

| Błąd | Skutek dla ludzi | Gdzie był |
|---|---|---|
| Po aktualizacji zmieniającej budowę baz powrót do starszego wydania zatrzymywał One | w razie kłopotów Beta stoi, zamiast wrócić | serwer, także RC2 |
| W kopiach zrobionych przed taką aktualizacją zostawało usunięte konto, a kopii nie dało się odtworzyć | złamana obietnica usunięcia danych | serwer w złożeniu z RA III |
| Bieg zapisany w One i osobno dostarczony do starej bazy z zegarka wracał przy dogrywce drugi raz | podwójne kilometry | przejście, także `10d65d1d` |
| W kopii danych słowa zawodnika były podpisane jako słowa trenera, a trener nie dostawał swoich | nieprawdziwa kopia danych | One i Convergence, także RC2 |
| Bieg wpisany w starej aplikacji nie zaliczał zadanego treningu w One | trener widzi „niewykonane” | kalendarz × przejście |
| Bieg GPX bez planu był w dzienniku, a lista „Moje wpisy FIT i GPX” mówiła, że nie ma żadnego (RA3-WIN-01 lokalnej Astry) | zawodnik myśli, że zapis przepadł | Real Athlete III |
| Trwająca akcja miała w One liczbę z dnia przejścia podpisaną jak wynik organizatora | dwie liczby dla jednej akcji | Heritage Complete w złożeniu |
| **K1.** Bieg przez północ z dwóch urządzeń liczył się w akcji dwa razy | podwójne kilometry | licznik, audyt Astry Cloud |
| **K2.** Drugi trening dnia o tym samym dystansie i czasie przepadał | zgubione kilometry | licznik i dogrywka, audyt Astry Cloud |
| **K3.** Ten sam start i dwa różne dystanse wchodziły do licznika oba, bez pytania | podwójne kilometry | licznik, audyt Astry Cloud |
| **H1.** Po końcu akcji migawka z dnia przejścia zmieniała się w „Zestawienie organizatora” | wynik, którego nikt nie zatwierdził | Heritage w złożeniu, audyt Astry Cloud |
| Zegarek dosłany po uruchomieniu licznika dodawał ten sam bieg drugi raz | podwójne kilometry | licznik |
| Powrót i ponowne wczytanie zmieniały wynik akcji zakończonej wcześniej | zmieniona historia | przejście |
| Podobny trening w dzienniku One kończył się odmową bez wyjścia | drugi trening dnia nie do zapisania | dziennik One |
| Wskazówkę, którą trener dodał w One, nadpisywała późniejsza zmiana ze starej aplikacji | znikają słowa trenera | przejście × RA3-tydzien |
| Tygodnia z dwoma równymi treningami jednego dnia nie dało się skopiować | plan od nowa dla każdego, kto trenuje dwa razy dziennie | plan trenera w One |
| Zdjęć i awatarów nie dało się przenieść poleceniem | w dniu przejścia zniknęłyby zdjęcia | Heritage Complete × przejście |
| Tester nigdzie nie widział regulaminu ani polityki prywatności | wejście bez informacji o danych | wejście do One, także RC2 |
| Odrzucona aktualizacja nie mówiła dlaczego, a serwer Bety sprzed zgody nie przechodził na wydanie ze zgodą | niejasny komunikat w dniu otwarcia | instalator, także `10d65d1d` |

## Braki funkcjonalne względem BiegaMy.run

Pełna, bieżąca lista to `one/PARYTET.md`. Poniżej są tylko braki istotne dla decyzji o Becie.

Stara aplikacja działa w czasie Bety obok, więc żaden brak nikomu niczego nie odbiera. Kolumna „Beta” to moja propozycja, a decyduje Filip.

| Czego nie ma w RC3 | Beta bez tego? | Kto |
|---|---|---|
| Powiadomienia na telefon i praca bez internetu. Jest skrzynka w aplikacji, a wysyłka jest gotowa i nieaktywna | tak, jeśli testerzy o tym wiedzą | decyzja Filipa (M-9) |
| Zapis biegu z pliku GPX i FIT. Mechanizm jest, zamek zamknięty | tak, biegi przychodzą z zegarka albo z ręki | decyzja Filipa (B6) |
| Sen, HRV i tętno spoczynkowe. Gotowe, zamknięte do czasu zatwierdzonego tekstu zgody | tak | prawnik, potem Filip (M-5) |
| Zgłaszanie bólu i sygnał dla trenera. Gotowe, zamknięte do czasu zatwierdzonego tekstu zgody | tak, tester czyta o tym przed wejściem | prawnik, potem Filip (M-5) |
| Tętno i trasa z zegarka, waga i tętno maksymalne w profilu | tak | M-5, M-6 |
| Wysyłka porannego przeglądu i raportu. Oba są na ekranie | tak | M-7 |
| Trener nie widzi posiłków zawodnika. Podgląd gotowy, zamyka go treść zgody | tak | prawnik, potem Filip (M-11) |
| Produkty z markami i kodami kreskowymi, dawna biblioteka przepisów ze zdjęciami | tak | M-11 |
| Miasto Dobra na żywo, zapisy do akcji, drużyny i firmy. Jest migawka i odnośnik do żywego licznika starej aplikacji | tak | Astra Cloud (M-12) |
| Filmy i GIF-y w rozmowach | tak | M-12 |
| Rozmowa z Czesławem, analizy i głos. One nie wysyła danych do modeli sztucznej inteligencji, a brama AI odmawia wszystkim | tak | decyzja Filipa (M-13) |
| Dawne tętno, samopoczucie, notatki po treningach z odpowiedziami trenera i posiłki. To dane o zdrowiu, zostają w BiegaMy.run | tak. Przed zamknięciem starej aplikacji trzeba je przenieść za zgodą albo oddać w pliku | decyzja Filipa (M-13) |
| Odczyt treningu ze zrzutu ekranu, posiłek ze zdjęcia, radio, gra, społeczność dla trenera | tak | decyzja Filipa: przenieść czy pożegnać |

Osobno, bo to nie braki, tylko rzeczy bez próby na prawdziwym sprzęcie: logowanie istniejącym kontem (B3), import z prawdziwego zegarka i plan na prawdziwy zegarek (B11).

## Czego brakuje do nominacji

1. Niezależny odbiór tego SHA przez Astrę Cloud (`ODBIOR-RC3.md`, a dla K1–K3 i H1 `ODBIOR-KILOMETRY.md`). Najnowsze części to punkty 15–27 karty.
2. Przebieg na Windows i start z Centrum II przez lokalną Astrę (`PAKIET-WINDOWS.md`).
3. Zatwierdzenie treści trzech zgód na dane o zdrowiu i decyzja Filipa o pozostałych brakach z tabeli wyżej.
4. Przyjęcie zmian w cudzych plikach, listy w `ODBIOR-RC3.md`, `ODBIOR-KILOMETRY.md` i `ODBIOR-ZGODY.md`.

## Czego to nie dowodzi

Działania na prawdziwym serwerze, z prawdziwym Supabase i intervals.icu, na prawdziwym telefonie i zegarku. Zgodności z prawem. Zachowania na danych rzeczywistych. Zamki Bety, przejścia i biegów z pliku są zamknięte.
