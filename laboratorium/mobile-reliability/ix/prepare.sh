set -eu
top=$(git rev-parse --show-toplevel)
v=2c5dc664e187fc168dc44f53ad2b4cbfaf757658
git -C "$top" worktree add --detach --no-checkout "$d/latest" "$v"
git -C "$d/latest" sparse-checkout set wieslaw-lab one js
git -C "$d/latest" checkout --detach "$v"
node "$d/latest/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
git -C "$top" archive 7dbd90f7a44ff567b44f9306533364ab5366d11e laboratorium/bring-to-life/real-vi laboratorium/bring-to-life/index.html|tar xf - -C "$d"
cd "$d/laboratorium/bring-to-life/real-vi"
sed -i "s/3279b02d19feefb3417751a7297e0fc08b872757/$v/" versions.mjs
sed -i 's/portySportsBrain2/portySportsBrain3/g;s/most2.mjs/most3.mjs/g' server.mjs
sed -i "s|'sports-brain-2/MANIFEST.json'|'sports-brain-3/MANIFEST.json','sports-brain-2/MANIFEST.json'|" build.mjs
node build.mjs "$d/latest" "$d/vi-alive"
