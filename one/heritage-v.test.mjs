import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {spolecznosc} from './heritage/spolecznosc.mjs'
const p=kto=>({kto,org:'bm'})
const a=p('a'),b=p('b')
const osoby=['a','b'].map(id=>({id,nazwa:id,widok:'publiczny'}))
const stara={osoby,relacje:[{typ:'znajomi',id:'r',od:'a',do:'b',kiedy:42}],
  wpisy:[{id:'p',autor:'a',widok:'znajomi',kiedy:12,tresc:'start',komentarze:[{id:'k',autor:'b',kiedy:14,tresc:'hej'}]}],
  pojedynki:[{id:'d',od:'a',do:'b',stan:'koniec',a:1,b:1,wygrana:null,start:13,koniec:15}],
  cele:{a:{metry:1000,sekundy:500,dni:1}}}
function baza(t){
  const db=new DatabaseSync(':memory:')
  t.after(()=>db.close())
  db.exec('CREATE TABLE heritage_grupy(org TEXT PRIMARY KEY,stan TEXT)')
  db.prepare("INSERT INTO heritage_grupy VALUES('bm',?)").run(JSON.stringify(stara))
  return db
}
test('V · migracja jest atomowa, zachowuje identyfikatory i czas, archiwum pozostaje tylko do odczytu',t=>{
  const db=baza(t)
  assert.throws(()=>spolecznosc(db,{przerwij:t=>{if(t==='wpisy')throw Error('przerwanie')}}),/przerwanie/)
  assert.equal(db.prepare("SELECT count(*) n FROM sqlite_master WHERE name LIKE 'hv_%'").get().n,0)
  const g=spolecznosc(db),s=g.czytaj(a)
  assert.deepEqual(s.relacje,stara.relacje)
  assert.deepEqual(s.pojedynki,stara.pojedynki)
  assert.deepEqual(s.cele,stara.cele.a)
  assert.deepEqual(s.wpisy[0].komentarze,stara.wpisy[0].komentarze)
  assert.equal(s.wpisy[0].kiedy,12)
  g.zmien(a,{typ:'usun',id:'p',klucz:'usun'})
  assert.deepEqual(spolecznosc(db).czytaj(b).wpisy,[])
  assert.deepEqual(JSON.parse(db.prepare('SELECT stan FROM heritage_grupy').get().stan),stara)
})
test('V · wygaśnięcie nie zwraca limitu dnia, osobny próg pary, historia',t=>{
  let czas=20
  const db=baza(t),g=spolecznosc(db,{zegar:()=>czas,polityka:{naPare:1,waznosc:100,dziennie:2}})
  const q={typ:'pojedynek',id:'b',dni:3,tryb:'km',klucz:'1'}
  const id=g.zmien(a,q).pojedynki.at(-1).id
  assert.throws(()=>g.zmien(a,{...q,klucz:'2'}),{kod:429})
  czas+=100
  assert.equal(g.czytaj(b).pojedynki.at(-1).stan,'wygasł')
  assert.throws(()=>g.zmien(b,{typ:'przyjmij',id,klucz:'3'}))
  g.zmien(a,{...q,klucz:'2'})
  czas+=100
  assert.throws(()=>g.zmien(a,{...q,klucz:'3'}),{kod:429})
  assert.equal(db.prepare('SELECT count(*) n FROM hv_historia WHERE id=?').get(id).n,2)
})
test('V · publikacje wielosesyjne, edycja z wersją, reakcja, cofnięcie i stary kursor',async t=>{
  const db=baza(t),g=spolecznosc(db,{logi:()=>[{id:'t',wersja:1,typ:'Spokojny',metry:1000,utc:1,zrodlo:'gps',aktywna:true}]})
  const q={typ:'post',tresc:'Bieg',widok:'publiczny',klucz:'raz'}
  const r=await Promise.all(Array.from({length:16},async()=>g.zmien({...a},q)))
  const id=r[0].wpisy[0].id
  assert.ok(r.every(s=>s.wpisy.length===2&&s.wpisy[0].id===id))
  const edit={typ:'edytuj',id,rewizja:0,tresc:'Marsz',klucz:'edit'}
  assert.throws(()=>g.zmien(b,edit))
  g.zmien(a,edit)
  assert.throws(()=>g.zmien(a,{...edit,klucz:'inna'}))
  const brawo={typ:'reakcja',id,brawo:true,klucz:'b'}
  g.zmien(b,brawo)
  assert.equal(g.zmien(b,brawo).wpisy[0].brawa,1)
  g.zmien(a,{typ:'cofnij',id,klucz:'cofnij'})
  assert.throws(()=>g.czytaj(b,{lista:'wpisy',po:id}))
  assert.throws(()=>g.zmien(b,{...brawo,klucz:'c'}))
})
import {portOne} from './port-heritage.mjs'
test('V · One przejmuje cele i odczyty raz, stara kopia i ponowienie nie nadpisują nowych',t=>{
  const db=baza(t)
  spolecznosc(db)
  db.exec("CREATE TABLE heritage_odczyt(org TEXT,konto TEXT,nr TEXT); INSERT INTO heritage_odczyt VALUES('bm','a','stare'); CREATE TABLE heritage_sygnaly(org TEXT,konto TEXT)")
  const k={org:'bm',konto:'a'},one=portOne(db),ok=()=>{}
  assert.equal(one.cele(k).dni,1)
  assert.equal(one.skrzynka(k,[{nr:'stare'}],undefined,ok)[0].nowa,false)
  const q={dni:3,sekundy:200,klucz:'raz'}
  one.zapisz(k,q,ok)
  one.zapisz(k,{...q,dni:4,klucz:'dwa'},ok)
  assert.equal(portOne(db).zapisz(k,q,ok).dni,4)
  assert.throws(()=>one.zapisz(k,{...q,dni:5},ok))
  assert.throws(()=>one.skrzynka(k,[],'stare',ok))
  assert.equal(one.cele({...k,org:'inne'}),undefined)
})
import {media} from './heritage/media.mjs'
import {readFileSync} from 'node:fs'
test('V · APP-006 JPEG, miniatura, moderacja, cofnięcie, ponowienie i przerwanie',async t=>{
  const db=baza(t)
  let czas=1,widoczny=true,jest=true
  const m=media(db,{zegar:()=>czas,istnieje:()=>jest,moderator:s=>s==='mod',
    dostep:(s,wpis)=>({org:'bm',konto:s,wpis,autor:'a',rewizja:1,publikacja:true,widoczny:s==='a'||widoczny})})
  const src=readFileSync(new URL('./widoki/konta.jpg',import.meta.url))
  const id=m.rozpocznij('a','p','x')
  assert.equal(m.rozpocznij('a','p','x'),id)
  assert.throws(()=>m.rozpocznij('b','p','k'))
  const send=(buf,typ='image/jpeg')=>m.wyslij('a','p',id,typ,buf)
  await assert.rejects(send(src,'image/png'))
  await assert.rejects(send(Buffer.alloc(1048577)))
  await assert.rejects(send(src.subarray(0,200)))
  const dane=Buffer.concat([src.subarray(0,2),Buffer.from([255,254,0,10]),Buffer.from('GPS-test'),src.subarray(2)])
  await send(dane)
  assert.equal(await send(dane),id)
  await assert.rejects(send(src))
  assert.throws(()=>m.czytaj('b','p'))
  assert.throws(()=>m.zatwierdz('a','bm',id))
  m.zatwierdz('mod','bm',id)
  const b=m.czytaj('b','p')
  assert.equal(Buffer.from(b.bytes).includes('GPS-test'),false)
  assert.ok(m.czytaj('b','p',true).bytes.length<b.bytes.length)
  widoczny=false
  assert.throws(()=>m.czytaj('b','p'))
  widoczny=true
  m.wycofaj('a','p',id)
  assert.throws(()=>m.czytaj('b','p'))
  m.rozpocznij('a','p','inne')
  czas+=86400000
  assert.equal(m.porzadki(),1)
  m.rozpocznij('a','p','sierota')
  jest=false
  assert.equal(m.porzadki(),1)
})
import {ocena,projekcja} from './heritage/reguly.mjs'
test('V · projekcja odznak zgadza się z pełną oceną po korekcie, zmianie daty i relacji',async()=>{
  const ocen=projekcja(),t=Date.parse('2026-03-29T21:59:59Z')
  const b={id:'a',zrodlo:'gps',wersja:1,typ:'Spokojny',metry:5000,utc:t,aktywna:true}
  const z=[b]
  for(const [czas,f] of [[t,{}],[t+1,{}],[t+1000,{}],[t+1100,{wygrane:10}],[t+1200,{}]]){
    assert.deepEqual(await ocen(z,czas,f),await ocena(z,czas,f))
  }
  z.push({...b,wersja:2,metry:4000})
  assert.deepEqual(await ocen(z,t+1201),await ocena(z,t+1201))
  assert.deepEqual(await ocen(z,t+1202),await ocena(z,t+1202))
  z.push({...b,wersja:3,aktywna:false})
  assert.deepEqual(await ocen(z,t+1203),await ocena(z,t+1203))
})
test('V · strona SQL nie pomija kolejnych widocznych wpisów, łączy kursor z aktualnym ACL',t=>{
  const db=baza(t)
  const wpisy=Array.from({length:44},(_,i)=>({id:'i'+i,kiedy:100-i,tresc:'Post '+i,autor:'a',komentarze:[],widok:i%2?'publiczny':'prywatny'}))
  db.prepare('UPDATE heritage_grupy SET stan=?').run(JSON.stringify({...stara,wpisy}))
  const g=spolecznosc(db)
  const q={lista:'wpisy',szukaj:'POST'}
  const x=g.czytaj(b,q),y=g.czytaj(b,{...q,po:x.nastepna})
  assert.equal(x.wpisy.length,12)
  assert.equal(y.nastepna,null)
  assert.deepEqual([...x.wpisy,...y.wpisy].map(w=>w.id),wpisy.filter(w=>w.widok==='publiczny').map(w=>w.id))
  g.zmien(a,{typ:'blok',id:'b',klucz:'blok'})
  assert.throws(()=>g.czytaj(b,{...q,po:x.nastepna}),{kod:409})
  assert.deepEqual(g.czytaj(b,q).wpisy,[])
})
import {centrum} from './heritage/starty.mjs'
test('V · start bez zgłoszenia i luźny cel One, odmowa obcej organizacji i sprzecznych wyników',()=>{
  const k={org:'bm',konto:'a'},r={id:'wyścig',name:'Test',date:'2026-03-01',status:'approved'}
  const m={...k,kompletna:true,wersja:1,races:[r],race_goals:[{...k,race_id:'inne',name:'Test',date:r.date}],race_signups:[],wyniki:[]}
  assert.equal(centrum(k,m).cele[0].id,'inne')
  assert.equal(centrum(k,m).starty[0].stan,null)
  for(const stan of ['DNS','DNF','uczestnictwo','rezygnacja','ukończenie']){
    const z={...k,race_id:r.id,zatwierdzony:true,zrodlo:'organizator',stan}
    assert.equal(centrum(k,{...m,wyniki:[z]}).starty[0].stan,stan)
    assert.throws(()=>centrum(k,{...m,wyniki:[z,z]}))
  }
  m.race_goals[0].org='obcy'
  assert.throws(()=>centrum(k,m))
})
