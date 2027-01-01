set -eu
dir=$q/laboratorium/mobile-reliability/v
sed -e '/t.mock.timers.setTime/a\ await z.x.restart()' -e 's/wersja:n-29/wersja:version/' -e 's/zero=Date.now()/zero=Date.now();let version=0/' -e '/^ await z.tick()/i\ if(res.s===200)version=res.j.wersja' "$dir/expiry.mjs" > "$dir/days.mjs"
node --test --test-reporter=spec "$dir/days.mjs" >logs/days.log 2>&1
