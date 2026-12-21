import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {zOne,zHeritage,plan,wykonaj,porownajZOne,TEKST_ONE,ZAKRESY_ONE} from './genesis/migracja.mjs'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'

const t0=Date.parse('2026-12-21T12:00:00Z')
const kod=k=>e=>e.kod===k
const zegar=()=>{let c=t0;return ()=>c++}
const decyzje={wlasciciele:{klub:'solo'}}
const paczka=(d=dane,dec=decyzje)=>({...zOne(d,dec),syntetyczne:true})

test('migracja danych próbnych One: plan, wykonanie, powtórzenie bez zmian i zgodność decyzji z One',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  const p=plan(g,paczka())
  assert.deepEqual(p.podsumowanie,{nowe:28,przeniesione:0,konflikty:0,pominiete:1})
  assert.equal(g.stan().nr,1,'plan niczego nie zapisuje')
  const w=wykonaj(g,paczka())
  assert.equal(w.nowe,28)
  assert.deepEqual(porownajZOne(g,dane),[])
  assert.deepEqual(g.kontekst('demo').role.map(r=>r.org+'/'+r.rola),['bm/trener','bm/wlasciciel','bm/zawodnik','fit/klub'])
  assert.deepEqual(g.kontekst('operator').role,[{org:'platforma',rola:'operator'}])
  assert.deepEqual(g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}).map(z=>[z.zakres,z.wersja,z.stan,z.tekst]),
    ZAKRESY_ONE.map(z=>[z,1,'udzielona',TEKST_ONE]),'przenosimy tylko zakresy udokumentowane w One')
  for(const zakres of ['tetno','odczucia','zywienie','wizyty']){
    assert.equal(g.moze({konto:'demo',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres}).ok,false,zakres)
  }
  assert.deepEqual(g.doPotwierdzenia('b2',{org:'bm'}),['odczucia','tetno','wizyty','zywienie'].map(zakres=>({odbiorca:'demo',zakres})))
  assert.throws(()=>g.doPotwierdzenia(SYSTEM,{org:'bm'}),kod(403))
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['tetno'],tekst:'zgoda-v2'})
  assert.deepEqual(g.doPotwierdzenia('b2',{org:'bm'}).map(x=>x.zakres),['odczucia','wizyty','zywienie'])
  const decyzje=g.decyzjeMigracji(SYSTEM)
  assert.deepEqual(Object.entries(Object.groupBy(decyzje,d=>d.decyzja)).map(([k,v])=>[k,v.length]).sort(),
    [['decyzja-operatora',1],['pominieto',1],['wymaga-potwierdzenia',12]])
  assert.ok(decyzje.some(d=>d.klucz==='org/klub/wlasciciel'&&d.powod.includes('solo')))
  assert.throws(()=>g.decyzjeMigracji('demo'),kod(403))
  assert.deepEqual(g.decyzjeMigracji('operator'),decyzje)
  const nr=g.stan().nr
  const w2=g.sprawdz().skrot
  assert.deepEqual(wykonaj(g,paczka()),{nowe:0,przeniesione:28,konflikty:0,pominiete:1,zdarzenia:0,skrot:w2})
  assert.equal(g.stan().nr,nr)
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('braki źródła nie są zgadywane: bez decyzji operatora rekordy zostają pominięte z powodem',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  const p={...zOne(dane),syntetyczne:true}
  assert.deepEqual(p.pominiete.map(x=>x.klucz),['org/klub','rola/klub/solo/trener','rola/klub/s1/zawodnik','relacja/klub/s1/solo','relacja/fit/f1/fit'])
  wykonaj(g,p)
  assert.throws(()=>g.organizacja('klub'),kod(404))
  assert.deepEqual(porownajZOne(g,dane),[{org:'klub',trener:'solo',zawodnik:'s1',one:true,genesis:false}])
  assert.throws(()=>zOne(dane,{wlasciciele:{klub:'nikt'}}),kod(422))
  const h=genesis(':memory:',{zegar:zegar()})
  wykonaj(h,{...zOne(dane,{wlasciciele:{klub:'solo'},role:[{org:'fit',konto:'fit',rola:'trener'}]}),syntetyczne:true})
  assert.deepEqual(porownajZOne(h,dane),[{org:'fit',trener:'fit',zawodnik:'f1',one:false,genesis:true}],
    'decyzja rozszerzająca dostęp względem One jest widoczna w porównaniu')
})

test('zachowanie po migracji odpowiada platformie One przy cofnięciu i ponowieniu zgody',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  wykonaj(g,paczka())
  const p=platforma(dane,()=>t0)
  const trener=p.otworz('demo','bm','trener'),b2=p.otworz('b2','bm','zawodnik')
  const one=()=>{try{p.wykonaj(trener,'raportSerii',{cel:'b2'});return true}catch(e){assert.equal(e.kod,403);return false}}
  const gen=()=>g.moze({konto:'demo',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok
  assert.deepEqual([one(),gen()],[true,true])
  const rewizja=g.kontekst('demo').rewizja
  p.wykonaj(b2,'zgoda',{tak:false})
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan','treningi']})
  assert.deepEqual([one(),gen()],[false,false])
  assert.ok(g.kontekst('demo').rewizja>rewizja,'sesja trenera związana ze starą rewizją traci ważność')
  p.wykonaj(b2,'zgoda',{tak:true})
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['treningi'],tekst:'zgoda-v2'})
  assert.deepEqual([one(),gen()],[true,true])
  assert.equal(g.moze({konto:'demo',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'zywienie'}).ok,false,
    'Genesis rozróżnia zakresy, których pojedyncza flaga One nie rozróżnia')
  assert.equal(g.moze({konto:'solo',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
  assert.equal(g.moze({konto:'recepcja',rola:'trener',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
  assert.equal(g.moze({konto:'recepcja',rola:'pracownik',org:'bm',akcja:'studio.klienci'}).ok,true)
  assert.equal(g.moze({konto:'admin',rola:'administrator',org:'fit',akcja:'studio.klienci'}).ok,false)
})

test('drugie źródło: te same konta w One i Heritage dają jedno konto z rolami w obu organizacjach',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  wykonaj(g,paczka())
  const her={...zHeritage({org:'proba',nazwa:'Laboratorium Heritage',wlasciciel:'solo',konta:['demo','b2','solo','b3','b4']}),syntetyczne:true}
  assert.deepEqual(plan(g,her).podsumowanie,{nowe:11,przeniesione:0,konflikty:0,pominiete:0})
  wykonaj(g,her)
  assert.deepEqual(g.kontekst('b2').role,[{org:'bm',rola:'zawodnik'},{org:'proba',rola:'zawodnik'}])
  assert.equal(g.kontekst('b2').nazwa,'Zawodnik 02','istniejące konto zachowuje nazwę z pierwszego źródła')
  assert.deepEqual(g.kontekst('b3').role,[{org:'proba',rola:'zawodnik'}])
  assert.equal(g.moze({konto:'demo',rola:'trener',org:'proba',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false,
    'relacja trenerska z jednej organizacji nie przenosi się do drugiej')
  assert.deepEqual(wykonaj(g,her).zdarzenia,0)
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('migracja odmawia: brak oznaczenia, dane wyglądające na rzeczywiste, zmienione źródło, błąd w środku',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  assert.throws(()=>wykonaj(g,zOne(dane,decyzje)),kod(422))
  assert.throws(()=>wykonaj(g,{...paczka(),syntetyczne:'tak'}),kod(422))
  assert.throws(()=>plan(g,{...paczka(),syntetyczne:'tak'}),kod(422))
  assert.throws(()=>plan(g,zOne(dane,decyzje)),kod(422))
  const kopia=structuredClone(dane)
  for(const nazwa of ['jan.kowalski@example.com','5f0c2a9e-1b7d-4c1a-9e2f-0a1b2c3d4e5f','tel 600700800','https://example.com/u/1']){
    kopia.organizacje[0].osoby[0].nazwa=nazwa
    assert.throws(()=>wykonaj(g,paczka(kopia)),kod(422),nazwa)
  }
  assert.equal(g.stan().nr,1)
  const zly=paczka()
  zly.rekordy.push({rodzaj:'rola',klucz:'rola/bm/b2/trener',org:'bm',konto:'nieznane',rola:'trener'})
  assert.throws(()=>wykonaj(g,zly),kod(404))
  assert.equal(g.stan().nr,1,'błąd w środku wycofuje całą paczkę')
  assert.throws(()=>g.kontekst('demo'),kod(404))
  wykonaj(g,paczka())
  const zmienione=structuredClone(dane)
  zmienione.organizacje[0].nazwa='Inna nazwa'
  const nr=g.stan().nr
  assert.throws(()=>wykonaj(g,paczka(zmienione)),e=>e.kod===409&&e.message.includes('org/bm'))
  assert.equal(g.stan().nr,nr)
  assert.equal(g.organizacja('bm').nazwa,'BiegaMy Studio')
  const powt=paczka()
  powt.rekordy.push({...powt.rekordy[0]})
  assert.throws(()=>plan(g,powt),kod(422))
  assert.throws(()=>g.odnotujMigracje('demo',{zrodlo:'x',klucz:'y',skrot:'0'.repeat(64)}),kod(403))
  assert.throws(()=>g.przeniesZgode('b2',{org:'bm',zawodnik:'b2',odbiorca:'demo',zakresy:['plan'],tekst:'t'}),kod(403))
  assert.throws(()=>g.razem('demo',()=>{}),kod(403))
})

test('po migracji zmiany wprowadzane przez użytkowników nie kolidują z ponowieniem paczki',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  wykonaj(g,paczka())
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  g.zmienKonto('b2',{id:'b2',nazwa:'Basia'})
  g.odbierzRole('demo',{org:'bm',konto:'recepcja',rola:'pracownik',powod:'koniec umowy'})
  const nr=g.stan().nr
  assert.equal(wykonaj(g,paczka()).zdarzenia,0)
  assert.equal(g.stan().nr,nr)
  assert.equal(g.kontekst('b2').nazwa,'Basia')
  assert.deepEqual(g.kontekst('recepcja').role,[])
  assert.equal(g.moze({konto:'demo',rola:'trener',org:'bm',akcja:'podopieczny.plan',cel:'b2'}).ok,false)
  const zmieniona={...paczka()}
  zmieniona.decyzje=zmieniona.decyzje.map(d=>d.klucz==='org/klub/wlasciciel'?{...d,powod:'inny powód'}:d)
  assert.throws(()=>wykonaj(g,zmieniona),kod(409),'zapisana decyzja migracyjna nie daje się podmienić')
  assert.equal(g.stan().nr,nr)
})
