// Skutki wariantów zasad pomiaru (RC XXVII, RC XXXII) na danych zmyślonych. KOPIA=<nominacja> dokłada próbę na dzienniku i rekordach One bez zmian.
//   KOPIA=/sciezka/do/nominacji WYNIK=zasady-pomiarow.json node odbior/zasady-pomiarow.mjs
// Rozkład błędu urządzenia jest ZAŁOŻENIEM (podane przy wyniku), a nie pomiarem prawdziwych zegarków.
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {wybierzPomiar,naDystansie,wkladDoAkcji,czasWyniku,miejsca,grupyPomiarow} from '../pomiary.mjs'
const M=42195,T=Date.UTC(2026,8,27,7),permutacje=l=>l.length<2?[l]:l.flatMap((x,i)=>permutacje([...l.slice(0,i),...l.slice(i+1)]).map(r=>[x,...r]))
export function losowe(ziarno){let x=ziarno>>>0||1;const u=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return (x+.5)/2**32};return {u,n:(m,s)=>m+s*Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u())}}
const p=(id,metry,czas,zrodlo,inne={})=>({id,utc:T,czas,ruch:czas,metry,zrodlo,luki:0,...inne})
// Przypadki z ręcznie ustalonym opisem; dla każdej kolejności importu sprawdzamy, czy wynik się zmienia.
export const PRZYPADKI=[
  {nazwa:'RC XXVII: zegarek 42 195 m, telefon 42 192 m',pomiary:[p('zegarek',42195,11242,'sprzet'),p('telefon',42192,11242,'gps')]},
  {nazwa:'odwrotnie: zegarek 42 192 m, telefon 42 195 m',pomiary:[p('zegarek',42192,11242,'sprzet'),p('telefon',42195,11242,'gps')]},
  {nazwa:'trzy zegarki: 42 150, 42 310 i 42 480 m',pomiary:[p('a',42150,11240,'sprzet'),p('b',42310,11242,'sprzet'),p('c',42480,11244,'sprzet')]},
  {nazwa:'zegarek rozładował się na 35 km, telefon ma całość 42 260 m',pomiary:[p('zegarek',35020,9300,'sprzet'),p('telefon',42260,11242,'gps')]},
  {nazwa:'telefon z luką 660 s i 39 900 m, zegarek 42 230 m',pomiary:[p('telefon',39900,11242,'gps',{luki:660}),p('zegarek',42230,11242,'sprzet')]},
  {nazwa:'telefon przeskoczył: 45 100 m, zegarek 42 240 m',pomiary:[p('telefon',45100,11242,'gps'),p('zegarek',42240,11242,'sprzet')]}]
export const przypadkiPomiaru=()=>PRZYPADKI.map(c=>({nazwa:c.nazwa,...Object.fromEntries(['pierwszy','najdluzszy','jakosc'].map(z=>{const w=permutacje(c.pomiary).map(k=>wybierzPomiar(k,z));return [z,{zostaje:[...new Set(w.map(x=>x.metry))],maraton:[...new Set(w.map(x=>naDystansie(x.metry,M)))],zaleznyOdKolejnosci:new Set(w.map(x=>x.id)).size>1}]}))}))
// Próg maratonu: ilu z 10 000 maratończyków dostaje „maraton z treningu”, a ilu biegaczy, którzy świadomie przebiegli 41,5–42,1 km, dostaje go niesłusznie.
export function progMaratonu({ile=10000,ziarno=27}={}){
  const REG=[['pełny dystans (dziś)',{}],['tolerancja 0,1%',{zasada:'tolerancja',ulamek:.001}],['tolerancja 0,5%',{zasada:'tolerancja',ulamek:.005}],['tolerancja 1%',{zasada:'tolerancja',ulamek:.01}],['tylko wynik organizatora',{zasada:'organizator'}]],w=[]
  for(const srednia of [-.005,0,.005])for(const sd of [.003]){
    const r=losowe(ziarno),mar=Array.from({length:ile},()=>Math.round(M*(1+r.n(srednia,sd)))),kr=Array.from({length:ile},()=>Math.round((41500+600*r.u())*(1+r.n(srednia,sd))))
    for(const [n,o] of REG)w.push({blad:'średnio '+(srednia*100).toLocaleString('pl-PL')+'%, odchylenie '+(sd*100).toLocaleString('pl-PL')+'%',regula:n,maratonczycyUznani:mar.filter(x=>naDystansie(x,M,o)).length/ile,krotsiUznani:kr.filter(x=>naDystansie(x,M,o)).length/ile})
  }
  return w
}
// Puchar: 500 osób po jednym biegu; jedna ma trzy pomiary tego samego biegu i dwa oznacza jako osobne (stany z RC XXXII).
export function puchar(){
  const pom=[p('garmin',10000,3200,'sprzet'),p('coros',10010,3201,'sprzet'),p('polar',10020,3202,'sprzet')],osobne={coros:'osobny',polar:'osobny'},reszta=Array.from({length:499},(_,i)=>i===0||i===49?20000:5000+(i+1)%50)
  const dwa=[p('rano',10000,3200,'sprzet'),{...p('wieczor',8000,2700,'sprzet'),utc:T+9*3600000}]
  const m=x=>1+reszta.filter(y=>y>x).length
  return ['suma','jedenNaCzas','doWyjasnienia'].map(z=>{const a=wkladDoAkcji(pom,{zasada:z,decyzje:osobne,limitDniaM:30000}),b=wkladDoAkcji(pom,{zasada:z,decyzje:osobne,limitDniaM:30000,zgodaOrganizatora:new Set(['coros'])}),d=wkladDoAkcji(dwa,{zasada:z})
    return {zasada:z,wkladM:a.metry,czekaja:a.czekaja.length,miejsce:m(a.metry),sumaM:reszta.reduce((n,x)=>n+x,0)+a.metry,poZgodzieOrganizatoraNaJeden:b.metry,dwaPrawdziweBiegi:d.metry}})
}
// Czas ruchu i całkowity: 500 osób na 10 km, co czwarta z postojami 20–300 s. Ile miejsc zmienia sam wybór czasu.
export function klasyfikacjaCzasu({ile=500,ziarno=32}={}){
  const r=losowe(ziarno),l=Array.from({length:ile},(_,i)=>{const ruch=Math.round(2100+1800*r.u()),post=r.u()<.25?Math.round(20+280*r.u()):0;return {id:i,ruch,czas:ruch+post,postoj:post}}),c=miejsca(l.map(x=>({id:x.id,czas:czasWyniku(x)}))),u=miejsca(l.map(x=>({id:x.id,czas:czasWyniku(x,'ruch')})))
  const zm=l.map(x=>c.get(x.id)-u.get(x.id)),prog=l.filter(x=>x.czas>=2700&&x.ruch<2700)
  return {osob:ile,zPostojem:l.filter(x=>x.postoj).length,zmienioneMiejsca:zm.filter(Boolean).length,najwiekszyAwansWRuchu:Math.max(...zm),podium:{calkowity:l.filter(x=>c.get(x.id)<=3).map(x=>x.id),ruch:l.filter(x=>u.get(x.id)<=3).map(x=>x.id)},ponizej45TylkoWRuchu:prog.length,przyklad:prog[0]?{calkowity:prog[0].czas,ruch:prog[0].ruch}:null}
}
// Ta sama sprawa na niezmienionym dzienniku i rekordach nominacji: kolejność importu rozstrzyga o rekordzie, a trzy „osobne” dają potrójny dystans.
export async function naNominacji(K){
  const {dziennik}=await import(pathToFileURL(K+'/one/dziennik.mjs').href),{zestaw}=await import(pathToFileURL(K+'/one/rekordy.mjs').href)
  const wpis=x=>({id:x.id,utc:x.utc,strefa:'Europe/Warsaw',metry:x.metry,czas:x.czas,ruch:x.ruch}),bieg=(l,wybor)=>{const d=dziennik().otworz('bm','ania');for(const x of l){const s=d.port(x.zrodlo==='recznie'?'recznie':x.zrodlo,x.id)(wpis(x));if(s==='do sprawdzenia')d.rozstrzygnij(x.id,x.id,wybor)}return d.wpisy()}
  const maraton=l=>zestaw(l.map(w=>({metry:w.metry,setne:w.czas*100,dzien:w.dzien,zrodlo:'trening'})),'2026-12-31').some(r=>r.metry===M)
  const trzy=[p('garmin',10000,3200,'sprzet'),p('coros',10010,3201,'sprzet'),p('polar',10020,3202,'sprzet')]
  return {kolejnosc:permutacje(PRZYPADKI[0].pomiary).map(k=>({pierwszy:k[0].id,zostaje:bieg(k,'duplikat').map(w=>w.metry),maraton:maraton(bieg(k,'duplikat'))})),trzyDuplikat:bieg(trzy,'duplikat').reduce((n,w)=>n+w.metry,0),trzyOsobne:bieg(trzy,'osobny').reduce((n,w)=>n+w.metry,0)}
}
export const wynikZasad=()=>({opis:'Skutki wariantów zasad pomiaru na danych zmyślonych. Rozkład błędu urządzenia to założenie, nie pomiar zegarków.',pomiar:przypadkiPomiaru(),progMaratonu:progMaratonu(),puchar:puchar(),czas:klasyfikacjaCzasu()})
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const w=wynikZasad();if(process.env.KOPIA)w.nominacja=await naNominacji(process.env.KOPIA)
  console.log(JSON.stringify(w,null,1));if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1)+'\n')
}
