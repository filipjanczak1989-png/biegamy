# Odtworzenie RC XVI

## Bez instalacji modeli

Katalog roboczy to laboratorium/mobile-reliability/rc16. Wymagany Python 3.12. Archiwum RC16-PL-216.zip zawiera syntetyczne WAV i wzorce, bez udziału użytkowników. Po rozpakowaniu wskaż podkatalog audio przez zmienną AUDIO. Bez niej verify.py weryfikuje zapisane wyniki bez WAV. Pracuj w kopii katalogu, bo polecenia zapisujące mogą zastąpić poprzednie logi.

```bash
python3 test_text.py
python3 pair_test.py
python3 report.py
python3 test_route.py >results/routing.jsonl
sha256sum -c results/clips.sha256
AUDIO=/sciezka/audio python3 verify.py
```

Dla oryginalnego załącznika Wicedyrektora opcjonalnie wykonaj `python3 baseline.py /sciezka/RC16.zip`. Skrypt odczytuje wybrane logi, literał zdań oraz sumy. Nie wykonuje obcego kodu. Wynik w results/baseline.json. Archiwum użytkownika nie jest rozpowszechniane.

## Ponowne uruchomienie na CPU

Linux x86_64, Python 3.12, libseccomp.so.2, Chromium i Playwright. W pełnym repozytorium wymagane są sąsiedni katalog hear-me i oryginalny one/glos-lokalny/rozpoznaj.py o SHA-256 sprawdzanym przez asr.py. Odtwórz zależności zgodnie z ../hear-me/RUN.md, w tym torch CPU, transformers, Vosk, sherpa-onnx 2.0.4, espeakng-loader. Użyj symboli vosk ks co, a dla Studia także zo zac i kodu z podanych tam rewizji. Oryginalny Parakeet FP32 nie jest tu potrzebny. Wagi nie są dołączone. Skrypt prepare.sh odpowiada osobnym pobraniom wykonanym w laboratorium, bez ponownego testu całej instalacji na pustej maszynie. Sprawdza sumy przed rozpakowaniem. Gdy pliki pod zmiennym adresem HF się zmienią, przerwij próbę i sprawdź wersję.

```bash
export M="$HOME/hear-lab"
export PYTHONPATH="$PWD/../hear-me:${PYTHONPATH:-}"
export VOSK_MODEL="$M/vosk-model-small-pl-0.22"
export OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 OPENBLAS_NUM_THREADS=1
export PYTHONDONTWRITEBYTECODE=1
bash prepare.sh
unzip /sciezka/RC16-PL-216.zip -d "$M/r2"
cmp results/labels.json "$M/r2/audio/labels.json"
export AUDIO="$M/r2/audio"
```

Do odtworzenia identycznych próbek użyj zamrożonego ZIP. Alternatywny `python3 generate.py` generuje nowy materiał w $M/r2/audio. Użyj wtedy innego katalogu M i skopiuj nowy labels.json do results. Synteza może różnić się między uruchomieniami. Procesy modeli nakładają blokadę nowych gniazd przed importem silnika. Test Playwright blokuje ruch strony i podstawia lokalne odpowiedzi. Nie wymaga mikrofonu.

```bash
set -e
python3 run.py ks >results/ks.jsonl
python3 run.py ks pad >results/pad.jsonl
python3 run.py one >results/one.jsonl
python3 run.py co >results/co.jsonl
python3 run.py tiny >results/tiny.jsonl 2>results/tiny.log
python3 run.py tiny limit12 >results/tiny12.jsonl 2>results/tiny12.log
python3 memory.py >results/memory.jsonl
python3 speak.py >results/tts.jsonl
bash studio.sh
python3 readback.py ks >results/back.jsonl
python3 readback.py cache >results/cache.json
python3 play.py >results/player.jsonl
python3 report.py
python3 test_route.py >results/routing.jsonl
python3 verify.py
```

Sekwencyjna powtórka ułatwia porównanie opóźnień. Wyniki tej dostawy pochodzą z częściowo współbieżnych prób. Nie porównuj odtworzonych WAV z sumami pierwotnych komunikatów po nowej syntezie. Wersja ZONOS wymaga osobnego mocnego środowiska, nie uruchamiaj jej na urządzeniu 4 GB.

ASTRA CLOUD III — POLISH VOICE • ROUND TWO
