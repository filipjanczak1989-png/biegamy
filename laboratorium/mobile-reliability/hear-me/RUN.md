# Odtworzenie laboratorium

Linux x86_64, Python 3.12.14, libseccomp.so.2, Node 24, Chromium 156 i Playwright 1.62 (Python oraz pakiet Node widoczny przez require). Pracuj w katalogu hear-me. Przy pełnej próbie potrzebny jest klon z historią, także dla odczytu istniejącego portu Vosk One. Pakiet WAV ma tylko syntetyczny głos eSpeak NG. Żaden skrypt nie wymaga mikrofonu, konta ani klucza API.

## Bez modeli

- Zapisane dane przelicz przez `python3 score.py`. Podsumowanie odczytuje `python3 show.py`.
- Testy RC XIV i zdarzeń API odtwarza `bash replay.sh` w pełnym repozytorium. Uruchomienie zastępuje lokalne logi. Test połączeń dotyczy loopback.
- Odsłuch działa przez `python3 -m http.server 8137 --bind 127.0.0.1` i http://127.0.0.1:8137/demo.html. Zamknij serwer po próbie. Wyczyść dane witryny testowej, aby usunąć lab-fixed-pl-1. Przeglądarkę automatyzuje `python3 demo-test.py`. Test restartu profilu i lokalnych API wykonuje `python3 browser.py`. Używa odrębnego profilu tymczasowego. Serwer dokumentu jest atrapą, WAV i dekodowanie są rzeczywiste. Strona demonstracyjna nie jest instalowalną aplikacją offline.

## Modele

Przygotowanie zależności wykonaj w czystym środowisku testowym. Sprawdź licencje przed dystrybucją. Do pełnej próby zalecane 16 GiB RAM i 20 GB wolnego miejsca, jeden proces modelu naraz. Wagi i kod zewnętrzny nie są częścią wydania. Poniższe pobrania są jawne i opcjonalne. Wybierz potrzebne symbole po fetch.py. Pliki mają przypięte rewizje i sumy w models.json. Fetch sprawdza treść przed użyciem. W tej sesji pobrania przygotowano oddzielnie i wyliczono manifest z użytych plików. Zestaw instalacyjny nie przeszedł ponownego pobrania na czystej maszynie.

```bash
export M="$HOME/hear-lab"
mkdir -p "$M" results
export VOSK_MODEL="$M/vosk-model-small-pl-0.22"
export OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
export PYTHONDONTWRITEBYTECODE=1
python3 -m pip install numpy==2.3.5 scipy==1.18.1 espeakng-loader==0.2.4 vosk==0.3.45 sherpa-onnx==2.0.4 playwright==1.62.0
python3 -m pip install torch==2.10.0 torchaudio==2.10.0 --index-url https://download.pytorch.org/whl/cpu
python3 -m pip install transformers==5.27.1
python3 fetch.py vosk ks co para zo zac
```

Dla gotowego korpusu rozpakuj katalog corpus z archiwum do $M. Alternatywnie `python3 corpus.py` wygeneruje nowy zestaw pod $M/corpus. Nie uruchamiaj go na zamrożonej kopii. Głos pl+f3 może różnić się między uruchomieniami. Kontrola identyczności dotyczy wyłącznie dostarczonych WAV.

```bash
export DATASET="$M/corpus"
HERE="$PWD"
(cd "$DATASET" && sha256sum -c "$HERE/results/corpus.sha256")
bash benchmark.sh vosk one ks co para
python3 score.py >results/scores.json
python3 show.py
python3 interrupt.py
python3 system.py
```

Tryb one wymaga pliku one/glos-lokalny/rozpoznaj.py o sprawdzanym SHA-256 w pełnym repozytorium. Pozostałe modele są niezależne. ASR wymaga PCM16LE 16 kHz mono. Po uruchomieniu proces Python odmawia tworzenia gniazd, connect i io_uring_setup, sprawdza odmowę socket i używa wyłącznie ścieżek lokalnych. Nie jest to odłączenie sieci całego komputera. Używać na Linuxie bez odziedziczonych połączeń.

## ZONOS3-Mini

Dodatkowo pobierz kod do $M. Podczas testu odczytywano tekst bez referencji i bez profilu mówcy. Skrypt tworzy tymczasową konfigurację procesora bez dużego tokenizera audio. Używa oddzielnego dekodera ZAC-1 keep2_plain. Nie nadpisuje wzorcowych komunikatów w clips. Dla testu zwrotnego potrzebne są też dane truth.json w DATASET.

```bash
rev=312d00aad03056da5ae56c1302b5db594b92e711
curl -fL "https://codeload.github.com/huggingface/transformers/tar.gz/$rev" -o "$M/source.tgz"
tar xzf "$M/source.tgz" -C "$M"
git clone https://github.com/Zyphra/ZAC-1 "$M/codec"
git -C "$M/codec" checkout --detach 1e3f95af35c3d1f41a56b54cbefbeec10551063f
bash zo.sh
python3 asr.py ks zonos
```

## Odbiór lokalny

Na testowym Windowsie i M12 oddzielnie zapisać wersję systemu, dostępny RAM, profil, origin, stan processLocally, wynik available przed restartem i po nim, listę lokalnych głosów PL. Nie uznawać samego pobrania za gotowość. Po wyłączeniu sieci uruchomić odsłuch, anulować i ponowić. Zweryfikować utratę audio focus, odłączenie słuchawek, brak miejsca, wyczyszczenie cache, powrót z tła i blokadę wysłania spóźnionych wyników. Odsłuch komunikatu nie może uruchomić mikrofonu. W oddzielnej, świadomie rozpoczętej próbie akustycznej użyć wyłącznie dostarczonych nagrań. Zliczać niezamierzone wysłania bez zapisu mikrofonu. Przerwać przy pierwszej samoczynnej zmianie treningu. Bez automatycznego rozpoznawania przez sieć.


Weryfikacja całej próby po ustawieniu DATASET i odtworzeniu wyników przebiega przez `python3 verify.py`. Tabelę odświeża `python3 metrics.py >METRYKI.md`.

ASTRA CLOUD III — OPERATION HEAR ME — SPEAK TO ME
