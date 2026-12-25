import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {ROLE,sprawdzPolecenie,sprawdzZdarzenie} from './studio/kontrakt.mjs'

async function obiekt(t,opcje){
  const x=await swiat(t,opcje),st=(await x.os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  x.stan=st
  x.surowe=q=>x.s.surowe('urzadzenie',{wersja:1,...q})
  x.paruj=async(rola,stanowisko)=>{
    const {id}=await x.os('wiola','dodajUrzadzenie',{rola,nazwa:rola+' próbny',lokalizacja:'a',...(stanowisko?{stanowisko}:{})}),{kod}=await x.os('wiola','parujUrzadzenie',{id}),r=await x.surowe({paruj:kod})
    assert.equal(r.s,200)
    let nr=0
    const u={id,kod,zeton:r.j.zeton,proba:(zdarzenie,dane={},n=++nr)=>x.surowe({zeton:u.zeton,nr:n,zdarzenie,dane})}
    u.slij=async(...a)=>{const w=await u.proba(...a);assert.equal(w.s,200,a[0]+' → '+w.s+' '+w.j?.opis);return w.j}
    return u
  }
  return x
}
test('kontrakt: nieznane pole, obraz, prędkość i cudza rola nie przechodzą, a lista ról jest pełna',()=>{
  assert.deepEqual(Object.keys(ROLE),['recepcja','czytnik','trener','lustro','cardio','sila','tablet','kamera','world','ekran','czujnik','robot'])
  const odmowa=(kod,fn)=>assert.throws(fn,e=>e.kod===kod)
  odmowa(400,()=>sprawdzZdarzenie('kamera','obecnosc',{stan:'gotowe',obraz:'…'}))
  odmowa(400,()=>sprawdzZdarzenie('kamera','zajetosc',{zajete:true,punkty:[1]}))
  odmowa(400,()=>sprawdzZdarzenie('cardio','wykonanie',{trening:'x',krokow:1,sekundy:1,tetno:150}))
  odmowa(403,()=>sprawdzZdarzenie('ekran','kod',{kod:'BMS1-12345678'}))
  odmowa(400,()=>sprawdzZdarzenie('ekran','constructor',{}))
  for(const typ of ['predkosc','nachylenie','opor','start'])for(const rola in ROLE)odmowa(409,()=>sprawdzPolecenie(rola,typ,{}))
  odmowa(400,()=>sprawdzPolecenie('robot','gest',{gest:'chwyt'}))
  for(const rola in ROLE)assert.deepEqual(sprawdzPolecenie(rola,'stop',{}),{},'Stop przyjmuje każde urządzenie')
})
test('parowanie: kod działa raz, żeton leży tylko jako skrót, nowe parowanie i usunięcie odbierają dostęp, a zgadywanie się kończy',async t=>{
  const x=await obiekt(t),{os,odmowa}=x,u=await x.paruj('tablet',x.stan)
  assert.equal((await x.surowe({paruj:u.kod})).s,401)
  assert.equal((await u.slij('obecnosc',{stan:'gotowe'})).stan.stanowisko,'Bieżnia 1')
  const {DatabaseSync}=await import('node:sqlite'),db=new DatabaseSync(x.s.pliki.klub,{readOnly:true})
  const w=db.prepare('SELECT zeton FROM studio_urzadzenia').get();db.close()
  assert.ok(w.zeton.length===64&&w.zeton!==u.zeton)
  const {kod}=await os('wiola','parujUrzadzenie',{id:u.id})
  assert.equal((await u.proba('obecnosc',{stan:'gotowe'})).s,401,'stary egzemplarz traci dostęp od razu')
  u.zeton=(await x.surowe({paruj:kod})).j.zeton
  await u.slij('obecnosc',{stan:'gotowe'})
  await os('wiola','usunUrzadzenie',{id:u.id})
  assert.equal((await u.proba('obecnosc',{stan:'gotowe'})).s,401)
  await odmowa(400,'wiola','dodajUrzadzenie',{rola:'tablet',nazwa:'Bez miejsca',lokalizacja:'a'},/stanowisko/)
  const {id}=await os('wiola','dodajUrzadzenie',{rola:'ekran',nazwa:'Ekran',lokalizacja:'a'}),dobry=(await os('wiola','parujUrzadzenie',{id})).kod
  const proby=[]
  for(let i=0;i<11;i++)proby.push((await x.surowe({paruj:'0000000000'})).s)
  assert.deepEqual([proby.includes(429),(await x.surowe({paruj:dobry})).s],[true,429])
  assert.equal((await x.surowe({wersja:2,paruj:dobry})).s,409)
})
test('trening na stanowisku: przydział po wejściu, start z urządzenia, wynik u klienta i u zlecającego, właściciel widzi tylko stan',async t=>{
  const x=await obiekt(t),{os,odmowa}=x,u=await x.paruj('cardio',x.stan)
  await x.karnet('k1')
  const q={klucz:klucz(),stanowisko:x.stan,konto:'k1',scenariusz:'minutowki'}
  await odmowa(409,'rita','przydzielTrening',q,/wejścia/)
  const o=await os('rita','odprawa',{konto:'k1',miejsce:'a'});await os('rita','wpusc',{odprawa:o.odprawa})
  await os('rita','przydzielTrening',q)
  await odmowa(409,'rita','przydzielTrening',{...q,klucz:klucz()},/czeka już/)
  await odmowa(403,'tomek','przydzielTrening',{...q,klucz:klucz()})
  let s=(await u.slij('obecnosc',{stan:'gotowe'})).stan
  // Urządzenie zna imię i kroki. Nazwiska i konta nie dostaje.
  assert.deepEqual([s.trening.imie,s.trening.stan,s.trening.kroki.length],['Osoba','czeka',22])
  assert.doesNotMatch(JSON.stringify(s),/k1|K1/)
  await u.slij('start',{trening:s.trening.id})
  assert.equal((await os('wiola','stanObiektu')).stanowiska[0].stan,'trwa')
  await x.czas(DZIS,'10:09')
  await u.slij('wykonanie',{trening:s.trening.id,krokow:22,sekundy:540,metry:4200})
  assert.equal((await u.proba('wykonanie',{trening:s.trening.id,krokow:22,sekundy:540})).s,409)
  const moj=(await os('k1','mojeTreningi'))[0]
  assert.deepEqual([moj.stan,moj.metry,moj.krokow],['zakonczony',4200,22])
  const panel=await os('wiola','stanObiektu')
  assert.doesNotMatch(JSON.stringify(panel),/4200|540/)
  // Metry z maszyny nie wchodzą do dziennika sportu.
  assert.deepEqual((await x.s.ok('wlasne',{},await x.sesja('k1'))).metry,[])
})
test('panel stanowisk: brak sygnału, usterka z urządzenia, polecenie z krótkim terminem i Stop przed wszystkim',async t=>{
  const x=await obiekt(t),{os,odmowa}=x,r=await x.paruj('robot'),l=await x.paruj('lustro',x.stan)
  const panel=async()=>{const p=await os('wiola','stanObiektu');return [p.urzadzenia[0].online,p.stanowiska[0].urzadzenia[0].online,p.stanowiska[0].stan]}
  assert.deepEqual(await panel(),[false,false,'wolne'])
  await odmowa(409,'rita','polecenieUrzadzenia',{id:r.id,polecenie:'gest',gest:'machanie'},/nie odpowiada/)
  await r.slij('obecnosc',{stan:'gotowe'});await l.slij('obecnosc',{stan:'blad'})
  assert.deepEqual(await panel(),[true,true,'sprawdz'])
  await odmowa(400,'rita','polecenieUrzadzenia',{id:r.id,polecenie:'gest',gest:'przytulenie'})
  await odmowa(409,'rita','polecenieUrzadzenia',{id:l.id,polecenie:'gest',gest:'machanie'})
  await os('rita','polecenieUrzadzenia',{id:r.id,polecenie:'gest',gest:'machanie'})
  await os('rita','polecenieUrzadzenia',{id:r.id,polecenie:'stop'})
  await os('rita','polecenieUrzadzenia',{id:r.id,polecenie:'gest',gest:'gratulacje'})
  const p=(await r.slij('obecnosc',{stan:'zajete'})).polecenia
  assert.deepEqual(p.map(c=>c.typ),['stop','gest'],'Stop kasuje to, co czekało, i jest pierwszy')
  assert.deepEqual((await r.slij('obecnosc',{stan:'zajete'})).polecenia,[],'polecenie wydaje się raz')
  await os('rita','polecenieUrzadzenia',{id:r.id,polecenie:'gest',gest:'machanie'})
  t.mock.timers.tick(11000)
  assert.deepEqual((await r.slij('obecnosc',{stan:'gotowe'})).polecenia,[],'spóźniony gest nie działa')
  await l.slij('usterka',{opis:'Ekran migocze'})
  assert.equal((await os('serwis','wyposazenie')).zgloszenia[0].zglosil,'Urządzenie')
  // Powtórzony numer nie robi nic drugi raz.
  assert.equal((await l.proba('usterka',{opis:'Ekran migocze'},1)).j.przyjeto,false)
  assert.equal((await os('serwis','wyposazenie')).zgloszenia.length,1)
  t.mock.timers.tick(20000)
  assert.deepEqual((await panel()).slice(0,2),[false,false])
})
test('recepcja Czesława: kod z telefonu, imię bez nazwiska i wejście, a ekran na ścianie nie zna nikogo',async t=>{
  const x=await obiekt(t),{os}=x,k=await x.paruj('recepcja'),e=await x.paruj('ekran')
  await x.karnet('k1')
  const a=await x.zajecia({godzina:'10:30'})
  await x.zapisz('k1',a)
  const {kod}=await os('k1','mojKod'),o=(await k.slij('kod',{kod})).wynik
  assert.deepEqual([o.imie,o.zajecia.map(z=>z.nazwa)],['Osoba',['Interwały']])
  assert.doesNotMatch(JSON.stringify(o),/K1|k1/)
  assert.equal((await k.proba('kod',{kod})).s,404)
  await k.slij('wejscie',{odprawa:o.odprawa,zajecia:a})
  assert.equal((await os('rita','rejestr',{dzien:DZIS}))[0].konto,'k1')
  const s=(await e.slij('obecnosc',{stan:'gotowe'})).stan
  assert.deepEqual([s.zajecia[0].nazwa,s.zajecia[0].wolne],['Interwały',2])
  assert.doesNotMatch(JSON.stringify(s),/Osoba|k1/)
  assert.equal('logo' in (await e.slij('obecnosc',{stan:'gotowe',logo:0})).stan.marka,false)
  await x.restart()
  await e.slij('obecnosc',{stan:'gotowe'},99)
})

test('zamknięte studio: urządzenie, które zostało na ścianie, nie dostaje już niczego',async t=>{
  const x=await obiekt(t,{drugie:true}),{s}=x,{id}=await x.os('wera','dodajUrzadzenie',{rola:'ekran',nazwa:'Ekran w Borze',lokalizacja:'a'}),{kod}=await x.os('wera','parujUrzadzenie',{id}),{zeton}=(await x.surowe({paruj:kod})).j
  assert.equal((await x.surowe({zeton,nr:1,zdarzenie:'obecnosc',dane:{stan:'gotowe'}})).s,200)
  await s.cmd(x.z.obca,'bor','zawodnik',{typ:'opusc',klucz:'o'})
  await s.cmd(x.z.wera,'bor','wlasciciel',{typ:'zamknijOrganizacje',klucz:'z'})
  assert.equal((await x.surowe({zeton,nr:2,zdarzenie:'obecnosc',dane:{stan:'gotowe'}})).s,403)
})
