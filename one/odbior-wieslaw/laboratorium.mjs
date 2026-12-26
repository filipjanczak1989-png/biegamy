import test from 'node:test'
import {scena} from './scena.mjs'
test('One • środa, 23 grudnia 2026 • dane syntetyczne',async t=>{
 const {x}=await scena(t)
 console.log(x.s.adres()+'/')
 console.log('Wybierz Zawodnik 02 → Porozmawiaj. Ctrl+C kończy próbę.')
 await new Promise(resolve=>process.once('SIGINT',resolve))
})
