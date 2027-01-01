set -eu
dir=$q/laboratorium/mobile-reliability/v
sed '/^for(const \[id,mode/,$d' "$dir/sync.mjs" > "$dir/status.mjs"
cat >> "$dir/status.mjs" <<'JS'
const label=plan=>{
 const messages=[],el=(_,k,v)=>messages.push(v),przycisk=()=>{},pewny=()=>{},kiedy=t=>t
JS
sed -n '/^function planNaZegarek(/,/^}$/p' "$q/one/convergence/centrum.mjs" >>"$dir/status.mjs"
cat >>"$dir/status.mjs" <<'JS'
 planNaZegarek(null,plan)
 return messages.filter(Boolean)
}
JS
sed 's/return {count:s.ile/return {ui:label(s),count:s.ile/' ../v/outbound.mjs >> "$dir/status.mjs"
sed 's/timeline.push({minutes/timeline.push({ui:label(s),minutes/' ../vii/stale.mjs >> "$dir/status.mjs"
node --test --test-reporter=spec "$dir/status.mjs" >logs/status.log 2>&1
