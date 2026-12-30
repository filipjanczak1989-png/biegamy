#!/bin/bash
# Tylko czysty, odizolowany katalog budowy. Bez operacji na usługach.
set -euo pipefail
sha=9ed3b0cbcf952614b4c6026b0c611b89d56666ab
repo=$(realpath "${1:?lokalne repo z wydaniem One}")
nodearm=$(realpath "${2:?node-v24.12.0-linux-arm64.tar.xz}")
out=$(realpath -m "${3:?nowy plik tar.gz}")
test ! -e "$out"
test "$(node -v)" = v24.12.0
echo "a06d42807fb500f7459e5f3fa6cb431447352826ee6f07e14adfeec58a1b3210  $nodearm" | sha256sum -c -
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cd "$tmp"
git init -q
git fetch -q --depth=1 --no-tags "$repo" "$sha"
git checkout -q --detach "$sha"
test "$(git rev-parse HEAD)" = "$sha"
for pin in 08ee2340aea33b1aa0718655a1f67aa6466e0786 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c; do
  if git -C "$repo" cat-file -e "$pin^{commit}" 2>/dev/null; then git fetch -q --depth=1 --no-tags "$repo" "$pin"; fi
done
node one/instaluj.mjs
test -d one/skan/node_modules/tesseract.js
git diff --exit-code HEAD --
mkdir .node
tar -xJf "$nodearm" --strip-components=1 -C .node node-v24.12.0-linux-arm64/{bin/node,LICENSE}
# Wyłącznie śledzone pliki i jawne składniki z instalacji.
{ git ls-files -z; printf '%s\0' one/next-lokalny one/world/node_modules one/skan/node_modules .node; } |
 tar --null -T - --owner=0 --group=0 --numeric-owner --mode='u+rwX,go+rX,go-w' --mtime=@0 --sort=name --transform="flags=r;s,^,$sha/," -czf "$tmp/out.tar.gz"
(set -C; cat "$tmp/out.tar.gz" > "$out")
sha256sum "$out"
