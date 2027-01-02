#!/bin/bash
# Laboratory only. Run from m3-arm64 with a matching arm64 kernel and modules.
set -euo pipefail
: "${KERNEL:?}" "${MMIO:?}" "${BLK:?}" "${BUSYBOX:?}"
tmp=$(mktemp -d)
container=$(docker create --platform linux/arm64 --network none biegamy-m3:411-lab)
trap 'docker rm "$container" >/dev/null; python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$tmp"' EXIT
root="$tmp/root"
mkdir -p "$root"/{dev,sys,proc,disk,tmp,run,bin,one}
docker export "$container" | tar -xf - --no-same-owner -C "$root/one"
cp "$BUSYBOX" "$root/bin/busybox"
ln -s busybox "$root/bin/sh"
cp "$MMIO" "$root/virtio_mmio.ko"
cp "$BLK" "$root/virtio_blk.ko"
case "${MODE:-writes}" in
  finish|second|phone) cp finisz/init "$root/init"; bash finisz/make-client.sh > "$root/one/app/client.mjs";;
  writes) cp lab/init-writes "$root/init"; cp lab/client.mjs "$root/one/app/";;
  first) cp lab/init "$root/init"; sed "/^const release=/,\$ d" lab/client.mjs >"$root/one/app/client.mjs";;
  *) exit 2;;
esac
extra=()
if [[ ${MODE:-writes} == phone ]]; then
    python3 finisz/telefon.py "$root"
fi
if [[ ${MODE:-writes} == second ]]; then
    python3 finisz/second.py "$root"
    truncate -s 512M "$tmp/extra.img"
    mke2fs -q -t ext4 -F "$tmp/extra.img"
    extra=(-drive if=none,file="$tmp/extra.img",format=raw,id=d2 -device virtio-blk-device,drive=d2)
fi
chmod +x "$root/init" "$root/bin/busybox"
chmod -R a+rX "$root/one"
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -o "$root/race" lab/race.go
(cd "$root";find .|cpio -o -H newc >../initramfs)
truncate -s 512M "$tmp/disk.img"
mke2fs -q -t ext4 -F "$tmp/disk.img"
timeout 700 qemu-system-aarch64 -machine virt -cpu max -smp 2 -m 2048 -no-reboot -nodefaults -display none -serial stdio -net none -kernel "$KERNEL" -initrd "$tmp/initramfs" -drive if=none,file="$tmp/disk.img",format=raw,id=d -device virtio-blk-device,drive=d "${extra[@]}" -append 'console=ttyAMA0 quiet panic=1 random.trust_cpu=on' | tee "$tmp/log"
grep -q '^DONE' "$tmp/log"
