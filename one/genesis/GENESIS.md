# Genesis · wspólna tożsamość BiegaMy One

Fundament na gałęzi `codex/biegamy-genesis-foundation`, baza `9a166b78` (integracja One). Wyłącznie dane syntetyczne, bez połączenia z produkcją i bez zmian w plikach One oraz Heritage.

## Co jest

| Plik | Zakres |
|---|---|
| `zdarzenia.mjs` | Wspólny kontrakt zdarzeń: stała koperta, zamknięty katalog 30 typów, dziennik dopisywany z łańcuchem skrótów, treść osobowa obok łańcucha |
| `genesis.mjs` | Konta, organizacje, role, relacje zawodnik–trener, wersjonowane zgody, decyzja `moze`, historia członkostwa, rewizja dostępu |
| `zrodla.mjs` | Mapa autorytatywnych źródeł danych dla Genesis, One i Heritage |
| `migracja.mjs` | Próbna migracja rekordów syntetycznych z One i laboratorium Heritage |
| `most-one.mjs` | Most do platformy One: dane One odtwarzane z Genesis oraz straż sesji wiążąca sesję z rewizją konta i zakresami zgód |
| `most-heritage.mjs` | Adapter autoryzacji dla portów Heritage |
| `uwierzytelnienie.mjs` | Kontrakt dostawcy logowania i sesje tożsamości |
| `dostawca-biegamy.mjs` | Adapter istniejącego logowania BiegaMy.run. Żeton potwierdza wydawca (każdy klucz podpisu, także HS256) albo lokalnie klucz publiczny |
| `baza-v4.mjs` | Baza zapisana poprzednim kodem, do testów podnoszenia wersji |
| `mutacje.mjs` | mutacje reguł, wszystkie muszą być wykryte przez testy. Liczbę wypisuje program. Argument zawęża przebieg do pliku albo zakresu |

## Zasady modelu

- Jedno konto ma dowolnie wiele ról w dowolnie wielu organizacjach. Rola `operator` istnieje tylko w organizacji `platforma`.
- Każda zmiana to jedno lub kilka zdarzeń i projekcja w jednej transakcji SQLite. Projekcje są funkcją dziennika: `odtworz()` buduje je od zera i porównuje z bieżącymi.
- Zgody udziela wyłącznie zawodnik, osobno dla zakresów `plan`, `treningi`, `tetno`, `odczucia`, `zywienie`, `wizyty`, ze wskazaniem wersji tekstu. Każde udzielenie i cofnięcie to nowa wersja.
- Zgoda na dane o zdrowiu to osobna sprawa niż zakres dla trenera. Osoba decyduje raz dla całego One, osobno o tętnie, odczuciach i żywieniu (`udzielZdrowie`, `cofnijZdrowie`), z wersją tekstu. Nikt nie udzieli jej za nią, a trener nie dostanie zakresu, na który jej nie ma. Cofnięcie zabiera też zakresy trenerów i czeka w `zdrowieDoWyczyszczenia`, aż dane znikną z baz. Wersja 8 bazy dodaje dwie tabele i nikomu niczego nie nadaje.
- Koniec relacji lub utrata roli cofa zależne zgody. Przywrócenie roli lub relacji niczego nie wskrzesza.
- Rola zarządcza (właściciel, administrator, operator) nie daje wglądu w dane sportowe zawodnika.
- Każda zmiana dostępu podnosi `rewizja` konta po obu stronach. Sesja One ma wiązać się z tą wartością przy logowaniu.
- Klucz ponowienia: ta sama operacja jest obojętna, inna treść pod tym samym kluczem zwraca 409.

## Decyzje dyrekcji z 21.12.2026, wdrożone

1. Własność domen jest ustalona w `zrodla.mjs`: Genesis (tożsamość, role, organizacje, członkostwo, relacje, zgody, autoryzacja, audyt uprawnień), One (dziennik, importy, plany, Coach Pro, skrzynka, cele, Studio OS, rezerwacje, karnety), Heritage (społeczność, profile, znajomi, obserwujący, odznaki, wyzwania, pojedynki, dobroczynność, Miasto Dobra), World (wyniki wirtualne, historia gry, osiągnięcia gry). `doWygaszenia()` wylicza zdublowane mechanizmy do usunięcia u dotychczasowego wykonawcy.
2. Solo trener sam zakłada organizację (`zalozOrganizacje`) i zostaje właścicielem. Migracja organizacji bez właściciela wymaga jawnej decyzji operatora. Właściciel nie dostaje wglądu w dane sportowe.
3. Zgoda z One jest przenoszona tylko na zakresy `plan` i `treningi`. Pozostałe cztery zakresy dostają wpis `wymaga-potwierdzenia` i trafiają do `doPotwierdzenia` zawodnika. Każda decyzja migracyjna (pominięcie, decyzja operatora, potwierdzenie) jest zdarzeniem w dzienniku.

Poza listą dyrekcji zostały trzy domeny oznaczone jako `proponowane`: sesje, żywienie, pomiary FIT (wszystkie po stronie One).

## Poprawki po audycie Astry Cloud (22.12.2026)

- **G5.** `moze` rozstrzyga wyłącznie w ramach wskazanej aktywnej roli (`rola` jest obowiązkowa). Konto z rolą trenera i zawodnika nie łączy uprawnień obu ról w jednej sesji. Adapter Heritage wymaga sesji z aktywną rolą zawodnika.
- **G6.** `korektaNadmiaru` cofa nową wersją każdą obowiązującą zgodę z tekstem migracyjnym poza zakresami `plan` i `treningi`, zapisuje decyzję `korekta` i dopasowuje odcisk rekordu. Uruchamia się przy każdej migracji, jest powtarzalna, niczego nie udziela i nie rusza zgód potwierdzonych przez zawodnika innym tekstem. Historia wersji zostaje w całości.
- Regresja obu ustaleń: `one/genesis-audyt.test.mjs`. Opisów G5 i G6 nie znalazłem w opublikowanych plikach Heritage (audyt-genesis.mjs zawiera G1 do G4), więc odtworzyłem je z opisu zlecenia.

## Uruchomienie

```bash
node one/instaluj.mjs
node --test one/genesis-*.test.mjs
node one/genesis/mutacje.mjs
```

Wymaga Node 24.12.0 i strefy Europe/Warsaw, jak reszta One.

## Czego jeszcze nie ma

Prawdziwych danych, połączenia z produkcyjnym logowaniem, terminu przechowywania dowodów zgód i niezależnego audytu.

## Ograniczenia mostu

- One zna jednego trenera i jedną flagę zgody na zawodnika. Druga relacja dostaje 409 przed zapisem. Gdy dawna baza ma już dwie, `daneOne` nie wskazuje żadnego trenera, dopóki właściciel nie rozłączy jednej.
- Flaga `zgoda` w danych One odpowiada zakresowi `treningi`. Zakres `plan` egzekwuje dopiero straż sesji.
- Dane One są migawką. Po zmianie w Genesis straż zamyka sesję, a nową platformę trzeba zbudować z aktualnych danych.

## Pakiet III: zaproszenia, uwierzytelnienie, znacznik zmiany

- `zapros`, `odpowiedzNaZaproszenie`, `cofnijZaproszenie`, `zaproszeniaKonta`, `zaproszeniaOrganizacji`. Rola powstaje dopiero po zgodzie zaproszonej osoby. Ważność 14 dni. Zarządca nie zaprasza do roli, której sam nie może nadać.
- `zmienOrganizacje` (nazwa, właściciel albo operator).
- `powiazKonto`, `zarejestruj`, `kontoPodmiotu`: powiązanie konta z podmiotem dostawcy logowania. W bazie i dzienniku jest wyłącznie skrót SHA-256 pary dostawca i podmiot. Jeden podmiot, jedno konto, bez przepinania.
- `one/genesis/uwierzytelnienie.mjs`: kontrakt dostawcy, usługa sesji tożsamości, lokalny dostawca testowy, `sprawdzKontrakt`. Dostawca laboratoryjny działa tylko przy `laboratorium:true`.
- `glowa()`: numer ostatniego zdarzenia, tani znacznik zmiany dla modułów trzymających widok tożsamości w pamięci.
- `daneOne(..., {pakiet})`: pakiet nowej organizacji dostarcza One (stała albo funkcja).
- Schemat bazy w wersji 3 (tabele `g_zaproszenia`, `g_powiazania`), z podniesieniem z wersji 1 i 2 bez utraty dziennika. Katalog zdarzeń ma 20 typów.
- Testy 43, mutacje 68, wszystkie wykryte.

## Pakiet IV: dopuszczenie organizacji do bramki FIT, okres zgody per zakres

**Stan dzisiejszy: nic nie zostało otwarte.** Bramka FIT One (`one/bramka-fit.mjs`) przyjmuje wyłącznie organizacje `bm`, `klub`, `fit`. Ten pakiet niczego do tej listy nie dodaje. Dokłada drugi zamek po stronie tożsamości i opisuje, co musi się stać, żeby lista mogła kiedyś zniknąć.

### Decyzja

- `dopusc(autor,{org,bramka:'import-fit',tryb:'syntetyczny',powod})`: tylko operator platformy albo serwer. Operator nie dopuszcza organizacji, w której sam ma rolę.
- `cofnijDopuszczenie(autor,{org,bramka,powod})`: operator, serwer albo właściciel organizacji. Zawęzić może więcej osób niż otworzyć.
- `dopuszczenia(autor,org)`: stan, tryb, powód, wersja. Dla operatora i zarządców.
- `moze({konto,org,rola:'zawodnik',akcja:'import.zatwierdz',cel:konto,tryb})`: czynne konto, aktywna rola zawodnika, własne dane i aktywne dopuszczenie organizacji **na te same dane**. Bez pola `tryb` pytanie dotyczy danych syntetycznych.
- Dopuszczenie nie wynika z założenia organizacji, z pakietu, z roli właściciela ani z migracji. Podniesienie schematu nikogo nie dopuszcza.

Każda decyzja to zdarzenie w dzienniku (`dopuszczenie.nadane`, `dopuszczenie.cofniete`) z autorem, powodem i numerem wersji. Schemat bazy w wersji 4, z podniesieniem z wersji 1, 2 i 3.

### Most `one/genesis/most-fit.mjs`

`portImportu(g,{sesja,port})` opakowuje port importu One. Pyta Genesis przed zapisem i drugi raz w `potwierdz`, czyli wewnątrz transakcji One tuż przed COMMIT. Zgoda Genesis nigdy nie zastępuje odmowy One: warunki łączy **i**, nie **lub**.

`sprawdzKontraktFit(probka)` to testy kontraktowe: brak dopuszczenia, cudza rola, cofnięcie w trakcie zapisu, wyjątek w potwierdzeniu, ponowienie po cofnięciu, zachowanie historii oraz to, że decyzja operatora otwiera dokładnie jedną organizację. Przechodzi je prawdziwa bramka One (test w Convergence).

### Dowolne nowe organizacje

Decyzja z 22.12.2026: operator może świadomie dopuszczać organizacje do FIT. Lokalna Astra przyjęła ten kontrakt w One (`171eee06`), ostrzej, niż proponowałem: bez gospodarza bramka nie przepuszcza nikogo, także dawnych organizacji próbnych.

```js
// gospodarz, w każdym miejscu, w którym powstają usługi One
const uslugi=klub(plik,{dopuszczona:k=>decyzjaImportu(g,k).ok})
// środowisko z prawdziwymi osobami
const uslugi=klub(plik,{dopuszczona:k=>decyzjaImportu(g,k,'rzeczywisty').ok})
```

`dopuszczona` jest synchroniczna, dostaje kontekst sesji ustalony przez serwer (nigdy pola żądania) i zamyka się przy błędzie: wyjątek, obietnica albo cokolwiek innego niż `true` to odmowa. One pyta drugi raz wewnątrz transakcji, tuż przed zapisem. `node one/convergence/proba-kontraktu-fit.mjs` na gałęzi Convergence uruchamia testy bramki One bez zmian i cały przepływ HTTP w nowej organizacji.

Do tej decyzji ostatni punkt kontraktu mówił, że zgoda Genesis nie rozszerza stałej listy w One. Jest świadomie odwrócony.

### Czego wymaga tryb danych rzeczywistych

Wartości `rzeczywisty` nie ma w kontrakcie: Genesis odrzuca dopuszczenie w tym trybie, a gospodarz Bety pyta właśnie o niego, więc w Becie dostaje odmowę. Dopuszczenie na dane syntetyczne niczego tam nie otwiera. Dodanie tej wartości wymaga wcześniej: decyzji dyrekcji, prawdziwego uwierzytelnienia (sesja z `laboratoryjna:false`), niezależnego audytu bramki i mostu, ustalenia, czym jest dowód pochodzenia pliku (dziś serwer nie potwierdza urządzenia ani GPS), zasad przechowywania i usuwania oraz podstawy prawnej przetwarzania danych.

### Okres zgody per zakres

`daneOne` podaje dla każdego zawodnika `okresy:{plan,treningi}`: numer ostatniej decyzji wobec bieżącego trenera. One wiąże z nim to, co trener widzi. Bez tego ponowna zgoda na treningi odsłaniała importy zatwierdzone przed jej cofnięciem.

Testy 48, mutacje 81, wszystkie wykryte.

## Pakiet V: logowanie BiegaMy.run, usunięcie konta, kopia danych, moderatorzy (22.12.2026)

### Zdarzenia w schemacie 2

Pola z treścią o osobie (`USUWALNE`: nazwa, powody, odcisk logowania, skróty migracji) nie wchodzą do łańcucha. Trafia tam zobowiązanie `skrót(pole, sól, treść)`, a treść z solą leży w `g_tresci`. Podobnie treść żądania o danym kluczu: zostaje tylko solony skrót do rozpoznania powtórki.

`sprawdz()` odróżnia: `kontrakt`, `numeracja`, `skrot`, `tresc` (podmieniona), `brak tresci` (skasowana bez usunięcia konta), `tresc po usunieciu`, `tresc bez zdarzenia`.

Schemat 1 jest czytany i nigdy nieprzepisywany. Konto z takimi wpisami nie da się usunąć, bo jego treść jest częścią łańcucha. Istnieje wyłącznie w laboratorium.

### Usunięcie konta

- `usunKonto(autor,{konto,powod})`: osoba tylko siebie (`decyzja-uzytkownika`), operator innych (`decyzja-operatora`), system także `konto-macierzyste` i `odtworzenie-kopii`. Jedna transakcja: koniec relacji, zgód, zaproszeń i ról, odcięcie logowania, skasowanie treści.
- `przeszkodyUsuniecia`: ostatni właściciel, ostatni operator, konto sprzed schematu 2.
- `zamknijOrganizacje(autor,{org})`: gdy nie ma w niej nikogo poza właścicielem. Do zamkniętej organizacji nikt nie wraca.
- `doWyczyszczenia({mapa})` i `odnotujWyczyszczenie({konto,mapa})`: pozostałe moduły potwierdzają pracę według wersji swojej mapy danych. Nowa wersja mapy ponawia czyszczenie.
- Usunięte konto nie wraca przez polecenia, stare klucze ani ponowną migrację (stan `usuniety` w planie migracji).
- Dziennik zachowuje zdarzenia, czasy i numery. `PRAGMA secure_delete` nadpisuje skasowaną treść w pliku.

### Kopia danych

`eksport(autor,{konto})`: konto, logowanie, role, zgody i historia. Inne osoby występują przez rolę. Powód, który ktoś wpisał o sobie, nie trafia do kopii drugiej strony.

### Logowanie

- Wynik dostawcy może nieść `poziom` (aal1, aal2), `kiedy` (czas podania hasła) i `znak` (skrót podpisanej treści).
- Dowód otwiera sesję najwyżej raz. Jedno konto ma do 10 sesji, najstarsza ustępuje nowej.
- `dopuszczaRole(zeton,rola)`: trener, właściciel, administrator i operator wymagają aal2.
- `potwierdzPonownie(zeton,{dostawca,dowod})`: ta sama osoba, hasło podane w ciągu 5 minut.
- Poza laboratorium numer konta nadaje Genesis. Wybrana nazwa zostałaby w dzienniku na zawsze.
- `dostawca-biegamy.mjs`: opis i warunki podłączenia w `one/convergence/KONTA-BIEGAMY.md`.

### Moderatorzy

`wyznaczModeratora({org,konto,zakres})`, `odwolajModeratora`, `moderatorzy`. Wyznacza właściciel organizacji albo operator. Zakres trzeba podać za każdym razem:

| Zakres | `moze(... 'moderacja.zdjecia')` | `moze(... 'moderacja.zgloszenia')` |
|---|---|---|
| `zdjecia` | tak: zgoda na publikację zdjęcia albo odmowa | nie |
| `wszystko` | tak | tak: ukrycie zgłoszonego wpisu lub komentarza |

Z żadnej roli nie wynika prawo do moderacji, a z moderacji nie wynika nic innego. Ponowne wyznaczenie zmienia zakres i zostawia ślad w dzienniku. Utrata ostatniej roli w organizacji kończy wyznaczenie, a powrót go nie przywraca. Heritage dostaje tę decyzję przez sesję One jako `tylkoFoto`.

### Most do One

Nowa osoba dostaje pusty tydzień bez celu i tempa. Wcześniej most kopiował profil wzorcowy, więc prawdziwy człowiek zobaczyłby cudzy plan jako własny. Cel tygodnia i tempo należą do One, które nie ma jeszcze polecenia, by je ustawić. Do tego czasu wartości startowe może podać wyłącznie wzorzec One (`nowaOsoba`).

Schemat bazy w wersji 5 (`g_tresci`, `g_usuniecia`, `g_moderatorzy`), z podniesieniem z wersji 1 do 4 bez zmiany ani jednego starego wpisu. Testy 71, mutacje 179, wszystkie wykryte.

## Pakiet VI: logowanie bez zmiany klucza produkcji, odnawianie i unieważnianie sesji (22.12.2026)

- `pytanieWydawcy(wydawca,{kluczPubliczny})`: One pyta wydawcę `GET /user` żetonem osoby. Wydawca sprawdza podpis własnym kluczem, istnienie konta, blokadę i to, czy sesja nadal trwa. Działa przy wspólnym sekrecie HS256, przy ES256 i w trakcie zmiany klucza. **Klucza produkcji nie trzeba ruszać.** Z odpowiedzi One bierze wyłącznie numer osoby.
- `dostawcaBiegaMy({pytaj})` albo `dostawcaBiegaMy({zrodlo})`: dokładnie jeden sposób. Bez potwierdzenia wydawcy `sprawdz` daje `null`. Żetony o złej treści (inny wydawca, odbiorca, rola, wiek) nie wychodzą do sieci.
- Odmowa to wyłącznie 400, 401 i 403. Awaria, limit, uśpiony projekt i zły adres dają 503, żeby nikt nie widział „złego hasła", gdy nie działa logowanie. Najwyżej 10 pytań naraz i 120 na minutę.
- Klucz tajny (`sb_secret_…` albo rola `service_role`) wklejony zamiast publicznego zatrzymuje start.
- `przygotuj({dostawca,dowod})`: krok sieciowy przed poleceniem z dowodem. Reszta sesji pozostaje synchroniczna.
- `odnow(zeton,{dostawca,dowod})`: świeży żeton tej samej osoby przedłuża sesję o najwyżej 30 minut, łącznie do 12 godzin od zalogowania. Poziomu aal2 nie da się przy tym obniżyć. Kto stracił sesję w BiegaMy.run (wylogowanie, zmiana hasła, blokada, usunięcie konta), świeżego żetonu nie dostanie i One zamknie się najpóźniej po pół godzinie.
- Test: `node --test one/genesis-wydawca.test.mjs`. Atrapa odtwarza reguły z otwartego kodu Supabase Auth 2.200.0 (`internal/api/auth.go`). **To nie jest odbiór na prawdziwym projekcie.**

## Pakiet VII: zaproszenia do zamkniętej Bety (22.12.2026)

Decyzja dyrekcji: Beta dla najwyżej 20 zaproszonych osób. Do tej pory w trybie docelowym profil One mógł założyć każdy, kto ma konto w BiegaMy.run. Istniejące konto nadal wystarcza do zalogowania i nikt nie rejestruje się drugi raz, ale pierwsze wejście wymaga teraz jednorazowego zaproszenia.

- Kod (16 znaków, 80 bitów losowości) widzi tylko osoba, która go wydała. Dziennik zna jego skrót: `wstep.wydany`, `wstep.cofniety`, `wstep.uzyty`.
- Wydaje i cofa wyłącznie operator platformy albo polecenie obsługi na serwerze. Kod działa raz i 14 dni, bez względu na wielkość liter i myślniki.
- Miejsce zajmuje każde istniejące konto poza operatorami oraz każdy kod, który jeszcze działa. Zmniejszenie liczby miejsc obowiązuje także dla kodów wydanych wcześniej. Usunięte konto oddaje miejsce, ale stary kod już nie wpuści.
- Kod przepada w tej samej transakcji, w której powstaje konto. Zły dowód logowania albo zajęte konto go nie zużywają.
- Liczbę miejsc podaje gospodarz: `sesje(g,{miejsca:20})`. Bez niej rejestracja jest otwarta. Tak działa tylko laboratorium.

Schemat bazy w wersji 7 (`g_dokumenty`), z podniesieniem z wersji 1 do 6 bez zmiany ani jednego starego wpisu. **Nowa wersja tylko dodaje tabele i indeksy.** Dzięki temu kopię sprzed aktualizacji da się wyczyścić z usuniętych kont nowszym kodem, a starsze wydanie nadal ją otworzy (`hosting/kopie.mjs`, `oddajBudowe`).

**Regulamin.** Zdarzenie `dokument.przyjety {dokument, wersja}` zapisuje wyłącznie sama osoba. Operator, serwer ani przejście ze starej aplikacji nie przyjmą go za nią. Wersja to skrót treści z `one/dokumenty`. Bez przyjętej bieżącej wersji wejście odmawia (428) założenia profilu, organizacji, odpowiedzi na zaproszenie i otwarcia One, a wylogowanie, kopia danych i usunięcie konta działają zawsze. W laboratorium dokumentów nie ma i nic się nie zmienia.

Most do One oddaje nowe studio puste: bez przykładowego grafiku, bez stanowisk i bez wejść na karnetach. Zajęcia i wejścia dodaje obsługa w One. Dawne studio laboratoryjne, którego dziennik wizyt powstał na grafiku przykładowym, zachowuje go (`przyklady`), bo inaczej jego historia by się nie odtworzyła. Testy 84, mutacje 223.
