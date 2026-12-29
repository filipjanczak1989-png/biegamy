// Niezależny wzorzec testowy. Bez modułów One i bez wnioskowania o tożsamości biegu.
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const data=d=>{
 assert.match(d,/^\d{4}-\d\d-\d\d$/)
 assert.equal(new Date(d+'T00:00Z').toISOString().slice(0,10),d)
 return d
}
function przesun(d,n){
 const x=new Date(data(d)+'T00:00Z')
 x.setUTCDate(x.getUTCDate()+n)
 return x.toISOString().slice(0,10)
}
const chwila=t=>{
 assert.match(t,/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-]\d\d:\d\d)$/)
 data(t.slice(0,10));assert.ok(Number.isFinite(Date.parse(t)))
 return Date.parse(t)
}
const liczba=n=>{assert.ok(Number.isSafeInteger(n)&&n>=0);return n}
const klasy=new Map([['zawody','zawody'],['wpisany','zawody'],['trening','trening'],['odcinek','trening'],['bieżnia','bieżnia'],['world','world']])
// Nominalne dystanse w mm, dolna granica w pełnych metrach, górna +2%.
const dystanse=[100,200,400,800,1000,1500,1609.344,3000,5000,10000,15000,20000,21097.5,30000,42195,50000,80467.2,100000,160934.4].map(n=>Math.round(n*1000))
function rekordy(wyniki){
 const rekord=new Map()
 for(const w of wyniki){
  const mm=dystanse.find(n=>w.metry>=Math.trunc(n/1000)&&w.metry*100000<=n*102)
  if(!mm)continue
  const klasa=klasy.get(w.zrodlo),k=klasa+'/'+mm
  const r=rekord.get(k)
  if(!r||w.setne<r.setne)rekord.set(k,{klasa,metry:mm/1000,setne:w.setne,wyniki:[w]})
  else if(w.setne===r.setne)r.wyniki.push(w)
 }
 return [...rekord.values()]
}
export function policz({teraz,strefa='Europe/Warsaw',aktywnosci,wyniki=[],zakresy=[]}){
 const zegar=chwila(teraz)
 const format=new Intl.DateTimeFormat('sv-SE',{timeZone:strefa,year:'numeric',month:'2-digit',day:'2-digit'})
 const dzis=data(format.format(zegar)),wczoraj=przesun(dzis,-1)
 const pn=przesun(dzis,-((new Date(dzis).getUTCDay()+6)%7))
 const unikalne=(lista)=>{
  const ids=new Set()
  for(const w of lista){
   assert.ok(typeof w.id==='string'&&w.id.trim()&&!ids.has(w.id),'Brak lub powtórzenie ID')
   assert.ok(typeof w.zrodlo==='string'&&w.zrodlo.trim(),'Brak źródła')
   assert.ok(typeof w.aktywny==='boolean')
   ids.add(w.id)
  }
 }
 unikalne(aktywnosci);unikalne(wyniki)
 const sesje=aktywnosci.filter(w=>w.aktywny).map(w=>{
  assert.ok(typeof w.sport==='string'&&w.sport.trim())
  liczba(w.metry);liczba(w.sekundy)
  return {...w,dzien:format.format(chwila(w.start))}
 }).filter(w=>chwila(w.start)<=zegar)
 const starty=wyniki.filter(w=>w.aktywny).map(w=>{
  assert.ok(klasy.has(w.zrodlo)&&liczba(w.setne)>0&&liczba(w.metry)>0)
  return {...w,dzien:data(w.dzien)}
 }).filter(w=>w.dzien<=dzis)
 function zakres(od,doDnia){
  assert.ok(data(od)<=data(doDnia),'Odwrócony zakres')
  const zawiera=w=>w.dzien>=od&&w.dzien<=doDnia
  const wybrane=sesje.filter(zawiera),biegi=wybrane.filter(w=>w.sport==='bieg')
  const suma=(lista,k)=>liczba(lista.reduce((s,w)=>s+w[k],0))
  const wynik=lista=>({ile:lista.length,dni:new Set(lista.map(w=>w.dzien)).size,metry:suma(lista,'metry'),sekundy:suma(lista,'sekundy')})
  return {od,do:doDnia,bieg:wynik(biegi),wszystkie:wynik(wybrane),zrodla:wybrane.map(({id,zrodlo,dzien})=>({id,zrodlo,dzien})),rekordy:rekordy(starty.filter(zawiera))}
 }
 const okresy={dzisiaj:zakres(dzis,dzis),wczoraj:zakres(wczoraj,wczoraj),tydzien:zakres(pn,dzis),poprzedniTydzien:zakres(przesun(pn,-7),przesun(pn,-1))}
 for(const n of [7,14,30,90])okresy['dni'+n]=zakres(przesun(dzis,1-n),dzis)
 const dni=[dzis,...sesje.map(w=>w.dzien),...starty.map(w=>w.dzien)]
 for(const k of new Set(dni.flatMap(d=>[d.slice(0,4),d.slice(0,7)]))){
  const od=k+(k.length===4?'-01-01':'-01')
  const x=new Date(od)
  x.setUTCMonth(x.getUTCMonth()+(k.length===4?12:1))
  const koniec=przesun(x.toISOString().slice(0,10),-1)
  okresy[k]=zakres(od,koniec<dzis?koniec:dzis)
 }
 return {teraz,strefa,okresy,zakresy:zakresy.map(({od,do:k})=>zakres(od,k)),rekordy:rekordy(starty)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
 console.log(JSON.stringify(policz(JSON.parse(readFileSync(process.argv[2]??0,'utf8'))),null,2))
