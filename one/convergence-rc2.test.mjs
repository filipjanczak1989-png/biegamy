import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {dluzej,okrazenia,plik,zatwierdzenie,zlecenie,DOPUSZCZENIE} from './convergence/fit-probny.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'

// Scenariusz odbiorowy lokalnej Astry (one/scenariusz-rc2.mjs), słowo w słowo. Ona uruchamia go w kopii połączonej z dawnym Convergence,
// tutaj działa wprost na złożonym kodzie. Zgodność z jej plikiem sprawdza ostatni test.
test('RC2 • operator, nowy klub, interwały, zmiana trenera, prywatna korekta i wycofanie',async t=>{
  const x=await swiat(t),{s,g,st}=x
  const org='nowy-klub',konto='ania'
  g.utworzOrganizacje('op',{id:org,nazwa:'Klub RC',wlasciciel:'ewa'})
  for(const [k,rola] of [['piotr','trener'],['tola','trener'],[konto,'zawodnik']])
    g.nadajRole('ewa',{org,konto:k,rola})
  g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener:'piotr'})
  const wejdz=()=>s.zaloguj(konto,org,'zawodnik')
  const zgoda=async odbiorca=>s.ok('genesis',{typ:'udziel',odbiorca,zakresy:['plan','treningi'],klucz:'z-'+odbiorca},await wejdz())
  await zgoda('piotr')
  const piotr=await s.zaloguj('piotr',org,'trener')
  const start=utc('2026-12-21T07:00:00Z')
  let a=await wejdz()
  for(let i=0;i<2;i++){
    await s.ok('zlecBieg',zlecenie(konto,'2026-12-2'+(1+i),{wersja:i}),piotr)
    await s.ok('importFit',plik(okrazenia(start+i*86400000),{plan:i+1}),a)
    const w=(await s.ok('rejestrFit',{},a)).wpisy[0]
    const q=zatwierdzenie(w,'k'+i)
    if(!i){
      assert.equal(await st('heritage',q,a),403)
      assert.throws(()=>g.dopusc('ewa',{org,...DOPUSZCZENIE}),{kod:403})
      g.dopusc('op',{org,...DOPUSZCZENIE})
    }
    await s.her(a,q)
    await s.her(a,q)
  }
  assert.ok((await x.sport(a)).spelnione.includes('interwalowy_tydz'))
  assert.equal((await s.ok('rejestrFit',{},await x.wejdz(konto))).wpisy.length,0)
  const pierwszy=(await x.dziennik(a)).wpisy.find(w=>w.plan===1)
  const {id}=pierwszy
  await s.ok('zgoda',{tak:false},a)
  a=await wejdz()
  assert.equal((await s.ok('historiaSerii',{},a)).biegi,null)
  const lapy=okrazenia(start,dluzej(5))
  await s.ok('importFit',plik(lapy,{id,nr:13}),a)
  await s.her(a,zatwierdzenie({id,wersja:2,plan:1},'korekta'))
  assert.equal((await x.dziennik(a)).raport.metry,24005)
  g.zmienTrenera('ewa',{org,zawodnik:konto,z:'piotr',na:'tola'})
  await zgoda('tola')
  await x.restart()
  a=await wejdz()
  assert.equal(await st('raportBiegu',{cel:konto},await s.zaloguj('piotr',org,'trener')),403)
  const tola=await s.zaloguj('tola',org,'trener')
  assert.deepEqual((await s.ok('raportBiegu',{cel:konto},tola)).wpisy,[])
  assert.equal((await s.ok('pomiary',{id,plan:1},a)).nr,26)
  x.g.cofnijDopuszczenie('op',{org,bramka:'import-fit',powod:'koniec testu'})
  assert.equal(await st('heritage',zatwierdzenie({id,wersja:2,plan:1},'korekta'),a),403)
  const q=plik(lapy,{id,nr:26,wycofaj:true})
  await s.ok('importFit',q,a)
  await s.ok('importFit',q,a)
  await x.restart()
  a=await wejdz()
  assert.equal((await x.dziennik(a)).raport.metry,12000)
  assert.equal((await x.sport(a)).spelnione.includes('interwalowy_tydz'),false)
})

test('A5/A9 • cel należy do One, ta sama wersja dwóch trenerów nie miesza historycznych pomiarów',async t=>{
  const x=await swiat(t),{s,g}=x
  let a=await x.wejdz('ania')
  const cel=(await x.sport(a)).celOne
  assert.ok(cel>0)
  assert.equal(await x.st('heritage',{typ:'cele',metry:cel+1000,sekundy:3000,dni:1,klucz:'a5'},a),400)
  assert.equal((await x.sport(a)).celOne,cel)
  const start=utc('2026-12-21T07:00:00Z')
  const w=await x.bieg('ania',a,start)
  await s.her(a,zatwierdzenie(w,'a9'))
  g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
  a=await x.wejdz('ania')
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi'],klucz:'n'},a)
  const nowa=await x.wejdz('tola','trener')
  await s.ok('zlecBieg',zlecenie('ania','2026-12-22'),nowa)
  await x.restart()
  a=await x.wejdz('ania')
  const trener=await x.wejdz('tola','trener')
  const kalendarz=(await s.ok('historiaSerii',{},a)).biegi
  assert.deepEqual(kalendarz.plan.map(b=>b.data),['2026-12-22'])
  assert.deepEqual((await s.ok('pomiary',{cel:'ania',plan:1},trener)).wpisy,[])
  const archiwum=await s.ok('pomiary',{id:w.id,plan:1},a)
  assert.equal(archiwum.nr,13)
  assert.equal(archiwum.plik.id,w.id)
  assert.equal((await x.sport(a)).celOne,cel)
  const db=new DatabaseSync(s.katalog+'/klub.sqlite',{readOnly:true})
  try{
    const rows=db.prepare('SELECT trener,wersja,data FROM plan_biegow WHERE org=? AND konto=? ORDER BY data').all('bm','ania')
    assert.deepEqual(rows.map(z=>[z.trener,z.wersja,z.data]),[['piotr',1,'2026-12-21'],['tola',1,'2026-12-22']])
  }finally{db.close()}
})

test('scenariusz jest identyczny z plikiem lokalnej Astry',async()=>{
  const {readFileSync}=await import('node:fs'),czytaj=n=>readFileSync(new URL(n,import.meta.url),'utf8')
  const jej=czytaj('./scenariusz-rc2.mjs').split('\n').slice(1).join('\n').trim()
  assert.ok(jej.length>3000&&czytaj('./convergence-rc2.test.mjs').includes(jej))
})
