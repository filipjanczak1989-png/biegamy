# Convergence Lab IV · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do main, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian.

- Raport odbiorowy i wyniki dla dokładnego commitu: `ODBIOR-NEW-YEAR.md`.
- Skład kandydata, sposób odtworzenia i otwarte blokady: `KANDYDAT-BETA.md`.
- Docelowa autoryzacja bramki FIT: `one/genesis/GENESIS.md`, Pakiet IV.

Poprzednie checkpointy: I kod `9203501`, wyniki `9bdab9e`. II kod `927bc9a`, wyniki `518171e`. III kod `95128d9`, wyniki `ab8b250`.

## Mapa pochodzenia kodu

| Składnik | Gałąź | Commit | Jak trafił |
|---|---|---|---|
| One z portem zatwierdzania FIT | codex/biegamy-one-integration | `8e84fd28` | merge |
| Heritage VII (Preview) | codex/heritage-integration-preview | `60f1481e` | merge, osobno po One |
| Genesis | codex/biegamy-genesis-foundation | `836a38e` | merge, tylko `one/genesis*` |
| Cloud Lab | codex/biegamy-cloud-lab | `83b38b8e`, potem `a419c918` | NIE włączony. Preview i Cloud Lab nie wolno nakładać. Zestaw odbiorowy `one/qa-rc1` z `a419c918` był uruchamiany z osobnej kopii |

Gałęzie obu Astr kolidują ze sobą w trzech plikach (`panel.mjs`, `platforma.mjs`, `serwer.mjs`). Rozwiązanie jest na tej gałęzi.

## Zmiany w plikach obu Astr

Wykonane tylko tutaj, jako próby kontraktu. Pozostałe pliki One i Heritage są identyczne ze scaleniem ich gałęzi, w tym cała bramka FIT (`bramka-fit.mjs`, `dziennik.mjs`, `klub.mjs`, `terminy.mjs`).

| Plik | Zmiana | Dla kogo |
|---|---|---|
| `one/serwer.mjs` | parametr `tozsamosc` i trasy Genesis (I do III). Teraz także: port FIT One przechodzi przez most Genesis, wspólny dla HTTP i Heritage, bramka duplikatów FIT ma ten sam drugi zamek, a zmiana importu odświeża sygnał sportowy | lokalna Astra |
| `one/platforma.mjs` | tożsamość na żywo (III). Teraz także: importy z bramki w projekcji dziennika, `nazwa` w każdej rewizji, typ rewizji nie trafia na czynny wpis, okres zgody osobno dla planu i treningów, szkic wygasa razem ze zgodą na plan | lokalna Astra |
| `one/panel.mjs` | jedna lista operacji z obu gałęzi | lokalna Astra |
| `one/oryginal.mjs` | bez wskazówek `preconnect` w kopii dla próby (II) | lokalna Astra |
| `one/heritage/one.mjs` | adapter przyjmuje nowy start, dzień i czas, ale tylko z rewizji `korekta FIT` dostawcy `fit` | Astra Cloud |
| `one/heritage/most.mjs` | wkład do celu liczony z jednego tygodnia, od poniedziałku | Astra Cloud |
| `one/heritage/odbior.mjs` | korekta podaje rewizję sesji, której One teraz wymaga, a bez flagi istniejący port jest używany | Astra Cloud |
| `one/heritage/proba.py` | próba przewija do obrazków, które od Heritage VII ładują się dopiero w polu widzenia. Bez tego wisi bez końca | Astra Cloud |

## Co doszło w Convergence IV

- **Prawdziwe zatwierdzanie FIT.** Plik, przypisanie do planu, jawna decyzja zawodnika, dziennik, realizacja planu, cel, odznaki, publikacja za osobną zgodą, pojedynek, skrzynka, korekta i wycofanie. Sprawdzone przez HTTP i w Chromium na ekranach One.
- **Dwa zamki.** One pyta o swoją listę organizacji syntetycznych. Genesis pyta o czynne konto, rolę zawodnika, własne dane i jawne dopuszczenie organizacji przez operatora, drugi raz tuż przed zapisem transakcji. Warunki łączy **i**. Dopuszczenie można cofnąć, historia zostaje.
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

**20 kroków** (`one/convergence-odbior.test.mjs`): 20 z 20. Główna organizacja jest syntetyczna, założona i dopuszczona przez operatora. Krok 18 sprawdza w tym samym procesie, że w zwykłej nowej organizacji zatwierdzenie FIT jest odrzucane i niczego nie zapisuje. Krok 11 zmienia cel czasu i regularności. Dystansu celu One nadal nie pozwala zmienić.

**15 kroków, dowolna nowa organizacja** (`one/convergence-final.test.mjs`): 12 zaliczonych, 2 częściowe, 1 niezaliczony. Tryb docelowy bez kodu operatora, wszystko przez HTTP.

| Nr | Krok | Ocena |
|---|---|---|
| 7 | Zatwierdzenie importu | **niezaliczony**: bramka FIT jest zamknięta poza organizacjami syntetycznymi, odpowiedź 403 |
| 8 | Cele | **częściowy**: dystansu celu nie da się zmienić (brak polecenia w One) |
| 12 | Zmiana trenera | **częściowy**: biegi zlecone przez poprzedniego trenera znikają z widoku zawodnika |
| pozostałe | 12 kroków | zaliczone |

Asercja końcowa wymaga dokładnie tej listy ocen. Zmiana w którąkolwiek stronę wymaga świadomej edycji testu.

## Znane ograniczenia

Blokady Bety są w `KANDYDAT-BETA.md`. Poza nimi:

- Przyjęcie tożsamości przebudowuje cały widok przy każdej zmianie w dzienniku Genesis (koszt rośnie z liczbą kont). Przy dużej skali potrzebna będzie wersja przyrostowa.
- `przyjmij` zmienia stan w pamięci przed utrwaleniem migawki. Przy błędzie zapisu pamięć wyprzedza dysk do następnego utrwalenia. Źródłem pozostaje Genesis.
- Po korekcie startu nie da się wrócić do pierwszego pliku (reguła bramki One, odpowiedź 409).
- Odznaki za porę dnia zostają w historii po korekcie startu, choć warunek przestaje być spełniony.
- One liczy dzień według strefy z pliku, Heritage według Europe/Warsaw. Bieg spoza tej strefy może trafić do sąsiedniego dnia.
- Pakiet Coach Pro nie ma modułu studia, więc właściciel organizacji niezależnego trenera zarządza nią w panelu Genesis, a w One pracuje jako trener.
- Zarządca wskazuje zapraszaną osobę identyfikatorem konta. Laboratorium nie przechowuje adresów e-mail.
- Sesje tożsamości żyją w pamięci procesu. Dowód od dostawcy nie ma limitu prób (kod operatora ma limit pięciu).
- Poza Convergence zarządca nadal może nadać rolę wprost przez API Genesis. Wymóg zaproszenia stoi w warstwie poleceń tej gałęzi.
- One zna jednego trenera na zawodnika.

## Zadania dla wykonawców

Lokalna Astra (One). Zamknięte: A3 (port FIT), A10 (widok trenera przy częściowych zgodach).

- A1, A2. Przyjąć kontrakt tożsamości i `platforma.przyjmij` albo dostarczyć własny odpowiednik.
- A12. Bramka FIT: `dopuszczona` od gospodarza zamiast stałej listy, cztery zmiany w dwóch plikach (blokada B6). Gotowa łata: `LATA_ONE` w `proba-kontraktu-fit.mjs`.
- A13. Wycofanie i korekta własnego zatwierdzonego biegu bez zgody trenera i po zmianie trenera (B7).
- A14. Typ treningu z planu w zapisie bramki, w nazwach zgodnych z `RUN_TYPES` (B8, razem z C7).
- A15. Bramka zapisuje `nazwa:''` w każdej rewizji, a typ rewizji nie trafia na czynny wpis. Dziś wyrównuje to projekcja w `platforma.mjs`.
- A16. Odmowa 403 przy zatwierdzaniu FIT zamyka cały ekran komunikatem „Brak dostępu do tej operacji”. Lepiej zostać na wpisie i powiedzieć, że organizacja nie ma jeszcze włączonego zatwierdzania.
- A17. Powrót do pierwszego pliku po korekcie startu.
- A4. Osobne zakresy w samej platformie zamiast jednej flagi zgody.
- A5. Polecenie zmiany dystansu celu.
- A6. Usunąć `preconnect` z kopii w `oryginal.mjs` i uruchamiać próby Chromium przez `proby.mjs`.
- A7. Decyzja o etapach wygaszania `medale`, `wyzwania`, `tablica`, `probaAkcji`.
- A8. Potwierdzić pakiety startowe i przejąć tabelę `one_pakiety`.
- A9. Co dzieje się z biegami zleconymi przez poprzedniego trenera (decyzja Filipa).
- A11. Panel właściciela organizacji w pakiecie Coach Pro albo jawna decyzja, że go nie ma.

Astra Cloud (Heritage). Zamknięte: C1, C2, C5.

- C7. Przyjąć kontrakt `korekta FIT` w `one.mjs` i `tydzienImportu` w `most.mjs`, czytać typ treningu z rewizji (B5, B8). Bez pierwszej zmiany korekta startu zamyka zawodnikowi cały widok sportowy.
- C8. Jeden kontrakt pulpitu trenera. Dziś C1 i QA01 żądają przeciwnych odpowiedzi na to samo żądanie. Ekran One jest przygotowany na wariant C1 (B2).
- C9. QA03 powinno obejmować jawną decyzję operatora o dopuszczeniu organizacji. Bez niej test wymaga otwarcia bramki dla każdego (B2, B6).
- C10. Kto moderuje zdjęcia i podłączenie `nadzor` w routerze (B9).
- C3. Rozjemca odznak na uprawnieniach Genesis.
- C4. Odpowiedniki tablicy, medali, wyzwań i akcji One, żeby można było przejść do etapu `tylko-odczyt`.
- C6. Niezależny odbiór Genesis i Convergence na jednym commicie (B1).
- C11. Zasada dla odznak za porę dnia po korekcie startu.
- C12. `proba.py` wisi na gałęzi Preview od Heritage VII (3 razy na 3), a `beta.mjs` jej nie uruchamia. Przyjąć poprawkę i dodać próbę do bramki.

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs                 # wszystkie bramki kandydata
node --test one/convergence-*.test.mjs
node one/convergence/mutacje.mjs
node one/convergence/proby.mjs --zapisz           # 13 prób Chromium pod izolacją
node one/convergence/proba-aktualizacji.mjs       # wymaga historii gita
node one/convergence/proba-kontraktu-fit.mjs      # łata wyłącznie w kopii tymczasowej
node one/convergence/start.mjs --demo             # potem adres z terminala, panel pod /genesis
# w terminalu serwera: nazwa konta wydaje kod operatora, "nowy <nazwa>" dowód rejestracji,
# "dopusc <organizacja> <powód>" i "cofnij <organizacja> <powód>" sterują bramką FIT
```

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Prawdziwego uwierzytelnienia. Zachowania na danych rzeczywistych. Gotowości do Bety: Genesis i Convergence czekają na niezależny audyt.
