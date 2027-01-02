// Prawdziwy bieg nigdy nie idzie jednym tempem. Zwykłe biegi ciągłe z pływającym tempem i szumem GPS: jak często silnik widzi w nich coś, czego nie było.
// Druga połowa to treningi z częścią główną: jak często ją znajduje. node egzamin/nierowne-biegi.mjs [ile]. Szum jest modelem, a nie nagraniem prawdziwego zegarka.
import {zbuduj} from '../przyklady-biegu.mjs'
import {doFit,los} from '../../swiat-przebieg.mjs'
import {czytajPrzebieg,przebieg} from '../../przebieg.mjs'
import {calaAnaliza} from '../calosc-biegu.mjs'
export function nierowny(nr,{plywanie,blok=false}){
  const r=los(9000+nr),b=300+Math.round(r()*100),n=6+Math.round(r()*8),kroki=[],gauss=()=>Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.2832*r())
  // Błądzenie losowe z powrotem do średniej, krok co 100 m.
  let x=0;const dod=(m,t)=>{for(let i=0;i<m/100;i++){x=.93*x+gauss()*plywanie*.37;kroki.push({m:100,tempo:Math.round(t*(1+x))})}}
  if(blok){dod(2000,b+60);dod(4000+Math.round(r()*40)*100,b-15);dod(1800,b+65)}else dod(n*1000,b)
  const p=przebieg(czytajPrzebieg(doFit({...zbuduj(kroki,{ziarno:nr}),lapy:[]}),'x.fit'),0),w={dostawca:'fit',id:'n',wersja:1,utc:p.utc,dzien:'2026-10-03',grupa:'bieg',metry:Math.round(p.metry),czas:Math.round(p.czas),rodzaj:null};return calaAnaliza({wpis:w,przebieg:p}).raport
}
export function pomiar(ile=60){const w=[];for(const plywanie of [.02,.04,.06]){const c=Array.from({length:ile},(_,i)=>nierowny(i,{plywanie})),b=Array.from({length:ile},(_,i)=>nierowny(i,{plywanie,blok:true}));w.push({plywanie,ile,ciagle:{falszywaSeria:c.filter(r=>r.powtorzenia).length,falszywaCzescGlowna:c.filter(r=>r.czesci).length,zwolnienie:c.filter(r=>r.tempo.zwolnienie).length,jestStrata:c.filter(r=>r.strata.lista?.length).length},zCzesciaGlowna:{znaleziona:b.filter(r=>r.czesci).length,wzietaZaSerie:b.filter(r=>r.powtorzenia).length}})}return w}
if(process.argv[1]?.endsWith('nierowne-biegi.mjs'))for(const x of pomiar(+(process.argv[2]??60)))console.log(JSON.stringify(x))
