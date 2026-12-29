import test from 'node:test'
import {resolve} from 'node:path'
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const root=resolve(process.env.ONE),out=resolve(process.env.RESULTS)
mkdirSync(out)
const lib=name=>import(resolve(root,'one',name+'.mjs'))
const sha=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim()
const {swiat}=await lib('convergence/swiat-fit'),{SYSTEM}=await lib('genesis/genesis')
const day='2026-12-23',uid=n=>String(n).padStart(32,'0')
function trial(code,fn){
 test('RC2-'+code,async t=>{
  const result={sha,code,calls:[],status:'INCOMPLETE'}
  try{
   const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
   let a=await x.wejdz('ania'),coach=await x.wejdz('piotr','trener')
   const call=async(name,q={},actor='athlete')=>{
    result.calls.push({name,q,actor})
    return x.s.ok(name,q,actor==='athlete'?a:actor==='coach'?coach:actor)
   }
   const run=async (d,m,s,v=0,h='08:00')=>call('zapiszReczny',{utc:Date.parse(d+'T'+h+':00Z'),metry:m,czas:s,wersja:v,potwierdzam:true})
   const restart=async()=>{await x.restart();a=await x.wejdz('ania');coach=await x.wejdz('piotr','trener');result.calls.push({name:'restart'})}
   const view=async()=>{let {rekordy,prognozy,tygodnie}=await call('analiza');return {rekordy,prognozy,tygodnie:tygodnie.slice(-2),all:(await call('rekordyOsoby')).dystanse}}
   await fn({call,run,view,restart,x,r:result})
  }catch(e){result.error=e.message;throw e}
  finally{writeFileSync(resolve(out,code+'.json'),JSON.stringify(result,null,2))}
 })
}
trial('01',async({call,run,restart,r})=>{
 await call('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-22',typ:'Spokojny bieg',metry:8000},'coach')
 await run('2026-12-22',5000,1530)
 await restart()
 r.week=await call('tydzienPlanu',{od:'2026-12-21'})
 r.actual=(await call('treningi')).wpisy
 r.report=await call('raportOkresu',{rodzaj:'tydzien',dzien:day})
 r.coach=await call('tydzienPlanu',{od:'2026-12-21',cel:'ania'},'coach')
})
trial('02',async({run,view,restart,r})=>{
 await run('2026-12-19',10000,3000)
 r.before=await view()
 await run('2025-11-18',10000,2680,1)
 await restart()
 r.after=await view()
})
trial('03',async({call,view,restart,r})=>{
 await call('zapiszTeczke',{rodzaj:'wynik',id:uid(17),wersja:0,dane:{metry:10000,setne:255012,dzien:'2026-12-10',zrodlo:'zawody',nazwa:'Próba 10'}})
 r.before=await view()
 await call('zapiszRekord',{dystans:'10 km',czas:2800,dzien:'2026-12-12',wersja:0})
 await restart();r.after=await view()
})
trial('04',async({call,run,view,restart,r})=>{
 await run('2026-12-20',5000,1400)
 r.before=await view()
 let w=(await call('treningi')).wpisy[0]
 await call('zapiszTeczke',{rodzaj:'szczegoly',id:w.dostawca+'/'+w.id,wersja:0,dane:{teren:'Bieżnia mechaniczna'}})
 await restart();r.after=await view()
})
trial('05',async({run,view,restart,r})=>{
 r.probes=[]
 for(let i=0;i<3;i++){
  const m=21096+i
  await run('2026-12-'+(17+i),m,6500-i,i)
  await restart()
  r.probes.push({m,...await view()})
 }
})
trial('06',async({run,restart,call,r})=>{
 await run('2026-12-21',6200,1950,0,'05:13')
 await run('2026-12-21',6200,1950,1,'18:13')
 await restart();r.entries=(await call('treningi')).wpisy
 r.week=(await call('analiza')).tygodnie.at(-1)
})
trial('08',async({x,call,restart,r})=>{
 x.g.utworzKonto(SYSTEM,{id:'ida',nazwa:'Konto ida'})
 x.g.nadajRole('ewa',{org:'bm',konto:'ida',rola:'zawodnik'})
 let ida=await x.wejdz('ida')
 const ok=async(n,q)=>{r.calls.push({name:n,q,actor:'ida'});return x.s.ok(n,q,ida)}
 await ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-24',typ:'Spokojny bieg',metry:8000})
 await ok('wlasnyTrening',{id:null,wersja:1,data:'2026-12-25',typ:'Interwały',metry:5800,odcinki:[{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:200,tempo:230}]})
 r.src=await ok('tydzienPlanu',{od:'2026-12-21'})
 r.copy=await ok('kopiujTydzien',{z:'2026-12-21',do:'2026-12-28',procent:110,kolizje:'pomin',klucz:uid(41),wersja:2})
 await restart();ida=await x.wejdz('ida');r.dest=await ok('tydzienPlanu',{od:'2026-12-28'})
})
trial('09',async({call,restart,r,x})=>{
 const q={cel:'ania',id:uid(25),wersja:0,dzien:day,tekst:'Technika na zakrętach.\nPróba ąę 1.'}
 const notes=()=>call('notatkiTrenera',{cel:'ania'},'coach')
 await call('zapiszNotatke',q,'coach');r.before=await notes()
 await restart();r.after=await notes()
 r.other=await x.st('notatkiTrenera',{cel:'ania'},await x.wejdz('tola','trener'))
 await call('zapiszNotatke',{...q,wersja:1,tekst:'Próba 2. Zostały 3 odcinki.'},'coach')
 await restart();r.updated=await notes()
})
trial('10',async({call,run,restart,r})=>{
 for(const [i,d] of ['2026-11-30','2026-12-01','2026-12-14','2026-12-16','2026-12-17','2026-12-20','2026-12-21','2026-12-23'].entries())
  await run(d,1000*(i+1),310*(i+1),i)
 await restart()
 r.rows=(await call('treningi')).wpisy
 r.week=await call('raportOkresu',{rodzaj:'tydzien',dzien:day})
 r.month=await call('raportOkresu',{rodzaj:'miesiac',dzien:day})
 r.summary=(await call('analiza')).tygodnie
 r.coach=await call('raportOkresu',{rodzaj:'tydzien',dzien:day,cel:'ania'},'coach')
})
