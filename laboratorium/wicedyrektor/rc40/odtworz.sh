#!/usr/bin/env bash
# Z katalogu rc40 w klonie z pełnym dostępem do obiektów Git.
set -euo pipefail
sha=4a26efa24c374c6832dfd71c248f0777e93240ae
test "$(node -v)" = v24.12.0
here=$PWD
out=$(mktemp -d)
echo "Próba i logi w $out"
git worktree add --detach "$out/repo" "$sha"
cd "$out/repo"
node one/instaluj.mjs
unset BM_BEZ_WIESLAWA BM_WIESLAW N DEBUG SMALL
for pair in 36:fa2f13ff27c2c1a253eb92f9d82c8872c3e364f6 38:9e74b2d7532c7556b062d07efeb7455a4d7b8338 39:d22b940cba0f575e39f5580842fa62ce21ddaa62; do
 ref=${pair#*:}
 git cat-file -e "$ref^{commit}" 2>/dev/null || git fetch --no-tags origin "$ref"
 git archive "$ref" "laboratorium/wicedyrektor/rc${pair%:*}" | tar x
done
mkdir -p laboratorium/wicedyrektor/rc40
cp "$here"/{bez,direct,month147}.mjs laboratorium/wicedyrektor/rc40/
node --no-warnings --test one/{niezalezne-one,swiadek-planow,jeden-bieg}.test.mjs > "$out/one.log" 2>&1
cd laboratorium/wicedyrektor
for p in rc36/{run,lock,watch} rc38/{month,sent,guard,boundary,expiry} rc39/{loop,clock,safety} rc40/{bez,month147,direct}; do
 status=0
 (cd "${p%/*}" && node --no-warnings "${p#*/}.mjs") > "$out/${p#*/}.log" 2>&1 || status=$?
 echo "$p $status" | tee -a "$out/results"
done
cp rc36/{restart,kopia}.csv "$out/"
python3 "$here/sprawdz.py" "$out"
