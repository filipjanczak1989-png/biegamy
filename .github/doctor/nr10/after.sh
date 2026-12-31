#!/usr/bin/env bash
# From the clean detached product. Dependencies must already be prepared.
set -euo pipefail
tool=$(cd "$(dirname "$0")" && pwd)
sha=${1:?Podaj pełny SHA 1.4.7}
out=${2:?Podaj nowy katalog wyników}
[[ "$sha" =~ ^[0-9a-f]{40}$ && ! -e "$out" && "$(git rev-parse HEAD)" == "$sha" ]]
export PYTHONDONTWRITEBYTECODE=1 BM_FILM=0 TZ=Europe/Warsaw
# Check the nomination before creating any historical checkout.
python3 -B - "$tool" "$sha" <<'PY'
import sys
sys.path.insert(0,sys.argv[1]+'/../nr9')
from collect import proof
assert __debug__
print(proof('after',sys.argv[2]))
PY
base=$(mktemp -d)
printf 'Kopie porównawcze w %s\n' "$base"
versions=()
while IFS= read -r s || [[ -n "$s" ]]; do
  [[ "$s" =~ ^[0-9a-f]{40}$ ]]
  git worktree add --quiet --detach "$base/$s" "$s"
  versions+=("$base/$s")
done < "$tool/../nr8/versions.txt"
export NR10_PREVIOUS=$(IFS=:; echo "${versions[*]}")
export NR10_140=${versions[4]} NR10_145=${versions[10]}
python3 -B "$tool/run.py" "$sha" "$out"
