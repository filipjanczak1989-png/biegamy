# Przejście z BiegaMy.run do One: jak to działa

Dla Astry i audytorki. Plan dnia dla Filipa: `one/hosting/przejscie/DZIEN-PRZEJSCIA.md`. **Wyłącznie dane syntetyczne, nic nie zostało wykonane na produkcji.** Gałąź `codex/biegamy-migration-ready` wyrasta z poprawek RC2, a nominowanego commita nie zmienia.

## Droga danych

1. **Mapa** (`mapa-zrodla.mjs`). Każda ze 123 tabel starej bazy ma decyzję, a w 32 wychodzących decyzję ma też każda kolumna: 251 wychodzi, 219 nie, z powodem. Tabela albo kolumna, której mapa nie zna, zatrzymuje eksport. Adresy e-mail, hasła, telefony, dane o zdrowiu i sekrety zegarków nie wychodzą.
2. **Paczka** (`paczka.mjs`). Jedna migawka tylko do odczytu, plik na tabelę, sumy SHA-256 i sumy kilometrów policzone funkcjami starej aplikacji. Paczka wczytana do pustej bazy daje eksport identyczny co do bajta.
3. **Przekład** (`przeklad.mjs`). Czysta funkcja: każdy stary rekord dostaje dokładnie jeden los.
4. **Wczytanie** (`wczytaj.mjs`). Powtarzalne. Ta sama paczka drugi raz nie zmienia niczego, nowsza dopisuje różnice, a przerwane wczytanie kończy następna próba.
5. **Rozliczenie** (`rozliczenie.mjs`). Porównuje paczkę z One osoba po osobie: brakujące i nadmiarowe rekordy, powtórzenia, dystanse, czasy, daty, odznaki, relacje, zgody. Liczy to osobno, bez kodu przekładu.
6. **Powrót** (`powrot.mjs`). Plik SQL dla starej bazy z tym, co powstało w One.

## Zasady

- **Konto** rozpoznajemy po numerze logowania, którego One zna tylko skrót. Kto usunął konto w One, nie wraca z żadnej paczki.
- **Trener** widzi plan i treningi tylko wtedy, gdy zawodnik ma w starej bazie przyjętą prośbę do tego trenera. Bez niej One pyta zawodnika raz. Tętno, odczucia, żywienie i wizyty zawsze czekają na osobną zgodę.
- **Powtórzenia.** Zegarek i wpis ręczny łączymy tylko w jednoznacznej parze, funkcją z produkcji. Pozostałe podobne biegi wchodzą osobno i są na liście do sprawdzenia.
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

- **Lokalna Astra:** opis, tempo i czas zadanego treningu w kalendarzu One. Dziś przechodzą tylko do historii osoby, bo plan One ich nie zna. Strona powitalna dla kogoś bez konta.
- **Astra Cloud:** odbiór na dokładnym SHA. Zdjęcia przy dawnych wpisach i awatary.
- **Klaudiusz:** stały licznik kilometrów akcji zasilany z One, jeśli Filip nie zechce czekać do jej końca.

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
| `migracja-przejscie` | oba tryby adresu na prawdziwym Caddy, DNS, samoczynny powrót |
| `migracja-zamek` | po zgodzie dyrektora wystarcza zmiana jednej linii i nic innego nie zatrzymuje |
| `proba-pwa.py` | telefon: stara aplikacja, One, powrót, drugie przejście, trener z kodem |
| `proba-wymiany.py` | pomiar: ekran używa service workera dokładnie w chwili jego wymiany |

## Wymiana service workera

Próba telefonu raz na kilkanaście przebiegów stawała. Przyczyną jest zachowanie Chrome: gdy strona akurat korzysta z dawnego workera, nowy zostaje w kolejce, a najbliższe przejście do innego ekranu utyka aż do ponownego stuknięcia. Następca prosi więc o wpuszczenie drugi raz po trzech sekundach. Chrome 158, po 48 prób z ruchem celowo ustawionym na chwilę wymiany:

| Nowy worker | Przejście utknęło |
|---|---|
| następca z jedną prośbą | 18 |
| następca, jak w pliku | 0 |
| zwykła nowa wersja starej aplikacji, bez żadnych zmian z tej gałęzi | 19 |

Ostatni wiersz dotyczy dzisiejszego BiegaMy.run: po każdym wdrożeniu pojedyncze stuknięcie może przepaść. Lekarstwem byłaby ta sama jedna linia w głównym `sw.js`. To zmiana w `main`, więc czeka na osobną zgodę dyrektora.

## Czego nie dowodzą

- Prawdziwa baza może mieć tabele dodane poza repozytorium. Pokaże to `sprawdz`, bez pobierania danych.
- Ekrany starej aplikacji w próbie telefonu są zastępcze. Prawdziwe są jej service worker, manifest i zapis sesji.
- iPhone, prawdziwy serwer, DNS i certyfikat czekają na odbiór w środowisku testowym.
- Dane są wymyślone. Zgodne rozliczenie na nich nie jest zgodą na migrację.
