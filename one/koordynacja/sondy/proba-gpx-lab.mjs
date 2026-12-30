// Dystans z GPX przed łatką i po niej, na śladach, których nie ma w szum-gpx.mjs: krótkie nawroty, postoje, rzadki zapis, zaokrąglone współrzędne.
//   node one/koordynacja/sondy/proba-gpx-lab.mjs <katalog bez łatki> <katalog z łatką>
// Warunki przyjęcia: ../PRZED-INTEGRACJA.md
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
if(process.argv.length!==4)throw Error('Podaj dwa katalogi: bez łatki i z łatką')
const Z=await Promise.all(process.argv.slice(2).map(k=>import(pathToFileURL(resolve(k,'one/mapy/zrodla.mjs')).href)))
const M=111320,C=Math.cos(52*Math.PI/180);let z=7;const los=()=>{z=(z*1103515245+12345)&0x7fffffff;return z/0x7fffffff},g=()=>Math.sqrt(-2*Math.log(1-los()))*Math.cos(2*Math.PI*los())
const plik=(p,dz=7)=>'<?xml version="1.0"?><gpx version="1.1" creator="proba" xmlns="http://www.topografix.com/GPX/1/1"><trk><type>running</type><trkseg>'+p.map(([t,x,y])=>'<trkpt lat="'+(52+y/M).toFixed(dz)+'" lon="'+(17+x/(M*C)).toFixed(dz)+'"><time>'+new Date(Date.UTC(2026,11,1,8)+t*1000).toISOString()+'</time></trkpt>').join('')+'</trkseg></trk></gpx>'
// kształty: funkcja drogi [m] -> [x,y]
const prosta=d=>[d,0],stadion=d=>{const r=36.5,p=84.39,o=2*p+2*Math.PI*r;d%=o;if(d<p)return [d,0];d-=p;if(d<Math.PI*r)return [p+r*Math.sin(d/r),r-r*Math.cos(d/r)];d-=Math.PI*r;if(d<p)return [p-d,2*r];d-=p;return [-r*Math.sin(d/r),r+r*Math.cos(d/r)]}
const nawrot=L=>d=>{const o=2*L;d%=o;return d<L?[d,0]:[o-d,0]},boisko=nawrot(20),kwadrat=a=>d=>{d%=4*a;const k=Math.floor(d/a),r=d-k*a;return [[r,0],[a,r],[a-r,a],[0,a-r]][k]}
const v=(m)=>()=>m
function slad(ks,pred,{sek=1800,sz=0,ro=0,krok=1,powt=1,stop=0}={}){let d=0,ex=0,ey=0,p=[],l=null;const k=Math.sqrt(1-ro*ro);for(let t=0;t<=sek;t++){const stoi=stop&&t%120<stop;if(t&&!stoi)d+=pred(t);ex=ro*ex+k*g()*sz;ey=ro*ey+k*g()*sz;if(typeof krok==='number'?t%krok:!krok(t))continue;const [x,y]=ks(d);const n=[t,x+ex,y+ey];if(powt>1&&p.length%powt&&l){p.push([t,l[1],l[2]])}else{p.push(n);l=n}}return {p,d}}
const pom=[
['czysty: prosta 3 m/s',slad(prosta,v(3))],
['czysty: stadion 3,5 m/s',slad(stadion,v(3.5))],
['czysty: nawroty co 20 m (szybkość)',slad(boisko,v(4))],
['czysty: kwadrat 30 m, trucht',slad(kwadrat(30),v(2.5))],
['czysty, 5 miejsc po przecinku, bieg',slad(prosta,v(3)),5],
['czysty, 5 miejsc po przecinku, spacer',slad(d=>[d*.8,d*.6],v(1.3)),5],
['czysty, pozycja odświeżana co 2 s',slad(prosta,v(3),{powt:2})],
['czysty, pozycja co 3 s, stadion',slad(stadion,v(3),{powt:3})],
['czysty, oszczędny zapis 1-7 s, stadion',slad(stadion,v(3.5),{krok:t=>[0,1,3,8,9,15,20].includes(t%22)})],
['interwały 5,5/2 m/s co 60 s, stadion',slad(stadion,t=>t%120<60?5.5:2)],
['postoje 40 z 120 s, szum 0',slad(stadion,v(3),{stop:40})],
['postoje 40 z 120 s, płynący szum 3 m',slad(stadion,v(3),{stop:40,sz:3,ro:.95})],
['spacer z psem: postoje 70 z 120 s, szum 1 m',slad(prosta,v(1.3),{stop:70,sz:1})],
['szum biały 1 m, trucht 2,8',slad(prosta,v(2.8),{sz:1})],
['szum biały 1 m, nawroty co 20 m',slad(boisko,v(3.5),{sz:1})],
['płynący szum 3 m, trucht, stadion',slad(stadion,v(2.8),{sz:3,ro:.95})],
['płynący szum 5 m, bieg 3,3, prosta',slad(prosta,v(3.3),{sz:5,ro:.98})]]
const pr=x=>((x>=0?'+':'')+(x*100).toFixed(1)+'%').padStart(8)
console.log('ślad'.padEnd(48),'dziś'.padStart(8),'z łatką'.padStart(8))
for(const [n,s,dz] of pom){const r=Z.map(m=>m.zPliku(Buffer.from(plik(s.p,dz)),'a.gpx'));console.log(n.padEnd(48),pr(r[0].metry/s.d-1),pr(r[1].metry/s.d-1),Math.abs(r[1].metry/s.d-1)>Math.abs(r[0].metry/s.d-1)+.005?'  GORZEJ':'',r[1].uwagi?.some(u=>/zaszumiony/.test(u))?'  wygładza':'')}
console.log('\nnawroty, szum biały 1 m, 3,5 m/s')
for(const L of [20,30,40,50,75,100,200,400]){const s=slad(nawrot(L),v(3.5),{sz:1}),r=Z.map(m=>m.zPliku(Buffer.from(plik(s.p)),'a.gpx').metry/s.d-1);console.log(('odcinek '+L+' m').padEnd(48),pr(r[0]),pr(r[1]),r[1]<-.03?'  GUBI METRY':'')}
for(const a of [20,30,50,100]){const s=slad(kwadrat(a),v(3),{sz:1}),r=Z.map(m=>m.zPliku(Buffer.from(plik(s.p)),'a.gpx').metry/s.d-1);console.log(('kwadrat '+a+' m').padEnd(48),pr(r[0]),pr(r[1]),r[1]<-.03?'  GUBI METRY':'')}
