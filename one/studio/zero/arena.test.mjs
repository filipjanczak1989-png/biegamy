import {arena} from '../../arena.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

// Kontrola dodatnia dla dwóch obsługiwanych formatów, bez nadawania innego sportu w tym samym pokoju.
for(const format of ['bieg','rower'])test('Arena • dwa syntetyczne konta, przerwa, powrót i dwie mety • '+format,()=>{
 let t=1000
 const sesja=arena(id=>({org:'test',konto:id,rewizja:1,rola:id==='host'?'trener':'zawodnik'}),()=>t)
 const w=(id,op,d={})=>sesja({id,rewizja:1},{kod,op,...d})
 let kod
 kod=w('host','otworz',{format}).kod
 const f=w('Filip','startuje',{zgoda:true,sensor:true}).moj
 const k=w('Kasia','startuje',{zgoda:true,sensor:true}).moj
 assert.notEqual(f,k)
 w('host','start')
 t+=5000
 const bieg=format==='bieg',v=bieg?2.5:5,druga=bieg?4:8
 const b=800/druga,koniec=800/v
 for(let s=1;s<=koniec;s++){
  t+=1000
  if(s<=b)w('Kasia','ruch',{m:Math.floor(druga*s)})
  if(s>=11&&s<=33){
   if(s===33){
    const widok=w('Kasia','stan')
    assert.ok(widok.tor.find(a=>a.nr===f).brak)
    assert.equal(w('Filip','stan').metry,10*v)
   }
   continue
  }
  // Zachowana sesja i brak nadrabiania drogi podczas pauzy.
  const a=w('Filip','ruch',{m:Math.floor((s>33?s-23:s)*v)})
  assert.equal(a.tor.length,2)
  assert.equal(a.tor.find(x=>x.nr===k).m,Math.min(800,Math.floor(s*druga)))
  if(s===34)assert.equal(a.tor.find(x=>x.nr===f).brak,false)
  if(s===b){assert.equal(a.tor[0].czas,1000*b);assert.equal(a.tor[1].czas,undefined)}
 }
 t+=23000
 const a=w('Filip','ruch',{m:800})
 assert.equal(a.tor.find(x=>x.nr===f).czas,1000*(koniec+23))
 assert.equal(w('Kasia','stan').tor.find(x=>x.nr===k).czas,b*1000)
 assert.throws(()=>w('nowe','startuje',{zgoda:true}))
 w('host','zamknij')
})
