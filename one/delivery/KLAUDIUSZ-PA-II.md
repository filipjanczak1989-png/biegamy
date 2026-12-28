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
