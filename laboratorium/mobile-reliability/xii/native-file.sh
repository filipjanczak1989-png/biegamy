set -eu
sed '/^test(/,$d' "$q/journey.mjs" > "$q/native-file.mjs"
cat native-file.mjs >> "$q/native-file.mjs"
node --test --test-reporter=spec "$q/native-file.mjs" >logs/native-file.log 2>&1
