# Convergence VI (RC2) · Genesis, One i Heritage w jednej aplikacji

Gałąź `codex/biegamy-convergence-lab`. Wyłącznie dane syntetyczne. Bez scalania do `main`, bez wdrożenia, bez migracji produkcyjnych. Aktywne gałęzie obu Astr pozostają bez zmian.

| Dokument | Treść |
|---|---|
| `RC2.md` | nominacja, skład, znalezione błędy, jak odebrać |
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

Lista policzona z porównania ze scaleniem ich gałęzi (`900aaa12` i `a63a5f5f`). Wszystkie pozostałe pliki One i Heritage są identyczne. Konflikty tych gałęzi w `panel.mjs`, `platforma.mjs`, `serwer.mjs`, `widok.mjs` i `wznow.mjs` rozwiązuje ta gałąź.

| Plik | Zmiana | Dla kogo |
|---|---|---|
| `one/platforma.mjs` | cel tygodnia, własne zajęcia i wejścia, kilometry tygodnia z dziennika, `przedluz`, `probki` | lokalna Astra |
| `one/cele.mjs` | cel obowiązujący w danym tygodniu, zestawienie tygodni | lokalna Astra |
| `one/terminy.mjs` | `dawne`: plany od poprzednich trenerów, tylko dla zawodnika | lokalna Astra |
| `one/serwer.mjs` | trasy Genesis i zegarka, przycinanie odpowiedzi do zgód, dawne plany w `historiaSerii`, odświeżenie sygnałów po zmianie celu, tryb Bety w `index.html` | lokalna Astra |
| `one/klub.mjs` | adapter zegarka, program ćwiczeń dla terminów z cyklu i jego brak dla własnych zajęć | lokalna Astra |
| `one/bramka-fit.mjs`, `one/plan-importu.mjs` | źródło `intervals` w dzienniku i dopasowaniu do planu | lokalna Astra |
| `one/panel.mjs`, `one/widok.mjs` | ekrany: cel, puste studio, karnet, dawne plany, dziennik z datami, słowa w trybie Bety | lokalna Astra |
| `one/okres.mjs`, `one/widok-fit.mjs` | słowa w trybie Bety | lokalna Astra |
| `one/wznow.mjs`, `one/oryginal.mjs` | rozwiązanie konfliktu; kopia próbna bez `preconnect` | lokalna Astra |
| `one/inwentaryzacja.test.mjs` | podstawa porównania przesunięta na `main` `22628977`, bo ta gałąź go zawiera | lokalna Astra |
| `one/heritage/most.mjs` | postęp tygodnia ostatniego biegu liczony według celu z tamtego tygodnia | Astra Cloud |
| `one/heritage/galeria.mjs`, `one/heritage/ciaglosc.mjs` | po jednym napisie w trybie Bety | Astra Cloud |
| `one/heritage/odbior.mjs` | korekta podaje rewizję sesji (uzgodnione wcześniej) | Astra Cloud |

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

**Zgody w odpowiedziach (A4, A23).** `genesis.przytnijOdpowiedz` usuwa tętno bez zgody na tętno, a cel, numery zleceń i porównanie z planem bez zgody na plan. Docelowo powinno to robić samo One.

**Tryb Bety.** `tozsamosc(..., {beta:'Zamknięta Beta'})` daje `data-beta` na stronie i zamyka `importuj` (403). W laboratorium nic się nie zmienia.

## Zadania

Lokalna Astra (One). Przyjęte w `900aaa12`: A1, A2, A12, A13, A14, A18, A19, A20.

- **A5, A9, A21.** Gotowe próby powyżej, z testami `convergence-cel` i `convergence-studio`. Przyjąć albo zastąpić.
- **A24. Błąd w One.** `treningWizyty` odrzucał każdy termin z cyklu, więc rozpoczęta wizyta zamykała klientowi ekran „Moje wizyty”. Poprawka w `klub.mjs`.
- **A25.** Zmyślone biegi i słowa laboratoryjne w trybie Bety: `probki` i `data-beta`.
- **A4, A23.** Zakresy zgód w samym One zamiast przycinania gotowych odpowiedzi.
- **A26.** Grafik studia ma granicę 250 pozycji razem z terminami minionymi. Przy 30 zajęciach w tygodniu wystarcza na 8 tygodni. Potrzebne archiwum minionych terminów.
- **A27.** Nowe studio nie ma stanowisk i nie ma polecenia, żeby je dodać. Do Bety nie jest to potrzebne.
- **A28.** Tempo docelowe nie ma polecenia. Dopóki go nie ma, ekran go nie pokazuje.
- **A16, A17, A11, A22.** Bez zmian: komunikat po odmowie FIT, powrót do pierwszego pliku po korekcie startu, panel właściciela w pakiecie Coach Pro, przycisk „Przywróć dostęp trenerowi” u osoby bez trenera.
- **A7, A8.** Etapy wygaszania duplikatów i pakiety startowe.

Astra Cloud (Heritage i odbiór).

- **C17.** Sprzeczność `rc2-gate/studio.mjs` i `black-box/usuwanie.mjs`. Propozycja: `propozycja-usuwanie.patch`.
- **C18.** Próba na tętno z okrążeń FIT: trener ze zgodą na plan i treningi, bez tętna, czyta `pomiary`. Żaden zestaw tego nie obejmował, a przeciek był także w `9404d563`.
- **C19.** Przyjąć zmianę w `heritage/most.mjs` i dwa napisy w trybie Bety.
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

## Uruchomienie

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
node one/instaluj.mjs
node one/convergence/kandydat.mjs                 # wszystkie bramki kandydata
node --test one/convergence-*.test.mjs
node one/convergence/proby.mjs                    # 16 prób Chromium pod izolacją
node one/convergence/mutacje.mjs                  # opcjonalnie zakres, np. 303-364
unshare -rn python3 one/hosting/bez-sieci.py node one/hosting/proba.mjs   # hosting bez sieci zewnętrznej
node one/convergence/proba-aktualizacji.mjs       # wymaga historii gita
node one/hosting/vps/proba-instalatora.mjs        # instalator serwera
node one/hosting/vps/proba-piaskownicy.mjs        # usługa w ograniczeniach systemd
node one/convergence/start.mjs --demo --konta     # ręcznie: adres, konta i hasła wypisze terminal
```

## Czego ta gałąź nie dowodzi

Prób na Androidzie, Windowsie, OBS ani fizycznym sprzęcie. Połączenia z prawdziwym projektem Supabase i intervals.icu. Działania na prawdziwym serwerze i pod systemd. Zachowania na danych rzeczywistych. Gotowości do Bety: RC2 czeka na niezależny odbiór.
