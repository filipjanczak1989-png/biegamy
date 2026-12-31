#!/bin/sh
set -eu
cd "$(dirname "$0")"
sha=db5785954e252a2d7feb81374f271eba37c54613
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
