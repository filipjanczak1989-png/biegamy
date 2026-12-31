import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,dir,ms,day,schedule} from './season.mjs'
import {copyFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const scope=['plan','treningi','odczucia','bol'],org='bm',annual={od:day(0),do:day(364)}
test('500',async t=>{
 const folder=mkdtempSync(tmpdir()+'/season-')
 t.after(()=>rmSync(folder,{recursive:true,force:true}))
 const x=await swiat(t,{teraz:ms(-2),zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:folder}})
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){add(id,'zawodnik');link(id,coach(i))}
 x.czas(ms(5))
 const login=tr=>x.wejdz(tr,'trener')
 const get=(...a)=>x.s.ok(...a)
 const sample=trainers.map((tr,i)=>({tr,id:ids[i*50+4],next:trainers[(i+1)%10]}))
 const write=async(id,d,metry)=>{
  const a=await x.wejdz(id),v=(await get('porownaj',{},a)).wersja
  const q={utc:ms(d,6),metry,czas:1600,wersja:v,potwierdzam:true}
  return get('zapiszReczny',q,a)
 }
 const audit=async(id,tr)=>{
  const r=await x.s.post('raportTreningow',{...annual,cel:id},await login(tr))
  return [r.s,r.j?.grupy?.bieg?.metry??null]
 }
 for(const [i,r] of sample.entries()){
  await get('zapiszTeczke',{rodzaj:'przerwa',id:String(i+1).padStart(32,'0'),wersja:0,dane:{rodzaj:'Niedostępność',od:day(10),do:day(14),nazwa:'Urlop'}},await x.wejdz(r.id))
  const s=await login(r.tr)
  const personal=await get('kalendarzOkresu',{cel:r.id,od:day(9),do:day(15)},s)
  let group=await get('kalendarzZespolu',{od:day(9),dni:7},s)
  for(let page=1;page<group.stron&&!group.osoby.some(o=>o.id===r.id);page++){
   group=await get('kalendarzZespolu',{od:day(9),dni:7,strona:page,uklad:group.uklad},s)
  }
  r.away=personal.przerwy.length
  r.group=group.osoby.find(o=>o.id===r.id)?.przerwy?.length??null
  await write(r.id,4,5000)
 }
 x.czas(ms(85))
 for(const r of sample){
  x.g.cofnijZgody(r.id,{org,odbiorca:r.tr,zakresy:['treningi']})
  r.revoked=await audit(r.id,r.tr)
 }
 x.czas(ms(87))
 for(const r of sample)await write(r.id,86,6000)
 x.czas(ms(90))
 for(const r of sample)x.g.udzielZgody(r.id,{org,odbiorca:r.tr,zakresy:['treningi'],tekst:'proba-zgody'})
 x.czas(ms(94))
 for(const r of sample){
  await write(r.id,88,7000)
  r.lateOnly=await audit(r.id,r.tr)
  r.repeatFlag=!!(await get("treningi",{},await x.wejdz(r.id))).wpisy.find(w=>w.metry===7000)?.sprzedZgody
  await write(r.id,93,8000)
  r.after=await audit(r.id,r.tr)
 }
 x.czas(ms(180))
 for(const r of sample){
  x.g.rozlaczZTrenerem('ewa',{org,zawodnik:r.id,trener:r.tr,powod:'transfer'})
  link(r.id,r.next)
 }
 x.czas(ms(260))
 for(const r of sample){
  r.beforeLate=await audit(r.id,r.next)
  await write(r.id,175,4444)
  r.transferLate=await audit(r.id,r.next)
  r.transferFlag=!!(await get("treningi",{},await x.wejdz(r.id))).wpisy.find(w=>w.metry===4444)?.sprzedZgody
  await write(r.id,259,9000)
  r.old=await audit(r.id,r.tr)
  r.current=await audit(r.id,r.next)
 }
 x.czas(ms(364))
 const a=await x.wejdz('ania')
 const q={utc:ms(363,6),metry:5555,czas:1700,wersja:(await get('porownaj',{},a)).wersja,potwierdzam:true}
 await get('zapiszReczny',q,a)
 const url=x.s.adres()
 await x.s.stop()
 const disconnected=await fetch(url).then(()=>false,()=>true)
 x.g=await x.s.start(x.zasiej)
 const repeat=await get('zapiszReczny',q,await x.wejdz('ania'))
 const own=async id=>(await get('raportTreningow',annual,await x.wejdz(id))).grupy.bieg.metry
 for(const r of sample){
  r.final=await audit(r.id,r.next)
  r.owner=await own(r.id)
 }
 writeFileSync('year.json',JSON.stringify({sample,disconnected,retry:repeat.powtorzenie,meters:await own('ania')},null,2))
})
