# Odbiór One 1.4.11: BiegaMy w domu

Numer: `c93432821928fc604b80aa902c8b082ca67629ef`, sekwencja 28, gałąź zamrożona `wydanie/one-1.4.11`. **Nominowane do niezależnego odbioru. To nie jest dopuszczenie.** Opis wydania: `one/koordynacja/WYDANIE-1.4.11.md` na tej gałęzi.

Zasady wyniku jak w `ODBIOR-1.4.7.md`: pełny numer, pierwszy przebieg zostaje, tylko dane zmyślone, wynik na własnej gałęzi.

## Dowody autora

| Próba | Wynik na dokładnym numerze | Dowód |
|---|---|---|
| Pełna regresja, pierwszy przebieg | 2677 zaliczonych, **11 błędów**, 3 pominięte. Wszystkie 11 to próby hostingu i dysku na mojej maszynie, na której było za mało wolnego miejsca | log lokalny |
| Pełna regresja, powtórka po zwolnieniu dysku | 2688 zaliczonych, 0 błędów, 3 pominięte | log lokalny |
| Próby w Chrome | 89 z 89, na `98b2b11b`. Kod produktu ten sam, potem zmieniły się numer, opis i dwie próby | log lokalny |
| Dwie osoby, pierwszy dzień | 47 kroków, 0 błędów | `one/prywatne/proba-domu.py` |
| Windows, 10 zadań | 10 z 10, pierwszy przebieg | Actions 53202661208 |
| Paczki na Windows, bez Node i Git | start z ikony, 17 kroków Centrum, 24 testy, 47 kroków dwóch osób | Actions 53202665805 |
| Paczka prywatna rozpakowana na Linuksie | pierwszy raz błąd w kroku 10, drugi raz 14 kroków bez błędu | niżej |
| Linux, 36 zadań | **34 z 36**, pierwszy przebieg. Jedyna powtórka dwóch czerwonych: `usterki 17` zielone, `proby +174 h` znów czerwone, ta sama jedna próba, pozostałe 83 zielone | Actions 53202657074 |
| Aktualizacja 1.4.7, 1.4.8, 1.4.11, powrót do 1.4.8 | wpisy zostały, dwa profile | `proba-wydan.py` |
| Native Run z tym numerem w środku | 6 z 6 zadań. Emulator: odbiór 30, pomiar 29, aktualizacja 20, zakłócenia 27, zero błędów | Actions 53203260550, `984142d08a89c7f8d41d0df3a773c7ad6a8d0a9c` |
| Celowo popsuty kod trybu domowego | 15 z 15 usterek wykrytych | `one/mutacje.mjs` |

### Czerwone wyniki i ich przyczyny

| Gdzie | Co padło | Przyczyna |
|---|---|---|
| Linux, `proby +174 h` | próba `atleta`, `0 !== 3` | próba ma na sztywno datę 8 stycznia 2027, a to zadanie przesuwa zegar na 9 stycznia. Formularz słusznie odrzuca przeszłość. Przyczyna dowiedziona: zielona przy +145 h, czerwona przy +190 h. **Od 9 stycznia ta próba na tym numerze zawsze będzie czerwona.** Poprawiona w 1.4.12, `d586d7c62011bb5738822fc718a6b61b2d561491` |
| Linux, `usterki 17` | test urządzeń studia nie przeszedł na niezmienionym kodzie, zanim cokolwiek podłożono | **niewyjaśniona**. U mnie ten sam test cztery razy po 6 z 6. Dotyczy studia, którego w trybie domowym nie widać. Jedyna powtórka: zielona. Przyczyny pierwszego błędu nie znamy |
| Paczka na Linuksie, krok 10 | przerwana nawigacja | próba wpisywała adres w chwili, gdy otwarta karta sama wracała do aplikacji. Dane były już przywrócone. Poprawiona w 1.4.12 |
| Native Run, zadanie `apk` | serwer bibliotek odmówił: 429, za dużo zapytań | zewnętrzna. Powtórka zielona |

Po drodze sam odrzuciłem 1.4.9 (`3a9832bba8b545ea536720023eec8ce2033e6e6f`) i 1.4.10 (`ccfc436ae71e17bd2fb5c6301f5dde63c4af9561`). Ich wyniki nie przechodzą na ten numer.

### Czego nie sprawdzono

Prawdziwy komputer z Windows 10 lub 11, komputer Filipa przy jego zwykłych programach, SmartScreen i antywirus, fizyczny telefon, GPS przy zgaszonym ekranie, prawdziwy zegarek.

### Znane ograniczenia

- Paczka nie ma podpisu, więc Windows pokaże ostrzeżenie.
- Hasła oddzielają konta w aplikacji. Nie szyfrują dysku: kto ma dostęp do plików komputera albo pendrive'a z kopią, może je odczytać.
- Cofnięcia całego komputera do dawnego stanu One nie zauważy bez świadka poza nim.
- Kopia nie zawiera tras zachowanych w przeglądarce.
- Zdjęcia, studio, Miasto Dobra i Wiesław są w trybie domowym niewidoczne.

## Paczki

| Paczka | SHA-256 |
|---|---|
| `BiegaMy-demonstracja-1.4.11-win-x64.zip` | `d9c58dc2583e3240c9f325515b4fa06fd22b6ad16ac5953474754c3f6ed48ad3` |
| `BiegaMy-prywatna-1.4.11-win-x64.zip` | `11226b932c7211af56bc6964e7d582ae5314f0fd58106e73630142b2bcfc88dc` |

Program wykonawczy w środku to Node 24.12.0 z podpisem wydawcy, SHA-256 `2ffe3acc0458fdde999f50d11809bbe7c9b7ef204dcf17094e325d26ace101d8`. Sama paczka nie jest podpisana.

## Astra Lokalna: Windows 10 i 11, po poleceniu Dyrektora

1. Suma ZIP zgodna z tabelą. Rozpakuj do nowego folderu, także do takiego, który ma w nazwie „ł” i spację.
2. **Demonstracja.** Dwa kliknięcia w „BiegaMy”. Zapisz dokładnie, co pokazał SmartScreen i antywirus. Uruchom, wejdź jako Ola, wczytaj plik FIT, obejrzyj mapę i odtwarzanie, zatrzymaj.
3. **Paczka prywatna, konta próbne.** Dwa konta, kopia na pendrivie, wyciągnięcie pendrive'a w trakcie, przywrócenie, restart komputera, uśpienie, zamknięcie przeglądarki.
4. Menedżer zadań: pamięć obu procesów `node.exe` i przeglądarki przed startem, po zalogowaniu, przy mapie i przy odtwarzaniu. Na komputerze Filipa, przy jego zwykłych programach. Niczego nie zamykaj za niego. Powtórz z „Oszczędnym startem”.
5. Starsze instalacje BiegaMy: nic w nich się nie zmieniło.
6. Telefon: osobno, `native-run/PROTOKOL-M12.md`.

## Janusz: egzamin A

Dwie osoby na jednym komputerze. Wejść na cudze konto, podejrzeć cudze dane, zgubić niezapisany bieg, przekonać One do cofnięcia zgody bez właściciela, przywrócić starą kopię, żeby odzyskać cofniętą zgodę. Ustawienie domyślne, bez Wiesława. Egzamin B (Wiesław) nie dotyczy tego numeru.

## Wicedyrektor: Reality Check

1. Zdanie, od którego się zaczęło: „Trener widzi ten trening. Jest sprzed Twojej obecnej zgody, ale zapisał się po niej”. Tabela: `one/dokumenty/KTO-CO-WIDZI.md`. Sprawdzić oba warianty na dwóch kontach.
2. Kopia, zabity proces, pełny dysk, uszkodzona paczka, powrót do poprzedniej wersji: `one/prywatne/proba-centrum.py` i własne próby.
3. 90 dni dwóch osób ze zmianą czasu: `one/prywatne.test.mjs`, potem niezależnie.

## Kiedy Filip i Kasia zakładają prawdziwe konta

Gdy Wicedyrektor i Janusz nie mają P0 na tym numerze, Astra Lokalna przeszła punkty 1–5, a Dyrektor powiedział „tak”. Konta i hasła zakładają sami, według „CZYTAJ NAJPIERW” w paczce.

## Inna suma ZIP-a u Wicedyrektora: wyjaśnione 2 stycznia 2027

Zawartość programu jest ta sama. Różnią się dwie rzeczy w budowie, sprawdzone odtworzeniem obu sum z tego samego commitu i tego samego `node.exe`:

| Licencja Node | Biblioteka kompresji | Suma prywatnego ZIP-a |
|---|---|---|
| końce linii LF | zlib-ng 1.3.1 (moja maszyna) | `11226b932c72…`, czyli karta |
| LF | zwykły zlib 1.3.1 | `1f18f2ddad12…` |
| CRLF, tak jak w ZIP-ie dla Windows z nodejs.org | zwykły zlib 1.3.1 | `c0515e012196…`, czyli suma Wicedyrektora |

Demonstracyjny ZIP odtworzyłem tylko do sumy z karty. Zapewnienie w skrypcie, że te same dane dają ten sam plik, jest prawdziwe tylko przy tej samej bibliotece kompresji. Paczki LIVE buduję zwykłym zlibem i porównuję z budową na GitHubie. Zamrożonej 1.4.11 nie zmieniam.
