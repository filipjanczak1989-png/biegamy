# The Real Wiesław • Let's Talk

Laboratorium Klaudiusza Cloud III dla Astry Lokalnej i Dyrektora. Dane syntetyczne. Kod bazowy One i Wiesław 0.2-lab z 8107057e1a5b72de7c718eac4602f92c21ffb274. Odrębna gałąź claude-cloud/lets-talk. Bez instalacji zależności npm i zmian wydania.

## Pierwsza rozmowa na Windows

1. Rozpakuj cały ZIP. Potrzebne są Node.js 24 LTS (zalecane 24.22.3) w PATH i Chrome. W katalogu wieslaw-lab/lets-talk uruchom Start.cmd. Gdy przeglądarka nie otworzy się automatycznie, przepisz adres 127.0.0.1 z konsoli. Nie wystawiaj portu w sieci.
2. Wybierz Filipa lub Kasię. Bez zgody odpowiada lokalny rdzeń. W trybie symulacji można zaznaczyć zgodę i sprawdzić przepływ na fikcyjnych tekstach. Symulator służy wyłącznie do sprawdzenia połączenia i pamięci.
3. Napisz „Wiechu, idę pobiegać”, „Dobrze, mam 30 minut”, „Wolę spacer”, „Tak”. Zatwierdzenie przekazania bez podłączonego gospodarza ma pokazać brak potwierdzenia. W diagnostyce sprawdź koszt. STOP przerywa lokalnie. Brak podłączenia Native Run oznacza brak sterowania urządzeniem.
4. Dyktowanie wymaga lokalnego pakietu pl-PL w tym profilu Chrome. Tekst zawsze sprawdź przed wysłaniem. Odczyt wymaga lokalnego polskiego głosu. „Przerwij” kończy odczyt i nasłuch. Nie ma wysyłania nagrań ani automatycznego nasłuchu.
5. Zatrzymaj serwer Ctrl+C. Po zakończeniu wszystkich prób można usunąć wyłącznie próbny katalog %LOCALAPPDATA%\.WiechuLab z jego bazą. Nie usuwać magazynu klucza.

## Prawdziwy model • wyłącznie po osobnej decyzji kosztowej

Zamknij symulację. Użyj dedykowanego procesu PowerShell pod tym samym kontem Windows, które chroni sekret. Skrypt zakłada pojedynczą wartość SecureString chronioną DPAPI CurrentUser przez ConvertFrom-SecureString bez klucza. Nie wskazuj pliku tekstowego z jawnym kluczem. W tym środowisku nie było pliku ani zweryfikowanego formatu magazynu Astry Lokalnej. Jeśli format jest inny, użyj jej istniejącego launchera ustawiającego tylko dla procesu serwera ANTHROPIC_API_KEY, WIESLAW_LAB_PLATNE=tak-place i WIESLAW_MODEL, a następnie node server.mjs --live --open. Nie obchodź polityki PowerShell.

    .\Haiku.ps1 -DpapiFile 'C:\ścieżka\sekret.dpapi'

Po wpisaniu HAIKU serwer dopuszcza płatny tryb. Sprawdź model w oknie, dopiero wtedy włącz zgodę i użyj syntetycznego pytania „Co sądzisz o jazzie?”. Konto musi mieć dostęp do Models API i Messages API. Pierwsze uprawnione pytanie sprawdza dokładny identyfikator przez GET /v1/models/{id}. Niezgodność zatrzymuje wywołanie. Wyłącznie odpowiedź oznaczona Haiku pochodzi z poprawnie zakończonego wywołania. Warianty mieszane mają lokalny wynik i pytanie modelu. Awaria oznacza brak wiarygodnej odpowiedzi API. Bez automatycznych ponowień. Odpowiedź odrzucona przez filtr może kosztować.

## Koszt w USD

Zweryfikowano [katalog Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) i [cennik](https://platform.claude.com/docs/en/about-claude/pricing). Model domyślny claude-haiku-5-5, krótkie zapytania do 100 tys. tokenów, 0,10 USD wejście i 0,50 USD wyjście za milion tokenów. Opcjonalny claude-haiku-4-5-20251001 kosztuje odpowiednio 1 i 5 USD. Przed uruchomieniem sprawdź aktualność taryfy. Poniżej prognoza dla modelu domyślnego, dwie tury na minutę, 75% do API, średnio 1200 tokenów wejścia i 100 wyjścia, bez rabatów i podatków. Pierwsza kolumna kosztu dotyczy jednej rozmowy, kolejne 30 dni z jedną rozmową dziennie na osobę. Kalkulator uruchamia node model.mjs.

|Minuty|Jedna|2 osoby|50|100|500|1000|
|---:|---:|---:|---:|---:|---:|---:|
5 | 0.00128 | 0.08 | 1.91 | 3.83 | 19.13 | 38.25
15 | 0.00383 | 0.23 | 5.74 | 11.47 | 57.38 | 114.75
30 | 0.00765 | 0.46 | 11.47 | 22.95 | 114.75 | 229.50
60 | 0.01530 | 0.92 | 22.95 | 45.90 | 229.50 | 459.00

Panel pokazuje koszt z usage i osobno wydatki konta z rezerwami. Limit całego magazynu wynosi 0,25 USD, jednego profilu 0,15 USD, bez resetu dobowego. Rezerwa przed wywołaniem wykorzystuje rozmiar JSON w bajtach z zapasem 1024 tokenów oraz maksymalną długość wyjścia. Po niepewnym błędzie pozostaje zajęta. Dodatkowo 100 prób Messages na proces, limit czasu 18 sekund. To ograniczenia demonstratora. Twardy limit rozliczeń ustaw też u dostawcy. Nie używamy współdzielonego cache prywatnych odpowiedzi. W pamięci procesu pozostaje weryfikacja modelu, a Voice Pack działa lokalnie.

## Odbiór

W katalogu lets-talk wykonaj node --test lab.test.mjs. Opcjonalna próba python3 smoke.py wymaga Linux, Playwright i /usr/bin/chromium. Egzamin przyszłego modelu zawiera Exam.md. Zobacz Integration.md, Privacy.md i Personality.md.

**Ograniczenia.** Testowano Linux i syntetyczne dane. Windows DPAPI, mikrofon, głośnik, płatne API, telefon i niezależny egzamin THE SECOND READER nie zostały odebrane. Nie ma gwarancji swobodnej rozmowy przez 30 minut na żywym Haiku. Sesję testowano z zegarem wirtualnym. Brak streamingu przed pełną kontrolą odpowiedzi. Dostępne narzędzia i pola pamięci są ograniczone. Nie używać jako systemu medycznego, zabezpieczenia rzeczywistego treningu ani serwera wieloużytkownikowego.
