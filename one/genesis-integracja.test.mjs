import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {zOne,zHeritage,plan,wykonaj,porownajZOne,TEKST_ONE} from './genesis/migracja.mjs'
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
  assert.equal(g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}).every(z=>z.tekst===TEKST_ONE&&z.wersja===1),true)
  const nr=g.stan().nr
  assert.deepEqual(wykonaj(g,paczka()),{nowe:0,przeniesione:28,konflikty:0,pominiete:1,zdarzenia:0,skrot:w.skrot})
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
  const gen=()=>g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok
  assert.deepEqual([one(),gen()],[true,true])
  const rewizja=g.kontekst('demo').rewizja
  p.wykonaj(b2,'zgoda',{tak:false})
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan','treningi','tetno','odczucia','zywienie','wizyty']})
  assert.deepEqual([one(),gen()],[false,false])
  assert.ok(g.kontekst('demo').rewizja>rewizja,'sesja trenera związana ze starą rewizją traci ważność')
  p.wykonaj(b2,'zgoda',{tak:true})
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['treningi'],tekst:'zgoda-v2'})
  assert.deepEqual([one(),gen()],[true,true])
  assert.equal(g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'zywienie'}).ok,false,
    'Genesis rozróżnia zakresy, których pojedyncza flaga One nie rozróżnia')
  assert.equal(g.moze({konto:'solo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
  assert.equal(g.moze({konto:'recepcja',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false)
  assert.equal(g.moze({konto:'recepcja',org:'bm',akcja:'studio.klienci'}).ok,true)
  assert.equal(g.moze({konto:'admin',org:'fit',akcja:'studio.klienci'}).ok,false)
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
  assert.equal(g.moze({konto:'demo',org:'proba',akcja:'podopieczny.czytaj',cel:'b2',zakres:'treningi'}).ok,false,
    'relacja trenerska z jednej organizacji nie przenosi się do drugiej')
  assert.deepEqual(wykonaj(g,her).zdarzenia,0)
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('migracja odmawia: brak oznaczenia, dane wyglądające na rzeczywiste, zmienione źródło, błąd w środku',()=>{
  const g=genesis(':memory:',{zegar:zegar()})
  assert.throws(()=>wykonaj(g,zOne(dane,decyzje)),kod(422))
  assert.throws(()=>wykonaj(g,{...paczka(),syntetyczne:'tak'}),kod(422))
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
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['tetno']})
  g.zmienKonto('b2',{id:'b2',nazwa:'Basia'})
  g.odbierzRole('demo',{org:'bm',konto:'recepcja',rola:'pracownik',powod:'koniec umowy'})
  const nr=g.stan().nr
  assert.equal(wykonaj(g,paczka()).zdarzenia,0)
  assert.equal(g.stan().nr,nr)
  assert.equal(g.kontekst('b2').nazwa,'Basia')
  assert.deepEqual(g.kontekst('recepcja').role,[])
  assert.equal(g.moze({konto:'demo',org:'bm',akcja:'podopieczny.czytaj',cel:'b2',zakres:'tetno'}).ok,false)
})
