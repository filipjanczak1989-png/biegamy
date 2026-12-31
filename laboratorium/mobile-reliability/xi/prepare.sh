set -eu
top=$(git rev-parse --show-toplevel)
rev=${1:-37a8c607edd7fa7e181346180ee07abf129f47ae}
test "$(git rev-parse "$rev^{commit}")" = "$rev"
mkdir "$d/qa"
git -C "$top" archive "$rev" zawodnik.html one js supabase ':!one/world' ':!one/skan' |tar xf - -C "$d/qa"
git -C "$top" archive "$rev" "one/world/*.mjs" "one/skan/*.mjs" |tar xf - -C "$d/qa"
python3 assets.py "$d/qa" "$rev"
echo "$rev" >"$d/qa/BASE"
git show 802c4da9:one/sport-science/dostawa-odznaki/03-przestawiony-zegar.patch >"$d/03.patch"
mkdir -p "$d/qa/laboratorium/mobile-reliability/v"
(cd ../v;python3 fit.py "$d/qa")
python3 ../viii/correct.py
