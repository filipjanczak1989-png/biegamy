import test from 'node:test'
import {appendFileSync} from 'node:fs'
import {resolve} from 'node:path'
const {swiat}=await import(resolve('one/convergence/swiat-fit.mjs'))
const rows=[
 ['leap','2024-02-29T22:59',2987,983],['newyear','2025-12-31T23:01',10001,3181],['spring','2026-03-29T01:01',5777,1823],['fallA','2026-10-25T00:21',6341,2213],['fallB','2026-10-25T01:21',6341,2213],['sunday','2026-12-20T23:00',7143,2111],['lastSunday','2026-12-20T22:59',8033,2300],['endMonth','2026-11-30T23:00',4333,1501],['early','2026-12-22T23:00',1666,780],['lastMinute','2026-12-23T16:59',100,19],
 ['sprint','2026-12-10T12:31',201,33],['mile','2026-12-11T12:31',1609,429],['long','2026-12-12T12:31',50021,16381],['marathon','2026-12-13T12:31',42194,15023],['ultra','2026-12-14T12:31',100002,45581],['slow','2026-12-15T12:31',3003,3751],['fast','2026-12-16T12:31',4999,878],['half','2026-12-17T12:31',21099,7982],['tiny','2026-12-18T12:31',51,13],['precision','2026-12-19T12:31',12345,4567]]
function each(name,op){test(name,async t=>{
 const r={name,start:Date.now(),status:'INCOMPLETE'}
 try{
 const x=await swiat(t,{teraz:Date.parse('2026-12-23T22:58:54Z'),srodowisko:{beta:'Zamknięta Beta'}})
 const a=await x.wejdz('ania'),b=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 r.status=await op(x,r,a,b,tr)?'PASS':'BLOCK'
 }catch(e){r.error=e.message}
 finally{appendFileSync(process.argv[2],JSON.stringify(r)+'\n')}
})}
for(const [id,d,metry,czas] of rows)each(id,async(x,r,a,b,tr)=>{
 const q=r.input={utc:Date.parse(d+'Z'),metry,czas,wersja:0,potwierdzam:true}
 r.day=new Date(q.utc).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
 r.write=await x.st('zapiszReczny',q,a)
 if(r.write!==200)throw Error('Rejected '+r.write)
 const read=async(s,z={})=>(await x.s.ok('treningi',z,s)).wpisy.map(({utc,metry,czas,dzien})=>[utc,metry,czas,dzien])
 r.trainer=await read(tr,{cel:'ania'});r.other=await read(b)
 await x.restart();r.saved=await read(await x.wejdz('ania'))
 return !r.other.length && [r.trainer,r.saved].every(v=>JSON.stringify(v)===JSON.stringify([[q.utc,metry,czas,r.day]]))
})
for(const [i,tekst] of ['Bieg po łuku\nPrawa strona.','Rytm 4 × 3′, 2′ luz','Cel 1:59:59 🟢','Ola i Ola — dwie serie','5 < 6 i 8 > 3','Plan A/B + C','„Wróć” po 2 km','Test ąęź ć\n\nBez zmian','Start #12 — 07.05','Żółć \u2014 01/02','Runda 0,01 km','Łuk 270° — ¾'].entries())each('note-'+i,async(x,r,a,b,tr)=>{
 const q=r.q={cel:'ania',id:String(12340+i).padStart(32,'0'),wersja:0,dzien:'2026-12-22',tekst}
 r.responses=await Promise.all([x.st('zapiszNotatke',q,tr),x.st('zapiszNotatke',q,tr)])
 const read=async(s,cel)=>(await x.s.ok('notatkiTrenera',{cel},s)).notatki
 r.first=await read(tr,'ania')
 if(!r.first.length)throw Error('No note')
 r.edit=await x.st('zapiszNotatke',{...q,wersja:1,tekst:tekst+' • v2'},tr)
 r.old=await x.st('zapiszNotatke',{...q,wersja:1,tekst:'przestarzała karta'},tr)
 await x.restart();const t=await x.wejdz('piotr','trener')
 r.final=await read(t,'ania');r.other=await read(t,'ela')
 return !r.other.length&&r.first.length===1&&r.first[0].tekst===tekst&&r.final.length===1&&r.final[0].tekst===tekst+' • v2'&&r.old!==200
})
for(const op of ['double','stale','parallel','midnight','repeat-hour','two-roles'])each(op,async(x,r,a,b,tr)=>{
 const base=r.q={utc:Date.parse('2026-12-21T06:02Z'),metry:7213,czas:2444,wersja:0,potwierdzam:true}
 const send=(q,s=a)=>x.st('zapiszReczny',q,s)
 if(op==='midnight'){x.czas(Date.parse('2026-12-23T22:59:00Z'));base.utc=Date.now()-2444000;r.write=await send(base);x.czas(Date.parse('2026-12-23T23:00:02Z'))}
 if(op==='stale'){r.write=await send(base);r.repeat=await send({...base,metry:7333})}
 if(op==='repeat-hour'){base.utc=Date.parse('2026-10-25T00:21Z');r.write=await send(base);r.second=await send({...base,utc:base.utc+3600000,wersja:1})}
 if(op==='parallel')r.write=await Promise.all([send(base),send({...base,metry:7214},b)])
 if(op==='double')r.write=await Promise.all([send(base),send(base)])
 if(op==='two-roles')r.write=await Promise.all([send(base),x.st('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-21',typ:'Spokojny bieg',metry:7613},tr)])
 await x.restart()
 const get=async name=>(await x.s.ok('treningi',{},await x.wejdz(name))).wpisy
 r.after=await get('ania');r.other=await get('ela')
 if(op==='two-roles')r.plan=(await x.s.ok('tydzienPlanu',{od:'2026-12-21'},await x.wejdz('ania'))).jednostki
 return r.after.length===(op==='repeat-hour'?2:1)&&r.after.every(z=>z.metry===7213&&z.czas===2444)&&r.other.length===(op==='parallel'?1:0)&&(!r.other.length||r.other[0].metry===7214)&&(op!=='midnight'||r.after[0].dzien==='2026-12-23')&&(op!=='two-roles'||r.plan[0]?.metry===7613)
})
