# Universe 4.0 • instrukcja dla Klaudiusza I i zespołu

Pakiet laboratoryjny na wspólnym One 3e2d68459f4c5794409ab52a8bca67248d5a3e56. Drugi rodzic tego złożenia laboratoryjnego to wspólne One, pierwszy to Universe 3.0. Kod aplikacji zamrożono na d3b5ccb5f171b8d0cce98736a81110babab3d5c7. Późniejsze próby i dokumenty nie zmieniają wykonania. SHA w CHECKPOINTY.txt, zmiany względem One w MANIFEST.txt w pakiecie. Przegląd autora, bez dopuszczenia do produkcji.

## Odtworzenie na Windows

Użyj Git, Node.js 24.12.0 i npm. Katalog docelowy musi być nowy. W katalogu rozpakowanego pakietu zweryfikuj SHA256SUMS. Nie kopiuj profili, baz, danych urządzeń ani kodów logowania.

```powershell
$ErrorActionPreference = 'Stop'
Get-Content SHA256SUMS | ForEach-Object {
  $hash, $plik = $_ -split '  ', 2
  if ((Get-FileHash -Algorithm SHA256 -LiteralPath $plik).Hash -ne $hash) { throw $plik }
}
$pakiet = (Resolve-Path .\Universe4.bundle).Path
git clone --no-checkout --single-branch -b codex/universe-3 https://github.com/filipjanczak1989-png/biegamy.git Universe4
Set-Location Universe4
git fetch origin codex/biegamy-rc3-zlozenie
git bundle verify $pakiet
if ($LASTEXITCODE) { throw 'Brak wymaganych commitów' }
git fetch $pakiet refs/heads/codex/universe-4
git switch --detach FETCH_HEAD
git diff --exit-code d3b5ccb5f171b8d0cce98736a81110babab3d5c7 -- one ':(exclude)one/PARYTET.md'
if ($LASTEXITCODE) { throw 'Inny kod One' }
$env:TZ = 'Europe/Warsaw'
node one/instaluj.mjs
if ($LASTEXITCODE) { throw 'Instalacja niepełna' }
node one/przygotuj.mjs
if ($LASTEXITCODE) { throw 'Błędne przypięcia' }
node one/convergence/start.mjs --demo --universe
```

Instalator potrzebuje przypiętych obiektów Git 08ee2340aea33b1aa0718655a1f67aa6466e0786 i 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c oraz Three.js 0.180.0 MIT z lockfile. Otwórz adres pętli lokalnej z terminala. Wpisz b2 w terminalu i użyj kodu w panelu zawodnika. Drugie okno w oddzielnym profilu może użyć demo do roli prowadzącego. Nie utrwalaj kodów. Zakończ przez zamknięcie stdin. Test centrum4.py wymaga osobnego, pustego wydania i sam tworzy syntetyczne bazy.

### Centrum II

Na aaf40ed9b5bf4fda79110b9681d172415d495533 istniejący przycisk wspólny sprawdza własny SHA. Nie zmieniać jego przypięcia. Lokalna Astra może dopisać odrębne wydanie w one/delivery/rc2.mjs. Przed startem kontrola pełnego HEAD, czystości plików i własnej blokady SQLite. Osobny katalog i profil Chrome z prefiksem SHA, windowsHide, pipe na stdin, TZ Europe/Warsaw, puste NODE_PATH i NODE_OPTIONS. Komenda powyżej bez --beta i bez zegarka. Użyć istniejącego rozpoznawania adresu i jednorazowego kodu z procesu. Zawodnik wchodzi przez Laboratorium. Po zamknięciu okna kończymy stdin, czekamy na proces i zwalniamy blokadę. Sprawdzono kontrakt procesu na Linuksie. Nie zmieniono Centrum ani nie sprawdzono przycisku na Windows.

Dla osobnej próby ulic uruchom zamiast trwałego gospodarza `node one/universe-lab.mjs audyt-universe/ulica.json`. To lokalny host pamięciowy. Przykład ma zamrożone daty. Próba lab.py ustawia organizację bm i zakres dat obejmujący test, publiczna.py używa 30 marca 2026. Lokalny edytor one/heritage/panel-ulicy.html tworzy projekt JSON. Operator używa ulica-cli.mjs w osobnej bazie katalogu. Zapis projektu nie modyfikuje automatycznie działającego hosta.

## Kontrakty

- POST /v1 w One. Ten sam Origin, application/json, typ, q, sesja, rewizja z kontekstu. Brak wyboru konta i organizacji po stronie klienta. Atlas i Arena wyłącznie w lokalnych trybach wskazanych w serwer.mjs. Nie wystawiać serwera do sieci. Przekazanie planu po gotowyWorld do odizolowanego iframe, przez planWorld i wybrane odcinki z bieżącego dnia One. Obce źródło wiadomości jest odrzucane.
- atlas dla zawodnika przyjmuje op stan, ulubione (droga i opcjonalne usun), etap (z lub null), duch (klucz, slad), klub (klub, ramka). Zwraca stan właściciela, rekordy, ulubione i opcjonalne anonimowe wyniki klubu. Droga jest tablicą indeksów 0–5, w interfejsie 1–6. Maksimum 50 etapów i 12 ulubionych. Wybór 12321 oznacza trzy unikalne sektory, pięć przebiegów. Dostępne jest 6 × 800 m. Zmiany kierunku dotyczą kolejnej bramy. Brak wyboru zatrzymuje na bramie. Bufor jednego sektora i port grafiki w PORT-V4.md.
- Zapis V3 bez kursora pozostaje czytelny. Zapis V4 przenosi cel drogi, czas poprzednich sektorów, punkt m i t oraz kursor programu. Wznowienie z punktu omija ranking tej pętli. Nie przywraca klawiszy, pozy, punktów ani sterowania sprzętem. Zmienione odcinki blokują użycie starego kursora. Nie ma gwarancji zapisania ostatniej klatki po awarii procesu. Przerwa zapisuje stan, brama zapisuje kolejny wybór. Wymagany działający host. Tryb stanowiska bez wznowienia wyprawy.
- Plan One używa m, sekund, powtórzeń, truchtu lub postoju, tempa w sekundach na km i stref 1–5. Porównanie celu z bieżącym wykonaniem i liczba zakończonych etapów. Ustaw dystans wyprawy wystarczający na program. Marsz, moc i programy lokalne są wskazówkami do symulacji. Strefa wprowadzana ręcznie w symulatorze nie pochodzi z pomiaru serca. Moc z symulacji kadencji, bez zapisu zdrowotnego. World nie zatwierdza planu i nie dodaje km do dziennika, XP, medali ani akcji.
- arena przyjmuje otworz z formatem bieg, rower, klub lub sztafeta. Kod zaproszenia przekazywany prywatnie. Obserwacja przez widok. Instruktor z drugiego studia dołącza przez studio. Startuje zawodnik przez startuje ze zgoda=true i ewentualnie sensor=true. Pozostałe polecenia to rozgrzewka, start, ruch z m, doping, wyjdz, awaria z nr i zamknij. Wynik zawiera za w ms, tor, studia, moj i metry. Serwer przydziela numery, sprawdza rewizje, czas, monotoniczność, limit prędkości i kolejność sztafety. Zgłoszenie 800 m kończy odcinek. Dane klienta nie są dowodem osiągnięcia sportowego. Pokoje żyją do 3 godzin procesu, usuwane przy zamknięciu lub obsłudze po terminie. Do dwóch organizacji i 60 torów, jeden pokój gospodarza na organizację. Start za 5 s wyznacza zegar serwera, osoba sama uruchamia grę. Brak ruchu przez 20 s oznacza brak pomiaru, także podczas postoju. Obserwator widzi numery i postęp. Po powrocie użyj tego samego kodu i tej samej ważnej sesji. Nowa sesja nie przejmuje toru. Restart kończy pokoje.
- Dla Astry lokalnej i Klaudiusza IV. BM_STUDIO.obserwuj(callback, AbortSignal) dostarcza typ bieznia, rower lub kinect, t w ms epoki, ms w m/s albo gest. Próbki starsze niż 250 ms nie uruchamiają ruchu. Brak poleceń do sprzętu. Numer toru jest logiczny. Przypisanie fizycznego urządzenia, weryfikacja odczytów i połączenie studiów poza hostem czekają na odbiór.
- Dla Klaudiusza II. Zdarzenie lokalne czeslaw:world na window w ramce zawiera typ, rola, etap, metry, sekundy. Typy start, wznowienie, etap, zapowiedz, tempo, brama, odcinek, rekord, rozwidlenie, cel i meta. Wartości stylu spokojny, sport, przewodnik, liczby. Treści bazowe przez komentarzWorld. Wyłączenie zatrzymuje wypowiedzi i zdarzenia. Odstępy 20 i 60 s dotyczą komentarzy, niezależnie od wskaźników bezpieczeństwa. Bez zdalnego modelu.
- Wyzwania pokazują XP z autoryzowanych dni i dobrowolny cel trzech tygodni miesiąca. Przerwa nie odejmuje punktów. Wirtualna gablotka jest kosmetyczna. Trofeum zespołu jest projekcją bieżącej liczby osób i wariantów. Kod klubu to dobrowolna grupa w organizacji, bez formalnej weryfikacji członkostwa. Klient może zadeklarować trasę, dlatego trofea World nie są zaufanymi odznakami.
- udzialUlica przyjmuje stan, dolacz z wyraźną zgodą, wyjdz. GET /wydarzenia/<id> zwraca stronę opublikowanej ulicy. Otwarty licznik poniżej trzech uczestników ukrywa sumę. Tablica aliasów i sponsorów wymaga zgody. Publiczne agregaty po przekroczeniu progu nie gwarantują odporności na wnioskowanie z kolejnych odczytów. Widok inwestycji jest projekcją bieżącej sumy, historia obejmuje wersje operatora i zamrożone zakończenie, bez dat każdej inwestycji. Deklaracje w groszach z limitem nie są dowodami wpłat. Brak źródła potwierdzonych wpłat.

## Migracja, prywatność i wycofanie

1. Wyłącznie w nowym katalogu. Zatrzymaj poprzednią próbę i wykonaj spójną kopię danych syntetycznych przez istniejący mechanizm One. Zachowaj bieżący rejestr usunięć i niezależnego świadka poza kopią. Nie kopiuj samych plików działającego SQLite.
2. Przy starcie Atlasu tworzone są brakujące u3_stan, u3_czas, u3_odcinki. Bez masowego przeliczania. Mapa danych 6 eksportuje i usuwa je według konta. Stare duchy pozostają rozdzielone według sektora, trybu, źródła i wariantu skoków. Nie cofać numeru mapy na używanej bazie.
3. Otwarcie operatora przenosi dodatnie metry z u3_suma do heritage_akcja_odeszli w jednej transakcji. Stara tabela zachowuje n i zeruje przeniesione saldo. Jeżeli oba miejsca zawierają saldo dla tego samego wydarzenia, transakcja zostaje wycofana. Nie dodawać ich ręcznie. Wyjaśnić źródło przed wznowieniem. Odczyt i usunięcie stosują tę samą kwalifikację w akcje.mjs.
4. Port gospodarza akcjeOsoby jest ograniczony do trybu proba. Funkcja serwerowa otrzymuje konto i obiekt z pliki, zwraca iterable obiektów raport, upowaznienie, uchwyt. Musi otworzyć bazę heritage ze wskazanej kopii i zamknąć ją po zakończeniu iteracji. Dostarcza zatwierdzone okno i specjalny odczyt wkładu odchodzącego uczestnika przed fizycznym wyczyszczeniem. Błąd ma przerwać czyszczenie. Używać zachowajPrzyUsunieciu z odciskiem rejestru dla tej instalacji. Przy zewnętrznym odtwarzaniu lub zwalnianiu kwarantanny należy przekazać identycznie skonfigurowany przedUsunieciem do odtworz i zwolnij. Nie podłączono trwałego rejestru uczestnictwa do poleceń operatorskich. Bez takiego adaptera nie wolno włączać trwałych wydarzeń. Katalog operatora i archiwalne strony publiczne są odrębne od trwałych danych osobowych. Nie przenosić ich do bazy kont.
5. Cofnięcie wydania oznacza zatrzymanie nowego procesu i powrót do poprzedniego, oddzielnego wydania. Nie uruchamiać starszego pliku wykonywalnego na zmienionej bazie. Gdy podczas próby nastąpiło usunięcie lub cofnięcie zgody, nie wracać do wcześniejszego stanu bez kontroli rejestru, świadka i ponownego czyszczenia przez zgodną wersję One. Niepewność oznacza kwarantannę. Nie usuwaj działających instalacji.

## Próby autora

Polecenia z katalogu repozytorium. Dla Chromium potrzebny jest Python z Playwright, BM_CHROMIUM wskazujący zweryfikowane Chromium i środowisko obsługujące WebGL2. Ustaw TZ na Europe/Warsaw. Pełny zestaw w pakiecie zawiera też próby PostgreSQL 16. Nie uruchamiaj prób zapisu w katalogu wspólnego wydania.

```sh
node --test --test-concurrency=1 audyt-universe/*.test.mjs one/world/test.mjs one/beta-prawda.test.mjs
node audyt-universe/dlugie.mjs
python3 audyt-universe/centrum4.py
mkdir wyniki
python3 audyt-universe/lab.py wyniki
python3 audyt-universe/gablota4.py wyniki
python3 audyt-universe/publiczna.py run 420 900
python3 audyt-universe/pauza4.py wyniki 830 840
python3 audyt-universe/stanowisko.py run 830 840
python3 audyt-universe/zasoby4.py wyniki 830 840
python3 audyt-universe/sektory.py wyniki 830 840 900
```

Próba HTTP używa fikcyjnych ról One, nowych połączeń i pominięcia paczki. To nie jest awaria prawdziwej sieci. Testy logiczne przyspieszają czas. Chromium pracuje w czasie rzeczywistym. Należy odnotować wszystkie pauzy i kontekst obciążenia. Oddzielne wyniki w raporcie pakietu.
