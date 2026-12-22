import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/heritage/'+n+'.mjs'))
const {dziennikOne}=await modul('one')
const {historia}=await modul('historia')
const {punkty}=await modul('pojedynek')
const {tydzienImportu}=await modul('most')
const teraz=Date.UTC(2026,1,7,17)
const k={org:'bm',konto:'ola',rola:'zawodnik',rewizja:0,wygasa:Infinity}
function migawka(typTreningu,n){
  const wpisy=Array.from({length:n},(_,i)=>{
    const utc=teraz-(i+1)*86400000
    return {dostawca:'fit',id:'f'+i,zrodlo:'sprzet',utc,strefa:'Europe/Warsaw',
      dzien:new Date(utc).toISOString().slice(0,10),metry:12000,czas:3600,ruch:null,nazwa:'',
      ...(typTreningu===undefined?{}:{typTreningu})}
  })
  return {wersja:n,cel:30000,wpisy,historia:wpisy.map(w=>({...w,wersje:[{...w,typ:'import',aktywny:true,wersja:1}]}))}
}
test('Korekta FIT zmienia spełnienie reguł i zachowuje przyznanie',async t=>{
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  const m=migawka('Spokojny bieg',20)
  const port=dziennikOne(db,{kontekst:()=>k,wykonaj:()=>structuredClone(m)},()=>teraz)
  const h=historia(db,k)
  const ocen=()=>h.ocenMigawke(port.odczyt({id:'s',rewizja:0}),teraz+m.wersja,{})
  assert.ok((await ocen()).spelnione.includes('easy_rider'))
  for(let i=0;i<5;i++){
    const w=m.wpisy[i]
    w.typTreningu='Interwały'
    w.metry-=100
    m.historia[i].wersje.push({...w,typ:'korekta FIT',aktywny:true,wersja:2})
    m.wersja++
    const r=await ocen()
    assert.equal(r.spelnione.includes('interwalowiec'),i===4)
    assert.ok(!r.spelnione.includes('easy_rider'))
    assert.equal(r.lista.filter(x=>x.id==='easy_rider').length,1)
  }
  assert.equal((await ocen()).lista.filter(x=>x.id==='interwalowiec').length,1)
})
