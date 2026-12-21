# Genesis · wspólna tożsamość BiegaMy One

Fundament na gałęzi `codex/biegamy-genesis-foundation`, baza `9a166b78` (integracja One). Wyłącznie dane syntetyczne, bez połączenia z produkcją i bez zmian w plikach One oraz Heritage.

## Co jest

| Plik | Zakres |
|---|---|
| `zdarzenia.mjs` | Wspólny kontrakt zdarzeń: stała koperta, zamknięty katalog 14 typów, dziennik dopisywany z łańcuchem skrótów |
| `genesis.mjs` | Konta, organizacje, role, relacje zawodnik–trener, wersjonowane zgody, decyzja `moze`, historia członkostwa, rewizja dostępu |
| `zrodla.mjs` | Mapa autorytatywnych źródeł danych dla Genesis, One i Heritage |
| `migracja.mjs` | Próbna migracja rekordów syntetycznych z One i laboratorium Heritage |
| `most-one.mjs` | Most do platformy One: dane One odtwarzane z Genesis oraz straż sesji wiążąca sesję z rewizją konta i zakresami zgód |
| `most-heritage.mjs` | Adapter autoryzacji dla portów Heritage |
| `mutacje.mjs` | 46 mutacji reguł, wszystkie muszą być wykryte przez testy |

## Zasady modelu

- Jedno konto ma dowolnie wiele ról w dowolnie wielu organizacjach. Rola `operator` istnieje tylko w organizacji `platforma`.
- Każda zmiana to jedno lub kilka zdarzeń i projekcja w jednej transakcji SQLite. Projekcje są funkcją dziennika: `odtworz()` buduje je od zera i porównuje z bieżącymi.
- Zgody udziela wyłącznie zawodnik, osobno dla zakresów `plan`, `treningi`, `tetno`, `odczucia`, `zywienie`, `wizyty`, ze wskazaniem wersji tekstu. Każde udzielenie i cofnięcie to nowa wersja.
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

Logowania (zostaje w One), trasy HTTP, podłączenia do Heritage, prawdziwych danych, usuwania kont i retencji. Most działa obok One: `serwer.mjs` nadal tworzy platformę z `dane.mjs`. Podłączenie wymaga jednej zmiany po stronie integracji One: budowania danych przez `daneOne` i kierowania żądań przez `straz`.

## Ograniczenia mostu

- One zna jednego trenera i jedną flagę zgody na zawodnika. Dwóch trenerów w Genesis zatrzymuje `daneOne` z kodem 409.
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
- `moze({konto,org,rola:'zawodnik',akcja:'import.zatwierdz',cel:konto})`: czynne konto, aktywna rola zawodnika, własne dane i aktywne dopuszczenie organizacji.
- Dopuszczenie nie wynika z założenia organizacji, z pakietu, z roli właściciela ani z migracji. Podniesienie schematu nikogo nie dopuszcza.

Każda decyzja to zdarzenie w dzienniku (`dopuszczenie.nadane`, `dopuszczenie.cofniete`) z autorem, powodem i numerem wersji. Schemat bazy w wersji 4, z podniesieniem z wersji 1, 2 i 3.

### Most `one/genesis/most-fit.mjs`

`portImportu(g,{sesja,port})` opakowuje port importu One. Pyta Genesis przed zapisem i drugi raz w `potwierdz`, czyli wewnątrz transakcji One tuż przed COMMIT. Zgoda Genesis nigdy nie zastępuje odmowy One: warunki łączy **i**, nie **lub**.

`sprawdzKontraktFit(probka)` to testy kontraktowe: brak dopuszczenia, cudza rola, cofnięcie w trakcie zapisu, wyjątek w potwierdzeniu, ponowienie po cofnięciu, zachowanie historii i to, że sama zgoda Genesis nie otwiera organizacji spoza listy One. Przechodzi je dzisiejsza prawdziwa bramka (test w Convergence).

### Droga do dowolnych nowych organizacji

1. Lokalna Astra zastępuje stałą listę funkcją od gospodarza, z dzisiejszą listą jako domyślną:

```js
// one/bramka-fit.mjs
export function bramka(db,terminy,{dopuszczona=k=>['bm','klub','fit'].includes(k.org)}={}){
  // w zatwierdz, w tym samym miejscu transakcji co dziś:
  wymagaj(dopuszczona(k)===true,403)

// one/klub.mjs, bo to klub tworzy bramkę
export function klub(plik=':memory:',{dopuszczona}={}){
  const importy=bramka(db,kalendarz,{dopuszczona})
```

   `dopuszczona` jest synchroniczna, dostaje kontekst sesji ustalony przez serwer (nigdy pola żądania) i zamyka się przy błędzie: wyjątek albo cokolwiek innego niż `true` to odmowa.
2. Gospodarz podaje `klub(plik,{dopuszczona:k=>decyzjaImportu(g,k).ok})`. Dopiero wtedy o nowych organizacjach decyduje Genesis.
3. Ostatni punkt kontraktu („sama zgoda Genesis nie rozszerza listy One”) zostaje świadomie odwrócony w tym samym commicie, z decyzją dyrekcji.

Kontrakt jest sprawdzony na kopii tymczasowej: `node one/convergence/proba-kontraktu-fit.mjs` na gałęzi Convergence nakłada te cztery zmiany, uruchamia testy bramki One bez zmian i cały przepływ HTTP w dowolnej nowej organizacji. Przechodzi wyłącznie organizacja dopuszczona przez operatora, dawna stała lista przestaje wystarczać, zła odpowiedź albo wyjątek zamyka bramkę, a cofnięcie nie kasuje historii. Na żadnej gałęzi łata nie jest nałożona.

### Czego wymaga tryb danych rzeczywistych

Wartości `rzeczywisty` nie ma w kontrakcie i Genesis ją odrzuca. Jej dodanie wymaga wcześniej: decyzji dyrekcji, prawdziwego uwierzytelnienia (sesja z `laboratoryjna:false`), niezależnego audytu bramki i mostu, ustalenia, czym jest dowód pochodzenia pliku (dziś serwer nie potwierdza urządzenia ani GPS), zasad przechowywania i usuwania oraz podstawy prawnej przetwarzania danych.

### Okres zgody per zakres

`daneOne` podaje dla każdego zawodnika `okresy:{plan,treningi}`: numer ostatniej decyzji wobec bieżącego trenera. One wiąże z nim to, co trener widzi. Bez tego ponowna zgoda na treningi odsłaniała importy zatwierdzone przed jej cofnięciem.

Testy 48, mutacje 81, wszystkie wykryte.
