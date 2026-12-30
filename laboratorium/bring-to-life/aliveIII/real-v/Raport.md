# Alive V · Make Him Alive for Real

**Decyzja.** Pakiet do nadzorowanego odbioru na jednym stanowisku, w jednej karcie, na danych syntetycznych. Nie potwierdzono fizycznego głosu, mikrofonu, Bluetooth ani Windows. Bez Haiku. Użyj Start.cmd po pełnym rozpakowaniu, następnie Odbior.md. Obecny portret O pozostaje domyślny.

## Diagnoza dla Filipa

W Alive III raport Astry III 72b24873f2f7586197be94e9df54e886839aca4e podaje 13/17. Osobny pakiet Alive IV da67f07827964597f154587af862262fcce384cb uzyskał tu 15/17. Przechodziły już późny start po odłączeniu oraz utrata sieci. Nadal znikały ustawienia profilu i zgody podczas słuchania. Alive V ma 17/17 na tym samym zestawie, łącznie z 26,7 s obserwacji po wycofaniu zgody. Zachowano też szybkie wycofanie zgody bez otwierania ustawień. W4-01 sprawdzono przy opóźnionej odpowiedzi pisanej, po cofnięciu zgody można było zadać następne pytanie.

Odtworzono konkretną przyczynę zatrzymania ust, ale nie znamy ustawień urządzenia Filipa. W IV wstępna animacja zdania kończyła się po oszacowanym czasie. Jedna granica słowa zastępowała ją krótkim otwarciem. Bez kolejnych sygnałów usta zamierały. To nie tłumaczy całkowitego braku ruchu oczu. Przy zgłoszonych 4 GB IV stosował Lite z rzadkim mruganiem i bez swobodnego ruchu źrenic. W starszym pakiecie zachowanie mogło być inne. W V Lite ma też spojrzenia, krótszą sekwencję klatek i brak pochylenia głowy. Systemowe ograniczenie animacji zawsze wymusza tryb statyczny. Tryb „W biegu” chowa portret. Pełny tryb wykonuje jedno subtelne skinienie przy rozpoczęciu słuchania. Sprawdź bieżący tryb i przyczynę w „Głos i tempo”.

## Granica integracji

108 plików core porównano bajtowo z Cloud III 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Sterownik i usta-chrome pozostają jedyną drogą od odpowiedzi do syntezy. Widok podpina obserwatory do obiektu bieżącego zdania przed odczytem. Samo otrzymanie tekstu, stan „Odpowiadam” lub zapis do kolejki nie porusza ust. Po start/resume rytm wynika z granic słów. Przy ich utracie i potwierdzonym speaking widok szacuje kolejne otwarcia z długości słów i tempa. To przybliżenie, bez pomiaru amplitudy i bez rozpoznawania fonemów. Gdy API nie udostępnia flagi speaking, możliwy jest tylko ograniczony przebieg po starcie. Przyszłe klatki viseme mają pierwszeństwo. Podgląd w ustawieniach po odczycie obejmuje ostatnie zdanie, bez tekstu.

Pauza, błąd, przerwanie, zmiana profilu, STOP i odwołanie zgody wygaszają ruch. Bez end z zanikiem speaking obserwator sprawdza flagę pierwszy raz po 240 ms, później co ok. 120 ms. Nie potwierdza zakończenia treningu ani nie włącza nasłuchu. Gdy urządzenie stale zgłasza speaking mimo ciszy, ograniczeniem pozostaje zegar dostawcy 12–120 s lub ręczne przerwanie. W teście użyto 121 s zegara wirtualnego. Nie ma gwarancji odtworzenia sygnału dźwiękowego z samych zdarzeń.

## Obraz i wydajność

Chromium na Linuksie. W galerii wejście i odczyt są symulowane. W oddzielnym teście native.log prawdziwy polski eSpeak NG przez Speech Dispatcher i wyjście ALSA null zgłosił start oraz koniec dla próby głosu i odpowiedzi na pytanie wpisane z klawiatury. Nie odsłuchano dźwięku. Nazwa Polish+Adam espeak-ng nie oznacza Microsoft Adam.

| Po jednej granicy, 32 próbki SVG | IV | V | V bez żadnej granicy |
|---|---:|---:|---:|
| 1366 × 584 pełny, różne wysokości | 1 | 27 | 25 |
| 360 × 800 Lite, różne wysokości | 1 | 8 | 9 |

Pomiar od 820 ms po sygnale, CPU ×4. Dodatkowo w galerii seria rzeczywistych wycinków ekranu od 950 ms. Poprzednie 12 klatek miało identyczne bajty. Sprawdzono 12 przerwań na każdy rozmiar, spóźniony start, utratę sygnału bez end, pauzę, błąd i STOP przy 200%. Liczba wysokości mierzy zmianę geometrii, nie naturalność ani zgodność z brzmieniem.

| Symulacja ciągła 8,5 s bez granic | Pełny | Lite | Statyczny |
|---|---:|---:|---:|
| CPU drzewa Chromium, % jednego rdzenia | 13,45 | 10,50 | 4,77 |
| Suma RSS po próbie, MiB | 629,7 | 626,1 | 623,0 |
| Sterta JS po 12 przeładowaniach, MiB | 2,17 | 2,17 | 2,12 |

Jedna seria na tryb, 360 px, DPR 2, deklarowane 4 GB, limit starej generacji V8 96 MiB. RSS może wielokrotnie liczyć pamięć współdzieloną. Wyniki zależą od obciążenia hosta. Osobno perf.log obejmuje 4 próby lokalnej syntezy na tryb przy spowolnieniu CPU ×4. Narzut emulacji był wysoki nawet w spoczynku, więc z tej serii nie wnioskuję o przewadze Lite. Test 100 tur w osobnej instancji zakończył się z 30 parami historii, 70 nasłuchiwaczami i 3,51 MiB JS. Wcześniejsza równoległa próba na wspólnej instancji przekroczyła limit 6 s po 50. turze, przyczyna niepotwierdzona. W 30 wirtualnych minutach liczba węzłów i nasłuchiwaczy pozostała stabilna. Po STOP dalsze dwie wirtualne minuty bez nowych animacji.

Tekst 100 i 200% przy 320, 360 i 1366 px, w tym 584 px wysokości. Brak przewijania poziomego i STOP w kadrze w próbach layout. Axe nie zgłosiło naruszeń w badanych stanach. Próby nie zastępują Narratora, M12 ani testu zmęczenia wzroku.

## One po RC XXVIII

One 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Powtórzono trzy testy z dfaf0bca84640d0834f5feacd42ba5579897f815. Zgodność z wzorcem oznacza także odtworzenie problemów. Dla 500 osób i 10 trenerów prywatna poczta nie przeszła do następcy, po odebraniu uprawnień utrzymano odmowy. Cofnięcie zgody jednej osoby przerywało też dostęp trenera do innej (401). W Chromium otwarto pulpit, dziennik i Warsztat. Przy tworzeniu szkicu wymuszono 401 na POST w przeglądarce. Nazwa zniknęła, ekran prosił o logowanie. Nie ustalono trwałej utraty po ponownym logowaniu.

Propozycja w Coach.html. Ukryć treść natychmiast po 401. Nie zapisywać jawnie w localStorage. Przywracać tylko przez zatwierdzony mechanizm po ponownej weryfikacji konta, klubu, roli i prawa do konkretnego zawodnika. Bez takiej możliwości uprzedzić o braku odzyskiwania. Sprawdzić wynik poprzedniego zapisu i wersję, pokazać różnice. Przywrócić dzień i filtry. Nie ponawiać publikacji automatycznie.

W 100/100 prób następca widział bieg z 7 lipca dodany 11 lipca po zgodzie z 10 lipca. widok-treningow.mjs sygnalizuje sprzedZgody już na wpisie. Proponuję pokazać obie daty i odbiorcę przed zapisem. Prywatny zapis tylko po potwierdzeniu odpowiedniego kontraktu. W przeciwnym razie pozostawić szkic i możliwość wyjścia. Po wyborze udostępnienia pokazać rzeczywiste pola i wymagać osobnego zatwierdzenia jednego wpisu. Przy zmianie zgody albo trenera anulować, bez zmiany odbiorcy w tle. Prototyp ćwiczy decyzje na fikcyjnych danych. Nie modyfikuje praw.

## Raport VI i warunki odbioru

Ponownie sprawdzono najnowszą dostawę Astry III e79b913cc3cc9eec88af2cae6c132d4ff85931bb. Zestaw 17 scenariuszy jest zgodny z vi/alive.py, zmieniono położenie events.js. Uruchomiono dodatkowo vi/combos.py (14/14) i vi/extra.py (4/4) na gotowym katalogu. Zdarzenia urządzeń są symulowane.

**Blokada dla połączenia z modelem.** Według raportu VI przy częściowej utracie łączności aktywność drugiej karty może pozwolić adapterowi odebrać już anulowane pytanie. Raport opisuje także dokończenie tury po usunięciu pamięci. To ustalenia Astry III dotyczące poprzednich pakietów, nie ponowny odbiór tych dwóch scenariuszy w V. Wynik UI nie zamyka W4-02. Cloud III powinien sprawdzić powiązanie obecności z konkretną turą i unieważnienie przed przekazaniem do modelu. Nie zmieniano pamięci, backendu, reguł zdrowotnych ani dostępu.

## Powtórzenie

Wymagane Node 24, Python z Playwright, Chromium pod /usr/bin/chromium, psutil i axe-core. Start serwera przez node server.mjs z osobnym LOCALAPPDATA dla każdego zestawu. LAB oznacza lokalny URL po starcie, BEFORE analogiczny adres IV. AXE_JS to ścieżka do axe.min.js. W katalogu real-v uruchom python alive.py KATALOG_PAKIETU, python frames.py, python strip.py, python revoke.py oraz python load.py. W katalogu nadrzędnym są pozostałe próby, w tym turns_iv.py, session_iv.py, perf_iv.py i native_iv.py. Dwie ostatnie wymagają lokalnego polskiego głosu Speech Dispatcher. Wykonaj check.py przed layout.py i accessibility.py na tej samej odizolowanej bazie. Dla próby w401.py ustaw RC_UI=1. Skrypty combos.py i extra.py uruchamiaj z katalogu laboratorium/mobile-reliability/vi Astry III, podając pełną ścieżkę pakietu. Logi dołączono w dowody.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
