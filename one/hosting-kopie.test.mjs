import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {genesis,SYSTEM} from './genesis/genesis.mjs'
import {BAZY,czytajRejestr,oczyscKopie,odtworz,plikiW,posprzataj,sprawdzKopie,spisKopii,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'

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
  assert.throws(()=>odtworz({kopia:k.katalog,cel:s.katalog}),kod(409),'odtworzenie nie nadpisuje istniejących baz')
  await s.stop()
  // Utrata serwera: pusty katalog, ta sama aplikacja, ten sam stan.
  for(const p of Object.values(pliki))rmSync(p)
  assert.deepEqual(odtworz({kopia:k.katalog,cel:s.katalog}),{czas:k.czas,commit:'abc',ponowioneUsuniecia:0})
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
    assert.throws(()=>odtworz({kopia:d,cel:pusty}),kod(409),opis)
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
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr:czytajRejestr(cel)}).ponowioneUsuniecia,1)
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
