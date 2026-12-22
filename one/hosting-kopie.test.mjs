import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {BAZY,czytajRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,posprzataj,przedStartem,sprawdzKopie,spisKopii,usunieciaZBazy,wKwarantannie,zapiszRejestr,zrobKopie,zwolnij} from './hosting/kopie.mjs'
import {glowa,kluczKopii,napis,obejmuje,zNapisu} from './hosting/usuniecia.mjs'
import {lustro,najnowszyRejestr,stanLustra} from './hosting/lustro.mjs'

const kod=k=>e=>e.kod===k
const ANIA='kaaaaaaaaaaaa',ELA='keeeeeeeeeeee'
const wszystko=katalog=>Buffer.concat(readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(join(f.parentPath,f.name))))
async function swiat(t){
  const s=srodowisko(t,{docelowy:true}),cel=mkdtempSync(join(tmpdir(),'kopie-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const x={s,cel,g:await s.start(),z:{},pliki:{genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}}
  for(const [nr,nazwa,sub] of [['kwwwwwwwwwww2','Wiola Zostaje','wiola'],[ANIA,'Ania Znikająca','ania'],[ELA,'Ela Zostaje','ela']])x.z[sub]=await s.zarejestruj(nr,nazwa,'sub-'+sub)
  await s.toz(x.z.wiola,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const [sub,nr] of [['ania',ANIA],['ela',ELA]]){
    await s.cmd(x.z.wiola,'las','wlasciciel',{typ:'zapros',konto:nr,rola:'zawodnik',klucz:'z-'+sub})
    await s.toz(x.z[sub],{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'o-'+sub})
    const sesja=(await s.toz(x.z[sub],{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja
    await s.ok('importuj',{},sesja)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},sesja)
    await s.her(sesja,{typ:'profil',nazwa:'Profil '+sub,widok:'publiczny',klucz:'p'})
    await s.her(sesja,{typ:'post',tresc:'Wpis '+sub,widok:'publiczny',klucz:'w'})
  }
  return x
}
const usun=async(x,sub)=>assert.equal((await x.s.wejscie({typ:'usunKonto',zeton:x.z[sub],konto:{ania:ANIA,ela:ELA}[sub],dostawca:'test',dowod:x.s.dowod('sub-'+sub),potwierdzenie:'USUŃ KONTO',klucz:'u-'+sub})).s,200)

test('kopia działającego serwera: spójna, sprawdzona i odtwarzalna w pustym katalogu',async t=>{
  const x=await swiat(t),{s,cel,pliki}=x
  const k=zrobKopie({pliki,cel,commit:'abc'})
  assert.match(k.nazwa,/^kopia-\d{8}T\d{9}Z-[0-9a-f]{4}$/)
  const w=sprawdzKopie(k.katalog)
  assert.deepEqual([w.ok,w.manifest.commit,w.manifest.dziennik.nr],[true,'abc',x.g.stan().nr])
  assert.ok(!JSON.stringify(w.manifest).includes('Ania')&&!JSON.stringify(w.manifest).includes(ANIA),'manifest nie zawiera danych osób')
  // Serwer pracuje dalej, a kopia pozostaje stanem z chwili wykonania.
  await s.toz(x.z.ela,{typ:'polecenie',org:'las',rola:'zawodnik',q:{typ:'nazwa',nazwa:'Ela Później',klucz:'n'}})
  assert.ok(sprawdzKopie(k.katalog).ok)
  const pewne={rejestr:zapiszRejestr(cel,[])&&czytajRejestr(cel),dowod:glowa([])}
  assert.throws(()=>odtworz({kopia:k.katalog,cel:s.katalog,...pewne}),kod(409),'odtworzenie nie nadpisuje istniejących baz')
  await s.stop()
  // Utrata serwera: pusty katalog, ta sama aplikacja, ten sam stan.
  for(const p of Object.values(pliki))rmSync(p)
  assert.deepEqual(odtworz({kopia:k.katalog,cel:s.katalog,...pewne}),{czas:k.czas,commit:'abc',ponowioneUsuniecia:0,kwarantanna:false})
  const g=await s.start()
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  assert.equal(g.kontekst(ELA).nazwa,'Ela Zostaje')
  const ela=(await s.toz(await s.zetonDla('sub-ela'),{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja
  assert.deepEqual((await s.ok('porownaj',{},ela)).wpisy.map(v=>v.metry),[5000])
  assert.deepEqual((await s.her(ela,{typ:'stan'})).wpisy.map(v=>v.tresc).sort(),['Wpis ania','Wpis ela'])
})

test('kopie z tej samej sekundy zachowują kolejność wykonania, a ostatnia jest naprawdę ostatnia',async t=>{
  const x=await swiat(t),start=Date.parse('2026-12-22T03:21:07.990Z')
  const nazwy=Array.from({length:8},(_,i)=>zrobKopie({pliki:x.pliki,cel:x.cel,zegar:()=>start+i}))
  assert.deepEqual(spisKopii(x.cel).map(k=>[k.nazwa,k.czas]),nazwy.map((k,i)=>[k.nazwa,start+i]))
})

test('uszkodzona, niepełna lub podmieniona kopia nie zostanie odtworzona',async t=>{
  const x=await swiat(t),k=zrobKopie({pliki:x.pliki,cel:x.cel}),pusty=join(x.cel,'pusty')
  const zepsuj={
    'zmieniony bajt':d=>{const p=join(d,'klub.sqlite'),b=readFileSync(p);b[b.length-1]^=1;writeFileSync(p,b)},
    'dopisany bajt':d=>appendFileSync(join(d,'serie.sqlite'),'x'),
    'brak pliku':d=>rmSync(join(d,'proba.sqlite')),
    'brak manifestu':d=>rmSync(join(d,'manifest.json')),
    'manifest innej wersji':d=>writeFileSync(join(d,'manifest.json'),JSON.stringify({...JSON.parse(readFileSync(join(d,'manifest.json'))),wersja:2})),
    // Ktoś podmienił bazę Genesis razem z jej skrótem w manifeście. Łańcuch dziennika i tak to pokaże.
    'przerobiony dziennik':d=>{
      const p=join(d,'genesis.sqlite'),db=new DatabaseSync(p)
      db.exec("UPDATE g_zdarzenia SET autor='"+ELA+"' WHERE nr=4")
      db.close()
      const m=JSON.parse(readFileSync(join(d,'manifest.json')))
      m.bazy.genesis.sha256=createHash('sha256').update(readFileSync(p)).digest('hex')
      m.bazy.genesis.bajty=readFileSync(p).length
      writeFileSync(join(d,'manifest.json'),JSON.stringify(m))
    }
  }
  for(const [opis,fn] of Object.entries(zepsuj)){
    const d=join(x.cel,'zla-'+opis.replace(/ /g,'-'))
    cpSync(k.katalog,d,{recursive:true})
    fn(d)
    assert.equal(sprawdzKopie(d).ok,false,opis)
    assert.throws(()=>odtworz({kopia:d,cel:pusty,rejestr:[],dowod:glowa([])}),kod(409),opis)
    assert.ok(BAZY.every(n=>!existsSync(join(pusty,n+'.sqlite'))),opis)
  }
  assert.ok(sprawdzKopie(k.katalog).ok)
})

test('przerwana kopia nie udaje gotowej',async t=>{
  const x=await swiat(t)
  assert.throws(()=>zrobKopie({pliki:x.pliki,cel:x.cel,punkt:n=>{if(n==='serie')throw Error('brak miejsca')}}),/brak miejsca/)
  assert.deepEqual(readdirSync(x.cel),[])
  assert.throws(()=>zrobKopie({pliki:{...x.pliki,klub:join(x.cel,'nie-ma','klub.sqlite')},cel:x.cel}))
  assert.deepEqual(spisKopii(x.cel),[])
})

test('usunięte konto znika z zachowanych kopii, a kopia spoza zasięgu dostaje usunięcie przy odtworzeniu',async t=>{
  const x=await swiat(t),{cel,pliki}=x
  const t0=Date.now()
  zrobKopie({pliki,cel,zegar:()=>t0-7200000})
  zrobKopie({pliki,cel,zegar:()=>t0-3600000})
  // Kopia w drugiej lokalizacji, do której w chwili usunięcia nie było dostępu.
  const daleka=join(cel,'daleko')
  cpSync(spisKopii(cel)[0].katalog,daleka,{recursive:true})
  assert.ok(wszystko(daleka).includes('Ania Znikająca')&&wszystko(daleka).includes('Wpis ania'))
  await usun(x,'ania')
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM))
  assert.deepEqual(czytajRejestr(cel).map(u=>u.konto),[ANIA])
  assert.ok(!readFileSync(join(cel,'usuniecia.json')).includes('Ania'))
  assert.deepEqual(oczyscKopie({cel,konta:[ANIA]}),{oczyszczone:2,bez:0,bledy:[]})
  const lista=spisKopii(cel)
  assert.deepEqual(lista.map(k=>Math.round((t0-k.czas)/3600000)),[2,1],'kopie zachowują swój czas')
  for(const k of lista){
    assert.ok(sprawdzKopie(k.katalog).ok)
    const b=wszystko(k.katalog)
    for(const co of ['Ania Znikająca','Profil ania','Wpis ania'])assert.ok(!b.includes(co),co)
    for(const co of ['Ela Zostaje','Profil ela','Wpis ela'])assert.ok(b.includes(co),co)
  }
  assert.deepEqual(oczyscKopie({cel,konta:[ANIA]}),{oczyszczone:0,bez:2,bledy:[]},'powtórka niczego nie zmienia')
  await x.s.stop()
  const nowy=join(cel,'nowy')
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr:czytajRejestr(cel),dowod:glowa(czytajRejestr(cel))}).ponowioneUsuniecia,1)
  for(const co of ['Ania Znikająca','Profil ania','Wpis ania'])assert.ok(!wszystko(nowy).includes(co),co)
  const g=genesis(plikiW(nowy).genesis)
  assert.deepEqual([g.kontekst(ANIA).stan,g.kontekst(ELA).nazwa,g.sprawdz().ok],['usuniete','Ela Zostaje',true])
  g.zamknij()
  // Bazy odłożone po wycofanej aktualizacji: czyszczone tak samo, a w nieznanej wersji zgłaszane.
  for(const [nazwa,wersja] of [['odlozone-znane',5],['odlozone-nowsze',6]]){
    cpSync(daleka,join(cel,nazwa),{recursive:true})
    const db=new DatabaseSync(join(cel,nazwa,'genesis.sqlite'))
    db.exec('PRAGMA user_version='+wersja)
    db.close()
  }
  const zOdlozonymi=oczyscKopie({cel,konta:[ANIA]})
  assert.deepEqual([zOdlozonymi.oczyszczone,zOdlozonymi.bez,zOdlozonymi.bledy.length],[1,2,1])
  assert.match(zOdlozonymi.bledy[0],/^odlozone-nowsze/)
  assert.ok(!wszystko(join(cel,'odlozone-znane')).includes('Ania Znikająca'))
  posprzataj({cel,zegar:()=>Date.now()+8*86400000})
  assert.ok(!existsSync(join(cel,'odlozone-nowsze')),'odłożone bazy znikają najpóźniej po tygodniu')
  // Uszkodzona kopia nie jest pomijana po cichu: ktoś musi o niej zdecydować.
  writeFileSync(join(spisKopii(cel)[0].katalog,'klub.sqlite'),'x')
  assert.equal(oczyscKopie({cel,konta:[ELA]}).bledy.length,1)
})

test('rotacja: gęsto przez dwie doby, potem raz na dobę, ostatnia sprawna kopia zostaje zawsze',async t=>{
  const x=await swiat(t),t0=Date.UTC(2027,0,20,12),h=3600000
  for(const wiek of [1,30,60,63,80,24*13,24*15,24*40])zrobKopie({pliki:x.pliki,cel:x.cel,zegar:()=>t0-wiek*h})
  assert.equal(posprzataj({cel:x.cel,zegar:()=>t0}).length,3)
  assert.deepEqual(spisKopii(x.cel).map(k=>(t0-k.czas)/h).reverse(),[1,30,60,63,24*13],"z jednej doby zostaje najnowsza")
  // Dawno nikt nie robił kopii. Jedyna sprawna nie znika tylko dlatego, że jest stara.
  assert.equal(posprzataj({cel:x.cel,zegar:()=>t0+365*24*h}).length,4)
  assert.deepEqual(spisKopii(x.cel).map(k=>(t0-k.czas)/h),[1])
})

// Astra Cloud (black-box B10): kopia odtworzona bez aktualnego rejestru wskrzeszała usunięte konto. Poniżej każda droga,
// którą taki rejestr mógł trafić do odtworzenia: brak pliku, starsza wersja, inny serwer, podmiana, utrata obu miejsc.
async function poUsunieciu(t,klucz=null){
  const x=await swiat(t),{cel,pliki}=x
  zapiszRejestr(cel,[],{klucz})
  const k=zrobKopie({pliki,cel,klucz}),daleka=join(cel,'daleko')
  cpSync(k.katalog,daleka,{recursive:true})
  const stary=join(cel,'stary')
  mkdirSync(stary)
  cpSync(join(cel,'usuniecia.json'),join(stary,'usuniecia.json'))
  await usun(x,'ania')
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM),{klucz})
  const rejestr=czytajRejestr(cel,{klucz})
  return {...x,klucz,daleka,stary,rejestr,swiadek:glowa(rejestr),stan:katalog=>{const g=genesis(plikiW(katalog).genesis);try{return g.kontekst(ANIA).stan}finally{g.zamknij()}}}
}
const powod=re=>e=>e.kod===409&&re.test(e.message)

test('kopia sprzed usunięcia bez dowodu świeżości rejestru nie zostanie otwarta',async t=>{
  const x=await poUsunieciu(t),cel=n=>join(x.cel,'cel-'+n),pusto=k=>!existsSync(k)||!readdirSync(k).length
  const stary=czytajRejestr(x.stary)
  for(const [nazwa,q,re] of [
    ['bez rejestru',{},/bez rejestru/],
    ['bez świadka',{rejestr:x.rejestr},/Brak świadka/],
    ['stary rejestr',{rejestr:stary,dowod:x.swiadek},/świadek widział 1/],
    ['obca lista',{rejestr:[{konto:ELA,czas:1}],dowod:x.swiadek},/nie zgadza się ze świadkiem/],
    ['nieczytelny świadek',{rejestr:x.rejestr,dowod:{numer:1,skrot:'x'}},/Nieczytelny/],
    ['krótki powód',{rejestr:stary,bezDowodu:'bo tak'},/Brak świadka/]
  ]){
    assert.throws(()=>odtworz({kopia:x.daleka,cel:cel(nazwa),...q}),powod(re),nazwa)
    assert.ok(pusto(cel(nazwa)),nazwa+': nic nie zostaje')
  }
  assert.throws(()=>czytajRejestr(cel('nie ma')),powod(/Brak rejestru/),'brak pliku to nie jest pusta lista')
  const dobry=cel('dobry')
  assert.deepEqual([odtworz({kopia:x.daleka,cel:dobry,rejestr:x.rejestr,dowod:x.swiadek}).ponowioneUsuniecia,x.stan(dobry),wKwarantannie(dobry)],[1,'usuniete',null])
  // Rejestr dłuższy niż wiedza świadka jest dobry: świadek mógł jeszcze nie dostać ostatniego wpisu.
  assert.equal(odtworz({kopia:x.daleka,cel:cel('dłuższy'),rejestr:x.rejestr,dowod:glowa(stary)}).ponowioneUsuniecia,1)
})

test('kwarantanna: baza powstaje, serwer jej nie otwiera, a wyjście wymaga świadka albo podpisanej decyzji',async t=>{
  const x=await poUsunieciu(t),q=join(x.cel,'kwarantanna'),nowe=join(x.cel,'nowe-kopie')
  const w=odtworz({kopia:x.daleka,cel:q,rejestr:czytajRejestr(x.stary),bezDowodu:'obie lokalizacje rejestru stracone'})
  assert.deepEqual([w.kwarantanna,w.ponowioneUsuniecia,x.stan(q)],[true,0,'aktywne'])
  zapiszRejestr(nowe,[])
  assert.throws(()=>przedStartem({katalog:q,kopie:nowe}),e=>e.kod===503&&/kwarantannie/.test(e.message))
  assert.throws(()=>zwolnij({katalog:q,kopie:nowe}),powod(/świadka albo oświadczenie/))
  assert.throws(()=>zwolnij({katalog:q,kopie:nowe,dowod:x.swiadek}),powod(/Brakuje usunięć/),'świadek wie o usunięciu, którego nie mamy')
  assert.ok(wKwarantannie(q))
  // Odnaleziony rejestr: usunięcie zostaje ponowione, zanim baza opuści kwarantannę.
  assert.deepEqual(zwolnij({katalog:q,kopie:nowe,rejestr:x.rejestr,dowod:x.swiadek}),{ponowioneUsuniecia:1,podstawa:'świadek'})
  assert.deepEqual([x.stan(q),wKwarantannie(q)],['usuniete',null])
  const q2=join(x.cel,'kwarantanna2')
  odtworz({kopia:x.daleka,cel:q2,rejestr:[],bezDowodu:'próba decyzji człowieka'})
  const tresc='Filip: w poczcie nie ma żadnego wniosku o usunięcie po 21.12.'
  assert.equal(zwolnij({katalog:q2,kopie:nowe,rejestr:[],oswiadczenie:tresc}).podstawa,'oświadczenie')
  assert.equal(JSON.parse(readFileSync(join(nowe,'oswiadczenia.jsonl'),'utf8')).oswiadczenie,tresc)
  assert.throws(()=>zwolnij({katalog:q2,kopie:nowe,dowod:glowa([])}),powod(/nie są w kwarantannie/))
})

test('start serwera: konta bez rejestru nie otwierają się, a starsza baza wgrana ręcznie dostaje usunięcia przed wejściem',async t=>{
  const x=await poUsunieciu(t),reczna=join(x.cel,'reczna')
  mkdirSync(reczna)
  for(const n of BAZY)cpSync(join(x.daleka,n+'.sqlite'),join(reczna,n+'.sqlite'))
  assert.throws(()=>przedStartem({katalog:reczna,kopie:join(x.cel,'puste')}),e=>e.kod===503&&/nie ma rejestru/.test(e.message))
  assert.equal(x.stan(reczna),'aktywne')
  assert.equal(przedStartem({katalog:reczna,kopie:x.cel}),1)
  assert.deepEqual([x.stan(reczna),przedStartem({katalog:reczna,kopie:x.cel})],['usuniete',0])
  const swieze=join(x.cel,'swieze')
  assert.equal(przedStartem({katalog:join(x.cel,'nowa-baza'),kopie:swieze}),0,'pierwszy start tworzy pusty rejestr')
  assert.deepEqual(czytajRejestr(swieze),[])
  // Uszkodzony rejestr nie jest po cichu zastępowany. Żywa baza pozwala go odbudować, ale tylko świadomie.
  writeFileSync(join(x.cel,'usuniecia.json'),'{"usuniecia":[]}')
  assert.throws(()=>zapiszRejestr(x.cel,x.rejestr),powod(/uszkodzony/))
  // Poprawny kształt, ale treść nie pasuje do zapisanej głowy: ktoś usunął albo podmienił wpis.
  const caly={format:'biegamy-one-rejestr-usuniec',wersja:1,...x.swiadek,zapisano:1,usuniecia:x.rejestr}
  for(const usuniecia of [[],[{konto:ELA,czas:x.rejestr[0].czas}],[...x.rejestr,{konto:ELA,czas:1}]]){
    writeFileSync(join(x.cel,'usuniecia.json'),JSON.stringify({...caly,usuniecia}))
    assert.throws(()=>czytajRejestr(x.cel),powod(/uszkodzony/))
  }
  assert.throws(()=>przedStartem({katalog:reczna,kopie:x.cel}),powod(/uszkodzony/))
  assert.throws(()=>odbudujRejestr({katalog:reczna,kopie:x.cel}),powod(/świadka albo/))
  await x.s.stop()
  const g=odbudujRejestr({katalog:x.s.katalog,kopie:x.cel,dowod:x.swiadek})
  assert.deepEqual([g,usunieciaZBazy(x.pliki.genesis).map(u=>u.konto)],[x.swiadek,[ANIA]])
  assert.ok(readdirSync(x.cel).some(n=>n.startsWith('zastapiony-')))
})

test('rejestr usunięć: łańcuch, świadek i podpis serwera',async t=>{
  const a=[{konto:ANIA,czas:5},{konto:ELA,czas:7}],g=glowa(a)
  assert.deepEqual(zNapisu('usunięcia: '+napis(g)+'\n-----BEGIN'),g)
  for(const zly of ['',null,'17','2:abc',napis(g)+'0',napis({numer:2,skrot:'Z'.repeat(64)})])assert.equal(zNapisu(zly),null,String(zly))
  assert.ok(obejmuje(a,g)&&obejmuje(a,glowa(a.slice(0,1)))&&obejmuje(a,glowa([])))
  for(const zle of [a.slice(0,1),[...a].reverse(),[{...a[0],czas:6},a[1]],[]])assert.equal(obejmuje(zle,g),false)
  assert.throws(()=>kluczKopii('abc'),kod(503))
  const klucz=kluczKopii(randomBytes(32).toString('hex')),x=await poUsunieciu(t,klucz),inny=randomBytes(32),nowy=n=>join(x.cel,'p-'+n)
  assert.ok(sprawdzKopie(x.daleka,{klucz}).ok)
  assert.equal(sprawdzKopie(x.daleka,{klucz:inny}).powod,'brak podpisu tego serwera')
  assert.throws(()=>czytajRejestr(x.cel,{klucz:inny}),powod(/podpisu tego serwera/))
  // Ktoś z dostępem do drugiej lokalizacji podkłada własną, wewnętrznie poprawną kopię i własny rejestr.
  const obca=join(x.cel,'obca'),obcy=join(x.cel,'obcy-rejestr'),wlasna=zrobKopie({pliki:x.pliki,cel:obca,klucz:inny})
  zapiszRejestr(obcy,[{konto:ELA,czas:1}],{klucz:inny})
  assert.throws(()=>odtworz({kopia:wlasna.katalog,cel:nowy('kopia'),rejestr:x.rejestr,dowod:x.swiadek,klucz}),powod(/brak podpisu/))
  assert.throws(()=>czytajRejestr(obcy,{klucz}),powod(/podpisu/))
  const bez=zrobKopie({pliki:x.pliki,cel:obca})
  assert.equal(sprawdzKopie(bez.katalog,{klucz}).ok,false,'kopia bez podpisu')
  const m=join(x.daleka,'manifest.json'),dobry=readFileSync(m,'utf8')
  writeFileSync(m,JSON.stringify({...JSON.parse(dobry),czas:1}))
  assert.equal(sprawdzKopie(x.daleka,{klucz}).ok,false,'zmieniony manifest')
  writeFileSync(m,dobry)
  assert.equal(odtworz({kopia:x.daleka,cel:nowy('dobry'),rejestr:x.rejestr,dowod:x.swiadek,klucz}).ponowioneUsuniecia,1)
  // Oczyszczona kopia dostaje nowy podpis. Inaczej po pierwszym usunięciu konta żadna kopia nie dałaby się odtworzyć.
  assert.equal(oczyscKopie({cel:x.cel,konta:[ANIA],klucz}).oczyszczone,1)
  assert.ok(spisKopii(x.cel).every(k=>sprawdzKopie(k.katalog,{klucz}).ok))
  // Kopia pamięta głowę rejestru ze swojej chwili. Starszy rejestr nie przejdzie nawet bez świadka.
  const pozna=zrobKopie({pliki:x.pliki,cel:x.cel,klucz})
  assert.throws(()=>odtworz({kopia:pozna.katalog,cel:nowy('pozna'),rejestr:czytajRejestr(x.stary,{klucz}),bezDowodu:'sprawdzamy sam manifest',klucz}),powod(/starszy niż kopia/))
})

test('druga lokalizacja i świadek: rejestr wychodzi pierwszy, a przerwa, pusty dysk i cofnięty serwer niczego tam nie psują',async t=>{
  const klucz=randomBytes(32),x=await poUsunieciu(t,klucz),robocze=join(x.cel,'.robocze'),cel=join(x.cel,'..','lustro-'+randomBytes(4).toString('hex'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const tozsamosc=join(x.cel,'klucz.txt')
  execFileSync('age-keygen',['-o',tozsamosc],{stdio:'ignore'})
  const odbiorca=/public key: (\S+)/.exec(readFileSync(tozsamosc,'utf8'))[1],listy=[]
  let odpowiedz=200
  const skrzynka=http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d).on('end',()=>{if(odpowiedz===200)listy.push(b);r.writeHead(odpowiedz).end()})})
  await new Promise(ok=>skrzynka.listen(0,'127.0.0.1',ok))
  t.after(()=>{skrzynka.closeAllConnections();skrzynka.close()})
  const q={kopie:x.cel,robocze,odbiorca,cel,swiadek:'http://127.0.0.1:'+skrzynka.address().port+'/ping',klucz,laboratorium:true},stan=()=>stanLustra(join(robocze,'stan.json'))
  const odszyfruj=(plik,dokad)=>execFileSync('age',['-d','-i',tozsamosc,'-o',dokad,plik])
  const pierwszy=await lustro(q)
  assert.deepEqual([pierwszy.ok,pierwszy.kopii,pierwszy.bledy],[true,1,[]])
  assert.deepEqual(stan().swiadek.numer,1)
  assert.deepEqual(zNapisu(listy[0]),x.swiadek)
  assert.ok(!listy[0].includes(ANIA)&&!JSON.stringify(stan()).includes(ANIA),'numer konta nie wychodzi jawnie')
  // Świadek niesie też sam rejestr. Wystarczy, gdy zginą obie lokalizacje.
  const zeSwiadka=join(x.cel,'ze-swiadka')
  mkdirSync(zeSwiadka)
  writeFileSync(join(zeSwiadka,'list'),listy[0].slice(listy[0].indexOf('-----BEGIN')))
  odszyfruj(join(zeSwiadka,'list'),join(zeSwiadka,'usuniecia.json'))
  assert.deepEqual(czytajRejestr(zeSwiadka,{klucz}).map(u=>u.konto),[ANIA])
  const daleko=()=>readdirSync(join(cel,'kopie')).sort(),dalekoRejestr=()=>readdirSync(join(cel,'rejestr'))
  const przed=daleko()
  // Świadek nie odpowiada. Reszta idzie dalej, a stan mówi prawdę.
  odpowiedz=500
  await usun(x,'ela')
  zapiszRejestr(x.cel,x.g.usuniecia(SYSTEM),{klucz})
  const drugi=await lustro(q)
  assert.deepEqual([drugi.ok,drugi.bledy.length,stan().swiadek.numer,stan().rejestr.numer],[false,1,1,2])
  odpowiedz=200
  assert.ok((await lustro(q)).ok)
  assert.equal(stan().swiadek.numer,2)
  assert.deepEqual(dalekoRejestr().map(n=>n.slice(0,16)),['usuniecia-000001','usuniecia-000002'],'starsze rejestry zostają, nic ich nie nadpisuje')
  assert.match(najnowszyRejestr(join(cel,'rejestr')),/^usuniecia-000002-/)
  // Pusty dysk po awarii: kopii brak, więc druga lokalizacja zostaje nietknięta.
  const pusty=join(x.cel,'pusty-serwer')
  zapiszRejestr(pusty,[],{klucz})
  const swiezy=await lustro({...q,kopie:pusty,robocze:join(x.cel,'.r2')})
  assert.deepEqual([swiezy.ok,daleko()],[false,przed])
  // Ten sam serwer z cofniętym rejestrem niczego nie wysyła, także do świadka.
  const ile=listy.length
  writeFileSync(join(x.cel,'usuniecia.json'),readFileSync(join(x.stary,'usuniecia.json')))
  await assert.rejects(lustro(q),powod(/zna usunięcia, których nie ma/))
  assert.equal(listy.length,ile)
  await assert.rejects(lustro({...q,swiadek:'http://przyklad.test/ping'}),kod(503),'świadek tylko przez https')
  await assert.rejects(lustro({...q,odbiorca:'-R plik'}),kod(503))
  await assert.rejects(lustro({...q,cel:'--delete'}),kod(503))
})
