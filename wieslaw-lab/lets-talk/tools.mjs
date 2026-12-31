import {daneOTempie} from '../../one/kontrakt-wieslawa.mjs'
import {poniedzialek,przesun} from '../rdzen/czas.mjs'
import {dostep} from '../rdzen/dane.mjs'
const future=['splits','load','recovery','intervals','presentation','studio','mirror','world']
export function tools(source,account,ports={}){
 const read=dostep(source,account),pierwszy=read.dzis
 const row=({data,metry,czas,ruch})=>({data,metry,czas,ruch})
 const recent=(today=dzis())=>read.treningi({od:przesun(today,-59),do:today})
 // Dzień czytany przy każdym odczycie: pokój prawdziwej osoby żyje dłużej niż dobę.
 const dzis=()=>source.dzis??pierwszy
 const local={
   day:()=>read.plan({od:dzis(),do:dzis()}).map(row),
   week:(mon=poniedzialek(dzis()))=>read.plan({od:mon,do:przesun(mon,6)}).map(row),
   recent:()=>recent().slice(-5).map(row),
   races:()=>read.zawody().map(row),records:()=>read.rekordy().map(row),
   pace:()=>daneOTempie({dzis:dzis(),wpisy:recent().map(t=>({...row(t),dzien:t.data,grupa:t.grupa}))}).okresy
 }
 return name=>{
   const revision=read.wersja()
   if(Object.hasOwn(local,name))return {source:name==='pace'?'One ESC v3':'One • dane próbne',name,revision,data:local[name]()}
   if(future.includes(name)&&typeof ports[name]==='function'){
     const result=ports[name]({revision,today:dzis()})
     if(result?.source&&result.data!=null)return {name,revision,source:result.source,data:result.data}
   }
   return {name,unavailable:true}
 }
}
export function lookup(k){
 for(const [pattern,name] of [[/miedzyczas/,'splits'],[/obciazen/,'load'],[/regenerac/,'recovery'],[/wykonan.*interwal|analiz.*interwal/,'intervals'],[/prezentac|ostatni rok|ostatniego roku/,'presentation'],[/\bworld\b/,'world'],[/lustro/,'mirror'],[/\bstudio\b/,'studio'],[/porownaj okres|tempo.*30 dni/,'pace']]){
   if(pattern.test(k))return name
 }
}
