import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync,readdirSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM,NAZWA_USUNIETEGO} from './genesis/genesis.mjs'
import {kanon,skrot,USUWALNE,TYPY} from './genesis/zdarzenia.mjs'
import {plan,wykonaj} from './genesis/migracja.mjs'

const t0=Date.UTC(2026,11,22,8)
const kod=k=>e=>e.kod===k
const JA={konto:'ola',powod:'decyzja-uzytkownika'}
const odcisk=podmiot=>skrot('podmiot\ntest\n'+podmiot)
// Każda treść Oli ma własny znacznik. Po usunięciu żaden nie może istnieć nigdzie w pliku.
const KANARKI=['Kanarek Pierwszy','Kanarek Drugi','kanarek cofnięcia','kanarek odejścia','kanarek zawieszenia','sub-kanarek',odcisk('sub-kanarek'),odcisk('sub-kanarek-2'),
  skrot(kanon(['zmienKonto',{id:'ola',nazwa:'Kanarek Drugi'}])),skrot('Kanarek Pierwszy'),'c'.repeat(64)]
function swiat(t){
  const dir=mkdtempSync(join(tmpdir(),'usuwanie-'))
  const x={dir,plik:join(dir,'genesis.sqlite'),czas:t0}
  x.zamknij=()=>{
    x.g?.zamknij()
    x.g=null
  }
  t.after(()=>{
    x.zamknij()
    rmSync(dir,{recursive:true,force:true})
  })
  x.otworz=opcje=>x.g=genesis(x.plik,{zegar:()=>x.czas++,...opcje})
  const g=x.otworz()
  g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Kanarek Pierwszy'},'k-ola')
  for(const [id,nazwa] of [['ewa','Ewa Zostaje'],['tom','Tomasz Zostaje'],['iza','Iza Zostaje'],['op','Operator Zostaje']])g.utworzKonto(SYSTEM,{id,nazwa},'k-'+id)
  g.nadajRole(SYSTEM,{org:'platforma',konto:'op',rola:'operator'})
  for(const org of ['studio','klub'])g.utworzOrganizacje(SYSTEM,{id:org,nazwa:'Organizacja '+org,wlasciciel:'ewa'})
  g.nadajRole('ewa',{org:'studio',konto:'tom',rola:'trener'})
  for(const konto of ['ola','iza'])g.nadajRole('ewa',{org:'studio',konto,rola:'zawodnik'})
  g.nadajRole('ewa',{org:'klub',konto:'ola',rola:'zawodnik'})
  for(const zawodnik of ['ola','iza'])g.polaczZTrenerem('ewa',{org:'studio',zawodnik,trener:'tom'})
  for(const z of ['ola','iza'])g.udzielZgody(z,{org:'studio',odbiorca:'tom',zakresy:['plan','treningi'],tekst:'zgoda-v1'})
  g.cofnijZgody('ola',{org:'studio',odbiorca:'tom',zakresy:['treningi'],powod:'kanarek cofnięcia'})
  g.cofnijZgody('iza',{org:'studio',odbiorca:'tom',zakresy:['treningi'],powod:'powód Izy zostaje'})
  g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'test',podmiot:'sub-kanarek'})
  g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'test',podmiot:'sub-kanarek-2'})
  g.powiazKonto(SYSTEM,{konto:'iza',dostawca:'test',podmiot:'sub-iza'})
  g.zmienKonto('ola',{id:'ola',nazwa:'Kanarek Drugi'},'n-1')
  g.odbierzRole('ewa',{org:'klub',konto:'ola',rola:'zawodnik',powod:'kanarek odejścia'})
  g.zapros('ewa',{org:'klub',konto:'ola',rola:'pracownik'})
  g.zawiesKonto('op',{id:'ola',powod:'kanarek zawieszenia'})
  g.przywrocKonto('op',{id:'ola'})
  g.odnotujMigracje(SYSTEM,{zrodlo:'proba',klucz:'rola/studio/ola/zawodnik',skrot:'c'.repeat(64)})
  g.odnotujMigracje(SYSTEM,{zrodlo:'proba',klucz:'rola/studio/iza/zawodnik',skrot:'d'.repeat(64)})
  return x
}
// Wszystkie pliki bazy, także ewentualny dziennik SQLite, jako surowe bajty.
const bajty=x=>Buffer.concat(readdirSync(x.dir).map(n=>readFileSync(join(x.dir,n))))
const sql=(x,polecenie,...a)=>{const db=new DatabaseSync(x.plik);try{return db.prepare(polecenie).all(...a)}finally{db.close()}}

test('usunięcie konta: treść osobowa znika z pliku co do bajtu, dziennik i projekcje pozostają zgodne',t=>{
  const x=swiat(t),{g}=x
  const przed=sql(x,'SELECT * FROM g_zdarzenia ORDER BY nr')
  // Sama próba jest coś warta tylko wtedy, gdy znaczniki rzeczywiście są w pliku.
  for(const k of ['Kanarek Pierwszy','Kanarek Drugi','kanarek cofnięcia','kanarek odejścia','kanarek zawieszenia',odcisk('sub-kanarek'),'c'.repeat(64)])assert.ok(bajty(x).includes(k),k)
  assert.ok(!bajty(x).includes('sub-kanarek'),'identyfikator od dostawcy nigdy nie trafia do bazy')
  assert.ok(!bajty(x).includes(skrot(kanon(['zmienKonto',{id:'ola',nazwa:'Kanarek Drugi'}]))),'skrót żądania bez soli też nie')
  const w=g.usunKonto('ola',JA,'usun-1')
  assert.equal(w.powtorzenie,false)
  x.zamknij()
  const po=bajty(x)
  for(const k of KANARKI)assert.ok(!po.includes(k),'po usunięciu nie ma: '+k)
  for(const k of ['Ewa Zostaje','Tomasz Zostaje','Iza Zostaje','powód Izy zostaje',odcisk('sub-iza'),'d'.repeat(64)])assert.ok(po.includes(k),'cudza treść zostaje: '+k)
  assert.deepEqual(sql(x,'SELECT * FROM g_zdarzenia WHERE nr<=? ORDER BY nr',przed.length),przed,'żadne zdarzenie nie zostało przepisane')
  const h=x.otworz()
  assert.ok(h.sprawdz().ok,JSON.stringify(h.sprawdz()))
  h.odtworz()
  assert.deepEqual({...h.kontekst('ola'),rewizja:0},{konto:'ola',nazwa:NAZWA_USUNIETEGO,stan:'usuniete',rewizja:0,role:[]})
  assert.equal(h.kontoPodmiotu('test','sub-kanarek'),null)
  assert.ok(!h.spis(SYSTEM).konta.includes('ola'))
  assert.deepEqual(h.podopieczni('tom','studio','plan'),['iza'])
  for(const akcja of ['podopieczny.plan','podopieczny.czytaj'])assert.equal(h.moze({konto:'tom',org:'studio',rola:'trener',akcja,cel:'ola',zakres:'plan'}).ok,false)
  assert.equal(h.moze({konto:'ola',org:'studio',rola:'zawodnik',akcja:'wlasne.czytaj'}).ok,false)
  assert.deepEqual(h.zaproszeniaOrganizacji('ewa','klub').map(z=>z.stan),['cofniete'])
  assert.deepEqual(h.historiaCzlonkostwa('ewa',{org:'klub',konto:'ola'}).map(z=>z.powod),[null,null],'historia ról zostaje, powód już nie')
  assert.ok(h.powiadomienia('tom','studio').some(p=>p.typ==='Podopieczny zakończył współpracę'))
  // Dowód udzielenia i cofnięcia zgód zostaje pod numerem konta, bez powodu wpisanego przez osobę.
  assert.deepEqual(h.zgody(SYSTEM,{org:'studio',zawodnik:'ola'}).map(z=>[z.zakres,z.stan]),[['plan','udzielona'],['plan','cofnieta'],['treningi','udzielona'],['treningi','cofnieta']])
  assert.deepEqual(h.usuniecia('op').map(u=>[u.konto,u.powod,u.mapa]),[['ola','decyzja-uzytkownika',null]])
  assert.throws(()=>h.usuniecia('ewa'),kod(403))
})

test('kto może usunąć konto: osoba tylko siebie, operator i system tylko z własnym powodem',t=>{
  const x=swiat(t),{g}=x
  const nr=g.stan().nr
  for(const [autor,q,k] of [['tom',JA,403],['ewa',JA,403],['iza',JA,403],['op',JA,403],[SYSTEM,JA,403],['ola',{konto:'iza',powod:'decyzja-uzytkownika'},403],
    ['ola',{konto:'ola',powod:'decyzja-operatora'},403],['op',{konto:'op',powod:'decyzja-operatora'},403],['ewa',{konto:'ola',powod:'decyzja-operatora'},403],
    ['op',{konto:'ola',powod:'odtworzenie-kopii'},403],['op',{konto:'ola',powod:'konto-macierzyste'},403],['ola',{konto:'ola',powod:'bo tak'},400],['ola',{...JA,cos:1},400],
    ['ola',{konto:'ola'},400],['ola',null,400],['nikt',{konto:'nikt',powod:'decyzja-uzytkownika'},403],['op',{konto:'nikt',powod:'decyzja-operatora'},404]]){
    assert.throws(()=>g.usunKonto(autor,q),kod(k),String(autor)+JSON.stringify(q))
  }
  assert.equal(g.stan().nr,nr)
  g.zawiesKonto('op',{id:'iza',powod:'weryfikacja'})
  assert.throws(()=>g.usunKonto('iza',{konto:'iza',powod:'decyzja-uzytkownika'}),kod(403),'zawieszona osoba składa wniosek u operatora')
  g.usunKonto('op',{konto:'iza',powod:'decyzja-operatora'})
  g.usunKonto(SYSTEM,{konto:'ola',powod:'konto-macierzyste'})
  assert.deepEqual(g.usuniecia(SYSTEM).map(u=>[u.konto,u.powod]),[['iza','decyzja-operatora'],['ola','konto-macierzyste']])
  assert.ok(g.sprawdz().ok)
})

test('treść wpisana przez usuniętą osobę o kimś innym też znika, a fakt i autorstwo pod numerem zostają',t=>{
  const x=swiat(t),{g}=x
  g.nadajRole('ewa',{org:'studio',konto:'tom',rola:'administrator'})
  g.odbierzRole('tom',{org:'studio',konto:'iza',rola:'zawodnik',powod:'uwaga trenera o Izie'})
  g.rozlaczZTrenerem('ola',{org:'studio',zawodnik:'ola',trener:'tom',powod:'uwaga Oli o trenerze'})
  assert.ok(bajty(x).includes('uwaga trenera o Izie')&&bajty(x).includes('uwaga Oli o trenerze'))
  g.usunKonto('tom',{konto:'tom',powod:'decyzja-uzytkownika'})
  assert.ok(!bajty(x).includes('uwaga trenera o Izie'),'autor usunięty')
  assert.ok(!bajty(x).includes('uwaga Oli o trenerze'),'druga strona usunięta')
  const wpis=g.historiaCzlonkostwa('iza',{org:'studio',konto:'iza'}).at(-1)
  assert.deepEqual([wpis.typ,wpis.autor,wpis.powod],['czlonkostwo.odebrane','tom',null])
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('organizacja nie zostaje bez właściciela, a platforma bez operatora',t=>{
  const x=swiat(t),{g}=x
  const ja=konto=>({konto,powod:'decyzja-uzytkownika'})
  assert.deepEqual(g.przeszkodyUsuniecia('ewa',{konto:'ewa'}).map(p=>[p.org,p.powod]),[['klub','Ostatni właściciel'],['studio','Ostatni właściciel']])
  assert.throws(()=>g.usunKonto('ewa',ja('ewa')),e=>e.kod===409&&e.message==='Ostatni właściciel')
  assert.throws(()=>g.usunKonto('op',ja('op')),e=>e.kod===409&&e.message==='Ostatni operator')
  assert.throws(()=>g.przeszkodyUsuniecia('tom',{konto:'ewa'}),kod(403))
  // Droga pierwsza: przekazanie własności.
  g.nadajRole('ewa',{org:'studio',konto:'tom',rola:'wlasciciel'})
  // Droga druga: zamknięcie organizacji, w której nie ma już innych osób.
  for(const [autor,org,k] of [['tom','klub',403],['op','klub',403],[SYSTEM,'klub',400],['ewa','studio',409],['ewa','brak',403]])assert.throws(()=>g.zamknijOrganizacje(autor,{org}),kod(k),String(autor)+org)
  g.zapros('ewa',{org:'klub',konto:'iza',rola:'trener'})
  g.zamknijOrganizacje('ewa',{org:'klub'})
  assert.equal(g.organizacja('klub').stan,'zamknieta')
  assert.deepEqual(g.zaproszeniaKonta('iza'),[],'oczekujące zaproszenia są cofnięte')
  assert.throws(()=>g.odpowiedzNaZaproszenie('iza',{org:'klub',rola:'trener',tak:true}),kod(404))
  assert.throws(()=>g.nadajRole(SYSTEM,{org:'klub',konto:'iza',rola:'wlasciciel'}),kod(404),'do zamkniętej organizacji nikt nie wraca')
  assert.throws(()=>g.zmienOrganizacje(SYSTEM,{org:'klub',nazwa:'Nowa'}),kod(404))
  assert.throws(()=>g.dopusc(SYSTEM,{org:'klub',bramka:'import-fit',tryb:'syntetyczny',powod:'x'}),kod(404))
  assert.throws(()=>g.zalozOrganizacje('iza',{id:'klub',nazwa:'Przejęta'}),kod(409))
  assert.deepEqual(g.przeszkodyUsuniecia('ewa',{konto:'ewa'}),[])
  g.usunKonto('ewa',ja('ewa'))
  assert.deepEqual(g.czlonkowie('tom','studio').filter(c=>c.rola==='wlasciciel').map(c=>c.konto),['tom'])
  // Po odtworzeniu starszej kopii system ponawia usunięcie nawet wtedy, gdy kopia nie zna przekazania własności.
  assert.throws(()=>g.usunKonto(SYSTEM,{konto:'tom',powod:'decyzja-operatora'}),kod(409))
  g.usunKonto(SYSTEM,{konto:'tom',powod:'odtworzenie-kopii'})
  assert.deepEqual(g.czlonkowie(SYSTEM,'studio').map(c=>c.konto),['iza','ola'].sort())
  g.nadajRole('op',{org:'studio',konto:'iza',rola:'wlasciciel'})
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('usunięte konto nie wraca: ani przez polecenia, ani przez stare klucze, ani przez ponowną migrację',t=>{
  const x=swiat(t),{g}=x
  const zrodlo=rekordy=>({zrodlo:'proba-2',syntetyczne:true,pominiete:[],decyzje:[],rekordy})
  const stare=[{rodzaj:'konto',klucz:'konto/ola',id:'ola',nazwa:'Kanarek Drugi'},{rodzaj:'konto',klucz:'konto/iza',id:'iza',nazwa:'Iza Zostaje'},
    {rodzaj:'rola',klucz:'rola/studio/ola/zawodnik',org:'studio',konto:'ola',rola:'zawodnik'}]
  wykonaj(g,zrodlo(stare))
  g.usunKonto('ola',JA,'usun-1')
  assert.equal(g.usunKonto(SYSTEM,{konto:'iza',powod:'decyzja-operatora'},'usun-2').powtorzenie,false)
  assert.equal(g.usunKonto(SYSTEM,{konto:'iza',powod:'decyzja-operatora'},'usun-2').powtorzenie,true,'ponowienie tego samego żądania jest obojętne')
  const nr=g.stan().nr
  for(const [opis,fn,k] of [
    ['drugie usunięcie',()=>g.usunKonto('op',{konto:'ola',powod:'decyzja-operatora'}),404],
    ['nowa nazwa',()=>g.zmienKonto(SYSTEM,{id:'ola',nazwa:'Wraca'}),404],
    ['przywrócenie',()=>g.przywrocKonto('op',{id:'ola'}),409],
    ['powiązanie',()=>g.powiazKonto(SYSTEM,{konto:'ola',dostawca:'test',podmiot:'nowy'}),404],
    ['rola',()=>g.nadajRole('ewa',{org:'studio',konto:'ola',rola:'zawodnik'}),404],
    ['zaproszenie',()=>g.zapros('ewa',{org:'studio',konto:'ola',rola:'zawodnik'}),404],
    ['to samo konto od nowa',()=>g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Druga'}),409],
    ['własne polecenie',()=>g.zmienKonto('ola',{id:'ola',nazwa:'Ja'}),403],
    ['zgoda po usunięciu',()=>g.udzielZgody('ola',{org:'studio',odbiorca:'tom',zakresy:['plan'],tekst:'zgoda-v1'}),403],
    ['eksport',()=>g.eksport('ola',{konto:'ola'}),403],['eksport systemowy',()=>g.eksport(SYSTEM,{konto:'ola'}),404]
  ])assert.throws(fn,kod(k),opis)
  // Klucz operacji, której sól skasowano, oznacza "już wykonano". Niczego nie powtarza i nie zdradza treści.
  assert.deepEqual(g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Kanarek Pierwszy'},'k-ola'),{powtorzenie:true,zdarzenia:0})
  assert.deepEqual(g.utworzKonto(SYSTEM,{id:'ola',nazwa:'Zgadywana'},'k-ola'),{powtorzenie:true,zdarzenia:0})
  assert.equal(g.stan().nr,nr)
  // Stare źródło, także z nowymi rekordami, które wymieniają usunięte konto.
  const nowe=[...stare,{rodzaj:'konto',klucz:'konto/nowa',id:'nowa',nazwa:'Nowa'},{rodzaj:'rola',klucz:'rola/klub/ola/zawodnik',org:'klub',konto:'ola',rola:'zawodnik'},
    {rodzaj:'relacja',klucz:'relacja/studio/ola/tom',org:'studio',zawodnik:'ola',trener:'tom'}]
  assert.deepEqual(plan(g,zrodlo(nowe)).podsumowanie,{nowe:1,przeniesione:0,konflikty:0,pominiete:0,usuniete:5})
  wykonaj(g,zrodlo(nowe))
  assert.equal(g.kontekst('nowa').nazwa,'Nowa')
  assert.equal(g.kontekst('ola').stan,'usuniete')
  // Ta sama osoba może zacząć od nowa. Nowe konto nie ma nic wspólnego ze starym.
  g.zarejestruj(SYSTEM,{id:'ola2',nazwa:'Ola od nowa',dostawca:'test',podmiot:'sub-kanarek'})
  assert.equal(g.kontoPodmiotu('test','sub-kanarek'),'ola2')
  assert.deepEqual(g.kontekst('ola2').role,[])
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('awaria w trakcie usuwania niczego nie zostawia w połowie',t=>{
  const x=swiat(t)
  x.zamknij()
  for(const miejsce of ['przed-commit','konto.usuniete','relacja.zakonczona']){
    let awaria=true
    const g=x.otworz({punkt:p=>{if(awaria&&p===miejsce)throw Error('awaria')}})
    const nr=g.stan().nr,tresci=sql(x,'SELECT count(*) n FROM g_tresci')[0].n
    assert.throws(()=>g.usunKonto('ola',JA),/awaria/)
    assert.deepEqual([g.stan().nr,sql(x,'SELECT count(*) n FROM g_tresci')[0].n,g.kontekst('ola').nazwa],[nr,tresci,'Kanarek Drugi'])
    awaria=false
    assert.ok(g.sprawdz().ok)
    x.zamknij()
  }
})

test('wyczyszczenie modułów: każde usunięcie czeka na potwierdzenie według wersji mapy danych',t=>{
  const x=swiat(t),{g}=x
  assert.throws(()=>g.odnotujWyczyszczenie(SYSTEM,{konto:'ola',mapa:1}),kod(409),'konto nieusunięte')
  g.usunKonto('ola',JA)
  assert.throws(()=>g.odnotujWyczyszczenie('op',{konto:'ola',mapa:1}),kod(403))
  assert.throws(()=>g.odnotujWyczyszczenie(SYSTEM,{konto:'ola',mapa:0}),kod(400))
  assert.throws(()=>g.doWyczyszczenia('op',{mapa:1}),kod(403))
  assert.deepEqual(g.doWyczyszczenia(SYSTEM,{mapa:1}),['ola'])
  g.odnotujWyczyszczenie(SYSTEM,{konto:'ola',mapa:1})
  assert.deepEqual(g.doWyczyszczenia(SYSTEM,{mapa:1}),[])
  assert.throws(()=>g.odnotujWyczyszczenie(SYSTEM,{konto:'ola',mapa:1}),kod(409))
  // Nowa wersja mapy, na przykład po dodaniu tabeli, każe wyczyścić ponownie.
  assert.deepEqual(g.doWyczyszczenia(SYSTEM,{mapa:2}),['ola'])
  g.odnotujWyczyszczenie(SYSTEM,{konto:'ola',mapa:2})
  assert.deepEqual(g.usuniecia(SYSTEM).map(u=>[u.konto,u.mapa]),[['ola',2]])
  assert.ok(g.sprawdz().ok)
  g.odtworz()
})

test('manipulacja treścią obok dziennika jest wykrywana',t=>{
  const x=swiat(t)
  x.g.usunKonto('ola',JA)
  x.g.utworzKonto(SYSTEM,{id:'nowa',nazwa:'Nowa Osoba'},'k-nowa')
  x.zamknij()
  const zlosliwe={
    'brak tresci':["DELETE FROM g_tresci WHERE wartosc='Iza Zostaje'","DELETE FROM g_tresci WHERE pole='zadanie' AND nr=(SELECT nr FROM g_zdarzenia WHERE podmiot='iza' AND typ='konto.utworzone')",
      // Treść konta założonego po usunięciu innego konta nie ma usprawiedliwienia w tamtym usunięciu.
      "DELETE FROM g_tresci WHERE wartosc='Nowa Osoba'"],
    'tresc':["UPDATE g_tresci SET wartosc='Podmieniona' WHERE wartosc='Iza Zostaje'","UPDATE g_tresci SET sol='abc' WHERE wartosc='Iza Zostaje'"],
    'tresc bez zdarzenia':["INSERT INTO g_tresci VALUES(9999,'nazwa','s','x')","INSERT INTO g_tresci VALUES(1,'nazwa','s','x')"],
    'skrot':["UPDATE g_zdarzenia SET dane=(SELECT dane FROM g_zdarzenia WHERE podmiot='tom' AND typ='konto.utworzone') WHERE podmiot='iza' AND typ='konto.utworzone'"],
    'kontrakt':["UPDATE g_tresci SET wartosc='' WHERE wartosc='Iza Zostaje'"]
  }
  for(const [powod,polecenia] of Object.entries(zlosliwe))for(const [i,p] of polecenia.entries()){
    const kopia=join(x.dir,'kopia-'+powod.replace(/ /g,'-')+i)
    copyFileSync(x.plik,kopia)
    const db=new DatabaseSync(kopia)
    assert.equal(db.prepare(p).run().changes,1,p)
    db.close()
    const h=genesis(kopia,{zegar:()=>x.czas++})
    assert.equal(h.sprawdz().powod,powod,p)
    h.zamknij()
  }
  // Odłożona na bok treść przywrócona po usunięciu, z prawdziwą solą, także jest błędem.
  const y=swiat(t)
  const wiersze=sql(y,'SELECT * FROM g_tresci WHERE wartosc=?','Kanarek Pierwszy')
  y.g.usunKonto('ola',JA)
  const db=new DatabaseSync(y.plik)
  for(const w of wiersze)db.prepare('INSERT INTO g_tresci VALUES(?,?,?,?)').run(...Object.values(w))
  db.close()
  assert.equal(y.g.sprawdz().powod,'tresc po usunieciu')
})

test('zobowiązania: ta sama treść daje różne skróty, a każde pole z treścią o osobie jest na liście usuwalnych',t=>{
  const x=swiat(t),{g}=x
  for(const nazwa of ['Ta Sama','Ta Sama'])g.zmienKonto('iza',{id:'iza',nazwa})
  const skroty=sql(x,"SELECT dane FROM g_zdarzenia WHERE typ='konto.zmienione' AND podmiot='iza'").map(w=>JSON.parse(w.dane).nazwa)
  assert.equal(new Set(skroty).size,2)
  assert.ok(skroty.every(s=>/^[a-f0-9]{64}$/.test(s)&&s!==skrot('Ta Sama')))
  // Treść żądania służy tylko do rozpoznania powtórki. Nie jest nigdzie przechowywana.
  const zadania=sql(x,"SELECT sol,wartosc FROM g_tresci WHERE pole='zadanie'")
  assert.ok(zadania.length>0&&zadania.every(z=>z.wartosc===''&&z.sol.length>=32))
  // Wolny tekst i odciski poza listą wymagają świadomej decyzji: nazwa organizacji i powód dopuszczenia dotyczą organizacji.
  const wolne=new Set(['nazwa','powod','odcisk','skrot'])
  const poza=TYPY.filter(typ=>!Object.hasOwn(USUWALNE,typ))
  const jawne={'organizacja.utworzona':'nazwa','organizacja.zmieniona':'nazwa','dopuszczenie.nadane':'powod','dopuszczenie.cofniete':'powod','migracja.decyzja':'powod','konto.usuniete':'powod'}
  const probki=g.zdarzenia({limit:5000})
  for(const typ of poza)for(const z of probki.filter(p=>p.typ===typ))for(const pole of Object.keys(z.dane).filter(p=>wolne.has(p)))assert.equal(jawne[typ],pole,typ)
})

test('eksport tożsamości: komplet własnych danych, bez nazw, numerów i odcisków innych osób',t=>{
  const x=swiat(t),{g}=x
  const e=g.eksport('ola',{konto:'ola'}),tekst=JSON.stringify(e)
  assert.deepEqual([e.konto.numer,e.konto.nazwa,e.konto.stan],['ola','Kanarek Drugi','aktywne'])
  for(const moje of ['Kanarek Pierwszy','kanarek cofnięcia','kanarek odejścia','kanarek zawieszenia','Organizacja studio'])assert.ok(tekst.includes(moje),moje)
  for(const cudze of ['Zostaje','"tom"','"ewa"','"iza"','"op"',odcisk('sub-kanarek'),odcisk('sub-iza')])assert.ok(!tekst.includes(cudze),cudze)
  assert.deepEqual(e.role.map(r=>[r.organizacja,r.rola,r.stan]),[['Organizacja studio','zawodnik','aktywne'],['Organizacja klub','zawodnik','odebrane']])
  assert.deepEqual([...new Set(e.zgody.map(z=>z.odbiorca))],['trener 1'])
  assert.equal(e.zgody.length,3)
  assert.equal(e.logowanie.length,2)
  assert.ok(e.historia.some(h=>h.zdarzenie==='relacja.utworzona'&&h.druga_strona==='trener 1'))
  const trenera=g.eksport('tom',{konto:'tom'})
  assert.deepEqual([...new Set(trenera.historia.map(h=>h.druga_strona).filter(Boolean))].sort(),['zawodnik 1','zawodnik 2'])
  assert.ok(!JSON.stringify(trenera).includes('kanarek'),'powód wpisany przez zawodniczkę nie trafia do kopii trenera')
  for(const kto of ['iza','tom','ewa','op','nikt'])assert.throws(()=>g.eksport(kto,{konto:'ola'}),kod(403),kto)
})
