# Convergence Lab V · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do main, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian.

- Raport odbiorowy i wyniki dla dokładnego commitu: `ODBIOR-NEW-YEAR.md`. Raport RC1 jest w commicie `07570dd`.
- Usunięte konto nie wraca z kopii zapasowej (P0, do niezależnego odbioru): `ZERO-DUCHOW.md`.
- Istniejące konta BiegaMy.run: `KONTA-BIEGAMY.md`. Kopia danych i usunięcie konta: `DANE-OSOBOWE.md`. Hosting: `one/hosting/HOSTING.md`. Odbiór PR #10: `ODBIOR-PR10.md`.
- Skład kandydata, sposób odtworzenia i otwarte blokady: `KANDYDAT-BETA.md`.
- Docelowa autoryzacja bramki FIT: `one/genesis/GENESIS.md`, Pakiet IV.

Poprzednie checkpointy: I kod `9203501`, wyniki `9bdab9e`. II kod `927bc9a`, wyniki `518171e`. III kod `95128d9`, wyniki `ab8b250`. IV (RC1) kod `5a5bc2e`, wyniki `07570dd`.

## Mapa pochodzenia kodu

| Składnik | Gałąź | Commit | Jak trafił |
|---|---|---|---|
| One z portem zatwierdzania FIT | codex/biegamy-one-integration | `8e84fd28` | merge |
| Heritage RC2 (Preview) | codex/heritage-integration-preview | `1434f10e`, potem `a63a5f5f` | merge, osobno po One. Astra Cloud przyjęła w nim próby kontraktu z tej gałęzi |
| Genesis | codex/biegamy-genesis-foundation | `67c159a` | merge, tylko `one/genesis*` |
| Cloud Lab | codex/biegamy-cloud-lab | `83b38b8e`, potem `a419c918`, `ec70b66c`, `78097651` i `ba253948` | NIE włączony. Wyjątek: łata `mapa.patch`, którą autorka przygotowała dla mapy danych tej gałęzi. Preview i Cloud Lab nie wolno nakładać. Zestaw odbiorowy `one/qa-rc2` z `ec70b66c` jest uruchamiany z osobnej kopii |

Gałęzie obu Astr kolidują ze sobą w trzech plikach (`panel.mjs`, `platforma.mjs`, `serwer.mjs`). Rozwiązanie jest na tej gałęzi.

## Zmiany w plikach obu Astr

Wykonane tylko tutaj, jako próby kontraktu. To pełna lista, policzona z gita: dziesięć plików. Wszystkie pozostałe pliki One i Heritage są identyczne ze scaleniem ich gałęzi, w tym dziennik (`dziennik.mjs`).

| Plik | Zmiana | Dla kogo |
|---|---|---|
| `one/serwer.mjs` | parametr `tozsamosc` i trasy Genesis (I do III). Teraz także: port FIT One przechodzi przez most Genesis, wspólny dla HTTP i Heritage, bramka duplikatów FIT ma ten sam drugi zamek, a zmiana importu odświeża sygnał sportowy. V: strona logowania może łączyć się z dostawcą (`connect-src`), `czyKod` mówi `konto` poza laboratorium, a raport serii i raport biegów nie podają numerów zleceń ani celu bez zgody na plan | lokalna Astra |
| `one/platforma.mjs` | tożsamość na żywo (III). Teraz także: importy z bramki w projekcji dziennika, `nazwa` w każdej rewizji, typ rewizji nie trafia na czynny wpis, okres zgody osobno dla planu i treningów, szkic wygasa razem ze zgodą na plan. V: odejście osoby z rezerwacją, kolejką lub trwającą wizytą (`zwolnijMiejsca`, `bylyKlient`) i zapomnienie usuniętego konta (`zapomnij`). Zero Ghosts: 2000 sesji zamiast 100, gdy tożsamość jest zewnętrzna | lokalna Astra |
| `one/bramka-fit.mjs`, `one/klub.mjs` | Zero Ghosts: o organizacji decyduje gospodarz (`dopuszczona`), bez niego dawna lista | lokalna Astra |
| `one/archiwum.mjs` | Zero Ghosts: numer profilu bez górnej granicy 99 | lokalna Astra |
| `one/panel.mjs` | jedna lista operacji z obu gałęzi. V: wejście kontem zamiast person próbnych, przejęcie sesji ze strony logowania, przycisk Moderacja dla wyznaczonej osoby w każdej roli | lokalna Astra |
| `one/pomiar-biegu.mjs`, `one/terminy.mjs` | V: typ zlecenia z planu trafia do wpisu jako `typTreningu` (propozycja Astry Cloud, po jednym miejscu w pliku) | lokalna Astra |
| `one/oryginal.mjs` | bez wskazówek `preconnect` w kopii dla próby (II) | lokalna Astra |
| `one/heritage/odbior.mjs` | korekta podaje rewizję sesji, której One teraz wymaga, a bez flagi istniejący port jest używany. Autorka zostawia starszą wersję na swoich samodzielnych gałęziach, w złożeniu obowiązuje ta | uzgodnione |

## Co doszło w Convergence V

Decyzje Filipa z 22.12.2026 przyjęte jako kierunek: hosting dla Bety, zawodnik zachowuje historię po zmianie trenera, były trener traci dostęp, trener dostaje Coach Pro, a studio i klub Studio, operator dopuszcza organizacje do FIT po wdrożeniu kontraktu, moderują wyznaczone osoby.

- **Logowanie kontem BiegaMy.run.** Ten sam e-mail i hasło, bez ponownej rejestracji. Hasło nie przechodzi przez One. Cała droga działa w Chromium u próbnego wydawcy, łącznie z przejściem do ekranów One.
- **Drugi składnik.** Role z dostępem do cudzych danych wymagają kodu z aplikacji. Zamknięta luka: sesji zawodnika otwartej samym hasłem nie da się przełączyć w rolę trenera wewnątrz One.
- **Kopia danych i usunięcie konta** przez pięć baz, z ponownym podaniem hasła, wznowieniem po awarii i czyszczeniem kopii zapasowych. Także na wniosek, przy pracującym serwerze.
- **Moderatorzy z zakresem.** Właściciel wyznacza osobę i mówi, czy ocenia tylko zdjęcia, czy także zgłoszenia. Z samej roli nie wynika już nic. Decyzja leży w Genesis, kolejka w Heritage.
- **Heritage RC2.** Astra Cloud przyjęła korektę FIT, liczenie jednego tygodnia i poprawkę próby Chromium. Odznaki dostają prawdziwy typ treningu, a kolejka zdjęć pomija wpisy cofnięte i ukryte.
- **Ślady planu.** Po cofnięciu zgody na plan trener widział jeszcze numery zleceń w raporcie serii (znalazła Astra Cloud) i cel tygodnia w raporcie biegów (znalazła moja sonda). Teraz ich nie dostaje.
- **Odbiór B10.** `proba-b10.mjs` daje zestawowi Astry Cloud prawdziwy serwer. Kopia zgadza się co do rekordu z faktami zapisanymi przed jej wykonaniem.
- **Jawny numer konta.** Kopia i usunięcie wskazują konto wprost. Jeśli na stronie widać inną osobę niż w sesji, serwer odmawia.
- **Zamknięcie pustej organizacji**, żeby samodzielny trener też mógł usunąć konto.
- **Hosting.** Gospodarz bez trybu demonstracyjnego, kopie, nadzór, wydania z automatycznym wycofaniem, HTTPS.
- **Naprawa awarii startu.** Osoba, która odeszła z organizacji, mając rezerwację albo miejsce w kolejce, zatrzymywała start One kodem 503 i blokowała miejsca innym. Znalazłem to, projektując usuwanie kont.
- **Pusty początek.** Nowa osoba nie dostaje już planu, celu i tempa z danych próbnych. To odsłoniło brak w One: celu tygodnia nie ma czym ustawić. W próbach podstawia go środowisko testowe, a krok „cel” jest dlatego częściowy.
- **Przebieg mutacji** ma twardy limit, sprząta po zawieszonych procesach i nie rusza, jeśli testy nie przechodzą na niezmienionym kodzie.
- **Aktualizacja** sprawdzona z Convergence III i z RC1.

## Co doszło w Convergence IV

- **Prawdziwe zatwierdzanie FIT.** Plik, przypisanie do planu, jawna decyzja zawodnika, dziennik, realizacja planu, cel, odznaki, publikacja za osobną zgodą, pojedynek, skrzynka, korekta i wycofanie. Sprawdzone przez HTTP i w Chromium na ekranach One.
- **Dwa zamki.** One pyta gospodarza o decyzję operatora dla organizacji (do Zero Ghosts była to stała lista trzech organizacji). Genesis pyta o czynne konto, rolę zawodnika, własne dane i jawne dopuszczenie organizacji przez operatora, drugi raz tuż przed zapisem transakcji. Warunki łączy **i**. Dopuszczenie można cofnąć, historia zostaje.
- **Zastrzeżone identyfikatory.** Zwykłe konto nie założy organizacji `bm`, `klub` ani `fit`.
- **Okres zgody per zakres.** Ponowna zgoda na treningi nie odsłania trenerowi niczego sprzed jej cofnięcia: ani biegów, ani rozmów o nich. Plan i treningi mają osobne okresy. One używa do tego swojego dotychczasowego numeru okresu, a Genesis mówi mu, kiedy go podbić, także po zmianach przy wyłączonym serwerze.
- **Pulpit według C1 i C2.** Wskazana osoba z jedną zgodą daje profil przycięty do tej zgody, bez zgody odmowa. Ekran trenera One pokazuje oba przypadki poprawnie.
- **Panel Genesis** pokazuje zarządcom, czy organizacja jest dopuszczona do bramki FIT. Operator w terminalu ma polecenia `dopusc` i `cofnij`.
- **Limit czasu prób.** Zawieszona próba Chromium kończy się błędem po pięciu minutach razem ze swoim serwerem i przeglądarką.
- **Aktualizacja i powrót.** `proba-aktualizacji.mjs` otwiera bazy zapisane przez Convergence III i porównuje to, co widzi zawodnik i jego trener. Zostaje wszystko, także niezatwierdzony szkic i rozmowa o biegu. Wyjątek: jeśli zawodnik przed aktualizacją choć raz cofnął zgodę i udzielił jej ponownie, stary zapis nie pozwala ustalić okresu, więc dawna rozmowa zamyka się trenerowi. Powrót do poprzedniego kodu działa wyłącznie z kopii sprzed aktualizacji: stary kod odmawia otwarcia nowej bazy.

## Co działa od Convergence III

- **Tożsamość na żywo.** Widok tożsamości w pamięci One jest pochodną dziennika Genesis. Przed każdym żądaniem osłona porównuje numer ostatniego zdarzenia (`g.glowa()`) i, jeśli dziennik urósł, One przyjmuje bieżący stan przez `platforma.przyjmij`. Dotyczy to także zmian wykonanych poza routerem. Nowa organizacja, nowy członek, zmiana roli, zmiana trenera, zmiana nazwy i odejście działają bez restartu. Test porównuje stan na żywo ze stanem po restarcie: są identyczne. Nie ma drugiej bazy tożsamości: One trzyma tylko numer składowania profilu (`one_profile`) i pakiet (`one_pakiety`).
- **Uśpione profile.** Kto odchodzi, zostawia zapis planu w migawce One. Kto wraca, dostaje go z powrotem (także po restarcie). Zgody i relacje nie wracają, trzeba ich udzielić od nowa.
- **Wejście przez dostawcę.** Trasa `wejscie`: dowód od dostawcy uwierzytelnienia daje sesję tożsamości ("to jest konto X"), a rolę i organizację wybiera się osobno (`wejdz` otwiera sesję One). Kontrakt, usługa sesji i lokalny dostawca testowy są w `one/genesis/uwierzytelnienie.mjs`, testy kontraktowe w `sprawdzKontrakt`.
- **Kod operatora oddzielony.** To osobny dostawca `operator` z flagą `laboratoryjny` (`one/convergence/wejscie.mjs`). Sesje uruchomione bez `laboratorium:true` nie startują z takim dostawcą, a trasa `demo` odpowiada 403.
- **Zaproszenia.** Nowa osoba dołącza wyłącznie przez zaproszenie i własną zgodę (14 dni ważności, odmowa, cofnięcie, historia). Zarządca nadaje bez zaproszenia tylko kolejną rolę komuś, kto już jest w organizacji.
- **Onboarding organizacji.** `zaloz` z rodzajem `trener`, `studio` albo `klub`. Genesis tworzy organizację i członkostwo (niezależny trener dostaje też rolę trenera). One przydziela pakiet startowy w swojej tabeli `one_pakiety` (`one/convergence/pakiety.mjs`). Płatności nie ma. Przydziały startowe (trener: Coach Pro, studio i klub: Studio) to propozycja do potwierdzenia przez właściciela One.
- **Genesis Control Center Pro.** `/genesis` działa na sesji tożsamości: wejście i rejestracja, zaproszenia do mnie, nowa organizacja, organizacja (nazwa, pakiet do odczytu, odejście), członkowie w grupach (zarządzający, pracownicy, trenerzy, zawodnicy, klub), dodatkowe role, historia członka, zaproszenia organizacji, relacje trenerskie, zgody per zakres, podopieczni, historia, powiadomienia ze wspólnym stanem przeczytania, zmiana organizacji i roli. Żadna sekcja nie pokazuje danych sportowych.
- **Izolacja wszystkich prób Chromium.** `proby.mjs` uruchamia przez pośrednika 8 prób One, próbę Heritage i próbę Control Center. Próba Heritage szuka przeglądarki po nazwie `chromium`, więc dostaje opakowanie przez PATH, bez zmiany jej pliku.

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

**20 kroków** (`one/convergence-odbior.test.mjs`): 19 zaliczonych, 1 częściowy. Główna organizacja jest syntetyczna, założona i dopuszczona przez operatora. Krok 18 sprawdza w tym samym procesie, że w nowej organizacji bez decyzji operatora zatwierdzenie FIT jest odrzucane i niczego nie zapisuje. Krok 11 (cel) jest częściowy: cel czasu i regularności działa, a dystans celu podstawia próba, bo One nie ma polecenia. W RC1 zaliczyłem ten krok na celu z danych wzorcowych, co było zbyt łaskawe.

**15 kroków, dowolna nowa organizacja** (`one/convergence-final.test.mjs`): 13 zaliczonych, 2 częściowe. Tryb docelowy bez kodu operatora, wszystko przez HTTP.

| Nr | Krok | Ocena |
|---|---|---|
| 8 | Cele | **częściowy**: dystans celu podstawia próba (brak polecenia w One) |
| 12 | Zmiana trenera | **częściowy**: biegi zlecone przez poprzedniego trenera znikają z widoku zawodnika, wbrew decyzji z 22.12 (B15) |
| pozostałe | 13 kroków | zaliczone, w tym krok 7: bramka FIT otwiera się dopiero po decyzji operatora, a ta zmiana jest próbą kontraktu nieprzyjętą jeszcze w One |

Asercja końcowa wymaga dokładnie tej listy ocen. Zmiana w którąkolwiek stronę wymaga świadomej edycji testu.

## Znane ograniczenia

Blokady Bety są w `KANDYDAT-BETA.md`. Poza nimi:

- Przyjęcie tożsamości przebudowuje cały widok przy każdej zmianie w dzienniku Genesis (koszt rośnie z liczbą kont). Przy dużej skali potrzebna będzie wersja przyrostowa.
- `przyjmij` zmienia stan w pamięci przed utrwaleniem migawki. Przy błędzie zapisu pamięć wyprzedza dysk do następnego utrwalenia. Źródłem pozostaje Genesis.
- Po korekcie startu nie da się wrócić do pierwszego pliku (reguła bramki One, odpowiedź 409).
- Odznaki za porę dnia zostają w historii po korekcie startu, choć warunek przestaje być spełniony.
- One liczy dzień według strefy z pliku, Heritage według Europe/Warsaw. Bieg spoza tej strefy może trafić do sąsiedniego dnia.
- Pakiet Coach Pro nie ma modułu studia, więc właściciel organizacji niezależnego trenera zarządza nią w panelu Genesis, a w One pracuje jako trener.
- Zarządca wskazuje zapraszaną osobę numerem konta, który ta osoba widzi u siebie. One nie zna adresów e-mail.
- Jedna awaria czyszczenia (nieznana tabela) nie zatrzymuje serwera, ale zostaje widoczna w nadzorze i jest ponawiana co 10 minut, także gdy nikt inny nic nie robi.
- Sesje tożsamości żyją w pamięci procesu. Dowód od dostawcy nie ma limitu prób (kod operatora ma limit pięciu).
- Jedno konto ma najwyżej 10 sesji tożsamości i 10 sesji One. Jedenasta zamyka najstarszą. Wspólny limit 2000 sesji One chroni tylko pamięć serwera (B13).
- Poza Convergence zarządca nadal może nadać rolę wprost przez API Genesis. Wymóg zaproszenia stoi w warstwie poleceń tej gałęzi.
- One zna jednego trenera na zawodnika.

## Zadania dla wykonawców

Lokalna Astra (One). Zamknięte: A3 (port FIT), A10 (widok trenera przy częściowych zgodach).

- A1, A2. Przyjąć kontrakt tożsamości i `platforma.przyjmij` albo dostarczyć własny odpowiednik.
- A12. Bramka FIT: `dopuszczona` od gospodarza zamiast stałej listy, cztery zmiany w dwóch plikach (blokada B6). Działa na tej gałęzi jako próba, do przyjęcia bez zmian: `bramka-fit.mjs`, `klub.mjs`.
- A13. Wycofanie i korekta własnego zatwierdzonego biegu bez zgody trenera i po zmianie trenera (B7).
- A14. Przyjąć `typTreningu` z planu w zapisie bramki: `pomiar-biegu.mjs` i `terminy.mjs`, po jednym miejscu (B8). Nowy typ w `terminy.mjs` wymaga wpisu w `heritage/typ.mjs`, inaczej ekran sportowy zawodnika się zamyka. Pilnuje tego `convergence-fit.test.mjs`.
- A15. Bramka zapisuje `nazwa:''` w każdej rewizji, a typ rewizji nie trafia na czynny wpis. Dziś wyrównuje to projekcja w `platforma.mjs`.
- A16. Odmowa 403 przy zatwierdzaniu FIT zamyka cały ekran komunikatem „Brak dostępu do tej operacji”. Lepiej zostać na wpisie i powiedzieć, że organizacja nie ma jeszcze włączonego zatwierdzania.
- A17. Powrót do pierwszego pliku po korekcie startu.
- A4. Osobne zakresy w samej platformie zamiast jednej flagi zgody.
- A5. **Pierwszy dzień zawodnika.** Polecenie celu tygodnia (metry) i tempa: `{typ:'celTygodnia',q:{metry,wersja}}` dla zawodnika, zapis w profilu One, odświeżenie sygnału sportowego, wpis w `mapa-danych.mjs`. Dziś nowa osoba nie ma celu i nie może go ustawić (B14).
- A6. Usunąć `preconnect` z kopii w `oryginal.mjs` i uruchamiać próby Chromium przez `proby.mjs`.
- A7. Decyzja o etapach wygaszania `medale`, `wyzwania`, `tablica`, `probaAkcji`.
- A8. Potwierdzić pakiety startowe i przejąć tabelę `one_pakiety`.
- A9. **Decyzja zapadła 22.12.** Zawodnik zachowuje historię treningów i otrzymanych planów po zmianie trenera. Dziś kalendarz biegów jest przypięty do pary zawodnik i trener, więc po zmianie znika. Zawodnik ma widzieć dawne biegi do odczytu, były trener niczego, a nowy trener tylko tyle, na ile pozwala nowa zgoda (B15).
- A11. Panel właściciela organizacji w pakiecie Coach Pro albo jawna decyzja, że go nie ma.
- A18. **Pilne.** Odejście osoby z wizytą w studiu zatrzymuje start One (503). Przyjąć `bylyKlient` i `zwolnijMiejsca` z `platforma.mjs` albo własny odpowiednik. Test: `convergence-wizyty.test.mjs`.
- A19. `zapomnij(konto)` w `platforma.mjs`: usunięte konto znika z pamięci i migawki. Każda nowa tabela lub kolumna One wymaga wpisu w `mapa-danych.mjs`, inaczej test i czyszczenie się zatrzymają.
- A20. Pojemność: na gałęzi One dziennik próbny przyjmuje najwyżej 99 profili (`zakres<100`), a platforma 100 sesji (B13). Tutaj oba limity są zniesione jako próba: po jednym miejscu w `archiwum.mjs` i `platforma.mjs`. Numerów profili nie używamy ponownie, więc limit zużywałyby też osoby, które odeszły.
- A21. Nowe studio dostaje przykładowe zajęcia, a nowa osoba 4 wejścia z danych próbnych (B14). Potrzebne polecenia: własne zajęcia i przyznanie wejść.
- A22. Ekrany logowania w `panel.mjs` i przycisk Moderacja: przyjąć albo zaprojektować po swojemu. Przycisk „Przywróć dostęp trenerowi" pokazuje się także osobie bez trenera.
- A23. Numery zleceń w `raportSerii` i cel w `raportBiegu` tylko ze zgodą na plan. Dziś robi to `serwer.mjs` na tej gałęzi.

Astra Cloud (Heritage). Zamknięte: C1, C2, C5, C7, C8, C9, C12. Zestaw RC2 jest dobrą robotą: znalazł przeciek, którego nie widziały moje testy.

- C10. Osobę i zakres wyznacza Genesis, router podaje je jako `moderator` z polem `tylkoFoto`. Przydział z konsoli operatora (`foto-nadaj`) nie wszedł do złożenia, bo byłby drugim źródłem uprawnień. `nadzor` zostaje tylko w środowisku testowym zestawu. Do ustalenia: czy autor dostaje powód ukrycia i jak się odwołuje (B9).
- C14. Przyjąć `zestaw-rc2.patch`: numer konta nadaje serwer (`kontrakty.mjs`), a 400 też jest odmową (`b10.mjs`). Kopia danych obejmuje całe konto, nie jedną organizację, bo osoba ma prawo do wszystkich swoich danych naraz.
- C15. Próbę B9 oprzeć na wyznaczeniu z Genesis zamiast podstawionej funkcji.
- C16. Rytmy, podbiegi, fartlek, bieg ciągły i trening mieszany nie liczą się dziś do żadnej odznaki za rodzaj biegu. Zostaje tak do decyzji Filipa.
- C13. Każda nowa tabela Heritage wymaga wpisu w `mapa-danych.mjs`: co usunąć, co trafia do kopii danych, co zostaje i dlaczego.
- C3. Rozjemca odznak na uprawnieniach Genesis.
- C4. Odpowiedniki tablicy, medali, wyzwań i akcji One, żeby można było przejść do etapu `tylko-odczyt`.
- C6. Niezależny odbiór Genesis i Convergence na jednym commicie (B1).
- C11. Zasada dla odznak za porę dnia po korekcie startu.

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs                 # wszystkie bramki kandydata
node --test one/convergence-*.test.mjs
node one/convergence/mutacje.mjs
node one/convergence/proby.mjs --zapisz           # 14 prób Chromium pod izolacją
unshare -rn python3 one/hosting/bez-sieci.py node one/hosting/proba.mjs   # hosting bez sieci zewnętrznej
node one/convergence/proba-aktualizacji.mjs       # wymaga historii gita
node one/convergence/proba-kontraktu-fit.mjs      # kontrakt FIT i testy bramki One
# zestaw odbiorowy Astry Cloud, zawsze z katalogu poza kopią
git fetch origin codex/biegamy-cloud-lab && mkdir -p "$ZESTAW" && git archive ec70b66c one/qa-rc2 | tar -x -C "$ZESTAW"
(cd "$ZESTAW" && git apply "$OLDPWD/one/convergence/zestaw-rc2.patch")
node --test "$ZESTAW"/one/qa-rc2/{genesis,tetno,kontrakty,migracja,kopia,odznaki,b10}.mjs
node one/convergence/proba-kontraktu-fit.mjs --zestaw "$ZESTAW/one/qa-rc2"   # razem z testami FIT z tego zestawu
# niezależny odbiór Zero Ghosts, z osobnej kopii gałęzi Cloud Lab (commit ba253948), dla opublikowanego SHA
python3 one/zero-ghosts/odbior.py "$SHA" "$NOWY_KATALOG"
node one/convergence/start.mjs --demo --konta     # adres, konta i hasła próbne z terminala, panel pod /genesis
# w terminalu serwera: nazwa konta wydaje kod operatora, "nowy <nazwa>" dowód rejestracji,
# "dopusc <organizacja> <powód>" i "cofnij <organizacja> <powód>" sterują bramką FIT
```

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Połączenia z prawdziwym projektem Supabase. Działania na prawdziwym serwerze i pod systemd. Zachowania na danych rzeczywistych. Gotowości do Bety: Genesis i Convergence czekają na niezależny audyt.
