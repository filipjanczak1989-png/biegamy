# Heritage dla Klaudiusza

Baza 10d65d1dc6519211ec317af05275019fc91229f9 zawiera 686d5060857969024ea64c871b04193ae2d828fc.
Punktem porównania jest kod BiegaMy.run z 81b6d790b23fcf7d2c2e5f08b1e6cfef87e7485c. Pliki zawodnik.html, profil.html, wyzwania.html, miasto*.html, odznaki.html, sb.js i js/ nie różnią się w bazie migracji. To odniesienie do źródeł, bez dostępu do stanu wdrożenia i prywatnych plików.

| Obszar | Co sprawdzić w One |
|---|---|
| Profil, relacje i wpisy | Dwie osoby, zaproszenie, komentarz, odwołanie publikacji, blokada, stara sesja. Miniatury tylko na stronie autoryzowanych profili lub wpisów. |
| Awatar | Profil → Dodaj awatar → moderacja → odświeżenie przez drugą osobę → profil prywatny → usunięcie. Nowy plik po usunięciu poprzedniego. Własny identyfikator @awatar jest rozwiązywany po stronie serwera. |
| Fotografie | Ten sam magazyn hv_media i uprawnienia moderatorów Genesis. Wpis po migracji → Powiększ zdjęcie. Bez publicznych adresów i podpisanych linków. |
| Odznaki | Oryginalny identyfikator, historia i data znanych przyznań. Rekordy spoza katalogu lub bez pewnej daty mają własną sekcję w galerii z odczytem stron z dawne. Bez ponownego nadania. Filtry działają także po ukryciu prób One. |
| Pojedynki | Zaproszenie, akceptacja, przeliczenie, cofnięcie zgody. Zachowany wynik zakończony. Brak wyniku pozostaje nieznany. Tempo w sekundach na km wyświetlane jako min/km. |
| Wyzwania | Wspólne WYZWANIA i dziennik One. Bieżące spełnienie progu i wcześniej przyznany medal to osobne informacje. Okna specjalne mają własny postęp. |
| Wydarzenia | Starty → wyszukanie zawodów. Zgłoszenie nie stanowi wyniku. Miasto Dobra → wybór historycznej akcji, daty, biegi, progi, wkład i deklaracja tylko bieżącej osoby. |
| Granice | Stan akcji na dzień eksportu. Licznik na żywo pozostaje zadaniem Klaudiusza z MIGRACJA.md. Brak przełączenia zapisów, płatności i obsługi sponsorów na One. Dotychczasowe strony pozostają dostępne według planu przejścia. |

## Zaufana paczka mediów

W odizolowanym procesie wczytania wywołać czytnikObrazow z heritage/paczka-obrazow.mjs, przekazując bezwzględną ścieżkę zaufanego katalogu tylko do odczytu i zatwierdzony niezależnie spis. Wynik przekazać jako opcję odczytajMedia funkcji wczytaj z migracja/wczytaj.mjs. Wykonywalny przykład w heritage-import.test.mjs. Nie udostępniać tej opcji przez HTTP. Blokada migracji rzeczywistych danych pozostaje zamknięta.

Każdy rekord spisu ma pola org, autor (dawny UUID), magazyn, sciezka i sha256 (64 małe znaki szesnastkowe). Nazwą pliku jest wyłącznie skrót. Wpis wymaga magazynu wpisy-zdjecia i ścieżki UUID-autora/UUID-pliku.jpg zgodnej z zatwierdzonym, nieukrytym rekordem. Aktualny awatar wymaga biegamy-assets i avatars/UUID-autora.jpg oraz ponownej moderacji. Spis powinien zawierać tylko aktualne, dopuszczone zdjęcia. Brak w spisie nie stanowi decyzji o usunięciu.

Wymagany JPEG do 1 MiB. Kontrola skrótu poprzedza dekodowanie. Brak zadeklarowanego pliku lub błędny skrót przerywa wczytanie. Po naprawie paczki ponowić w tym samym katalogu. Sprawdzić uwagi.obrazy, porównać liczbę zdjęć ze spisem oraz niezależnie wykonać rozlicz. Rozliczenie historii nie poświadcza kompletności binariów. Wycofanie lub zmiana ścieżki starego zdjęcia usuwa jego importowaną wersję z One. Po usunięciu nie ma automatycznego przywracania ani podmiany. Zmiany wymagają weryfikacji. Oryginały pozostają w źródle.

## Powtórzenie z katalogu repozytorium

Node 24.12.0, TZ=Europe/Warsaw, PostgreSQL 17, Caddy 2.11.2, Chromium, Python 3 z Playwright, zależności lokalne według migracja/MIGRACJA.md. Używać wyłącznie testowych baz. Katalog zrzutów musi być nowy.

    node one/instaluj.mjs
    node --test --test-concurrency=2 one/*migra*test* one/heritage*.test.mjs
    node one/convergence/proby.mjs historia przejscie beta-relacje beta-foto heritage
    node one/convergence/siec.mjs -- python3 -B one/heritage/izolacja-beta.py one/heritage/odbior-complete.py /tmp/heritage-zrzuty

Przed dopuszczeniem wymagane są sprawdzenie uprawnionego eksportu, uzupełnienie brakujących oryginałów i osobny odbiór funkcji zostających na starych stronach. Nie wyłączać dotychczasowych stron ani nie zmieniać MIGRACJA_DOZWOLONA.
