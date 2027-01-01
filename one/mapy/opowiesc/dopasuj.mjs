import {odleglosc} from '../../przebieg.mjs'
// Porównanie uporządkowanych próbek. Bez zwracania lokalizacji do konsumenta.
export function dopasuj(a,b){
 if(!a.p.p.slad||!b.p.p.slad||a.brak.size||b.brak.size||!a.p.porownywalna||!b.p.porownywalna)return {stan:'brak wiarygodnego GPS'}
 const profil=x=>{
  let d=0
  const l=x.l,s=[0]
  for(let i=1;i<l.length;i++)s.push(d+=odleglosc(l[i-1],l[i]))
  if(d<100)return []
  let j=0
  return Array.from({length:201},(_,i)=>{while(j<l.length-1&&s[j]<d*i/200)j++;return l[j]})
 }
 const A=profil(a),B=profil(b)
 if(!A.length||!B.length)return {stan:'za krótki ślad'}
 let best={zgodne:-1}
 for(const kierunek of [1,-1])for(let offset=-40;offset<=40;offset++){
  let zgodne=0,par=0
  for(let i=0;i<A.length;i++){
   const j=(kierunek===1?i:200-i)+offset
   if(!B[j])continue
   par++
   if(odleglosc(A[i],B[j])<=35)zgodne++
  }
  if(zgodne>best.zgodne)best={zgodne,par,kierunek,offset}
 }
 return {...best,wszystkie:201,stan:best.zgodne>=185?'silne podobieństwo':best.zgodne>=135?'częściowe podobieństwo':'brak dopasowania'}
}
