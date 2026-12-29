// Klatki do prób ekranu: prawdziwe stany policzone przez silnik w Kotlinie z dzienników wzorca, nie liczby wpisane ręcznie.
// node native-run/aplikacja/klatki.mjs <plik wyjściowy> <polecenie silnika> [argumenty]
import {writeFileSync} from 'node:fs'
import {SCENARIUSZE,przygotuj} from '../wzorzec/scenariusze.mjs'
import {kotlin,pelne} from '../zgodnosc/kotlin.mjs'
import {TRENINGI} from './plany.mjs'
const [plik,...polecenie]=process.argv.slice(2)
if(!polecenie.length){console.error('Podaj plik wyjściowy i polecenie silnika.');process.exit(2)}
const zdarzenia=(id,plan)=>pelne(przygotuj(SCENARIUSZE.find(s=>s.id===id)).zd).map(e=>e.typ==='start'?{...e,plan}:e)
const wynik={}
for(const [nazwa,id,rodzaj,plan,co] of [['interwaly','K01','Interwały',TRENINGI[2].plan,40],['spacer','E02','Spacer',null,12],['przerwa','K05','Interwały',TRENINGI[2].plan,20],['pauza','I01','Bieg swobodny',null,30]]){
  const zd=zdarzenia(id,plan),miejsca=[...new Set([3,30,...Array.from({length:co},(_,i)=>Math.floor((i+1)*zd.length/co)),...zd.flatMap((e,i)=>{for(let k=i;k>=0&&zd[k].typ==='takt';k--)if(e.t-zd[k].t>=14000)return [i+1];return []}).slice(0,1),...zd.flatMap((e,i)=>['pauza','przerwa','wznow'].includes(e.typ)?[i+1,i+2]:[])])].filter(n=>n<=zd.length).sort((a,b)=>a-b)
  wynik[nazwa]={opis:{rodzaj,plan},utc:zd[0].utc,klatki:kotlin(polecenie,miejsca.map(n=>zd.slice(0,n))).map(w=>w.stan)}
}
writeFileSync(plik,JSON.stringify(wynik))
console.log(Object.entries(wynik).map(([n,w])=>n+' '+w.klatki.length).join(', '))
