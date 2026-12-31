// Uczenie wag doboru narzędzi na zbiorach roboczych (odbior/bank-sb4/robocza-*.jsonl). Zbiorów zamrożonych skrypt nie czyta. Wynik jest powtarzalny co do bajtu.
//   node odbior/ucz-dobor.mjs            sprawdzian „na nieznanym autorze”: uczy na pozostałych zbiorach, mierzy na pominiętym
//   node odbior/ucz-dobor.mjs --zapisz   uczy na wszystkich zbiorach roboczych i zapisuje wagi-doboru.json
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {cechy} from '../cechy-doboru.mjs'
import {czytajBank,dopuszczalne} from './pomiar-doboru.mjs'
import {katalogNarzedzi} from '../dobor.mjs'
const KAT=new URL('./bank-sb4/',import.meta.url)
export const pliki=()=>readdirSync(KAT).filter(p=>/^robocza-\d+\.jsonl$/.test(p)).sort()
export const NAZWY=[...katalogNarzedzi({zgody:{model:true,sport:true,zdrowie:true}}).map(n=>n.name),'(katalog)']
export const USTAWIENIA={ep:30,lr:3,l2:2e-4}
const C=NAZWY.length
export function ucz(dane,{ep,lr,l2}=USTAWIENIA){
  const X=dane.map(o=>cechy(o.t,{poprzednie:o.poprz})),ile=new Map,nr=new Map;for(const x of X)for(const [k] of x)ile.set(k,(ile.get(k)??0)+1)
  for(const [k,v] of ile)if(v>1)nr.set(k,nr.size)                       // cecha widziana raz niczego nie uogólnia
  const W=new Float64Array(nr.size*C),x=X.map(l=>l.filter(([k])=>nr.has(k)).map(([k,v])=>[nr.get(k),v])),y=dane.map(o=>{const t=new Float64Array(C),d=[...dopuszczalne(o)];for(const n of d)t[NAZWY.indexOf(n)]=1/d.length;return t})
  let r=1;const los=()=>{r^=r<<13;r^=r>>>17;r^=r<<5;return (r>>>0)/2**32},kol=x.map((_,i)=>i)
  for(let e=0;e<ep;e++){
    for(let i=kol.length-1;i;i--){const j=Math.floor(los()*(i+1));[kol[i],kol[j]]=[kol[j],kol[i]]}
    const h=lr*(1-e/ep)
    for(const i of kol){const s=new Float64Array(C);for(const [k,v] of x[i])for(let c=0;c<C;c++)s[c]+=v*W[k*C+c]
      const m=Math.max(...s);let z=0;for(let c=0;c<C;c++){s[c]=Math.exp(s[c]-m);z+=s[c]}for(let c=0;c<C;c++)s[c]=s[c]/z-y[i][c]
      for(const [k,v] of x[i])for(let c=0;c<C;c++)W[k*C+c]-=h*(v*s[c]+l2*W[k*C+c])}
  }
  return {nr,W}
}
export function rzadkie({nr,W},prog=20){const o={};for(const k of [...nr.keys()].sort()){const i=nr.get(k),l=[];for(let c=0;c<C;c++){const w=Math.round(W[i*C+c]*100);if(Math.abs(w)>=prog)l.push(c,w)}if(l.length)o[k]=l}return o}
const kolejnosc=(cechyW,o)=>{const s=new Float64Array(C);for(const [k,v] of cechy(o.t,{poprzednie:o.poprz})){const w=cechyW[k];if(w)for(let i=0;i<w.length;i+=2)s[w[i]]+=v*w[i+1]/100}return [...s.keys()].filter(c=>o.poprz||!/^rozmowa_(na_|co_gdyby|popraw|do_celu)|^kalkulator_dopowiedz$/.test(NAZWY[c])).sort((a,b)=>s[b]-s[a]).map(c=>NAZWY[c])}
export function sprawdzian(ust=USTAWIENIA,prog=20){
  const b=pliki().map(p=>czytajBank(new URL(p,KAT))),w=b.map((t,i)=>{const m=rzadkie(ucz(b.filter((_,j)=>j!==i).flat(),ust),prog),r=t.map(o=>({o,k:kolejnosc(m,o),ok:dopuszczalne(o)}));return {plik:pliki()[i],pytan:t.length,pierwszy:r.filter(x=>x.ok.has(x.k[0])).length,piec:r.filter(x=>x.k.slice(0,5).some(n=>x.ok.has(n))).length,zle:r.filter(x=>!x.ok.has(x.k[0]))}})
  return w
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.includes('--zapisz')){
    const dane=pliki().flatMap(p=>czytajBank(new URL(p,KAT))),w={opis:'Wagi doboru narzędzi. Plik generuje odbior/ucz-dobor.mjs --zapisz; nie edytować ręcznie.',uczoneNa:{pytan:dane.length,zbiory:Object.fromEntries(pliki().map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,KAT))).digest('hex').slice(0,16)]))},ustawienia:USTAWIENIA,narzedzia:NAZWY,cechy:rzadkie(ucz(dane))}
    const t=JSON.stringify(w)+'\n';writeFileSync(new URL('../wagi-doboru.json',import.meta.url),t);console.log('cech',Object.keys(w.cechy).length,'bajtów',t.length)
  }else{
    const ust={...USTAWIENIA,...JSON.parse(process.argv.find(x=>x.startsWith('{'))??'{}')},w=sprawdzian(ust,+(process.argv.find(x=>x.startsWith('--prog='))?.slice(7)??20)),S=f=>w.reduce((n,x)=>n+x[f],0),P=(a,b)=>(100*a/b).toFixed(1)
    console.log(JSON.stringify(ust),w.map(x=>P(x.pierwszy,x.pytan)).join(' '),'razem',P(S('pierwszy'),S('pytan')),'w piątce',P(S('piec'),S('pytan')))
    const co=+(process.argv.find(x=>x.startsWith('--lista='))?.slice(8)??0);if(co)for(const [i,x] of w.flatMap(x=>x.zle).entries())if(i%co===0)console.log([x.o.t,x.o.poprz??'-',x.o.ok.join('|'),x.k.slice(0,3).join('|')].join('  ¦  '))
  }
}
