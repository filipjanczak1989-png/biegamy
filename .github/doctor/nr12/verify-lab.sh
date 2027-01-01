#!/bin/bash
# Wykonanie w czystej oddzielnej kopii produktu. Nie uruchamia pełnej próby ponownie.
set -euo pipefail
A=$(cd "$(dirname "$0")" && pwd)
export PYTHONDONTWRITEBYTECODE=1
test "$(git rev-parse HEAD)" = 4a26efa24c374c6832dfd71c248f0777e93240ae
test -z "$(git status --porcelain)"
python3 "$A/verify.py"
python3 "$A/panel-test.py"
