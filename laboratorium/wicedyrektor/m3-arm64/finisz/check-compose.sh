#!/bin/bash
# Create only, no start. Use throwaway directories, unique project, no host service changes.
set -euo pipefail
tmp=$(mktemp -d)
mkdir "$tmp/data" "$tmp/socket"
export ONE_STATE="$tmp/data" ONE_SOCKET="$tmp/socket" ONE_DEVICE=/dev/vda ONE_HOST=one.test.ts.net ONE_USERS=test
project="finisz-$(basename "$tmp" | tr '[:upper:].' '[:lower:]-')"
compose=(docker compose -p "$project" -f compose.yaml -f finisz/limit.yaml)
"${compose[@]}" config -q
"${compose[@]}" create one
id=$("${compose[@]}" ps -aq one)
test -n "$id"
trap 'docker rm "$id" >/dev/null; rmdir "$tmp/data" "$tmp/socket" "$tmp"' EXIT
docker inspect "$id" | python3 -c '
import json,sys
d=json.load(sys.stdin)[0]
h=d["HostConfig"]
assert d["State"]["Status"]=="created"
for key,want in {"CpuPeriod":10000,"CpuQuota":5000,"CpusetCpus":"1","CpuShares":238,"NanoCpus":0,"Memory":536870912,"NetworkMode":"none","ReadonlyRootfs":True}.items():
    assert h[key]==want,(key,h[key])
    print(key,want)
'
