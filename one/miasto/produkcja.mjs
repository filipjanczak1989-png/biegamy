// Poza serwerem. Wewnętrzny materiał do oceny zawiera też ukryte stemple.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {definicje} from '../heritage/reguly.mjs'
import {medal,stempel,metale,seria,rzadkosc} from './medal.mjs'
const cel=process.argv[2]
if(!cel)throw Error('Podaj katalog wyjściowy do prywatnego odbioru')
const koncepcje=[
 ['miasto','Miasto Dobra'],['swiat','World'],['flaga','Wyzwanie specjalne'],
 ['szczyt','Studio · siła'],['serce','Wspólna inicjatywa'],['seria','Regularność z odpoczynkiem']
].map(([id,name],i)=>({id,name,poziom:[3,4,6,5,2,1][i],koncepcja:true}))
const wybrane=['pierwsza_5tka','dwucyfrowy','half_marathon','maratonczyk','dystans_1000','pb_run','streak_7'].map(id=>definicje.find(b=>b.id===id)).concat(koncepcje.slice(0,3))
for(const styl of ['A','B','C','rewers']){
 const sciezka=join(cel,styl)
 mkdirSync(sciezka,{recursive:true})
 for(const b of (styl==='A'||styl==='B'?wybrane:[...definicje,...koncepcje])){
  if(!/^[a-z0-9_]+$/.test(b.id))throw Error('Niewłaściwe ID')
  writeFileSync(join(sciezka,b.id+'.svg'),medal(b,styl==='rewers'?'C':styl,styl==='rewers'))
 }
}
const katalog=[...definicje,...koncepcje].map(b=>({
 id:b.id,nazwa:b.name,ukryta:!!b.hidden,warunek:b.desc,regula:b.regula||'koncepcja',
 grupa:seria(b),rzadkosc:rzadkosc(b),metal:metale[stempel(b).typ-1],stempel:stempel(b).nr
}))
writeFileSync(join(cel,'spis.json'),JSON.stringify({katalog,porownanie:wybrane.map(b=>b.id)},null,2))
