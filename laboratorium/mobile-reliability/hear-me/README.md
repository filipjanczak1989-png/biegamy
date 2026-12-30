# Hear Me — Speak To Me · decyzja laboratoryjna

**Do dalszych prób dyktowania wybieram sherpa-onnx z Parakeet INT8. Do krótkich komunikatów wybieram gotowe pliki lokalne. Automatyczne sterowanie treningiem głosem pozostaje zablokowane w rekomendacji.**

W nagraniu „nie zwiększaj tempa” oba warianty Parakeet zwróciły „Zwiększaj tempa”. Przy bezpośrednim podaniu dźwięku lektora oba zwróciły „Zakończ trening.”. Sam wynik ASR nie wystarcza do wyrażenia zgody. Zachować edytowalny tekst, jawne potwierdzenie wartości oraz osobne zatwierdzenie operacji zmieniających stan. Brak wyniku, przerwanie, utrata widoczności i wynik spóźniony nie upoważniają do wysyłki.

[Pełne wyniki](METRYKI.md) · [RC XIV i poprawki do decyzji](RC-XIV.md) · [Powtórzenie i odbiór sprzętowy](RUN.md) · [Dane](results/scores.json)

## Co sprawdzono

| Próba | Ocena | Dowód i granice |
|---|---|---|
| Offline ASR i ponowny start | PASS | Cztery silniki lub warianty wag, pięć ścieżek z portem One. Bez połączeń w procesie. Powtórzenie czterech pierwszych wypowiedzi po starcie nowego procesu. |
| Bezpieczne zachowanie zaprzeczeń | FAIL | Żaden wariant nie zachował wszystkich 12 początkowych „nie”. Port Vosk One zachował 0/12. INT8 zachował 2/12. |
| Liczby i cele bez korekty | FAIL | INT8 uzyskał 28/36 zestawów liczb, 10/12 dystansów, 11/12 temp, kadencję 174 tylko 1/3. „Jeszcze osiemset metrów” stało się „10800 metrów”. |
| Cisza 2 s | PASS | Puste wyniki, po jednej próbie na ścieżkę. |
| Ucięte nagranie jako gotowa komenda | FAIL | Po 344 ms materiału pojawiały się teksty niezwiązane z poleceniem. Szczegóły w tabeli prób. |
| Anulowanie procesu | PASS | Przerwano cztery osobne zadania 50 ms po sygnale rozpoczęcia. Zero zwróconych tekstów. Od sygnału SIGTERM do końca procesu 14,8–108,1 ms. To próba awaryjna, bez pomiaru zamykania fizycznego mikrofonu. |
| Lektor i otwarty ASR | FAIL | Bez blokady wejścia modele rozpoznają plik lektora. To bezpośredni sygnał cyfrowy, bez pogłosu pomieszczenia. |
| Sterowanie rozmową One 1.4.3 | PASS | 4 testy stanów, 120 tur, 120 unikalnych wysłań, 0 echa, 0 pozostawionych strumieni, 30 prób błędów i anulowania. Atrapy zdarzeń Chromium, 3 originy. |
| Web Speech PL i lokalny głos systemu | FAIL | Czysty profil Chromium 156 Linux przed i po restarcie udostępnia API i processLocally, lecz available dla pl-PL zwraca downloadable. 0 polskich lokalnych głosów speechSynthesis. Bez instalacji, bez przełączenia do chmury. |
| Rozpoznanie Web Speech z zainstalowanym pakietem, Microsoft Adam, Android TTS | NOT TESTED | Brak odpowiedniego profilu i systemów. Nie rozstrzyga przyczyny wcześniejszego zgłoszenia Dyrektora. |
| ZONOS3-Mini i eSpeak NG offline | PASS | Oba wygenerowały PCM. Dwa teksty ZONOS3 rozpoznane dokładnie przez INT8. Naturalność i zrozumiałość dla ludzi NOT TESTED. |
| Cache, odtwarzanie i przerwanie | PASS | Dwa pliki po restarcie, zero żądań WAV, anulowanie, odrzucenie równoległego wywołania i starego wyniku. |
| Fizyczne echo, Bluetooth, sprzęt docelowy, APK | NOT TESTED | Brak prób i zmian na urządzeniach. |

## Odtwarzanie

[„Koniec przerwy”](clips/zonos0.wav) i [„Został jeden kilometr”](clips/zonos1.wav) zajmują łącznie 108 890 bajtów. W drugim procesie ZONOS3-Mini wraz z dekoderem ZAC-1 wczytywał się 20,78 s, generował 8,51 i 7,18 s na 1,53 i 1,87 s dźwięku. CPU 9,43 i 9,16 s, szczyt RSS 9282 MiB. Same dwa pliki wag mają 2 394 104 304 bajty. Pierwsze uruchomienie wygenerowało identyczne WAV. Synteza z tekstu bez wzorca głosu. ZONOS3 jest syntezatorem, sherpa-onnx środowiskiem wykonawczym. Nie są dwoma kolejnymi modelami rozpoznawania.

eSpeak NG z biblioteką Pythona i resamplingiem zainicjalizował się w 2,34 s, generował 9,7 i 5,3 ms, CPU 9,7 i 5,3 ms, RSS 103,4 MiB. Pakiet loader zajmował 19,4 MiB. Różnych implementacji i jakości głosu nie należy utożsamiać.

W Chromium czas do zdarzenia playing wynosił 239 i 37 ms z lokalnej atrapy serwera, po restarcie z cache 126 i 16 ms. Po dwa pomiary, bez pomiaru wyjścia słuchawek. Prototyp player.mjs dopuszcza dwa stałe klipy, sprawdza SHA-256, odmawia obcych adresów i nie przechowuje mikrofonu ani tekstów użytkownika. Przy braku miejsca na zapis cache może odtworzyć dostępny plik. Trwałość po usunięciu danych witryny nie jest gwarantowana.

Integracja wymaga, aby stopCapture rzeczywiście zamknęło wejście przed odtworzeniem. Demo nie otwiera mikrofonu. Do wyniku dołączyć identyfikator tury pobrany przy rozpoczęciu rozpoznawania i sprawdzić accepts przed użyciem. Odczekać co najmniej laboratoryjne 400 ms po wyciszeniu i rozpocząć nową turę wyłącznie w aktywnej rozmowie. Próg wymaga sprawdzenia na słuchawkach i głośniku. Nie buforować komunikatów po utracie ich aktualności.

## Sprzęt

- **Windows 4 GB** — gotowe komunikaty lub zainstalowany głos PL po próbie offline. Vosk jest najlżejszy, lecz na tym materiale gubi zaprzeczenia. Tylko szkic do korekty. INT8 sprawdzić osobno przy otwartej aplikacji i kontroli stronicowania. Nie ładować równocześnie dwóch modeli.
- **Samsung M12** — najpierw gotowe pliki i sprawdzony Android TTS offline. Brak pakietu oznaczyć wprost. Dopiero po pomiarze pamięci, energii i opóźnienia na ARM rozważyć Vosk lub sherpa. Brak podstaw, by wynik x86 przenosić na ten telefon.
- **Studio** — INT8 jako pierwszy kandydat, oryginał NVIDIA jako punkt kontrolny. ZONOS3 do wcześniejszego generowania stałych komunikatów na osobnej maszynie. Na tej konfiguracji CPU generowanie trwało dłużej niż wypowiedź. Cohere wymaga odrębnej próby mowy naturalnej przed wyborem.

## Metoda

20 tekstów × 3 warianty eSpeak NG, łącznie około 104 s na ścieżkę. Głos pl 155 słów/min, pl+f3 205 słów/min oraz pl 155 z szumem Gaussa o docelowym SNR 12 dB. Zmiana szybkości obejmuje też zmianę głosu. Te same 60 plików plus cisza, urwany fragment i cztery komunikaty we wszystkich pięciu ścieżkach. Ścieżka One przekazuje porcje po 100 ms do oryginalnej klasy Polski. Zamrożony zestaw jest miarodajny dla tej próby, nie dla populacji użytkowników. Nie używano prywatnego audio.

WER to suma odległości edycyjnych słów podzielona przez liczbę słów wzorca po normalizacji wielkości liter, interpunkcji, wybranych liczebników i jednostek według score.py. Liczby oznaczają zgodność pełnej kolejności rozpoznanych wartości w ograniczonym słowniku. Dystans wymaga również sąsiedniej jednostki, tempo wymaga jednostek minut i w razie potrzeby sekund. To test pól, nie ocena semantyki lub intencji. „Nie” musi być pierwszym wyrazem. Nadmiarowe „nie” sprawdzane jest w całym pozostałym zbiorze. Brak akceptacji sportowej ani modyfikacji reguł Cloud II.

Linux x86_64, AMD EPYC 9V74, limit czterech CPU i 16 GiB. Osobne procesy, część pomiarów współbieżna. Czasy zależą od obciążenia i cache systemu. Start od importu NumPy do gotowości modelu. p50 i p95 dla 60 pełnych wejść już w pamięci, bez czasu nagrywania. CPU to suma czasu procesora i procent względem czasu rozpoznawania, 100% oznacza jeden rdzeń. RTF to czas rozpoznawania podzielony przez czas audio. RSS obejmuje biblioteki i próby kontrolne. Rozmiary katalogów wag bez testów i bibliotek. HF na CPU float32, sherpa INT8, wykonanie wsadowe. Bez GPU i emulatora.

Źródła i rewizje w [models.json](models.json). [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), [Parakeet](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3), [Cohere Nano](https://huggingface.co/CohereLabs/cohere-transcribe-2.0-nano), [ZONOS3-Mini](https://huggingface.co/Zyphra/ZONOS3-Mini), [Vosk](https://alphacephei.com/vosk/models). Przy dalszej dystrybucji zachować atrybucję NVIDIA i autorów konwersji INT8 zgodnie z CC BY 4.0. Bez dystrybucji wag w tej dostawie.

ASTRA CLOUD III — OPERATION HEAR ME — SPEAK TO ME
