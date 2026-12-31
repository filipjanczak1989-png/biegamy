// Pomiar końcowy doboru na zbiorach zamrożonych: słownik (dobor.mjs) i nauczone wagi (dobor-model.mjs). Zapisuje same sumy.
// Osobno liczy pytania bez zdań, które niezależni autorzy napisali identycznie jak w zbiorach roboczych (np. „dlaczego?”).
import {writeFileSync} from 'node:fs'
import {zmierz,czytajBank} from './pomiar-doboru.mjs'
import {ograniczNarzedzia,rozmiarDoboru} from '../dobor.mjs'
import {wybierzNarzedzia} from '../dobor-model.mjs'
import {bezZnakow} from '../cechy-doboru.mjs'
import {pliki} from './ucz-dobor.mjs'
const K=p=>new URL('./bank-sb4/'+p,import.meta.url),N=o=>bezZnakow(o.t).replace(/[^a-z0-9]+/g,' ').trim(),rob=new Set(pliki().flatMap(p=>czytajBank(K(p))).map(N)),bez=({chybione,...r})=>r,w={}
for(const n of [1,2]){const b=czytajBank(K('zamrozony-'+n+'.jsonl')),nowe=b.filter(o=>!rob.has(N(o)));w['zamrozony-'+n]={model:bez(zmierz(b,wybierzNarzedzia,rozmiarDoboru)),slownik:bez(zmierz(b,ograniczNarzedzia,rozmiarDoboru)),bezWspolnychZdan:zmierz(nowe,wybierzNarzedzia,rozmiarDoboru).suma}}
writeFileSync(K('pomiar-koncowy.json'),JSON.stringify(w,null,1)+'\n')
for(const [k,v] of Object.entries(w)){console.log(k,JSON.stringify(v.model.suma));console.log('  bez wspólnych',JSON.stringify(v.bezWspolnychZdan));for(const g of ['styl','kat'])console.log('  ',JSON.stringify(Object.fromEntries(Object.entries(v.model[g]).map(([a,b])=>[a,b.pierwszy+' ('+b.pytan+')']))));console.log('  niepełne',JSON.stringify(v.model.niepelne))}
