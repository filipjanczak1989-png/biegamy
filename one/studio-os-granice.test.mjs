import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'

const OTWARTE=Array.from({length:7},()=>[360,1320])
test('druga lokalizacja: obsługa pierwszej nie wchodzi do niej żadnym poleceniem, a limit pakietu kończy dokładanie',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const b=(await os('wiola','lokalizacja',{nazwa:'Nad Wisłą',adres:'ul. Zmyślona 2',otwarte:OTWARTE})).id
  const z=await x.zajecia({miejsce:b})
  await odmowa(403,'rita','odprawa',{miejsce:b,konto:'k1'})
  await odmowa(403,'max','obecnosc',{zajecia:z,konto:'k1'})
  await odmowa(403,'max','uczestnicy',{zajecia:z})
  let r,n=2
  while((r=await x.proba('wiola','lokalizacja',{nazwa:'Miejsce '+n,adres:'',otwarte:OTWARTE})).s===200)assert.ok(++n<60)
  assert.equal(r.s,409)
  assert.match(r.j.opis,/nie obejmuje kolejnej lokalizacji/)
})
test('karnet: zawiesza się raz, nie zabiera pojedynczych wejść, a rezerwacje jednej osoby nie zachodzą na siebie',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  const w=await x.karnet('k1')
  await os('rita','zawiesKarnet',{id:w.id,wersja:1,od:dzien(5),do:dzien(6)})
  await odmowa(409,'rita','zawiesKarnet',{id:w.id,wersja:2,od:dzien(10),do:dzien(11)},/już zawieszany/)
  await x.s.ok('przyznajWejscia',{klient:'k1',ile:2,wejscia:0},await x.sesja('rita'))
  const a=await x.zajecia({godzina:'10:30'})
  await x.zapisz('k1',a)
  await os('rita','obecnosc',{zajecia:a,konto:'k1'})
  assert.equal((await os('rita','odprawa',{miejsce:'a',konto:'k1'})).wejscia,2,'obecność pokrył karnet')
  const st=[]
  for(const nazwa of ['Bieżnia 1','Bieżnia 2'])st.push((await os('wiola','stanowisko',{sala:'a-1',nazwa,rodzaj:'bieznia'})).id)
  const q={dzien:DZIS,od:'12:00',minuty:60}
  await os('k1','zarezerwujStanowisko',{...q,klucz:klucz(),stanowisko:st[0]})
  await odmowa(409,'k1','zarezerwujStanowisko',{...q,klucz:klucz(),stanowisko:st[1],od:'12:30'},/Masz już rezerwację/)
})
test('urządzenie nie rusza treningu z innego stanowiska, a trener nie prowadzi cudzych zajęć',async t=>{
  const x=await swiat(t),{os,odmowa}=x,st=[]
  for(const nazwa of ['Bieżnia 1','Bieżnia 2'])st.push((await os('wiola','stanowisko',{sala:'a-1',nazwa,rodzaj:'bieznia'})).id)
  const {id}=await os('wiola','dodajUrzadzenie',{rola:'tablet',nazwa:'Tablet',lokalizacja:'a',stanowisko:st[0]}),{kod}=await os('wiola','parujUrzadzenie',{id})
  const {zeton}=(await x.s.surowe('urzadzenie',{wersja:1,paruj:kod})).j
  await x.karnet('k1')
  await os('rita','wpusc',{odprawa:(await os('rita','odprawa',{miejsce:'a',konto:'k1'})).odprawa})
  await os('max','przydzielTrening',{klucz:klucz(),stanowisko:st[1],konto:'k1',scenariusz:'mobilnosc-20'})
  const trening=(await os('k1','mojeTreningi'))[0]
  assert.equal((await x.s.surowe('urzadzenie',{wersja:1,zeton,nr:1,zdarzenie:'start',dane:{trening:trening.id}})).s,404)
  assert.equal((await os('k1','mojeTreningi'))[0].stan,trening.stan)
  const a=await x.zajecia({godzina:'10:30'})
  await odmowa(403,'tomek','zacznijZajecia',{klucz:klucz(),zajecia:a,scenariusz:'mobilnosc-20',prowadzi:'trener',tryb:'sala'})
})
test('powtórka po zajęciach czterech osób nie pokazuje cienia grupy',async t=>{
  const x=await swiat(t),{os}=x,a=await x.zajecia({godzina:'10:30',limit:10}),id=klucz()
  await os('max','zacznijZajecia',{klucz:id,zajecia:a,scenariusz:'mobilnosc-20',prowadzi:'czeslaw',tryb:'wirtualny'})
  for(let i=1;i<=4;i++){await x.karnet('k'+i);await os('k'+i,'dolaczDoZajec',{id,zdalnie:true,pseudonim:null});await os('k'+i,'potwierdzKrok',{id,krok:0})}
  await os('max','sterujZajeciami',{id,akcja:'koniec'})
  assert.equal((await os('k1','powtorka',{id})).cien,null)
})
