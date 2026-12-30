# Odsłuch, pamięć i cykl życia modeli

## Poprawka laboratoryjna dla Sherpa 2.0.4

W `tts-first.log` z RC16 biblioteka zgłasza puste phoneme_codepoints i brak dostępnego modułu przetwarzania tekstu. Zweryfikowałam ten sam pakiet vits-piper-pl_PL-darkman-medium na podstawie sumy SHA-256 z models.sha256. [speak.py](speak.py) zachowuje model, tokens.txt, katalog danych i dwa wątki z mowa.py. Dodaje jawne przetwarzanie tekstu przez EspeakPhonemizer z piper-tts 1.9.3 w języku pl. Każde zdanie trafia do osobnej listy punktów kodowych Unicode w GenerationConfig.phoneme_codepoints. Pusta lista zatrzymuje generowanie. Model wytworzył 6/6 niepustych plików PCM mono 22 050 Hz w Sherpa 2.0.4.

Jest to działający wariant dla Pythona na Linuksie. Nie potwierdza wbudowanej obsługi języka przez samą bibliotekę. Przed przeniesieniem trzeba sprawdzić dystrybucję komponentów eSpeak i Piper oraz ich licencje.

| Komunikat | Próbka Darkman | Próbka ZONOS3 | Odczyt zwrotny Parakeet, kolejno |
|---|---|---|---|
| Koniec przerwy | [WAV](clips/0.wav) | — | zgodny |
| Został jeden kilometr | [WAV](clips/1.wav) | — | zgodny |
| Zwolnij | [WAV](clips/2.wav) | [WAV](clips/zonos0.wav) | „Zwolni.” / „Sponny.” |
| Zakończ trening | [WAV](clips/3.wav) | [WAV](clips/zonos1.wav) | zgodny / częściowo cyrylica |
| Boli mnie kolano | [WAV](clips/4.wav) | — | zgodny |
| Nie mam gorączki | [WAV](clips/5.wav) | [WAV](clips/zonos2.wav) | zgodny / zgodny |

Kropki w nagraniach odpowiadają interpunkcji wzorców. Odczyt zwrotny 5/6 i 1/3 jest testem całego toru TTS → ASR. Nie można z niego ustalić, który silnik odpowiada za konkretną pomyłkę. Słuchowy odbiór ludzi pozostaje otwarty. Próbki symptomów i zakończenia treningu służą wyłącznie badaniu, nie są gotowymi wypowiedziami produkcyjnymi.

| Pomiar CPU | Sherpa + Piper | ZONOS3-Mini + dekoder ZAC-1 |
|---|---:|---:|
| Inicjalizacja wraz z importami | 5,25 s | 40,97 s |
| Generowanie jednego komunikatu | 241–506 ms | 7,99–19,92 s |
| Szczyt RSS procesu | 191,7 MiB | 9251,6 MiB |

ZONOS3 pracował z polskim tekstem i bez referencji mówcy. Synteza na CPU w float32. Nie ładować na urządzeniu w trakcie biegu. Wyniki zależą od obciążenia i nie są porównywalne wprost ze startem samego modelu w mowa.py.

## Ładowanie na żądanie

[Pomiar](results/memory.jsonl) obejmuje koordynator i jego procesy. Najpierw startował ASR i rozpoznawał plik stop00. Następnie osobny proces ładował polski TTS. Oba dostawały równoczesne żądania dwukrotnie. Były to niezależne pliki i teksty syntetyczne. Produkcyjny mikrofon powinien pozostawać wyłączony podczas odczytu. Procesy kończyły się przez zamknięcie stdin, najpierw TTS, później ASR. Każdy kod wyjścia wyniósł zero.

| ASR | Start ASR / TTS w s | Maks. suma RSS MiB | Maks. suma PSS MiB | Powrót do samego koordynatora PSS MiB |
|---|---:|---:|---:|---:|
| Vosk One | 3,44 / 4,46 | 450,7 | 421,1 | 9,09 |
| Parakeet INT8 | 4,83 / 2,36 | 1064,1 | 1018,3 | 9,09 |
| Cohere Nano | 9,07 / 4,75 | 3275,9 | 2747,4 | 9,10 |
| Ponownie Parakeet INT8 | 7,28 / 2,95 | 1065,6 | 1018,6 | 8,93 |

Stan początkowy 8,78 MiB PSS. Odczyty /proc/PID/smaps_rollup podczas dekodowania co około 25 ms plus koszt odczytu. RSS podwójnie liczy strony współdzielone, PSS przypisuje część proporcjonalną. Inne równoległe procesy mogą zmniejszać udział PSS. To najwyższe zaobserwowane próbki, bez gwarancji uchwycenia każdego skoku, bez kosztu systemu, interfejsu One i GPS. Powrót do 9 MiB dotyczy procesów po ich wyjściu, bez gwarancji usunięcia plików z cache systemowego. Nie badano zwalniania modelu przez GC w tym samym procesie.

## Lekkie komunikaty

Pierwsze cztery pliki Piper mają razem 209 336 B. Odczyt i rozpakowanie PCM w rozgrzanej pamięci plików systemu, 200 prób, mediana 0,014 ms, p95 0,026 ms. Proces Python osiągnął około 11,4 MiB RSS. Nie jest to czas do usłyszenia komunikatu.

W oddzielnym teście Chromium cztery WAV odtworzono do końca, następnie zamknięto i ponownie uruchomiono tymczasowy profil. Po restarcie cztery trafienia w Cache Storage i zero żądań WAV. Od rozpoczęcia odczytu do zdarzenia playing upłynęło 344,5 ms przy pierwszym klipie, następnie 14,2 / 26,9 / 19,6 ms. Strona i pierwsze odpowiedzi pochodziły z lokalnej atrapy. Nie mierzono fizycznego toru Bluetooth.

**Zalecenie** — podczas biegu w pierwszej kolejności odtwarzać wcześniej zaakceptowane stałe komunikaty, np. koniec przerwy. Wczytać pierwszy klip przed startem, zachować kontrolę integralności i wersji, termin ważności i możliwość anulowania. Odrzucać nieaktualne podpowiedzi. Nie wstawiać arbitralnie liczb ani objawów do gotowych plików. Po utracie słuchawek przerwać prywatny komunikat. Nie otwierać wejścia podczas syntezy ani nie traktować jej tekstu jako wypowiedzi użytkownika.

ASTRA CLOUD III — POLISH VOICE • ROUND TWO
