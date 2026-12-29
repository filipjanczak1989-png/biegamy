# Głos One • kontrakt v1 i odbiór

**Decyzja.** Do integracji diagnostyka i tryby Chrome. Vosk wyłącznie do kontrolowanego dyktowania. Brak odbioru sprzętowego. Bazą jest d3617f9e8ec7ee3351771a27522d618a5e8830f0. Kod głosu kończy się na 4d1e953b. Rejestr c26bd6a19c52c076313f540836af1a1dce5f6a26 nadal wymienia odrzuconą 1.3.3. Gałąź stabilizacji 3a7b9afd2684a808196708e57b094c91e5b86d86 nie zastępuje nominacji.

## Co stało się z pakietem

| Źródło | Wniosek |
|---|---|
| 52a93b20, 3970ef40, 5334f6e5, 816d5405 | Voice PL wszedł do One. Zachowanie fragmentów ma odpowiednik w bazie, nawet gdy odrębny commit nie jest przodkiem. Kompaktowy czat łączył mikrofon z automatycznym trybem. |
| 4c3b49a1 | Centrum miało osobny adapter glos-alpha, zgodę, wyciszenie i próby Voice PL/Vosk. |
| 67dc80cf | Instrukcja i odbiór Janusza. Bez kolejnego silnika. |
| 3c7145e9 | finalizacja, vosk-one JS/Python i próby PCM w delivery. W historii Windows Chrome 159 po restarcie profilu pa2-435b9ed0-chrome pliki SODA i PL istniały, lecz dostępność wskazywała downloadable. Ponowna rejestracja w laboratorium pomogła. Zdarzał się jedynie fragment i aborted. Dwie tury Vosk wymagały wstrzykniętego adaptera testowego. |
| 1.3.5 | Powyższe trzy dostawy Centrum poza historią wspólnej bazy, brak one/delivery i połączenia z Vosk. widok-czeslawa wybiera BM_GLOS_LOKALNY przed mowa.mjs, domyślnie ten drugi tylko w oknie głównym Director na 127.0.0.1. Serwer dodatkowo ogranicza dostęp do modułu. Mobilny glos-telefon domyślnie oferuje odczyt. glos.mjs filtruje głosy lokalne PL, wymowa.mjs przygotowuje tekst. Żaden nie instaluje rozpoznawania. |

Dwa starty tego samego laboratoryjnego profilu Linux Chromium 156.0.8078.79 na 127.0.0.1 dały oba konstruktory, processLocally, available, install i getUserMedia, dozwoloną politykę mikrofonu, downloadable, odmowę mikrofonu i 0 lokalnych głosów PL. Po zmianie główny czat pokazuje te trzy niezależne przeszkody także po restarcie. To nie ustala przyczyny na komputerze Dyrektora. Jeżeli nadal widać stary komunikat, najpierw ustalić SHA i aktywny adapter, w tym nadpisanie przez Centrum.

## Dla Klaudiusza i Astry II

Użyć zamontuj z mowa.mjs lub adapterPL(opcje).zamontuj z tymi samymi argumentami widok-czeslawa. Po montażu wywoływać pytanie() dokładnie raz na żądanie i zwrócony callback raz z odpowiedzią albo null. Podłączyć signal do opuszczenia rozmowy. UI słucha bąbelkującego one-glos przed montażem. detail ma wersja=1, faza, kod, pakiet, mikrofon, syntezaPL, tryb. Bez treści, nazwy wejścia i identyfikatora konta. Zachowano wieslaw-stan i blokadę one-alpha-praca. Nie analizować polskich etykiet do sterowania rozmową.

- gotowy oznacza możliwość próby, zgoda systemowa może dopiero się pojawić. niedostepny wskazuje brak API, trybu lokalnego, politykę lub origin. pakiet obejmuje downloadable i downloading. uprawnienie wskazuje odmowę. Pokazywać także surowy stan pakietu i dostępność TTS.
- nasluch → fragment → finalizacja. Fragment i finalizacja mogą powtarzać się lub nie wystąpić. Tekst pozostaje w polu. W dyktowaniu użytkownik edytuje i sam wysyła. W rozmowie świadomie uruchomionej wyłącznie pełny wynik może raz kliknąć przycisk. Decyzje wymagają potwierdzenia. Częściowy wynik po przerwaniu wymaga kontroli.
- oczekiwanie → odpowiedz → synteza. Kolejny nasłuch po zakończeniu głosu i kontroli aktywności, pustego pola oraz braku zaległego TTS. stop oznacza też zwolnienie etapu. Nie inicjować mikrofonu z odbiornika zdarzeń. blad kończy próbę, opis kodu podaje przyczynaPL. Nie ponawiać automatycznie. Ukrycie, zamknięcie i anulowanie kończą sesję. Brak sieci zatrzymuje rozmowę. Rozpoznawanie lokalne nie oznacza offline dla wysłanej wiadomości One.
- aborted wymaga ponowienia w aktywnym oknie, no-speech sprawdzenia wyciszenia, audio-capture wyboru wejścia, network sprawdzenia lokalnego silnika, not-allowed zgody, service-not-allowed polityki usługi, language-not-supported weryfikacji języka. Rozróżnić NotFoundError, NotReadableError i OverconstrainedError od błędu pakietu. Jeśli Chrome ignoruje start(track), fizycznie sprawdzić źródło wyciszając pozostałe urządzenia.

| Środowisko | Wymagania i bezpieczna alternatywa |
|---|---|
| Windows Chrome | Prywatny profil Director. Zweryfikować 127.0.0.1 i osobno localhost, bo zgoda dotyczy origin. Sam adapter obsługuje oba, gospodarz musi jeszcze go załadować. Adam lub inny localService=true PL. |
| Android Chrome | Wyłącznie zatwierdzony HTTPS, weryfikacja funkcji i lokalnego PL. W przeciwnym razie tekst i lokalny odczyt, jeśli dostępny. |
| Android PWA | Powtórzyć po instalacji, ubiciu i wznowieniu. Nie zakładać ciągłości zgód ani mikrofonu. |
| iOS Safari | Sam prefiks webkit nie dowodzi lokalności. Bez potwierdzenia processLocally i available tylko tekst, ewentualnie lokalny lektor po geście. |
| iOS PWA | Osobna próba po zamknięciu oraz blokadzie. Bez automatycznego wznawiania nasłuchu. |

Zaufany bootstrap przed mobile.mjs może ustawić globalThis.BM_GLOS_LOKALNY = glosTelefon.zatwierdzonyTelefon(origin). Wyłącznie dokładny zatwierdzony HTTPS z portem, bez ścieżki, iframe, parametrów i konfiguracji z pamięci użytkownika. Wymaga udostępnienia modułu przez integratora w uprawnionym środowisku. Nie zmieniono ACL. Sam HTTPS nie wystarcza. Niedostępny moduł zostawia standardowy lektor.

Na prywatnym PC opcjonalnie adapterPL({vosk:lokalnyVosk(port)}). Port przekazuje zaufane Centrum w procesie lokalnym. zakres='lokalny-proces', ready() sprawdza model, open() synchronicznie zwraca izolowaną sesję. start(), accept(Int16Array), end(), cancel() przesyłają komendy do python rozpoznaj.py KATALOG_MODELU przez stdin JSONL op=start/pcm/end/cancel, data w base64 PCM16LE mono 16 kHz. Wynik {text,final}. Przerwanie niszczy sesję i odrzuca spóźnione odpowiedzi. Nie otwierać portu HTTP ani nie logować dźwięku. Limit 30 s i kolejka do 12 bloków po 4096 próbek. ScriptProcessor jest przestarzały, przed szerszym wdrożeniem sprawdzić AudioWorklet. Wbudowany port Centrum nie istnieje w 1.3.5. Nie przełączać silnika samoczynnie. Na słabszym PC zmierzyć obciążenie i opóźnienie przed decyzją. Whisper CPU i WASM wymagają dodatkowych modeli i budżetu pamięci, bez pomiarów nie zalecam dla telefonu.

## Pomiary

Python Playwright z BM_CHROMIUM i proba.py daje 20 × 3 tury, 60 wysłań, 60 odczytów, 0 dodatkowych wysłań, 0 symulowanych ech i 0 otwartych ścieżek na końcu. Także siedem błędów, opóźniona zgoda, przerwanie, cisza, zmiana widoczności, offline, błędny origin i instalacja przez atrapę. W głównej PWA One z atrapami dźwięku po dyktowaniu 0 żądań, po korekcie 1 i po dwóch turach 3. To nie jest pomiar akustyczny.

Druga próba używa vosk 0.3.45, espeakng-loader 0.2.4, scipy, numpy i psutil. Model small-pl-0.22, SHA256 archiwum c4cd16498ea544f446f9e9a55cbd602b71cfe5a2b6f2b0834d81e1b6fce15f0d. Uruchomić egzamin.py z katalogiem modelu i potem wyniki.py w tym samym katalogu roboczym. proba_pcm.py sprawdza również strumień WebAudio z syntetycznym wejściem. Obie ścieżki zakończone po 4,41 i 4,20 s, w jednej pomyłka liczby.

| eSpeak PL | WER | Liczby | Słowo kluczowe intencji |
|---|---:|---:|---:|
| 40 zwykłych | 75,00% | 14 | 18 |
| 40 szybkich | 63,59% | 16 | 22 |
| 40 z szumem | 96,74% | 0 | 6 |

120 zdań z 10 szablonów, różne próbki w grupach. 433 edycje na 552 słowa, WER 78,44%, 2 pełne trafienia, 30 liczb i 46 wskaźników intencji. Nie oceniano inteligencji Wiesława. 5 prób ciszy bez słów. Mediana i p95 dekodowania 1802 i 2796 ms, start modelu 2791 ms, próbkowane maksimum RSS procesu testowego 318,5 MiB. 407,44 s dźwięku z ciszą za 221,29 s obliczeń. Brak podstaw do prognozowania skuteczności głosu człowieka.

## Odbiór fizyczny Astry Lokalnej

1. Na prywatnym testowym profilu zanotować SHA, system, wersję, tryb instalacji, origin i rodzaj adaptera. Bez nazwy konta, ścieżki profilu i nagrań. Porównać okno Chrome i Centrum.
2. Przed zgodą sprawdzić stan pakietu. Po świadomej instalacji sprawdzić ponownie, zamknąć wszystkie procesy Chrome i powtórzyć w tym samym profilu. Porównać drugi profil. Przy downloadable po restarcie zgłosić problem rejestracji. Nie kopiować plików profilu i nie wyłączać zabezpieczeń.
3. Zezwolić na mikrofon testowy. Odłączyć internet, podyktować „Jutro pięć kilometrów”, zakończyć i poprawić liczbę. Sprawdzić brak wysłania i zgaśnięcie kontrolki systemu. Po połączeniu wysłać raz. Powtórzyć z odmową i odłączeniem wybranego wejścia.
4. Sprawdzić lokalny głos bez sieci. Po połączeniu przeprowadzić trzy tury na głośniku i słuchawkach. Przerwać podczas nasłuchu, oczekiwania i odczytu. Zablokować ekran, przejść do innej karty, wrócić i zamknąć czat. Wymagać braku echa, powtórek, mikrofonu w tle i samoczynnego wznowienia. Zbierać wyłącznie kody zdarzeń oraz czasy. Jakikolwiek ruch audio poza urządzenie blokuje wydanie.

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY  
OPERATION PRODUCT MATURITY
