#!/bin/bash
# Podpisanie jest świadomą zgodą na wdrożenie tej wersji.
set -euo pipefail
test "$#" = 3 || { echo "publish.sh ROZPAKOWANA_WERSJA KLUCZ_SSH OCZEKIWANY_SHA";exit 2; }
src=$(realpath "$1")
key=$(realpath "$2")
test -f "$key"
python3 - "$src" "$3" <<'PY'
import sys,json
from pathlib import Path
assert json.loads((Path(sys.argv[1])/'wersja.json').read_text())['sha']==sys.argv[2]
PY
tmp=$(mktemp -d)
python3 "$(dirname "$0")/pack.py" "$src" "$tmp/release.tgz"
cd "$tmp"
ssh-keygen -Y sign -f "$key" -n biegamy-live release.tgz
git init -q -b wydanie/oracle-live
git remote add origin https://github.com/filipjanczak1989-png/biegamy.git
if git ls-remote --exit-code origin refs/heads/wydanie/oracle-live >/dev/null; then
 git fetch --depth=1 origin refs/heads/wydanie/oracle-live
 git update-ref refs/heads/wydanie/oracle-live FETCH_HEAD
 git read-tree HEAD
fi
git add release.tgz release.tgz.sig
git commit -m "Zatwierdzone One LIVE $3"
git push origin HEAD:refs/heads/wydanie/oracle-live
test "$(git rev-parse HEAD)" = "$(git ls-remote origin refs/heads/wydanie/oracle-live | cut -f1)"
echo "Publikacja potwierdzona. Sprawdź /wersja-live na serwerze."
