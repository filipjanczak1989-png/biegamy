set -eu
dest=$PWD/logs
voice=3279b02d19feefb3417751a7297e0fc08b872757
for phase in frozen adapted;do
 work="$d/$phase"
 mkdir -p "$work" "$dest/$phase"
 git -C ../../.. archive 9116ad77863dbddd9fc3d341391e49d2e9fd5729 laboratorium/mobile-reliability/check146/iv |tar xf - -C "$work"
 q=$work/laboratorium/mobile-reliability/check146/iv
 if [ "$phase" = adapted ];then
 sed -i 's/if(lost&&!first&&calls.length&&!finished)/if(lost\&\&!first\&\&!finished)/' "$q/race.mjs"
 diff -u ../check146/iv/race.mjs "$q/race.mjs" >"$dest/adapter.diff" || test $? = 1
 fi
 export GIT_DIR=$(git -C ../../.. rev-parse --absolute-git-dir)
 for mode in ui voice;do
 (flag=;[ "$mode" != voice ] || flag=--voice;code=0;python3 "$q/iii/check.py" "$voice" $flag >"$dest/$phase/$mode.txt" 2>&1 || code=$?;echo exit=$code >>"$dest/$phase/$mode.txt") &
 done
 wait
 unset GIT_DIR
 cp "$q"/iii/logs/3279*.log "$dest/$phase/"
done
