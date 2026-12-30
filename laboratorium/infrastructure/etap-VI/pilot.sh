#!/bin/bash
# Tylko osobna jednorazowa VM Linux ARM64 z lokalną konsolą.
set -euo pipefail
[[ $# == 1 && ( $1 == proba || $1 == pilot ) && -t 1 && $EUID == 0 ]]
[[ $(uname -m) == aarch64 && $(systemd-detect-virt --vm) != none ]]
[[ $(ls /sys/class/net) == lo ]]
[[ -f /sys/fs/cgroup/cgroup.controllers ]]
base=/opt/one-vi
cd "$base/9ed3b0cbcf952614b4c6026b0c611b89d56666ab"
[[ -x .node/bin/node && -f $base/pilot.mjs ]]
ttl=900
args=()
if [[ $1 == proba ]]; then ttl=25; args=(--probe); fi
exec systemd-run --unit=one-vi --collect --wait --pty --service-type=exec \
  -p "WorkingDirectory=$PWD" -p DynamicUser=yes -p PrivateTmp=no -p UMask=0077 \
  -p RuntimeMaxSec=$ttl -p TimeoutStopSec=5 -p KillMode=control-group \
  -p Restart=no -p OOMPolicy=kill -p CPUQuota=50% -p TasksMax=64 \
  -p MemoryHigh=768M -p MemoryMax=1G -p MemorySwapMax=0 \
  -p ProtectSystem=strict -p ProtectHome=yes -p PrivateDevices=yes \
  -p 'TemporaryFileSystem=/tmp:rw,nosuid,nodev,noexec,size=256M,nr_inodes=8192,mode=1777' \
  -p 'InaccessiblePaths=/var/tmp /dev/shm' -p NoNewPrivileges=yes \
  -p 'RestrictAddressFamilies=AF_INET AF_INET6' -p LimitCORE=0 \
  -p ProtectControlGroups=yes -p ProtectKernelTunables=yes \
  "$PWD/.node/bin/node" "$base/pilot.mjs" "${args[@]}"
