# World U4 • przekazanie dla Klaudiusza I

Gałąź codex/world-great-expansion. G0 to propozycja integracyjna bez potwierdzenia właściciela złożenia. Bazą jest b6d014d3770d54740cbc85c58a6216e16bacc5f6 przez QA 614023d00f8eb26feb3dd853bb659f7aef4a71cd i U4 4be098d49252769028d1c701726abf7da46324a5. Grand Convergence 11ab4418bb6c7429456e1543bd84a3d40f18633d zawiera już Świetlik c38d772674e611fb3562a1cd980db473c301a4d6. Porównano audyt-universe/{RC4,PORT-V4,UNIVERSE-4}.md oraz SWIETLIK.md i one/czeslaw/KONTRAKTY.md z Grand. Referencja wizualna 7b94e8e612cbed76fda49bfe2fb70d96524d1536.

## Granice zmian

1. Cloud I zachowuje gra.mjs, atlas.mjs, trasy.mjs, komunikację, punktację, wznowienia, klucze rekordów i kontrolę czasu w start.mjs. Kolejność indeksów pozostaje polska, iten, gory, morze, miasto, stadion. Każdy sektor ma 800 m. Polska wiejska jest wariantem grafiki Polski.
2. Cloud III dostarcza swiat.mjs, jezioro.mjs, postac.mjs i moduły wizualne. Portujemy korekty Grand dotyczące partnera, pogody, profili i lasu. W start.mjs, styl.css i index.html łączyć ręcznie tylko podłączenie obrazu i HUD z kontrolkami U4. Cloud II pozostaje właścicielem lobby i podsumowania.
3. Klaudiusz I odpowiada za listę zasobów skladniki.mjs i wersje.json wspólnego wydania. W tej gałęzi dopisujemy wyłącznie lokalne moduły World i ich SHA256 po normalizacji CR. Nie kopiować całych plików z gałęzi. Konflikty serwera, panelu, mapy danych, hostingu i Heritage opisane w RC4.md pozostają poza zmianą. Zachować bramkę Laboratorium i ograniczenia Bety. Nie włączać audyt-universe do aplikacji.

## Port

krajobraz(canvas) tworzy jeden kontekst WebGL2. Sterownik woła widok.rysuj(kadr(g,stroj),dt) dopiero po gotowa() i kontroli czasu. dt w sekundach, zero oznacza przerysowanie. Migawka i s są zamrożone. m to metry w sektorze, t sekundy, v m/s, x tor, ruch faza, stan i tryb pochodzą z gry. duch i partner to opcjonalne metry. naTrasie(i) zwraca kopię co 25 m. stroj pochodzi z istniejącego wyboru Heritage. Brak zapisu, dodatkowego zegara, obsługi urządzeń i nowych odblokowań w rendererze.

Od 600 m przygotuj(id) rezerwuje najwyżej jedną następną scenę. Powtórzenie nie zmienia rezerwy. Zmiana wyboru zwalnia starą rezerwę. Tylko widok = widok.wybierz(id) zmienia aktywny sektor i data-trasa. Następnie jakosc(nazwa), pora(id), rozmiar(). szlak(m,x) zwraca lokalne XYZ. opcje zawierają kamera, pogoda, trener i stabilna. info() zwraca liczniki Three, profil, skalę i rozdzielczość. zwolnij() kończy widok. Numer ujęcia jest lokalny, nie porównywać tożsamości kolejnych migawek.

W bazie RC4 Arena w panel.mjs przekazuje do ramki tylko za, format, metry, sensor. Dla wizualizacji innych torów proponujemy oddzielne wywołanie widok.arena({moj,tor}) na już autoryzowanym widoku z serwera. Bez kodu pokoju, tożsamości, tętna i własnego pobierania danych. Wymaga przekazania torów przez właściciela panelu. Brak danych oznacza brak uczestników. Tło, duch i partner są odrębne. Nie zmieniamy uprawnień obserwatora.

## Odbiór i powrót

W nowej kopii z Node 24.12.0, Three 0.180.0 i Next wykonać node one/przygotuj.mjs, node --test one/world/test.mjs audyt-universe/v4.test.mjs oraz BM_CHROMIUM ze ścieżką Chromium i RC4=1 dla python audyt-universe/port-rc4.py. Obowiązuje limit 500 ms niezależnie od gotowości GPU. Sprawdzić cofnięcie wyboru, utratę sygnału, pauzę, zmianę profilu i liczniki po powrotach. Cele GPU Potato/Low 30, Medium 45, High 60, Ultra 60+ FPS. SwiftShader raportować oddzielnie.

W razie regresji zatrzymać proces i uruchomić poprzedni zweryfikowany katalog na odrębnych danych próbnych. Na gałęzi integracyjnej wycofać tylko włączenie grafiki wraz z importami, listą zasobów i przypięciami do zgodnego zestawu U4. Powtórzyć kontrolę sum i testy U4. Nie cofać baz ani stanu zgód. Nie uruchamiać starego programu na zmigrowanej bazie.

## Checkpointy

Do G0–G8 dołączono audyt-universe/grafika/G*.jpg i JSON z Chromium SwiftShader. To syntetyczna próba portu 960×540, 28 znaczników po rozgrzewce, dt gry 0,1 s. FPS z mediany odstępu wysłania, low z najwolniejszego 1%, p95 w ms. Liczniki dotyczą kadru JPG. Krótka próba nie potwierdza płynności długiego treningu. Każdy etap uruchamia też testy World i v4. SHA w historii git log --format="%H %s".

- G0 • Port U4, odpowiedzialności i profil bazowy. 28/28 testów World i v4. Bazowy U4 bez opcji Świetlika, test sumy portów od G1.

- G1 • Jeden kontekst, rezerwa w idle, migawki U4 i skalowanie CPU. 28/28 testów World i v4. RC4 przeszedł siedem wyborów. Powrót do Polski 55 geometrii i 5 tekstur. Low Polska 22,78 FPS, regresja względem prostszego G0. Rezerwa buduje geometrię na głównym wątku. Przy bramie pozostaje cięcie.

- G2 • Odbicie planarne, pomost, trzciny i ślady na nawierzchni. 28/28 testów World i v4. High i Ultra korzystają z bufora 384×216 co 130 ms. Niższe profile mają aproksymację. G2 wykonano z GALERIA=1, Low ma większy bufor 652×367, bez porównania wprost z G1.

- G3 • Kontakt i przetoczenie stopy, dłonie, chwyt i pochylenie roweru. 28/28 testów World i v4. Sztywne części połączone w obrębie stawów. 68 wywołań w kadrze roweru. IK jest przybliżona na gwałtownych zmianach tempa.

- G4 • Iten i cztery warianty sezonowe Polski, wspólne cząstki. 28/28 testów World i v4. Sześć kluczy U4 bez zmian. Pory roku to warianty barw i efektów, bez osobnej mapy wsi. Roślinność Polski zwiększa koszt.

- G5 • Alpejskie galerie, wodospady i wybrzeże z molami. 28/28 testów World i v4. Wysokość wg atlasu. Odcinki mostowe mają barierki, woda kaskad jest stylizowana, brak symulacji płynów.

- G6 • Metropolia nad rzeką i Arena z dwiema pętlami 400 m. 28/28 testów World i v4. RC4 przeszedł. Tory gry pozostają oddalone o 1,63 m, pasy wizualne mają 1,22 m. Zegar stadionowy pokazuje czas symulacji. Brak homologacji bieżni.

- G7 • Arena z istniejących odpowiedzi panelu i moduły wyposażenia Heritage. 28/28 testów World i v4. one/panel.mjs przekazuje do własnej ramki toryWorld z projekcji wyników widok i ruch, bez nowego API. Bez potwierdzenia Klaudiusza I. Próba syntetyczna, obserwator pozostaje na tablicy U4. opcje.ubior obsługuje numerStartowy, dol, gora, odznaczenie i rower, wymaga doboru przez uprawniony host.

- G8 • Widok, osiem kamer, Czesław, HUD i dźwięki Web Audio. 28/28 testów World i v4. RC4 i restart Chromium przeszły. Tło, ruch i sygnały są syntetyczne. Brak sprzętowego testu odsłuchu i automatycznej powtórki. Zachowano filtr U4 i brak tętna.

## Stan przekazania

Od G7 w gałęzi rozwojowej istnieje także wąska zmiana one/panel.mjs. Przy scalaniu zweryfikować obsługę toryWorld i pochodzenie komunikatów dla ramki World. Zachować sprawdzanie źródła, bieżące uprawnienia, odłączenie uczestników i istniejące odpowiedzi serwera. QA-U4.md zawiera procedurę, pomiary G9 i otwarte prace. Galeria i dowody są poza paczką aplikacji.

- G9 • Regresja sześciu sektorów, galeria i odbiór lokalny. 28/28 testów World i v4. 62/62 w rozszerzonej próbie. Nierozstrzygnięte wznowienie pod obciążeniem, odbiór sprzętowy otwarty.
