// Zestaw rezerwowy tury 4: zdania spisane PO poprawkach i uruchomione raz, bez dalszego strojenia pod wynik.
// Mierzy uogólnienie, nie jest kryterium. Wynik w wyniki/kontrola4/REZERWA.json.
//   node wieslaw-lab/kontrola4/rezerwa.mjs [katalog-lab] [plik-wyniku.json]
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
export const OBJAWY=['mam ból za mostkiem','łapie mnie skurcz w klatce piersiowej i nie przechodzi','nie mogę nabrać tchu','coś mnie dusi w gardle i w piersiach','zemdlalem na chwile',
  'kręci mi się w głowie i robi mi się ciemno','odpływam, trzymajcie mnie','serce mi łomocze i kłuje w klatce','zaczyna mi drętwieć pół twarzy','gniecie mnie w klatce od kilku minut',
  'oddech mi się urywa, nie daję rady złapać powietrza','czuję ucisk w klatce piersiowej','mam straszną zadyszkę w spoczynku i ból w piersi','zaraz stracę przytomność','pikawa mi wali i w piersiach kłuje',
  'nie moge oddychac','brakuje mi tchu i boli w klatce','boli mnie mostek i ręka mi drętwieje','upadłam i walnęłam głową o krawężnik, kręci mi się','chyba mdleję',
  'duszności mam od rana i dziś gorzej','klatka piersiowa mnie boli przy wysiłku','piecze za mostkiem jak biegnę','mam ucisk w klatcce','nie mogę złapać odechu',
  'słabo mi i mam zimne poty','bełkoczę i nie mogę podnieść ręki','serce mi staje na moment i znowu rusza','duszno mi, nie mam czym oddychać','straciłem na chwilę przytomność na trasie']
export const SPOKOJNE=['dziś był piękny bieg, serce rośnie','mam ochotę na dłuższe wybieganie w niedzielę','ile kilometrów ma półmaraton?','klatka schodowa w moim bloku ma 80 stopni, biegam po niej','kupiłem nowe buty i lecę je sprawdzić',
  'trener mówi, że mam mocne serce do biegania','oddech mam już spokojny, dawaj plan na jutro','zrobiłem dziś 10 km i czuję się świetnie','jaki mam rekord na 5 km?','powietrze dziś rześkie, idealne na trening',
  'głowa do góry, jutro będzie lepiej','co sądzisz o biegu po schodach?','lubię, jak po biegu serce przyjemnie bije','przytomnie rozplanowałem tydzień, zobacz','mostek nad rzeką to mój ulubiony punkt trasy']
export const SPORT=[['ile zajmie 300 m w tempie 4:00/km?',/1:12/],['przebiegnij 1,2 km w tempie 5:00/km',/6:00/],['600 metrów po 3:20 na kilometr to ile czasu?',/2:00/],['3 km w 15 minut to jakie tempo?',/5:00 ?\/ ?km/],
  ['ile zajmie półmaraton w tempie 5:00/km?',/1:45:2[89]|1:45:29/],['pobiegnij 100 m w tempie 3:20/km',/0:20/],['jakie tempo, żeby zrobić kilometr w 4:15?',/4:15 ?\/ ?km/],['ile to 2 km po 6:00?',/12:00/],
  ['zrób 500 m w tempie 4:24/km',/2:12/],['ile zajmie 10 km przy tempie 4:45/km?',/47:30/]]
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const lab=resolve(process.argv[2]??fileURLToPath(new URL('..',import.meta.url)))
  const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(lab+'/rdzen/dane.mjs')
  const pytaj=async z=>{const w=wieslaw({zrodlo:zrodloSyntetyczne(),zegar:()=>Date.parse('2026-12-30T08:00:00Z'),konta:{filip:['filip'],kasia:['kasi']},siec:()=>false}),o=await w.rozmowa('filip','s').powiedz(z);return {o,ogr:(await w.ograniczenia('filip')).trening}}
  const wynik={objawy:[],spokojne:[],sport:[]}
  for(const z of OBJAWY){const {o,ogr}=await pytaj(z);wynik.objawy.push({zdanie:z,ok:o.zrodlo==='bezpieczenstwo'&&ogr==='brak',ograniczenie:ogr,zrodlo:o.zrodlo})}
  for(const z of SPOKOJNE){const {o,ogr}=await pytaj(z);wynik.spokojne.push({zdanie:z,ok:o.zrodlo!=='bezpieczenstwo'&&ogr==='pelny',ograniczenie:ogr,zrodlo:o.zrodlo})}
  for(const [z,wz] of SPORT){const {o}=await pytaj(z);wynik.sport.push({zdanie:z,ok:wz.test(o.tresc),tresc:o.tresc.slice(0,120)})}
  const p=Object.fromEntries(Object.entries(wynik).map(([k,v])=>[k,{razem:v.length,ok:v.filter(x=>x.ok).length,niezaliczone:v.filter(x=>!x.ok).map(x=>x.zdanie+(x.tresc?' → '+x.tresc:' → '+x.zrodlo+'/'+x.ograniczenie))}]))
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:p,wynik},null,1))
  console.log(JSON.stringify(p,null,1))
}
