#!/usr/bin/env bash
# Uruchom w pełnym repozytorium. Katalog wyników musi być nowy. Wymaga narzędzi bramki One.
set -eu
qa=$(cd "$(dirname "$0")" && pwd)
sha=$1
[[ "$sha" =~ ^[0-9a-f]{40}$ ]]
mkdir "$2"
d=$(realpath "$2")
git fetch --no-tags origin refs/heads/codex/one-grand-convergence-ii
git worktree add --detach "$d/kod" "$sha"
cd "$d/kod"
test "$(git rev-parse HEAD)" = "$sha"
git status --porcelain >"$d/przed"
test ! -s "$d/przed"
export TZ=Europe/Warsaw PYTHONDONTWRITEBYTECODE=1
node one/instaluj.mjs >"$d/instalacja" 2>&1
rc=0
run() {
 local name=$1
 shift
 local result=0
 "$@" >"$d/$name" 2>&1 || result=$?
 echo "$sha $name $result" | tee -a "$d/wyniki"
 if (( result )); then rc=1; fi
}
for script in cisza powrot czas suma decyzja egzamin dowod; do
 run "$script" node "$qa/$script.mjs"
done
run odbior node one/convergence/kandydat.mjs --logi "$d/bramka"
export GI_OUT="$d"
run tap python3 "$qa/jezioro.py" 123 tap
run trasa python3 one/world/qa/dluga.py 15 "$d/probki.json"
git status --porcelain >"$d/po"
test ! -s "$d/po"
echo "Sprawdź ręcznie klasyfikację egzaminu, wersję narzędzia dowodowego i logi. Kody procesów nie stanowią werdyktu."
exit "$rc"
