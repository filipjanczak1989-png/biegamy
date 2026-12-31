import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,dir,ms,day,schedule} from './season.mjs'
import {readFileSync,copyFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const scope=['plan','treningi','odczucia','bol'],org='bm',annual={od:day(0),do:day(364)}
test('500',async t=>{
 const folder=dir+'/cold',phase=process.argv[2]

 if(phase==="open")copyFileSync(dir+'/klub.sqlite',folder+'/klub.sqlite')
 const x=await swiat(t,{teraz:ms(-2),zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:folder}})
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 if(phase==="open")for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(phase==="open"&&i>=2){add(id,'zawodnik');link(id,coach(i))}
 x.czas(ms(365))
 const login=tr=>x.wejdz(tr,'trener')
 const get=(...a)=>x.s.ok(...a)
 const data=phase==='open'?[]:JSON.parse(readFileSync(dir+'/state'))
 x.czas(ms(365,12)+(phase==='open'?0:phase==='pain'?30000:901000))
 for(const [i,tr] of trainers.entries()){
  const team=ids.slice(i*50,i*50+50)
  if(phase==='open'){
   const s=await login(tr),first=await get('panelTrenera',{strona:0,uklad:null},s)
   const last=(await get('panelTrenera',{strona:first.stron-1,uklad:first.uklad},s)).osoby.at(-1).id
   data.push({tr,first:first.osoby.map(v=>v.id),token:first.uklad,last,pages:first.stron})
  }else if(phase==='pain'){
   await get('zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:day(365),miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(data[i].last))
  }else{
   const s=await login(tr),r=data[i]
   let seen=[...r.first],u=r.token
   for(let j=1;j<r.pages;j++){
    const p=await get('panelTrenera',{strona:j,uklad:u},s)
    if(p.odNowa){seen=[];r.reset=true;j=0}
    u=p.uklad;seen.push(...p.osoby.map(o=>o.id))
   }
   const fresh=await get('panelTrenera',{strona:0,uklad:null},s)
   Object.assign(r,{firstAfter:fresh.osoby[0].id,rows:seen.length,unique:new Set(seen).size,missing:team.filter(v=>!seen.includes(v)),painSeen:seen.includes(r.last),painFirst:fresh.osoby[0].id===r.last})
   delete r.token
  }
 }
 writeFileSync(phase==='resume'?'cold.json':dir+'/state',JSON.stringify(data,null,2))
})
