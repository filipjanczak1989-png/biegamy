set -eu
A=$(dirname "$(realpath "$0")")
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
git archive "$1" one/panel.mjs one/widok.mjs one/widok-bol.mjs one/wpis-biegu.mjs | tar -x -C "$dir"
(cd "$dir" && git apply "$A/XXV-01.patch")
NR5_OVERLAY="$dir" python3 -B "$A/ui.py" "$1" "$2" "${@:3}"
NR5_OVERLAY="$dir" python3 -B "$A/typing_probe.py" "$1" >"$2/typing.log"
