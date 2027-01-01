set -eu
out=$PWD/logs
dir=$q/laboratorium/mobile-reliability/v
sed -e 's|../../../one/swiat-przebieg.mjs|../../../closed.mjs|' -e 's/{id,meters:obs.saved/{id,sha:obs.sha,meters:obs.saved/' "$dir/impact.mjs" > "$dir/control.mjs"
(cd "$q"; node --test --test-reporter=spec --test-name-pattern='^F(00|16|20|21) ' laboratorium/mobile-reliability/v/control.mjs) >logs/control.log 2>&1 &
sed '/^for(const \[id,mode/,$d' ../check145/sync.test.mjs|sed "s/const today=.*/const today='2026-01-03'/" > "$dir/expiry.mjs"
cat >> "$dir/expiry.mjs" <<'JS'
test('29 30 31',async t=>{
 const z=await lab(t),zero=Date.now()
 await z.enable()
 await z.s.ok('ochronaZglos',{poziom:'112'},await z.athlete())
 await z.x.restart()
 for(const n of [29,30,31]){
 t.mock.timers.setTime(zero+n*day+1000)
 const w=await z.s.ok('ochrona',{},await z.athlete())
 const res=await z.s.post('zlecBieg',{cel:'ola',wersja:n-29,data:z.date(1),typ:'Spokojny bieg',metry:6200,id:null},await z.x.wejdz('tom','trener'))
 await z.tick()
 console.log('DAY',JSON.stringify({n,hold:w.wstrzymane,http:res.s,remote:z.calendar().map(e=>e.start_date_local),state:await z.state(),requests:journal(z)}))
 if(w.wstrzymane)assert.equal(z.calendar().length,0)
 }
})
JS
node --test --test-reporter=spec "$dir/expiry.mjs" >logs/expiry.log 2>&1 &
sed 's/i<3/i<5/' choice.mjs >"$q/five.mjs"
node --test --test-reporter=spec "$q/five.mjs" >logs/five.log 2>&1 &
wait
