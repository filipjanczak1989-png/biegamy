from pathlib import Path
import os
p=Path(os.environ['d'])/'qa/laboratorium/mobile-reliability/v'
f=(p/'fit.mjs').read_text()
c=(p/'correction.mjs').read_text()
(p/'corrected.mjs').write_text(c+f[f.index('function autoFixture'):])
s=f[:f.index("  console.log('OBS'")].replace('const x=await swiat(t)',"t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,0,15,12)});const x=await swiat(t)")
s=s.replace("'GPS double']","'GPS double','no GPS']").replace(' const b=n===17',' if(n===21)for(const p of t.probki){delete p.lat;delete p.lon}\n const b=n===17')
s=s.replace('s:300,v:10/3','s:500,v:10/3')
s+="""
 const who=await x.wejdz('ola'),a=await x.s.ok('analiza',{},who),h=await x.s.her(who,{typ:'sport'})
 const db=new DatabaseSync(x.s.pliki.heritage,{readOnly:true})
 const badges=db.prepare("select id from heritage_medale where konto='ola'").all().map(r=>r.id)
 db.close()
 const projection=entries.map(e=>({id:'run',wersja:1,metry:e.metry,aktywna:true,typ:'Spokojny',ext:'Run',zrodlo:'sprzet',utc:e.utc}))
 const action=rozlicz({start:'2026-01-01',koniec:'2026-01-31',limitM:50000,celM:20000,wystartowala:true},projection,Date.now()).metry
 console.log('OBS',JSON.stringify({id,meters:obs.saved,badges,action,week:a.tygodnie.filter(w=>w.treningi).map(w=>w.metry),month:h.cele.find(c=>c.okres==='miesiac')?.metry,records:a.rekordy.map(w=>[w.dystans,w.wyniki.length]),preview:obs.preview}))
 })
}
import {DatabaseSync} from 'node:sqlite'
import {rozlicz} from '../../../one/akcje.mjs'
"""+f[f.index('function autoFixture'):]
(p/'impact.mjs').write_text(s)
