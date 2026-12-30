#!/bin/bash
# Uruchamia wyłącznie gościa TCG z initramfs. Bez dysku hosta, sieci i KVM.
set -euo pipefail
cd "$(dirname "$0")"
d=$(mktemp -d)
trap 'rm -rf -- "$d"' EXIT
mkdir -p "$d"/{bin,proc,sys,dev,tmp,data,logs,cg}
cp "${BUSYBOX:-/usr/bin/busybox}" "$d/bin/busybox"
ln -s busybox "$d/bin/sh"
cp init.vm "$d/init"
chmod 755 "$d/init"
gcc -static -O1 -o "$d/probe" probe.c -lsqlite3 -lm -ldl -lpthread
(cd "$d"; find . -print0 | cpio --null -o -H newc 2>/dev/null | gzip -1) >"$d.gz"
mv "$d.gz" "$d/root.gz"
opts=()
if [[ -n ${BIOS:-} ]]; then opts=(-bios "$BIOS" -L "$ROMS"); fi
timeout 90 qemu-system-x86_64 -accel tcg -m 256 -smp 1 -nodefaults -display none -nic none -serial stdio -no-reboot "${opts[@]}" -kernel "${KERNEL:?bzImage}" -initrd "$d/root.gz" -append 'console=ttyS0 quiet panic=1 mc_lab=1' | tee "$d/log"
grep -q 'PASS VM COMPLETE' "$d/log"
