// Siedem niesłusznych odznak, które zostały po łatkach 01–03 (Sports Brain VI, ziarno 2026): w którym okresie, o ile i przez które biegi.
// Uruchomienie: TZ=Europe/Warsaw node odbior/siedem-przypadkow.mjs [plik wyniku]
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {zbadaj,poPytaniu,bieg} from './badaj-prog.mjs'
import {osobaPieciuLat,KONIEC} from './piec-lat-dane.mjs'
import {osiagniecia,dzienWarszawy,poniedzialek,REGULY} from '../odznaki-okresy.mjs'
export const OSOBY=[3,189,246,321,427,434,471]
const nrW=id=>+id.split('-')[1]
export function przypadek(nr,ziarno=2026){
  const o=osobaPieciuLat(nr,{ziarno}),l=poPytaniu(o),P=new Map(o.prawda.map(x=>[x.nr,x])),pom=new Map(o.pomiary.map(p=>[p.id,p]))
  return zbadaj(nr,ziarno).filter(x=>x.tryb==='po poprawce i pytaniu'&&x.rodzaj==='niezasłużona').map(z=>{
    const a=osiagniecia(l.map(bieg),{teraz:KONIEC}).find(x=>x.id===z.id),okres=REGULY.tydzien[z.id]?'tydzien':'miesiac',w=l.filter(p=>{const d=dzienWarszawy(p.utc);return (okres==='tydzien'?poniedzialek(d):d.slice(0,7)+'-01')===a.od})
    const biegi=w.map(p=>{const t=P.get(nrW(p.id)),q=pom.get(p.id),ile=w.filter(y=>nrW(y.id)===nrW(p.id)).length;return {dzien:dzienWarszawy(p.utc),urzadzenie:p.id.split('-')[2],zmierzone:p.metry,prawdziwe:t.rower?0:t.metry,rower:t.rower,...(ile>1?{czesci:ile}:{}),...(q.poprawki.length?{poprawiony:true}:{}),drugiPomiar:o.pomiary.some(y=>y.id!==p.id&&nrW(y.id)===nrW(p.id))}})
    const widziane=new Set(),prawda=w.reduce((n,p)=>{const k=nrW(p.id);if(widziane.has(k))return n;widziane.add(k);return n+(P.get(k).rower?0:P.get(k).metry)},0),zm=w.reduce((n,p)=>n+p.metry,0)
    return {osoba:nr,odznaka:z.id,przyczyna:z.powod,okres:a.od,dzien:a.dzien,progM:z.progM,zmierzone:zm,prawdziwe:prawda,biegow:w.length,nadmiarProc:+((zm/prawda-1)*100).toFixed(2),najwieksze:biegi.map(b=>({...b,roznica:b.zmierzone-b.prawdziwe})).sort((x,y)=>Math.abs(y.roznica)-Math.abs(x.roznica)).slice(0,4)}
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const w=OSOBY.flatMap(n=>przypadek(n));console.log(JSON.stringify(w,null,1));if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(w,null,1)+'\n')}
