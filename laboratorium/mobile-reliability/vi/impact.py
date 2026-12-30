from pathlib import Path
import os
out=Path(os.environ['d'])/'qa/laboratorium/mobile-reliability/vi'
out.mkdir(parents=True,exist_ok=True)
s=Path('../check145/fit.test.mjs').read_text()
s=s[:s.index('const variants')] + """const matrix=[['control',174,1],...[0,2,248,250,252,494,496,498,506,508].map(k=>['cad'+k,k,1]),...[0,.001,.5,.99,1.01,1.5,1.99,2,2.01].map(r=>['gps'+r,174,r])]
const variants=matrix.map(x=>x[0])
function generate(n){
 const run={s:300,v:10/3},stop={s:60,stop:true}
 const t=swiatPrzebiegu([run,stop,run,stop,run,stop,run,stop,run],{szum:0,utc:Date.UTC(2026,0,10,5,15)})
 for(const p of t.probki){if(p.kad)p.kad=matrix[n][1];p.lat=51.1+matrix[n][2]*(p.lat-51.1);p.lon=17.03+matrix[n][2]*(p.lon-17.03)}
 return doFit(t)
}
""" +s[s.index('let browser'):]
s=s.replace('const x=await swiat(t)',"""t.mock.timers.enable({apis:['Date'],now:Date.UTC(2026,0,15,12)})
  const x=await swiat(t)""")
s=s[:s.index("  console.log('OBS'")]+"""
  const {przebieg,miary}=await import('../../../one/przebieg.mjs')
  const p=przebieg(czytajPrzebieg(b,filename))
  const ses=await x.wejdz('ola'),a=await x.s.ok('analiza',{},ses),h=await x.s.her(ses,{typ:'sport'})
  if(!n)writeFileSync(process.env.d+'/inspect2.json',JSON.stringify({a,h,entries}))
  const {punkty}=await import('../../../one/forma.mjs')
  const points=[punkty(entries[0]),punkty({...entries[0],rodzaj:'Spokojny bieg'})]
  console.log('OBS',JSON.stringify({id,label,points,notes:p.uwagi,cad:miary(p).kadencja,meters:obs.saved,month:h.cele.find(c=>c.okres==='miesiac')?.metry,week:a.tygodnie.filter(w=>w.treningi),missing:a.forma.braki.map(b=>b.co),records:a.rekordy.map(x=>[x.dystans,x.wyniki.length])}))
 })
}
"""
(out/'bounds.mjs').write_text(s)
