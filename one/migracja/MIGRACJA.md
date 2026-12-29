# Przejście z BiegaMy.run do One: jak to działa

Dla Astry i audytorki. Plan dnia dla Filipa: `one/hosting/przejscie/DZIEN-PRZEJSCIA.md`. **Wyłącznie dane syntetyczne, nic nie zostało wykonane na produkcji.** Od RC3 przejście jest częścią wspólnego złożenia (`one/convergence/RC3.md`).

## Droga danych

1. **Mapa** (`mapa-zrodla.mjs`). Każda ze 123 tabel starej bazy ma decyzję, a w 32 wychodzących decyzję ma też każda kolumna: 249 wychodzi, 221 nie, z powodem. Tabela albo kolumna, której mapa nie zna, zatrzymuje eksport. Adresy e-mail, hasła, telefony, sekrety zegarków i dane o zdrowiu nie wychodzą. Do danych o zdrowiu należą też notatki po treningach i odpowiedzi trenera na nie.
2. **Paczka** (`paczka.mjs`). Jedna migawka tylko do odczytu, plik na tabelę, sumy SHA-256 i sumy kilometrów policzone funkcjami starej aplikacji. Paczka wczytana do pustej bazy daje eksport identyczny co do bajta.
3. **Przekład** (`przeklad.mjs`). Czysta funkcja: każdy stary rekord dostaje dokładnie jeden los.
4. **Wczytanie** (`wczytaj.mjs`). Powtarzalne. Ta sama paczka drugi raz nie zmienia niczego, nowsza dopisuje różnice, a przerwane wczytanie kończy następna próba.
5. **Rozliczenie** (`rozliczenie.mjs`). Porównuje paczkę z One osoba po osobie: brakujące i nadmiarowe rekordy, powtórzenia, dystanse, czasy, daty, odznaki, relacje, zgody. Liczy to osobno, bez kodu przekładu.
6. **Powrót** (`powrot.mjs`). Plik SQL dla starej bazy z tym, co powstało w One.
7. **Licznik akcji** (`licznik.mjs`). Plik SQL z biegami i marszami, które zna samo One, wyłącznie dla trwającej akcji.
8. **Zdjęcia** (`obrazy.mjs`). Leżą poza bazą, więc pobiera je człowiek. Narzędzie wybiera zatwierdzone zdjęcia przy wpisach i awatary osób z paczki, a wczytuje je moduł Heritage (`one/heritage/import-obrazow.mjs`). Awatar czeka na moderatora.

## Zasady

- **Konto** rozpoznajemy po numerze logowania, którego One zna tylko skrót. Kto usunął konto w One, nie wraca z żadnej paczki.
- **Trener** widzi plan i treningi tylko wtedy, gdy zawodnik ma w starej bazie przyjętą prośbę do tego trenera. Bez niej One pyta zawodnika raz. Tętno, odczucia, żywienie i wizyty zawsze czekają na osobną zgodę. Zgody na przechowywanie danych o zdrowiu przejście też nikomu nie udziela, a samych danych nie przenosi. Rozliczenie zgłasza błąd, gdy przy treningu w One znajdzie dawną notatkę.
- **Ten sam trening** ma jedną definicję dla dziennika, zegarka, przejścia, licznika i powrotu (`one/ten-sam-bieg.mjs`). Pewność dają trzy rzeczy: numer aktywności, start i czas trwania z dwóch urządzeń przy tym samym dystansie albo słowo zawodnika. **Sam dzień i dystans niczego nie przesądzają**, bo kto trenuje dwa razy dziennie, miewa dwa równe biegi.
- **Wątpliwość to pytanie do zawodnika** (`one/convergence/powtorzenia.mjs`, zakładka „Historia BiegaMy.run”, a na co dzień informacja na ekranie tygodnia w One). Historia przechodzi co do metra taka, jaka była w starej aplikacji. Nowy zapis ze starej aplikacji, który może powtarzać bieg z One, czeka obok dziennika. Do odpowiedzi trening liczy się raz i nic nie ginie. Odpowiedź można zmienić.
- **Trening w obu aplikacjach** liczy się raz. Powrót, licznik i dogrywka korzystają z jednego modułu (`biegi.mjs`). Wiersz, który dopisało One, jest tylko odbiciem biegu z One: ustępuje, gdy stara baza dostanie ten trening od siebie, choćby później. Rozliczenie sprawdza to niezależnie.
- **Rower, siła i reszta** wchodzą do dziennika One z dniem, czasem i dystansem. Zostają w samej historii tylko wtedy, gdy nie mają czasu albo mają nazwę, której dziennik nie zna, na przykład odpoczynek. Numer z zegarka albo ze starej bazy pilnuje, żeby żaden nie wszedł dwa razy, także gdy przyśle go zegarek połączony z One. Poprawka ze starej aplikacji przechodzi, dopóki osoba nie zmieniła wpisu w One. Taki sam rodzaj tego samego dnia, wpisany już ręką w One, czeka w dzienniku jako propozycja i decyduje o nim osoba.
- **Plan ze starej aplikacji** od poniedziałku bieżącego tygodnia wchodzi do kalendarza One ze wszystkim, co trener zadał: opisem, tempem, tętnem, czasem, siłą i odpoczynkiem (`plan-dawny.mjs`). To, na co One nie ma osobnego pola, stoi słowami w opisie, także kroki treningu. Własny plan osoby stoi w jej własnym kalendarzu.
- **Bez dystansu i czasu** kalendarz One nie pokaże treningu, a my miary nie zgadujemy. Taki trening zostaje w historii osoby, a rozliczenie podaje, ile ich jest, żeby trener uzupełnił je przed przełączeniem. Odpoczynek ustępuje treningowi z tego samego dnia.
- **Między dwoma wczytaniami** kalendarz idzie za starą aplikacją: nowe słowa, zamienione dni, a trening skasowany tam jest w One odwołany i da się go przywrócić. Kto zmienił jednostkę w One, ten ma pierwszeństwo.
- **Powrót planu** zmienia w starym rekordzie tylko pola zmienione w One. Odcinki wracają słowami, bo stara aplikacja nie zna ich w tej postaci.
- **Godzina dawnego biegu** jest ustalana przy pierwszym wczytaniu. Do 1 grudnia 2026 stara aplikacja zapisywała godzinę miejscową bez strefy, a chwilę poprawki odgadujemy z danych. Późniejsze wpisy ani poprawka godzin w starej bazie nie zmieniają już biegu, który przeszedł, więc `--godziny` ma znaczenie tylko za pierwszym razem.
- **Wynik zakończonej akcji jest historią.** Ostatnia chwila na zmiany to dzień po jej końcu. Potem nie zmienia go licznik, powrót, poprawka w One ani następne wczytanie, a różnica trafia do raportu.
- **Rodzaj biegu wraca z treningiem**, gdy podał go zawodnik albo plik. Nazwa, której stara aplikacja nie zna (Rytmy, Podbiegi, Fartlek, Trening mieszany), wraca jako Wybieganie, bo inaczej bieg wypadłby z kilometrów. Rodzaju wynikającego tylko z planu plik nie zna, a rodzaju starego rekordu nie zmienia, tylko go wskazuje.
- **Powrót mówi, czego nie przenosi.** Rower, siła i pozostałe wpisane ręką w One albo tu poprawione, decyzje o wykonaniu planu, odczucia i odpowiedzi pod treningami, wpisane rekordy, starty, posiłki oraz notatki, bloki i szkice trenera zostają w One. Raport podaje ich liczbę przy decyzjach dyrektora, a treści odczuć i posiłków nie ma w pliku, bo to dane o zdrowiu. Tego, czego stara aplikacja w ogóle nie zna (studio, World, Wiesław, rozmowy, cele), raport nie szuka na liście: bierze nazwy z mapy danych i podaje, ilu osób dotyczy.
- **Pierwszeństwo.** Zmiana w One wygrywa z późniejszą zmianą w starej aplikacji, a połączony w One zegarek z jednym i drugim.
- **Odznaki** wchodzą z dawną datą. One nie przyznaje ich drugi raz i nie wysyła o nich powiadomień.
- **Prywatność** idzie za osobą w obie strony: ukryty profil zostaje ukryty, węższy wpis z One nie wraca do starej aplikacji, wpis ukryty przez moderację zostaje ukryty.

## Zmiany w plikach innych właścicieli

| Plik | Zmiana | Do przyjęcia |
|---|---|---|
| `one/klub.mjs` | moduł historii obok adaptera zegarka | lokalna Astra |
| `one/bramka-fit.mjs` | źródło `biegamy`; jedna zasada „ten sam trening”, odmowa z listą podobnych wpisów i odpowiedź „osobny”, FIT przy kilku podobnych wpisach | lokalna Astra |
| `one/panel.mjs`, `widok-fit.mjs`, `widok.mjs` | pytanie „Masz już podobny trening” przy GPX, FIT, ręcznym biegu i przywracaniu wpisu. Na ekranie tygodnia informacja o pytaniu, które czeka w Moim koncie | lokalna Astra |
| `one/serwer.mjs` | trasa `dawne`, porty zawodów i akcji dla Heritage, kompozycja dla narzędzia wczytania, podobne wpisy w odmowie | lokalna Astra |
| `one/heritage/wspolny.mjs` | opis migawki akcji: zawsze „Stan z dnia”, bez słów o zestawieniu organizatora | Astra Cloud |

Heritage dostaje zawody i akcje przez porty `starty` i `akcje`, które już miał.

## Zapisy i cele startowe

- Zapis i cel na zawody, które dopiero będą, wchodzą na listę startów One (`starty_zawodnika`), razem z przygotowaniami i „Ułóż plan do startu”. Zapis i cel na te same zawody to jeden start.
- Trener widzi je na tej samej zgodzie co plan. Dlatego czekają na decyzję osoby razem z biegami.
- Stara aplikacja zna dystans tylko z kalendarza zawodów. Celu wpisanego ręcznie nie zgadujemy z nazwy: ekran Starty pokazuje go jako „Uzupełnij dystans”.
- Do czasu przejścia nietknięty start idzie za starą aplikacją: nowy termin, wypisanie i skasowany cel. Zmieniony albo usunięty w One jest już sprawą osoby.
- Dawne wyniki i cele, które minęły, zostają w historii. Czasu niepotwierdzonego przez organizatora One nie liczy do statystyk.

## Zadania

- **Klaudiusz:** spacer wpisany ręką w One nie wchodzi do pliku licznika, choć stara aplikacja liczy marsze. Biegi i marsze z zegarka wchodzą. Polecenie `licznik` podaje, ile takich spacerów jest, a tester wpisuje je w starej aplikacji. Przed przełączeniem wszystkich w czasie trwającej akcji plik musi dopisywać je sam, z tym samym pytaniem o powtórzenia, co przy biegach.
- **Lokalna Astra:** strona powitalna dla kogoś bez konta.
- **Astra Cloud:** odbiór RC3 na dokładnym SHA.

## Dowody

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome      # do tego Postgres 15, 16 albo 17, caddy, age, rsync, sshd
node one/instaluj.mjs
node --test one/migracja-*.test.mjs one/convergence-logowanie.test.mjs
node one/migracja/polecenie.mjs proba --osob 300
node one/convergence/proby.mjs historia przejscie
node one/hosting/vps/proba-instalatora.mjs
node one/migracja/mutacje.mjs
node one/migracja/mutacje-kilometrow.mjs
```

| Próba | Co sprawdza |
|---|---|
| `migracja-zrodlo` | mapa, paczka, ograniczenia z migracji, odtworzenie starej bazy |
| `migracja-one` | wczytanie, każde celowe uszkodzenie, przerwania, fale, usunięte konta, prywatność, historia |
| `migracja-powrot` | powrót i ponowne przejście na działającym serwerze One |
| `migracja-licznik` | licznik akcji funkcją starej bazy: każdy trening raz, poprawki, limit doby, dogrywka w obie strony |
| `ten-sam-bieg` | zasada w obie strony: dwa urządzenia, północ, strefy, ultra, wpis z ręki, godzina z pamięci |
| `rc3-kilometry` | K1, K2, K3 i H1 z audytu, dwa treningi dziennie, kolejność zdarzeń, zakończona akcja, zmiana odpowiedzi i 240 losowych biegów, w których każdy kilometr musi policzyć się raz |
| `rc3-dziennik` | drugi trening dnia w dzienniku One: GPX, telefon, FIT, wpis z ręki, poprawka, przywrócenie, HTTP |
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

## Konto przed przejściem i po nim

`rozliczenie.mjs` pilnuje, że każdy rekord ma swój los. To za mało, żeby odpowiedzieć człowiekowi, co zobaczy rano. Dlatego `porownanie.mjs` liczy każde konto dwa razy: tak jak liczyła je pierwsza aplikacja i tak jak liczy One. Podaje kilometry, biegi, dni, najdłuższy bieg, rekordy na czterech dystansach, formę i odznaki, a przy każdym brakującym kilometrze powód.

```bash
node one/migracja/porownanie.mjs <paczka> <katalog One>
```

Kod 1 oznacza kilometry bez wyjaśnienia. Prawdziwej paczki nie otworzy bez zgody dyrektora (`decyzje.mjs`). Osoba jest na kartce skrótem, a z notatek narzędzie zna wyłącznie ich liczbę.

`policz-przed.sql` daje te liczby dla całej starej bazy, bez osób i treści. Tylko czyta. Uruchamia je dyrektor, gdy chce wiedzieć, ile zależy od decyzji niżej.

### Audyt liczników akcji (tylko odczyt)

Stara baza sumuje każdy wiersz treningu. Ten sam bieg z zegarka i z ręki, a czasem jeszcze ze Stravy, liczy się w akcji dwa albo trzy razy. `audyt-licznikow.sql` pokazuje skalę, zanim ktokolwiek podejmie decyzję. Zapytanie działa w transakcji tylko do odczytu, nie pokazuje osób i nie dotyka wpłat ani ogłoszonych wyników. Uruchamia je dyrektor, w swoim katalogu z repozytorium:

```bash
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/one/migracja/audyt-licznikow.sql"
```

Jak czytać wynik, po jednym wierszu na akcję:

1. `licznik_km` i `kontrola_km` muszą być równe. Jeżeli nie są, reszty wiersza nie używamy.
2. `nadwyzka_km` to zapisy zgodne co do 10 metrów i 2 sekund. Prawie na pewno ten sam bieg.
3. `do_sprawdzenia_km` to zapisy tylko podobne. Mogą być dwoma biegami, więc rozstrzyga zawodnik.

Czego audyt nie robi: nie poprawia licznika, nie wskazuje winnych i nie zmienia zakończonych akcji. Korekta to osobna decyzja dyrektora. Dla trwającej akcji plik przygotuje `licznik` z opcją `--powtorzenia wylacz`: przestaje liczyć tylko te zapisy, które sam zawodnik uznał za powtórzenie, zostawia ich treść i da się cofnąć. Bez tej opcji licznik zostaje bez zmian, a raport podaje nadwyżkę.

W One kopia zgodna co do metra i sekundy czeka przy pytaniu i do odpowiedzi nie podwaja kilometrów.

### Treningi ze źródłem Strava

Domyślnie zostają w historii osoby i nie liczą się do kilometrów, formy, rekordów ani odznak. Taki sam trening wpisany z ręki liczy się w całości. Umowa Stravy pozwala pokazywać jej dane tylko ich właścicielowi, więc wariant `strava:'prywatnie'` wpuszcza je do dziennika bez odbiorcy: osoba widzi pełne sumy, a trener nie widzi tych biegów nawet po zgodzie. Oba warianty mają testy. Wybiera dyrektor, a treść umowy powinien potwierdzić prawnik.

### Co przechodzi przy treningu od mapy 3

Rodzaj biegu, podbiegi, znacznik startu treningowego i własny odnośnik. Nie przechodzą: notatki, samopoczucie, odpowiedź trenera, tętno, kalorie, pliki, międzyczasy. Międzyczasy i tętno z zegarka One pobierze ponownie. Tych, które ktoś wpisał z ręki, nikt już nie odtworzy, więc przed wyłączeniem starej bazy każda osoba musi mieć ich kopię albo wyrazić osobną zgodę na przeniesienie.
