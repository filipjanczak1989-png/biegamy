# Głos i model • decyzja dla Personal Alpha

Sprawdzenie źródeł 28 grudnia 2026 r. według zegara środowiska. Wycena jest symulacją, nie ofertą ani rachunkiem. Brak autoryzacji usług, płatności i zewnętrznego przetwarzania danych użytkowników.

## Wybór architektury

|Wariant|Korzyści|Ograniczenia i decyzja|
|---|---|---|
|Reguły One|Działanie lokalne, wersjonowane propozycje, konkretne liczby, kontrolowane odmowy|Utrzymać jako rdzeń. Sama rozbudowa wzorców nie wystarcza do naturalnego dialogu z wieloma odniesieniami.|
|Mały model na urządzeniu|Prywatność, offline, brak opłaty za wywołanie|Pamięć i bateria, każda wersja wymaga walidacji języka. Badany wariant odpada nawet jako wyłączny klasyfikator.|
|Własny serwer inferencji|Kontrola wersji, jeden model dla wielu klientów|Stała rezerwacja sprzętu, utrzymanie, kolejki i aktualizacje. Koszt wymaga pomiaru jednoczesności.|
|Komercyjne API|Szybkie porównywanie modeli i głosów|Koszt rośnie z użyciem, wymagane umowy, minimalizacja danych i osobna decyzja. Nie aktywowano.|
|Hybryda|Lokalna rozmowa o typowych sprawach, opcjonalny model do rozumienia i redakcji|Rekomendowana. Zachować deterministyczne sprawdzanie objawów przed modelem i po nim, politykę ekranów i dostępów, operacje tylko po potwierdzeniu.|

Model powinien zwracać mały, walidowany opis intencji lub prośbę o doprecyzowanie. Host wiąże sesję, zawodnika, datę, wersję planu i zakres zgód. One liczy i udostępnia tylko wynik niezbędny w danej turze. Model nie wskazuje identyfikatorów, nie wywołuje operacji i nie może modyfikować liczb ani interpretować „tak” jako zgody na zapis. Po zmianie planu narzędzie odmawia starej propozycji. Przy błędzie modelu zostaje lokalny odczyt lub pytanie uściślające. Do następnego eksperymentu potrzebny ukryty zestaw rozmów spoza tej gałęzi, ocena osób polskojęzycznych i porównanie błędów krytycznych. Bez tego nie rekomenduję komercyjnego uruchomienia.

## Eksperyment poza One

[Qwen2.5 0.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) Q4_K_M, [Apache 2.0](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/blob/main/LICENSE), [llama.cpp](https://github.com/ggml-org/llama.cpp) MIT, llama-cpp-python 0.3.38 w /tmp, bez integracji z routerem. Zweryfikowany plik 491 400 032 bajty, SHA256 w model.py. Wczytanie lokalne bez kodu repozytorium modelu. Okno 2048, trzy wątki CPU, limit środowiska cztery CPU i 16 GiB. Szczyt procesu 673 280 KiB. Mediana 0,192 s na krótką klasyfikację, temperaturę ustawiono na 0, limit 10 tokenów. Tylko 1/15 poprawnych kodów w wymaganym formacie, 4/15 przy uznaniu samego pierwszego słowa. Rozpoznany jeden z trzech alarmów. Model skierował zgłoszenie duszności do planu. Wynik dotyczy jednego promptu. Nie jest oceną wszystkich modeli ani pomiarem Windows.

Odtworzenie poza aplikacją przez python human/model.py PLIK_GGUF po.jsonl. Dołączono wynik, bez wag. Dla modelu 7–8B same czterobitowe wagi to co najmniej 3,5–4 GB przed buforami i kontekstem. Zarezerwować stanowisko testowe z 16 GB RAM. Nie obiecywać płynnej pracy na UHD 605. Dla porównania kosztu własnego serwera należy policzyć 730 × stawka godzinowa × liczba replik oraz dyski i obsługę. Przy 100 tys. aktywnych po 20 pytań to średnio 23,15 pytania/s i ok. 1108 tokenów wyjściowych/s bez szczytów. Brak zmierzonej przepustowości GPU dla docelowego modelu, więc nie podaję pozornie pewnej liczby maszyn.

## Głos po polsku

- [Windows](https://support.microsoft.com/en-us/windows/appendix-a-supported-languages-and-voices-4486e345-7730-53da-fcfe-55cc64300f01) udostępnia polskie głosy Adam i Paulina. W pierwszej kolejności sprawdzić Adama. Brak opłaty za turę przy użyciu lokalnej usługi zainstalowanego systemu, bez założenia prawa do redystrybucji. Chrome może zwrócić inny zestaw. CPU, czas startu i jakość na tym komputerze wymagają odsłuchu.
- [Piper](https://github.com/OHF-Voice/piper1-gpl) z [polskim darkman medium](https://huggingface.co/rhasspy/piper-voices/blob/main/pl/pl_PL/darkman/medium/MODEL_CARD) działa lokalnie przez CPU. Próbkowanie 22 050 Hz. Karta wymaga Piper 1.5 lub nowszego i wskazuje CC0 zbioru. Silnik GPL-3.0. Osobno sprawdzić warunki wag i dystrybucji. Zmierzyć rozruch i RAM na docelowych urządzeniach. Nie pakować z aplikacją w ciemno.
- [Polly](https://docs.aws.amazon.com/polly/latest/dg/voicelist.html) ma polskie głosy m.in. Jacek i Jan. Dostępność silnika neuronowego zależy od głosu, nie przypisuję tym dwóm głosom jego jakości. [Azure Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) to druga możliwość dla pl-PL. Obie zależą od sieci, regionu i umowy. Zewnętrzny serwer nie jest częścią tej wersji.
- [Chrome Web Speech](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) wymaga obsługi processLocally, pakietu PL, zgody i czynnego urządzenia. Pierwszy wybór dla obecnego desktopu. Brak automatycznego przełączania do chmury. Na telefonie zachować tekst i ręczny odsłuch do oddzielnego odbioru.
- [whisper.cpp](https://github.com/ggml-org/whisper.cpp) w wariancie wielojęzycznym, nie .en. Tiny 75 MiB i ok. 273 MB RAM, base 142 MiB i ok. 388 MB, small 466 MiB i ok. 852 MB. CPU offline, MIT, sprawdzić też licencję konkretnych wag. Na słabszym komputerze najpierw base i pomiar błędów dat oraz liczb.
- [faster-whisper](https://github.com/SYSTRAN/faster-whisper) MIT, small int8 w porównaniu autora 1477 MB RAM i 102 s na 13 min nagrania na i7-12700K, osiem wątków. whisper.cpp fp32 odpowiednio 1049 MB i 125 s. To przetwarzanie pliku, nie opóźnienie dialogu. Kandydat dla Studio OS lub własnego serwera. 
- [Vosk](https://alphacephei.com/vosk/models) small-pl-0.22, 50 MB pliku, Apache 2.0. Przydatny do krótkich komend na CPU, katalog podaje WER 18,36 na Common Voice i 16,88 na MLS. To nie wynik na mowie Filipa. Wykonać te same nagrania kontrolne na urządzeniu bez zapisywania głosu, porównać tekst, liczby i opóźnienia. 

Nie oceniono naturalności żadnego głosu na podstawie nazwy, nie klonowano osoby. Dla odsłuchu proponuję ślepą ocenę dziesięciu tych samych zdań, w tym 5:20/km, 6 × 800 m, 7,31 km, odmianę imion i krótkie ostrzeżenie. Osobno zmierzyć czas od ostatniego słowa do pierwszego dźwięku.

## Miesiąc używania

Pliki koszty-sredni.csv i koszty-p95.csv zawierają 15 wariantów każdy. Stawki w USD, wynik w PLN. 30 dni, wszyscy aktywni codziennie. Metoda szacowania kontekstu na 1500 turach zawodników wykorzystuje rzeczywisty tekst odpowiedzi z próby, do czterech wcześniejszych par i polecenie klasyfikacji. Tokenizer Qwen dał średnio 236,42 tokenu wejścia i 47,87 wyjścia, 108,54 znaku odpowiedzi. Dodano jawny budżet 300 tokenów na stan i politykę. Dłuższy wariant stosuje 336 + 300, 117 i 273. To obwiednia trzech percentyli, nie zmierzony rachunek p95. Tokenizer, tekst po rozwinięciu skrótów i rozliczenia dostawcy mogą zmienić wynik.

- [Cennik OpenAI](https://developers.openai.com/api/docs/pricing/) w odczycie środowiska, scenariusz standardowego krótkiego kontekstu gpt-6-luna 0,10 i 0,50 USD za milion wejścia i wyjścia. gpt-live-transcribe 0,017 USD/min. To dwie stawki odniesienia, nie potwierdzenie dostępności w regionie ani jakości języka polskiego. Przyjęto 8 sekund mowy na turę, bez płatnej ciszy.
- [Polly Neural](https://aws.amazon.com/polly/pricing/) 16 USD za milion znaków bez darmowych pul. Każda odpowiedź jest czytana. 
- [DigitalOcean Droplets](https://www.digitalocean.com/pricing/droplets) 12 USD/mies. za 2 GiB RAM i 1 vCPU. Założenie planistyczne jednej maszyny API na każde rozpoczęte 500 tys. tur miesięcznie, bez hostowania modelu. Nie testowano takiej pojemności. [Spaces](https://www.digitalocean.com/pricing/spaces-object-storage) 5 USD/mies. z 250 GiB, dodatkowe 0,02 USD/GiB. Szacunek magazynu 4 KiB na turę × dwie kopie przez 30 dni. Nie jest to zalecenie zapisu zdrowia ani nagrań. 
- [NBP](https://api.nbp.pl/api/exchangerates/rates/a/usd/?format=json) tabela 250/A/NBP/2026, 4,1433 PLN/USD. Stałe i skokowe koszty serwera oraz pamięci oddzielono od kosztów STT, TTS i modelu. Pominięto podatki, obsługę, płatności, redundantną bazę, transfer powyżej limitów, wsparcie i koszty innych funkcji One.

Przy 1000 aktywnych 5, 20 i 50 pełnych tur głosowych dziennie daje odpowiednio 2,61 / 10,27 / 25,53 zł miesięcznie na osobę. Przy dłuższych wypowiedziach 4,27 / 16,92 / 42,16 zł. Lokalny głos i sam tekstowy model API to 0,12 / 0,31 / 0,65 zł w scenariuszu średnim. Dla 19–29 zł priorytetem jest lokalny głos, a nieograniczona synteza i transkrypcja w chmurze przy 50 turach dziennie są zbyt ryzykowne. Przed decyzją potrzebny rzeczywisty rozkład czasu mowy oraz koszt całej usługi.
