import {miasto} from './laboratorium.mjs'
import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {definicje} from '../heritage/reguly.mjs'
test('Migawka do lokalnej oceny wizualnej',async t=>{
 const {s,ja}=await miasto(t)
 const {historia,spelnione,maksimum,katalog}=await s.her(ja,{typ:'sport'})
 const {ulica,udzial,wklad}=await s.her(ja,{typ:'akcje'})
 writeFileSync(process.argv[2],JSON.stringify({sport:{historia,spelnione,maksimum,katalog},ulica,udzial:{nazwa:udzial.nazwa},wklad:{metry:wklad.metry},definicje}))
})
