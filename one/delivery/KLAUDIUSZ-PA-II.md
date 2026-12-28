## PA3-02 · przekazanie Klaudiuszowi I

Na gałęzi Centrum zakres do przeglądu to różnica one/delivery względem 3c7145e94693d24d1c9590c27b1e7064bc100bee. Kod łączymy wyłącznie w dostawie Windows. Bez nakładania gałęzi na wspólne One. Nie zmieniono rejestru ani tablicy zadań. Odbiera Astra Cloud IV.

Przed startem potrzebna jest lokalna referencja origin/codex/claudius-master-integration. Przycisk sprawdzenia pobiera ją z repozytorium projektu. Centrum pobiera dane i weryfikator z tego samego commitu. Wykonuje wyłącznie sprawdzoną wersję wydanie.mjs z ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Zmiana treści weryfikatora wymaga przeglądu i odnowienia skrótu w rejestr.mjs. Zmiana JSON nie wymaga zmiany kodu. Przy braku rejestru główny start jest niedostępny. Po zmianie wydania zakończyć bieżącą pracę i otworzyć Centrum ponownie.

Centrum korzysta z przygotowanej wcześniej czystej kopii pa2-<8 znaków SHA> obok centrum-ii i osobnego PersonalII-<8 znaków SHA> w BiegaMy-Delivery. Nie tworzy bazy, nie wykonuje migracji i nie pobiera produktu. Wymaga pełnego SHA, zgodnej wersji, sekwencji oraz dotychczasowych kontroli manifestu i zasobów. Odrzucone bieżące z opisanym wyjątkiem wyłącznie dla profilu próbnego. Kandydat nie staje się bieżącym. Archiwum dostępne w Wydaniach One po zamknięciu sesji. Cofnięcie kodu Centrum przez przywrócenie poprzedniego commitu w czystej kopii po zamknięciu, bez zmian danych. To nie jest cofnięcie PWA ani schematu.

Odtworzenie na Windows z katalogu Centrum po zamknięciu sesji

- node --test --test-concurrency=1 one/delivery/rejestr.test.mjs one/delivery/centrum.test.mjs
- node one/delivery/proba-rejestru.mjs uruchamia serwer One przez istniejący mechanizm Centrum. Wykonuje oryginalne wydanie.mjs sprawdz na porcie procesu i zamyka własny serwer. Przed zmianą główny wybór 6dc69308 nie odpowiadał biezace. Teraz 1.2.3 · 435b9ed0, kod 0. Zgodność wersji nie zmienia BLOCK.
- one/delivery/proba-pcm.ps1 -Vosk korzysta z syntetycznego PCM z SAPI, nie otwiera mikrofonu. Wymaga modelu i środowiska wskazanego poniżej. Metryki bez nagrań i tekstów. Czas od końca bufora do zdarzenia start syntezy nie jest pomiarem słyszalności.

### Brama · BLOCK przed LAN

Odtworzone na 435b9ed0ec85294e34c8fb07e8a5224a76eb23fc w obu kierunkach. Centrum → diagnostyka połączeń → osobno próba Filipa i Kasi przy zamkniętym One. W proba-pary-alpha.mjs lokalny klient TLS z prawidłowym Origin po POST /para dostaje sesję. Następnie POST /v1 z {"typ":"wejscie","q":{"typ":"dostawcy"}} zwraca 200 i osobyProbne dla przypisanej osoby. W one/zywe/serwer.mjs powstaje kod TOTP, a trasa w one/zywe/brama.mjs zwraca email, haslo i kod. Ten sam zwrot pól jest w kodzie ea8fa7f4, bez próby sieciowej tego checkpointu. Nie wykazano dostępu bez parowania ani odczytu drugiego konta. Próba bez sesji oraz po odłączeniu daje 403. Filtr profilu nie usuwa sekretów. Nie logować treści odpowiedzi.

Rekomendacja dla integratora wspólnego kodu. Po potwierdzeniu pary wymienić zaproszenie po stronie serwera na sesję konkretnego profilu, wystawić publiczny opis bramaParowania bez selektora próbnego i sekretów. Wspólnie zmienić odbiorcę w one/convergence/centrum.mjs, który używa danych próbnych. Dopiero wtedy odwrócić asercję obecności osobyProbne na brak pól w całym JSON, sprawdzić dostęp do planu po zalogowaniu i zachować odcięcie drugiego konta. Bramy nie otwierać na LAN.

### Vosk · tylko adapter laboratoryjny

Porównanie Git dla one/mowa.mjs w 435b9ed0 i ea8fa7f4 daje ten sam blob 0b0ce1f89ccb3516c84610addda81b5be72812a1. Klient wymaga dostępności pakietu Chrome pl-PL, processLocally i start(track). Nie ma tu niezależnego obejścia braku pakietu. Integrator powinien udostępnić jawny wybór jednego dostawcy przed startem zamiast przenosić podmianę prototypu do produktu. Zachować wspólny formularz, jeden strumień i tę samą syntezę. Wariant laboratoryjny przekazuje przez potok CDP identyfikator tury, start, bufory PCM mono 16 kHz int16 po 4096 próbek i stop do izolowanego vosk-pl/Scripts/python.exe. Model vosk-model-small-pl-0.22. Częściowe wyniki tylko do podglądu. Dopiero końcowy wynik idzie do One. Anulowanie unieważnia turę. Po zamknięciu Chrome proces potomny ma zniknąć.

Windows, próba syntetyczna, lokalny Microsoft Adam. Pierwszy pomiar 1485 i 1623 ms. Test przerwania nie nacisnął Stop z powodu przesłoniętego indeksu pętli. Po poprawce 2177 i 980 ms od końca PCM do startu TTS, obie tury zakończone. Trzecia przerwana, kolejka pusta, ścieżka ended. Po zamknięciu zero procesów vosk-one.py i Chrome profilu testowego. Tylko proces Vosk, szczyt 215 MiB, zestaw roboczy po turach 196/197/196 MiB, CPU podczas rozpoznawania 2016/1141/1750 ms. Brak fizycznego odsłuchu i testu mikrofonu. Dwa podejścia zatrzymane przed startem z powodu małej ilości RAM.

ASTRA LOKALNA · PA3-02 · przekazanie do niezależnego odbioru.

---

## Archiwum PA II · poniższe wcześniejsze reguły wyboru wersji zastępuje rejestr

# Personal Alpha II · dla Klaudiusza

28.12.2026 • kod One pozostał bez zmian. Centrum zachowuje 6dc69308 jako domyślną podstawę i 435b9ed0 jako próbę 1.2.3. Powrót przez zamknięcie próby i wybranie 6dc69308 w Wydaniach One lub ponowne otwarcie Centrum. Nie przenosić baz. Kod Centrum sprzed próby 7e5ca93f16c39e6f6676f585683195b15f407243. Aktualizacja ręczna i rollback aplikacji nadal wymagają kwalifikacji PA-05.

## Wynik kontroli wydania

Na dacf4d5c570be938074902d90e1e5195750438e3 [próby izolacji na prawdziwym serwerze](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52327997020/job/161839424429) zaliczone. Nie przeszły [Chromium --pokaz](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52327997020/job/161839425127) i [trasa-tydzien](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52327997020/job/161839425272). Nie zamieniać domyślnego wydania. Do kolejnego odbioru wymagany manifest wydania, dokładny SHA kodu, numer sekwencji, API i schemat bazy zgodne z urządzeniami. Nowy katalog i profil. Przed przełączeniem sprawdzić wbudowany adapter, zasoby, niezależny raport Janusza o tym samym SHA oraz scenariusz A → B → C → B z dwiema sesjami. Nie można kwalifikować na podstawie samego approved. Znane wyniki w ALPHA-II-PRZEKAZANIE.md.

## Głos w One

Profil pa2-435b9ed0-chrome, Chrome 159. Pakiet pl-PL pobrany z Chrome, bez uruchomienia mikrofonu. W nowej sesji lokalne SODA i katalog pl-PL istniały, ale available zwracało downloadable. Powtórzenie rejestracji dla lokalnych plików pozwoliło uzyskać available. Flaga resolvera Centrum pozostała włączona. W głównej rozmowie wyłącznie wbudowane mowa.mjs, bez glosAlpha. Próba Chrome kończyła się także częściowym wynikiem i anulowaniem po 30 s, bez wysyłki. Moduł finalizacja prosi o stop po ciszy, nie tworzy własnej transkrypcji. Próba z jawnym końcem próbki przeszła, automatyczna nadal bywa niestabilna.

Opcjonalne wejście Vosk zastępuje metodę start w instancji przeglądarki próby. Silniki nie słuchają jednocześnie. Wymaga działającego interfejsu lokalnej mowy Chrome, wersji PA II oraz izolowanego vosk-pl. Do wspólnego wydania zalecany jawny port dostawcy zamiast tej lokalnej adaptacji. Komunikacja CDP po potoku i proces Python bez serwera sieciowego. Dane audio tylko w pamięci, bez słów w logu. Mikrofon i potwierdzanie zmiany planu pozostają w One. Po zatrzymaniu lub zamknięciu nie wznawiać samoczynnie. Ograniczenia obejmują RAM, przestarzałe ScriptProcessorNode i brak kwalifikacji mowy spontanicznej.

Próba proba-pcm.ps1 -Vosk korzysta z lokalnej syntezy SAPI do pamięci, nie z fizycznego wejścia. Po poprawieniu zdarzenia startu źródła i rejestracji kanału CDP uzyskano dwie tury. Od początku poszczególnych prób do finału 5547 i 4034 ms, do zwolnienia 5550 i 4037 ms, do odpowiedzi 5883 i 4314 ms, do rozpoczęcia syntezy 6182 i 4367 ms. Microsoft Adam, koniec TTS 14261 i 22117 ms. Czasy zawierają ciszę przed próbką. Test nie ocenia zgodności każdego słowa, jakości odpowiedzi ani odsłuchu. Po dodaniu dalszej kontroli bufora kolejna próba zatrzymana przez limit pamięci. Przed odbiorem ponowić.

## Dom i PWA

Wi-Fi z DHCP i DNS na routerze, brak potwierdzonego rekordu biegamy.home.arpa. Certyfikat przygotowany lokalnie do 27.01.2027, nie zainstalowano zaufania. Zamiast adresu IP w certyfikacie zastosowano nazwę z [RFC 8375](https://www.rfc-editor.org/rfc/rfc8375.html). Przed pracą w LAN wymagana jest obsługa lokalnego rekordu DNS i rezerwacji DHCP lub automatycznego odświeżania rekordu przez router. Sprawdzić również prywatny DNS obu telefonów. Nie wyłączać go ani nie ignorować błędów HTTPS.

Na 435b9ed0 test przez loopback i certyfikat stałej nazwy zaliczony dla obu profili. Nie wyświetlać QR, dopóki rzeczywista brama nie potwierdzi gotowości na tym origin. Aktualny kontrakt trasa i kimJestes wciąż wymaga osobyProbne z danymi testowymi. Wymagana wymiana jednorazowego zaproszenia na sesję po stronie serwera bez danych logowania w odpowiedzi dostawców. Klient musi obsłużyć ten kontrakt. Zachować kontrolę sesji i roli przy każdym żądaniu oraz unieważnienie sesji także po wznowieniu. Funkcja bezpieczneWejscie wykrywa znany niedopuszczalny kontrakt. Sama nie stanowi autoryzacji do otwarcia usługi. Przygotowano kodowanie dwóch różnych ścieżek parowania bez hasła ani kodu zaproszenia. Nie udostępniono w LAN. Zakres zmian i cofanie opisano w TELEFONY-II.md.

ASTRA LOKALNA • PERSONAL ALPHA II — REAL DEVICES • Windows i Centrum • One 435b9ed0 • odbiór częściowy • dalej kwalifikacja głosu i bezpiecznego kontraktu bramy.
