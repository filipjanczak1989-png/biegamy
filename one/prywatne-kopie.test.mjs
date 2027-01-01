import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,existsSync,mkdirSync,readdirSync,readFileSync,rmSync,unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {SYSTEM} from './genesis/genesis.mjs'
import {DZIEN,domowy,miejsce,treningi,wpis} from './prywatne/swiat-domu.mjs'
import {dokonczZamiane,kopieDomu,pelnaKopia,przerzedz,przywrocDom,sprawdzKopieDomu} from './prywatne/kopie-domu.mjs'

const powod=p=>e=>e.powod===p
// Marek prowadzi Julię, a ona dała zgodę. Oboje mają po biegu.
async function para(t,o={}){
  const s=await domowy(t,o),f=await s.osoba().zaloz('Marek','sosnowy las 77'),k=await s.osoba().zaloz('Julia','biały brzeg 12')
  await k.dom({typ:'domPopros',kogo:f.id});await f.dom({typ:'domOdpowiedz',od:k.id,tak:true});await f.telefon()
  const zgoda=async(typ,z)=>{const r=await k.gen({typ,odbiorca:f.id,zakresy:z,klucz:typ+s.zegar()});assert.equal(r.s,200);await k.rola('zawodnik')}
  await zgoda('udziel',['plan','treningi']);s.minelo(3600000);await k.wejdz()
  await wpis(k,s.zegar()-2800000,8000,2700);await f.rola('zawodnik').catch(()=>{});s.minelo(31000);await f.wejdz();await wpis(f,s.zegar()-2900000,5000,1600)
  const trener=async()=>{s.minelo(31000);await f.wejdz(false,'trener');return f.surowo('treningi',{cel:k.id})}
  return {s,f,k,zgoda,trener}
}
const ponownie=(s,o)=>Object.assign(s.osoba(),{login:o.login,haslo:o.haslo,nazwa:o.nazwa,sekret:o.sekret})

test('kopia domu: cofnięta zgoda, nowe hasło i nowszy trening przeżywają powrót do starszej kopii na tym samym komputerze',async t=>{
  const {s,f,k,zgoda,trener}=await para(t),nosnik=join(miejsce(t),'pendrive')
  assert.equal((await trener()).s,200)
  mkdirSync(nosnik)
  const kopia=pelnaKopia(s.dom,nosnik,{obraz:s.s.kopia('przycisk').nazwa,wersja:'proba'})
  assert.deepEqual([kopia.osob,kopieDomu(nosnik).length],[2,1])
  await k.wejdz();await zgoda('cofnij',['treningi'])
  s.minelo(DZIEN);await k.wejdz();await wpis(k,s.zegar()-3600000,9000,3000,(await k.ok('porownaj')).wersja)
  const z=await k.zeton();assert.equal((await k.konto('/user',{metoda:'PUT',tresc:{obecne:k.haslo,password:'zmienione haslo 1'},zeton:z})).s,200);k.haslo='zmienione haslo 1'
  await s.stop()
  const w=przywrocDom(s.dom,kopia.katalog)
  assert.deepEqual([w.pewne,w.zgod],[true,0])
  await s.wstan()
  const k2=ponownie(s,k),f2=ponownie(s,f);await k2.wejdz()
  assert.deepEqual((await treningi(k2)).map(x=>x.metry).sort(),[8000,9000],'trening zapisany po kopii wrócił od świadka')
  s.minelo(31000);await f2.wejdz(false,'trener')
  assert.equal((await f2.surowo('treningi',{cel:k.id})).s,403,'cofnięta zgoda nie wraca')
  const z2=(await k2.gen({typ:'zgody'})).j.trenerzy[0].zakresy;assert.deepEqual([!!z2.plan,!!z2.treningi],[true,false],'obowiązująca zgoda została')
  assert.equal(readdirSync(join(s.dom,'poprzednie')).length,1,'dotychczasowe dane są odłożone, nie skasowane')
})

test('kopia domu po stracie dysku: wracają dane i hasła, a zgody dla trenera nie, bo nikt nie wie, czy kopia jest najnowsza',async t=>{
  const {s,f,k,trener}=await para(t),nosnik=miejsce(t)
  assert.equal((await trener()).s,200)
  const kopia=pelnaKopia(s.dom,nosnik,{obraz:s.s.kopia('przycisk').nazwa})
  await s.stop()
  const nowyDom=join(miejsce(t),'nowy');mkdirSync(nowyDom)
  const w=przywrocDom(nowyDom,kopia.katalog)
  assert.deepEqual([w.pewne,w.zgod,w.osob],[false,2,2])
  s.dom=nowyDom
  const s2=await domowy(t,{dom:nowyDom,start:s.zegar()+60000}),k2=ponownie(s2,k),f2=ponownie(s2,f)
  await k2.wejdz();assert.deepEqual((await treningi(k2)).map(x=>x.metry),[8000])
  s2.minelo(31000);await f2.wejdz(false,'trener')
  assert.equal((await f2.surowo('treningi',{cel:k.id})).s,403)
  assert.equal((await k2.dom({typ:'dom'})).trener?.nazwa,'Marek','współpraca jest, tylko zgody trzeba dać od nowa')
  await k2.rola('zawodnik')
  const r=await k2.gen({typ:'udziel',odbiorca:f.id,zakresy:['treningi'],klucz:'od-nowa'});assert.equal(r.s,200)
  // Alarmu sprzed kopii nikt nie przeoczy: plan czeka, aż osoba raz potwierdzi, że nic się nie działo.
  const stan=(await k2.rola('zawodnik').then(()=>k2.ok('tydzienPlanu'))).wstrzymane
  assert.ok(stan,'po niepewnej kopii plan czeka na potwierdzenie')
  assert.ok(s2.s.g.sprawdz().ok)
})

test('uszkodzona, niekompletna i przerwana kopia nie udaje dobrej i niczego nie nadpisuje',async t=>{
  const {s}=await para(t),nosnik=miejsce(t),kopia=pelnaKopia(s.dom,nosnik,{obraz:s.s.kopia('x').nazwa}),przed=readdirSync(join(s.dom,'dane')).sort()
  await s.stop()
  const psuj=(nazwa,f)=>{const d=join(miejsce(t),nazwa);cpSync(kopia.katalog,d,{recursive:true});f(d);return d},obraz=kopia.obraz
  for(const d of [psuj('bajt',d=>{const p=join(d,'kopie',obraz,'klub.sqlite'),b=readFileSync(p);b[5000]^=1;writeFileSync(p,b)}),psuj('brak',d=>unlinkSync(join(d,'konta.json'))),psuj('obcy',d=>writeFileSync(join(d,'dopisek.txt'),'x')),
    psuj('spis',d=>appendFileSync(join(d,'kopia-domu.json'),'}')),psuj('klucz',d=>{const p=join(d,'kopia-domu.json'),o=JSON.parse(readFileSync(p));writeFileSync(join(d,'kopie.klucz'),'0'.repeat(64));o.pliki['kopie.klucz']='60e05bd1b195af2f94112fa7197a5c88289058840ce7c6df9693756bc6250f55';writeFileSync(p,JSON.stringify(o))})]){
    assert.throws(()=>sprawdzKopieDomu(d),e=>e.powod==='kopia',d)
    assert.throws(()=>przywrocDom(s.dom,d),e=>e.powod==='kopia',d)
  }
  assert.deepEqual(readdirSync(join(s.dom,'dane')).sort(),przed)
  assert.ok(!existsSync(join(s.dom,'poprzednie')))
  mkdirSync(join(nosnik,'.w-toku-kopia-domu-x'))
  assert.equal(kopieDomu(nosnik).length,1)
  assert.throws(()=>pelnaKopia(s.dom,join(nosnik,'brak','takiego')+'\0'),()=>true)
  assert.throws(()=>pelnaKopia(miejsce(t),nosnik),powod('brak-danych'))
})

test('prąd znika w dowolnej chwili podmiany: następny start kończy ją i dane są całe',async t=>{
  const {s,k}=await para(t),nosnik=miejsce(t),kopia=pelnaKopia(s.dom,nosnik,{obraz:s.s.kopia('x').nazwa}),wzor=join(miejsce(t),'wzor')
  await s.stop();cpSync(s.dom,wzor,{recursive:true})
  const chwile=[];przywrocDom(s.dom,kopia.katalog,{punkt:p=>chwile.push(p)})
  assert.ok(chwile.length>=3,chwile.join())
  for(const stop of chwile)for(const nowy of [false,true]){
    const d=join(miejsce(t),'d');if(nowy)mkdirSync(d);else cpSync(wzor,d,{recursive:true})
    assert.throws(()=>przywrocDom(d,kopia.katalog,{punkt:p=>{if(p===stop)throw Error('prąd')}}),/prąd/)
    dokonczZamiane(d)
    if(nowy&&stop==='gotowe'){assert.ok(!existsSync(join(d,'dane')));continue}
    const s2=await domowy(t,{dom:d,start:s.zegar()+60000}),k2=ponownie(s2,k);await k2.wejdz()
    assert.deepEqual((await treningi(k2)).map(x=>x.metry),[8000],stop+' '+nowy)
    await s2.stop()
  }
})

test('na nośniku zostaje dziesięć ostatnich kopii',async t=>{
  const {s}=await para(t),nosnik=miejsce(t),obraz=s.s.kopia('x').nazwa
  for(let i=0;i<12;i++)pelnaKopia(s.dom,nosnik,{obraz,zegar:()=>s.zegar()+i*60000})
  przerzedz(nosnik);const l=kopieDomu(nosnik)
  assert.deepEqual([l.length,l[0].czas-l.at(-1).czas],[10,9*60000])
})

// ETAP VIII: pełny spis tego, co ma wrócić. Każda rzecz ma stan sprzed kopii i zmianę po kopii. Dwa odtworzenia: na tym samym komputerze (pewne) i po stracie dysku (niepewne).
test('spis odzyskanych danych: treningi, poprawki, plan, wiadomości, zgody, odznaki, alarm bieżący i zamknięty, zmiana trenera',async t=>{
  const {s,f,k,zgoda}=await para(t),nosnik=miejsce(t),dz=s.zegar()-s.zegar()%DZIEN
  const her=(o,q)=>o.ok('heritage',q),wersja=async o=>(await o.ok('porownaj')).wersja
  await k.wejdz();await wpis(k,s.zegar()-6*3600000,12000,4000,await wersja(k));await her(k,{typ:'sport'})
  const moj=(await treningi(k)).find(w=>w.metry===12000);await k.ok('koryguj',{operacja:'dystans',dostawca:'reczny',id:moj.id,wersja:await wersja(k),metry:11500});await her(k,{typ:'sport'})
  await k.ok('wiadomosc',{klucz:'a'.repeat(32),tekst:'Przed kopią'})
  s.minelo(31000);await f.wejdz(false,'trener');await f.ok('zlecBieg',{cel:k.id,id:null,wersja:0,data:new Date(dz+DZIEN).toISOString().slice(0,10),typ:'Spokojny bieg',metry:7000})
  await k.wejdz();const a=await k.ok('ochronaZglos',{poziom:'przerwij'});await k.ok('ochronaWyjasnij',{nr:a.wyjasnienie.nr,powod:a.wyjasnienie.opcje[0].powod,potwierdzam:true})
  const b=await k.ok('ochronaZglos',{poziom:'112'})
  const kopia=pelnaKopia(s.dom,nosnik,{obraz:s.s.kopia('przycisk').nazwa})
  // Po kopii: nowa wiadomość, cofnięta zgoda na plan i zamknięty alarm.
  await k.ok('wiadomosc',{klucz:'b'.repeat(32),tekst:'Po kopii'});await zgoda('cofnij',['plan']);await k.ok('ochronaWyjasnij',{nr:b.wyjasnienie.nr,powod:b.wyjasnienie.opcje[0].powod,potwierdzam:true});assert.equal((await k.ok('ochrona')).wstrzymane,false)
  const opis=async(o,x)=>{await o.wejdz();return {
    metry:(await treningi(o)).map(w=>w.metry).sort((p,q)=>p-q),
    odznaka:(await her(o,{typ:'sport'})).historia.some(z=>z.id==='dwucyfrowy'&&z.stan==='ważna'),
    ...(w=>({plan:w.jednostki.map(j=>j.metry),dawne:w.dawne?.map(j=>j.metry)??[]}))(await o.ok('tydzienPlanu',{od:new Date(dz+DZIEN-((new Date(dz+DZIEN).getUTCDay()+6)%7)*DZIEN).toISOString().slice(0,10)})),
    wiadomosci:JSON.stringify(await o.ok('rozmowy').catch(()=>null)),
    zgody:Object.entries((await o.gen({typ:'zgody'})).j.trenerzy[0]?.zakresy??{}).filter(([,v])=>v).map(([n])=>n).sort(),
    trener:(await o.dom({typ:'dom'})).trener?.nazwa??null,alarm:(await o.ok('ochrona')).wstrzymane}}
  await s.stop()
  const inny=join(miejsce(t),'inny');mkdirSync(inny);const w2=przywrocDom(inny,kopia.katalog);assert.equal(w2.pewne,false)
  const w1=przywrocDom(s.dom,kopia.katalog);assert.equal(w1.pewne,true);await s.wstan()
  const tu=await opis(ponownie(s,k))
  assert.deepEqual([tu.metry,tu.odznaka,tu.plan,tu.trener,tu.zgody,tu.alarm],[[8000,11500],true,[7000],'Marek',['treningi'],false],'ten sam komputer: alarm zamknięty po kopii zostaje zamknięty, a cofnięta zgoda cofnięta')
  await s.stop()
  const s2=await domowy(t,{dom:inny,start:s.zegar()+60000}),k2=ponownie(s2,k),tam=await opis(k2)
  assert.deepEqual([tam.metry,tam.odznaka,tam.plan,tam.trener,tam.zgody,tam.alarm],[[8000,11500],true,[],'Marek',[],true],'inny komputer: alarm z kopii dalej wstrzymuje plan, a zgód nikt nie zgaduje')
  // Trening od trenera nie zginął. Widać go, gdy osoba sama zamknie alarm i odpowie, czy po kopii nic się nie działo.
  for(let i=0,w;i<4&&(w=(await k2.ok('ochrona')).wyjasnienie);i++)await k2.ok('ochronaWyjasnij',{nr:w.nr,powod:w.opcje[0].powod,potwierdzam:true})
  const po=await opis(k2);assert.deepEqual([po.plan,po.dawne,po.alarm],[[],[7000],false],'zgody się skończyły, więc trening od trenera jest w historii planu, a nie w bieżącym tygodniu')
  // Wiadomość napisana po kopii wraca tylko tam, gdzie leży świadek, czyli na tym samym komputerze. Bez zgody nie ma otwartej rozmowy z trenerem, więc dawna jest w „Pobierz moje dane”, a nie na ekranie.
  assert.equal(tu.wiadomosci.match(/Przed kopią|Po kopii/g)?.at(-1),'Po kopii')
  const moje=await k2.v1('wejscie',{typ:'kopiaDanych',zeton:k2.tozsamosc,konto:k2.id,dostawca:'biegamy',dowod:await k2.zeton()});assert.equal(moje.s,200);assert.deepEqual(['Przed kopią','Po kopii'].map(x=>JSON.stringify(moje.j).includes(x)),[true,false])
})
