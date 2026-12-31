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
async function watches(x,a,offset=0){
 const {icu,s}=x
 const send=q=>s.ok('zegarek',q,a)
 for(const [i,source] of ['GARMIN_CONNECT','COROS','POLAR'].entries())
  icu.dodaj('i100',now-86400000+i*offset,10000+i*10,3200+i,{source,device_name:source})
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
test('500 zawodników',async t=>{
 const x=await start(t),{s,g}=x
 const sessions=[]
 for(const [i,id] of ids.entries()){
  if(i>=2){
   g.utworzKonto(SYSTEM,{id,nazwa:'Test '+i})
   g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
  }
  const a=await x.wejdz(id)
  sessions.push(a)
  await join(s,a)
  if(i)await add(s,a,now-2*86400000,meters(i))
 }
 let a=sessions[0]
 const send=await watches(x,a)
 const base=[0]
 for(let i=1;i<500;i++){
  const m=await read(s,sessions[i])
  assert.deepEqual(m,[meters(i)])
  base.push(m[0])
 }
 const rows=[]
 async function snapshot(stage){
  const distances=await read(s,a)
  const {wklad,ulica:u}=await s.her(a,{typ:'akcje'})
  const total=base.slice()
  total[0]=wklad.metry
  const teams=Array.from({length:10},(_,i)=>sum(total.slice(i*50,i*50+50)))
  const rank=v=>1+total.filter(n=>n>v).length
  rows.push({stage,distances,credit:wklad.metry,club:u.metry,people:u.liczby.uczestnicy,place:rank(total[0]),rivals:rank(total[1]),teams,teamPlace:1+teams.filter(n=>n>teams[0]).length})
  console.log(stage,distances,wklad.metry,u.metry,rank(total[0]))
  assert.equal(u.metry,sum(total))
  assert.equal(u.liczby.uczestnicy,500)
  writeFileSync('cup.json',JSON.stringify(rows,null,2))
 }
 await snapshot('pending')
 await decide(send,'osobny')
 await snapshot('two')
 await decide(send,'osobny')
 await snapshot('three')
 await x.restart()
 a=await x.wejdz('ania')
 await snapshot('restart')
 await edit(s,a,10020,6000)
 await snapshot('correction')
 await edit(s,a,6000)
 await snapshot('withdraw1')
 await edit(s,a,10010)
 await snapshot('withdraw2')
 await x.restart()
 a=await x.wejdz('ania')
 await snapshot('final')
 for(let i=1;i<500;i++)assert.deepEqual(await read(s,await x.wejdz(ids[i])),[meters(i)])
 writeFileSync('field.csv',['id,team,metres',...base.map((v,i)=>[i,Math.floor(i/50)+1,i?v:rows.at(-1).credit].join(','))].join('\n')+'\n')
})
