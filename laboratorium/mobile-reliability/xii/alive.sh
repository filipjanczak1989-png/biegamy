set -eu
top=$(git rev-parse --show-toplevel)
a=a31e5294771d3879dc111ffb64cc6667769af54c
v=2c5dc664e187fc168dc44f53ad2b4cbfaf757658
git -C "$top" archive "$a" laboratorium/bring-to-life/real-viii laboratorium/bring-to-life/index.html|tar xf - -C "$d"
ui="$d/laboratorium/bring-to-life/real-viii"
grep -Fx "export const release='$v'" "$ui/versions.mjs"
mkdir -p "$ui/core"
git -C "$top" archive "$v" 'wieslaw-lab/*.mjs' 'wieslaw-lab/*.js' 'wieslaw-lab/*.json' 'wieslaw-lab/*.html' 'wieslaw-lab/*.css' 'wieslaw-lab/*.svg' 'one/*.mjs' 'js/*.js' 'js/*.mjs' 'supabase/*.mjs' zawodnik.html ':!wieslaw-lab/wyniki'|tar xf - -C "$ui/core"
python3 - "$ui" <<'PY'
from pathlib import Path
import sys
ui=Path(sys.argv[1])
(ui/'portrait.svg').write_text((ui.parent/'index.html').read_text().split('<template id="wieslaw">')[1].split('</template>')[0])
PY
out=$PWD/logs
cd ../x
cases="positive solo two three five window isolated other offlineRevoke deleteAll uiDelete revoke forget online account close reload recover"
python3 package.py "$ui/core/wieslaw-lab/wieslaw-4" iv "$ui" $cases >"$out/alive8.jsonl" 2>"$d/alive.err" &
python3 ../vii/multi.py "$d/voice/wieslaw-lab/wieslaw-4" iii none $cases >"$out/core12.jsonl" 2>"$d/core.err" &
wait
