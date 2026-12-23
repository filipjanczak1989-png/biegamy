import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {decyzjaImportu,sprawdzKontraktFit} from './genesis/most-fit.mjs'
import {tozsamosc} from './convergence/tozsamosc.mjs'
import {przydzialProfili} from './convergence/profile.mjs'
import {okrazenia,zlecenie,plik,zatwierdzenie,METRY,CZAS,DOPUSZCZENIE} from './convergence/fit-probny.mjs'
import {platforma} from './platforma.mjs'
import {klub} from './klub.mjs'
import {WZORZEC} from './convergence/srodowisko.mjs'
import {most} from './heritage/most.mjs'
import {dziennikOne} from './heritage/one.mjs'

// Rzeczywiste moduły bez HTTP: bramka One, osłona tożsamości, most Genesis i adapter Heritage.
const START=Date.parse('2026-03-03T08:00:00Z')
function ekosystem(t,{katalog,zasiej=true}={}){
  const dir=katalog??mkdtempSync(join(tmpdir(),'fit-kontrakt-'))
  if(!katalog)t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const g=genesis(join(dir,'genesis.sqlite')),k=klub(join(dir,'klub.sqlite'),{dopuszczona:k=>decyzjaImportu(g,k).ok}),db=new DatabaseSync(join(dir,'heritage.sqlite'))
  if(zasiej){
    for(const id of ['ewa','piotr','ania','iza'])g.utworzKonto(SYSTEM,{id,nazwa:'Konto '+id})
    for(const [org,zawodnik] of [['bm','ania'],['nowa','iza']]){
      g.utworzOrganizacje(SYSTEM,{id:org,nazwa:org,wlasciciel:'ewa'})
      g.nadajRole(SYSTEM,{org,konto:'piotr',rola:'trener'})
      g.nadajRole(SYSTEM,{org,konto:zawodnik,rola:'zawodnik'})
      g.polaczZTrenerem(SYSTEM,{org,zawodnik,trener:'piotr'})
      g.udzielZgody(zawodnik,{org,odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
    }
  }
  const toz=tozsamosc(g,WZORZEC,{numer:przydzialProfili(db)})
  const p=toz.oslona(platforma(toz.dane(),Date.now,undefined,undefined,k.korekty,k.wyniki,k.importy.odczyt))
  const port=toz.importFit(p,k.importy.port(p)),her=most(db,p,Date.now,undefined,{import:port})
  const zamknij=()=>{db.close();k.zamknij();g.zamknij()}
  const s=id=>({id,rewizja:p.kontekst(id).rewizja})
  return {dir,g,k,db,p,port,her,s,zamknij,sport:id=>her(s(id),{typ:'sport'})}
}

test('kontrakt autoryzacji Genesis na prawdziwej bramce One',async t=>{
  const otwarte=[]
  t.after(()=>otwarte.forEach(x=>x.zamknij()))
  const bledy=await sprawdzKontraktFit(()=>{
    const x=ekosystem(t)
    otwarte.push(x)
    const {p,k}=x,sesje={zawodnik:p.otworz('ania','bm','zawodnik'),trener:p.otworz('piotr','bm','trener'),inna:p.otworz('iza','nowa','zawodnik')}
    const przygotuj=(zawodnik,cel,org)=>{
      k.terminy.zapisz(p,p.otworz('piotr',org,'trener'),zlecenie(cel,'2026-03-03'))
      k.terminy.importFit(p,zawodnik,plik(okrazenia(START)))
      const {typ,...ref}=zatwierdzenie(k.terminy.rejestrFit(p,zawodnik).wpisy[0],'kontrakt')
      return ref
    }
    return {g:x.g,SYSTEM,org:'bm',inna:'nowa',sesje,port:x.port,ref:przygotuj(sesje.zawodnik,'ania','bm'),refInnej:przygotuj(sesje.inna,'iza','nowa'),
      wpisy:id=>p.wykonaj(id,'porownaj').wpisy.length}
  })
  assert.deepEqual(bledy,[])
})

test('wiele ID telefonu i zegarka przez adapter gospodarza razem z FIT: korekty czasu, wycofania, restart',async t=>{
  // Na Windows po restarcie zamknij nowe uchwyty przed usuwaniem katalogu w ekosystem().
  let wznowiony
  t.after(()=>wznowiony?.zamknij())
  let x=ekosystem(t)
  x.g.dopusc(SYSTEM,{org:'bm',...DOPUSZCZENIE})
  let ania=x.p.otworz('ania','bm','zawodnik')
  const tel=(id,utc,metry)=>({id,utc,strefa:'Europe/Warsaw',metry,czas:1670,ruch:1500})
  const DZIEN=86400000
  for(const [id,d,metry] of [['a',1,5000],['b',2,6000],['c',9,7000]])x.k.importy.telefon(x.p,ania,tel(id,START+d*DZIEN,metry))
  assert.deepEqual(x.k.importy.telefon(x.p,ania,tel('a',START+DZIEN,5000)),{powtorzenie:true})
  assert.throws(()=>x.k.importy.telefon(x.p,ania,tel('a',START+DZIEN,5001)),{kod:409},'to samo ID z inną treścią')
  assert.throws(()=>x.k.importy.telefon(x.p,ania,tel('d',START+DZIEN+60000,5000)),{kod:409},'inne ID w tym samym czasie')
  // Ten sam bieg z telefonu i z zegarka: czeka na decyzję. Bieg o innej porze wchodzi, choć ma te same metry.
  const zegarek=(id,utc,metry)=>({...tel(id,utc,metry),zrodlo:'sprzet'})
  assert.deepEqual(x.k.importy.zrodlo(x.p,ania,'intervals',[zegarek('i1',START+DZIEN+60000,5000)]).map(w=>[w.stan,w.kolizje.map(k=>[k.dostawca,k.wpis])]),[['kolizja',[['telefon','a']]]])
  assert.throws(()=>x.k.importy.telefon(x.p,ania,{...tel('i1',START+DZIEN+60000,5000),zrodlo:'sprzet'}),undefined,'telefon nie podaje się za zegarek')
  x.k.terminy.zapisz(x.p,x.p.otworz('piotr','bm','trener'),zlecenie('ania','2026-03-03'))
  x.k.terminy.importFit(x.p,ania,plik(okrazenia(START)))
  const q=zatwierdzenie(x.k.terminy.rejestrFit(x.p,ania).wpisy[0],'k')
  assert.deepEqual(await x.her(x.s(ania),q),{stan:'zatwierdzona',dziennik:4})
  const biegi=async()=>(await x.sport(ania)).biegi.map(b=>[b.metry,b.sekundy,b.zrodlo])
  const wzor=[[METRY,CZAS,'sprzet'],[5000,1670,'gps'],[6000,1670,'gps'],[7000,1670,'gps']]
  assert.deepEqual(await biegi(),wzor)
  assert.equal((await x.sport(ania)).celImportu.suma,7000,'tydzień z ostatnią aktywnością')
  // Korekta czasu i nazwy jednego ID. Pozostałe bez zmian, także drugi wpis tego samego dostawcy.
  const popraw=(id,operacja,reszta={})=>x.k.koryguj(x.p,ania,{id,dostawca:'telefon',operacja,wersja:x.p.wykonaj(ania,'porownaj').wersja,...reszta})
  await popraw('b','opis',{opis:{nazwa:'Bieg z Elą',czas:1800,ruch:1600}})
  wzor[2]=[6000,1800,'gps']
  assert.deepEqual(await biegi(),wzor)
  await popraw('b','dystans',{metry:6100})
  wzor[2]=[6100,1800,'gps']
  await popraw('a','wycofaj')
  assert.deepEqual(await biegi(),[wzor[0],wzor[2],wzor[3]])
  await popraw('a','przywroc')
  assert.deepEqual(await biegi(),wzor)
  await assert.rejects(popraw('fit','wycofaj'),{kod:400})
  await assert.rejects(popraw('b','opis',{opis:{nazwa:'x',czas:0,ruch:null}}))
  assert.deepEqual(await biegi(),wzor,'odrzucone korekty niczego nie zmieniły')
  const przed=x.p.wykonaj(ania,'porownaj'),historia=(await x.sport(ania)).historia
  const dir=x.dir
  x.zamknij()
  x=ekosystem(t,{katalog:dir,zasiej:false})
  wznowiony=x
  ania=x.p.otworz('ania','bm','zawodnik')
  assert.deepEqual(x.p.wykonaj(ania,'porownaj'),przed)
  assert.deepEqual(await biegi(),wzor)
  assert.deepEqual((await x.sport(ania)).historia,historia)
  assert.deepEqual(await x.her(x.s(ania),q),{stan:'zatwierdzona',dziennik:4},'ponowienie po restarcie')
})

// Adapter Heritage nie ufa kształtowi dziennika. Nowy start wnosi wyłącznie rewizja "korekta FIT".
test('adapter Heritage odrzuca podmieniony start, dzień i czas',()=>{
  const DZIEN=86400000,dzien=utc=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(utc)
  const rew=(wersja,typ,utc,reszta={})=>({wersja,typ,utc,strefa:'Europe/Warsaw',dzien:dzien(utc),czas:3000,ruch:null,nazwa:'',metry:10000,aktywny:true,...reszta})
  const migawka=(wersje,{dostawca='fit',aktywny={},wersja=wersje.length}={})=>{
    const z=wersje.at(-1),wpisy=z.aktywny?[{id:'x',dostawca,zrodlo:'sprzet',dzien:z.dzien,utc:z.utc,strefa:z.strefa,metry:z.metry,czas:z.czas,ruch:z.ruch,...aktywny}]:[]
    return {wersja,cel:30000,para:undefined,wpisy,historia:[{id:'x',dostawca,zrodlo:'sprzet',dzien:z.dzien,wersje}]}
  }
  const czytnik=(pola=['wersja','utc','sekundy','metry','aktywna'])=>{
    const db=new DatabaseSync(':memory:')
    let m
    const one=dziennikOne(db,{kontekst:()=>({rola:'zawodnik',org:'bm',konto:'ania',rewizja:0,wygasa:Infinity}),wykonaj:()=>structuredClone(m)})
    return n=>{m=n;return one.odczyt({id:'s',rewizja:0}).zmiany.map(z=>pola.map(k=>z[k]))}
  }
  const v1=rew(1,'import',START),przyjety=[1,START,3000,10000,true]
  // Dozwolone: korekta FIT przesuwa start, dzień, czas i dystans, a po wycofaniu przywraca wpis.
  const ok=czytnik()
  assert.deepEqual(ok(migawka([v1])),[przyjety])
  const v2=rew(2,'korekta FIT',START+DZIEN,{czas:3100,metry:10010})
  assert.deepEqual(ok(migawka([v1,v2])),[przyjety,[2,START+DZIEN,3100,10010,true]])
  const v3={...v2,wersja:3,typ:'wycofaj',aktywny:false}
  assert.deepEqual(ok(migawka([v1,v2,v3])),[],'wycofany wpis nie tworzy aktywności')
  const v4=rew(4,'korekta FIT',START-DZIEN,{czas:2900})
  assert.deepEqual(ok(migawka([v1,v2,v3,v4])).at(-1),[4,START-DZIEN,2900,10000,true])
  // Niedozwolone: każdy przypadek na czytniku, który widział już pierwszą rewizję.
  const zle={
    'start zmieniony bez rewizji':()=>migawka([v1],{aktywny:{utc:START+1000}}),
    'dzień zmieniony bez rewizji':()=>migawka([v1],{aktywny:{dzien:'2026-03-05'}}),
    'podmiana pierwszej rewizji':()=>migawka([rew(1,'import',START+DZIEN)]),
    'podmiana pierwszej rewizji ukryta pod korektą':()=>migawka([rew(1,'import',START+DZIEN),rew(2,'korekta FIT',START+DZIEN)]),
    'start w korekcie dystansu':()=>migawka([v1,rew(2,'dystans',START+DZIEN,{metry:9000})]),
    'start w korekcie opisu':()=>migawka([v1,rew(2,'opis',START+DZIEN,{czas:3100})]),
    'start w wycofaniu':()=>migawka([v1,rew(2,'wycofaj',START+DZIEN,{aktywny:false})]),
    'sam dzień w korekcie dystansu':()=>migawka([v1,rew(2,'dystans',START,{metry:9000,dzien:'2026-03-04'})]),
    'czas w korekcie dystansu':()=>migawka([v1,rew(2,'dystans',START,{metry:9000,czas:3100})]),
    'korekta FIT z nazwą':()=>migawka([v1,rew(2,'korekta FIT',START,{nazwa:'x'})],{aktywny:{nazwa:'x'}}),
    'korekta FIT nieaktywna':()=>migawka([v1,rew(2,'korekta FIT',START+DZIEN,{aktywny:false})]),
    'rewizja bez własnego startu':()=>{const {utc,...bez}=rew(2,'dystans',START,{metry:9000});return migawka([v1,bez],{aktywny:{utc:START}})},
    'rewizja bez nazwy':()=>{const {nazwa,...bez}=rew(2,'dystans',START,{metry:9000});return migawka([v1,bez])},
    'aktywny wpis z innym startem niż ostatnia rewizja':()=>migawka([v1,rew(2,'korekta FIT',START+DZIEN)],{aktywny:{utc:START}})
  }
  for(const [opis,m] of Object.entries(zle)){
    const czytaj=czytnik()
    czytaj(migawka([v1]))
    assert.throws(()=>czytaj(m()),RangeError,opis)
    assert.deepEqual(czytaj(migawka([v1])),[przyjety],'po odmowie obowiązuje poprzedni stan: '+opis)
  }
  const telefon=czytnik()
  telefon(migawka([v1],{dostawca:'telefon'}))
  assert.throws(()=>telefon(migawka([v1,v2],{dostawca:'telefon'})),RangeError,'korekta FIT od innego dostawcy')
  // Znane ograniczenie B8 z KANDYDAT-BETA.md: bramka One nie przekazuje typu z planu, a adapter podaje
  // odznakom każdy bieg jako spokojny. Naprawa u właścicieli modułów wymusi zmianę tej asercji.
  assert.deepEqual(czytnik(['typ'])(migawka([v1])),[['Spokojny']])
})
