#!/bin/bash
# Build the operator kit outside Git. Do not sign with the LIVE operator key.
set -euo pipefail
cd "$(dirname "$0")"
out=$(realpath "${1:?katalog wyjściowy}")
work=$(mktemp -d)
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$work"' EXIT
id=$(docker image inspect biegamy-m3:411-finisz-1 --format '{{.Id}}')
test "$id" = sha256:573b0f52659cf045d309cad8d95054346f1ea70c8f7338af3059f7c399284ac4
test "$(docker image inspect biegamy-m3:411-finisz-1 --format '{{.Architecture}}')" = arm64
d=$work/M3-Finisz
mkdir "$d"
cp -r ../zawody "$d/"
cp README.md "$d/"
sed 's/411-lab/411-finisz-1/g' ../compose.yaml >"$d/compose.yaml"
sed -i "s/^IMAGE = .*/IMAGE = '$id'/" "$d/zawody/container.py"
sed -i 's/411-lab/411-finisz-1/g' "$d/zawody/stop-lab.sh"
sed -i 's@z ../evidence/image.sha256@z pliku image.tar w paczce M3-Finisz@' "$d/zawody/README.md"
echo "$id" >"$d/IMAGE_ID"
docker save -o "$d/image.tar" biegamy-m3:411-finisz-1
(cd "$d";find . -type f ! -name SHA256SUMS -print0|sort -z|xargs -0 sha256sum > SHA256SUMS)
tar -C "$work" -czf "$out/BiegaMy-M3-Finisz-411.tar.gz" M3-Finisz
