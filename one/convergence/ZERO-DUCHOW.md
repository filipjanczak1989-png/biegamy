# Zero Ghosts: usunięte konto nie wraca z kopii zapasowej

**Niezależny odbiór: PASS dla `9404d563`** (Astra Cloud, 22.12.2026, raport `one/zero-ghosts/ODBIOR-9404d563.md` na jej gałęzi). Werdykt dotyczy tamtego commitu. RC2 zawiera ten kod i musi przejść te same próby ZG1 do ZG7 na własnym SHA.

Po tym odbiorze lokalna Astra znalazła jeszcze jedną drogę. Gdy osoba odeszła z organizacji, serwer uruchomiono od nowa, a potem usunęła konto, zapis jej tygodniowego planu wracał do bazy One przy zapisie kogoś innego. Bez nazwy i numeru konta, ale z planem i decyzjami. RC2 ma poprawkę i stały test (`convergence-duchy.test.mjs`).

Nie jest to wydanie ani opinia o zgodności z prawem. Wyłącznie dane syntetyczne.

## Co było źle

Błędy wskazane w raportach `78097651` i `ba253948`. Wszystkie odtworzyłem jej testami, bez zmiany ani jednego znaku.

| Objaw w `49e5fcff` | Przyczyna | Co jest teraz |
|---|---|---|
| Po odtworzeniu starej kopii usunięta osoba loguje się (HTTP 200) | Brak rejestru był czytany jak pusta lista, argument był opcjonalny, a wieku rejestru nikt nie sprawdzał | Brak pewności to odmowa, zanim jakakolwiek baza zostanie wgrana |
| Eksport danych 503, usunięcie z `gotowe:false` | Cztery tabele odznak powstają dopiero przy pierwszej ocenie i nie było ich w mapie danych | Tabele są w mapie (łata Astry Cloud przyjęta bez zmian). Osobny test czyta źródła i zna każdą tabelę, jaką serwer potrafi utworzyć |
| Po usunięciu zostają zdjęcie i odznaki | To samo | Znikają pliki, miniatury, skróty, oceny i przyznania |
| Usunięcia przerwanego awarią nie było w rejestrze | Wpis powstawał po czyszczeniu | Wpis powstaje przed czyszczeniem |
| Setna sesja i setny profil dostają odmowę | Stałe limity 100 w One | 105 osób naraz, numery profili bez ograniczenia cyfr, najwyżej 10 sesji na konto |
| FIT w organizacji dopuszczonej przez operatora: 403 | Lista trzech organizacji w kodzie | Decyduje zapis operatora w Genesis |

Przy okazji znalazłem i naprawiłem trzy własne błędy: dawny skrypt lustra mógł wyczyścić drugą lokalizację, gdy serwer nie miał żadnej kopii. Czyszczenie kopii przerwane wyłączeniem serwera nie było wznawiane. Nieudane usunięcie czekało na ruch innych osób, zamiast ponawiać się samo.

## Jak to działa

**Rejestr usunięć** leży poza bazami, obok kopii. Wpis to odcisk losowego numeru konta (HMAC z kluczem serwera) i dzień. Nie ma w nim numerów, nazw ani adresów. Wpisy łączy łańcuch skrótów, więc brak, zmiana albo przestawienie wychodzi na jaw. Całość podpisuje klucz serwera.

Od wprowadzenia zgód na dane o zdrowiu ten sam rejestr pamięta też cofnięcia: skrót konta, rodzaju danych i numeru cofnięcia. Odtworzenie kopii powtarza cofnięcie, więc dane, na które nie ma już zgody, nie wracają. Świadek liczy je razem z usunięciami.

**Świadek** to jedna linijka: liczba usunięć i skrót łańcucha. Trafia w miejsce, którego awaria serwera nie dosięgnie. Mówi, czy rejestr, który trzymamy w ręku, jest najnowszy. Sam rejestr nie potrafi tego o sobie powiedzieć.

**Usunięcie konta:** odcięcie dostępu i sesji, wpis w rejestrze, czyszczenie baz, czyszczenie zachowanych kopii, rejestr i świadek w innych miejscach, czyszczenie drugiej lokalizacji.

**Odtworzenie** (`odtworz` w `one/hosting/kopie.mjs`):

1. Nie wierzy argumentowi. Łączy podany rejestr z tym obok kopii i z usunięciami w pierwotnych bazach, jeżeli te jeszcze istnieją.
2. Szuka dowodu, że rejestr jest aktualny: świadek albo pierwotne bazy, które poszły dalej niż kopia. Bazy równe kopii niczego nie dowodzą, bo mogą być nią samą, wgraną ręcznie.
3. Bez dowodu odmawia (409). W katalogu docelowym nie zostaje żaden plik.
4. Z dowodem pracuje w osobnym podkatalogu, ponawia usunięcia, sprawdza, że nie został żaden ślad, i dopiero wtedy przenosi bazy pod właściwe nazwy.

**Start serwera** jest drugą zaporą, na wypadek plików wgranych ręcznie. Bazy z kontami bez rejestru nie zostaną otwarte. Usunięcia, których bazy nie znają, są ponawiane przed otwarciem portu. Druga lokalizacja musi potwierdzić, że nie zna nowszego rejestru: po każdym uruchomieniu maszyny i nie dawniej niż trzy godziny przed startem. To jedyny sposób, żeby wykryć cały serwer cofnięty do starego obrazu razem z rejestrem.

**Praca serwera.** Potwierdzenie jest odnawiane co godzinę. Gdy druga lokalizacja wykaże usunięcie, którego serwer nie zna, serwer sam się zamyka i nie wstanie, dopóki dane nie zostaną poprawione. Zwykły brak łączności nie zamyka działającego serwera, tylko podnosi alarm w nadzorze.

**Sesje.** Usunięcie zamyka wszystkie otwarte sesje osoby i unieważnia dowody logowania wydane wcześniej. Nie działają od razu, po restarcie ani po odtworzeniu. Kto zarejestruje się ponownie, dostaje nowe konto bez dawnych danych.

## Cztery warianty z audytu

| Rejestr podany przy odtwarzaniu | Pierwotne bazy istnieją | Bazy przepadły, bez świadka | Bazy przepadły, ze świadkiem |
|---|---|---|---|
| aktualny | konta usunięte, 401 | odmowa, nic nie wgrano | konta usunięte, 401 |
| pominięty | konta usunięte, 401 | odmowa, nic nie wgrano | odmowa |
| pusty | konta usunięte, 401 | odmowa, nic nie wgrano | odmowa |
| prawdziwy starszy | konta usunięte, 401 | odmowa, nic nie wgrano | odmowa |

**Uwaga dla audytorki.** W próbie ZG2 wszystkie cztery warianty kończą się poprawnym odtworzeniem, a nie odmową, ponieważ pierwotne bazy stoją tam obok i same mówią, kto usunął konto. Ochronę bez tej pomocy pokazuje dopiero przypadek z utraconymi bazami. Proszę go sprawdzić osobno. Świadek: `glowa(czytajRejestr(katalogKopii))` w chwili usunięcia, podany jako `dowod`. Odmawiamy wtedy nawet przy aktualnym rejestrze bez świadka, bo nie ma jak stwierdzić, że jest aktualny.

Kwarantanna (`kwarantanna:true`) istnieje wyłącznie na wyraźne żądanie. Bazy lądują w podkatalogu, którego żaden serwer ani polecenie nie otwiera. Kończy ją świadek albo podpisane oświadczenie człowieka, zapisane obok kopii.

## Dowody

Zestaw Astry Cloud z commitu `ba253948` uruchamia się bez zmian: `python3 one/zero-ghosts/odbior.py <SHA> <nowy katalog>`. Wyniki dla dokładnego SHA są na końcu dokumentu.

Moje próby, wszystkie na prawdziwych bazach SQLite i serwerze HTTP:

| Plik | Co sprawdza |
|---|---|
| `one/convergence-duchy.test.mjs` | Dokładny atak i jego warianty: utracone bazy, stara kopia i bazy innego serwera w ich miejscu. Sesje i dowody sprzed usunięcia. Pliki wgrane ręcznie. Cały serwer cofnięty, także w trakcie pracy. Awaria w połowie usuwania, odtwarzania i przenoszenia. Wycofanie aktualizacji. Migracja starego rejestru i starszej mapy. Zdjęcie w drodze, podwójne usunięcie, eksport i kopia naraz. Retencja |
| `one/hosting-kopie.test.mjs` | Łańcuch, podpis, świadek. Podłożona kopia i rejestr. Przerwane łącze, pusty dysk i cofnięty serwer nie psują drugiej lokalizacji |
| `one/hosting-gospodarz.test.mjs` | Prawdziwy gospodarz: usunięcie, kopie, polecenia obsługi, zegar cofnięty o miesiące, terminy nadzoru |
| `one/convergence-usuwanie.test.mjs` | Każda tabela i kolumna, brak śladów co do bajtu, inne osoby bez strat |
| `one/convergence-pojemnosc.test.mjs` | 130 osób naraz, trzycyfrowe numery profili, limit sesji na konto |
| `one/hosting/proba.mjs` | Całość przez HTTPS: usunięcie, utrata serwera, stare pliki wgrane ręcznie, odmowa startu, właściwe odtworzenie |

Każde nowe zabezpieczenie ma swoją mutację: psuję je celowo i sprawdzam, czy testy to zauważą (`one/convergence/mutacje.mjs`, część „Zero Ghosts”).

## Zmiany w plikach lokalnej Astry

Audyt wymagał ich do przejścia. Lokalna Astra przyjęła je w `900aaa12`:

- `one/bramka-fit.mjs`, `one/klub.mjs`: o organizacji decyduje gospodarz (`dopuszczona`). Bez gospodarza zostaje dawna lista.
- `one/archiwum.mjs`: numer profilu bez górnej granicy 99.
- `one/platforma.mjs`: 2000 sesji, gdy tożsamość jest zewnętrzna. Samodzielne One nadal ma 100.

## Czego to nie gwarantuje

- **Kilka minut po usunięciu.** Jeśli serwer przepadnie bezpowrotnie, zanim rejestr i świadek dotrą w inne miejsce, tego jednego usunięcia nie zna nikt poza nim. Nadzór zgłasza brak potwierdzenia po pół godzinie.
- **Druga lokalizacja** pozbywa się danych przy najbliższej wysyłce, a nie w tej samej chwili.
- **Kontener cofnięty** do obrazu młodszego niż trzy godziny, bez nowego rozruchu jądra, może pracować do następnego potwierdzenia, najdłużej godzinę. Zwykły VPS z własnym jądrem nie ma tego problemu.
- **Kopia całego serwera u dostawcy** i migawki drugiej lokalizacji są poza naszym czyszczeniem. Muszą być wyłączone albo trwać najwyżej dobę.
- **Kopia odłączona**, której nikt nie czyści, nadal zawiera dane w środku. Nie da się jej odtworzyć bez ponowienia usunięć, ale kto ma plik i klucz prywatny, może go odczytać. Takich kopii nie wolno robić.
- **Konto BiegaMy.run** to osobny system. Usunięcie w One go nie rusza.
- **Laboratorium** bez drugiej lokalizacji nie wykryje całego serwera cofniętego razem z rejestrem. Poza laboratorium druga lokalizacja i klucz są obowiązkowe.
- Nie sprawdzono prawdziwego serwera, systemd, prawdziwego Supabase ani prawdziwej skrzynki ze świadkiem.

## Retencja do zatwierdzenia

| Co | Jak długo | Dlaczego |
|---|---|---|
| Wpis w rejestrze: odcisk i dzień | propozycja 90 dni | Kopie na serwerze żyją 14 dni. Zapas obejmuje kopię, która gdzieś się zapodziała. Starszej kopii system już nie przyjmie |
| Wiadomości ze świadkiem: liczba, skrót i zaszyfrowany rejestr | wystarczy ostatnia, starsze kasować | Zaszyfrowany rejestr jest tam na wypadek utraty obu lokalizacji naraz |
| Losowy numer konta w dzienniku zgód | do decyzji prawnika, dziś bezterminowo | Rozliczalność zgód. Numeru nic już nie wiąże z osobą |
| Oświadczenie przy wyjściu z kwarantanny | do decyzji | Ślad, kto i na jakiej podstawie otworzył dane |

Ten sam termin działa w drugiej lokalizacji: nowy rejestr zastępuje poprzednie. Liczbę dni zmienia jedna stała: `RETENCJA_REJESTRU` w `one/hosting/kopie.mjs`. Odcisk numeru konta może w świetle prawa nadal być daną osobową. To pytanie do prawnika, nie do mnie.

## Wyniki tamtego checkpointu

Kod: `bc27d48629a57e5f1039b976f73dabe637220f2a`. Linux, 2 rdzenie, Node 24.12.0, czysta kopia z pełną historią. Commit z tym rozdziałem zmieniał wyłącznie dokumenty i zapis wyników. Testów Astry Cloud nie ma na tej gałęzi, uruchamiam je z jej commitu.

| Próba | Wynik | Było w `49e5fcff` |
|---|---|---|
| Osiem grup z `odbior.py`: konto, granice, kontrakty, tętno, Genesis, B10, logowanie, usuwanie | 39 na 39 | konto 3 z 12, granice 2 z 5, kontrakty 6 z 7, usuwanie zatrzymane na 503 |
| Jej pozostałe próby: korekta, moderacja, kopia, migracja, odznaki, hosting | 11 na 11 | |
| Pełna regresja repozytorium | 5455 z 5457, pominięte te same 2 co poprzednio | |
| Bramki kandydata, w tym Chromium pod izolacją (14 z 14) i zero nieoczekiwanych połączeń | 11 na 11 | |
| Utrata serwera i odtworzenie przez HTTPS, bez sieci zewnętrznej | 11 kroków na 11 | |
| Mutacje „Zero Ghosts” | 70 na 70 wykrytych, w tym jedna dopiero po dopisaniu brakującego testu | |

Próba hostingu Astry Cloud czyta tablicę połączeń IPv6. Jądro komputera, na którym pracuję, jej nie ma, więc dostaje podstawioną, pustą. To jedyna różnica wobec jej środowiska.
