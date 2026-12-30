#!/usr/bin/env bash
# Start in a disposable checkout of vi. No writes to the production tree.
set -eu
. ./refs
voice=${VOICE_SHA:-$voice}
one=${ONE_SHA:-$one}
alive=${ALIVE_SHA:-$alive}
for ref in "$voice" "$one" "$alive" "$rc" "$old"; do
 [[ $ref =~ ^[0-9a-f]{40}$ ]] && test "$(git rev-parse "$ref^{commit}")" = "$ref" || exit 2
done
sha256sum -c frozen.sha256
repo=$(git rev-parse --show-toplevel)
export d=$(mktemp -d)
echo "Temporary workspace $d"
mkdir -p "$d"/{qa,old}
cp -r ../{vi,v,hear,zero-ghost,check145,check146} "$d/"
cd "$d/vi"
mv logs previous
mkdir logs
printf 'voice=%s\none=%s\nalive=%s\n' "$voice" "$one" "$alive" >logs/revisions
for part in qa old;do
 ref=$one
 if [ "$part" = old ];then ref=$old;fi
 git -C "$repo" archive "$ref" one js supabase '*.html' 'icon*.png' |tar xf - -C "$d/$part"
done
git -C "$repo" archive "$rc" laboratorium/wicedyrektor/rc27 |tar xf - -C "$d/qa"
(cd "$d/qa/laboratorium/wicedyrektor/rc27";node order.mjs >"$d/vi/logs/order.log" 2>&1 && cp order.json "$d/vi/logs/rc27.json")
node year.mjs >logs/year.log 2>&1
bash sports.sh calendar >logs/sync.log 2>&1
bash impact.sh >logs/fit.log 2>&1
git clone -q --shared --no-checkout "$repo" "$d/base"
git -C "$d/base" sparse-checkout set wieslaw-lab one js
git -C "$d/base" checkout -q --detach "$voice"
git -C "$repo" archive "$alive" laboratorium/bring-to-life/aliveIII laboratorium/bring-to-life/index.html|tar xf - -C "$d"
node "$d/base/wieslaw-lab/wieslaw-4/pakiet.mjs" "$d/pkg"
node "$d/laboratorium/bring-to-life/aliveIII/build.mjs" "$d/base" "$d/iv"
bash browser.sh
python3 typed.py "$d/iv" >logs/iv-typed.jsonl
python3 combos.py "$d/iv" listen-revoke tts-revoke restart >logs/direct.jsonl
for m in iii iv;do
 python3 multi.py "$d/pkg/wieslaw-lab/wieslaw-4" "$m" "$d/iv" deleteAll >logs/delete-$m.jsonl
 python3 multi.py "$d/pkg/wieslaw-lab/wieslaw-4" "$m" "$d/iv" >logs/multi-$m.jsonl
 python3 multi.py "$d/pkg/wieslaw-lab/wieslaw-4" "$m" "$d/iv" two three five other window offlineRevoke >logs/isolate-$m.jsonl
done
python3 verdict.py
