set -eu
. ./refs
for n in one int rcbase before;do
 mkdir -p "$d/$n/laboratorium/mobile-reliability/vii"
 git -C ../../.. archive "${!n}" one js supabase '*.html' 'icon*.png'|tar xf - -C "$d/$n"
done
git -C ../../.. archive "$alive" laboratorium/bring-to-life/aliveIII laboratorium/bring-to-life/index.html|tar xf - -C "$d"
git clone -q --shared --no-checkout ../../.. "$d/base"
git -C "$d/base" sparse-checkout set wieslaw-lab one js
git -C "$d/base" checkout -q --detach "$core"
node "$d/laboratorium/bring-to-life/aliveIII/build.mjs" "$d/base" "$d/alive"
git -C "$d/base" checkout -q --detach "$voice"
node "$d/base/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
