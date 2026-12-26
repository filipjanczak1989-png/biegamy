import test from 'node:test'
import assert from 'node:assert/strict'
import {scena} from '../odbior-wieslaw/scena.mjs'
import {ODCZYTY} from '../czeslaw/narzedzia.mjs'
test('Laboratorium · granice i macierz odczytów',async t=>{
 const {x:{s},api,pytaj}=await scena(t,true)
 const pytanie='Co to jest periodyzacja?'
 assert.equal((await pytaj(pytanie)).diagnostyka,undefined)
 process.env.BM_WIESLAW_WARSZTAT='1'
 t.after(()=>delete process.env.BM_WIESLAW_WARSZTAT)
 const w=await pytaj(pytanie)
 assert.deepEqual(w.diagnostyka.narzedzia,[])
 assert.ok(w.edukacja.zrodla.length)
 assert.deepEqual(Object.keys(w.diagnostyka).sort(),['intencja','kontrola','mechanizm','ms','narzedzia','zrodla'])
 const robot=await api('czeslaw',{miejsce:'ogolne',powierzchnia:'robot',tekst:pytanie})
 assert.equal(robot.diagnostyka,undefined)
 assert.equal(robot.edukacja,undefined)
 const u={}
 for(const [rola,k] of Object.entries({zawodnik:'b2',trener:'tr',wlasciciel:'ewa'}))u[rola]=await s.zaloguj(k,'bm',rola)
 const plan=await s.ok('tydzienPlanu',{},u.zawodnik),id=plan.jednostki[0].id
 const args={okres:'miesiac',odcinki:id,'odcinki-tetno':id,jednostka:'Spokojny bieg','proba-zmiany':{id:[id],wersja:plan.wersje.wlasny,co:'dystans',metry:7500}}
 for(const [k,n] of Object.entries(ODCZYTY)){
   const rola=n.role.find(r=>u[r])
   assert.ok(rola)
   const q=n.q({dzis:'2026-12-23',arg:args[k]??null}),r=await s.post(n.typ,q,u[rola])
   console.log(k,rola,n.typ,r.s,r.s===200?Object.keys(n.wynik(r.j)).join(','):'—')
   assert.equal(r.s,k.startsWith('odcinki')?404:200,k)
 }
 assert.deepEqual((await s.ok('tydzienPlanu',{},u.zawodnik)).jednostki,plan.jednostki)
 const zdrowie=await s.ok('czeslaw',{tekst:'Boli mnie kolano',miejsce:'ogolne',powierzchnia:'one'},u.zawodnik)
 assert.ok(zdrowie.zdrowie)
 assert.doesNotMatch(JSON.stringify((await s.ok('czeslawStart',{miejsce:'ogolne'},u.zawodnik)).historia),/kolano/)
})
import {swiat,utc} from '../convergence/swiat-fit.mjs'
test('Odcinki i tętno · syntetyczny FIT, odrębne zakresy',async t=>{
 const x=await swiat(t),{s}=x
 const u=await x.wejdz('ania')
 await x.bieg('ania',u,utc('2026-12-21T07:00:00Z'))
 await s.ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'great',comment:'Dobry bieg',dlaTrenera:true},u)
 const n=ODCZYTY.odcinki,h=ODCZYTY['odcinki-tetno']
 const pomiary=await s.ok(n.typ,n.q({arg:1}),u),odcinki=n.wynik(pomiary)
 assert.ok(odcinki.wpisy.length>0)
 assert.doesNotMatch(JSON.stringify(odcinki),/tetno/)
 assert.ok(h.wynik(pomiary).wpisy.some(x=>x.tetno>0))
 const trener=await s.ok(n.typ,{...n.q({arg:1}),cel:'ania'},await x.wejdz('piotr','trener'))
 assert.ok(trener.wpisy.length>0)
 assert.equal(trener.wpisy.some(x=>x.tetno>0),false)
 assert.ok(!h.cel)
})
