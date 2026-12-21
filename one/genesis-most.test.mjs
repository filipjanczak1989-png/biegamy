import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {zOne,wykonaj} from './genesis/migracja.mjs'
import {daneOne,straz,OPERACJE} from './genesis/most-one.mjs'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'

const t0=Date.parse('2026-12-21T12:00:00Z')
const kod=k=>e=>e.kod===k
function swiat(){
  let czas=t0
  const g=genesis(':memory:',{zegar:()=>czas++})
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  return g
}
const wszystkie=['plan','treningi']

test('dane One odtworzone z Genesis są równoważne oryginałowi i uruchamiają platformę',()=>{
  const g=swiat()
  const d=daneOne(g,dane)
  const uproszczone=x=>({konta:x.konta.map(k=>[k.id,k.role.map(r=>r.org+'/'+r.rola+'/'+r.miejsca).sort()]).sort(),
    osoby:x.organizacje.map(o=>[o.id,o.nazwa,o.osoby.map(a=>[a.id,a.nazwa,a.zgoda])])})
  const oczekiwane=uproszczone(dane)
  oczekiwane.konta.find(k=>k[0]==='solo')[1].push('klub/wlasciciel/a')
  oczekiwane.konta.find(k=>k[0]==='solo')[1].sort()
  oczekiwane.osoby.find(o=>o[0]==='fit')[2][0][2]=false
  assert.deepEqual(uproszczone(d),oczekiwane)
  assert.deepEqual(d.organizacje.flatMap(o=>o.osoby.map(a=>a.id+'<'+a.trener)),['demo<demo','b2<demo','s1<solo','f1<'])
  const {osoby,konta,...reszta}=d.organizacje[0],{osoby:o2,...oryginal}=dane.organizacje[0]
  assert.deepEqual(reszta,oryginal,'grafik, sprzęt, pakiet i marka pochodzą bez zmian z One')
  const p=platforma(d,()=>t0)
  const s=p.otworz('demo','bm','trener')
  assert.equal(p.wykonaj(s,'decyzjePlanu',{cel:'b2'}).nazwa,'Zawodnik 02')
  assert.throws(()=>p.otworz('b2','bm','trener'),kod(403))
  assert.throws(()=>daneOne(g,{}),kod(400))
})

test('zmiana w Genesis jest widoczna w kolejnym zestawie danych One',()=>{
  const g=swiat()
  g.zmienKonto('b2',{id:'b2',nazwa:'Basia'})
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['treningi']})
  g.odbierzRole('demo',{org:'bm',konto:'recepcja',rola:'pracownik',powod:'koniec umowy'})
  const d=daneOne(g,dane)
  const b2=d.organizacje[0].osoby.find(a=>a.id==='b2')
  assert.deepEqual([b2.nazwa,b2.zgoda,b2.trener],['Basia',false,'demo'])
  assert.equal(d.organizacje[0].klienci.find(k=>k.id==='b2').nazwa,'Basia')
  assert.deepEqual(d.konta.find(k=>k.id==='recepcja').role,[])
  const p=platforma(d,()=>t0)
  assert.throws(()=>p.otworz('recepcja','bm','pracownik'),kod(403))
  assert.throws(()=>p.wykonaj(p.otworz('demo','bm','trener'),'raportSerii',{cel:'b2'}),kod(403))
  g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
  g.polaczZTrenerem('demo',{org:'bm',zawodnik:'b2',trener:'solo'})
  assert.throws(()=>daneOne(g,dane),e=>e.kod===409&&e.message.includes('bm/b2'))
  g.opuscOrganizacje('b2',{org:'bm'})
  const po=daneOne(g,dane)
  assert.deepEqual(po.organizacje[0].osoby.map(a=>a.id),['demo'],'profil bez roli zawodnika znika z danych One')
  assert.deepEqual(po.organizacje[0].klienci.map(k=>k.id),['demo'])
  const pusty=genesis(':memory:')
  assert.deepEqual(daneOne(pusty,dane).organizacje,[],'organizacja nieznana Genesis nie powstaje w One')
})

test('straż sesji: zakresy zgody Genesis obowiązują w operacjach trenera One',()=>{
  const g=swiat()
  const p=platforma(daneOne(g,dane),()=>t0),s=straz(g,p)
  const trener=s.otworz('demo','bm','trener')
  assert.equal(s.wykonaj(trener,'decyzjePlanu',{cel:'b2'}).nazwa,'Zawodnik 02')
  assert.ok(s.wykonaj(trener,'raportSerii',{cel:'b2'}))
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  assert.throws(()=>s.wykonaj(trener,'raportSerii',{cel:'b2'}),kod(401),'stara sesja pada po zmianie zgody')
  assert.throws(()=>p.wykonaj(trener,'raportSerii',{cel:'b2'}),kod(401),'sesja jest zamknięta także w samej platformie')
  const nowa=s.otworz('demo','bm','trener')
  assert.ok(s.wykonaj(nowa,'raportSerii',{cel:'b2'}),'zakres treningi nadal obowiązuje')
  for(const typ of ['decyzjePlanu','szkic','zatwierdz','odrzuc']){
    assert.throws(()=>s.wykonaj(nowa,typ,{cel:'b2'}),e=>e.kod===403&&e.message==='brak zgody',typ)
  }
  assert.throws(()=>s.wykonaj(nowa,'raportSerii',{cel:'f1'}),kod(403))
  assert.throws(()=>s.wykonaj(nowa,'raportSerii',{}),kod(403))
  assert.throws(()=>s.wykonaj(nowa,'raportSerii',null),kod(403))
  assert.deepEqual(Object.keys(OPERACJE).filter(t=>!['plan','treningi'].includes(OPERACJE[t])),[])
})

test('straż sesji: utrata roli, zawieszenie i koniec relacji zamykają sesję przy następnym żądaniu',()=>{
  const g=swiat()
  g.utworzKonto(SYSTEM,{id:'op2',nazwa:'Operator próbny'})
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op2',rola:'operator'})
  const p=platforma(daneOne(g,dane),()=>t0),s=straz(g,p)
  assert.throws(()=>s.otworz('b2','bm','trener'),kod(403))
  assert.throws(()=>s.otworz('nikt','bm','zawodnik'),kod(404))
  assert.throws(()=>s.wykonaj('zmyslony','wlasne'),kod(401))
  const rec=s.otworz('recepcja','bm','pracownik')
  assert.ok(s.wykonaj(rec,'studio').klienci.length)
  g.odbierzRole('demo',{org:'bm',konto:'recepcja',rola:'pracownik',powod:'koniec umowy'})
  assert.throws(()=>s.wykonaj(rec,'studio'),kod(401))
  assert.throws(()=>s.otworz('recepcja','bm','pracownik'),kod(403))
  const b2=s.otworz('b2','bm','zawodnik')
  assert.equal(s.wykonaj(b2,'wlasne').nazwa,'Zawodnik 02')
  g.zawiesKonto('op2',{id:'b2',powod:'weryfikacja'})
  assert.throws(()=>s.wykonaj(b2,'wlasne'),kod(401))
  assert.throws(()=>s.otworz('b2','bm','zawodnik'),kod(403))
  g.przywrocKonto('op2',{id:'b2'})
  const znowu=s.otworz('b2','bm','zawodnik'),trener=s.otworz('demo','bm','trener')
  assert.equal(s.sprawdz(trener).rola,'trener')
  g.rozlaczZTrenerem('b2',{org:'bm',zawodnik:'b2',trener:'demo',powod:'zmiana trenera'})
  for(const id of [znowu,trener])assert.throws(()=>s.wykonaj(id,id===trener?'pulpit':'wlasne'),kod(401))
  const po=s.otworz('demo','bm','trener')
  assert.throws(()=>s.wykonaj(po,'raportSerii',{cel:'b2'}),e=>e.kod===403&&e.message==='brak relacji')
  s.zamknij(po)
  assert.throws(()=>s.wykonaj(po,'pulpit'),kod(401))
})

test('zmiana dostępu w trakcie operacji One nie zwraca wyniku',()=>{
  const g=swiat()
  const p=platforma(daneOne(g,dane),()=>t0)
  const opozniona={otworz:p.otworz,zamknij:p.zamknij,wykonaj:(id,typ,q)=>{
    const w=p.wykonaj(id,typ,q)
    g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:wszystkie})
    return w
  }}
  const s=straz(g,opozniona),trener=s.otworz('demo','bm','trener')
  assert.throws(()=>s.wykonaj(trener,'raportSerii',{cel:'b2'}),kod(401))
})
