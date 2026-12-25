// Czesław w klubie: ten sam silnik, dane tylko tej roli i tej organizacji, a rezerwację zatwierdza człowiek.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {czeslaw} from './czeslaw/silnik.mjs'
import {swiat,dzien} from './studio/swiat-testowy.mjs'

// Świat Studio OS działa w trybie docelowym, w którym okno rozmowy jest zamknięte. Silnik jest ten sam i czyta prawdziwym serwerem.
const silnik=x=>czeslaw({db:new DatabaseSync(':memory:'),wykonaj:(sesja,typ,q)=>x.s.post(typ,q,sesja)}),OSOBOWOSC={wiola:'recepcjonista',rita:'recepcjonista',wera:'recepcjonista'}

async function klub(t){
  const x=await swiat(t,{osoby:3,drugie:true,nazwy:{k1:'Hania Lis',k2:'Kuba Wilk',k3:'Zosia Klon'}})
  x.odNowa();await x.zespol()
  const cz=x.cz=silnik(x)
  x.pytaj=async(kto,tekst)=>cz.zapytaj(await x.sesja(kto),{osobowosc:OSOBOWOSC[kto]??'asystent',tekst})
  x.zgoda=async(kto,id)=>cz.zatwierdz(await x.sesja(kto),{id})
  return x
}
test('właściciel pyta o dzień, karnety, serwis i przychód. Recepcja nie dostaje pieniędzy, nikt nie dostaje nazwisk',async t=>{
  const x=await klub(t)
  await x.karnet('k1',{dni:5});await x.karnet('k2')
  assert.match((await x.pytaj('wiola','Ile osób było dziś?')).tresc,/^Wejścia dziś: 0\. Zajęcia dziś: 0/)
  assert.match((await x.pytaj('wiola','Które karnety kończą się w przyszłym tygodniu?')).tresc,/Karnety kończące się w 7 dni: 1/)
  assert.match((await x.pytaj('wiola','Które urządzenia wymagają serwisu?')).tresc,/Otwarte zgłoszenia: 0/)
  assert.match((await x.pytaj('wiola','Jaki przychód w porównaniu do poprzedniego miesiąca?')).tresc,/^To dane z symulowanej sprzedaży\. Należności netto/)
  assert.doesNotMatch((await x.pytaj('rita','Jaki przychód w tym miesiącu?')).tresc,/zł|Należności/)
  for(const k of ['wiola','rita'])for(const p of ['Ile osób było dziś?','Które karnety wygasają?','Jakie godziny są najspokojniejsze?','Jakie obłożenie mają trenerzy?','Które zajęcia mają najmniej osób?','Jaka jest wolna bieżnia?','Jaki jest regulamin klubu?'])assert.doesNotMatch(JSON.stringify(await x.pytaj(k,p)),/Hania|Kuba|Zosia|Wilk/,k+' '+p)
  assert.doesNotMatch(JSON.stringify(await x.pytaj('wera','Ile osób było dziś?')),/Las/)
})
test('klientka: wolne stanowiska, zasady i rezerwacja, która powstaje dopiero po zatwierdzeniu i tylko raz',async t=>{
  const x=await klub(t);await x.karnet('k1')
  const b={id:await x.stanowisko(),nazwa:'Bieżnia 1'}
  assert.match((await x.pytaj('k1','Czy jest wolna bieżnia?')).tresc,/^Wolne teraz: /)
  assert.match((await x.pytaj('k1','Jak wygląda pierwsza wizyta?')).tresc,/Pierwsza wizyta: zacznij od recepcji/)
  assert.match((await x.pytaj('k1','Zarezerwuj bieżnię')).tresc,/dnia i godziny/)
  const w=await x.pytaj('k1','Zarezerwuj bieżnię jutro o 18:00 na 45 min')
  assert.match(w.propozycja.opis,/bieżni|Bieżni/i);assert.match(w.propozycja.opis,new RegExp(dzien(1)+' o 18:00, na 45 min'))
  const moje=async()=>(await x.os('k1','mojeStudio')).rezerwacje.length
  assert.equal(await moje(),0)
  await x.zgoda('k1',w.propozycja.id)
  assert.equal(await moje(),1)
  await x.zgoda('k1',w.propozycja.id).catch(()=>{})
  assert.equal(await moje(),1)
  // Zajęte stanowisko nie wraca jako wolne, a cudza propozycja nie istnieje.
  await x.karnet('k2')
  const druga=await x.pytaj('k2','Zarezerwuj bieżnię jutro o 18:00 na 45 min')
  assert.ok(!druga.propozycja||!druga.propozycja.opis.includes(b.nazwa+','))
  await x.karnet('k3');const obca=await x.pytaj('k3','Zarezerwuj bieżnię jutro o 12:00')
  await assert.rejects(x.zgoda('k1',obca.propozycja.id))
  assert.equal((await x.pytaj('k1','Zarezerwuj schody jutro o 18:00')).propozycja,undefined)
})
test('zapis na zajęcia z rozmowy: nazwa z grafiku, zgoda, miejsce',async t=>{
  const x=await klub(t);await x.karnet('k1')
  await x.os('wiola','zaplanuj',{nazwa:'Interwały z Tomkiem',godzina:'18:00',miejsce:'a',limit:4,rodzaj:'grupowe',minuty:60,od:dzien(1),tygodnie:2})
  const w=await x.pytaj('k1','Zapisz mnie na interwały')
  assert.match(w.propozycja.opis,new RegExp('Interwały z Tomkiem, '+dzien(1)+' o 18:00'))
  await x.zgoda('k1',w.propozycja.id)
  assert.equal((await x.os('k1','kalendarz',{od:dzien(1),do:dzien(1)}))[0].zapisany,true)
  assert.equal((await x.pytaj('k1','Zapisz mnie na aerobik')).propozycja,undefined)
  // Start w zawodach to nadal start, nie zajęcia.
  assert.doesNotMatch(JSON.stringify(await x.pytaj('k1','Zapisz mnie na start Bieg Wiosny 2027-03-21 10 km')),/zapisz-na-zajecia/)
})
test('zamknięta siłownia: Czesław działa jak dotąd i nie zna jej tematów',async t=>{
  const x=await swiat(t,{osoby:1,serwer:{wylaczone:['studio-os-silownia']}});x.odNowa()
  assert.equal((await silnik(x).zapytaj(await x.sesja('wiola'),{osobowosc:'recepcjonista',tekst:'Ile osób było dziś?'})).tresc.includes('Wejścia dziś'),false)
})
