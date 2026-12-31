// 26 odznak tygodniowych i miesięcznych liczonych z daty aktywności, a nie z chwili otwarcia aplikacji. Warunki są te same co w zawodnik.html
// (_checkBadgeRules), zmienia się tylko chwila sprawdzenia: po każdej aktywności, w kolejności ich dat. Wynik zależy więc od treningów, a nie od
// kolejności importu, telefonu ani tego, kiedy ktoś zajrzał do aplikacji. Moduł tylko liczy. Bez zapisu, sieci i zegara.
import {isRunType,rodzajBiegu} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {podzielNaWysilki,zostaja,najlepszy} from './zasady-wysilku.mjs'
export const KONTRAKT_OKRESOW='biegamy-odznaki-okresowe-v1'
const km=n=>s=>s.metry>=n*1000,ile=n=>s=>s.n>=n
export const REGULY=Object.freeze({
  tydzien:{
    tydzien_mocy:ile(3),'5_dni_ruchu':s=>s.dni>=5,forma_rosnie:ile(4),weekend_runner:s=>s.weekend>=2,szybki_tydzien:s=>s.tempo+s.interwaly>=2,interwalowy_tydz:s=>s.interwaly>=2,
    mieszany_ogien:s=>s.tempo>=1&&s.interwaly>=1&&s.spokojny>=1,'20km_tydzien':km(20),'40km_tydzien':km(40),'60km_tydzien':km(60),'80km_tydzien':km(80),'3_dni_pod_rzad':s=>s.seria>=3,
    bez_skipa:s=>s.dni>=4&&s.przerwa<=2,maraton_tygodnia:km(42),polmaraton_tydz:km(21),rakieta:s=>s.n>=2&&s.srednie>0&&s.poprzednie>0&&s.srednie<s.poprzednie},
  miesiac:{
    maraton_m:km(42),'50km_miesiaca':km(50),'100km_miesiaca':km(100),ultra_m:km(150),granice:km(250),'200km_miesiaca':km(200),'300km_miesiaca':km(300),
    '15_treningow':ile(15),'20_treningow':ile(20),'25_treningow':ile(25)},
})
export const ODZNAKI=Object.freeze(Object.values(REGULY).flatMap(r=>Object.keys(r)))
const DOBA=864e5,format=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit'}),pamiec=new Map()
// Doba warszawska. W obrębie jednej godziny UTC data się nie zmienia, więc formatter pytamy raz na godzinę.
export function dzienWarszawy(utc){
  const g=Math.floor(utc/36e5);let d=pamiec.get(g)
  if(!d){if(pamiec.size>200000)pamiec.clear();pamiec.set(g,d=format.format(g*36e5))}
  return d
}
const nrDnia=d=>Date.parse(d+'T00:00Z')/DOBA
export const poniedzialek=d=>new Date((nrDnia(d)-(nrDnia(d)+3)%7)*DOBA).toISOString().slice(0,10)
const wymagaj=(ok,t)=>{if(!ok)throw RangeError(t)}
// Tempo zaokrąglone do sekundy na kilometr, jak w zapisie treningu starej aplikacji.
const tempoKm=a=>a.sekundy>0&&a.metry>0?Math.round(a.sekundy*1000/a.metry):0
const pusty=()=>({n:0,dni:0,weekend:0,tempo:0,interwaly:0,spokojny:0,metry:0,seria:0,biezaca:0,przerwa:0,ostatni:null,suma:0,mTempa:0,srednie:0,poprzednie:0})
function dolicz(s,a,d){
  s.n++;const nr=nrDnia(d)
  if(s.ostatni!==nr){const luka=s.ostatni===null?0:nr-s.ostatni;s.dni++;s.przerwa=Math.max(s.przerwa,luka);s.biezaca=luka===1?s.biezaca+1:1;s.seria=Math.max(s.seria,s.biezaca);s.ostatni=nr}
  if((nr+3)%7>=5)s.weekend++
  const r=rodzajBiegu(a.typ);if(r==='tempo'||r==='interwaly'||r==='spokojny')s[r]++
  if(isRunType(a.typ))s.metry+=a.metry
  const t=tempoKm(a);if(t){s.suma+=t*a.metry;s.mTempa+=a.metry;s.srednie=s.suma/s.mTempa}
}
// Jeden wysiłek liczy się raz (Dyrektor, 31.12.2026). Zegarek, telefon i czujnik z tego samego czasu dają jeden trening, a zapis w kawałkach w obrębie
// jednego wysiłku także jeden, z sumą kilometrów. Bieg, którego co najmniej połowę czasu inne urządzenie zapisało jako jazdę, nie liczy się jako bieg,
// dopóki osoba nie poprawi dziennika. Wpis ze znanym samym dniem i trening bez kilometrów z niczym się nie łączą. rowery: [{utc,czas}].
export function jedenWysilek(aktywnosci,rowery=[]){
  const laczy=a=>isRunType(a.typ)&&a.metry>0&&a.sekundy>0&&!a.bezGodziny,osobne=aktywnosci.filter(a=>!laczy(a)),l=aktywnosci.filter(laczy)
  const jazda=a=>{const k=a.utc+a.sekundy*1000;return rowery.some(r=>2*(Math.min(k,r.utc+r.czas*1000)-Math.max(a.utc,r.utc))>=a.sekundy*1000)}
  const biegi=l.filter(a=>!rowery.length||!jazda(a)).map(a=>({id:a.id,utc:a.utc,czas:a.sekundy,metry:a.metry,zrodlo:a.zrodlo,a}))
  return [...osobne,...podzielNaWysilki(biegi).map(w=>{
    if(w.length===1)return w[0].a
    const z=zostaja(w);if(z.length===1)return z[0].a
    return {...z[0].a,typ:najlepszy(z).a.typ,metry:z.reduce((n,p)=>n+p.metry,0),sekundy:z.reduce((n,p)=>n+p.czas,0)}
  })]
}
// aktywnosci: to, co One już przyjęło do dziennika: [{id,utc,metry,sekundy|null,typ}], jeden zapis na jeden bieg. teraz: późniejszych jeszcze nie liczymy.
// od: pierwszy dzień (RRRR-MM-DD), od którego okres może dać odznakę; null: cała historia. Okres zaczęty wcześniej nie liczy się wcale.
export function osiagniecia(aktywnosci,{teraz,od=null}){
  wymagaj(Number.isSafeInteger(teraz),'Brak chwili oceny.');wymagaj(od===null||/^\d{4}-\d\d-\d\d$/.test(od),'Zła data początku.')
  const ids=new Set(),l=[]
  for(const a of aktywnosci){
    wymagaj(typeof a.id==='string'&&a.id&&Number.isSafeInteger(a.utc)&&Number.isSafeInteger(a.metry)&&a.metry>=0&&typeof a.typ==='string'&&(a.sekundy==null||a.sekundy>0),'Niepełna aktywność.')
    wymagaj(!ids.has(a.id),'Ta sama aktywność dwa razy.');ids.add(a.id)
    if(a.utc<=teraz)l.push(a)
  }
  l.sort((a,b)=>a.utc-b.utc||(a.id<b.id?-1:1))
  const wynik=[],czeka={tydzien:Object.entries(REGULY.tydzien),miesiac:Object.entries(REGULY.miesiac)}
  let t={klucz:null,s:null},m={klucz:null,s:null}
  for(let i=0;i<l.length;i++){
    const a=l[i],d=dzienWarszawy(a.utc),pn=poniedzialek(d),mi=d.slice(0,7)
    if(t.klucz!==pn){const sasiad=t.klucz!==null&&nrDnia(pn)-nrDnia(t.klucz)===7;t={klucz:pn,s:{...pusty(),poprzednie:sasiad?t.s.srednie:0}}}
    if(m.klucz!==mi)m={klucz:mi,s:pusty()}
    dolicz(t.s,a,d);dolicz(m.s,a,d)
    if(l[i+1]?.utc===a.utc)continue   // dwa zapisy z tą samą chwilą oceniamy razem, żeby id nie decydowało
    for(const [okres,x,poczatek] of [['tydzien',t,pn],['miesiac',m,mi+'-01']]){
      if(!czeka[okres].length||od!==null&&poczatek<od)continue
      czeka[okres]=czeka[okres].filter(([id,warunek])=>{
        if(!warunek(x.s))return true
        wynik.push({id,okres,od:poczatek,dzien:d,utc:a.utc,aktywnosc:a.id});return false
      })
    }
  }
  return wynik
}
// Księga zdobytych odznak jednej osoby. Dopisuje brakujące i nigdy niczego nie usuwa ani nie przesuwa daty pierwszego wpisu, więc powtórny import,
// druga kopia telefonu i ponowne przeliczenie nie tworzą drugiej odznaki. Korekta zmienia tylko pole „teraz” w zestawieniu.
export function dopisz(ksiega,spelnione,{zapisano}){
  wymagaj(Number.isSafeInteger(zapisano),'Brak chwili zapisu.')
  const ma=new Set(ksiega.map(x=>x.id)),nowe=[]
  for(const x of spelnione)if(!ma.has(x.id)){ma.add(x.id);nowe.push(Object.freeze({...x,zapisano}))}
  return {ksiega:nowe.length?[...ksiega,...nowe]:ksiega,nowe}
}
export function zestawienie(ksiega,spelnione){const s=new Set(spelnione.map(x=>x.id));return ksiega.map(x=>({...x,teraz:s.has(x.id)?'warunek spełniony':'zostaje po korekcie'}))}
// Księgi z dwóch miejsc (telefon offline, stara aplikacja): suma zbiorów, przy tej samej odznace wcześniejszy dzień. Kolejność łączenia nie ma znaczenia.
export function polacz(...ksiegi){
  const m=new Map(),klucz=x=>x.dzien+'\n'+String(x.zapisano).padStart(16,'0')+'\n'+(x.aktywnosc??'')
  for(const x of ksiegi.flat()){const y=m.get(x.id);if(!y||klucz(x)<klucz(y))m.set(x.id,x)}
  return [...m.values()].sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:a.id<b.id?-1:1)
}
