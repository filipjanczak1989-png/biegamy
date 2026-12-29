import {DYSTANSE,ZRODLA} from '../rekordy.mjs'
const datownik=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'})
export const dzien=utc=>datownik.format(utc)
// 44:11 i 1:35:53, tak jak w całym One.
export const czas=s=>(s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0'):String(Math.floor(s/60)))+':'+String(s%60).padStart(2,'0')
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
export const dystanse=DYSTANSE.map(x=>x[1])
export const wynik=w=>czas(Math.floor(w.setne/100))+(w.setne%100?','+String(w.setne%100).padStart(2,'0'):'')
export function tabela(r){
 return (r?.dystanse||[]).flatMap(d=>Object.entries(d.klasy).map(([klasa,z])=>({
  ...z,klasa,dystans:d.nazwa,klucz:d.nazwa+' / '+klasa,
  opis:ZRODLA[z.zyciowy.zrodlo].nazwa
 })))
}
export const motywy=[
 ['Classic Orange','#ff6b20','#291612','#211417'],['Midnight Performance','#101832','#9badff','#fff'],
 ['Light Editorial','#fff2dd','#c7330b','#212121'],['Club Edition','#075958','#9affcf','#fff'],
 ['Heritage','#35251f','#fbc284','#fff4d7'],['Minimal','#ebedef','#252c39','#171923'],['Championship','#141618','#f6cc6a','#fff3d4']]
export function licz(lista){
 const dni=new Map(),typy=new Map()
 let m=0,s=0,n=0,starty=0
 for(const x of lista){
  if(x.metry!=null){m+=x.metry;n++}
  s+=x.sekundy||0
  if(x.start)starty++
  dni.set(x.data,(dni.get(x.data)||0)+(x.metry||0))
  typy.set(x.typ,(typy.get(x.typ)||0)+(x.metry||0))
 }
 return {m,n,s,dni,typy,starty,ile:lista.length}
}
export function zbierz(d,sport,analiza){
 const lista=[...d.archiwum,...sport.biegi.map(b=>({...b,typ:'Bieg'}))].sort((a,b)=>a.utc-b.utc)
 const okresy=new Map()
 for(const a of lista){
  a.data=dzien(a.utc)
  for(const k of [a.data.slice(0,4),a.data.slice(0,7)]){
   if(!okresy.has(k))okresy.set(k,[])
   okresy.get(k).push(a)
  }
 }
 const lata=[...okresy.keys()].filter(k=>k.length===4).reverse()
 const miesiace=[...okresy.keys()].filter(k=>k.length===7).reverse()
 const medale=sport.historia.filter(a=>a.stan==='ważna').map(h=>({h,b:sport.katalog.find(x=>x.id===h.id)})).filter(a=>a.b)
 const rekordy=tabela(analiza)
 const chwile=[]
 const dodaj=(a,nazwa,rodzaj='Kamień milowy')=>{if(a)chwile.push({...a,nazwa,rodzaj})}
 dodaj(lista[0],'Pierwszy trening')
 const biegi=lista.filter(x=>x.typ==='Bieg')
 for(const [m,n] of [[1000,'kilometr'],[5000,'5 km'],[10000,'10 km'],[21098,'półmaraton'],[42195,'maraton'],[42196,'ultra']])
  dodaj(biegi.find(x=>x.metry>=m),'Pierwszy próg · '+n)
 dodaj(lista.find(a=>a.typ==='Rower'),'Pierwszy rower')
 dodaj(lista.find(a=>a.start),'Pierwsze zawody')
 dodaj(lista.filter(a=>a.metry).reduce((a,b)=>!a||a.metry<b.metry?b:a,null),'Najdłuższy dystans')
 lista.forEach((a,i)=>{if(i&&a.utc-lista[i-1].utc>=14*86400000)dodaj(a,'Powrót po przerwie')})
 for(const {h,b} of medale)dodaj({data:dzien(h.czas),typ:'BiegaMy'},b.name,'Medal')
 for(const x of d.wpisy)dodaj({...x,typ:x.sport},x.nazwa,x.typ)
 if(d.razem)dodaj({data:'2026-12-03',typ:'Bieg'},'Północ i Południe · razem 40 km','Wspólnie')
 for(const x of d.starty||[])dodaj({data:x.dzien,typ:'Bieg',metry:x.metry,sekundy:x.wynik},x.nazwa+' · One','Zawody One')
 for(const w of rekordy){
  const pierwszy=w.progresja[0]
  if(pierwszy?.dzien)dodaj({data:pierwszy.dzien,typ:w.klasa==='world'?'Wirtualne':'Bieg'},w.klucz+' · '+wynik(pierwszy),'Pierwszy rekord One')
 }
 const os=[...chwile,...lista.map(x=>({...x,nazwa:x.start?'Zawody · '+x.miejsce:x.typ,rodzaj:x.start?'Zawody':'Trening'}))].sort((a,b)=>b.data.localeCompare(a.data))
 return {lista,lata,miesiace,okresy,medale,rekordy,chwile,os,total:licz(lista)}
}
