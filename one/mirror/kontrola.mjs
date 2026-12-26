// Niezależne szkice 2D w pikselach. Czasy i etykiety wynikają ze scenariusza.
// Bez importu pokazu ani parametrów granicznych detektora.
import {licznik} from './ruch.mjs'
import assert from 'node:assert/strict'
function osoba(u,typ,t){
 const p=[]
 for(let b=0;b<2;b++){
  const x=310+20*b
  const punkt=(n,a,y)=>p[n+b]={x:a+1.6*Math.sin(t*.013+n),y:y+1.2*Math.sin(t*.028+n),q:.91}
  punkt(11,x+20*u,100+105*u);punkt(23,x-73*u,262+116*u)
  punkt(25,x+52*u,397+8*u);punkt(27,x,530)
  punkt(13,x+40,164);punkt(15,x+91,230)
  if(typ==='pompki'||typ==='deska'){
   const y=typ==='deska'?294:221+125*u
   punkt(11,125,y);punkt(13,126+85*u,(y+443)/2);punkt(15,130,443)
   punkt(23,320,(y+360)/2);punkt(27,540,360)
  }
  if(typ.startsWith('wykrok')){
   const strona=(typ.endsWith('L')?b:1-b)?1:-1
   punkt(23,x,250+130*u);punkt(25,x+(strona===1?145:0)*u,390+97*u*(strona===-1));punkt(27,x+145*u*strona,530)
  }
  if(typ==='but'){punkt(11,x+110*u,100+330*u);punkt(15,x,220+310*u)}
  if(typ==='machanie')punkt(15,x+106,100+150*u)
  if(typ==='ubranie')punkt(15,x+17*u,260+40*u)
 }
 if(typ==='odległość')for(const a of p)if(a){a.x*=.72+.57*u;a.y*=.72+.57*u}
 return p
}
const wiersze=[]
function proba(typ,n,okres,fps,cel=n){
 const i=typ==='pompki'?1:typ.startsWith('wykrok')?3:typ==='deska'?9:0
 const l=licznik(i),dt=1000/fps
 let z,traf=0,fp=0,niejasne=0,ost=0
 const opoznienia=[],zaliczone=new Set()
 for(let j=0;j*dt<=n*okres+700+.001;j++){
  const t=j*dt,f=Math.min(n,Math.max(0,(t-300)/okres)),k=Math.floor(f),r=f-k
  // Spoczynek na obu końcach, asymetryczne zejście i powrót.
  let u=Math.min(1,r/.42,(1-r)/.34)
  if(typ==='19+część'&&k===19)u*=.34
  if(typ==='półruch')u=Math.min(.39,r*1.6)
  if(['ubranie','machanie'].includes(typ))u*=.21
  let p=osoba(u,typ,t)
  if(r>.5&&r<.77){
   if(['dwie osoby','wyjście','ponowne połączenie'].includes(typ))p=null
   if(typ==='zasłonięcie')p[25].q=p[26].q=.16
   if(typ==='zamrożenie')continue
  }
  z=l(p,t)
  if(z.ile>ost){
   const cykl=Math.round(f)-1
   if(cykl>=0&&cykl<cel&&!zaliczone.has(cykl)&&Math.abs(f-cykl-1)<.27){
    traf++;zaliczone.add(cykl);opoznienia.push(Math.round(t-(300+okres*(cykl+1))))
   }else fp++
   ost=z.ile
  }
 }
 if(['dwie osoby','wyjście','ponowne połączenie','zasłonięcie','zamrożenie'].includes(typ))niejasne=n
 wiersze.push({typ,fps,okres,cel,traf,pominiete:cel-traf,fp,niejasne,ms:opoznienia.length?Math.round(opoznienia.reduce((a,b)=>a+b)/opoznienia.length):null,czas:i===9?z.czas:null})
}
for(const fps of [30,15,10,7,5,3,2]){
 proba('przysiad',20,2310,fps)
 proba('pompki',10,1930,fps)
 for(const bok of ['L','P'])proba('wykrok '+bok,10,2720,fps)
 proba('19+część',20,2170,fps,19)
 proba('wolno',3,10300,fps)
 proba('szybko',8,620,fps)
 proba('odległość',4,2670,fps)
 for(const t of ['półruch','but','machanie','ubranie','dwie osoby','wyjście','zasłonięcie','zamrożenie','ponowne połączenie'])proba(t,3,2800,fps,0)
}
proba('deska',1,59300,10,0)
console.log(JSON.stringify(wiersze))
assert.equal(wiersze.at(-1).czas,60000)
for(const w of wiersze.filter(a=>a.fps===15&&a.typ!=='szybko')){assert.equal(w.fp,0,w.typ);assert.equal(w.traf,w.cel,w.typ)}
