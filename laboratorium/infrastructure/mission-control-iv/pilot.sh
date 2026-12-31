#!/bin/bash
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
unit=one-mc4.service
label=One-MC4-disposable
case ${1:-} in
 status|stop)
   [[ $(systemctl show -p Description --value "$unit") == "$label" ]] || { echo 'Brak rozpoznanej sesji'; exit 1; }
   if [[ $1 == stop ]]; then systemctl stop "$unit"
   else systemctl show "$unit" -p ActiveState -p SubState -p MemorySwapMax -p TasksMax -p TasksCurrent -p MemoryCurrent -p MemoryPeak -p CPUUsageNSec -p CPUQuotaPerSecUSec -p MemoryMax -p RuntimeMaxUSec -p Result; fi
   exit ;;
 verify|check|start) ;;
 *) echo 'pilot.sh verify | check | start | status | stop'; exit 2 ;;
esac
sha256sum -c <<'HASH'
bb4718f7308b15e031a202613a32978141bd4c0a7ef5dc9206610a512cbb3f14  one.tar.gz
16143bdaa79716e871d3d9b2f50ce680bca293eba7f0c3fc1d004ed2258fc839  node-x64
HASH
[[ $1 != verify ]] || exit 0
[[ $EUID == 0 && -t 1 && -t 0 && -z ${SSH_CONNECTION:-} ]]
systemd-detect-virt --vm
[[ $(ls /sys/class/net) == lo && -f /sys/fs/cgroup/cgroup.controllers ]]
[[ $(systemctl show "$unit" -p LoadState --value) == not-found ]]
[[ $(id -u nobody) == 65534 ]]
base=$(mktemp -d /opt/one-mc4.XXXXXXXX)
trap '[[ $base =~ ^/opt/one-mc4\.[[:alnum:]]{8}$ ]] && rm -rf --one-file-system -- "$base"' EXIT
tar --no-same-owner -xzf one.tar.gz -C "$base"
install -m 644 pilot.mjs "$base/pilot.mjs"
cd "$base/9ed3b0cbcf952614b4c6026b0c611b89d56666ab"
case $(uname -m) in
 x86_64) install -m 755 "$OLDPWD/node-x64" "$base/node" ;;
 aarch64) install -m 755 .node/bin/node "$base/node" ;;
 *) exit 2 ;;
esac
chmod -R a+rX,go-w "$base"
ttl=900
args=()
if [[ $1 == check ]]; then ttl=180; args=(--probe); fi
systemd-run --unit="$unit" --description="$label" --collect --wait --pty --service-type=exec \
  -p "WorkingDirectory=$PWD" -p User=nobody -p PrivateTmp=no -p UMask=0077 \
  -p RuntimeMaxSec=$ttl -p TimeoutStopSec=5 -p KillMode=control-group \
  -p Restart=no -p OOMPolicy=kill -p CPUQuota=50% -p TasksMax=64 \
  -p MemoryHigh=768M -p MemoryMax=1G -p MemorySwapMax=0 \
  -p ProtectSystem=strict -p ProtectHome=yes -p PrivateDevices=yes \
  -p 'TemporaryFileSystem=/tmp:rw,nosuid,nodev,noexec,size=256M,nr_inodes=8192,mode=1777' \
  -p 'InaccessiblePaths=/var/tmp /dev/shm' -p NoNewPrivileges=yes \
  -p 'RestrictAddressFamilies=AF_INET AF_INET6 AF_NETLINK' -p LimitCORE=0 -p LimitFSIZE=64M \
  -p ProtectControlGroups=yes -p ProtectKernelTunables=yes \
  "$base/node" --no-warnings "$base/pilot.mjs" "${args[@]}"
