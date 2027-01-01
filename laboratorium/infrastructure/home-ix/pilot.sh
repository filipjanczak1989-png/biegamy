#!/bin/bash
set -euo pipefail
umask 077
cd -- "$(dirname -- "$0")"
sha=4a26efa24c374c6832dfd71c248f0777e93240ae
old=37a8c607edd7fa7e181346180ee07abf129f47ae
op(){ /usr/bin/python3 -BEs mc.py "$@"; }
preflight(){
 sha256sum --quiet -c SHA256SUMS
 /usr/bin/python3 -I -c 'import sys,cryptography,PIL.Image;assert sys.version_info>=(3,12)'
 op preflight "$sha"
}
case "${1:-}" in
 preflight) preflight ;;
 first) preflight; op init "$sha"; op check; op start 900; op status ;;
 trial) preflight; op preflight "$old"; op init "$old"; op update "$sha"; op check; op rollback; op check; op update "$sha"; op check; op restore; op status ;;
 init|update) preflight; op "$1" "$sha" ;;
 check|start|status|login|stop|restart|backup|rollback|restore|purge) op "$@" ;;
 *) echo 'first | preflight | init | check | start [10..3600] | status | login | restart | stop | backup | restore | update | rollback | trial | purge DELETE-TEST'; exit 2 ;;
esac
