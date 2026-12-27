import {limit} from './potwierdzenie.mjs'
// Prędkość ma ścisły rytm zadeklarowany przed startem.
// Niezależny pas może wysyłać tętno wolniej od napędu.
export const waznosc=(k,ms)=>k==='ms'?limit(ms):k==='bpm'?2250:
 k==='metry'||k==='procent'?ms+250:Math.max(ms,1000)+250
export const pola={ms:'Prędkość',metry:'Dystans',kadencja:'Kadencja',wat:'Moc',procent:'Nachylenie',bpm:'Tętno'}
const zakres={ms:[0,18],metry:[0,1e7],kadencja:[0,320],wat:[-3000,3500],procent:[-40,40],bpm:[20,250]}
export function pokaz(k,v,sensor){
 if(!Number.isFinite(v))return '—'
 const pl=(x,n=1)=>x.toFixed(n).replace('.',',')
 const s=v>0?Math.round(1000/v):0
 return {ms:pl(v*3.6)+' km/h'+(s&&sensor==='bieznia'?' · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km':''),
 metry:pl(v/1000,3)+' km',kadencja:pl(v)+(sensor==='rower'?' rpm':' kroków/min'),wat:v+' W',procent:pl(v)+'%',bpm:v+' bpm'}[k]
}
export function zrodla(sport,okres){
 const lista=[],wybor=new Map()
 function dodaj(x,p,nazwa,teraz){
  if(p.sensor!==sport&&p.sensor!=='pas'||!Number.isFinite(p.t)||p.t>teraz||teraz-p.t>250)return
  let a=lista.find(w=>w.x===x&&w.profil===p.profil)
  if(!a){
   a={x,nazwa,profil:p.profil,typ:p.zrodlo,sensor:p.sensor,nr:lista.length+1,pola:{},ostatni:-Infinity,liczba:0,probki:[],przerwy:0,bledy:0}
   lista.push(a)
  }
  if(a.off||p.t<=a.ostatni)return
  if(a.liczba&&p.t-a.ostatni>waznosc(a.sensor==='pas'?'bpm':'ms',okres))a.przerwy++
  a.ostatni=p.t;a.liczba++
  a.probki.push(p.t);if(a.probki.length>21)a.probki.shift()
  for(const k of Object.keys(pola)){
   const v=p[k]
   if(v==null)continue
   const [min,max]=zakres[k]
   if(!Number.isFinite(v)||v<min||v>max||(sport==='bieznia'&&k==='ms'&&v>8.34)){
    a.bledy++;if(a.pola[k])a.pola[k].v=null
    continue
   }
   a.pola[k]={t:p.t,v}
   if(!wybor.has(k))wybor.set(k,a)
  }
  return a
 }
 const hz=a=>a.probki.length<2?null:Math.round(10000*(a.probki.length-1)/(a.ostatni-a.probki[0]))/10
 function odczyt(k,t){
  const a=wybor.get(k),q=a?.pola[k]
  return !a?.off&&q&&q.v!==null&&t>=q.t&&t-q.t<=waznosc(k,okres)?q:null
 }
 function raport(){
  return {wersja:1,sport,okresMs:okres,zrodla:lista.map(a=>({nr:a.nr,profil:a.profil,typ:a.typ,hz:hz(a),probki:a.liczba,
   przerwy:a.przerwy,odrzucone:a.bledy,bledyRamki:a.x.bledy||0,rozlaczone:!!a.off,dostepne:Object.keys(a.pola),
   wybrane:[...wybor].filter(([,v])=>v===a).map(([k])=>k)}))}
 }
 return {lista,wybor,dodaj,hz,odczyt,raport,odlacz(x){for(const a of lista)if(a.x===x)a.off=true}}
}
