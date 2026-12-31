// Pomiar końcowy doboru na zbiorach zamrożonych: słownik (dobor.mjs) i nauczone wagi (dobor-model.mjs). Zapisuje same sumy.
// Osobno liczy pytania bez zdań, które niezależni autorzy napisali identycznie jak w zbiorach roboczych (np. „dlaczego?”).
import {writeFileSync} from 'node:fs'
import {zmierz,czytajBank,dopuszczalne} from './pomiar-doboru.mjs'
import {ograniczNarzedzia,rozmiarDoboru} from '../dobor.mjs'
import {wybierzNarzedzia} from '../dobor-model.mjs'
import {bezZnakow} from '../cechy-doboru.mjs'
import {pliki} from './ucz-dobor.mjs'
import {PYTANIA_DOBORU} from './pytania-sb3.mjs'
import {PYTANIA_LAT} from './pytania-sb3-lata.mjs'
const dop=ok=>dopuszczalne({ok}),K=p=>new URL('./bank-sb4/'+p,import.meta.url),N=o=>bezZnakow(o.t).replace(/[^a-z0-9]+/g,' ').trim(),rob=new Set(pliki().flatMap(p=>czytajBank(K(p))).map(N)),bez=({chybione,...r})=>r,w={}
for(const n of [1,2]){const b=czytajBank(K('zamrozony-'+n+'.jsonl')),nowe=b.filter(o=>!rob.has(N(o)));w['zamrozony-'+n]={model:bez(zmierz(b,wybierzNarzedzia,rozmiarDoboru)),slownik:bez(zmierz(b,ograniczNarzedzia,rozmiarDoboru)),bezWspolnychZdan:zmierz(nowe,wybierzNarzedzia,rozmiarDoboru).suma}}
// Próba na innym autorze: dwa dawne zestawy (81 pytań), napisane przed tym bankiem i nieużyte do uczenia. Pokazują, ile daje mechanizm poza stylem autorów banku.
// Starszy zestaw powstał przed narzędziami lata_*, więc część jego oznaczeń jest dziś dyskusyjna; liczy się go bez poprawiania oznaczeń.
const T={wpisy:[{id:'o1',funkcja:'tempo',wazne:true,zakres:'pytanie'}]},Z={model:true,sport:true,zdrowie:true}
export const dawne=l=>{const g=f=>l.filter(([t,ok,trwa])=>{const d=f(t,{zgody:Z,rejestr:trwa?T:null}),z=dop([ok].flat()),n=d.tryb==='katalog'?'(katalog)':d.narzedzia[0].name;return z.has(n)}).length,p=f=>l.filter(([t,ok,trwa])=>{const d=f(t,{zgody:Z,rejestr:trwa?T:null}),z=dop([ok].flat());return d.tryb==='katalog'?z.has('(katalog)'):d.narzedzia.some(x=>z.has(x.name))}).length
  return {pytan:l.length,model:{pierwszy:g(wybierzNarzedzia),wPakiecie:p(wybierzNarzedzia)},slownik:{pierwszy:g(ograniczNarzedzia),wPakiecie:p(ograniczNarzedzia)}}}
w.dawneZestawy={'pytania-sb3':dawne(PYTANIA_DOBORU),'pytania-sb3-lata':dawne(PYTANIA_LAT)}
writeFileSync(K('pomiar-koncowy.json'),JSON.stringify(w,null,1)+'\n')
for(const [k,v] of Object.entries(w).slice(0,2)){console.log(k,JSON.stringify(v.model.suma));console.log('  bez wspólnych',JSON.stringify(v.bezWspolnychZdan));for(const g of ['styl','kat'])console.log('  ',JSON.stringify(Object.fromEntries(Object.entries(v.model[g]).map(([a,b])=>[a,b.pierwszy+' ('+b.pytan+')']))));console.log('  niepełne',JSON.stringify(v.model.niepelne))}
console.log(JSON.stringify(w.dawneZestawy))
