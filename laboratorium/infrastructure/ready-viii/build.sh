#!/bin/bash
set -euo pipefail
umask 077
here=$(cd "$(dirname "$0")" && pwd)
repo=$(realpath "$1")
sha=$2
dest=$(realpath -m "$3")
x=$(realpath "$4")
a=$(realpath "$5")
[[ $sha =~ ^[0-9a-f]{40}$ && ! -e $dest ]]
test "$(git -C "$repo" rev-parse "$sha^{commit}")" = "$sha"
printf '%s  %s\n' 16143bdaa79716e871d3d9b2f50ce680bca293eba7f0c3fc1d004ed2258fc839 "$x" 1d85dcfd413b46869a6b34072bdb91e429df128bf8c3381d2dbd57b0f29da225 "$a" | sha256sum -c -
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
git -C "$repo" archive "$sha" one css js vendor supabase/migrations supabase/functions/_shared kalendarz.html zawodnik.html logo_transparent.png LICENSES | tar -xf -
"$x" --input-type=module -e 'import {kopiujZaleznosci} from "./one/kopiuj-zaleznosci.mjs"; kopiujZaleznosci(process.argv[1],process.cwd())' "$repo"
"$x" one/przygotuj.mjs
install -m 700 "$x" node-x64
install -m 700 "$a" node-arm64
cp "$here"/{run.mjs,offline.mjs} .
echo "$sha" > RELEASE
test -z "$(find . -type l -print -quit)"
find . -type f ! -name CONTENT.sha256 -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > CONTENT.sha256
mkdir -p "$(dirname "$dest")"
tar czf "$dest.part" .
mv "$dest.part" "$dest"
sha256sum "$dest"
