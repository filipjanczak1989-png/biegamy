set -eu
top=$(git rev-parse --show-toplevel)
a=19cf55e4c40194fb0d2b53ef02099c2de3899b62
v=2c5dc664e187fc168dc44f53ad2b4cbfaf757658
base=${base:-$d/latest}
if ! test -d "$base"; then
 git -C "$top" worktree add --detach --no-checkout "$base" "$v"
 git -C "$base" sparse-checkout set wieslaw-lab one js
 git -C "$base" checkout --detach "$v"
fi
test "$(git -C "$base" rev-parse HEAD)" = "$v"
test -z "$(git -C "$base" status --porcelain)"
git -C "$top" archive "$a" laboratorium/bring-to-life/real-vii laboratorium/bring-to-life/index.html|tar xf - -C "$d"
ui="$d/laboratorium/bring-to-life/real-vii"
grep -Fx "export const release='$v'" "$ui/versions.mjs"
node "$ui/build.mjs" "$base" "$d/vi-alive"
node "$base/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
