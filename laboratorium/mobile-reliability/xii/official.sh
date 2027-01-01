set -eu
v=$d/voice/wieslaw-lab
sed "s/chromium.launch()/chromium.launch({executablePath:'\/usr\/bin\/chromium'})/" "$v/wieslaw-8/sen-przegladarka.mjs" > "$v/official.mjs"
env -i HOME="$d/voice" PATH="$PATH" node "$v/wieslaw-4/serwer.mjs" --proba >"$d/official.txt" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..100}; do grep -q '^http://127.0.0.1:' "$d/official.txt" && break;sleep .1;done
url=$(awk '/^http:\/\/127.0.0.1:/{print $1;exit}' "$d/official.txt")
test -n "$url"
node "$v/official.mjs" "$url" >logs/official.log 2>&1
