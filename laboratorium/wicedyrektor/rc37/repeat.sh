#!/bin/bash
# Uruchom w katalogu rc37 w osobnej kopii testowej z Node 24.12.0
set -eu
umask 077
export N=500
repo=$(git rev-parse --show-toplevel)
test "$(git rev-parse HEAD)" = db5785954e252a2d7feb81374f271eba37c54613
(cd ../rc36 && sha256sum -c SHA256SUMS)
dir=$(mktemp -d)
trap 'rm -rf -- "$dir"' EXIT
bash prepare.sh "$dir"
node --no-warnings "$dir/code/run.mjs" reference "$dir/full" > "$dir/ref.log"
cmp reference.csv ../rc36/restart.csv
node --no-warnings restore.mjs "$repo" "$dir"
bash before.sh "$dir"
bash http.sh "$dir"
node check.mjs
