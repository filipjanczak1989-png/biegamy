# Personal Alpha · integracja mobilna Director III

Punkt wyjścia `be924a6597d23112e2956b7b0628fca09dec4fb6`. To rozszerzenie panelu i centrum kont One. Kanał jest domyślnie wyłączony. Włączamy go wyłącznie w lokalnym Director z Laboratorium i Heritage, wskazując plik operatora. Brakuje potwierdzenia schematu TEAM-CONTRACT przez Astrę I. Poniżej roboczy kontrakt do uzgodnienia z Astrami I i II.

## Uruchomienie lokalne

W czystej kopii gałęzi codex/one-alpha-mobile, z katalogu repozytorium, użyj Node 24 z zależnościami One i osobnego, pustego katalogu. Zwykły Director przydziela losowy port. Ponowne wejście do tej samej instalacji wymaga stałego adresu, np. w powłoce Bash na maszynie testowej

```bash
node one/przygotuj.mjs
dir=$(mktemp -d)
cp one/alpha/mobile/przyklad.json "$dir/wydanie.json"
BM_ONE_ALPHA="$dir/wydanie.json" BM_ZYWE="$dir/studio" \
 node --no-warnings --import=./one/product-first/para.mjs \
 --import=./one/product-first/obsada.mjs one/zywe/start.mjs --port-8191 --director
```

Otwórz http://127.0.0.1:8191/ lokalnie. Podczas pracy serwera pozostaw wejście standardowe otwarte. Nie udostępniaj strony z wyborem demonstracyjnych kont poza komputerem. Do wyłączenia kanału pomiń BM_ONE_ALPHA przy następnym starcie. Nie współdziel adresu z inną PWA.

## Kontrakt wydawcy

- Wejście to lokalny JSON w formacie [przyklad.json](przyklad.json). Wymagamy schema 1, channel personal-alpha, approved true, version 1.x.y, rosnącego sequence i całkowitych dodatnich api, minClient oraz maxClient. Zmiany to 1–10 niepustych tekstów do 220 znaków. Nie podawaj HTML, adresów do pobierania kodu, tajemnic ani danych osób.
- Astra I powinna uwierzytelnić wydawcę, powiązać zatwierdzenie z dokładnym artefaktem, zweryfikować jego integralność, zapisać najwyższą sekwencję trwale i dopiero wtedy dostarczyć gotowy zestaw. W laboratorium ufamy operatorowi i plikom na dysku. Flaga approved oraz sumy SHA-256 nie uwierzytelniają wydawcy. Nie dodano zewnętrznego źródła aktualizacji.
- Najpierw przygotuj kompletną kopię. Dla tej samej generacji API w próbie zmieniamy odczytywane statyki i na końcu atomowo podmieniamy opis przez rename na tym samym woluminie. GET /alpha/release przygotowuje zestaw po zmianie opisu. Błędna zmiana daje 503 i poprzedni zestaw pozostaje w procesie. Błędna konfiguracja początkowa przerywa start. Zmiany kodu serwera, workera, listy modułów lub API wymagają przygotowania i ponownego uruchomienia całego serwera.
- Odpowiedź dodaje build i files. Build identyfikuje opis, bazowe wydanie One, adapter i zestaw źródeł. Files mapuje ścieżki na SHA-256 końcowych bajtów. JS i CSS dostają adresy /alpha/v/{build}/… oraz sumy dla początkowych tagów HTML. Portret przechodzi nadal przez pierwotną bramkę modułu. Nieznany zestaw daje 410. W RAM pozostają dwa poprzednie zestawy statyków do restartu. Nie gwarantujemy ich trwałości ani przechowywania dawnych obrazów.
- Kontrola porównuje schemat, sekwencję, zgodność i wersję. Kliknięcie sprawdza typ i bajty plików po pięć naraz, HTML, ponownie manifest i stan pracy. Limit pojedynczego żądania wynosi 12 s. W sessionStorage znajduje się identyfikator celu do porównania po przeładowaniu. Operacja dotyczy jednej karty. Nie ma transakcji obejmującej sieć i nawigację. Awaria po ostatniej kontroli może prowadzić do strony zapasowej. Zachowaj zgodne statyki w czasie przejścia.
- Powrót wymaga sprawdzenia zgodności danych, przygotowania dawnego kodu, wyższej sekwencji, niższej wersji i rollback true. Nie cofaj bazy treningów. W razie migracji najpierw sprawdź odczyt na kopii. Serwer po restarcie nie pamięta poprzedniej sekwencji.
- Panel Alpha i centrum wysyłają X-One-API. POST /v1 i /v1/foto z wersją poza zakresem dostają 426. Starsze klienty bez tego nagłówka pozostają obsługiwane. Wymaga to okresu zgodności po stronie I. Nie używaj nagłówka do autoryzacji.

## Granice serwera dla docelowej integracji

Jeden prywatny, stabilny adres HTTPS, zaufany certyfikat, prawdziwa kontrola kont oraz sesji, CSP, ochrona Host i Origin, limity i izolacja zgodnie z dotychczasowym hostingiem. Nie wystawiaj serwera laboratoryjnego. Nie przekazuj tokenów przez URL. Utrzymaj /, /genesis, /aplikacja.webmanifest, ikony, /one-sw.js, /bez-internetu i /zapas/ w tym samym źródle. Bez przekierowań i podmiany MIME dla /alpha/release oraz /alpha/v/. Preflight wydania korzysta z publicznych składników bez poświadczeń. Odpowiedzi prywatne, HTML i wydania mają omijać wspólne cache. Nie kieruj błędów plików do HTML. Zachowaj nagłówek X-One-API. Przed właściwym wydaniem uruchom próby z docelowym manifestem i mechanizmem logowania.

## Kontrakt pracy w oknie

1. Właściciel funkcji zgłasza `window.dispatchEvent(new CustomEvent('one-alpha-praca',{detail:{typ:'sync',aktywna:true}}))`. Typy to zapis, trening, plan, glos, sync i notatka. Jeden koordynator na typ agreguje równoległe operacje. Wysyła false po ostatniej. Nie wysyła pól formularza. Zdarzenie sync sygnalizuje czekanie i nie tworzy kolejki.
2. Przy obsłudze anulowalnego one-przed-aktualizacja wywołaj preventDefault(), jeśli utrata widoku grozi utratą pracy. Panel pilnuje trwających wywołań, szkicu, schowka, ruchu i aktywnych ekranów sportowych. Edytowane pole w DOM może zachowawczo blokować aktualizację do zamknięcia formularza.
3. one-alpha-wynik przekazuje wyłącznie trwa, potwierdzono lub kod błędu. Panel rozpoznaje typowe zapisy po nazwie operacji w panel.mjs. Dla operacji zagnieżdżonych i nowych modułów właściciel musi jawnie zgłaszać ich stan. 400 oznacza błąd pól, 401 ponowne logowanie, 403 odmowę, 409 konieczność porównania, 426 zmianę klienta. Błąd transportu i 5xx mogą oznaczać nieznany skutek. Ostrzeżenie pozostaje do weryfikacji. Nie ponawiaj automatycznie.
4. Odzyskiwanie istniejącego formularza One działa w pamięci karty do pięciu minut po schowaniu, po ponownym potwierdzeniu uprawnień. Zmiana kontekstu lub zamknięcie procesu może usunąć szkic. Strona awaryjna jest publiczna, bez osobistego planu. Brak trwałego zapisu offline. Nowy worker Alpha czeka na zakończenie pracy poprzedniego, bez skipWaiting.

## Próby

Wymagany jest Python z Playwright i zgodnym Chromium. BM_CHROMIUM może wskazać lokalną binarkę. Uruchamiaj po kolei przy wolnym 8191. Egzamin klonuje bieżący commit do katalogu tymczasowego. Nie używaj danych osobowych.

```bash
node --test one/alpha/mobile/*.test.mjs one/karty.test.mjs one/pwa.test.mjs
python -Bu one/alpha/mobile/restart.py
BM_AWARIE=1 python -Bu one/alpha/mobile/egzamin.py "$(mktemp -d)"
python -Bu one/convergence/proba-telefonu.py
python -Bu one/alpha/mobile/godzina.py
```

Ostatnia próba zamraża kartę Chromium na 3600 s. Po wznowieniu sprawdź komunikat o wersji 1.0.1 i stan dostępu. Żadna z prób nie zastępuje testu na telefonie.
