import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

test('karnet wejściowy: rezerwacja wskazuje karnet, obecność go zużywa, a po ostatnim wejściu nie ma następnej',async t=>{
  const x=await swiat(t),{os,odmowa,s}=x
  const a=await x.zajecia(),b=await x.zajecia({nazwa:'Siła',godzina:'20:00'}),c=await x.zajecia({nazwa:'Joga',od:dzien(1)})
  const post=async(typ,id,z,q={})=>(await s.post(typ,{zajecia:z,cykl:0,...q},await x.sesja(id))).s
  assert.equal(await post('zapiszMnie','k1',a),409,'bez karnetu')
  const w=await x.karnet('k1',{typ:'wejsciowy',wejscia:2,obejmuje:'grupowe'})
  await x.zapisz('k1',a);await x.zapisz('k1',b)
  assert.equal(await post('zapiszMnie','k1',c),409,'dwa wejścia są już zajęte rezerwacjami')
  let k=(await os('k1','mojeStudio')).karnety[0]
  assert.deepEqual([k.id,k.uzyte,k.czeka,k.zostalo],[w.id,0,2,0])
  await odmowa(409,'max','anulujKarnet',{id:w.id,wersja:1},/zwolnij/)
  await x.czas(DZIS,'17:30')
  await os('rita','obecnosc',{zajecia:a,konto:'k1'})
  await odmowa(409,'rita','obecnosc',{zajecia:a,konto:'k1'})
  k=(await os('k1','mojeStudio')).karnety[0]
  assert.deepEqual([k.uzyte,k.czeka],[1,1])
  await s.ok('wypiszMnie',{zajecia:b,cykl:0},await x.sesja('k1'))
  await x.zapisz('k1',c)
  const przed=await os('k1','mojeStudio')
  await x.restart()
  const po=await os('k1','mojeStudio')
  assert.deepEqual([po.karnety,po.historia,po.przyszle],[przed.karnety,przed.historia,przed.przyszle],'dziennik One odtwarza zużycie')
})

test('karnet czasowy, zawieszenie, zakres i kolejność: najpierw ten, który kończy się wcześniej',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const dlugi=await x.karnet('k1',{dni:60}),krotki=await x.karnet('k1',{typ:'wejsciowy',dni:20,wejscia:5})
  const a=await x.zajecia({od:dzien(2)})
  await x.zapisz('k1',a)
  let k=Object.fromEntries((await os('k1','mojeStudio')).karnety.map(w=>[w.id,w]))
  assert.deepEqual([k[krotki.id].czeka,k[dlugi.id].czeka],[1,0])
  await odmowa(409,'rita','zawiesKarnet',{id:krotki.id,wersja:1,od:dzien(1),do:dzien(5)},/rezerwacje/)
  const z=await os('rita','zawiesKarnet',{id:dlugi.id,wersja:1,od:dzien(3),do:dzien(12)})
  assert.equal(z.do,dzien(69),'dziesięć dni przerwy przedłuża karnet o dziesięć dni')
  // Pakiet treningowy nie otwiera zajęć grupowych.
  await x.karnet('k2',{typ:'pakiet',wejscia:4,obejmuje:'indywidualne'})
  assert.equal((await x.s.post('zapiszMnie',{zajecia:a,cykl:0},await x.sesja('k2'))).s,409)
  const ind=await x.zajecia({nazwa:'Trening z Tomkiem',rodzaj:'indywidualne',limit:1,prowadzacy:'tomek',od:dzien(2),godzina:'12:00'})
  await x.zapisz('k2',ind)
  await odmowa(400,'wiola','zaplanuj',{nazwa:'Zły',godzina:'09:00',miejsce:'a',limit:8,rodzaj:'indywidualne',minuty:60,od:dzien(2),tygodnie:1},/jedno albo dwa/)
})

test('kalendarz: kolizje sali i prowadzącego, zastępstwo z wiadomością, trener widzi tylko swoje listy',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  await x.karnet('k1')
  const a=await x.zajecia({sala:'a-1',prowadzacy:'tomek',od:dzien(1)})
  const q={nazwa:'Mobilność',godzina:'18:30',miejsce:'a',limit:5,rodzaj:'grupowe',minuty:45,od:dzien(1),tygodnie:1}
  await odmowa(409,'max','zaplanuj',{...q,sala:'a-1'},/Sala jest zajęta/)
  await odmowa(409,'max','zaplanuj',{...q,prowadzacy:'tomek'},/Prowadzący/)
  await odmowa(409,'max','zaplanuj',{...q,godzina:'23:00'},/zamknięty/)
  const b=await x.zajecia(q)
  await x.zapisz('k1',a)
  assert.deepEqual((await os('tomek','uczestnicy',{zajecia:a})).lista.map(o=>[o.nazwa,o.pierwszyRaz]),[['Osoba K1',true]])
  await odmowa(403,'tomek','uczestnicy',{zajecia:b})
  const kal=(await os('k1','kalendarz',{od:dzien(1),do:dzien(1)})).find(z=>z.id===a)
  assert.deepEqual([kal.zapisany,kal.prowadzi,'prowadzacy' in kal,'lista' in kal],[true,'Osoba TOMEK',false,false])
  await os('max','opisZajec',{zajecia:a,rodzaj:'grupowe',minuty:60,sala:'a-1',prowadzacy:'czeslaw',wersja:1})
  const po=(await os('k1','kalendarz',{od:dzien(1),do:dzien(1)})).find(z=>z.id===a)
  assert.deepEqual([po.prowadzi,po.zastepstwo],['Czesław',true])
  assert.match((await os('k1','mojeStudio')).komunikaty[0].tekst,/Zmiana prowadzącego/)
})

test('limit, lista rezerwowa i odwołanie: awans z kolejki korzysta z karnetu, a odwołanie zwraca miejsca i zawiadamia',async t=>{
  const x=await swiat(t),{os,s}=x
  for(const k of ['k1','k2','k3'])await x.karnet(k,{typ:'wejsciowy',wejscia:1})
  const a=await x.zajecia({limit:1,od:dzien(1)})
  await x.zapisz('k1',a)
  for(const k of ['k2','k3'])await s.ok('czekaj',{zajecia:a,cykl:0},await x.sesja(k))
  const moje=async k=>(await os(k,'kalendarz',{od:dzien(1),do:dzien(1)}))[0]
  assert.deepEqual([(await moje('k2')).pozycja,(await moje('k3')).pozycja,(await moje('k1')).kolejka],[1,2,2])
  await s.ok('wypiszMnie',{zajecia:a,cykl:0},await x.sesja('k1'))
  assert.equal((await moje('k2')).zapisany,true)
  assert.deepEqual(await os('max','odwolajZajecia',{zajecia:a,powod:'Trener jest chory'}),{powiadomiono:2})
  for(const k of ['k2','k3']){
    const m=await os(k,'mojeStudio')
    assert.match(m.komunikaty[0].tekst,/Odwołane: Interwały.*Trener jest chory/)
    assert.equal(m.karnety[0].zostalo,1,'wejście wraca')
  }
  assert.equal((await os('k1','mojeStudio')).komunikaty.length,1,'tylko karnet')
  await x.restart()
  assert.equal((await moje('k2')).odwolany,true)
})

test('odprawa kodem: kod działa raz i krótko, wpuszcza na zajęcia, stanowisko albo salę, a pomyłkę da się cofnąć',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Rower 1',rodzaj:'rower'})).id
  await x.karnet('k1',{typ:'wejsciowy',wejscia:3})
  const a=await x.zajecia({godzina:'10:30',minuty:30})
  await x.zapisz('k1',a)
  await os('k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko:st,dzien:DZIS,od:'11:00',minuty:30})
  const stary=(await os('k1','mojKod')).kod,{kod}=await os('k1','mojKod')
  await odmowa(404,'rita','odprawa',{kod:stary,miejsce:'a'},/wygasł/)
  await odmowa(403,'k2','odprawa',{kod,miejsce:'a'})
  const o=await os('rita','odprawa',{kod,miejsce:'a'})
  assert.deepEqual([o.nazwa,o.zajecia.map(z=>z.teraz),o.rezerwacje.map(r=>r.stanowisko)],['Osoba K1',[true],['Rower 1']])
  await odmowa(404,'rita','odprawa',{kod,miejsce:'a'},/użyty/)
  await os('rita','wpusc',{odprawa:o.odprawa,zajecia:a})
  await odmowa(404,'rita','wpusc',{odprawa:o.odprawa,zajecia:a},/wygasła/)
  const o2=await os('rita','odprawa',{konto:'k1',miejsce:'a'})
  await os('rita','wpusc',{odprawa:o2.odprawa,rezerwacja:o2.rezerwacje[0].id})
  let r=await os('rita','rejestr',{dzien:DZIS})
  assert.deepEqual(r.map(w=>w.rodzaj).sort(),['stanowisko','zajecia'])
  assert.equal((await os('k1','mojeStudio')).karnety[0].uzyte,2)
  await os('rita','cofnijWejscie',{nr:r.find(w=>w.nr).nr})
  assert.equal((await os('k1','mojeStudio')).karnety[0].uzyte,1)
  const pozny=(await os('k1','mojKod')).kod
  await x.czas(DZIS,'10:02')
  await odmowa(404,'rita','odprawa',{kod:pozny,miejsce:'a'},/wygasł/)
  // Bez karnetu działa wejście przyznane w recepcji, które odlicza dziennik One.
  await x.s.ok('przyznajWejscia',{klient:'k2',ile:1,wejscia:0},await x.sesja('rita'))
  const o3=await os('rita','odprawa',{konto:'k2',miejsce:'a'})
  await os('rita','wpusc',{odprawa:o3.odprawa})
  assert.equal((await os('rita','kartoteka',{konto:'k2'})).wejscia,0)
  const o4=await os('rita','odprawa',{konto:'k2',miejsce:'a'})
  await odmowa(409,'rita','wpusc',{odprawa:o4.odprawa},/Brak ważnego/)
  r=await os('rita','rejestr',{dzien:DZIS})
  const ostatnio=async()=>(await os('rita','klienci')).find(o=>o.konto==='k2').ostatnio
  assert.equal(await ostatnio(),DZIS)
  await os('rita','cofnijWejscie',{nr:r.find(w=>w.konto==='k2').nr})
  assert.equal(await ostatnio(),null)
  assert.equal((await os('rita','kartoteka',{konto:'k2'})).wejscia,1)
})

test('rezerwacja stanowiska: kwadranse, limit dnia, zajęte pole i ponowienie bez podwójnej rezerwacji',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  await x.karnet('k1');await x.karnet('k2')
  const q={klucz:klucz(),stanowisko:st,dzien:dzien(1),od:'17:00',minuty:60}
  await os('k1','zarezerwujStanowisko',q);await os('k1','zarezerwujStanowisko',q)
  await odmowa(409,'k2','zarezerwujStanowisko',{...q,klucz:klucz(),od:'17:45'},/Zarezerwowane 17:00/)
  await odmowa(400,'k2','zarezerwujStanowisko',{...q,klucz:klucz(),od:'18:10'},/kwadrans/)
  await odmowa(409,'k2','zarezerwujStanowisko',{...q,klucz:klucz(),dzien:dzien(30)},/poza zakresem/)
  await odmowa(409,'k3','zarezerwujStanowisko',{...q,klucz:klucz(),od:'19:00'},/Brak karnetu/)
  await odmowa(403,'k2','zarezerwujStanowisko',{...q,klucz:klucz(),konto:'k1',od:'19:00'})
  await os('k1','zarezerwujStanowisko',{...q,klucz:klucz(),od:'19:00'})
  await odmowa(409,'k1','zarezerwujStanowisko',{...q,klucz:klucz(),od:'20:00'},/Limit/)
  const pole=(await os('k2','stanowiskaDnia',{dzien:dzien(1)}))[0].zajete
  assert.deepEqual(pole.map(z=>[z.od,z.moja,z.kto,z.id]),[[1020,false,undefined,undefined],[1140,false,undefined,undefined]],'klient nie wie, kto zajął')
  // Dwie osoby naraz: wygrywa jedna.
  const dwie=await Promise.all(['k2','k1'].map(k=>x.proba(k,'zarezerwujStanowisko',{...q,dzien:dzien(2),klucz:klucz()})))
  assert.deepEqual(dwie.map(r=>r.s).sort(),[200,409])
  await odmowa(404,'k2','odwolajStanowisko',{id:q.klucz})
  await os('k1','odwolajStanowisko',{id:q.klucz})
  await os('k2','zarezerwujStanowisko',{...q,klucz:klucz()})
})
