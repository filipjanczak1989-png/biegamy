#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmp"' EXIT
mkdir "$tmp/empty"
cp Dockerfile "$tmp"
export PYTHONPATH="$(realpath ../oracle/host)"
PYTHONOPTIMIZE=0 python3 -B - "$tmp" <<'PY'
import sys,live,tarfile,hashlib,shutil
from pathlib import Path
base=Path(sys.argv[1]);live.BASE=base
(base/'releases').mkdir()
arc=Path('../oracle/dostawa/BiegaMy-LIVE-Oracle-411-Wieslaw.tar.gz')
assert hashlib.sha256(arc.read_bytes()).hexdigest()=='0e72196af10c16caa8da4f042f51c39c4a3ccadd7900429274a238764752fb51'
src=base/'start.tgz'
with tarfile.open(arc) as f:src.write_bytes(f.extractfile('Live411-Wieslaw/start.tgz').read())
assert hashlib.sha256(src.read_bytes()).hexdigest()=='67c6540d142dde9307b73e8116c69765f3c85fcd6be45594db72e10df83ce5fa'
app=base/'app';live.unpack(src).rename(app)
host=Path('../oracle/host')
s=(host/'brama.mjs').read_text()
line="server.listen(47313,'127.0.0.1',()=>console.log('One gotowe lokalnie'))"
assert s.count(line)==1
(app/'brama.mjs').write_text(s.replace(line,"server.listen('/run/one/one.sock',()=>console.log('One gotowe lokalnie'))"))
shutil.copyfile(host/'edycja.js',app/'edycja.js')
for p in app.rglob('*'):
 if p.is_file():p.chmod(0o444)
PY
docker build --platform linux/arm64 -t biegamy-m3:411-lab "$tmp"
test "$(docker image inspect biegamy-m3:411-lab -f '{{.Architecture}}')" = arm64
