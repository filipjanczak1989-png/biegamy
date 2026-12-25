// Obliczenia do startu: międzyczasy, strategia, punkty na trasie i raport po biegu. Bez bazy, zegara i ekranu. Opis: dokumenty/RACE-CENTER.md.
function wymagaj(ok,opis='Sprawdź dane startu.'){
  if(!ok)throw Object.assign(Error(opis),{kod:400})
}
export const DYSTANSE=[['800 m',800],['1500 m',1500],['3000 m',3000],['5 km',5000],['10 km',10000],['Półmaraton',21097],['Maraton',42195],['50 km',50000],['100 km',100000]]
export const GODZINOWE=[['6 h',6],['12 h',12],['24 h',24]]
export const STRATEGIE={rowno:{nazwa:'Równe tempo'},negatywny:{nazwa:'Druga połowa szybciej'},ostroznie:{nazwa:'Spokojny początek'},pozytywny:{nazwa:'Z zapasem na zwolnienie'}}
export const PRIORYTETY={A:'Najważniejszy start',B:'Ważny start',C:'Start treningowy'}
export const PUNKTOW=30
const calk=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b
const klucze=(q,...pola)=>Object.keys(q??{}).sort().join()===pola.sort().join()
const tekst=(t,max)=>typeof t==='string'&&t.trim()===t&&t.length<=max&&!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(t)

// Udział prędkości na ułamku dystansu x (0–1), zanim wynik zostanie dopasowany do celu. rozrzut to różnica między początkiem i końcem w procentach.
const profil=(strategia,rozrzut)=>{
  const r=rozrzut/100
  return {rowno:()=>1,negatywny:x=>1+r*(x-.5),pozytywny:x=>1-r*(x-.5),ostroznie:x=>x<.1?1-r:1}[strategia]
}
// Międzyczasy co krok. Suma zawsze daje dokładnie cel. Postoje i przewyższenia wchodzą tylko wtedy, gdy ktoś je podał.
// wGore: łączne metry w górę na odcinku liczą się jak dodatkowe metry po płaskim (10 m za metr w górę), rozłożone tam, gdzie je podano.
export function miedzyczasy({metry,cel,krok=1000,strategia='rowno',rozrzut=3,punkty=[]}){
  wymagaj(calk(metry,100,1000000)&&calk(cel,60,604800)&&calk(krok,100,100000)&&metry/krok<=1000&&Object.hasOwn(STRATEGIE,strategia)&&typeof rozrzut==='number'&&rozrzut>=0&&rozrzut<=20)
  const postoje=punkty.reduce((n,x)=>n+(x.postoj??0),0)
  wymagaj(postoje<cel,'Postoje są dłuższe niż cel.')
  const f=profil(strategia,rozrzut),granice=new Set([0,metry,...punkty.map(x=>x.metr)])
  for(let m=krok;m<metry;m+=krok)granice.add(m)
  const g=[...granice].sort((a,b)=>a-b),teren=(a,b)=>{
    let w=0,od=0
    for(const x of [...punkty].sort((a,b)=>a.metr-b.metr)){
      if(x.wGore&&x.metr>od)w+=x.wGore*Math.max(0,Math.min(b,x.metr)-Math.max(a,od))/(x.metr-od)
      od=x.metr
    }
    return w
  }
  const odcinki=g.slice(1).map((b,i)=>{const a=g[i],dl=b-a+10*teren(a,b);return {od:a,do:b,ciezar:dl/f((a+b)/2/metry)}}),suma=odcinki.reduce((n,x)=>n+x.ciezar,0)
  let biegu=0,stal=0
  const wynik=odcinki.map(o=>{
    const sekundy=(cel-postoje)*o.ciezar/suma,punkt=punkty.find(x=>x.metr===o.do)
    biegu+=sekundy
    const naPunkcie=biegu+stal
    stal+=punkt?.postoj??0
    return {od:o.od,do:o.do,sekundy,tempo:sekundy/(o.do-o.od)*1000,narastajaco:naPunkcie,...(punkt?{punkt,wyjscie:naPunkcie+(punkt.postoj??0)}:{})}
  })
  return {odcinki:wynik,tempo:(cel-postoje)/metry*1000,zPostojami:cel/metry*1000,postoje}
}
// Bieg godzinowy: ile metrów na godzinę przy celu w metrach i stałych przerwach.
export function godzinowy({godzin,metry,przerwa=0}){
  wymagaj(calk(godzin,1,48)&&calk(metry,1000,1000000)&&calk(przerwa,0,3000))
  const biegu=3600-przerwa
  return Array.from({length:godzin},(_,i)=>({godzina:i+1,metry:Math.round(metry*(i+1)/godzin),tempo:biegu/(metry/godzin)*1000}))
}
export function sprawdzPlanStartu(d){
  wymagaj(klucze(d,'priorytet','strategia','rozrzut','limit','punkty','wyposazenie','logistyka','raport')&&Object.hasOwn(PRIORYTETY,d.priorytet)&&Object.hasOwn(STRATEGIE,d.strategia)&&calk(d.rozrzut,0,20))
  wymagaj(d.limit===null||calk(d.limit,60,604800))
  wymagaj(Array.isArray(d.punkty)&&d.punkty.length<=PUNKTOW&&d.punkty.every((x,i)=>klucze(x,'metr','nazwa','postoj','wGore','jedzenie')&&calk(x.metr,1,1000000)&&(!i||x.metr>d.punkty[i-1].metr)&&
    tekst(x.nazwa,40)&&x.nazwa&&calk(x.postoj,0,36000)&&calk(x.wGore,0,20000)&&tekst(x.jedzenie,60)))
  wymagaj(Array.isArray(d.wyposazenie)&&d.wyposazenie.length<=40&&d.wyposazenie.every(x=>klucze(x,'nazwa','mam')&&tekst(x.nazwa,40)&&x.nazwa&&typeof x.mam==='boolean')&&tekst(d.logistyka,600))
  const r=d.raport
  wymagaj(r===null||klucze(r,'dobrze','inaczej','punkty')&&tekst(r.dobrze,400)&&tekst(r.inaczej,400)&&Array.isArray(r.punkty)&&r.punkty.length<=PUNKTOW&&r.punkty.every(x=>klucze(x,'metr','czas')&&calk(x.metr,1,1000000)&&calk(x.czas,1,604800))&&
    r.punkty.every((x,i)=>!i||x.metr>r.punkty[i-1].metr&&x.czas>r.punkty[i-1].czas))
  return true
}
// Założenia obok wykonania. Porównujemy tylko punkty z obu stron. Bez czasu z trasy nie ma porównania, a nie zero.
export function porownanieStartu({metry,cel,wynik,plan}){
  const zalozone=cel?miedzyczasy({metry,cel,strategia:plan.strategia,rozrzut:plan.rozrzut,krok:Math.max(1000,Math.ceil(metry/1000)*100),punkty:plan.punkty.filter(x=>x.metr<metry)}).odcinki:[]
  const punkty=(plan.raport?.punkty??[]).map(x=>{const z=zalozone.find(o=>o.do===x.metr);return {metr:x.metr,czas:x.czas,zalozony:z?Math.round(z.narastajaco):null,roznica:z?Math.round(x.czas-z.narastajaco):null}})
  return {cel:cel??null,wynik:wynik??null,roznica:cel&&wynik?wynik-cel:null,punkty}
}
// Odliczanie w dniach kalendarzowych: zmiana czasu i północ niczego nie przesuwają.
export const odliczanie=(dzis,dzien)=>{
  const dni=Math.round((Date.parse(dzien)-Date.parse(dzis))/86400000)
  return {dni,tygodni:dni<0?null:Math.floor(dni/7)}
}
