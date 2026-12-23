import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {zOne,zHeritage,plan,wykonaj,porownajZOne} from './genesis/migracja.mjs'
import {daneOne} from './genesis/most-one.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'

// Migration Lab: wspólna próba dla Genesis, One i Heritage na danych syntetycznych.
const t0=Date.parse('2026-12-21T12:00:00Z')
const one=()=>({...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
const her=()=>({...zHeritage({org:'proba',nazwa:'Laboratorium Heritage',wlasciciel:'solo',konta:['demo','b2','solo','b3','b4']}),syntetyczne:true})
function tymczasowyGenesis(t){
  // TestContext wykonuje after w kolejności zgłoszenia. Na Windows najpierw zamykamy SQLite.
  let g
  t.after(()=>g?.zamknij())
  g=otworz(plik(t))
  return g
}
function plik(t){
  const d=mkdtempSync(join(tmpdir(),'migracja-'))
  t.after(()=>rmSync(d,{recursive:true,force:true}))
  return join(d,'genesis.sqlite')
}
const otworz=(p,punkt)=>{let c=t0;return genesis(p,{zegar:()=>c++,punkt})}

test('ponowienie i kolejność źródeł: identyfikatory, role i historia są zachowane',t=>{
  const g=tymczasowyGenesis(t)
  wykonaj(g,one())
  wykonaj(g,her())
  const stan=g.stan()
  for(let i=0;i<3;i++){
    assert.equal(wykonaj(g,one()).zdarzenia+wykonaj(g,her()).zdarzenia,0)
  }
  assert.deepEqual(g.stan(),stan)
  const {konta,organizacje}=g.spis(SYSTEM)
  assert.deepEqual(konta,['admin','b2','b3','b4','demo','f1','fit','operator','recepcja','s1','solo'])
  assert.deepEqual(organizacje,['bm','fit','klub','proba'])
  assert.deepEqual(porownajZOne(g,dane),[])
  const p=platforma(daneOne(g,dane),()=>t0)
  for(const k of dane.konta)for(const r of k.role)assert.ok(p.otworz(k.id,r.org,r.rola),k.id+' '+r.org+'/'+r.rola)
  assert.deepEqual(g.historiaCzlonkostwa(SYSTEM,{org:'proba',konto:'b2'}).map(h=>h.typ),['czlonkostwo.nadane'])
  const odwrotnie=tymczasowyGenesis(t)
  wykonaj(odwrotnie,her())
  wykonaj(odwrotnie,one())
  assert.deepEqual(odwrotnie.spis(SYSTEM),g.spis(SYSTEM))
  for(const id of konta)assert.deepEqual(odwrotnie.kontekst(id).role,g.kontekst(id).role,id)
  assert.equal(odwrotnie.kontekst('b2').nazwa,'Zawodnik b2','nazwa pochodzi z pierwszego źródła i nie jest nadpisywana')
  assert.deepEqual(porownajZOne(odwrotnie,dane),[])
})

test('przerwanie w dowolnym miejscu: nic nie zostaje, ponowienie daje ten sam wynik co przebieg bez przerwy',t=>{
  const wzorzec=tymczasowyGenesis(t)
  const pelny=wykonaj(wzorzec,one())
  const cel=wzorzec.migawka()
  for(const po of [1,7,23,pelny.zdarzenia-1]){
    let licznik=0
    const sciezka=plik(t)
    const g=otworz(sciezka,nazwa=>{if(nazwa!=='przed-commit'&&++licznik===po)throw Error('przerwanie')})
    assert.throws(()=>wykonaj(g,one()),/przerwanie/)
    assert.equal(g.stan().nr,1,'po przerwaniu przy zdarzeniu '+po)
    assert.deepEqual(plan(g,one()).podsumowanie.nowe,28)
    g.zamknij()
    const h=otworz(sciezka)
    assert.equal(wykonaj(h,one()).zdarzenia,pelny.zdarzenia)
    assert.equal(h.migawka().replace(/"czas":\d+/g,''),cel.replace(/"czas":\d+/g,''))
    assert.ok(h.sprawdz().ok)
    h.zamknij()
  }
})

test('konflikt źródła zatrzymuje całość, wycofanie przywraca kopię sprzed migracji',t=>{
  const sciezka=plik(t)
  let g=otworz(sciezka)
  wykonaj(g,one())
  const przed=[g.stan(),g.migawka()]
  g.zamknij()
  copyFileSync(sciezka,sciezka+'.kopia')
  g=genesis(sciezka,{zegar:()=>t0+100000})
  const zmienione=structuredClone(dane)
  zmienione.organizacje[1].nazwa='Podmieniona nazwa'
  assert.throws(()=>wykonaj(g,{...zOne(zmienione,{wlasciciele:{klub:'solo'}}),syntetyczne:true}),{kod:409})
  assert.deepEqual([g.stan(),g.migawka()],przed)
  wykonaj(g,her())
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  assert.notDeepEqual(g.stan(),przed[0])
  g.zamknij()
  copyFileSync(sciezka+'.kopia',sciezka)
  g=genesis(sciezka,{zegar:()=>t0+200000})
  assert.deepEqual([g.stan(),g.migawka()],przed,'wycofanie to powrót do kopii pliku, dziennik nie jest przepisywany')
  assert.ok(g.sprawdz().ok)
  assert.throws(()=>g.organizacja('proba'),{kod:404})
  g.odtworz()
  g.zamknij()
})

test('zgody: tylko udokumentowane zakresy, reszta do potwierdzenia, nic nie jest rozszerzane przy ponowieniu',t=>{
  const g=tymczasowyGenesis(t)
  wykonaj(g,one())
  const zgody=()=>g.zgody(SYSTEM,{org:'bm',zawodnik:'b2'}).map(z=>z.zakres+':'+z.stan)
  assert.deepEqual(zgody(),['plan:udzielona','treningi:udzielona'])
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['treningi']})
  wykonaj(g,one())
  assert.deepEqual(zgody(),['plan:udzielona','treningi:udzielona','treningi:cofnieta'],'ponowienie migracji nie przywraca cofniętej zgody')
  assert.equal(g.decyzjeMigracji(SYSTEM).filter(d=>d.decyzja==='wymaga-potwierdzenia').length,12)
  assert.deepEqual(daneOne(g,dane).organizacje[0].osoby.map(a=>[a.id,a.zgoda]),[['demo',true],['b2',true]],'flaga One zostaje, bo zakres plan obowiązuje')
})
