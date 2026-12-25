# Convergence VI (RC2) · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do `main`, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian.

| Dokument | Treść |
|---|---|
| `ODBIOR-ZGODY.md`, `one/dokumenty/ZGODY-ZDROWIE.md` | osobne zgody na tętno, odczucia i żywienie: zasady, zmiany w plikach, zadanie dla odbiorcy |
| `RC3.md`, `ODBIOR-RC3.md`, `ODBIOR-KILOMETRY.md` | złożenie, które czeka na odbiór: skład, konflikty, uprawnienia, braki, zadania dla odbiorcy |
| `RC2.md` | nominacja, skład, znalezione błędy, jak odebrać |
| `POPRAWKI-RC2.md` | poprawki po niezależnym odbiorze `a6ebcaa7`, z dowodem przed i po |
| `KANDYDAT-BETA.md` | macierz 15 blokad i decyzje dyrektora |
| `ZERO-DUCHOW.md` | usunięte konto nie wraca z kopii (niezależny PASS dla `9404d563`) |
| `KONTA-BIEGAMY.md`, `one/supabase-test/SUPABASE-TEST.md` | istniejące konta i pusty projekt testowy |
| `INTERVALS.md` | zegarki przez intervals.icu |
| `DANE-OSOBOWE.md`, `one/dokumenty` | eksport, usunięcie, projekty polityki, regulaminu i retencji |
| `one/hosting/HOSTING.md`, `one/hosting/VPS.md` | serwer krok po kroku |

Opis etapów I do V jest w tym samym pliku w commicie `9404d563`.

## Jak to działa w skrócie

- **Genesis** jest jedynym źródłem kont, ról, relacji trenerskich i zgód. One dostaje bieżący widok przed każdym żądaniem, bez restartu i bez drugiej bazy tożsamości.
- **One** trzyma dziennik biegów, plany, studio i skrzynkę. **Heritage** trzyma społeczność, odznaki i zdjęcia. Trzy moduły dzielą jedną sesję.
- O każdej operacji trenera rozstrzyga zakres zgody w Genesis. Odpowiedź jest dodatkowo przycinana do tych zakresów, zanim wyjdzie z serwera.
- Bramkę FIT otwiera decyzja operatora dla konkretnej organizacji. Sprawdza ją One i drugi raz most Genesis, tuż przed zapisem.
- Poza laboratorium wchodzi się kontem BiegaMy.run i zaproszeniem. Nie ma tam kont próbnych, zmyślonych biegów ani napisów o danych testowych.

## Zmiany w plikach obu Astr

Lista policzona z porównania ze scaleniem ich gałęzi (`1eba3cb1` i `a63a5f5f`). Wszystkie pozostałe pliki One i Heritage są identyczne. Konflikty tych gałęzi w `panel.mjs`, `platforma.mjs`, `serwer.mjs`, `widok.mjs` i `wznow.mjs` rozwiązuje ta gałąź.

| Plik | Zmiana | Dla kogo |
|---|---|---|
| `one/platforma.mjs` | cel tygodnia, własne zajęcia i wejścia, kilometry tygodnia z dziennika, `przedluz`, `probki` | lokalna Astra |
| `one/cele.mjs` | cel obowiązujący w danym tygodniu, zestawienie tygodni | lokalna Astra |
| `one/terminy.mjs` | `dawne`: plany od poprzednich trenerów, tylko dla zawodnika | lokalna Astra |
| `one/serwer.mjs` | trasy Genesis i zegarka, przycinanie odpowiedzi do zgód, dawne plany w `historiaSerii`, odświeżenie sygnałów po zmianie celu, tryb Bety w `index.html`, link „Moje konto”, moduł kodu z aplikacji z BiegaMy.run (`js/mfa.mjs`), manifest i ikony | lokalna Astra |
| `one/mutacje.mjs` | `cele.mjs` na liście kopiowanych plików, bo `platforma.mjs` go importuje | lokalna Astra |
| `one/klub.mjs` | adapter zegarka, program ćwiczeń dla terminów z cyklu i jego brak dla własnych zajęć, czekanie na cudzy odczyt pliku | lokalna Astra |
| `one/port-heritage.mjs` | wycofanie całej transakcji po nieudanym zatwierdzeniu (A31) | lokalna Astra |
| `one/bramka-fit.mjs`, `one/plan-importu.mjs` | źródło `intervals` w dzienniku i dopasowaniu do planu; dwa treningi uznane za osobne można dalej poprawiać i ukrywać | lokalna Astra |
| `one/panel.mjs`, `one/widok.mjs` | ekrany: cel, puste studio, karnet, dawne plany, dziennik z datami, słowa i komunikaty o błędach w trybie Bety, opis zgody przy przycisku | lokalna Astra |
| `one/okres.mjs`, `one/widok-fit.mjs` | słowa w trybie Bety | lokalna Astra |
| `one/wznow.mjs`, `one/oryginal.mjs` | rozwiązanie konfliktu; kopia próbna bez `preconnect` | lokalna Astra |
| `one/inwentaryzacja.test.mjs` | podstawa porównania przesunięta na `main` `22628977`, bo ta gałąź go zawiera | lokalna Astra |
| `one/heritage/most.mjs` | postęp tygodnia ostatniego biegu liczony według celu z tamtego tygodnia | Astra Cloud |
| `one/heritage/spolecznosc.mjs`, `one/heritage/magazyn.mjs`, `one/heritage/one.mjs` | wycofanie całej transakcji po nieudanym zatwierdzeniu (C22) | Astra Cloud |
| `one/heritage/galeria.mjs`, `one/heritage/ciaglosc.mjs` | po jednym napisie w trybie Bety | Astra Cloud |
| `one/heritage/aparat.mjs` (nowy), `one/heritage/wspolny.mjs` | zdjęcie zmniejszane na urządzeniu przed wysłaniem (C21) | Astra Cloud |
| `one/world/gra.mjs`, `one/world/swiat.mjs`, `one/world/start.mjs` | lżejszy obraz bez karty graficznej, limit 500 ms bez zmian | lokalna Astra |
| `one/pokaz.mjs`, `one/styl.css` | pokaz na całym oknie, gdy przeglądarka nie da pełnego ekranu | lokalna Astra |
| `one/proba.mjs` | dziennik mówi, czy pełny ekran i zasłonięcie karty dała przeglądarka | lokalna Astra |
| `one/heritage/odbior.mjs` | korekta podaje rewizję sesji (uzgodnione wcześniej) | Astra Cloud |

## Przyjęcie One `900aaa12`, plik po pliku

Zakres z `one/ZERO_GHOSTS.md`: B5, B6, B7, B10 i B13. Gdy lokalna Astra przyjęła mój wcześniejszy kontrakt, wygrywa jej wersja, a moja próba znika.

| Plik | Rozstrzygnięcie |
|---|---|
| `archiwum`, `pomiar-biegu`, `lapy`, `dziennik`, `decyzje`, `postep`, `seria-sqlite` | wersja One bez zmian |
| `platforma` | wersja One: odejście offline, zwolnienie miejsc i kolejek, uśpione profile, 100 sesji na konto. Moje próby B5 i B10 usunięte. Zostają nowe: cel tygodnia, studio, `przedluz` |
| `bramka-fit` | wersja One: `dopuszczona`, korekta i wycofanie własnego FIT. Dołożone źródło `intervals` |
| `klub`, `terminy` | wersja One. Dołożone: adapter zegarka, program dla terminów z cyklu, dawne plany |
| `serwer` | wersja One: kontrola `rozstrzygnijFit`, margines gniazd 15 s dla wspólnego hosta. Zachowane: uwierzytelnianie, polityka CSP gospodarza, router i przycinanie do zgód |
| `widok`, `panel`, `wznow` | wersja One dla własnego FIT i laboratorium. Zachowane ekrany Heritage Preview |
| testy One | wszystkie bez zmian, poza jedną sumą kontrolną w `inwentaryzacja.test.mjs` |

`one/zero-ghosts-host.patch` nakłada się czysto na `49e5fcff`, dla którego powstał. W RC2 go nie nakładam, bo te same trzy miejsca (`srodowisko`, `proba-aktualizacji`, `hosting/gospodarz`) mają już ten kontrakt, a gospodarz pyta dodatkowo, na jakie dane wydano dopuszczenie. Bez decyzji gospodarza bramka odmawia, tak jak chciała lokalna Astra.

Dwie rzeczy, które `ZERO_GHOSTS.md` zostawia otwarte, czyli usuwanie po uruchomieniu galerii medali (C13) i stare kopie bez aktualnego rejestru, zamknęło Zero Ghosts z niezależnym PASS dla `9404d563`. RC2 powtarza te próby.

## Nowe kontrakty do przyjęcia

**Cel tygodnia (A5, B14).** Tylko sesja zawodnika, na własnym profilu.

```
celTygodnia {}                    -> {metry, wersja, historia:[[poniedziałek, metry]], tygodnie:[{od, metry:[...], cel}]}
celTygodnia {metry, wersja}       metry: null albo 1000..500000, wersja: z ostatniego odczytu
```

Zmiana obowiązuje od bieżącego poniedziałku w Polsce. Jeden tydzień ma jeden cel, a wcześniejsze zachowują swój. Stara wersja daje 409, to samo żądanie po utraconej odpowiedzi nie zapisuje drugi raz. Zapis leży w migawce profilu One (`cele`, `celNr`), więc znika razem z kontem i trafia do kopii danych. Trener widzi bieżący cel przy zgodzie na plan, a historii zmian nie widzi. Heritage pyta przez `p.celeTygodni(sesja)`.

**Studio (A21, B14).**

```
noweZajecia {nazwa, godzina, limit, miejsce}    właściciel      -> {zajecia: id}
usunZajecia {zajecia}                           właściciel      tylko własny wzór, terminy zostają
przyznajWejscia {klient, ile, wejscia}          właściciel i recepcja, ile może być ujemne, wejscia: stan z ekranu
```

Własne zajęcia są wzorem dla istniejącego `cyklGrafiku`. Rezerwuje się dopiero termin z datą. Wszystko zapisuje dziennik wizyt, więc restart odtwarza ten sam stan w tej samej kolejności. Studio z wizytami sprzed RC2 zachowuje przykładowy grafik, bo inaczej jego historia by się nie odtworzyła.

**Dawne plany (A9, B15).** `terminy.dawne(p, sesja)`. W odpowiedzi `historiaSerii` dla zawodnika jednostki bez zatwierdzonego FIT są w `biegi.plan` z polem `dawny:true`, a wykonane w `dawneWykonane` z polem `wykonano`. Dzięki temu przechodzą zarówno testy One, jak i próba B15 Astry Cloud. Trener nie dostaje żadnego z tych pól. Dawne jednostki nie biorą udziału w dopasowaniu wykonania, bo numery biegów powtarzają się u kolejnych trenerów.

**Zgody w odpowiedziach (A4, A23).** Od RC3 pilnuje ich samo One: `zakresyRaportu` w `platforma.mjs` i `prawa` w `pomiar-biegu.mjs` usuwają tętno bez zgody na tętno, a cel, numery zleceń i porównanie z planem bez zgody na plan. Genesis podaje tylko zakresy (`zakresyTrenera`). Dawne przycinanie gotowych odpowiedzi zniknęło.

**Zgody na dane o zdrowiu.** `zdrowie.mjs` mówi, które polecenia niosą tętno, odczucia albo żywienie, i nie przepuszcza ich bez ważnej zgody osoby (428). Plik FIT przechodzi, ale bez tętna. Tekst i wersje: `one/dokumenty/ZGODY-ZDROWIE.md`. Wejście: `zdrowie`, `udzielZdrowie {kategoria, wersja, klucz}`, `cofnijZdrowie {kategoria, klucz}`. Bez dokumentów, czyli w laboratorium, nic się nie zmienia.

**Tryb Bety.** `tozsamosc(..., {beta:'Zamknięta Beta'})` daje `data-beta` na stronie, zamyka `importuj` (403) i włącza instalację na telefonie (`convergence/aplikacja.mjs`). Przy logowaniu kontem BiegaMy.run w nagłówku jest link „Moje konto”. W laboratorium nic się nie zmienia.

**Rodzaj danych przy dopuszczeniu FIT (B6).** `decyzjaImportu(g, sesja, tryb)`: dopuszczenie na dane syntetyczne nie otwiera bramki w Becie. Trybu dla prawdziwych biegów Genesis nie zna, dopóki nie zdecyduje dyrektor.

## Zadania

Lokalna Astra (One). Przyjęte w `900aaa12`: A1, A2, A12, A13, A14, A18, A19, A20.

- **A5, A9, A21.** Gotowe próby powyżej, z testami `convergence-cel` i `convergence-studio`. Przyjąć albo zastąpić.
- **A24. Błąd w One.** `treningWizyty` odrzucał każdy termin z cyklu, więc rozpoczęta wizyta zamykała klientowi ekran „Moje wizyty”. Poprawka w `klub.mjs`.
- **A25.** Zmyślone biegi i słowa laboratoryjne w trybie Bety: `probki` i `data-beta`.
- **A4, A23.** Zamknięte w Real Athlete II: zakresy zgód pilnuje samo One.
- **A26.** Grafik studia ma granicę 250 pozycji razem z terminami minionymi. Przy 30 zajęciach w tygodniu wystarcza na 8 tygodni. Potrzebne archiwum minionych terminów.
- **A27.** Nowe studio nie ma stanowisk i nie ma polecenia, żeby je dodać. Do Bety nie jest to potrzebne.
- **A28.** Tempo docelowe nie ma polecenia. Dopóki go nie ma, ekran go nie pokazuje.
- **A22.** Zrobione w `panel.mjs`: `wlasne` mówi, czy osoba ma trenera (`maTrenera`), a bez trenera nie ma przycisku.
- **A29.** Członek klubu widzi tylko wydarzenia, a One nie ma polecenia, żeby je dodać. Do Bety ta rola nie jest potrzebna.
- **A30.** Zrobione w `panel.mjs`: po powrocie do aplikacji otwarta sekcja wraca z wpisanym tekstem i wybranym plikiem, ale dopiero gdy serwer potwierdzi, że dostęp się nie zmienił. Widok zamyka drugie z rzędu pytanie bez odpowiedzi, a nie pierwsze. Gdy serwer milczy, ekran może więc zostać widoczny do około 13 s zamiast 6,5 s. Odmowa serwera zamyka go od razu, jak dotąd. Zostaje: po dłuższym braku sieci niezapisany tekst przepada.
- **A31. Błąd w One i Heritage.** `SAVEPOINT` poza transakcją zatwierdza dopiero przy `RELEASE`. Gdy inny program czyta wtedy plik, `RELEASE` pada, `ROLLBACK TO` z drugim `RELEASE` też, i transakcja zostaje otwarta. Następne zapisy tego połączenia wyglądają na udane, a znikają przy pierwszym `ROLLBACK`. Poprawka: `isTransaction` przed punktem zapisu i zwykły `ROLLBACK`, gdy był pierwszy. W One to `port-heritage.mjs`. Do tego `klub.mjs` czeka do 5 s na cudzy odczyt.
- **A16, A17, A11.** Bez zmian: komunikat po odmowie FIT, powrót do pierwszego pliku po korekcie startu, panel właściciela w pakiecie Coach Pro.
- **A7, A8.** Etapy wygaszania duplikatów i pakiety startowe.

Astra Cloud (Heritage i odbiór).

- **C17.** Sprzeczność `rc2-gate/studio.mjs` i `black-box/usuwanie.mjs`. Propozycja: `propozycja-usuwanie.patch`.
- **C18.** Próba na tętno z okrążeń FIT: trener ze zgodą na plan i treningi, bez tętna, czyta `pomiary`. Żaden zestaw tego nie obejmował, a przeciek był także w `9404d563`.
- **C19.** Przyjąć zmianę w `heritage/most.mjs` i dwa napisy w trybie Bety.
- **C20.** Dla wiadomości: `heritage/beta-relacje.py` potrafiła paść w wierszu 98, także na `9404d563`. Próba wyłączała sieć i klikała „Odśwież widok”, a One w tej samej chwili samo kasowało ekran. Przyczyną było zachowanie One opisane w A30, więc próba zostaje bez zmian.
- **C21.** Zrobione, do przyjęcia. Zdjęcie prosto z telefonu zmniejsza przeglądarka przed wysłaniem, więc oryginał i zapisane w nim położenie nie opuszczają urządzenia. Limity serwera i dekoder bez zmian. Dowód: `POPRAWKI-RC2.md`, punkt 4.
- **C22.** Ten sam błąd co A31 w `spolecznosc.mjs`, `magazyn.mjs` i `one.mjs`. Próby: „ktoś czyta bazę w chwili zapisu” w `hosting-kopie.test.mjs` i „inny program czyta bazy” w `hosting-gospodarz.test.mjs`.
- **C13.** Każda nowa tabela Heritage wymaga wpisu w `mapa-danych.mjs`.
- **C3, C4, C11, C16.** Bez zmian: rozjemca odznak na uprawnieniach Genesis, odpowiedniki czterech duplikatów One, odznaki za porę dnia po korekcie startu, rodzaje biegów bez własnych odznak.

## Znane ograniczenia

- Przyjęcie tożsamości przebudowuje cały widok przy każdej zmianie w dzienniku Genesis. Przy dużej skali potrzebna będzie wersja przyrostowa.
- Przy błędzie zapisu migawki pamięć One wyprzedza dysk do następnego zapisu. Źródłem pozostaje Genesis.
- One liczy dzień według strefy z pliku, Heritage według Europe/Warsaw. Bieg spoza tej strefy może trafić do sąsiedniego dnia.
- Odznaki za porę dnia zostają w historii po korekcie startu.
- Zarządca wskazuje zapraszaną osobę numerem konta, który ta osoba widzi u siebie. One nie zna adresów e-mail.
- Jedno konto ma najwyżej 10 sesji tożsamości i 10 sesji One. Jedenasta zamyka najstarszą.
- One zna jednego trenera na zawodnika.
- Powrót do wersji sprzed aktualizacji działa wyłącznie z kopii zrobionej przed nią. Stary kod odmawia otwarcia nowej bazy.
- Pakiet Coach Pro nie ma modułu studia, więc właściciel organizacji niezależnego trenera zarządza nią w panelu Genesis.

## Przejście ze starego BiegaMy.run

Narzędzia, próby i zmiany w cudzych plikach: `one/migracja/MIGRACJA.md`. Plan dnia dla dyrektora: `one/hosting/przejscie/DZIEN-PRZEJSCIA.md`.

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs                 # wszystkie bramki kandydata
node --test one/convergence-*.test.mjs
node one/convergence/proby.mjs                    # 32 próby Chromium pod izolacją, w tym dwie przez HTTPS
node one/convergence/mutacje.mjs                  # opcjonalnie zakres, np. 303-364
unshare -rn python3 one/hosting/bez-sieci.py node one/hosting/proba.mjs   # hosting bez sieci zewnętrznej
node one/convergence/proba-aktualizacji.mjs       # wymaga historii gita
node one/hosting/vps/proba-instalatora.mjs        # instalator serwera
node one/hosting/vps/proba-piaskownicy.mjs        # usługa w ograniczeniach systemd
node one/convergence/start.mjs --demo --konta     # ręcznie: adres, konta i hasła wypisze terminal
```

## Czego ta gałąź nie dowodzi

Prób na prawdziwym telefonie, Windowsie, OBS ani innym fizycznym sprzęcie. Połączenia z prawdziwym projektem Supabase i intervals.icu. Działania na prawdziwym serwerze i pod systemd. Zachowania na danych rzeczywistych. Gotowości do Bety: RC2 czeka na niezależny odbiór.
