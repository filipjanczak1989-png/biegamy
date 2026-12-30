#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha=9ed3b0cbcf952614b4c6026b0c611b89d56666ab
test "$(git -C ../RC19-src rev-parse HEAD)" = "$sha"
test -z "$(git -C ../RC19-src status --porcelain)"
dir=$(mktemp -d "$PWD/powtorka.XXXXXX")
echo "$dir"
failed=0
for s in lista kontrola szukanie sesje warsztat progi; do
 (cd "$dir" && node "../$s.mjs") >"$dir/$s.log" 2>&1 || failed=1
 grep -E '^ℹ (tests|pass|fail)' "$dir/$s.log" || true
done
exit "$failed"
