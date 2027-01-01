#!/bin/bash
# Wyniki w osobnym katalogu kopii. Bez dotykania archiwum.
set -euo pipefail
export PYTHONDONTWRITEBYTECODE=1
cd "$(dirname "$0")"
: "${SILNIK:?Ścieżka do native-run/wzorzec/silnik.mjs}"
: "${WYROCZNIA:?Ścieżka do fragment.py Astry III}"
node --test os.test.mjs ../podroz.test.mjs ../polaczenia.test.mjs
node historia.mjs
python3 chromium.py
python3 cykl.py
python3 obciazenie.py
python3 granice.py > kontrola.jsonl
python3 "$WYROCZNIA" kontrola.jsonl
python3 offline.py
