#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
work=$(mktemp -d)
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$work"' EXIT
base=9fae89963b229148c2e80fcbbcb70407a3316051
patch=4ea4f9fa8c3a201d6b70e28d80210d0bf359fd05
for f in release.tgz release.tgz.sig; do git show "$base:$f" >"$work/$f";done
echo "67c6540d142dde9307b73e8116c69765f3c85fcd6be45594db72e10df83ce5fa  $work/release.tgz" | sha256sum -c
awk 'NR==1 {print "wydanie",$1,$2}' ../../oracle/start-28.pub >"$work/allowed"
ssh-keygen -Y verify -f "$work/allowed" -I wydanie -n biegamy-live -s "$work/release.tgz.sig" <"$work/release.tgz"
mkdir "$work/release"
tar xzf "$work/release.tgz" -C "$work/release"
git -C ../../../.. diff "$patch^" "$patch" -- one/widok-fit.mjs one/widok-przebiegu.mjs one/sport-science/panel-biegu.mjs | (cd "$work/release";git apply -)
PYTHONPATH=../../oracle/host python3 -B - "$work" "$patch" "$base" <<'PY'
from pathlib import Path
import live,json,sys,shutil
root=Path(sys.argv[1])
d=root/'release'
r=live.validate(d)
live.check(r['sha']=='c93432821928fc604b80aa902c8b082ca67629ef' and r['sequence']==28,'base')
r.update(m3Variant='411-finisz-1',m3Patch=sys.argv[2],m3ChannelBase=sys.argv[3])
(d/'release.json').write_text(json.dumps(r)+'\n')
live.validate(d)
for x in ['one/widok-fit.mjs','one/widok-przebiegu.mjs','one/sport-science/panel-biegu.mjs','release.json']:
    dest=root/'build/app'/x
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(d/x,dest)
    dest.chmod(0o444)
PY
test "$(docker image inspect biegamy-m3:411-lab -f '{{.Id}}')" = sha256:aeadd56d66e2955d4216d0caf00ec1c55f5dc5a6683aa186fbfdf70e46ecae5f
chmod -R a+rX "$work/build/app"
printf 'FROM biegamy-m3:411-lab\nCOPY app/one/widok-fit.mjs app/one/widok-przebiegu.mjs /app/one/\nCOPY app/one/sport-science/panel-biegu.mjs /app/one/sport-science/\nCOPY app/release.json /app/\n' >"$work/build/Dockerfile"
docker build --no-cache --platform linux/arm64 -t biegamy-m3:411-finisz-1 "$work/build"
docker image inspect biegamy-m3:411-finisz-1 -f '{{.Id}} {{.Architecture}}'
