import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import http from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {BAZY,czytajRejestr,oczyscKopie,odbudujRejestr,odtworz,plikiW,posprzataj,sprawdzKopie,spisKopii,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'
import {dopisz,glowa,kluczKopii,napis,nowszy,obejmuje,odcisk,pusty,zNapisu} from './hosting/usuniecia.mjs'
import {lustro,najnowszyRejestr,potwierdzStart,stanLustra} from './hosting/lustro.mjs'
import {spolecznosc} from './heritage/spolecznosc.mjs'
import {dziennikOne} from './heritage/one.mjs'
import {portOne} from './port-heritage.mjs'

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
  const pewne={rejestr:[],dowod:glowa(pusty())}
  assert.throws(()=>odtworz({kopia:k.katalog,cel:s.katalog,...pewne}),kod(409),'odtworzenie nie nadpisuje istniejących baz')
  await s.stop()
  // Utrata serwera: pusty katalog, ta sama aplikacja, ten sam stan.
  for(const p of Object.values(pliki))rmSync(p)
  assert.deepEqual(odtworz({kopia:k.katalog,cel:s.katalog,...pewne}),{czas:k.czas,commit:'abc',ponowioneUsuniecia:0,kwarantanna:false})
  const g=await s.start()
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  assert.equal(g.kontekst(ELA).nazwa,'Ela Później','tożsamość idzie dalej od świadka, a treningi są z chwili kopii')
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
  const x=await swiat(t),k=zrobKopie({pliki:x.pliki,cel:x.cel}),cel0=join(x.cel,'pusty')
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
    assert.throws(()=>odtworz({kopia:d,cel:cel0,rejestr:[],dowod:glowa(pusty())}),kod(409),opis)
    assert.ok(BAZY.every(n=>!existsSync(join(cel0,n+'.sqlite'))),opis)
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
  assert.equal(czytajRejestr(cel).length,1)
  for(const co of ['Ania',ANIA])assert.ok(!readFileSync(join(cel,'usuniecia.json')).includes(co),co)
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
  for(const [nazwa,zmiana] of [['odlozone-znane','DROP TABLE g_wstepy; PRAGMA user_version=5'],['odlozone-nowsze','PRAGMA user_version=99']]){
    cpSync(daleka,join(cel,nazwa),{recursive:true})
    const db=new DatabaseSync(join(cel,nazwa,'genesis.sqlite'))
    db.exec(zmiana)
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

test('kopia z wcześniejszego wydania: usunięte konto znika, a baza zostaje w budowie, którą to wydanie otworzy',async t=>{
  const x=await swiat(t),{cel,pliki}=x
  await usun(x,'ela')
  await x.s.stop()
  const sql=(p,...z)=>{const db=new DatabaseSync(p);try{for(const q of z)db.exec(q)}finally{db.close()}}
  const budowa=k=>{const p=plikiW(k),z=(b,q)=>{const db=new DatabaseSync(b,{readOnly:true});try{return Object.values(db.prepare(q).get())[0]}finally{db.close()}}
    return [z(p.genesis,'PRAGMA user_version'),z(p.genesis,"SELECT count(*) FROM sqlite_master WHERE name='g_dokumenty'"),z(p.klub,"SELECT group_concat(name) FROM pragma_table_xinfo('zdarzenia')")]}
  const wiersze=k=>{const db=new DatabaseSync(plikiW(k).klub,{readOnly:true});try{return db.prepare('SELECT konto FROM zdarzenia ORDER BY konto').all().map(r=>r.konto===ANIA?'Ania':'Wiola')}finally{db.close()}}
  // Tak wyglądały bazy przed regulaminem, przed własnymi słowami w rozmowie z trenerem i przed chwilą zapisu posiłku.
  const STARA=[6,0,'nr,org,konto,rodzaj,data,autor,klucz,wartosc']
  sql(pliki.genesis,'DROP TABLE g_dokumenty; DROP TABLE g_zdrowie; DROP TABLE g_zdrowie_cofniecia; PRAGMA user_version=6')
  sql(pliki.klub,'ALTER TABLE zdarzenia DROP COLUMN zapisano; ALTER TABLE zdarzenia DROP COLUMN watek; ALTER TABLE zdarzenia DROP COLUMN tresc',
    `INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES('las','${ANIA}','posilek','2026-12-20','zawodnik','obiad',700),('las','kwwwwwwwwwww2','posilek','2026-12-20','zawodnik','obiad',800)`)
  const {katalog}=zrobKopie({pliki,cel,commit:'stare'}),daleka=join(cel,'daleko'),obca=join(cel,'obca')
  cpSync(katalog,daleka,{recursive:true})
  assert.deepEqual(budowa(katalog),STARA)
  assert.deepEqual(wiersze(katalog),['Ania','Wiola'])
  assert.deepEqual(oczyscKopie({cel,konta:[ANIA]}),{oczyszczone:1,bez:0,bledy:[]})
  const [k]=spisKopii(cel)
  assert.deepEqual([budowa(k.katalog),wiersze(k.katalog),sprawdzKopie(k.katalog).manifest.commit],[STARA,['Wiola'],'stare'])
  for(const co of ['Ania Znikająca','Profil ania','Wpis ania'])assert.ok(!wszystko(k.katalog).includes(co),co)
  // Odtworzenie oddaje tę samą budowę. Dopiero wydanie, które na niej wstanie, podnosi ją po swojemu.
  zapiszRejestr(cel,[{konto:ANIA,czas:Date.now()}])
  const nowy=join(cel,'nowy'),rejestr=czytajRejestr(cel)
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr,dowod:glowa(rejestr)}).ponowioneUsuniecia,1)
  assert.deepEqual([budowa(nowy),wiersze(nowy)],[STARA,['Wiola']])
  const g=genesis(plikiW(nowy).genesis)
  assert.deepEqual([g.kontekst(ANIA).stan,g.sprawdz().ok],['usuniete',true])
  g.zamknij()
  assert.deepEqual(budowa(nowy).slice(0,2),[8,1])
  // Kolumna, o której nikt nie zdecydował, to co innego niż kolumna, której jeszcze nie było.
  sql(pliki.klub,'ALTER TABLE zdarzenia ADD COLUMN tajne TEXT')
  zrobKopie({pliki,cel:obca,commit:'obce'})
  assert.match(oczyscKopie({cel:obca,konta:[ANIA]}).bledy.join(),/klub\.zdarzenia: inne kolumny/)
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

const powod=re=>e=>e.kod===409&&re.test(e.message)
async function poUsunieciu(t,klucz=null){
  const x=await swiat(t),{cel,pliki}=x
  zapiszRejestr(cel,[],{klucz})
  const k=zrobKopie({pliki,cel,klucz}),daleka=join(cel,'daleko','kopia'),stary=join(cel,'stary')
  cpSync(k.katalog,daleka,{recursive:true})
  mkdirSync(stary)
  cpSync(join(cel,'usuniecia.json'),join(stary,'usuniecia.json'))
  await usun(x,'ania')
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM),{klucz})
  const rejestr=czytajRejestr(cel,{klucz})
  return {...x,klucz,daleka,stary,rejestr,swiadek:glowa(rejestr)}
}

test('rejestr usunięć: łańcuch, świadek i podpis serwera',async t=>{
  const klucz=kluczKopii(randomBytes(32).toString('hex')),inny=randomBytes(32),D=86400000
  const a=dopisz(pusty(),[{konto:ELA,czas:9*D},{konto:ANIA,czas:5*D}],klucz),g=glowa(a)
  assert.deepEqual(a.map(u=>u.dzien),['1970-01-06','1970-01-10'],'kolejność według czasu usunięcia')
  // Bez klucza serwera nie da się sprawdzić, czyje to wpisy, nawet gdy ktoś zna numery kont z innej kopii.
  for(const [i,konto] of [ANIA,ELA].entries())assert.notEqual(a[i].odcisk,odcisk(konto))
  assert.deepEqual(zNapisu('usunięcia: '+napis(g)+'\n-----BEGIN'),g)
  for(const zly of ['',null,'17','2:abc',napis(g)+'0',napis({numer:2,skrot:'Z'.repeat(64)})])assert.equal(zNapisu(zly),null,String(zly))
  assert.ok(obejmuje(a,g)&&obejmuje(a,glowa(a.slice(0,1)))&&obejmuje(a,glowa(pusty())))
  for(const zle of [a.slice(0,1),[...a].reverse(),[{...a[0],dzien:'1970-01-07'},a[1]],[]])assert.equal(obejmuje(zle,g),false)
  assert.deepEqual([nowszy(a,a.slice(0,1)),nowszy(a.slice(0,1),a),nowszy(a,[...a].reverse())].map(x=>x&&x.length),[2,2,null])
  assert.equal(dopisz(a,[{konto:ANIA,czas:7*D}],klucz).length,2,'to samo konto drugi raz')
  assert.throws(()=>kluczKopii('abc'),kod(503))
  const x=await poUsunieciu(t,klucz),nowy=n=>join(x.cel,'p-'+n)
  assert.ok(sprawdzKopie(x.daleka,{klucz}).ok)
  assert.equal(sprawdzKopie(x.daleka,{klucz:inny}).powod,'brak podpisu tego serwera')
  assert.throws(()=>czytajRejestr(x.cel,{klucz:inny}),powod(/podpisu tego serwera/))
  // Ktoś z dostępem do drugiej lokalizacji podkłada własną, wewnętrznie poprawną kopię i własny rejestr.
  const obca=join(x.cel,'obca'),obcy=join(x.cel,'obcy-rejestr'),wlasna=zrobKopie({pliki:x.pliki,cel:obca,klucz:inny})
  zapiszRejestr(obcy,[{konto:ELA,czas:Date.now()}],{klucz:inny})
  assert.throws(()=>odtworz({kopia:wlasna.katalog,cel:nowy('kopia'),rejestr:x.rejestr,dowod:x.swiadek,klucz}),powod(/brak podpisu/))
  assert.throws(()=>czytajRejestr(obcy,{klucz}),powod(/podpisu/))
  assert.equal(sprawdzKopie(zrobKopie({pliki:x.pliki,cel:obca}).katalog,{klucz}).ok,false,'kopia bez podpisu')
  const m=join(x.daleka,'manifest.json'),dobry=readFileSync(m,'utf8')
  writeFileSync(m,JSON.stringify({...JSON.parse(dobry),czas:1}))
  assert.equal(sprawdzKopie(x.daleka,{klucz}).ok,false,'zmieniony manifest')
  writeFileSync(m,dobry)
  // Tyle samo wpisów, ale inne: rejestr nie jest tym, który widział świadek.
  assert.throws(()=>odtworz({kopia:x.daleka,cel:nowy('inny'),rejestr:dopisz(pusty(),[{konto:ELA,czas:Date.now()}],klucz),dowod:x.swiadek,klucz}),powod(/nie zgadza się ze świadkiem/))
  assert.equal(odtworz({kopia:x.daleka,cel:nowy('dobry'),rejestr:x.rejestr,dowod:x.swiadek,klucz}).ponowioneUsuniecia,1)
  // Oczyszczona kopia dostaje nowy podpis. Inaczej po pierwszym usunięciu konta żadna kopia nie dałaby się odtworzyć.
  assert.equal(oczyscKopie({cel:x.cel,rejestr:x.rejestr,klucz}).oczyszczone,1)
  assert.ok(spisKopii(x.cel).every(k=>sprawdzKopie(k.katalog,{klucz}).ok))
  // Poprawny kształt, ale treść nie pasuje do zapisanej głowy: ktoś usunął albo podmienił wpis.
  const plikR=join(x.cel,'usuniecia.json'),calyR=JSON.parse(readFileSync(plikR,'utf8'))
  for(const usuniecia of [[],[{...calyR.usuniecia[0],dzien:'2020-01-01'}],[...calyR.usuniecia,calyR.usuniecia[0]]]){
    writeFileSync(plikR,JSON.stringify({...calyR,usuniecia}))
    assert.throws(()=>czytajRejestr(x.cel),powod(/uszkodzony/))
    assert.throws(()=>zapiszRejestr(x.cel,[]),powod(/uszkodzony/),'zapis nie zastępuje uszkodzonego rejestru')
  }
  // Rejestr da się odbudować z żywych baz, ale tylko świadomie.
  await x.s.stop()
  assert.throws(()=>odbudujRejestr({katalog:x.s.katalog,kopie:x.cel,klucz}),powod(/świadka albo/))
  assert.deepEqual(odbudujRejestr({katalog:x.s.katalog,kopie:x.cel,klucz,dowod:x.swiadek}),x.swiadek)
  assert.ok(readdirSync(x.cel).some(n=>n.startsWith('zastapiony-')))
  // Kopia pamięta głowę rejestru ze swojej chwili. Starszy rejestr nie przejdzie nawet do kwarantanny.
  const pozna=zrobKopie({pliki:x.pliki,cel:x.cel,klucz}),osobno=join(x.cel,'osobno','kopia')
  cpSync(pozna.katalog,osobno,{recursive:true})
  for(const p of Object.values(x.pliki))rmSync(p)
  assert.throws(()=>odtworz({kopia:osobno,cel:nowy('pozna'),rejestr:czytajRejestr(x.stary,{klucz}),kwarantanna:true,klucz}),powod(/starszy niż kopia/))
})

test('druga lokalizacja i świadek: rejestr wychodzi pierwszy, a przerwa, pusty dysk i cofnięty serwer niczego tam nie psują',{skip:process.platform==='win32'&&'druga lokalizacja działa tylko na serwerze z Linuksem'},async t=>{
  const klucz=randomBytes(32),x=await poUsunieciu(t,klucz),robocze=join(x.cel,'.robocze'),cel=join(x.cel,'..','lustro-'+randomBytes(4).toString('hex'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  const tozsamosc=join(x.cel,'klucz.txt')
  execFileSync('age-keygen',['-o',tozsamosc],{stdio:'ignore'})
  const odbiorca=/public key: (\S+)/.exec(readFileSync(tozsamosc,'utf8'))[1],listy=[],tytuly=[]
  let odpowiedz=200
  const skrzynka=http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d).on('end',()=>{if(odpowiedz===200){listy.push(b);tytuly.push(q.headers.title)}r.writeHead(odpowiedz).end()})})
  await new Promise(ok=>skrzynka.listen(0,'127.0.0.1',ok))
  t.after(()=>{skrzynka.closeAllConnections();skrzynka.close()})
  const q={kopie:x.cel,robocze,odbiorca,cel,swiadek:'http://127.0.0.1:'+skrzynka.address().port+'/ping',klucz,laboratorium:true},stan=()=>stanLustra(join(robocze,'stan.json'))
  const odszyfruj=(plik,dokad)=>execFileSync('age',['-d','-i',tozsamosc,'-o',dokad,plik])
  const pierwszy=await lustro(q)
  assert.deepEqual([pierwszy.ok,pierwszy.kopii,pierwszy.bledy],[true,1,[]])
  assert.deepEqual(stan().swiadek.numer,1)
  assert.deepEqual(zNapisu(listy[0]),x.swiadek)
  assert.deepEqual(zNapisu(tytuly[0]),x.swiadek,'tytuł wystarcza do odtworzenia, gdy treść przepadnie')
  await lustro(q)
  assert.equal(listy.length,1,'bez nowych usunięć nie ma nowej wiadomości')
  await lustro({...q,zegar:()=>Date.now()+21*3600000})
  assert.equal(listy.length,2,'raz na dobę znak życia')
  assert.ok(!listy[0].includes(ANIA)&&!JSON.stringify(stan()).includes(ANIA),'numer konta nie wychodzi jawnie')
  // Świadek niesie też sam rejestr. Wystarczy, gdy zginą obie lokalizacje.
  const zeSwiadka=join(x.cel,'ze-swiadka')
  mkdirSync(zeSwiadka)
  writeFileSync(join(zeSwiadka,'list'),listy[0].slice(listy[0].indexOf('-----BEGIN')))
  odszyfruj(join(zeSwiadka,'list'),join(zeSwiadka,'usuniecia.json'))
  assert.deepEqual(glowa(czytajRejestr(zeSwiadka,{klucz})),x.swiadek)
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
  assert.deepEqual(dalekoRejestr().map(n=>n.slice(0,16)),['usuniecia-000002'],'poprzedni rejestr znika, bo nowy go zawiera')
  assert.match(najnowszyRejestr(join(cel,'rejestr')),/^usuniecia-000002-/)
  // Pusty dysk po awarii: kopii brak, więc druga lokalizacja zostaje nietknięta. Z pustym rejestrem nie wychodzi nic, z właściwym tylko on.
  const pustySerwer=join(x.cel,'pusty-serwer')
  zapiszRejestr(pustySerwer,[],{klucz})
  await assert.rejects(lustro({...q,kopie:pustySerwer,robocze:join(x.cel,'.r2')}),powod(/zna usunięcia, których nie ma/))
  writeFileSync(join(pustySerwer,'usuniecia.json'),readFileSync(join(x.cel,'usuniecia.json')))
  for(const godziny of [0,49]){
    const swiezy=await lustro({...q,kopie:pustySerwer,robocze:join(x.cel,'.r2'),zegar:()=>Date.now()+godziny*3600000})
    assert.deepEqual([swiezy.ok,swiezy.bledy.length,daleko()],[false,1,przed],godziny+' h po awarii')
  }
  // Obcy plik w drugiej lokalizacji jest zgłaszany, a praca idzie dalej.
  writeFileSync(join(cel,'rejestr','usuniecia-000009-'+'b'.repeat(16)+'.json.age'),'x')
  const obcy=await lustro(q)
  assert.deepEqual([obcy.ok,obcy.bledy,obcy.kopii],[false,['rejestr: obce pliki w drugiej lokalizacji: 1'],1])
  rmSync(join(cel,'rejestr','usuniecia-000009-'+'b'.repeat(16)+'.json.age'))
  // Serwer stracił świeżą kopię, choć nikt nie usunął konta. Druga lokalizacja zachowuje swoją, dopóki to nie jest zwykła rotacja.
  const nowa=zrobKopie({pliki:x.pliki,cel:x.cel,klucz})
  assert.ok((await lustro(q)).ok)
  const pelne=daleko()
  rmSync(nowa.katalog,{recursive:true})
  const bezKopii=await lustro(q)
  assert.deepEqual([bezKopii.ok,bezKopii.bledy.length,daleko()],[false,1,pelne])
  assert.match(bezKopii.bledy[0],/świeże kopie, których nie ma na serwerze/)
  assert.ok((await lustro({...q,zegar:()=>Date.now()+49*3600000})).ok)
  assert.deepEqual([daleko().length,daleko().some(n=>n.startsWith(nowa.nazwa))],[pelne.length-1,false])
  // Ten sam serwer z cofniętym rejestrem niczego nie wysyła, także do świadka. Nawet gdy cofnęły się również zapiski lustra.
  const ile=listy.length,tam=[daleko(),dalekoRejestr()]
  writeFileSync(join(x.cel,'usuniecia.json'),readFileSync(join(x.stary,'usuniecia.json')))
  for(const r of [robocze,join(x.cel,'.r3')])await assert.rejects(lustro({...q,robocze:r}),powod(/zna usunięcia, których nie ma/))
  assert.deepEqual([daleko(),dalekoRejestr()],tam)
  assert.equal((await potwierdzStart({...q,rozruch:'r'})).wynik,'starszy','to samo widać przed otwarciem baz')
  assert.equal(listy.length,ile)
  // Przeprowadzka drugiej lokalizacji: nową ustawia się świadomie. Tej samej, która straciła rejestr, nie da się ustawić od nowa.
  writeFileSync(join(x.cel,'usuniecia.json'),readFileSync(join(pustySerwer,'usuniecia.json')))
  const nowaCel=cel+'-nowa',start=o=>potwierdzStart({...q,rozruch:'r',...o})
  t.after(()=>rmSync(nowaCel,{recursive:true,force:true}))
  assert.equal((await start()).wynik,'zgodny')
  await assert.rejects(start({cel:nowaCel}),kod(503))
  assert.equal((await start({cel:nowaCel,pierwszy:true})).wynik,'zgodny')
  rmSync(join(cel,'rejestr'),{recursive:true})
  await assert.rejects(start({pierwszy:true}),kod(503))
  await assert.rejects(lustro({...q,swiadek:'http://przyklad.test/ping'}),kod(503),'świadek tylko przez https')
  await assert.rejects(lustro({...q,odbiorca:'-R plik'}),kod(503))
  await assert.rejects(lustro({...q,cel:'--delete'}),kod(503))
})

// Kopia robiona z zewnątrz albo zwykłe zajrzenie do pliku trzyma odczyt przez chwilę. Zapis w tej chwili dostaje "database is locked".
// Gdyby po nim została otwarta transakcja, następne zapisy wyglądałyby na udane i znikały przy pierwszym wycofaniu, a inne
// połączenia (usuwanie konta, eksport, kopia) nie mogłyby czytać pliku.
test('ktoś czyta bazę w chwili zapisu: odmowa niczego nie zostawia otwartego, a następny zapis jest trwały',t=>{
  const dir=mkdtempSync(join(tmpdir(),'blokada-')),plik=join(dir,'h.sqlite'),db=new DatabaseSync(plik),cudze=new DatabaseSync(plik)
  t.after(()=>{for(const x of [db,cudze])x.close();rmSync(dir,{recursive:true,force:true})})
  let teraz=Date.parse('2026-12-22T10:00:00Z'),s
  function odmowa(fn,opis){
    cudze.exec('BEGIN')
    cudze.prepare('SELECT count(*) FROM sqlite_master').get()
    try{assert.throws(fn,/database is locked/,opis)}finally{cudze.exec('COMMIT')}
    assert.equal(db.isTransaction,false,opis+': transakcja nie została otwarta')
    assert.ok(cudze.prepare('SELECT count(*) n FROM sqlite_master').get().n>=0,opis+': inne połączenie czyta')
  }
  odmowa(()=>portOne(db),'port One')
  portOne(db)
  odmowa(()=>spolecznosc(db),'magazyn Heritage')
  s=spolecznosc(db,{zegar:()=>teraz})
  const ala={org:'las',kto:'ala'},ola={org:'las',kto:'ola'}
  for(const p of [ala,ola])s.zmien(p,{typ:'profil',nazwa:'Osoba '+p.kto,widok:'publiczny',klucz:'profil'})
  s.zmien(ala,{typ:'pojedynek',id:'ola',tryb:'km',dni:7,zgoda:true,klucz:'poj'})
  // Odczyt, który przy okazji zapisuje: zaproszenie do pojedynku właśnie wygasło.
  teraz+=8*86400000
  odmowa(()=>s.czytaj(ola),'odczyt społeczności')
  assert.equal(s.czytaj(ola).pojedynki[0].stan,'wygasł')
  // Druga kontrola aktualności wypada już wewnątrz punktu zapisu.
  let dziennikOdmawia=false,pytan=0
  const migawka={wersja:0,wpisy:[],historia:[],cel:null},dziennik=dziennikOne(db,{kontekst:()=>({org:'las',konto:'ala',rola:'zawodnik',rewizja:0,wygasa:teraz+1}),
    wykonaj(){if(dziennikOdmawia&&++pytan>1)throw Error('odmowa');return migawka}},()=>teraz)
  odmowa(()=>dziennik.odczyt({id:'x',rewizja:0}),'przyjęcie dziennika One')
  assert.equal(dziennik.odczyt({id:'x',rewizja:0}).wersja,0)
  // Wewnątrz cudzej transakcji błąd cofa tylko własną część.
  db.exec('BEGIN')
  db.prepare("INSERT INTO one_cele_czas VALUES('las','ola',60,1)").run()
  migawka.wersja=1
  dziennikOdmawia=true
  assert.throws(()=>dziennik.odczyt({id:'x',rewizja:0}),/odmowa/)
  assert.throws(()=>s.czytaj({...ola,sprawdz(){throw Error('odmowa')}}),/odmowa/)
  assert.equal(db.isTransaction,true,'cudza transakcja trwa')
  db.exec('COMMIT')
  assert.equal(cudze.prepare('SELECT sekundy FROM one_cele_czas').get().sekundy,60)
})

