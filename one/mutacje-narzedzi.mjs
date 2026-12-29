import './bramka-mutacji.mjs'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {przebieg,usterka} from './genesis/przebieg.mjs'
import {samWzorce} from './wzorce-usterek.mjs'

// Celowe usterki w kalendarzu okresu, wspólnej zmianie wielu treningów, teczce, sprzęcie, starcie, sile, eksporcie i filtrach zespołu.
// Uruchamiać w osobnej kopii katalogu, bo sterownik na chwilę zmienia pliki.
const O='operacje-planu.test.mjs',T='teczka.test.mjs',N='narzedzia-sportowca.test.mjs'
const lista=[
  ["operacje-planu.mjs","wymagaj(podpis===podpisz(tresci,r)&&r.zapisy.length,409)","wymagaj(r.zapisy.length,409)",O],
  ["operacje-planu.mjs","if(z.stoi(x)){pomin(","if(false){pomin(",O],
  ["operacje-planu.mjs","if(kolizjaDnia(po,w))return 'zajęty dzień'","",O],
  ["operacje-planu.mjs","if(!v.aktualna||z.stoi(v)","if(z.stoi(v)",O],
  ["operacje-planu.mjs","dawne:trener?[]:dawne(p,s)","dawne:dawne(p,s)",O],
  ["teczka.mjs","filter(w=>!trener||w.odbiorca===dla)","filter(()=>true)",T],
  ["teczka.mjs","      wymagaj((byl?.wersja??0)===q.wersja,409)\n","",T],
  ["teczka.mjs","if(!byl&&['szczegoly','link'].includes(q.rodzaj))wymagaj(plan.strona(p,s).wpisy.some(w=>w.dostawca+'/'+w.id===q.id),404)","",T],
  ["sprzet.mjs","    if(k.length===1)wynik.push(k[0])","    if(k.length)wynik.push(k[0])",T],
  ["sprzet.mjs","    if(w.metry==null)o.bezDystansu++\n","",T],
  ["sprzet.mjs","x.poczatek+x.korekta+o.metry","x.poczatek+o.metry",T],
  ["teczka.mjs","        wymagaj(a.dzien===b.dzien&&a.grupa===b.grupa&&(a.grupa==='bieg'||a.rodzaj===b.rodzaj))\n","",T],
  ["teczka.mjs","        wymagaj(!inne.some(x=>x.id===q.dane.do||JSON.parse(x.dane).do===q.id),409)\n","",T],
  ["teczka.mjs","od<koniec?t>=od&&t<koniec:t>=od||t<koniec","t>=od&&t<koniec",T],
  ["wykonanie.mjs","for(const c of l){mapa.set(c.id,razem);usuniete.add(c.id)}","for(const c of l)mapa.set(c.id,razem)",T],
  ["wykonanie.mjs","czas:wszystkie.reduce((a,x)=>a+x.czas,0)","czas:w.czas",T],
  ["wyscig.mjs","roznica:cel&&wynik?wynik-cel:null","roznica:(wynik??0)-(cel??0)",N],
  ["silownia.mjs","powt>=1&&powt<=10?","powt>=1?",N],
  ["silownia.mjs","s.every(x=>x[3]!==null&&x[3]>=(plan.rir??0)+1)","s.every(()=>true)",N],
  ["eksport.mjs","/^[=+\\-@\\t\\r]/.test(w)?","false?",N],
  ["eksport.mjs","  if(w==null)return ''\n","  if(w==null)return '0'\n",N],
  ["wykonanie.mjs","(!!j.metry&&!czasPlanu(j)||","(!!j.metry||",N],
  ["wykonanie.mjs","sekundy:c.metry?null:procent(w.czas,c.sekundy)}","sekundy:procent(w.czas,c.sekundy)}",N],
  ["zespol-trenera.mjs","(!filtr.includes('ulubieni')||wGrupie(a,ULUBIENI))&&","",N],
  ["zespol-trenera.mjs","slowa.every(w=>bezOgonkow(a.nazwa+","slowa.every(w=>(a.nazwa+",N],
  ["zespol-trenera.mjs","    if(PORZADKI[sortuj])wybrane.sort(","    if(false)wybrane.sort(",N],
  ["zespol-trenera.mjs","Object.hasOwn(PORZADKI,sortuj)&&","",N]
]
samWzorce(lista.map(([plik,z])=>[new URL(plik,import.meta.url),z]))
const testy=[O,T,N],adresTestu=n=>fileURLToPath(new URL(n,import.meta.url))
for(const [plik,z] of lista)if(readFileSync(new URL(plik,import.meta.url),'utf8').split(z).length!==2)throw Error('Wzorzec mutacji niejednoznaczny: '+plik+' '+z.slice(0,60))
for(const n of testy){const w=await przebieg([adresTestu(n)]);if(!w.czysty)throw Error('Test nie przechodzi na kodzie bez mutacji: '+n+' '+JSON.stringify(w.powod))}
let przezyly=0
for(const [plik,z,na,najpierw] of lista){
  const adres=new URL(plik,import.meta.url),oryginal=readFileSync(adres,'utf8')
  const w=await usterka(adres,oryginal,oryginal.replace(z,()=>na),[najpierw,...testy.filter(x=>x!==najpierw)].map(n=>()=>przebieg([adresTestu(n)])))
  if(!w.wykryta)przezyly++
  console.log(w.opis,plik,z.slice(0,80).replace(/\n/g,' '))
}
console.log(przezyly?'Niewykryte mutacje: '+przezyly:'Wykryto wszystkie '+lista.length)
process.exitCode=przezyly?1:0
