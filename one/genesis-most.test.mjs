import test from 'node:test'
import assert from 'node:assert/strict'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {zOne,wykonaj} from './genesis/migracja.mjs'
import {daneOne,zmianyOd,straz,OPERACJE,decyzjaTrenera} from './genesis/most-one.mjs'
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
  assert.equal(d.tozsamosc,true)
  assert.deepEqual(d.organizacje.flatMap(o=>o.osoby.map(a=>a.id+'<'+a.trener)),['demo<demo','b2<demo','s1<solo','f1<'])
  const {osoby,klienci,...reszta}=d.organizacje[0],{osoby:o2,klienci:k2,...oryginal}=dane.organizacje[0]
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
  assert.equal(daneOne(g,dane).organizacje[0].osoby.find(a=>a.id==='b2').zgoda,true,'zakres plan nadal obowiązuje, flaga One zostaje')
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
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
  // Druga relacja zapisywała się i dopiero daneOne odmawiało, więc jedna osoba zatrzymywała cały serwer (IV-SHARED). Odmowa zapada teraz przed zapisem.
  assert.throws(()=>g.polaczZTrenerem('demo',{org:'bm',zawodnik:'b2',trener:'solo'}),kod(409))
  assert.equal(daneOne(g,dane).organizacje[0].osoby.find(a=>a.id==='b2').trener,'demo')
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
  assert.deepEqual(Object.keys(OPERACJE).filter(t=>!['plan','treningi'].includes(OPERACJE[t])).map(t=>[t,OPERACJE[t]]),[['zywienie','zywienie'],['bol','bol'],['odczytBolu','bol']],'dieta i ból mają własne zakresy')
  assert.equal(decyzjaTrenera(g,{konto:'demo',org:'bm',rola:'trener'},'nieznanaOperacja','b2').ok,false,'operacja spoza mapy wymaga obu zakresów')
  g.udzielZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan'],tekst:'zgoda-v2'})
  assert.equal(decyzjaTrenera(g,{konto:'demo',org:'bm',rola:'trener'},'nieznanaOperacja','b2').ok,true)
  assert.equal(decyzjaTrenera(g,{konto:'demo',org:'bm',rola:'zawodnik'},'raportSerii','b2').ok,false)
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

test('dynamiczna tożsamość: nowa organizacja i nowe konta z Genesis dostają strukturę i numery profili',()=>{
  const g=genesis(':memory:',{zegar:()=>t0})
  for(const id of ['tomasz','ania','ela'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.zalozOrganizacje('tomasz',{id:'gorka',nazwa:'Biegi Górka',trener:true})
  for(const id of ['ania','ela'])g.nadajRole('tomasz',{org:'gorka',konto:id,rola:'zawodnik'})
  g.polaczZTrenerem('tomasz',{org:'gorka',zawodnik:'ania',trener:'tomasz'})
  const numery=new Map()
  const numer=(org,konto)=>{const k=org+'/'+konto;if(!numery.has(k))numery.set(k,5+numery.size);return numery.get(k)}
  const d=daneOne(g,dane,{numer})
  assert.deepEqual(d.organizacje.map(o=>[o.id,o.nazwa,o.pakiet,o.osoby.map(a=>a.id+'<'+a.trener+':'+a.zgoda)]),
    [['gorka','Biegi Górka','plus',['ania<tomasz:false','ela<:false']]])
  assert.deepEqual(d.zakresy,[['gorka/ania',5],['gorka/ela',6]])
  assert.deepEqual(d.organizacje[0].klienci.map(k=>k.id),['ania','ela'])
  assert.deepEqual(daneOne(g,dane,{numer}).zakresy,d.zakresy,'numery są stałe przy ponownym budowaniu')
  assert.throws(()=>daneOne(g,dane,{pakiet:'zmyslony'}),kod(400))
  assert.deepEqual(daneOne(g,dane).zakresy,[],'bez przydziału numerów zostają tylko profile próbne')
})

test('nowa osoba zaczyna od pustego tygodnia, a nie od planu, celu i tempa z danych próbnych',()=>{
  const g=swiat()
  g.utworzKonto(SYSTEM,{id:'nowa',nazwa:'Nowa'})
  g.nadajRole(SYSTEM,{org:'bm',konto:'nowa',rola:'zawodnik'})
  const osoby=daneOne(g,dane).organizacje.find(o=>o.id==='bm').osoby,nowa=osoby.find(a=>a.id==='nowa'),znana=osoby.find(a=>a.id==='b2')
  assert.deepEqual([nowa.plan,nowa.cel,nowa.tempo,nowa.metry,nowa.tetno,nowa.historia],[Array(7).fill('Odpoczynek'),null,null,[],null,[]])
  assert.ok(znana.cel>0&&znana.plan.some(t=>t!=='Odpoczynek'),'profile próbne One pozostają bez zmian')
  // Wartości startowe może podać tylko wzorzec One. Reszta profilu wzorcowego i tak nie przechodzi.
  const [podana]=daneOne(g,{...dane,nowaOsoba:{cel:42000,tempo:310,tetno:150,plan:['Rytmy']}}).organizacje[0].osoby.filter(a=>a.id==='nowa')
  assert.deepEqual([podana.cel,podana.tempo,podana.tetno,podana.plan],[42000,310,null,Array(7).fill('Odpoczynek')])
  const p=platforma(daneOne(g,dane,{numer:(o,k)=>({'bm/demo':1,'bm/b2':2,'klub/s1':3,'fit/f1':4})[o+'/'+k]??5}),()=>t0)
  assert.equal(p.wykonaj(p.otworz('nowa','bm','zawodnik'),'wlasne').cel,null)
})

test('nowe studio zaczyna od pustego grafiku, bez stanowisk i bez wejść, a dawne zachowuje zajęcia swojej historii',()=>{
  const g=swiat()
  for(const id of ['tomasz','ania'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
  g.zalozOrganizacje('tomasz',{id:'gorka',nazwa:'Górka'})
  for(const org of ['gorka','bm'])g.nadajRole(SYSTEM,{org,konto:'ania',rola:'zawodnik'})
  const stan=(org,opcje)=>{
    const o=daneOne(g,dane,opcje).organizacje.find(o=>o.id===org)
    return [o.zajecia.map(z=>z.id),o.stanowiska.length,o.klienci.find(k=>k.id==='ania').wejscia]
  }
  assert.deepEqual(stan('gorka'),[[],0,0])
  assert.deepEqual(stan('bm'),[['rano','wieczor'],5,4],'organizacja ze wzorca One pozostaje bez zmian')
  assert.deepEqual(stan('gorka',{przyklady:org=>org==='gorka'}),[['rano','wieczor'],5,4])
  assert.deepEqual(stan('gorka',{przyklady:org=>org!=='gorka'}),[[],0,0])
})

test('powiadomienia tożsamości: właściwy odbiorca, stały identyfikator, bez własnych działań',()=>{
  const g=swiat()
  assert.deepEqual(g.powiadomienia('b2','bm').map(z=>z.typ),['Przypisano trenera','Nadano rolę w organizacji'])
  const przed=g.powiadomienia('b2','bm')
  g.cofnijZgody('b2',{org:'bm',odbiorca:'demo',zakresy:['plan']})
  assert.deepEqual(g.powiadomienia('b2','bm'),przed,'własna decyzja nie jest powiadomieniem dla wykonującego')
  assert.equal(g.powiadomienia('demo','bm')[0].typ,'Zawodnik cofnął zgodę')
  assert.equal(g.powiadomienia('demo','bm')[0].nr.length,64)
  assert.deepEqual(g.powiadomienia('recepcja','bm').map(z=>z.typ),['Nadano rolę w organizacji'])
  const ile=g.powiadomienia('demo','bm').length
  g.nadajRole('demo',{org:'bm',konto:'demo',rola:'pracownik'})
  assert.equal(g.powiadomienia('demo','bm').length,ile,'rola nadana samemu sobie nie jest powiadomieniem')
  assert.deepEqual(g.powiadomienia('b2','fit'),[],'bez członkostwa w organizacji nie ma zdarzeń')
  assert.deepEqual(g.powiadomienia('solo','bm'),[])
  g.opuscOrganizacje('b2',{org:'bm'})
  assert.deepEqual(g.powiadomienia('b2','bm'),[],'po odejściu zdarzenia organizacji znikają')
  assert.equal(g.powiadomienia('demo','bm')[0].typ,'Podopieczny zakończył współpracę')
})

test('pakiet nowej organizacji wybiera One, Genesis go nie zna i nie zgaduje',()=>{
  const g=genesis(':memory:')
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  g.utworzKonto(SYSTEM,{id:'nowy',nazwa:'Nowy Trener'})
  g.zalozOrganizacje('nowy',{id:'solo2',nazwa:'Solo Dwa',trener:true})
  const glowa=g.glowa()
  assert.equal(daneOne(g,dane).organizacje.find(o=>o.id==='solo2').pakiet,'plus')
  assert.equal(daneOne(g,dane,{pakiet:org=>org==='solo2'?'pro':'max'}).organizacje.find(o=>o.id==='solo2').pakiet,'pro')
  assert.equal(daneOne(g,dane,{pakiet:()=>'max'}).organizacje.find(o=>o.id==='bm').pakiet,'plus','organizacja ze wzorca zachowuje swój pakiet')
  assert.throws(()=>daneOne(g,dane,{pakiet:()=>'zloty'}),e=>e.kod===503)
  assert.throws(()=>daneOne(g,dane,{pakiet:'zloty'}),e=>e.kod===400)
  assert.equal(g.glowa(),glowa,'odczyt nie dopisuje zdarzeń')
  g.zmienOrganizacje('nowy',{org:'solo2',nazwa:'Solo Trzy'})
  assert.equal(g.glowa(),glowa+1)
})

test('okres zgody per zakres: każda decyzja zawodnika daje nowy numer, zakresy są niezależne',()=>{
  const g=genesis(':memory:')
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  const okresy=(org='bm',id='b2')=>daneOne(g,dane).organizacje.find(o=>o.id===org).osoby.find(a=>a.id===id).okresy
  assert.deepEqual(okresy(),{plan:1,treningi:1})
  assert.deepEqual(okresy('fit','f1'),{plan:0,treningi:0},'bez trenera nie ma okresu')
  const q={org:'bm',odbiorca:'demo'}
  g.cofnijZgody('b2',{...q,zakresy:['treningi']})
  assert.deepEqual(okresy(),{plan:1,treningi:2})
  g.udzielZgody('b2',{...q,zakresy:['treningi'],tekst:'proba-v2'})
  assert.deepEqual(okresy(),{plan:1,treningi:3},'ponowna zgoda to nowy okres, plan bez zmian')
  g.cofnijZgody('b2',{...q,zakresy:['plan']})
  assert.deepEqual(okresy(),{plan:2,treningi:3})
  g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
  g.zmienTrenera('demo',{org:'bm',zawodnik:'b2',z:'demo',na:'solo'})
  assert.deepEqual(okresy(),{plan:0,treningi:0},'nowy trener zaczyna od zera')
  g.zmienTrenera('demo',{org:'bm',zawodnik:'b2',z:'solo',na:'demo'})
  assert.deepEqual(okresy(),{plan:2,treningi:4},'powrót do trenera nie wraca do starego okresu')
})

// One po zmianie w Genesis czyta tylko organizacje, których ona dotyczy. Wynik musi być taki sam, jak po przeczytaniu całości.
test('odczyt po zmianie: po każdej operacji część złożona z poprzednim stanem jest równa całości',()=>{
  const g=swiat(),pamiec=new Map(),opcje={numer:(o,k)=>({'bm/demo':1,'bm/b2':2,'klub/s1':3,'fit/f1':4})[o+'/'+k]??5+[...(o+k)].reduce((n,z)=>n*31+z.charCodeAt()&0xffffff,7)}
  let od=0,czesciowo=0
  const org=new Map(),kto=new Map()
  const wez=d=>{for(const o of d.organizacje)org.set(o.id,o);for(const k of d.konta)kto.set(k.id,k.role)}
  wez(daneOne(g,dane,{...opcje,pamiec}))
  od=g.glowa()
  let klucz=0
  const rob=(typ,q,autor=SYSTEM)=>{
    if(typ==='usunKonto')g.usunKonto(autor,q,'czesc-'+klucz++);else g[typ](autor,q,'czesc-'+klucz++)
    const z=zmianyOd(g,od,{pamiec,organizacjeKonta:id=>(kto.get(id)??[]).map(r=>r.org)})
    od=g.glowa()
    if(z){czesciowo++;wez(daneOne(g,dane,{...opcje,pamiec,tylko:z.orgi,konta:z.konta}))}
    else{pamiec.clear();kto.clear();wez(daneOne(g,dane,{...opcje,pamiec}))}
    const calosc=daneOne(g,dane,opcje)
    assert.deepEqual([...org.values()].sort((a,b)=>a.id<b.id?-1:1),calosc.organizacje.sort((a,b)=>a.id<b.id?-1:1),typ)
    assert.deepEqual([...kto].filter(([,r])=>r.length).sort(),calosc.konta.filter(k=>k.role.length).map(k=>[k.id,k.role]).sort(),typ)
  }
  rob('utworzKonto',{id:'ola',nazwa:'Ola Próbna'})
  rob('utworzKonto',{id:'tom',nazwa:'Tom Próbny'})
  for(const o of ['bm','klub'])rob('nadajRole',{org:o,konto:'ola',rola:'zawodnik'})
  rob('nadajRole',{org:'klub',konto:'tom',rola:'trener'})
  rob('polaczZTrenerem',{org:'klub',zawodnik:'ola',trener:'tom'})
  rob('udzielZgody',{org:'klub',odbiorca:'tom',zakresy:['plan','treningi'],tekst:'v1'},'ola')
  rob('cofnijZgody',{org:'klub',odbiorca:'tom',zakresy:['plan'],powod:'Próba'},'ola')
  rob('udzielZgody',{org:'klub',odbiorca:'tom',zakresy:['plan'],tekst:'v1'},'ola')
  rob('zmienKonto',{id:'ola',nazwa:'Ola Zmieniona'})
  rob('zmienOrganizacje',{org:'klub',nazwa:'Klub po zmianie'})
  // Zawieszony trener traci dostęp do wszystkich podopiecznych, choć żaden z nich nie jest podmiotem wpisu.
  rob('zawiesKonto',{id:'tom',powod:'Próba'})
  assert.equal(org.get('klub').osoby.find(a=>a.id==='ola').zgoda,false)
  rob('przywrocKonto',{id:'tom'})
  assert.equal(org.get('klub').osoby.find(a=>a.id==='ola').zgoda,true)
  rob('zawiesKonto',{id:'ola',powod:'Próba'})
  rob('przywrocKonto',{id:'ola'})
  rob('odbierzRole',{org:'klub',konto:'tom',rola:'trener',powod:'Próba'})
  rob('odbierzRole',{org:'bm',konto:'ola',rola:'zawodnik',powod:'Próba'})
  rob('usunKonto',{konto:'ola',powod:'decyzja-operatora'})
  assert.ok(czesciowo>=15,'odczyt częściowy naprawdę działał: '+czesciowo)
})
