set -eu
top=$(git rev-parse --show-toplevel)
v=1cd0df7cc35db1816b9e29a3c22ff6f9bf81eae7
mkdir -p "$d"
git -C "$top" archive "$v" 'wieslaw-lab/*.mjs' 'wieslaw-lab/*.js' 'wieslaw-lab/*.json' 'wieslaw-lab/*.html' 'wieslaw-lab/*.css' 'wieslaw-lab/*.svg' 'one/*.mjs' 'js/*.js' 'js/*.mjs' 'supabase/*.mjs' zawodnik.html ':!wieslaw-lab/wyniki'|tar xf - -C "$d"
node --test --test-reporter=spec "$d/wieslaw-lab/one-button/sen.test.mjs" >logs/sen.log
cp late.mjs "$d/wieslaw-lab/one-button/"
node "$d/wieslaw-lab/one-button/late.mjs" >logs/late.log
node --test --test-reporter=spec "$d/wieslaw-lab/wieslaw-8/sen-serwer.test.mjs" >logs/server.log
