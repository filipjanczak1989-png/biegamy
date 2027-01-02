#!/bin/bash
# Only a newly-created disposable emulator. No systemd, no real server.
set -euo pipefail
tmp=$(mktemp -d)
d=$(docker run -d --platform linux/arm64 --network none --read-only --cap-drop ALL --security-opt no-new-privileges --label com.docker.compose.project=biegamy-m3-lab --label com.docker.compose.service=one --tmpfs /state:rw,noexec,nosuid,nodev,uid=1000,gid=1000,mode=700,size=96m --tmpfs /run/one:rw,noexec,nosuid,nodev,uid=1000,gid=1000,mode=700,size=1m -e ONE_HOST=one.test.ts.net -e ONE_USERS=test -v "${EMU:?}:/emu:ro" --entrypoint /emu biegamy-m3:411-lab /usr/local/bin/node --max-old-space-size=256 --max-semi-space-size=2 --optimize-for-size brama.mjs)
trap 'docker rm -f "$d" >/dev/null; python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmp"' EXIT
for i in $(seq 1 90);do docker logs "$d" 2>&1|grep -q gotowe && break;sleep 1;done
docker logs "$d" 2>&1|grep gotowe
cd zawody
python3 -B - "$d" "$tmp" <<'PY'
import container as c,sys
c.CONF=c.Path(sys.argv[2])
cid=sys.argv[1]
assert c.identity(cid)['State']['Running']
assert c.control('stop',cid)==0
assert c.control('ensure-stopped',cid)==0
assert not c.identity(cid)['State']['Running']
print('STOP + recheck OK, exit 0')
try:c.control('start',cid)
except ValueError: print('Unrestricted profile rejected')
else:raise AssertionError
PY
