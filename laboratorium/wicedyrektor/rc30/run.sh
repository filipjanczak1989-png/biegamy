#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
old=$(realpath "${1:?Podaj ścieżkę bezwzględną do 1.4.5}")
test "$(git -C "$old" rev-parse HEAD)" = 9ed3b0cbcf952614b4c6026b0c611b89d56666ab
test "$(git -C ../../../ rev-parse HEAD:one)" = 9e0fceea7649d00356af88eac2a8036d07d7fc2e
root=$(mktemp -d)
trap 'rm -rf -- "$root"' EXIT
mkdir "$root/a"
node stage.mjs "$old" "$root/a" seed | tee seed.log
cp -r "$root/a" "$root/b"
node stage.mjs ../../../ "$root/a" phones | tee phones.log
sh transfer.sh "$root/b" "$old" | tee transfer.log
node stage.mjs ../../../ "$root/b" archive | tee archive.log
python offline.py | tee offline.log
python verify.py
