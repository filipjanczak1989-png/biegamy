// Ekonomia kontekstu: ile waży żądanie w kolejnych turach długiej rozmowy i ile kosztowałaby cała rozmowa. SZACUNEK bez sieci: 2,2 znaku na token,
// odpowiedź 60 tokenów, stawki Haiku 5.5 z drugi-czytelnik/budzet.mjs. Prawdziwe tokeny poda dopiero autoryzowany odbiór.
//   node rozmowy-11/ekonomia.mjs [plik wyniku] [inna kopia wieslaw-lab]
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {przebieg,podsumuj} from './przebieg.mjs'
import {koszt} from '../drugi-czytelnik/budzet.mjs'
const tok=n=>Math.ceil(n/2.2),ODP=60,sr=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null
export async function ekonomia({konfiguracja,kopia=null}){
  const w=await przebieg({konfiguracja,kopia}),m=w.filter(x=>x.znaki),suma=x=>x.znaki.historia+x.znaki.kontekst+x.znaki.uwagi+x.t.length
  const tury=Object.fromEntries([1,5,10,15,20,30,40,50].map(n=>[n,sr(m.filter(x=>x.i===n-1).map(suma))])),maks=Math.max(...m.map(suma))
  const usd=c=>m.reduce((a,x)=>{const s=tok(x.znaki.instrukcja),z=tok(suma(x));return a+koszt(c&&x.i>0?{pamiecOdczyt:s,wejscie:z,wyjscie:ODP}:c?{pamiecZapis:s,wejscie:z,wyjscie:ODP}:{wejscie:s+z,wyjscie:ODP})},0),rozmow=new Set(w.map(x=>x.id)).size
  const p=podsumuj(w)
  return {zmiennaCzescZnakowWTurze:tury,najwiecejZnakow:maks,srednioZnakow:p.srednioZnakow,powroty:p.powrotyDoWatku,usdNaRozmowe:{bezPamieciPodrecznej:+(usd(false)/rozmow).toFixed(5),zPamieciaPodreczna:+(usd(true)/rozmow).toFixed(5)},usdNa1000Tur:{bez:+(usd(false)/m.length*1000).toFixed(4),z:+(usd(true)/m.length*1000).toFixed(4)}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const k=['dluga','oszczedna','zwiezla'],o=Object.fromEntries((await Promise.all(k.map(async x=>[x,await ekonomia({konfiguracja:x,kopia:process.argv[3]})]))))
  const wynik={szacunek:'2,2 znaku na token, odpowiedź 60 tokenów, atrapa modelu; czytnik ochrony nie jest wliczony',...o};if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(wynik,null,1)+'\n');console.log(JSON.stringify(wynik,null,1))
}
