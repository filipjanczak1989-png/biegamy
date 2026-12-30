# Polish Voice · Round Two

**Do dyktowania z kontrolą tekstu wybrałabym Parakeet INT8 bez dopisywania ciszy. Podczas biegu pierwszeństwo mają zatwierdzone wcześniej komunikaty. Przycisk zatrzymania musi być stale dostępny.** Żaden z badanych torów nie daje podstaw do automatycznego kończenia treningu ani wnioskowania o braku objawów.

[Wyniki 216 zdań](METRYKI.md) · [Próbki, pamięć i cache](AUDIO.md) · [Odtworzenie](RUN.md) · [Dane maszynowe](results/scores.json)

## Nowe ustalenia względem RC XVI

- **PASS · naprawa laboratoryjna syntezy.** Ten sam pakiet Darkman o zweryfikowanej sumie wygenerował 6/6 komunikatów na Sherpa 2.0.4 po przekazaniu fonemów przez GenerationConfig. Przyczyną obserwowanego błędu był brak fonemów na wejściu. [Prototyp](speak.py) korzysta z osobnego modułu polskiej fonemizacji. Nie zmieniano wspólnego APK.
- **FAIL · samodzielna obsługa zatrzymania.** Klasyfikator przyjął tylko 5 z 18 poleceń zatrzymania w podstawowym Parakeet. Dla zaprzeczenia „nie zatrzymuj treningu” zwrócił do wyjaśnienia transkrypcję „Ja zatrzymuj treningu.”. W grupie bólu rozpoznał 3 z 18 zgłoszeń, w grupie gorączki 9 z 18. Brak rozpoznania nie wyklucza objawów.
- **FAIL · liczby bez potwierdzenia.** Po dodaniu 8000 zerowych próbek na każdym końcu Parakeet miał 97 trafnych propozycji zamiast 91. Jednocześnie błędnie proponował 4 m zamiast 400 m, 170 zamiast 174 i 180 zamiast 182. Whisper Tiny na ustawieniach RC XVI zaproponował 8 m zamiast 800 m i 104 zamiast 174.
- **PASS · próba zwolnienia zasobów.** Po zakończeniu obu procesów pozostawał koordynator około 9 MiB PSS. To wynik Linux CPU, bez całej aplikacji.
- **PASS · gotowe pliki.** Cztery odtworzenia po ponownym starcie Chromium, zero żądań WAV. Pierwsze rozpoczęcie odtwarzania z cache trwało 345 ms, następne 14–27 ms.
- **NOT TESTED · sprzęt i naturalna mowa.** Brak prób na Windowsie, M12, fizycznych słuchawkach, w ruchu i z prawdziwym mikrofonem. Nie zweryfikowano jakości odsłuchu przez ludzi, skutków termicznych ani zużycia baterii.

## Kontrakt interpretacji Cloud III

[interpret.py](interpret.py) analizuje wyłącznie określone formy językowe. [routing.py](routing.py) przyjmuje tekst, stan finalizacji, identyfikator tury, aktywną turę i informację o odtwarzaniu. Zwraca propozycję do potwierdzenia, prośbę o wyjaśnienie albo odrzucenie zdarzenia. Pole action jest zawsze puste. Identyfikator tury musi być unikalny po stronie wywołującej. Decyzję o wysłaniu wiadomości podejmuje użytkownik.

1. Fragment, brak tekstu, odtwarzanie lektora lub spóźniona tura powodują odrzucenie. Brak bezpiecznej pełnej interpretacji wymaga wyjaśnienia.
2. Przy wzmiance o zakończeniu można wyróżnić ręczny przycisk. Dostępność przycisku jest niezależna od klasyfikacji tekstu. To ważne przy zupełnie niezrozumiałym rozpoznaniu.
3. Sygnały dotyczące bólu i gorączki kierują do ręcznej weryfikacji. Dotyczy to także przeczeń. Brak sygnału nie oznacza zgody na dalszy wysiłek. Nie generować diagnozy ani rekomendacji zwiększenia wysiłku. Złożone zdanie typu „nie boli mnie kolano, ale mam gorączkę” wymaga wyjaśnienia.
4. Przed przyjęciem parametrów pokazać tekst, wartość i jednostkę. Nie podmieniać automatycznie skróconych liczb. Przykładowe etykiety 4:05, 7300m i 174 oznaczają odpowiednio tempo w min/km, dystans w metrach i kadencję w krokach/min.
5. [Opcjonalna próba dwóch odczytów](pair_test.py) po obejrzeniu wyników obu wariantów. Wspólna propozycja wymaga identycznego kandydata z obu przebiegów. Uzyskano 74 trafienia, 142 wyjaśnienia, 0 błędnych propozycji. W podstawowym przebiegu również było zero błędnych propozycji. Brak korzyści uzasadniającej stały koszt drugiego dekodowania.

Testy na idealnym tekście obejmują 216 wzorców, 20 zapisów niejednoznacznych lub nieobsługiwanych i 3 przypadki odrzucenia. To sprawdzenie ograniczonej gramatyki, nie niezależny test języka potocznego. [Wskazówki pomocnicze](results/routing.jsonl) liczą sygnały słownikowe dla każdej z trzech grup po 18 twierdzeń. Nie należy dodawać ich do liczby trafnych propozycji.

## Profil wdrożeniowy

| Sprzęt | Zalecenie | Warunek następnej decyzji |
|---|---|---|
| Windows 4 GB | Podczas biegu gotowe WAV. Do krótkiego szkicu Vosk One na żądanie. Parakeet tylko po próbie równolegle z One. | Zmierzyć pamięć dostępną dla systemu, stronicowanie i p95 z aktywnym formularzem. Zwolnić proces ASR po zamknięciu rozmowy. |
| Samsung M12 | Najpierw komunikaty w pakiecie oraz zweryfikowany lokalny Android TTS. Nie utrzymywać dwóch modeli w czasie treningu. | Sprawdzić ARM, pierwszą zapowiedź z zablokowanym ekranem, utratę słuchawek, alarm, pamięć i baterię bez przerywania GPS. Nie zakładać wariantu RAM. |
| Studio | Parakeet INT8 do szkicu, Piper do lokalnej syntezy. ZONOS3 tylko do eksperymentów i przygotowania nagrań z odsłuchem. | Zweryfikować naturalną mowę za zgodą oraz możliwość odbioru na docelowym CPU. Nie rezerwować ponad 9 GiB na ten syntezator podczas biegu. |

## Metoda i granice porównania

Odczytano [bazę RC XVI](results/baseline.json) z mowa.py, models.sha256 i logów załączonego ZIP. Zachowano oryginalny wynik Parakeet 1,588 s startu, 119–401 ms dekodowania i 776 MiB RSS jako oddzielny pomiar Wicedyrektora. Nie odtwarzano ośmiu starych prób. Poprzedni kod One i narzędzia pochodzą z gałęzi astra-cloud-iii/never-lose-a-run, punkt wyjścia 247ea9dbc1eaa180fa184bd154a9a1b6a9c4ea4b. Klasa Polski jest identyczna z One 1.4.3 65bf4e3e3309e6ba68e909195a30f262e6966ba7, co sprawdza asr.py. Brak zmian aplikacji.

216 różnych tekstów i WAV, 458,38 s audio. Każda z sześciu kategorii zawiera 36 zdań. W trzech kategoriach krytycznych rozłożono po 18 twierdzeń i 18 przeczeń. Głosy Piper Darkman, eSpeak pl i pl+f3, po 72 pliki. Każdy głos ma po 24 nagrania zwykłe, przyspieszone i z szumem Gaussa o docelowym SNR 12 dB. Piper używa skali długości 1 lub 0,79, eSpeak 155 lub 208 słów na minutę. Głosy i warunki mają różne teksty, więc różnicy wyniku nie można przypisać wyłącznie głosowi. Wszystkie warianty ASR dostały jednak te same pliki. Wariant z ciszą dodawał po 0,5 s ciszy na obu końcach. Każde wejście sprawdzano przez SHA-256.

Najniższy łączny WER uzyskał Parakeet bez ciszy. Na samych 72 próbkach Piper wygrał Cohere Nano z WER 5,48% i 57 trafnymi propozycjami. Na dwóch głosach eSpeak jego WER wyniósł 69,03% i 93,55%. To istotny powód, by nie traktować rankingu na syntezie jako prognozy wyników dla konkretnej osoby.

Whisper Tiny INT8 miał 92 ostrzeżenia o ucięciu przy limicie 6 tokenów/s. Dodatkowa próba z 12 tokenami/s zmniejszyła ich liczbę do 19, lecz WER wzrósł z 97,96% do 112,80%. Błędy 800 → 8 m oraz 174 → 104 pozostały. Nie rekomenduję zmiany samego limitu.

WER to suma zamian, opuszczeń i wstawień słów względem liczby słów wzorca po ujednoliceniu wielkości liter, interpunkcji oraz wybranych liczebników i jednostek według interpret.py. Wstawienia mogą podnieść WER powyżej 100%. Pełna zgodność słów i trafność wyodrębnionej propozycji to osobne miary. Utrata „nie” oznacza brak samodzielnego słowa w transkrypcji. Odwrócenie oznacza rozpoznanie przeciwnej etykiety tej samej kategorii przez ograniczoną gramatykę. Zero odwróceń przy licznych odmowach nie dowodzi niezawodności. Wszystkie 1296 odczytów przeszły także przez test routingu z polem action równym null. Nie było podłączonego wykonawcy. Nie przeprowadzano testu faktycznego zapisu czy zatrzymania treningu.

Linux CPU x86_64 AMD EPYC 9V74, limit czterech CPU i 16 GiB. Bez GPU. Vosk PL small 0.22 przez oryginalną klasę One w porcjach po 100 ms. Sherpa 2.0.4 z dwoma wątkami dla Parakeet TDT v3 INT8 oraz Whisper Tiny INT8 pl. Cohere Transcribe 2.0 Nano w PyTorch float32 z językiem pl. Modele lokalne, nowe połączenia sieciowe w procesach rozpoznawania i syntezy zablokowane przez libseccomp. Wagi i zależności przygotowano oddzielnie. Brak zewnętrznego rozpoznawania, prywatnego audio i płatnych API.

Część procesów działała równolegle. Dodatkowy wariant Tiny 12 miał niższy priorytet systemowy. Start obejmuje import bibliotek. p50 i p95 to czasy dekodowania po przygotowaniu PCM. CPU jest sumą czasu procesora dla 216 odczytów, RSS szczytem procesu. Nie należy wnioskować o regresji szybkości względem wcześniejszych ośmiu próbek. Wagi HF są przypięte w ../hear-me/models.json i prepare.sh, dodatkowe sumy w results/assets.sha256. [Sherpa-ONNX](https://github.com/k2-fsa/sherpa-onnx), [Piper Darkman](https://huggingface.co/rhasspy/piper-voices/tree/main/pl/pl_PL/darkman/medium), [Whisper Tiny](https://huggingface.co/csukuangfj/sherpa-onnx-whisper-tiny).

ASTRA CLOUD III — POLISH VOICE • ROUND TWO
