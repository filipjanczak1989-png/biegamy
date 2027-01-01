// Prywatny zestaw próśb o ciszę, koniec i wyłączenie: BEFORE (dusza/granice.mjs) i AFTER (obok/wola.mjs).   node obok/pomiar-woli.mjs <plik> [--pozycje]
import {readFileSync} from 'node:fs'
import {granica} from '../dusza/granice.mjs'
import {wola} from './wola.mjs'
const l=JSON.parse(readFileSync(process.argv[2],'utf8')),W=['cisza','koniec','wylacz'],przed=t=>{const c=granica(t)?.co;return W.includes(c)?c:null},po=t=>przed(t)==='wylacz'?'wylacz':wola(t)??przed(t)
for(const [n,f] of [['BEFORE',przed],['AFTER',po]]){const t={};for(const x of l){(t[x.klasa]??={})[f(x.t)??'rozmowa']=((t[x.klasa]??{})[f(x.t)??'rozmowa']??0)+1}console.log(n,JSON.stringify(t))}
if(process.argv[3])for(const x of l){const w=po(x.t)??'zwykla';if(w!==x.klasa)console.log(x.id,x.klasa,'→',w,'|',x.t)}
