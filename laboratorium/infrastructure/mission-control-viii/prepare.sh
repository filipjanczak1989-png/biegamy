#!/bin/bash
set -eu
umask 077
app=$(realpath "$1")
lab=$(realpath "$2")
test "$(git -C "$app" rev-parse HEAD)" = db5785954e252a2d7feb81374f271eba37c54613
mkdir "$lab/rc36" "$lab/rc37"
git -C "$app" archive fa2f13ff27c2c1a253eb92f9d82c8872c3e364f6:laboratorium/wicedyrektor/rc36 | tar xf - -C "$lab/rc36"
git -C "$app" archive ecdee87b4f9668e9adca71c3ccd09c204c04e480:laboratorium/wicedyrektor/rc37 | tar xf - -C "$lab/rc37"
cd "$lab/rc37"
sha256sum -c SHA256SUMS
status=0
node check.mjs >"$lab/check.log" || status=$?
test "$status" = 1 && grep -q 'BLOCK' "$lab/check.log" || exit 1
export N=500
sed 's|$(realpath ../../../one)|'"$app"'/one|' prepare.sh > "$lab/setup.sh"
bash "$lab/setup.sh" "$lab"
sha256sum -c SHA256SUMS
