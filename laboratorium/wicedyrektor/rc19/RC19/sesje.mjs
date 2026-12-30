import test from 'node:test'
import {swiat} from '../RC19-src/one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../RC19-src/one/genesis/genesis.mjs'
import {writeFileSync as save} from 'node:fs'
const ids=['ania','ela',...Array.from({length:48},(_,i)=>'zaw'+(i+2))],T='piotr',org='bm',scope=['plan','treningi','odczucia','bol']
const day=n=>new Date(Date.UTC(2026,9,5+n)).toISOString().slice(0,10),ms=(d,h=18)=>Date.UTC(2026,9,5+d,h),key=n=>n.toString(16).padStart(32,'0')
import assert from 'node:assert/strict'
for(const [i,delay] of [7,8,9].entries())test('strony '+delay,async t=>{
 const x=await swiat(t,{teraz:ms(i),zakresy:scope,srodowisko:{beta:'Zamknięta Beta'}})
 for(let konto of ids.slice(2)){const g=x.g;g.utworzKonto(SYSTEM,{id:konto,nazwa:'Zawodnik '+konto});g.nadajRole('ewa',{org,konto,rola:'zawodnik'});g.polaczZTrenerem('ewa',{org,zawodnik:konto,trener:T});g.udzielZgody(konto,{org,odbiorca:T,zakresy:scope,tekst:'proba-zgody'})}
const c=await x.wejdz(T,'trener')
const page=(strona,uklad=null)=>x.s.ok('panelTrenera',{strona,uklad},c)
const first=await page(0),last='zaw9'
const start=first.osoby.map(o=>o.id)
const searches=[],second=await x.wejdz(T,'trener')
for(let n=10;n<10+delay;n++){
 const p=await x.s.ok('panelTrenera',{szukaj:'Zawodnik '+n},second)
 searches.push(p.osoby.map(o=>o.id))
}
x.czas(ms(i)+60000)
await x.s.ok('zapiszBol',{id:key(555),wersja:0,dzien:day(i),miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true},await x.wejdz(last))
let u=first.uklad,seq=[...start],pages=[]
for(let j=1;j<first.stron;j++){let p=await page(j,u);pages.push({page:p.strona,same:p.uklad===u,ids:p.osoby.map(o=>o.id)});seq.push(...pages.at(-1).ids);u=p.uklad}
let fresh=await page(0)
let r={seconds:60,searches,last,start,pages,fresh:fresh.osoby[0].id,total:seq.length,unique:new Set(seq).size,missing:ids.filter(x=>!seq.includes(x)),duplicate:seq.filter((x,j)=>seq.indexOf(x)!==j)}
save('sesje-'+delay+'.json',JSON.stringify(r,null,2))
console.log(delay,last,r.fresh,r.total,r.unique,r.missing,r.duplicate)
assert.equal(last,r.fresh);assert.deepEqual(seq.sort(),[...ids].sort())
})
