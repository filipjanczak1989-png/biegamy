set -eu
python3 impact.py
cd "$d/qa"
node --test --test-reporter=spec laboratorium/mobile-reliability/vi/bounds.mjs
