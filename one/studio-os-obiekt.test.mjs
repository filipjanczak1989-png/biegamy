import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

const OTWARTE=Array(7).fill([360,1320])
test('Studio OS przejmuje strukturę z One raz, a zmiana lokalizacji, sali i stanowiska dochodzi do grafiku i przeżywa restart',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  let o=await os('wiola','obiekt')
  assert.deepEqual([o.kim,o.lokalizacje.length,o.sale.length,o.stanowiska.length],['W',1,1,0])
  const b=(await os('wiola','lokalizacja',{nazwa:'Nad Wisłą',adres:'ul. Zmyślona 2',otwarte:OTWARTE})).id
  assert.equal(b,'nad-wisla')
  await odmowa(409,'wiola','lokalizacja',{nazwa:'Nad Wisłą',adres:'',otwarte:OTWARTE},/już jest/)
  o=await os('wiola','obiekt')
  const sala=o.sale.find(s=>s.lokalizacja===b).id
  const st=(await os('wiola','stanowisko',{sala,nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  // One widzi nową lokalizację bez restartu i układa w niej grafik.
  const z=await x.zajecia({miejsce:b,sala,od:dzien(1)})
  assert.equal((await os('k1','kalendarz',{od:DZIS,do:dzien(7)}))[0].id,z)
  assert.ok((await os('wiola','wyposazenie')).sprzet.some(s=>s.stanowisko===st&&s.przeglad_dni===180))
  const l=o.lokalizacje.find(x=>x.id===b)
  await odmowa(409,'wiola','zamknijLokalizacje',{id:b,wersja:l.wersja,zamknieta:true},/odwołaj przyszłe/)
  await os('wiola','odwolajZajecia',{zajecia:z,powod:'Remont sali'})
  await os('wiola','zamknijLokalizacje',{id:b,wersja:l.wersja,zamknieta:true})
  await odmowa(409,'wiola','zamknijLokalizacje',{id:'a',wersja:1,zamknieta:true},/choć jedna/)
  await odmowa(409,'wiola','zaplanuj',{nazwa:'Joga',godzina:'18:00',miejsce:b,limit:3,rodzaj:'grupowe',minuty:60,od:dzien(2),tygodnie:1})
  await x.restart()
  const po=await os('wiola','obiekt')
  assert.deepEqual(po.lokalizacje.map(l=>[l.id,l.zamknieta]),[['a',false],[b,true]])
  assert.equal((await os('k1','obiekt')).lokalizacje.length,1,'klient nie widzi zamkniętej')
})

test('role: manager działa w swojej lokalizacji, technik zna tylko sprzęt, a trener i klient nie czytają kartotek',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const b=(await os('wiola','lokalizacja',{nazwa:'Filia',adres:'',otwarte:OTWARTE})).id
  assert.deepEqual(await Promise.all(['wiola','max','rita','serwis','tomek','k1'].map(async id=>(await os(id,'obiekt')).kim)),['W','M','R','S','T','Z'])
  assert.deepEqual((await os('max','obiekt')).lokalizacje.map(l=>l.id),['a'])
  const sala=(await os('wiola','obiekt')).sale.find(s=>s.lokalizacja===b).id
  await odmowa(403,'max','stanowisko',{sala,nazwa:'Rower',rodzaj:'rower'})
  await os('max','stanowisko',{sala:'a-1',nazwa:'Rower',rodzaj:'rower'})
  for(const id of ['serwis','tomek','k1'])for(const [typ,q] of [['klienci',{}],['kartoteka',{konto:'k2'}],['personel',{}],['rejestr',{dzien:DZIS}],['pulpit',{}],['wydajKarnet',{klucz:klucz(),konto:'k1',produkt:'x'}]])await odmowa(403,id,typ,q)
  await odmowa(403,'rita','przypiszPersonel',{konto:'rita',funkcja:'manager',lokalizacje:['a'],wersja:1})
  await odmowa(409,'wiola','przypiszPersonel',{konto:'tomek',funkcja:'manager',lokalizacje:['a'],wersja:1},/innej roli/)
  await odmowa(403,'wiola','przypiszPersonel',{konto:'k1',funkcja:'recepcja',lokalizacje:['a'],wersja:0})
  // Awans działa od następnego żądania, bez ponownego logowania.
  await os('wiola','przypiszPersonel',{konto:'rita',funkcja:'manager',lokalizacje:['a',b],wersja:1})
  assert.deepEqual((await os('rita','obiekt')).lokalizacje.map(l=>l.id),['a',b])
  assert.equal((await os('rita','personel')).find(o=>o.konto==='rita').funkcja,'manager')
})

test('zmiany personelu: seria tygodniowa, brak nakładania i każdy widzi swój grafik bez cudzych numerów kont',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const q={konto:'rita',lokalizacja:'a',dzien:dzien(1),od:'08:00',do:'16:00'}
  assert.deepEqual(await os('max','dodajZmiane',{...q,tygodnie:3}),{dodano:3})
  await odmowa(409,'max','dodajZmiane',{...q,od:'15:00',do:'20:00'},/ma już/)
  await os('max','dodajZmiane',{...q,od:'16:00',do:'20:00'})
  await odmowa(409,'max','dodajZmiane',{...q,dzien:dzien(-1)})
  await odmowa(403,'max','dodajZmiane',{...q,konto:'k1'})
  const moje=await os('rita','zmiany',{od:DZIS,do:dzien(20)})
  assert.deepEqual([moje.length,moje.every(z=>z.moja&&!('konto' in z))],[4,true])
  await os('max','usunZmiane',{id:moje[0].id})
  assert.equal((await os('wiola','zmiany',{od:DZIS,do:dzien(20)})).length,3)
  await odmowa(403,'k1','zmiany',{od:DZIS,do:DZIS})
})

test('awaria i przegląd: klient zgłasza, obsługa wyłącza stanowisko, rezerwujący dostaje wiadomość, a przegląd zeruje licznik',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 1',rodzaj:'bieznia'})).id
  await x.karnet('k2')
  await os('k2','zarezerwujStanowisko',{klucz:klucz(),stanowisko:st,dzien:DZIS,od:'17:00',minuty:45})
  const k=klucz()
  // Klient może zgłosić, ale nie wyłączy maszyny innym.
  await os('k1','zglos',{klucz:k,opis:'Taśma ślizga się przy starcie',stanowisko:st,wylacza:true})
  assert.equal((await os('k1','stanowiskaDnia',{dzien:DZIS}))[0].niedostepne,null)
  await os('k1','zglos',{klucz:k,opis:'Taśma ślizga się przy starcie',stanowisko:st})
  let w=await os('serwis','wyposazenie')
  assert.deepEqual([w.zgloszenia.length,w.zgloszenia[0].zglosil],[1,'Klient'])
  assert.equal((await os('rita','zglos',{klucz:klucz(),opis:'Wyłączam do naprawy',stanowisko:st,pilnosc:'pilna',wylacza:true})).ostrzezono,1)
  assert.match((await os('k2','mojeStudio')).komunikaty[0].tekst,/Bieżnia 1 jest nieczynne.*17:00/)
  await odmowa(409,'k1','zarezerwujStanowisko',{klucz:klucz(),stanowisko:st,dzien:dzien(1),od:'17:00',minuty:45},/Awaria/)
  w=await os('serwis','wyposazenie')
  for(const z of w.zgloszenia){
    await os('serwis','zgloszenie',{id:z.id,wersja:z.wersja,stan:'przyjete'})
    await odmowa(409,'serwis','zgloszenie',{id:z.id,wersja:z.wersja,stan:'zamkniete',wynik:'Gotowe'},/Odśwież/)
    await os('serwis','zgloszenie',{id:z.id,wersja:z.wersja+1,stan:'zamkniete',wynik:'Wymieniona taśma'})
  }
  assert.equal((await os('k1','stanowiskaDnia',{dzien:DZIS}))[0].niedostepne,null)
  await x.czas(dzien(40))
  const sp=w.sprzet[0].id,p=klucz()
  await os('serwis','przeglad',{sprzet:sp,klucz:p})
  await odmowa(409,'serwis','przeglad',{sprzet:sp,klucz:klucz()},/już zlecony/)
  await os('serwis','zgloszenie',{id:p,wersja:1,stan:'zamkniete',wynik:'Smarowanie i pas'})
  assert.equal((await os('serwis','wyposazenie')).sprzet[0].ostatni,dzien(40))
})

test('kartoteka: klient widzi wszystko, co o nim zapisano, a zmiana nie nadpisuje cudzej',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  await os('rita','zapiszKartoteke',{konto:'k1',wersja:0,etykiety:['poranki'],uwaga:'Woli bieżnię przy oknie.'})
  await odmowa(409,'max','zapiszKartoteke',{konto:'k1',wersja:0,uwaga:'Inna'},/Odśwież/)
  await odmowa(404,'rita','kartoteka',{konto:'obcy'})
  const m=await os('k1','mojeStudio')
  assert.deepEqual([m.uwaga,m.etykiety],['Woli bieżnię przy oknie.',['poranki']])
  assert.ok((await os('wiola','dziennik')).some(w=>w.czynnosc==='kartoteka'&&w.kto==='Osoba RITA'&&w.cel==='Osoba K1'))
  // Z ekranów studia nie wychodzi nic o treningu klienta.
  const tekst=JSON.stringify([await os('rita','kartoteka',{konto:'k1'}),await os('rita','klienci')])
  assert.doesNotMatch(tekst,/tetno|tempo|metry|plan|zgoda|sen/i)
})
