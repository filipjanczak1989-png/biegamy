# Convergence Lab III · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do main, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian. Poprzednie checkpointy: I kod `9203501`, wyniki `9bdab9e`. II kod `927bc9a`, wyniki `518171e`.

## Mapa pochodzenia kodu

| Składnik | Gałąź | SHA | Jak trafił |
|---|---|---|---|
| One (integracja) | codex/biegamy-one-integration | 708dd1c6 | merge. Fable Fix: kadencja FIT, zamknięty spis kont, rewizja raportu serii, przypięcia. Heritage V był odebrany na 9a166b78, tu przechodzi 73/73 także na nowszym One |
| Heritage V z podłączeniem do routera One | codex/heritage-integration-preview | f4bdc01f144e289e7aa1f9cba412f2a6da678db6 | merge na checkpoint IV (b9704274 jest jego przodkiem) |
| Genesis | codex/biegamy-genesis-foundation | cd086e8 | merge, tylko `one/genesis*` |
| Heritage V Cloud Lab | codex/biegamy-cloud-lab | a893bcfb | NIE włączony. Preview deklaruje zgodność z tym SHA, a HERITAGE-V.md zakazuje nakładania obu gałęzi |

Zmiany tej gałęzi w plikach wykonawców, wykonane tylko tutaj jako próba kontraktu:

| Plik | Zmiana | Dla kogo zadanie |
|---|---|---|
| `one/serwer.mjs` | parametr `tozsamosc`, trasy `genesis`, `zdarzenia`, `wygaszanie`, `wejscie` (III), odmowa trasy `demo` poza laboratorium (III), strony `/genesis`, bramka zakresów dla operacji usług, skrzynka bez rozmowy z trenerem, jeden port stanu przeczytania | lokalna Astra |
| `one/platforma.mjs` | `dane.tozsamosc`: numery profili z zewnątrz, zgoda i role z Genesis zamiast z migawki. Nowe w III: `przyjmij(dane)` przyjmuje bieżącą tożsamość bez restartu, a zapis profilu osoby, która odeszła, zostaje uśpiony w migawce i wraca razem z nią | lokalna Astra |
| `one/oryginal.mjs` | usunięcie wskazówek `preconnect` z kopii strony wejściowej podawanej próbie | lokalna Astra |

Bez parametru `tozsamosc` i bez `dane.tozsamosc` oba moduły zachowują się jak w Preview. Pliki Heritage są nietknięte.

## Co doszło w Convergence III

- **Tożsamość na żywo.** Widok tożsamości w pamięci One jest pochodną dziennika Genesis. Przed każdym żądaniem osłona porównuje numer ostatniego zdarzenia (`g.glowa()`) i, jeśli dziennik urósł, One przyjmuje bieżący stan przez `platforma.przyjmij`. Dotyczy to także zmian wykonanych poza routerem. Nowa organizacja, nowy członek, zmiana roli, zmiana trenera, zmiana nazwy i odejście działają bez restartu. Test porównuje stan na żywo ze stanem po restarcie: są identyczne. Nie ma drugiej bazy tożsamości: One trzyma tylko numer składowania profilu (`one_profile`) i pakiet (`one_pakiety`).
- **Uśpione profile.** Kto odchodzi, zostawia zapis planu w migawce One. Kto wraca, dostaje go z powrotem (także po restarcie). Zgody i relacje nie wracają, trzeba ich udzielić od nowa.
- **Wejście przez dostawcę.** Trasa `wejscie`: dowód od dostawcy uwierzytelnienia daje sesję tożsamości ("to jest konto X"), a rolę i organizację wybiera się osobno (`wejdz` otwiera sesję One). Kontrakt, usługa sesji i lokalny dostawca testowy są w `one/genesis/uwierzytelnienie.mjs`, testy kontraktowe w `sprawdzKontrakt`.
- **Kod operatora oddzielony.** To osobny dostawca `operator` z flagą `laboratoryjny` (`one/convergence/wejscie.mjs`). Sesje uruchomione bez `laboratorium:true` nie startują z takim dostawcą, a trasa `demo` odpowiada 403.
- **Zaproszenia.** Nowa osoba dołącza wyłącznie przez zaproszenie i własną zgodę (14 dni ważności, odmowa, cofnięcie, historia). Zarządca nadaje bez zaproszenia tylko kolejną rolę komuś, kto już jest w organizacji.
- **Onboarding organizacji.** `zaloz` z rodzajem `trener`, `studio` albo `klub`. Genesis tworzy organizację i członkostwo (niezależny trener dostaje też rolę trenera). One przydziela pakiet startowy w swojej tabeli `one_pakiety` (`one/convergence/pakiety.mjs`). Płatności nie ma. Przydziały startowe (trener: Coach Pro, studio i klub: Studio) to propozycja do potwierdzenia przez właściciela One.
- **Genesis Control Center Pro.** `/genesis` działa na sesji tożsamości: wejście i rejestracja, zaproszenia do mnie, nowa organizacja, organizacja (nazwa, pakiet do odczytu, odejście), członkowie w grupach (zarządzający, pracownicy, trenerzy, zawodnicy, klub), dodatkowe role, historia członka, zaproszenia organizacji, relacje trenerskie, zgody per zakres, podopieczni, historia, powiadomienia ze wspólnym stanem przeczytania, zmiana organizacji i roli. Żadna sekcja nie pokazuje danych sportowych.
- **Izolacja wszystkich prób Chromium.** `proby.mjs` uruchamia przez pośrednika 8 prób One, próbę Heritage i próbę Control Center. Próba Heritage szuka przeglądarki po nazwie `chromium`, więc dostaje opakowanie przez PATH, bez zmiany jej pliku.

## Błąd z Convergence II naprawiony w III

W opublikowanym checkpoincie `927bc9a` operacje listowe trenera (`pulpit` i `plan` bez wskazania osoby) nie pytały Genesis o zakres. One wybiera podopiecznych flagą "jakikolwiek zakres trenerski", więc trener ze zgodą tylko na plan dostawał w `pulpit` raport treningowy pierwszej osoby, a trener ze zgodą tylko na treningi dostawał jej plan. Operacja `plan` była z kolei blokowana w całości. Teraz jawne wskazanie osoby w `pulpit` wymaga obu zakresów, a przy wyborze domyślnym i wyszukiwaniu wynik jest przycinany do zakresów każdej osoby (`plan`, `treningi`, `tetno`), a szkic kopiujący plan od innej osoby wymaga zgody na plan także u źródła. Sprawdzone sondą wszystkich operacji routera dla trenera z jednym zakresem i testem regresji. Mutacja przywracająca stare zachowanie jest wykrywana. Ten sam błąd niezależnie wykryła Astra Cloud w `audyt-convergence.mjs` (Heritage VI): jej siedem wymagań przechodzi na tej gałęzi.

## Co działało już wcześniej

- **Zgody per zakres.** O każdej operacji trenera wskazującej osobę rozstrzyga Genesis: `plan` albo `treningi`, operacja spoza mapy wymaga obu. Bramka stoi w routerze, więc obejmuje też usługi wywoływane poza `platforma.wykonaj`.
- **Aktywna rola (G5).** Uprawnienia wynikają wyłącznie z aktywnej roli sesji.
- **Wspólna skrzynka.** `skrzynka` One zwraca zdarzenia Heritage i Genesis z jednym stanem przeczytania (`one_odczyt_zdarzenia`).
- **Wygaszanie duplikatów.** 11 mechanizmów. Siedem zastąpionych w Convergence, cztery (tablica, medale, wyzwania, akcje One) pozostają aktywne do odbioru Astry Cloud. Niczego nie wyłączono.

## Kontrakt uwierzytelnienia

```
dostawca = {nazwa, laboratoryjny, sprawdz(dowod)}
sprawdz(dowod) -> {podmiot, wygasa} albo null      (laboratoryjny może zwrócić {konto, wygasa})
```

`sprawdz` jest synchroniczne i lokalne, zły dowód daje `null`, nigdy wyjątek. Genesis wiąże podmiot z kontem (`powiazKonto`, `zarejestruj`) i przechowuje wyłącznie skrót SHA-256 pary dostawca i podmiot, więc identyfikator od dostawcy nie trafia do dziennika. Sesja nie żyje dłużej niż dowód ani dłużej niż 30 minut, znika przy zawieszeniu konta i przy restarcie. Odmowa jest jednolita (401) i nie zdradza, czy konto istnieje.

Przyszły adapter istniejącego logowania BiegaMy musi zaimplementować tylko `sprawdz` (weryfikacja podpisanego żetonu sesji: podmiot, odbiorca, termin) i przejść `sprawdzKontrakt`. Tego adaptera tu nie ma. Nie podłączono Supabase, nie pobrano żadnego klucza ani danych użytkowników. Jakie dokładnie pola ma żeton produkcyjny, trzeba potwierdzić przy wdrożeniu.

## Źródło żądań do Supabase i CDN

`index.html` (wiersze 114 i 115) zawiera `<link rel="preconnect">` do `cdn.jsdelivr.net` i hosta Supabase. Próba `one/proba.mjs` w wariancie domyślnym i `--telefon` ładuje tę stronę przez `one/oryginal.mjs`. Przechwytywanie żądań i CSP nie obejmują wskazówek połączeń, więc przeglądarka otwierała po dwa połączenia do każdego hosta. Były to same połączenia, bez żądań HTTP i bez danych. Poprawka jest po stronie próby (kopia w pamięci), plik produkcyjny pozostaje bez zmian. Regresja: `one/convergence-siec.test.mjs` oraz `node one/convergence/proby.mjs`.

## Scenariusze odbiorowe

**Końcowy, 15 kroków, trzy oceny** (`one/convergence-final.test.mjs`). Tryb docelowy bez kodu operatora, wszystko przez HTTP, jeden restart na końcu.

| Nr | Krok | Ocena |
|---|---|---|
| 1 | Nowa organizacja | zaliczony |
| 2 | Nowe konta | zaliczony |
| 3 | Dołączenie bez restartu | zaliczony |
| 4 | Zmiana aktywnej roli | zaliczony |
| 5 | Plan | zaliczony |
| 6 | Aktywność | zaliczony |
| 7 | Zatwierdzenie importu | **niezaliczony**: One (708dd1c6) nie ma portu zatwierdzania FIT, polecenie zwraca 501 |
| 8 | Cele | **częściowy**: cel czasu i regularności działa, dystansu celu nie da się zmienić (brak polecenia w One) |
| 9 | Odznaki | zaliczony (z próbnego importu po decyzji o duplikacie, nie z zatwierdzonego FIT) |
| 10 | Społeczność | zaliczony |
| 11 | Skrzynka | zaliczony |
| 12 | Zmiana trenera | **częściowy**: tożsamość, dostęp i zgody działają od razu, ale biegi zlecone przez poprzedniego trenera znikają z widoku zawodnika, bo kalendarz One jest kluczowany parą zawodnik i trener |
| 13 | Cofnięcie zgody | zaliczony |
| 14 | Odejście z organizacji | zaliczony |
| 15 | Restart i odtworzenie historii | zaliczony |

Asercja końcowa wymaga dokładnie tej listy ocen. Zmiana w którąkolwiek stronę wymaga świadomej edycji testu.

**Wcześniejszy, 20 kroków** (`one/convergence-odbior.test.mjs`): 19 z 20, krok 8 (FIT 501) niezaliczony, bez zmian.

## Znane ograniczenia

- Przyjęcie tożsamości przebudowuje cały widok przy każdej zmianie w dzienniku Genesis (koszt rośnie z liczbą kont). Wystarcza w laboratorium, przy dużej skali potrzebna będzie wersja przyrostowa.
- `przyjmij` zmienia stan w pamięci przed utrwaleniem migawki. Przy błędzie zapisu pamięć wyprzedza dysk do następnego utrwalenia. Źródłem pozostaje Genesis.
- Pakiet Coach Pro nie ma modułu studia, więc właściciel organizacji niezależnego trenera nie otwiera panelu studia One w roli właściciela. Zarządza organizacją w Control Center, a w One pracuje jako trener.
- Zarządca wskazuje zapraszaną osobę identyfikatorem konta. Zaproszenia po adresie e-mail nie ma, bo laboratorium nie przechowuje adresów.
- Sesje tożsamości żyją w pamięci procesu. Nie ma limitu prób logowania na dowód od dostawcy (kod operatora ma własny limit pięciu prób).
- Poza Convergence zarządca nadal może nadać rolę wprost przez API Genesis (`nadajRole`). Wymóg zaproszenia dla nowej osoby stoi w warstwie poleceń Convergence. Do decyzji przy audycie, czy przenieść go do Genesis.
- Przycinanie tętna na listach trenera nie ma testu wykrywającego: żadna osoba w danych syntetycznych nie ma tętna.
- Interfejs One nie zna częściowych zakresów (profil z `plan:null`). Widok trenera w One wymaga dostosowania po stronie One.
- One zna jednego trenera na zawodnika.
- Heritage VI i VII (Preview `f6fa02ba`, Cloud `74ea2362`) oraz One `00a782ae` pojawiły się w trakcie tej pracy i NIE są włączone. Heritage VI naprawia port (`rola`) i dodaje G5 i G6, więc zadania C1 i C2 są po jej stronie zamknięte. Włączenie to następny krok Convergence.

## Zadania dla wykonawców

Lokalna Astra (One):

- A1. Przyjąć kontrakt `dane.tozsamosc` i `dane.zakresy` w `platforma.mjs` oraz parametr `tozsamosc` w `serwer.mjs` według tej gałęzi.
- A2. Przyjąć `platforma.przyjmij` i uśpione profile albo dostarczyć własny odpowiednik o tym samym kontrakcie. Próba w tej gałęzi działa.
- A3. Port zatwierdzania importu FIT według `one/heritage/HERITAGE-IV.md` punkty 3 do 5. To jedyny niezaliczony krok scenariusza.
- A4. Zakresy w samej platformie: plan i raporty powinny pytać o osobne zakresy zamiast jednej flagi.
- A5. Polecenie zmiany dystansu celu.
- A6. Usunąć `preconnect` z kopii w `oryginal.mjs` i uruchamiać próby Chromium przez `one/convergence/proby.mjs`.
- A7. Decyzja o etapach wygaszania `medale`, `wyzwania`, `tablica`, `probaAkcji`.
- A8. Potwierdzić albo zmienić pakiety startowe w `one/convergence/pakiety.mjs` i przejąć tabelę `one_pakiety`.
- A9. Zdecydować, co dzieje się z biegami zleconymi przez poprzedniego trenera po zmianie trenera (krok 12).
- A10. Widok trenera w One dla częściowych zakresów zgody (profil z polami `null` i mapą `zakresy`).
- A11. Moduł panelu dla właściciela organizacji w pakiecie Coach Pro albo jawna decyzja, że go nie ma.

Astra Cloud (Heritage):

- C1, C2. Zamknięte w Heritage VI (port z aktywną rolą, G5 i G6 w audycie).
- C3. Rozjemca odznak na uprawnieniach Genesis i jako polecenie roli zarządczej.
- C4. Potwierdzić odpowiedniki dla tablicy, medali, wyzwań i akcji One, żeby można było przejść do etapu `tylko-odczyt`.
- C5. Załatwione po stronie Convergence: `proba.py` biegnie przez pośrednika bez zmiany pliku.
- C6. Niezależny odbiór Genesis i Convergence III, w tym nowego wejścia, zaproszeń i `przyjmij`.

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node --test one/convergence-*.test.mjs
node one/convergence/mutacje.mjs
node one/convergence/proby.mjs --zapisz
python3 one/convergence/proba.py
node one/convergence/start.mjs --demo     # potem http://127.0.0.1:PORT/genesis
# w terminalu serwera: nazwa konta wydaje kod operatora, "nowy <nazwa>" wydaje dowód rejestracji
```

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Prawdziwego uwierzytelnienia. Zachowania na danych rzeczywistych. Gotowości do Bety: Genesis i Convergence czekają na niezależny audyt.

## Wyniki dla kodu 95128d9 (pełny przebieg na 3ba66d1, powtórka po poprawce pulpitu)

Środowisko: Linux, 2 vCPU, 8 GB RAM, Node 24.12.0, TZ Europe/Warsaw, Chrome headless. Wszystkie próby wykonano na czystym drzewie `3ba66d1`. Potem doszła jedna poprawka (`6c409f9`, `95128d9`: `tozsamosc.mjs`, test i lista mutacji, 13 linii). Na `95128d9` powtórzono: pełną regresję (5327 testów, 5325 zaliczonych, 0 błędów, 2 pominięte, 181 s), testy Convergence 33/33, mutacje Convergence 54/54 i 10 prób Chromium pod izolacją. Mutacji Genesis, Heritage i One oraz prób restartu nie powtarzano: nie obejmują zmienionego pliku. Wyników innych gałęzi nie sumowano.

| Próba | Wynik |
|---|---|
| Pełna regresja `tests/*.test.js`, `one/*.test.mjs`, World, Next | 5327 testów, 5325 zaliczonych, 0 błędów, 2 pominięte (migracja gry, brak Deno), 184 s |
| Wszystkie `one/*.test.mjs` | 390/390 |
| Genesis | 43/43 |
| Heritage V (na One 708dd1c6) | 73/73 |
| Convergence (router, na żywo, wejście, dwa scenariusze, Migration Lab, izolacja) | 33/33 |
| Scenariusz końcowy, 15 kroków | 12 zaliczonych, 2 częściowe (8 cele, 12 zmiana trenera), 1 niezaliczony (7 FIT 501) |
| Scenariusz wcześniejszy, 20 kroków | 19 z 20, krok 8 niezaliczony (FIT 501) |
| Mutacje Genesis | 68/68 |
| Mutacje Convergence | 54/54 |
| Mutacje Heritage | 25/25 |
| Mutacje One (trzy zestawy) | 32/32, 10/10, 132/132 |
| Restart trzech procesów One | OK |
| `one/heritage/odbior.mjs` | OK |
| `one/heritage/odbior.mjs --wymagaj-zatwierdzenia` | kod 1: brak portu zatwierdzania FIT |
| Audyt Genesis Astry Cloud w wersji z tej gałęzi (Heritage V) | G1, G3, G4 przechodzą, G2 nie: stary port woła `moze` bez aktywnej roli |
| Audyt Genesis z Heritage VI (`f6fa02ba`, uruchomiony na tym drzewie, bez scalania) | G1 do G6: 6/6 |
| Audyt Convergence z Heritage VI (`audyt-convergence.mjs`, na `95128d9`) | 7/7. Na `3ba66d1` było 6/7: wymaganie odmowy pulpitu z jawnym celem po cofnięciu planu |
| Chromium przez pośrednika izolacji: 8 prób One, Heritage, Control Center Pro | 10/10, zero nieoczekiwanych hostów, lista w `SIEC.json` |

Pozostały ruch w `SIEC.json`: `appassets.androidplatform.net` (wirtualny host WebView, obsługiwany lokalnie przez próbę), `redirector.gvt1.com` i `accounts.google.com` (sama przeglądarka). Wszystkie zablokowane przez pośrednika.

Czego te wyniki nie dowodzą: działania na Androidzie, Windowsie, OBS ani fizycznym sprzęcie, zachowania na danych rzeczywistych, poprawności przyszłego adaptera produkcyjnego logowania, gotowości do Bety. Genesis i Convergence czekają na niezależny audyt.
