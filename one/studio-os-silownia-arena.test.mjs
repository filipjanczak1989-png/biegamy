import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,DZIS} from './studio/swiat-testowy.mjs'

const raport=a=>({adapter:a,zdolnosci:['dystans'],sygnal:80})
async function hala(t,{osoby=3}={}){
  const x=await swiat(t,{osoby:osoby+1,drugie:true}),st=[],u=[]
  for(let i=1;i<=osoby;i++){st.push(await x.stanowisko('Bieżnia '+i));u.push(await x.maszyna('cardio',st.at(-1)));await x.karnet('k'+i);await x.wejdz('k'+i)}
  await x.zajecia({godzina:'10:30',prowadzacy:'tomek',limit:10})
  return {x,st,u,otworz:async(rodzaj,q={})=>(await x.os('tomek','otworzArene',{klucz:klucz(),nazwa:'Jezioro Świetlik',rodzaj,minuty:10,lokalizacja:'a',...q})).id}
}
test('arena: procent własnego celu, przyrost licznika, restart maszyny, pauza i rozdzielone źródła wyniku',async t=>{
  const {x,st,u,otworz}=await hala(t),{os,odmowa}=x,id=await otworz('wspolna')
  await odmowa(409,'tomek','otworzArene',{klucz:klucz(),nazwa:'Druga',rodzaj:'wspolna',minuty:10,lokalizacja:'a'},/trwa już/)
  await odmowa(409,'k4','dolaczDoAreny',{id,stanowisko:st[0],cel:1000,pseudonim:null},/potwierdź wejście/)
  await os('k1','dolaczDoAreny',{id,stanowisko:st[0],cel:1000,pseudonim:'Zając'})
  await odmowa(409,'k2','dolaczDoAreny',{id,stanowisko:st[0],cel:1000,pseudonim:null},/zajęty/)
  await odmowa(409,'k2','dolaczDoAreny',{id,stanowisko:st[1],cel:1000,pseudonim:'zając'},/pseudonim/)
  await odmowa(403,'tomek','przydzielDoAreny',{id,konto:'k2',stanowisko:st[1],cel:2000})
  await os('max','przydzielDoAreny',{id,konto:'k2',stanowisko:st[1],cel:2000})
  await os('k3','dolaczDoAreny',{id,stanowisko:st[2],cel:1000,pseudonim:null})
  await u[0].slij('raport',raport('ftms 1.0'));await u[1].slij('raport',raport('symulator'))
  const m=(i,d)=>u[i].slij('pomiar',{wartosci:{dystans:d}}),tory=async()=>(await os('tomek','areny'))[0].tory
  await m(0,500)
  await os('tomek','sterujArena',{id,akcja:'start'})
  await m(0,700);await m(0,1000);await m(1,100);await m(1,600)
  let l=await tory()
  assert.deepEqual(l.map(w=>[w.kto,w.metry,w.procent,w.zrodlo]),[['Zając',300,30,'pomiar'],['Tor 2',500,25,'symulacja'],['Tor 3',0,0,null]])
  await m(0,50);assert.equal((await tory())[0].metry,350,'maszyna po restarcie liczy od zera, wynik nie')
  await os('tomek','sterujArena',{id,akcja:'pauza'});await m(0,250);assert.equal((await tory())[0].metry,350,'przerwa się nie liczy')
  await os('tomek','sterujArena',{id,akcja:'wznow'});await m(0,350);assert.equal((await tory())[0].metry,450)
  const w=await x.maszyna('world'),e=await x.maszyna('ekran')
  await w.slij('postep',{miejsce:3,metry:420})
  l=(await e.slij('obecnosc',{stan:'gotowe'})).stan.arena
  assert.deepEqual([l.tory[2].metry,l.tory[2].zrodlo,l.zrodla],[420,'symulacja',{pomiar:1,symulacja:2,brak:0}])
  assert.ok(!JSON.stringify(l).includes('Osoba'),'na ścianie nie ma nazwisk')
  await x.restart()
  assert.equal((await tory())[0].metry,450,'restart serwera nie zabiera wyniku')
  await odmowa(403,'k1','sterujArena',{id,akcja:'koniec'});await odmowa(404,'wera','sterujArena',{id,akcja:'koniec'})
  const p=await os('tomek','sterujArena',{id,akcja:'koniec'})
  assert.match(p.tekst,/symulowanym: 2/)
  assert.match((await os('k1','mojeStudio')).komunikaty[0].tekst,/45% Twojego celu, 450 m \(pomiar maszyny\)/)
  assert.deepEqual((await os('wiola','sezonAreny')).map(s=>s.kto),['Zając'],'do sezonu wchodzą tylko pomiary')
})
test('sztafeta i interwały: metry liczą się tylko osobie na zmianie i tylko w czasie pracy',async t=>{
  const {x,st,u,otworz}=await hala(t),{os}=x,id=await otworz('sztafeta',{druzyn:2})
  await os('k1','dolaczDoAreny',{id,stanowisko:st[0],cel:300,pseudonim:null,druzyna:1})
  await os('k2','dolaczDoAreny',{id,stanowisko:st[0],cel:500,pseudonim:null,druzyna:1})
  await os('k3','dolaczDoAreny',{id,stanowisko:st[1],cel:400,pseudonim:null,druzyna:2})
  for(const i of [0,1])await u[i].slij('raport',raport('ftms 1.0'))
  await os('tomek','sterujArena',{id,akcja:'start'})
  for(const d of [0,200,350,450])await u[0].slij('pomiar',{wartosci:{dystans:d}})
  let a=(await os('tomek','areny'))[0]
  assert.deepEqual(a.tory.map(w=>[w.metry,w.zmiana]),[[350,false],[100,true],[0,true]])
  assert.deepEqual(a.druzyny.map(d=>d.metry),[450,0])
  await os('tomek','sterujArena',{id,akcja:'koniec'})
  const i=await otworz('interwaly',{serie:2,praca:60,przerwa:60})
  await os('k1','dolaczDoAreny',{id:i,stanowisko:st[0],cel:500,pseudonim:null})
  await os('tomek','sterujArena',{id:i,akcja:'start'})
  await u[0].slij('pomiar',{wartosci:{dystans:450}});await u[0].slij('pomiar',{wartosci:{dystans:500}})
  await x.czas(DZIS,'10:01');t.mock.timers.setTime(Date.now()+5000)
  a=(await os('tomek','areny'))[0];assert.deepEqual([a.etap.co,a.etap.nr],['przerwa',1])
  await u[0].slij('pomiar',{wartosci:{dystans:560}})
  a=(await os('tomek','areny'))[0];assert.equal(a.tory[0].metry,50)
  await x.czas(DZIS,'10:05')
  assert.equal((await os('tomek','areny')).length,0,'po czasie arena kończy się sama')
  assert.equal((await os('k1','minioneAreny'))[0].moj.metry,50)
})
