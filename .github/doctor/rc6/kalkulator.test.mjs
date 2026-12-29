import test from 'node:test'
import assert from 'node:assert/strict'
import {policz} from './kalkulator.mjs'
const bieg=(start,id=start)=>({start,id,sport:'bieg',metry:4257,sekundy:1337,zrodlo:'zegarek',aktywny:true})
const licz=(teraz,...starty)=>policz({teraz,aktywnosci:starty.map(t=>bieg(t))}).okresy
test('Niedziela 23 h, północ w Polsce i poniedziałek',()=>{
 const o=licz('2026-03-30T06:00Z','2026-03-28T22:59Z','2026-03-28T23:00Z','2026-03-29T21:59Z','2026-03-29T22:00Z')
 assert.equal(o.wczoraj.bieg.metry,8514)
 assert.equal(o.tydzien.bieg.metry,4257)
 assert.equal(o.poprzedniTydzien.bieg.metry,12771)
 assert.equal(o.dzisiaj.bieg.ile,1)
})
test('Niedziela 25 h, obie 02:15 to osobne biegi',()=>{
 const x=licz('2026-10-25T23:01Z','2026-10-24T22:00Z','2026-10-25T00:15Z','2026-10-25T01:15Z','2026-10-25T22:59Z','2026-10-25T23:00Z')
 assert.equal(x.wczoraj.bieg.ile,4)
 assert.equal(x.wczoraj.bieg.dni,1)
 assert.equal(x.dzisiaj.bieg.ile,1)
})
test('90 dni wstecz z dzisiejszym dniem, zakres domknięty i rok przestępny',()=>{
 const aktywnosci=Array.from({length:91},(_,i)=>bieg(new Date(Date.UTC(2024,2,1-i,10)).toISOString()))
 const r=policz({teraz:'2024-03-01T10:00Z',aktywnosci,zakresy:[{od:'2024-02-29',do:'2024-03-01'}]})
 for(const n of [7,14,30,90])assert.equal(r.okresy['dni'+n].bieg.metry,4257*n)
 assert.equal(r.zakresy[0].bieg.ile,2)
 assert.equal(r.okresy['2024-02'].bieg.ile,29)
 assert.equal(r.okresy['2024'].bieg.ile,61)
 assert.equal(r.okresy['2023'].bieg.ile,30)
})
test('Rok, tydzień od poniedziałku, przyszłość, spacer i wycofanie',()=>{
 const aktywnosci=[bieg('2023-12-31T22:59Z'),bieg('2023-12-31T23:00Z'),bieg('2024-01-01T11:01Z'),{...bieg('2024-01-01T01:00Z'),aktywny:false},{...bieg('2024-01-01T09:00Z'),sport:'spacer',metry:0,sekundy:1320}]
 const {okresy:o}=policz({teraz:'2024-01-01T11:00Z',aktywnosci})
 assert.equal(o.tydzien.bieg.metry,4257)
 assert.equal(o.tydzien.wszystkie.sekundy,2657)
 assert.equal(o['2023'].bieg.metry,4257)
 assert.equal(o.poprzedniTydzien.bieg.ile,1)
})
test('Cztery klasy, próg półmaratonu, remisy i niezależność dziennika',()=>{
 const wyniki=['zawody','wpisany','trening','odcinek','bieżnia','world'].map((zrodlo,i)=>({zrodlo,id:'r'+i,aktywny:true,metry:21097,setne:i<2?540000:550000-i,dzien:'2026-10-01'}))
 wyniki.push({...wyniki[0],id:'zaKrótki',metry:21096,setne:100000},{...wyniki[0],id:'wycofany',aktywny:false,setne:200000})
 const r=policz({teraz:'2026-10-01T20:00Z',aktywnosci:[],wyniki})
 assert.equal(r.rekordy.length,4)
 assert.equal(r.rekordy[0].wyniki.length,2)
 assert.equal(r.rekordy[1].wyniki[0].zrodlo,'odcinek')
 assert.equal(r.okresy.dzisiaj.bieg.metry,0)
})
test('Brak podwójnego ID, błędnych dat i niejawnej strefy',()=>{
 const b=bieg('2026-01-01T00:00Z'),p={teraz:b.start,aktywnosci:[b]}
 for(const q of [{aktywnosci:[b,b]},{teraz:'2026-02-29T00:00Z'},{teraz:'2026-01-01T00:00'},{zakresy:[{od:'2026-01-02',do:'2026-01-01'}]}])assert.throws(()=>policz({...p,...q}))
})
