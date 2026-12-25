set -eu
d=$(realpath ../gi/logs)
for i in 1 2 3; do
 node --test --test-name-pattern='druga lokalizacja i świadek' one/hosting-kopie.test.mjs >"$d/kopia-$i" 2>&1 || echo "błąd $i"
done
BM_ZYWE_TERAZ=1798221600000 BM_ZYWE_POKAZ=1 node --import ../gi/konflikty.mjs one/zywe/zbuduj.mjs "$(mktemp -d)" >"$d/konflikty" 2>&1
