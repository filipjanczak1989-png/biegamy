// Zmyślone dane okresów, zawodów i akcji do demonstratora i prób. Żadna liczba nie pochodzi od prawdziwej osoby.
import {okres} from './dane.mjs'
const los=z=>()=>(z=Math.imul(z^z>>>15,2246822519)>>>0,z=Math.imul(z^z>>>13,3266489917)>>>0,((z^=z>>>16)>>>0)/4294967296)
// Dni treningowe w rytmie tygodnia: wt i czw krótko, śr mocniej, sb długie wybieganie, pn i pt wolne. Co czwarty tydzień lżejszy.
export function dni(ile,{koniec='2026-10-04',ziarno=11,wzrost=.03}={}){
  const r=los(ziarno),k=new Date(koniec+'T12:00:00Z').getTime(),w=[]
  for(let i=ile-1;i>=0;i--){
    const d=new Date(k-i*864e5),dt=(d.getUTCDay()+6)%7,tydz=Math.floor((ile-1-i)/7),moc=(1+wzrost*tydz)*(tydz%4===3?.7:1),baza=[0,7000,9000,6500,0,4000,15000][dt],opusc=r()<.08
    const metry=baza&&!opusc?Math.round(baza*moc*(.9+r()*.2)/100)*100:0
    w.push({data:d.toISOString().slice(0,10),metry,sekundy:Math.round(metry*(.345+r()*.02)),treningow:metry?1:0,podejscia:Math.round(metry/1000*(4+r()*5))})
  }
  return w
}
export const tydzienProbny=()=>okres(dni(7),{poprzedni:okres(dni(14).slice(0,7))})
export const miesiacProbny=()=>okres(dni(30,{koniec:'2026-09-30'}),{nazwa:'Wrzesień 2026',poprzedni:okres(dni(60,{koniec:'2026-09-30'}).slice(0,30))})
export const dni30Probne=()=>okres(dni(30),{poprzedni:okres(dni(60).slice(0,30))})
export const przygotowaniaProbne=()=>okres(dni(84))
export const sezonProbny=()=>okres(dni(273,{wzrost:.012}),{nazwa:'Sezon 2026'})
export const START={nazwa:'Bieg Jesienny (zmyślony)',dystans:'półmaraton',dniDo:14,cel:6300}
export const SPRAWDZIANY=[['2026-04-12',1492],['2026-06-07',1461],['2026-08-02',1438],['2026-09-27',1409]].map(([data,czas])=>({data,czas,dystans:'5 km'}))
export const REKORDY=[{dystans:'5 km',czas:1409,data:'2026-09-27'},{dystans:'10 km',czas:2948,data:'2026-06-21'},{dystans:'Półmaraton',czas:6512,data:'2026-05-10'}]
export const ZAWODY={nazwa:'Bieg Jesienny (zmyślony)',dystans:'10 km',czas:2948,rekord:true,poprzedni:3015}
export const WYZWANIE={nazwa:'100 km w październiku',cel:100,wykonano:64.5,jednostka:'km',dni:9}
export const FABIANKA={imie:'Ola',metry:38400,dni:6,ulica:{metry:612000,cel:1000000}}
// Zmyślone „zdjęcie”: rysunek zachodu słońca nad bieżnią. Zastępuje fotografię użytkownika w pokazach.
export function zdjecieProbne(w=1600,h=2000){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d'),n=g.createLinearGradient(0,0,0,h)
  n.addColorStop(0,'#1c2a4a');n.addColorStop(.45,'#c0563a');n.addColorStop(.62,'#f2a65a');n.addColorStop(.63,'#3a3f37');n.addColorStop(1,'#15170f')
  g.fillStyle=n;g.fillRect(0,0,w,h)
  g.fillStyle='#ffe2a8';g.beginPath();g.arc(w*.68,h*.56,w*.09,0,7);g.fill()
  g.fillStyle='#22271c';g.beginPath();g.moveTo(0,h*.63);for(let x=0;x<=w;x+=w/16)g.lineTo(x,h*(.6-.05*Math.abs(Math.sin(x/w*9))));g.lineTo(w,h*.63);g.fill()
  g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=w/160;for(let i=0;i<5;i++){g.beginPath();g.moveTo(w*(.5+(i-2)*.035),h*.64);g.lineTo(w*(.5+(i-2)*.42),h);g.stroke()}
  return c
}
