import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
const now=Date.parse('2026-10-31T20:00Z')
const ulica={org:'bm',id:'puchar',nazwa:'Puchar',wersja:1,okno:{start:'2026-10-01',koniec:'2026-10-31',limitM:30000,celM:3000000,wystartowala:true,zamknieta:false}}
const start=async t=>{
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const zegarek={ustawienia:{klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()},zegar:()=>Date.now()}
 const x=await swiat(t,{teraz:now,srodowisko:{zegarek,ulica,beta:'Zamknięta Beta'}})
 return {...x,icu}
}
async function watches(x,a,offset=0,identical=false){
 const {icu,s}=x
 const send=q=>s.ok('zegarek',q,a)
 for(const [i,source] of ['GARMIN_CONNECT','COROS','POLAR'].entries())
  icu.dodaj('i100',now-86400000+i*offset,identical?10000:10000+i*10,identical?3200:3200+i,{source,device_name:source})
 const {adres}=await send({typ:'polacz',ujawnienie:UJAWNIENIE.wersja})
 await send({typ:'powrot',kod:icu.wydaj('i100'),stan:new URL(adres).searchParams.get('state')})
 await s.zegarek().gotowe()
 return send
}
const join=(s,a)=>s.ok('udzialUlica',{op:'dolacz',id:'puchar',zgoda:true},a)
const read=async(s,a)=>(await s.ok('treningi',{},a)).wpisy.map(w=>w.metry)
const sum=v=>v.reduce((a,b)=>a+b,0)
const ids=Array.from({length:500},(_,i)=>['ania','ela'][i]??'zaw'+i)
const meters=i=>i===1||i===50?20000:5000+i%50
const add=async(s,a,utc,metry,wersja=0)=>s.ok('zapiszReczny',{utc,metry,czas:Math.round(metry*.32),wersja,potwierdzam:true},a)
async function decide(send,wybor){
 const st=await send({typ:'stan'})
 await send({typ:'rozstrzygnij',id:st.czekaja[0].id,wybor,dziennik:st.dziennik})
}
async function edit(s,a,old,metry){
 const {wersja,wpisy}=await s.ok('porownaj',{},a)
 const {id,dostawca}=wpisy.find(w=>w.metry===old)
 await s.ok('koryguj',{wersja,id,dostawca,...(metry?{operacja:'dystans',metry}:{operacja:'wycofaj'})},a)
}
test('Trzy źródła, ścieżki decyzji i ponowne pobranie',async t=>{
 const rows=[]
 for(const [seconds,choice,identical=false] of [[0,'duplikat',true],[0,'duplikat'],[0,'osobny'],[5,'duplikat'],[60,'duplikat'],[120,'duplikat'],[300,'duplikat'],[600,'duplikat']]){
  await t.test(seconds+' '+choice,async u=>{
   const x=await start(u),{s}=x
   let a=await x.wejdz('ania')
   await join(s,a)
   const send=await watches(x,a,seconds*1000,identical)
   const snapshot=async stage=>{
    const state=await s.ok('zegarek',{typ:'stan'},a)
    const distances=await read(s,a)
    const credit=(await s.her(a,{typ:'akcje'})).wklad?.metry
    const sport=await s.post('heritage',{typ:'sport'},a)
    const records=await s.post('analiza',{},a)
    const row={identical,seconds,choice,stage,distances,credit,pending:state.czekaja.length,sport:sport.s,badges:sport.j?.spelnione,analysis:records.s,records:records.j?.rekordy?.map(r=>[r.dystans,r.wyniki.length])}
    rows.push(row)
    console.log(seconds,choice,stage,distances,credit,row.pending)
    writeFileSync('checks.json',JSON.stringify(rows,null,2))
    return row.pending
   }
   const n=await snapshot('import')
   for(let j=0;j<n;j++)await decide(send,choice)
   await snapshot('decision')
   x.czas(now+15*60000)
   await send({typ:'synchronizuj'})
   await s.zegarek().gotowe()
   await x.restart()
   a=await x.wejdz('ania')
   await snapshot('resyncRestart')
   if(choice==='osobny'){await edit(s,a,10020);await edit(s,a,10010);await snapshot('withdrawn')}
  })
 }
})
