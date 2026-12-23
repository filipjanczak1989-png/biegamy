# Przejście z BiegaMy.run do One: jak to działa

Dla Astry i audytorki. Plan dnia dla Filipa: `one/hosting/przejscie/DZIEN-PRZEJSCIA.md`. **Wyłącznie dane syntetyczne, nic nie zostało wykonane na produkcji.** Od RC3 przejście jest częścią wspólnego złożenia (`one/convergence/RC3.md`).

## Droga danych

1. **Mapa** (`mapa-zrodla.mjs`). Każda ze 123 tabel starej bazy ma decyzję, a w 32 wychodzących decyzję ma też każda kolumna: 251 wychodzi, 219 nie, z powodem. Tabela albo kolumna, której mapa nie zna, zatrzymuje eksport. Adresy e-mail, hasła, telefony, dane o zdrowiu i sekrety zegarków nie wychodzą.
2. **Paczka** (`paczka.mjs`). Jedna migawka tylko do odczytu, plik na tabelę, sumy SHA-256 i sumy kilometrów policzone funkcjami starej aplikacji. Paczka wczytana do pustej bazy daje eksport identyczny co do bajta.
3. **Przekład** (`przeklad.mjs`). Czysta funkcja: każdy stary rekord dostaje dokładnie jeden los.
4. **Wczytanie** (`wczytaj.mjs`). Powtarzalne. Ta sama paczka drugi raz nie zmienia niczego, nowsza dopisuje różnice, a przerwane wczytanie kończy następna próba.
5. **Rozliczenie** (`rozliczenie.mjs`). Porównuje paczkę z One osoba po osobie: brakujące i nadmiarowe rekordy, powtórzenia, dystanse, czasy, daty, odznaki, relacje, zgody. Liczy to osobno, bez kodu przekładu.
6. **Powrót** (`powrot.mjs`). Plik SQL dla starej bazy z tym, co powstało w One.
7. **Licznik akcji** (`licznik.mjs`). Plik SQL z biegami i marszami, które zna samo One, wyłącznie dla trwającej akcji.
8. **Zdjęcia** (`obrazy.mjs`). Leżą poza bazą, więc pobiera je człowiek. Narzędzie wybiera zatwierdzone zdjęcia przy wpisach i awatary osób z paczki, a wczytuje je moduł Heritage (`one/heritage/import-obrazow.mjs`). Awatar czeka na moderatora.

## Zasady

- **Konto** rozpoznajemy po numerze logowania, którego One zna tylko skrót. Kto usunął konto w One, nie wraca z żadnej paczki.
- **Trener** widzi plan i treningi tylko wtedy, gdy zawodnik ma w starej bazie przyjętą prośbę do tego trenera. Bez niej One pyta zawodnika raz. Tętno, odczucia, żywienie i wizyty zawsze czekają na osobną zgodę.
- **Powtórzenia.** Zegarek i wpis ręczny łączymy tylko w jednoznacznej parze, funkcją z produkcji. Pozostałe podobne biegi wchodzą osobno i są na liście do sprawdzenia.
- **Trening w obu aplikacjach** liczy się raz. Powrót, licznik i dogrywka korzystają z jednego modułu (`biegi.mjs`): najpierw numer, potem ta sama zasada co w starej aplikacji (dzień w Warszawie, rodzaj, dystans co do 0,1 km, zgodny czas). W One dostaje los `juz-w-one`, a rozliczenie sprawdza niezależnie, czy ten bieg naprawdę tam jest.
- **Pierwszeństwo.** Zmiana w One wygrywa z późniejszą zmianą w starej aplikacji, a połączony w One zegarek z jednym i drugim.
- **Odznaki** wchodzą z dawną datą. One nie przyznaje ich drugi raz i nie wysyła o nich powiadomień.
- **Prywatność** idzie za osobą w obie strony: ukryty profil zostaje ukryty, węższy wpis z One nie wraca do starej aplikacji, wpis ukryty przez moderację zostaje ukryty.

## Zmiany w plikach innych właścicieli

| Plik | Zmiana | Do przyjęcia |
|---|---|---|
| `one/klub.mjs` | moduł historii obok adaptera zegarka | lokalna Astra |
| `one/bramka-fit.mjs` | źródło `biegamy`; wpis ręczny z tego samego dnia o zgodnym dystansie i czasie czeka na decyzję zawodnika | lokalna Astra |
| `one/serwer.mjs` | trasa `dawne`, porty zawodów i akcji dla Heritage, kompozycja dla narzędzia wczytania | lokalna Astra |

Heritage dostaje zawody i akcje przez porty `starty` i `akcje`, które już miał. Jego plików nie zmieniłem.

## Zadania

- **Lokalna Astra:** ręczny wpis biegu. Strona powitalna dla kogoś bez konta.
- **Astra Cloud:** odbiór RC3 na dokładnym SHA.
- **Klaudiusz:** tempo i czas dawnych, zadanych planów w kalendarzu One. Kalendarz umie je już pokazać z odcinków, a przejście odkłada je dziś tylko do historii osoby.

## Dowody

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome      # do tego Postgres 15, 16 albo 17, caddy, age, rsync, sshd
node one/instaluj.mjs
node --test one/migracja-*.test.mjs one/convergence-logowanie.test.mjs
node one/migracja/polecenie.mjs proba --osob 300
node one/convergence/proby.mjs historia przejscie
node one/hosting/vps/proba-instalatora.mjs
node one/migracja/mutacje.mjs
```

| Próba | Co sprawdza |
|---|---|
| `migracja-zrodlo` | mapa, paczka, ograniczenia z migracji, odtworzenie starej bazy |
| `migracja-one` | wczytanie, każde celowe uszkodzenie, przerwania, fale, usunięte konta, prywatność, historia |
| `migracja-powrot` | powrót i ponowne przejście na działającym serwerze One |
| `migracja-licznik` | licznik akcji funkcją starej bazy: każdy trening raz, poprawki, limit doby, dogrywka w obie strony |
| `migracja-obrazy` | wybór zdjęć i awatarów, dowiązania, podmieniony plik, powtórka |
| `rc3-wspolne` | jeden trening, awatar, rozmowa i licznik przez wszystkie moduły naraz, usunięcie konta |
| `migracja-przejscie` | oba tryby adresu na prawdziwym Caddy, DNS, samoczynny powrót |
| `migracja-zamek` | po zgodzie dyrektora wystarcza zmiana jednej linii i nic innego nie zatrzymuje |
| `proba-pwa.py` | telefon: stara aplikacja, One, powrót, drugie przejście, trener z kodem |
| `proba-wymiany.py` | pomiar: ekran używa service workera dokładnie w chwili jego wymiany |

## Wymiana service workera

Próba telefonu raz na kilkanaście przebiegów stawała. Przyczyną jest zachowanie Chrome: gdy strona akurat korzysta z dawnego workera, nowy zostaje w kolejce, a najbliższe przejście do innego ekranu utyka aż do ponownego stuknięcia. Następca prosi więc o wpuszczenie drugi raz po trzech sekundach. Chrome 158, po 48 prób z ruchem celowo ustawionym na chwilę wymiany:

| Nowy worker | Przejście utknęło |
|---|---|
| następca z jedną prośbą | 24 |
| następca, jak w pliku | 0 |
| zwykła nowa wersja dzisiejszej starej aplikacji | 23 |
| ta sama stara aplikacja z poprawką z gałęzi `codex/sw-druga-prosba` | 0 |

Trzeci wiersz dotyczy dzisiejszego BiegaMy.run: po każdym wdrożeniu pojedyncze stuknięcie może przepaść. Poprawka jednej linii w głównym `sw.js` czeka na gałęzi `codex/sw-druga-prosba` (commit `2358bd1a`), z testem, bez scalenia. O scaleniu decyduje dyrektor.

## Czego nie dowodzą

- Prawdziwa baza może mieć tabele dodane poza repozytorium. Pokaże to `sprawdz`, bez pobierania danych.
- Ekrany starej aplikacji w próbie telefonu są zastępcze. Prawdziwe są jej service worker, manifest i zapis sesji.
- iPhone, prawdziwy serwer, DNS i certyfikat czekają na odbiór w środowisku testowym.
- Dane są wymyślone. Zgodne rozliczenie na nich nie jest zgodą na migrację.
