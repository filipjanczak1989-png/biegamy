set -eu
top=$(git rev-parse --show-toplevel)
for pair in stock latest; do
 rev=1106241dba1abaae9c9e369143dc29b7fe3f0d0b
 if [ "$pair" = latest ];then rev=3279b02d19feefb3417751a7297e0fc08b872757;fi
 git -C "$top" worktree add --detach --no-checkout "$d/$pair" "$rev"
 git -C "$d/$pair" sparse-checkout set wieslaw-lab one js
 git -C "$d/$pair" checkout --detach "$rev"
done
git -C "$top" archive 6c82db5910b0697935f8be4b2db268a401e06529 laboratorium/bring-to-life/aliveIII laboratorium/bring-to-life/index.html|tar xf - -C "$d"
node "$d/latest/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
node "$d/laboratorium/bring-to-life/aliveIII/build.mjs" "$d/stock" "$d/vi-alive"
