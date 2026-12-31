set -eu
top=$(git rev-parse --show-toplevel)
v=af9e65ebfc2c65457ee1aaa52bb37e366478ca26
a=19cf55e4c40194fb0d2b53ef02099c2de3899b62
git -C "$top" archive "$v" 'wieslaw-lab/*.mjs' 'wieslaw-lab/*.js' 'wieslaw-lab/*.json' 'wieslaw-lab/*.html' 'wieslaw-lab/*.css' 'one/*.mjs' 'js/*.js' 'js/*.mjs' 'supabase/*.mjs' zawodnik.html ':!wieslaw-lab/wyniki'|tar xf - -C "$d"
git -C "$top" archive "$a" laboratorium/bring-to-life/real-vii laboratorium/bring-to-life/index.html|tar xf - -C "$d"
ui="$d/laboratorium/bring-to-life/real-vii"
python3 - "$ui" <<'PY'
from pathlib import Path
import sys
ui=Path(sys.argv[1])
(ui/'portrait.svg').write_text((ui.parent/'index.html').read_text().split('<template id="wieslaw">')[1].split('</template>')[0])
PY
node --test --test-reporter=spec "$d/wieslaw-lab/one-button/sen.test.mjs" >logs/sen.log
