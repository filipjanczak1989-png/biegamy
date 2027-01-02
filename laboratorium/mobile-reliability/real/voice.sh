set -eu
out=$PWD/logs
export ONE_147=$Q
: "${LAB:?wypakuj przez source ../obok147/start.sh}"
cd "$LAB/wieslaw-lab"
node --test --test-force-exit --test-reporter=spec pomocnik/kasa.test.mjs >"$out/kasa.log" 2>&1
node --test --test-force-exit --test-reporter=spec obok/{wylacznik,relacje}.test.mjs one-button/sen.test.mjs wieslaw-8/sen-serwer.test.mjs >"$out/voice.log" 2>&1 || tail -9 "$out/voice.log"
cd "$out/../../obok147"
bash check.sh >"$out/voice-own.log" 2>&1
