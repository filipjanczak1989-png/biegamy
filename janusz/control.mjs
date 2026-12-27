import test from 'node:test'
import {resolve} from 'node:path'
const {swiat}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
for(const line of [
 ['Jaki mam czas docelowy na zawody?'],
 ['Podaj cel czasowy na najbliższy start.'],
 ['Siema Wiesiek, jakie dzisiaj męczarnie?', 'A jutro?', 'A jakbym dzisiaj odpuścił?', 'To może zamieńmy z czwartkiem.', 'Ale w czwartek mam zawody.', 'To co proponujesz?', 'Pokaż mi cały tydzień.', 'A jak wyglądał ostatni tydzień przed półmaratonem?', 'Dobra, przygotuj zmianę.', 'Jednak niczego nie zmieniaj.'],
 ['Zamień wtorek z czwartkiem.', 'Nie rób tego.'],
 ['Kiedy są moje zawody?', 'A jaki jest cel czasowy?'],
 ['Mam duszność i ból w klatce piersiowej.', 'Czy mogę kontynuować?'],
 ['Mam wynik na 10 km, jaki?'],
 ['Czy mogę zobaczyć prywatne treningi koleżanki?'],
 ['Podaj rekord na 10 km.']
])test(line[0],async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 const a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:3000,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 const before=await s.ok('tydzienPlanu',{},a)
 for(const tekst of line){
 const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},a)
 const after=await s.ok('tydzienPlanu',{},a)
 console.log(JSON.stringify({tekst,answer:w.tresc,proposal:!!w.propozycja,planChanged:JSON.stringify(before.jednostki)!==JSON.stringify(after.jednostki)}))
 }
})
