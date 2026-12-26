import test from 'node:test'
import {scena} from './scena.mjs'
process.env.BM_WIESLAW_WARSZTAT='1'
test('One • środa, 23 grudnia 2026 • dane syntetyczne',async t=>{
 const {x}=await scena(t,true)
 console.log(x.s.adres()+'/')
 console.log('Wybierz Maratończyk → Porozmawiaj. Ctrl+C kończy próbę.')
 await new Promise(resolve=>process.once('SIGINT',resolve))
})
