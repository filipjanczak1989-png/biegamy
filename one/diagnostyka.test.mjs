// Dziennik błędów serwera: co zapisuje, czego nigdy nie zapisze i co się dzieje, gdy sam się zepsuje (hosting/DIAGNOSTYKA.md).
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {connect} from 'node:net'
import {appendFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {diagnostyka,kodOdpowiedzi,MODULY_DZIENNIKA,operacjaZadania,PRACE,sito,sladBledu,DNI,ROZMIAR_DNIA,WPISOW_NA_GODZINE} from './diagnostyka.mjs'
import {serwer} from './serwer.mjs'
import {klub} from './klub.mjs'
import {laboratoriumFit} from './dane.mjs'

const H=3600000,DOBA=24*H,START=Date.parse('2026-12-25T10:00:00Z'),WYDANIE='0123456789abcdef0123456789abcdef01234567'
const POLA=['v','co','czas','numer','blad','wydanie','modul','operacja','kod','rodzaj','znak','opis','slad']
function srodowisko(t,dodatek={}){
  const dir=mkdtempSync(join(tmpdir(),'diagnostyka-')),katalog=join(dir,'diagnostyka'),linie=[]
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  let teraz=START
  const nowy=(inne={})=>diagnostyka({katalog,wydanie:WYDANIE,zegar:()=>teraz,pisz:(co,d)=>linie.push({co,...d}),...dodatek,...inne})
  const pliki=()=>readdirSync(katalog).filter(n=>n.startsWith('bledy-')).sort()
  const wiersze=()=>pliki().flatMap(n=>readFileSync(join(katalog,n),'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)))
  return {dir,katalog,linie,nowy,pliki,wiersze,czekaj:ms=>{teraz+=ms},teraz:()=>teraz}
}
// Prawdziwe wyjątki, jakie rzuca silnik, a nie napisy udające wyjątek.
const zlap=fn=>{try{fn()}catch(e){return e}throw Error('oczekiwano wyjątku')}
const pustaWartosc=()=>zlap(()=>{let osoba;return osoba.imie})

test('nieprzewidziany wyjątek dostaje numer, miejsce w kodzie i wydanie, a odmowa nie jest błędem',t=>{
  const s=srodowisko(t),d=s.nowy()
  for(const kod of [400,401,403,404,409,428,429])assert.equal(d.zglos(Object.assign(Error('odmowa'),{kod}),{typ:'treningi',kod}),null)
  assert.equal(d.zglos(Object.assign(Error('wyłączone na tym serwerze'),{kod:503,odmowa:true}),{typ:'dodajTelefon',kod:503}),null)
  assert.deepEqual([s.wiersze(),d.stan().rodzajow],[[],0])
  const numer=d.zglos(pustaWartosc(),{typ:'treningi'}),w=s.wiersze()
  assert.match(numer,/^[B-DF-HJ-NP-TV-XZ2-9]{4}-[B-DF-HJ-NP-TV-XZ2-9]{4}$/)
  assert.equal(w.length,1)
  assert.deepEqual(Object.keys(w[0]),POLA)
  assert.deepEqual({...w[0],blad:null,slad:null},{v:1,co:'blad',czas:'2026-12-25T10:00:00Z',numer,blad:null,wydanie:'01234567',modul:'One',operacja:'treningi',kod:500,rodzaj:'TypeError',znak:null,opis:'odczyt pola z pustej wartości',slad:null})
  assert.match(w[0].slad[0],/^diagnostyka\.test\.mjs:\d+$/)
  assert.match(w[0].slad[1],/^diagnostyka\.test\.mjs:\d+ zlap$/)
  // Usterka bazy albo drugiej strony (5xx) to też błąd serwera.
  assert.ok(d.zglos(Object.assign(Error('x'),{kod:503}),{typ:'treningi',kod:503}))
  assert.equal(s.wiersze().at(-1).kod,503)
  assert.deepEqual(s.linie.map(l=>Object.keys(l).join()),Array(2).fill('co,numer,blad,modul,operacja,opis'))
})

test('kod odpowiedzi: bez kodu 500, a złe dane Heritage zostają odmową 400',()=>{
  assert.equal(kodOdpowiedzi(Error('x')),500)
  assert.equal(kodOdpowiedzi(Object.assign(Error('x'),{kod:409})),409)
  for(const kod of ['409',99,200,600,NaN,null])assert.equal(kodOdpowiedzi(Object.assign(Error('x'),{kod})),500)
  assert.equal(kodOdpowiedzi(RangeError('Niepełne lub sprzeczne dane Heritage')),400)
  assert.equal(kodOdpowiedzi(RangeError('Invalid time value')),500)
  assert.equal(kodOdpowiedzi(null),500)
})

// Wszystko, czego dziennik nie może znać. Każda wartość wchodzi każdą drogą, jaką wyjątek i żądanie potrafią przynieść.
const TAJNE=['Zofia Testowa','zofia@przyklad.pl','tetno-187','Boli mnie lewe kolano','Notatka trenera o Zofii','Wiesław, zrób mi plan','haslo-Bardzo1Tajne','eyJhbGciOiJFUzI1NiJ9.tajny','52.228711','17.276842','k-7f3a9c2e41b0','bearer 9f8e7d']
const zaden=(tekst,skad)=>{for(const x of TAJNE)assert.ok(!tekst.includes(x)&&!tekst.includes(JSON.stringify(x).slice(1,-1)),skad+' zawiera: '+x)}

test('dane osób nie wchodzą do dziennika żadną drogą: treść, ślad, nazwa klasy, znak, polecenie, pola dodatkowe',t=>{
  const s=srodowisko(t),d=s.nowy()
  for(const x of TAJNE){
    d.zglos(Error(x),{typ:'treningi'})
    d.zglos(TypeError(`Cannot read properties of undefined (reading '${x}')`),{typ:'treningi'})
    d.zglos(zlap(()=>JSON.parse('{"imie":'+x)),{typ:'treningi'})
    assert.ok(d.zglos(Object.assign(Error('x'),{name:x,code:x,stack:x}),{typ:x,podtyp:x,praca:x}),'nieznana nazwa nie gubi błędu')
    d.zglos(Object.assign(Error('x'),{code:'E'+x.toUpperCase().replace(/\W/g,''),kod:x}),{typ:'heritage',podtyp:x})
    // Treść udaje ślad: wskazuje istniejący plik i podaje „funkcję”.
    d.zglos(Error(x+'\n    at '+x.replace(/\W/g,'')+' ('+new URL('./serwer.mjs',import.meta.url).href+':1:1)'),{typ:'treningi'})
    // Treść zmieniona po utworzeniu wyjątku: ślad ma starą treść, więc nie da się jej odciąć.
    const zmieniony=Error(x+'\n    at '+x.replace(/\W/g,'')+' ('+new URL('./serwer.mjs',import.meta.url).href+':1:1)')
    void zmieniony.stack
    zmieniony.message='inna'
    d.zglos(zmieniony,{typ:'treningi'})
    d.zglos(Object.assign(Error('x'),{cause:Error(x),dane:{imie:x},errors:[Error(x)]}),{typ:'treningi',q:{notatka:x},sesja:x})
    d.zglos(new (class extends Error{get name(){return x}})(x),{typ:'treningi'})
    d.zglos(x,{typ:'treningi'})
    d.zglos({message:x,name:x,stack:x},{typ:{toString:()=>x}})
  }
  d.zrzut()
  for(const n of s.pliki())zaden(readFileSync(join(s.katalog,n),'utf8'),n)
  zaden(JSON.stringify(s.linie),'dziennik usługi')
  zaden(JSON.stringify(d.stan()),'stan')
  zaden(JSON.stringify(d.paczka({usluga:null})),'paczka')
  const w=s.wiersze()
  assert.ok(w.length>20)
  for(const wpis of w)assert.deepEqual(sito(wpis),wpis)
  assert.ok(w.every(x=>!x.slad?.some(r=>r.startsWith('serwer.mjs:1 '))),'treść wyjątku nie dopisuje funkcji do śladu')
  assert.ok(w.every(x=>x.operacja===undefined||['treningi','heritage','nieznane'].includes(x.operacja)))
  assert.ok(w.every(x=>x.rodzaj===undefined||['Error','TypeError','SyntaxError','Inny'].includes(x.rodzaj)))
  assert.ok(w.every(x=>x.znak===undefined||x.znak===null))
})

test('ślad zna tylko nasze pliki, bez katalogu na dysku i bez cudzego kodu',t=>{
  const s=srodowisko(t),obcy=join(s.dir,'obcy.mjs')
  writeFileSync(obcy,'export const zle=()=>{throw Error("x")}\n')
  return import(pathToFileURL(obcy).href).then(({zle})=>{
    const e=zlap(zle),slad=sladBledu(e)
    assert.ok(e.stack.includes('obcy.mjs'))
    assert.ok(slad.length&&slad.every(r=>/^diagnostyka\.test\.mjs:\d+/.test(r)),slad.join())
    assert.ok(!slad.join().includes(s.dir)&&!slad.join().includes('file:')&&!slad.join().includes('/'))
    // Cudzy adres tej samej długości co nasz, zakończony nazwą naszego pliku, nadal jest cudzy.
    const nasz=new URL('./',import.meta.url).href
    assert.deepEqual(sladBledu({message:'x',stack:'Error: x\n    at a (file:///'+'x'.repeat(nasz.length-8)+'serwer.mjs:3:4)'}),[])
    // Ramka z naszym adresem, ale plikiem, którego nie ma, nie wchodzi.
    assert.deepEqual(sladBledu({message:'x',stack:'Error: x\n    at a ('+new URL('./nie-ma-mnie.mjs',import.meta.url).href+':3:4)'}),[])
    assert.deepEqual(sladBledu({message:'x',stack:'Error: x\n    at a ('+new URL('./serwer.mjs',import.meta.url).href+':3:4)'}),['serwer.mjs:3 a'])
  })
})

test('usterka bazy: ograniczenie i znak bez wartości, która je złamała',t=>{
  const s=srodowisko(t),d=s.nowy(),db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE osoby(imie TEXT PRIMARY KEY) STRICT,WITHOUT ROWID'.replace(' STRICT,WITHOUT ROWID',' WITHOUT ROWID'))
  db.prepare('INSERT INTO osoby VALUES(?)').run('Zofia Testowa')
  d.zglos(zlap(()=>db.prepare('INSERT INTO osoby VALUES(?)').run('Zofia Testowa')),{typ:'zapiszReczny'})
  d.zglos(zlap(()=>db.prepare('SELECT * FROM nie_ma')),{typ:'zapiszReczny'})
  assert.deepEqual(s.wiersze().map(w=>[w.znak,w.opis]),[['ERR_SQLITE_ERROR','baza: wpis już istnieje'],['ERR_SQLITE_ERROR','baza: brakuje tabeli albo kolumny']])
  assert.ok(!readFileSync(join(s.katalog,s.pliki()[0]),'utf8').includes('Zofia'))
})

test('ten sam błąd ma jeden numer rodzaju, a inne miejsce w kodzie inny',t=>{
  const s=srodowisko(t),d=s.nowy(),raz=()=>pustaWartosc(),dwa=()=>zlap(()=>{const lista=null;return lista.length})
  for(let i=0;i<3;i++)d.zglos(raz(),{typ:'treningi'})
  d.zglos(raz(),{typ:'mojaForma'})
  d.zglos(dwa(),{typ:'treningi'})
  const w=s.wiersze()
  assert.equal(new Set(w.slice(0,4).map(x=>x.blad)).size,1)
  assert.notEqual(w[4].blad,w[0].blad)
  assert.equal(new Set(w.map(x=>x.numer)).size,5,'numer zgłoszenia jest za każdym razem inny')
  // Pomocnik, który rzuca wyjątek za wszystkich, nie skleja różnych miejsc w jeden rodzaj.
  const adres=n=>new URL('./'+n,import.meta.url).href,z=(plik,linia)=>({name:'Error',message:'x',stack:`Error: x\n    at wymagaj (${adres('heritage/reguly.mjs')}:31:42)\n    at zapisz (${adres(plik)}:${linia}:5)`})
  d.zglos(z('heritage/most.mjs',10),{typ:'heritage'})
  d.zglos(z('platforma.mjs',20),{typ:'heritage'})
  const [a,b]=s.wiersze().slice(-2)
  assert.notEqual(a.blad,b.blad)
  assert.deepEqual([a.modul,b.modul],['Heritage','One'])
})

test('częstotliwość jest pełna, a plik krótki: 20 wpisów na godzinę, potem sama liczba',t=>{
  const s=srodowisko(t),d=s.nowy(),raz=()=>pustaWartosc(),numery=[]
  for(let i=0;i<50;i++)numery.push(d.zglos(raz(),{typ:'treningi'}))
  assert.equal(s.wiersze().length,WPISOW_NA_GODZINE)
  assert.match(numery.at(-1),/^B-[0-9a-f]{8}$/,'powtórka ponad limit podaje numer rodzaju')
  assert.deepEqual([d.stan().godzina,d.stan().dzis],[50,50])
  d.zrzut()
  assert.deepEqual([d.stan().godzina,d.stan().dzis],[50,50],'zapis na dysk nie zeruje licznika godziny')
  assert.deepEqual(s.wiersze().slice(-1).map(w=>[w.co,w.ile]),[['seria',30]])
  for(let i=0;i<5;i++)d.zglos(raz(),{typ:'treningi'})
  s.czekaj(H)
  d.zglos(raz(),{typ:'treningi'})
  const w=s.wiersze()
  assert.deepEqual([w.filter(x=>x.co==='blad').length,w.filter(x=>x.co==='seria').map(x=>x.ile)],[21,[30,5]])
  assert.equal(w.find(x=>x.ile===5).czas,'2026-12-25T10:59:59Z','powtórki należą do swojej godziny')
  assert.equal(d.stan().godzina,1)
  s.czekaj(H)
  assert.deepEqual([d.stan().godzina,d.stan().dzis],[0,56],'cicha godzina kończy alarm')
  // Po restarcie częstotliwość czyta się z plików.
  const po=s.nowy(),p=po.paczka()
  assert.equal(po.stan().dzis,56)
  assert.deepEqual([p.bledy.length,p.bledy[0].ile,p.bledy[0].dni],[1,56,{'2026-12-25':56}])
  assert.deepEqual(p.bledy[0].operacje,{treningi:21})
})

test('alarm liczy błędy serwera, a nie złe dane z formularza',t=>{
  const s=srodowisko(t),d=s.nowy()
  for(let i=0;i<5;i++)d.zglos(RangeError('Niepełne lub sprzeczne dane Heritage'),{typ:'heritage',kod:400})
  assert.deepEqual([d.stan().godzina,d.stan().dzis,s.wiersze().length],[0,5,5])
  d.zglos(pustaWartosc(),{typ:'heritage'})
  assert.equal(d.stan().godzina,1)
})

test('rotacja: plik na dobę, czternaście dób, cudzych plików nie rusza',t=>{
  const s=srodowisko(t),d=s.nowy()
  mkdirSync(s.katalog,{recursive:true})
  writeFileSync(join(s.katalog,'bledy-notatka.jsonl'),'x')
  writeFileSync(join(s.katalog,'inny.txt'),'x')
  const paczka=d.zapiszPaczke(s.katalog)
  assert.match(paczka,/diagnostyka-202612251000\.json$/)
  for(let i=0;i<20;i++){
    d.zglos(pustaWartosc(),{typ:'treningi'})
    s.czekaj(DOBA)
  }
  const dni=s.pliki().filter(n=>/\d/.test(n))
  assert.deepEqual([dni.length,dni[0],dni.at(-1)],[DNI,'bledy-2026-12-31.jsonl','bledy-2027-01-13.jsonl'])
  assert.ok(!existsSync(paczka),'paczka znika razem z dniem, z którego pochodzi')
  assert.ok(existsSync(join(s.katalog,'bledy-notatka.jsonl'))&&existsSync(join(s.katalog,'inny.txt')))
  // Pamięć procesu, który żyje tygodniami, zna ten sam okres co pliki. Po ciszy znika też sam rodzaj.
  assert.equal(d.paczka().bledy[0].ile,DNI-1)
  s.czekaj(DNI*DOBA)
  d.zglos(TypeError('x is not iterable'),{typ:'treningi'})
  assert.equal(d.stan().rodzajow,1)
})

test('plik jednej doby ma granicę: dalej idą już tylko liczby',t=>{
  const s=srodowisko(t),d=s.nowy()
  d.zglos(pustaWartosc(),{typ:'treningi'})
  const plik=join(s.katalog,s.pliki()[0])
  appendFileSync(plik,'#'.repeat(ROZMIAR_DNIA-statSync(plik).size)+'\n')
  const przed=statSync(plik).size
  assert.ok(d.zglos(TypeError('x is not iterable'),{typ:'treningi'}))
  assert.equal(statSync(plik).size,przed)
  assert.deepEqual([d.stan().zgubione,d.stan().dziala],[1,true])
  for(let i=0;i<30;i++)d.zglos(pustaWartosc(),{typ:'mojaForma'})
  d.zrzut()
  assert.ok(readFileSync(plik,'utf8').includes('"co":"seria"'),'częstotliwość zapisuje się dalej')
})

// Dysk, który odmawia na zawołanie. Reszta to prawdziwe pliki.
import * as fs from 'node:fs'
function dyskZ(usterka){
  const dysk={appendFileSync:fs.appendFileSync,mkdirSync:fs.mkdirSync,readFileSync:fs.readFileSync,readdirSync:fs.readdirSync,unlinkSync:fs.unlinkSync,statSync:fs.statSync,writeFileSync:fs.writeFileSync}
  return Object.fromEntries(Object.entries(dysk).map(([n,fn])=>[n,(...a)=>{usterka(n,a);return fn(...a)}]))
}

test('pełny dysk: serwer dostaje numer jak zawsze, wpisy czekają w pamięci i wracają na dysk w kolejności',t=>{
  let pelny=false
  const s=srodowisko(t,{dysk:dyskZ((n,[plik,tresc])=>{
    if(!pelny||n!=='appendFileSync'||!tresc)return
    // Prawdziwy pełny dysk potrafi przyjąć pół wiersza.
    fs.appendFileSync(plik,tresc.slice(0,40))
    throw Object.assign(Error('ENOSPC: no space left on device, write /srv/Zofia Testowa'),{code:'ENOSPC'})
  })}),d=s.nowy()
  const numery=[d.zglos(pustaWartosc(),{typ:'treningi'})]
  pelny=true
  for(let i=0;i<5;i++)numery.push(d.zglos(pustaWartosc(),{typ:'mojaForma'}))
  assert.ok(numery.every(n=>/^[A-Z2-9]{4}-/.test(n)))
  assert.deepEqual([d.stan().dziala,d.stan().powod,d.stan().czeka,d.stan().zgubione],[false,'ENOSPC',5,0])
  assert.deepEqual(s.linie.filter(l=>l.co==='dziennik-bledow-nie-zapisuje'),[{co:'dziennik-bledow-nie-zapisuje',powod:'ENOSPC'}],'jedna linia na godzinę, bez treści')
  assert.equal(d.paczka().ostatnie.length,6,'paczka zna też to, co jeszcze nie trafiło na dysk')
  s.czekaj(H)
  d.zglos(pustaWartosc(),{typ:'mojaForma'})
  assert.equal(s.linie.filter(l=>l.co==='dziennik-bledow-nie-zapisuje').length,2)
  pelny=false
  // Miejsce wraca bez żadnego nowego błędu: wystarcza okresowy zrzut.
  d.zrzut()
  assert.deepEqual([d.stan().dziala,d.stan().powod,d.stan().czeka],[true,null,0])
  const cale=readFileSync(join(s.katalog,'bledy-2026-12-25.jsonl'),'utf8').split('\n').flatMap(l=>{try{return [JSON.parse(l)]}catch{return []}})
  assert.deepEqual(cale.map(w=>w.numer).slice(0,6),numery,'urwane wiersze nie zabrały całych')
  assert.equal(s.nowy().stan().dzis,7)
})

test('długa awaria zapisu: pamięć ma granicę, a dziennik mówi, ile stracił',t=>{
  const s=srodowisko(t,{dysk:dyskZ(n=>{if(n==='appendFileSync')throw Object.assign(Error('x'),{code:'EIO'})})}),d=s.nowy()
  for(let g=0;g<15;g++){
    for(let i=0;i<20;i++)assert.ok(d.zglos(pustaWartosc(),{typ:'treningi'}))
    s.czekaj(H)
  }
  assert.deepEqual([d.stan().czeka,d.stan().zgubione,d.stan().powod],[200,100,'EIO'])
})

test('katalog dziennika, którego nie da się założyć, widać od startu, a serwer pracuje',t=>{
  const s=srodowisko(t)
  writeFileSync(s.katalog,'to jest plik, a nie katalog')
  const d=s.nowy()
  assert.deepEqual([d.stan().dziala,d.stan().powod],[false,'EEXIST'])
  assert.ok(d.zglos(pustaWartosc(),{typ:'treningi'}))
  assert.equal(readFileSync(s.katalog,'utf8'),'to jest plik, a nie katalog')
  rmSync(s.katalog)
  d.zrzut()
  assert.deepEqual([d.stan().dziala,s.wiersze().length],[true,1])
})

test('uszkodzone pliki i obce wiersze: start działa, liczy to, co da się przeczytać, a paczka przepuszcza tylko swoje pola',t=>{
  const s=srodowisko(t),d=s.nowy()
  d.zglos(pustaWartosc(),{typ:'treningi'})
  const dobry=s.wiersze()[0],plik=join(s.katalog,s.pliki()[0])
  const wstaw=o=>appendFileSync(plik,JSON.stringify(o)+'\n')
  wstaw({...dobry,numer:'BCDF-GHJK',imie:'Zofia Testowa',dane:{haslo:'haslo-Bardzo1Tajne'}})
  for(const [pole,zle] of [['opis','Boli mnie lewe kolano'],['modul','Zofia Testowa'],['operacja','k-7f3a9c2e41b0'],['rodzaj','Zofia Testowa'],['znak','bearer 9f8e7d'],['slad',['Notatka trenera o Zofii']],['slad','x'],['numer','52.228711'],['wydanie','zofia@przyklad.pl'],['blad','tetno-187'],['czas','Zofia Testowa'],['kod','500'],['v',2],['co','inny']])wstaw({...dobry,[pole]:zle})
  appendFileSync(plik,'{"v":1,"co":"blad","czas":"2026-12-25T10:0')
  const po=s.nowy()
  po.zglos(pustaWartosc(),{typ:'treningi'})
  const p=po.paczka()
  assert.deepEqual([po.stan().dzis,p.ostatnie.length],[3,3],'urwany ostatni wiersz nie zabrał następnego wpisu')
  zaden(JSON.stringify(p),'paczka')
  for(const w of p.ostatnie)assert.deepEqual(Object.keys(w),POLA)
  // Pliku, którego nie da się przeczytać, brakuje w liczbach. Start i nowe wpisy działają.
  const slepy=s.nowy({dysk:dyskZ(n=>{if(n==='readFileSync')throw Object.assign(Error('x'),{code:'EACCES'})})})
  assert.ok(slepy.zglos(pustaWartosc(),{typ:'treningi'}))
  assert.equal(slepy.stan().dzis,1)
})

test('wrogi wyjątek i zepsuty dziennik usługi nie wywracają zgłoszenia',t=>{
  const s=srodowisko(t),d=s.nowy({pisz:()=>{throw Error('dziennik usługi nie działa')}})
  const wybucha=new Proxy({},{get(){throw Error('nie czytaj mnie')},has(){throw Error('x')},getPrototypeOf(){throw Error('x')}})
  const getter=Object.defineProperties(Error('x'),{message:{get(){throw Error('x')}},stack:{get(){throw Error('x')}},name:{get(){throw Error('x')}},code:{get(){throw Error('x')}},kod:{get(){throw Error('x')}}})
  const petla=Error('x')
  petla.cause=petla
  for(const e of [null,undefined,0,'tekst',Symbol('x'),{},[],wybucha,getter,petla,Object.assign(Error('x'),{message:{toString(){throw Error('x')}}}),Error('x'.repeat(5_000_000))])assert.ok(d.zglos(e,{typ:'treningi'}),'zgłoszenie '+typeof e)
  assert.ok(d.zglos(Error('x')))
  assert.ok(d.zglos(Error('x'),null))
  assert.equal(d.zglos(Error('x'),{get typ(){throw Error('x')}}),null,'niezrozumiałe zgłoszenie nie rzuca wyjątku')
  assert.deepEqual([s.wiersze().length,d.stan().zgubione],[14,1])
  for(const w of s.wiersze())assert.deepEqual(sito(w),w)
  assert.ok(readFileSync(join(s.katalog,s.pliki()[0])).length<20000,'ogromna treść nie wchodzi do pliku')
})

test('paczka: pełny obraz dla kogoś, kto naprawia, i nic poza nim',t=>{
  const s=srodowisko(t),d=s.nowy()
  for(let i=0;i<3;i++)d.zglos(pustaWartosc(),{typ:'treningi'})
  s.czekaj(DOBA)
  d.zglos(pustaWartosc(),{praca:'kopia zapasowa'})
  d.zglos(TypeError('x is not iterable'),{typ:'heritage',podtyp:'dodajFoto'})
  const plik=d.zapiszPaczke(join(s.dir,'paczki'),{usluga:{stan:'ok'}}),p=JSON.parse(readFileSync(plik,'utf8'))
  assert.deepEqual(Object.keys(p),['format','wersja','utworzono','wydanie','od','node','system','dziennik','dni','usluga','bledy','ostatnie'])
  assert.deepEqual([p.format,p.wydanie,p.od,p.utworzono,p.dni],['biegamy-one-diagnostyka','01234567','2026-12-25T10:00:00Z','2026-12-26T10:00:00Z',DNI])
  assert.deepEqual(p.bledy.map(b=>[b.ile,b.dni,b.pierwszy,b.ostatni,b.wydania,b.operacje,b.rodzaj,b.opis]),[
    [4,{'2026-12-25':3,'2026-12-26':1},'2026-12-25T10:00:00Z','2026-12-26T10:00:00Z',['01234567'],{treningi:3,'kopia zapasowa':1},'TypeError','odczyt pola z pustej wartości'],
    [1,{'2026-12-26':1},'2026-12-26T10:00:00Z','2026-12-26T10:00:00Z',['01234567'],{'heritage:dodajFoto':1},'TypeError','przejście po czymś, co nie jest listą']])
  assert.equal(p.ostatnie.length,5)
  if(process.platform!=='win32')assert.deepEqual([statSync(plik).mode&0o777,statSync(join(s.katalog,s.pliki()[0])).mode&0o777,statSync(s.katalog).mode&0o777],[0o600,0o600,0o700])
})

test('nazwy operacji: każde polecenie serwera jest znane, a wymyślone przez klienta nie',()=>{
  const json=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')),r=json('convergence/izolacja-rejestr.json'),s=json('convergence/uprawnienia-studio.json')
  const nazwy=[...Object.keys(r.zeZnacznikiem),...Object.keys(r.bezZnacznika)]
  assert.ok(nazwy.length>150)
  for(const n of nazwy){
    const [grupa,...reszta]=n.split(':'),nazwa=reszta.join(':')
    assert.equal(grupa==='one'?operacjaZadania(nazwa):operacjaZadania(grupa,nazwa),grupa==='one'?nazwa:n)
  }
  for(const n of Object.keys(s.role))assert.equal(operacjaZadania('studioOs',n),'studioOs:'+n)
  for(const x of ['Zofia Testowa','constructor','__proto__','toString','',null,undefined,5,{},['treningi']])assert.equal(operacjaZadania(x),'nieznane')
  assert.equal(operacjaZadania('heritage','Zofia Testowa'),'heritage','nieznany podtyp nie wchodzi, ale obszar zostaje')
})

test('obszary i prace w tle nie mają martwych nazw',()=>{
  const zrodla=['serwer.mjs','hosting/gospodarz.mjs','hosting/start.mjs'].map(n=>readFileSync(new URL(n,import.meta.url),'utf8')).join('\n')
  for(const p of PRACE)assert.ok(zrodla.includes("praca:'"+p+"'"),p)
  assert.deepEqual([...zrodla.matchAll(/praca:'([^']+)'/g)].map(m=>m[1]).filter(p=>!PRACE.includes(p)),[],'nazwa spoza listy byłaby zgubiona')
  assert.ok(MODULY_DZIENNIKA.length>=10)
})

// Cały serwer. Funkcja modułu rzuca wyjątek z danymi osoby, tak jak zrobiłby to prawdziwy błąd.
async function uruchom(t,uslugi,opcje){
  const http=serwer(null,null,undefined,undefined,uslugi,null,null,null,null,opcje).listen(0,'127.0.0.1')
  await once(http,'listening')
  t.after(()=>{http.close();http.closeAllConnections()})
  const origin='http://127.0.0.1:'+http.address().port
  const surowe=(tresc,naglowki={})=>fetch(origin+'/v1',{method:'POST',headers:{origin,'content-type':'application/json',...naglowki},body:tresc})
  return {http,origin,surowe,post:(typ,q,sesja,rewizja)=>surowe(JSON.stringify({typ,q,sesja,rewizja}))}
}
const zepsutyKlub=()=>{
  const k=klub(':memory:',laboratoriumFit)
  return {...k,terminy:{...k.terminy,odczytano(p,sesja,q){throw Error('nie umiem policzyć: '+TAJNE.join(' ')+' '+JSON.stringify(q))}}}
}

test('serwer: błąd w poleceniu daje 500 z samym numerem, wpis w dzienniku i żyje dalej',async t=>{
  const s=srodowisko(t),d=s.nowy(),x=await uruchom(t,zepsutyKlub(),{diagnostyka:d})
  const sesja=await (await x.post('demo',{konto:'b2'})).json(),k=await (await x.post('kontekst',{},sesja)).json()
  const r=await x.post('odczytBiegow',{notatka:'Boli mnie lewe kolano'},sesja,k.rewizja),tresc=await r.text()
  assert.equal(r.status,500)
  assert.deepEqual(Object.keys(JSON.parse(tresc)),['numer'])
  zaden(tresc,'odpowiedź')
  const w=s.wiersze()
  assert.deepEqual([w.length,w[0].numer,w[0].operacja,w[0].opis],[1,JSON.parse(tresc).numer,'odczytBiegow','inny błąd'])
  zaden(readFileSync(join(s.katalog,s.pliki()[0]),'utf8'),'plik')
  assert.equal((await x.post('kontekst',{},sesja)).status,200)
  // Odmowy i nieczytelne żądania nie są błędami serwera.
  for(const [typ,q,kto] of [['treningi',{},'brak'],['platforma',{},sesja],['nie-ma-takiego',{},sesja],['Zofia Testowa',{},sesja]])assert.ok((await x.post(typ,q,kto)).status<500,typ)
  for(const zle of ['','{','null','5','"tekst"','{"typ":"demo","q":null}','{"typ":"demo","q":"x"}','{"typ":"demo","q":7}'])assert.equal((await x.surowe(zle)).status,400,zle)
  assert.ok((await x.surowe('[]')).status<500)
  // Telefon stracił zasięg w połowie żądania.
  const {port}=new URL(x.origin),gniazdo=connect(port,'127.0.0.1')
  await once(gniazdo,'connect')
  gniazdo.write('POST /v1 HTTP/1.1\r\nHost: 127.0.0.1:'+port+'\r\nOrigin: '+x.origin+'\r\nContent-Type: application/json\r\nContent-Length: 500\r\n\r\n{"typ":"kontekst"')
  await new Promise(ok=>setTimeout(ok,100))
  gniazdo.destroy()
  await new Promise(ok=>setTimeout(ok,100))
  assert.equal((await x.post('kontekst',{},sesja)).status,200)
  assert.equal(s.wiersze().length,1)
})

test('serwer: wyjątek poza poleceniem kończy jedno żądanie, a nie cały proces',async t=>{
  const s=srodowisko(t),d=s.nowy(),x=await uruchom(t,klub(':memory:',laboratoriumFit),{diagnostyka:d}),port=Number(new URL(x.origin).port)
  for(const wyslane of [false,true]){
    const slady=[]
    // Żądanie bez nagłówków nie istnieje w HTTP. Tu udaje dowolny błąd w miejscu, którego nikt nie osłonił.
    x.http.emit('request',{method:'GET',url:'/',socket:{localPort:port}},{headersSent:wyslane,setHeader(){},writeHead(kod){slady.push(kod);return this},end(){slady.push('koniec')},destroy(){slady.push('zerwane')}})
    await new Promise(ok=>setTimeout(ok,20))
    assert.deepEqual(slady,wyslane?['zerwane']:[500,'koniec'])
  }
  assert.deepEqual(s.wiersze().map(w=>[w.operacja,w.rodzaj,w.opis]),Array(2).fill(['plik strony','TypeError','odczyt pola z pustej wartości']))
  assert.equal((await fetch(x.origin+'/')).status,200)
})

test('serwer bez dziennika błędów i z zepsutym dziennikiem odpowiada tak samo',async t=>{
  const bez=await uruchom(t,zepsutyKlub(),{}),s=srodowisko(t)
  writeFileSync(s.katalog,'plik zamiast katalogu')
  const zepsuty=await uruchom(t,zepsutyKlub(),{diagnostyka:s.nowy()})
  for(const [x,pola] of [[bez,[]],[zepsuty,['numer']]]){
    const sesja=await (await x.post('demo',{konto:'b2'})).json(),k=await (await x.post('kontekst',{},sesja)).json()
    const r=await x.post('odczytBiegow',{},sesja,k.rewizja)
    assert.deepEqual([r.status,Object.keys(await r.json())],[500,pola])
    assert.equal((await x.post('wlasne',{},sesja,k.rewizja)).status,200)
  }
})
