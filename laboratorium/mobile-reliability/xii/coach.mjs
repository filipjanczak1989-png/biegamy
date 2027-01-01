test('coach change during pause',async t=>{
 const z=await lab(t),{x,s,icu}=z
 await z.enable()
 await z.plan(3,5000)
 icu.awaria('cisza');await z.tick()
 const pre=z.calendar().length
 await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'end'})
 await x.dolacz('studio','aga','aga','trener')
 await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'aga',klucz:'new'})
 await x.restart();await z.tick(61)
 const local=(await s.ok('mojKalendarz',{od:z.date(3)},await z.athlete())).wpisy
 record('switch',{pre,local,remote:z.calendar().map(e=>e.description),state:(await z.state()).ile})
})
