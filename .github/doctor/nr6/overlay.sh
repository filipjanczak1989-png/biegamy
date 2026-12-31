set -eu
A=$(dirname "$(realpath "$0")")
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
sha=$(git rev-parse HEAD)
git archive "$sha" one/panel.mjs one/widok.mjs one/widok-bol.mjs one/wpis-biegu.mjs|tar x -C "$dir"
(cd "$dir";git apply "$A/../nr5/XXV-01.patch")
NR5_OVERLAY="$dir" python3 -B "$A/active.py" "$sha"
