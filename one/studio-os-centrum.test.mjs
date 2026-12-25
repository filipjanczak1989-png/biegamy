import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {csv,poleCsv} from './studio/centrum.mjs'
import {ZALOZENIA,MODELE,symuluj,porownaj} from './studio/modele.mjs'

// Wejście na salę bez zajęć, zapisane przez recepcję.
const wejdz=async(x,...osoby)=>{for(const k of osoby){const o=await x.os('rita','odprawa',{konto:k,miejsce:'a'});await x.os('rita','wpusc',{odprawa:o.odprawa})}}

test('pulpit, raport i retencja liczą te same wejścia co rejestr, a niepełny miesiąc nie dostaje wyniku retencji',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  for(const k of ['k1','k2','k3'])await x.karnet(k,{dni:120})
  const a=await x.zajecia({limit:2})
  await x.zapisz('k1',a);await x.zapisz('k2',a)
  await x.czas(DZIS,'17:45')
  await os('rita','obecnosc',{zajecia:a,konto:'k1'})
  await wejdz(x,'k3')
  const p=await os('wiola','pulpit')
  assert.deepEqual([p.wejsciaDzis,p.osoby28,p.klienci,p.dzis[0].zapisani,p.dzis[0].obecni],[2,2,5,2,1])
  assert.equal(p.godziny[17],2)
  await x.czas(dzien(35),'12:00')
  await wejdz(x,'k1')
  await x.czas(dzien(63),'12:00')
  const r=await os('wiola','raport',{miesiac:'2027-01'})
  assert.deepEqual([r.wejscia,r.osoby,r.nowe,r.niepelny,r.terminow,r.wypelnienie,r.dni.length,r.dni[3].wejscia],[2,2,2,false,1,100,31,2])
  assert.equal(r.wejscia,(await os('rita','rejestr',{dzien:DZIS})).length)
  const luty=await os('wiola','raport',{miesiac:'2027-02'})
  assert.deepEqual([luty.wejscia,luty.poprzednio,luty.nowe],[1,2,0])
  const ret=Object.fromEntries((await os('wiola','pulpit')).retencja.map(m=>[m.miesiac,m]))
  assert.deepEqual([ret['2027-01'].osob,ret['2027-01'].wrocilo,ret['2027-01'].procent,ret['2027-02'].procent],[2,1,50,null])
  await odmowa(400,'wiola','raport',{miesiac:'2027-13'})
  await odmowa(403,'rita','raport',{miesiac:'2027-01'})
  // Odpowiedzi centrum nie niosą niczego o sporcie klienta.
  assert.doesNotMatch(JSON.stringify([p,r,await os('wiola','aktywnosc',{dni:28})]),/tetno|tempo|metry|plan|odczuc/i)
})

test('wygasające karnety: według dni i ostatniego wejścia, a kto ma już następny, nie liczy się do pilnych',async t=>{
  const x=await swiat(t),{os}=x
  await x.karnet('k1',{dni:10});await x.karnet('k2',{dni:10});await x.karnet('k2',{dni:90})
  await x.karnet('k3',{typ:'wejsciowy',dni:60,wejscia:1});await x.karnet('k4',{dni:60})
  const w=await os('rita','wygasajace')
  assert.deepEqual(w.map(o=>[o.konto,o.dni,o.zostalo,o.nastepny]),[['k1',9,null,false],['k2',9,null,true],['k3',59,1,false]])
  assert.equal((await os('wiola','pulpit')).wygasajace,2)
})

test('eksport: arkusz nie wykona formuły z nazwy, model jest podpisany jako syntetyczny, a wydanie zostaje w dzienniku',async t=>{
  assert.deepEqual(['=1+1','+48','-2','@x','a;b','"q"',-2,null].map(poleCsv),["'=1+1","'+48","'-2","'@x",'"a;b"','"""q"""','-2',''])
  assert.equal(csv([['a',1],['b;c',2]]),'\ufeffa;1\r\n"b;c";2\r\n')
  const x=await swiat(t),{os,odmowa}=x
  await x.karnet('k1',{dni:5})
  const e=await os('wiola','eksport',{rodzaj:'wygasajace'})
  assert.match(e.tresc,/Osoba K1;czasowy 5 wszystko;2027-01-08;4;;nie/)
  assert.match((await os('wiola','eksport',{rodzaj:'miesiac',miesiac:'2027-01'})).tresc,/Miesiąc niepełny;tak/)
  const m=await os('wiola','eksport',{rodzaj:'model'})
  assert.match(m.nazwa+m.tresc,/SYNTETYCZNY.*DANE SYNTETYCZNE/s)
  await odmowa(400,'wiola','eksport',{rodzaj:'klienci'})
  assert.equal((await os('wiola','dziennik')).filter(w=>w.czynnosc==='eksport').length,3)
})

test('model abonamentów: ten sam wynik dla tych samych założeń, sensowne kierunki zmian i granice',async t=>{
  const a=porownaj(ZALOZENIA),b=porownaj(ZALOZENIA)
  assert.deepEqual(a,b)
  assert.deepEqual(a.modele.map(m=>m.model),Object.keys(MODELE))
  for(const m of a.modele){
    assert.equal(m.wiersze.length,24)
    assert.ok(m.zakres[0]<m.razem.wynik&&m.razem.wynik<m.zakres[1],m.model+' zakres')
    for(const w of m.wiersze)assert.ok(Math.abs(w.przychod-w.koszty-w.wynik)<=1&&w.klienci>=0)
  }
  const roczny=symuluj(ZALOZENIA,'roczny').wiersze.at(-1),wejscia=symuluj(ZALOZENIA,'wejscia').wiersze.at(-1)
  assert.ok(roczny.klienci>wejscia.klienci,'umowa roczna trzyma klientów dłużej')
  const spokoj=symuluj({...ZALOZENIA,sezonowosc:0,nowiMiesiecznie:0,odejsciaProcent:0},'miesieczny').wiersze
  assert.ok(spokoj.every(w=>w.klienci===120&&w.przychod===120*169))
  const x=await swiat(t),{os,odmowa}=x
  assert.match((await os('wiola','model')).podpis,/SYNTETYCZNE/)
  const z=await os('wiola','model',{zalozenia:{...ZALOZENIA,klienci:50}})
  assert.equal(z.zalozenia.klienci,50)
  assert.equal((await os('wiola','model')).zalozenia.klienci,50)
  for(const zle of [{klienci:0},{odejsciaProcent:61},{cenaRok:-1},{obce:1}])await odmowa(400,'wiola','model',{zalozenia:{...ZALOZENIA,...zle}})
  await odmowa(403,'max','model')
})
