set -eu
f=$q/one/convergence-bieg-z-telefonu.test.mjs
{ echo "import {randomUUID} from 'node:crypto';import {UJAWNIENIE as NATIVE} from './one/convergence/bieg-z-telefonu.mjs'"
sed -n '12,13p' "$f"
sed "s|from './|from './one/convergence/|;s/docelowy:true,zegarek/docelowy:true,telefonBiegu:{zegar:Date.now},zegarek/;/^  return x$/,$ d" "$q/one/convergence/swiat-zegarka.mjs"
sed -n '23,28p' "$f"|sed 's/x.polacz/x.phone/g;s/x.kod/x.telcode/g;s/UJAWNIENIE/NATIVE/g'
echo 'return x}'
} > "$q/fixture.mjs"
cp routes.mjs phones.mjs "$q/"
node --test --test-reporter=spec "$q/routes.mjs" >logs/routes.log 2>&1
