set -eu
out=$PWD
digest(){ (cd "$ONE_147"; find one -type f -print0|sort -z|xargs -0 sha256sum|sha256sum); }
digest >przed.txt
cd "$LAB/wieslaw-lab"
node --test --test-reporter=spec --test-force-exit obok/*.test.mjs >"$out/autor.log" 2>&1 || tail "$out/autor.log"
node obok/proba-przegladarka.cjs >"$out/chrome.log" 2>&1 || tail "$out/chrome.log"
digest >"$out/po.txt"
