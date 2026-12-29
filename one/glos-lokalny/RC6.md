# Voice Without Friction • Astra Lokalna i Klaudiusz

## Procedura lokalna

Próba nie wymaga prywatnych danych. Użyć syntetycznego konta i krótkich neutralnych pytań. Nie zapisywać dźwięku, sesji DevTools, HAR ani zrzutów z treścią czatu. Nie przekazywać ścieżki profilu, identyfikatorów urządzeń, nazw kont ani adresu prywatnego serwera.

1. Zanotować SHA aplikacji, wersję systemu i Chrome, oznaczenie profilu A/B oraz tryb okno/PWA/Centrum. Sprawdzić lokalnie protokół, host i port. Zmiana portu oznacza nowy origin i wymaga sprawdzenia zgody. localhost i 127.0.0.1 również mają odrębne uprawnienia. Gospodarz Director w bazie automatycznie ładuje mowa.mjs tylko na 127.0.0.1. Na localhost obsługę zapewnia sam adapter po zamontowaniu przez gospodarza.
2. Przed otwarciem rozmowy uruchomić sprawdzony plik diagnostyka.js jako lokalny Snippet w DevTools. Zwraca wyłącznie metadane. Nie wywołuje instalacji, mikrofonu, odtwarzania ani sieci. Rejestruje do 256 zdarzeń w pamięci karty. Nie obchodzić zabezpieczeń przeglądarki. Na starszym kodzie dostępna jest sonda środowiska, bez zdarzeń one-glos.
3. Otworzyć rozmowę i po ustaleniu stanu wywołać `await oneDiagPL.sprawdz()`. Przy pierwszym montażu może pojawić się przejściowe unknown. Poczekać na wynik pakietu. Jeśli nie ma zdarzeń adaptera, sprawdzić wersję pliku oraz wstrzyknięcie BM_GLOS_LOKALNY przed startem czatu. Nie wnioskować o braku modelu na podstawie samego napisu przy mikrofonie.
4. Sprawdzić kolejno poniższe etapy. Po teście wyświetlić `oneDiagPL.raport()`. Przekazać wyłącznie kody i czasy. Wywołać `oneDiagPL.zakoncz()`. Po restarcie powtórzyć od punktu 2. Żadna próba nie odnawia automatycznie rozmowy po ponownym otwarciu.

| Etap | Co sprawdzić i jak zareagować |
|---|---|
| okno | Bezpieczny kontekst, główne okno, interfejs standardowy lub prefiksowy, processLocally, polityki mikrofonu i on-device-speech-recognition. null oznacza brak pomiaru polityki. Bez gwarancji lokalności pozostać przy tekście. |
| pl-PL | available umożliwia próbę. downloadable wymaga instalacji lub ponownej rejestracji w tym samym profilu. downloading oznacza trwające pobieranie. unavailable oznacza brak obsługi. Po świadomym pobraniu sprawdzić ponownie, zamknąć wszystkie procesy Chrome i ponowić w obu profilach. Pliki na dysku nie potwierdzają rejestracji. |
| zgoda | prompt wymaga gestu użytkownika. Przy denied sprawdzić ustawienia systemu, strony i dokładnego origin. Przy NotFoundError podłączyć wejście, NotReadableError zwolnić urządzenie, OverconstrainedError odświeżyć wybór. NotAllowedError na etapie pakietu nie dowodzi odmowy mikrofonu. |
| nasluch → fragment → finalizacja | Włączyć ręcznie i powiedzieć „Ile kilometrów mam jutro przebiec”. Tekst częściowy nie upoważnia do wysyłania. Po 600 ms od końcowego wyniku bez speechend adapter prosi o koniec. Po 4 s bez onend od żądania stop zwalnia wejście i pozostawia tekst do kontroli. Limit całej próby 30 s może zakończyć ją wcześniej. Sprawdzić kontrolkę systemową. |
| oczekiwanie → odpowiedz | W dyktowaniu poprawić tekst i wysłać ręcznie raz. W rozmowie świadomie uruchomionej wyłącznie pełny wynik może automatycznie trafić do One. Wymagać jednego żądania na pytanie. Nie wysyłać ponownie po braku odpowiedzi. |
| synteza → ponowny nasłuch | Adam lub inny localService=true PL. Brak lektora nie wyłącza dyktowania. Wymagać wyłączonego wejścia w trakcie TTS. Po zakończeniu odczytu co najmniej 500 ms przerwy oraz kontrola speaking i pending. Powtórzyć z głośnikiem i słuchawkami. Przerwać odczyt, ukryć okno, zablokować telefon, wyjść i wrócić. Wymagać braku echa i wznowienia po anulowaniu. |
| błędy | aborted kończy próbę. Przy no-speech sprawdzić wyciszenie. network i service-not-allowed nie uprawniają do skorzystania z chmury. Przy vosk-model sprawdzić lokalny model i port Centrum. Po utracie sieci rozpocząć rozmowę ponownie ręcznie. |
| HTTPS telefonu | Dokładny zatwierdzony origin w zaufanym bootstrapie. Bez zgodnej domeny, portu i załadowanego modułu tylko dotychczasowy lektor lub tekst. Oddzielnie Android Chrome, Android PWA, Safari i iOS PWA. Nie rozszerzać listy automatycznie. |

## Odbiór laboratoryjny

Dostawa rozwija fd583c45c07189828e694a93f7f45d476c990375. Głos f6e90826, import 0cd8944a, próby akustyczne c2b12365. Bez zmian wyglądu czatu ani inteligencji Wiesława. Kontrola rejestru c26bd6a19c52c076313f540836af1a1dce5f6a26 nie wykazała nowszej nominacji. Czubek stabilizacji e46f13ae0e5ebf5f99c7102df5c9304a5df502f3 sprawdzono porównawczo. W jego mowa.mjs nadal działa stara diagnostyka.

- Przy wymuszeniu sześciu odpowiedzi dostępności w głównym czacie e46f13ae cztery odmienne stany pokazały identyczne „Brak dyktowania offline PL”. Były to downloading, unavailable, NotAllowedError i NetworkError. Własny adapter zwrócił cztery osobne diagnozy. Bez wymuszania stanów na e46f13ae w obu uruchomieniach rzeczywiste downloadable dało komunikat o pobraniu pakietu. Raport Dyrektora nie pozwala samodzielnie ustalić, który stan wystąpił w jego profilu.
- W głównej PWA na dwóch profilach Chromium 156.0.8078.79 Linux, przed i po ponownym uruchomieniu, 4/4 pomiary dały downloadable, denied i 0 lokalnych głosów PL. Obecne oba konstruktory i processLocally. To nie jest pomiar Windows Dyrektora. Nie instalowano pakietu w profilach testowych.
- rc6.py uruchomił trzy procesy Chromium na dwóch trwałych profilach. Po 40 tur na 127.0.0.1, localhost z innym portem i kontrolowanym origin HTTPS. 24 rozmowy po 5 tur, 120 wysłań, 120 odczytów, 0 duplikatów, 0 jednoczesnych torów STT/TTS, 0 czynnych wejść po zakończeniu. Dodatkowo 30 prób błędów i anulowania bez wysłania oraz 3 braki onend. Wcześniej brak onend pozostawiał aktywną ścieżkę po 6,5 s. Każda tura symulowała też spóźnione zdarzenia. To próba maszyn stanów, bez fizycznego echa.
- W zwykłej PWA z atrapami STT/TTS dyktowanie dało 0 wysłań, ręczna korekta i wysłanie 1, po dwóch turach rozmowy łącznie 3. proba.py dodatkowo sprawdza 60 tur, zmianę dostępności pakietu, cztery błędy wejścia, brak lektora, brak modelu, utratę sieci i opuszczenie rozmowy.
- Vosk small-pl-0.22, rzeczywiste syntetyczne PCM eSpeak NG. Oba strumienie WebAudio zakończone, oba zdania z błędami. W dodatkowym badaniu dwóch zdań bez zakłóceń i z szumem 12 dB żaden z czterech wyników nie był dosłownie zgodny. Cisza, sam szum i cisza po anulowaniu bez tekstu. Odmowa przy braku modelu poprawna. Vosk pozostaje opcjonalnym dyktowaniem do kontroli ręcznej. Centrum musi dostarczyć lokalny port. Nie ma zmiany silnika w tle.
- Node 180/180. Zachowano potwierdzenie Wicedyrektora dla dwóch profili 1.3.4 → 1.3.5 → 1.3.6 → 1.3.5 jako wynik zewnętrzny. W tym przebiegu ponowiono kontrolę powrotów sieci, blokady importu, formularzy, odmowy miejsca, restartu, izolacji, dwóch kart, cofnięcia zgody i 3/3 awarii SIGKILL po zatwierdzonym zapisie. Nie zmieniano PWA.

## Dokładność importu dla Klaudiusza

Cztery syntetyczne obrazy 21096, 21097, 21097,5 i 21098 m z dystansem nominalnym 21097,5 m i wynikiem 1:35:12,47. Lokalny OCR w PWA i odczyt sygnałów sportowych dały 24/24 pola, bez błędów i pominięć. Parser tekstowy przeszedł dodatkowo wszystkie końcówki 00–99. Nie jest to dowód zapisu setnych w dzienniku.

Dotychczasowe zPrzebiegu zaokrągla pomiar do całych sekund i metrów. Przykład FIT i TCX dał 21098 m i 5712 s. W FIT ostatnia próbka miała całe sekundy, a rekord sesji zawierał ułamek. Użyć pomiarPliku(plik,nr,opis) z one/skan/pomiar-pliku.mjs przed projekcją do starszego kontraktu. plik pochodzi z czytajPrzebieg, nr wskazuje część biegu, opis zawiera zakres, idSesji, id, dzien i ewentualne potwierdzenie. Zachować dowód oddzielnie. Nie nadpisywać korekty ani czasu oficjalnego i nie wnioskować o klasie wyniku. Adapter nie zmienia schematu serwera.

12 przebiegów dekodowania. FIT i TCX zachowały w nowym dowodzie wszystkie cztery wartości, w tym 21097500 mm. Wszystkie formaty dały 571247 setnych czasu całkowitego. GPX szacuje dystans z geometrii, dla przykładowego 21097,5 m uzyskano 21096 m. Nie zastępować tym dystansu nominalnego. Dane wykraczające poza obsługiwaną dokładność czasu wymagają decyzji integratora. Odbiór zapisu w głównym dzienniku pozostaje otwarty.

## Odtworzenie

Z katalogu repozytorium i przy ustawionym BM_CHROMIUM uruchomić Python Playwright dla one/glos-lokalny/rc6.py, proba.py i one/alpha/mobile/proba-polaczenia.py. proba-miejsca.py wymaga Linuksa z /proc. zaklocenia.py oraz proba_pcm.py przyjmują ścieżkę do zatwierdzonego modelu lokalnego, zależności opisuje README. Do testów węzła użyć Node 24.

```sh
node --no-warnings --test --test-concurrency=2 one/{mowa,glos,wymowa,alpha-rozmowa,convergence-siec,rc3-czasy,rc3-dziennik}.test.mjs one/alpha/mobile/*.test.mjs one/glos-lokalny/*.test.mjs one/skan/*.test.mjs
```

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY

OPERATION ONE EXPERIENCE — REALITY CHECK VI
