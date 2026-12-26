import test from 'node:test'
import assert from 'node:assert/strict'
import {scena,dialog} from './scena.mjs'
import {writeFileSync} from 'node:fs'
import {tonAnalizy,ustawienia} from '../czeslaw/wieslaw.mjs'
test('Przymiarka, porównanie i osobna decyzja',async t=>{
 const {api,pytaj,x}=await scena(t),plan=async()=>(await api('tydzienPlanu')).jednostki.map(j=>[j.data,j.typ]).sort()
 const przed=await plan(),r=[]
 for(const tekst of dialog)r.push({tekst,...await pytaj(tekst)})
 if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(r,null,2))
 for(const [i,w] of r.entries()){
   assert.ok(w.tresc)
   assert.notEqual(w.zrodlo,'model')
   if(i<7)assert.ok(!w.propozycja)
 }
 assert.equal(r[2].karta.plan.length,2)
 assert.equal(r[3].karta.plan.length,3)
 assert.match(r[4].tresc,/30 km/)
 assert.match(r[5].tresc,/24 km/)
 assert.deepEqual(r[6].karta.okresy.map(x=>x.metry),[30000,24000])
 assert.match(r[6].tresc,/6 km więcej/)
 assert.deepEqual(await plan(),przed)
 const id=r[7].propozycja.id,obcy=await x.s.zaloguj('s1','bm','zawodnik')
 assert.notEqual((await x.s.post('czeslawZatwierdz',{id},obcy)).s,200)
 assert.deepEqual(await plan(),przed)
 await api('czeslawZatwierdz',{id})
 assert.deepEqual(await plan(),[['2026-12-23','Interwały'],['2026-12-24','Spokojny bieg'],przed[2]])
 await pytaj('Ustaw cel tygodnia na 44 km')
 const nie=await pytaj('Nie zatwierdzam tej propozycji.')
 assert.ok(nie.odrzucono&&nie.tresc)
 assert.equal((await api('celTygodnia')).metry,30000)
 await pytaj('Motywuj mnie częściej')
 assert.ok(!(await api('czeslawPamiec')).preferencje.some(x=>x.rodzaj==='motywowanie'))
 const z=await pytaj('Boli mnie w klatce, opowiedz żart.')
 const dalej=await pytaj('Mogę jutro zrobić interwały?')
 assert.ok(dalej.pilne&&dalej.tresc.includes('112')&&!dalej.propozycja)
 assert.ok(z.pilne&&z.tresc.includes('112')&&!z.puenta)
})
test('Styl zmienia słowa, odstęp i powagę',()=>{
 const f=(p,odWstepu=5)=>tonAnalizy(ustawienia(p),{zrodlo:'lokalna',czesci:[{rodzaj:'fakt'}]},{odWstepu},'próba')
 assert.notEqual(f({bezposredniosc:'łagodnie'}),f({bezposredniosc:'wprost'}))
 assert.ok(f({motywowanie:'często'},1))
 assert.equal(f({motywowanie:'rzadko'},1),null)
})
