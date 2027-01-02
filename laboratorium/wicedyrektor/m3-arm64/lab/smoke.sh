set -eu
d=$(docker run -d --platform linux/arm64 --network none --read-only --cap-drop ALL --security-opt no-new-privileges --tmpfs /state:rw,noexec,nosuid,nodev,uid=1000,gid=1000,mode=700,size=96m --tmpfs /run/one:rw,noexec,nosuid,nodev,uid=1000,gid=1000,mode=700,size=1m -e ONE_HOST=one.test.ts.net -e ONE_USERS=test -v "${EMU:?Podaj bezwzgledna sciezke do statycznego QEMU ARM64}:/emu:ro" -v "$PWD/lab/client.mjs:/test.mjs:ro" --entrypoint /emu biegamy-m3:411-lab /usr/local/bin/node --max-old-space-size=256 --max-semi-space-size=2 --optimize-for-size brama.mjs)
trap 'docker logs "$d"; docker rm -f "$d"' EXIT
for i in $(seq 1 90);do docker logs "$d" 2>&1|grep -q gotowe && break; test "$(docker inspect -f '{{.State.Running}}' "$d")" = true || exit 1;sleep 1;done
docker inspect -f '{{.Config.User}} {{.HostConfig.NetworkMode}} {{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}}' "$d"
if [ "${BROWSER:-0}" = 1 ]; then python3 -B lab/browser.py "$d";exit;fi
docker exec "$d" /emu /usr/local/bin/node /test.mjs
docker exec "$d" /emu /usr/local/bin/node /test.mjs
