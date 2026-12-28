# Dla Klaudiusza II • rozmowa Personal Alpha na Windows

## Warunki odbioru z 28.12.2026

Wspólne One 6dc69308bc083f9a7c6237d6fa47b196776a35fe, lokalny adapter Centrum 4c3b49a1252d24f5523942f81e82a40866d8d54c. Nie zastępować mowa.mjs dawną gałęzią. Nie modyfikowano źródeł silnika. W oknie aplikacyjnym Chrome uruchamiał się adapter mobilny. Na komputerze Centrum otwiera zwykłe okno. Należy zachować rozdzielenie prywatnego komputera i stanowisk publicznych.

Relacja użytkownika potwierdza tekst widoczny podczas mówienia i brak słyszalnej odpowiedzi. Brak przypisanego do tej próby wyniku końcowego STT, żądania, odpowiedzi i startu syntezy. W mowa.mjs przy kompaktowym mikrofonie warunek !kompakt wcześniej pozostawiał auto.checked wyłączone, a !auto.checked po odpowiedzi przerywało odczyt. To niezależna możliwa przyczyna. Druga możliwość to brak końcowej transkrypcji.

## Kontrakt

* Istniejące zamontuj, AbortSignal, jeden mikrofon, jedno pole, jedna kontrolka automatycznego odczytu. Centrum przenosi oryginalną kontrolkę i przycisk testowy przed formularz. Włącza odczyt przy świadomym kliknięciu aktywnego mikrofonu, respektuje ręczne wyciszenie. Nie montuje drugiego silnika. Docelowo przenieść regułę do źródła widoku przed wycofaniem adaptera. Zmiana tekstu etykiet lub struktury .cz-pisz i .wi-audio wymaga testu integracji.
* Rozpoznawanie musi działać lokalnie. Zakaz automatycznego przejścia do chmury. Wynik częściowy zachować do korekty. Po zakończeniu bez isFinal niczego nie wysyłać. Rozdzielić „Zakończ wypowiedź” (stop z oczekiwaniem na wynik) i „Anuluj” (abort). Odczyt dopiero po zwolnieniu wejścia. Nie ponawiać samoczynnie. Operacje zapisu wymagają potwierdzenia w interfejsie.
* stanProby() zwraca jedynie czas, kody i czasy zdarzeń. Obserwować zgoda → mikrofon → sygnal → start → audio → mowa → fragment → transkrypcja → koniec → zwolniono → klik → pytanie → odpowiedz → synteza. Brak fragmentu nie wyklucza wyniku końcowego. Pytanie i odpowiedź to obserwacje DOM, nie dowód kodu HTTP. Odsłuch potwierdza człowiek. Nie przekazywać surowego tekstu, dźwięku, tokenów ani etykiet urządzeń.
* Próba one/delivery/proba-glosu-alpha.mjs przy BM_PROBA_GLOSU=syntetyczna w zamkniętym profilu testowym. W prawdziwym One zastąpiono wejście, STT i wywołanie speak. Przypadek fragmentu bez wysłania, podwójne onend z jednym wysłaniem, odpowiedź tekstowa i start atrapowej syntezy, wyciszenie i brak kolejnej syntezy. Wyniki odpowiednio 62/662/676 ms i 47/275/brak od kliknięcia. Czasy tej próby nie mierzą akustyki.
* Osobny przypadek silnika — konto prowadzące siebie pyta o plan, przesunięcie na sobotę i wynikowy tydzień. Odesłanie do trenera i wyświetlenie starego planu bez podglądu zmiany. Sprawdzić regułę roli. Nie omijać uprawnień.

## Próby syntetyczne

Źródło Microsoft Paulina Desktop, pięć krótkich pytań. Windows, Pentium Silver N5030, 4 GB RAM. Vosk 0.3.45 i polski model small-pl-0.22 Apache 2.0 z https://alphacephei.com/vosk/models. Archiwum 52979372 B, MD5 publikowany w model-list.json 91cbbd6231320467da672be31827b6ac, SHA-256 lokalny c4cd16498ea544f446f9e9a55cbd602b71cfe5a2b6f2b0834d81e1b6fce15f0d. Sprawdzono ZIP, MD5 służy wyłącznie kontroli zgodności z katalogiem producenta. Środowisko vosk-pl, nie włączać w One bez odbioru.

Vosk 15/15 z tekstem, 3/15 dokładnych, WER 16,7%, np. „Wiesiek” → „wiecie”. Ładowanie 26,45 s, mediana 2,40 s na gotowe audio, maksimum 15,43 s, proces CPU 37,44 s przez 67,32 s, szczyt pamięci roboczej około 218 MiB. Pomiar podczas pracy Janusza. Próba odtwarzalna proba-vosk.ps1.

Chrome, rzeczywiste API pl-PL processLocally, start(track), wirtualne urządzenie i syntetyczny Web Audio w profilu One. Wariant stop po 1,1 s od końca audio — 2/5 wyników końcowych w 4,54 i 4,57 s od startu z uwzględnieniem odtwarzania i czasu ciszy. Seria bez stop z dłuższym rozbiegiem — 6/15 z fragmentem, 0/15 końcowych do limitu 10,5 s. Zakończenie źródła Web Audio może różnić się od ciszy na fizycznym wejściu. Chrome 10 procesów, 371–396 MiB pamięci prywatnej w dwóch odczytach, przyrost czasu CPU 167 s w 139 s. Zakres obejmuje całe One w Chrome. Nie porównywać tych miar bezpośrednio z pojedynczym procesem wsadowym Vosk. Nie oceniono WER Chrome ani długiej rozmowy człowieka.

ASTRA LOKALNA • FINALLY MAKE IT WORK II • One 6dc69308 • Centrum 4c3b49a1 • stan częściowy • następny krok to próba końcowej transkrypcji i odsłuchu.
