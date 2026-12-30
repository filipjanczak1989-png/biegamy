// Przebieg audytu matematyki Sports Brain II. Wejście i oczekiwania pochodzą z wzorzec-sb2.json (Python, ułamki zwykłe, bez plików One).
// Tu nie ma żadnego wzoru: adapter podaje wejście mechanizmowi One albo kalkulatorowi i oddaje jego liczby pod nazwami z wzorca.
// Przypadek z polem znane opisuje rozjazd we wspólnym silniku, którego ten moduł nie poprawia: ma się nie zgadzać i jest liczony osobno.
// Uruchomienie: node odbior/odbior-sb2.mjs [--wszystko]   WYNIK=plik.json zapisuje pełny wynik.
import {readFileSync,writeFileSync} from 'node:fs'
import {tempoZPomiaru,pomiarTempa,tempoSpokojnych,porownywalneTempo} from '../../rodzaje.mjs'
import {punkty,rodzajWagi,sygnaly,zDziennika,prognozy} from '../../forma.mjs'
import {formaSeria,monotoniaIStrain} from '../../../supabase/functions/_shared/reguly-treningow.mjs'
import {naDystansie} from '../../rekordy.mjs'
import {miedzyczasy,godzinowy} from '../../wyscig.mjs'
import {miary} from '../../przebieg.mjs'
import '../../../js/riegel.js'
import {wywolaj} from '../kalkulator.mjs'
import {dodaj} from '../dziennik.mjs'

const DZIS='2026-12-20'
const ADAPTERY={
  kalk:({funkcja,argumenty})=>{
    const w=wywolaj(funkcja,argumenty),o={stan:w.stan}
    for(const l of w.liczby??[]){o[l.nazwa]=[l.wartosc,l.zapis];if(l.niepewnosc?.stan==='przedział'){o[l.nazwa+'#od']=l.niepewnosc.od;o[l.nazwa+'#do']=l.niepewnosc.do;o[l.nazwa+'#przedzial']=true}}
    if(w.tabela){o['T:len']=w.tabela.length;o['T:last:narastajaco']=w.tabela.at(-1)?.narastajaco;o['T:0:sekundy']=w.tabela[0]?.sekundy}
    return o
  },
  'one.tempoZPomiaru':w=>({tempo:tempoZPomiaru(w)}),
  'one.pomiarTempa':({wpisy})=>{const p=pomiarTempa(wpisy);return {calkowite:p.calkowite.tempo,wRuchu:p.wRuchu.tempo,zastepcze:p.zastepcze.tempo,podstawa:p.zastepcze.podstawa,postojeStan:p.postoje.stan,postojeSekundy:p.postoje.sekundy}},
  'one.tempoSpokojnych':({wpisy,min})=>{const t=tempoSpokojnych(wpisy,min);return {tempo:t?.tempo??null,podstawa:t?.podstawa??null,biegow:t?.biegow??null}},
  'one.porownywalneTempo':({wpisy})=>{const p=porownywalneTempo(wpisy);return {podstawa:p.podstawa,razem:p.razem(wpisy)}},
  'one.punkty':w=>({punkty:punkty(w)}),
  'one.formaSeria':({logi,koniec,dni})=>{
    const x=formaSeria(logi.map(([d,t,m])=>({training_type:rodzajWagi(t),duration:String(m),logged_at:d})),{koniec:new Date(koniec+'T12:00:00Z'),dni}),o=x.seria.at(-1)
    return {ctl:x.ctl,atl:x.atl,tsb:x.tsb,ctl1:o.ctl,atl1:o.atl,tsb1:o.tsb,seed:x.seed,blok:x.blok_start}
  },
  'one.monotonia':({dni})=>{const m=monotoniaIStrain(dni);return {monotonia:m.monotonia_7d,strain:m.strain_7d}},
  'one.lancuch.monotonia':({dni})=>{const m=monotoniaIStrain(dni);return {sygnal:sygnaly({wpisy:[],forma:{stan:'policzona',dzis:{tsb:0},monotonia_7d:m.monotonia_7d},dzis:DZIS}).some(s=>s.rodzaj==='mało zróżnicowany tydzień'),dokladna:undefined}},
  'one.sygnaly.wzrost':({tygodnie,teraz})=>{
    const bieg=(dzien,metry)=>metry>0?[{grupa:'bieg',dzien,metry,czas:metry*.3,rodzaj:'Spokojny'}]:[]
    const wpisy=[...bieg(dodaj(DZIS,-3),teraz),...tygodnie.flatMap((m,i)=>bieg(dodaj(DZIS,-10-7*i),m))]
    return {sygnal:sygnaly({wpisy,forma:null,dzis:DZIS}).some(s=>s.rodzaj==='szybki wzrost kilometrów')}
  },
  'one.sygnaly.forma':({tsb,monotonia})=>{const l=sygnaly({wpisy:[],forma:{stan:'policzona',dzis:{tsb},monotonia_7d:monotonia},dzis:DZIS});return {zmeczenie:l.some(s=>s.rodzaj==='zmęczenie wyraźnie nad formą'),monotonia:l.some(s=>s.rodzaj==='mało zróżnicowany tydzień')}},
  'one.naDystansie':({metry,m})=>({tak:naDystansie(metry,m)}),
  'one.zDziennika':({wpisy})=>{const r=zDziennika(wpisy);return Object.fromEntries(['5 km','10 km','półmaraton','maraton'].flatMap(n=>[[n,r[n]?.czas??null],[n+'#dzien',r[n]?.dzien??null]]))},
  'one.prognozy':({wyniki,dzis})=>Object.fromEntries(prognozy(wyniki,dzis).map(p=>[p.dystans,p.od===null?null:[p.od,p.do]])),
  'one.riegel':({czas,z,na})=>({czas:globalThis.BM_RIEGEL.przelicz(czas,z,na)}),
  'one.miedzyczasy':a=>{const m=miedzyczasy(a),o=m.odcinki;return {n:o.length,suma:o.reduce((n,x)=>n+x.sekundy,0),pierwszy:o[0].sekundy,ostatni:o.at(-1).sekundy,tempo:m.tempo,zPostojami:m.zPostojami,koniec:o.at(-1).narastajaco}},
  'one.godzinowy':a=>{const g=godzinowy(a);return {tempo:g[0].tempo,pierwsza:g[0].metry,ostatnia:g.at(-1).metry}},
  'one.miary':({probki,czas,przerwy,od,do:koniec})=>{
    const p={probki,czas,metry:probki.at(-1).d,przerwy:przerwy.map(([a,b])=>({od:a,do:b})),ma:{wysokosc:probki.some(x=>x.wys!==undefined)}},m=miary(p,od,koniec)
    return {ruch:m.ruch,metry:m.metry,tempo:m.tempo,tempoCalkowite:m.tempoCalkowite,tetno:m.tetno?.srednia??null,pokrycie:m.tetno?.pokrycie??null,wGore:m.wGore,wDol:m.wDol}
  },
}
const blisko=(a,b,tol)=>typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(b))
function porownaj(p,jest){
  const tol=p.tol??(p.cel==='kalk'?6e-4:1e-9),bledy=[]
  for(const [k,chce] of Object.entries(p.oczekiwane)){
    const ma=jest[k]
    if(k==='stan'&&chce===null||k==='dokladna')continue
    if(chce===null){if(ma!==null&&ma!==undefined&&!(Array.isArray(ma)&&ma[0]===null))bledy.push(k+': ma nie być liczby, jest '+JSON.stringify(ma))}
    else if(Array.isArray(chce)&&p.cel==='kalk'){
      if(!Array.isArray(ma)){if(chce[0]!==null)bledy.push(k+': brak liczby');continue}
      if(chce[0]===null?ma[0]!==null:!blisko(ma[0],chce[0],tol))bledy.push(k+': wartość '+ma[0]+', oczekiwana '+chce[0])
      if(chce[1]!==null&&ma[1]!==chce[1])bledy.push(k+': zapis „'+ma[1]+'”, oczekiwany „'+chce[1]+'”')
    }
    else if(Array.isArray(chce)){if(!Array.isArray(ma)||ma.length!==chce.length||ma.some((x,i)=>x!==chce[i]))bledy.push(k+': '+JSON.stringify(ma)+', oczekiwane '+JSON.stringify(chce))}
    else if(typeof chce==='number'){if(!blisko(ma,chce,tol))bledy.push(k+': '+ma+', oczekiwane '+chce)}
    else if(ma!==chce)bledy.push(k+': '+JSON.stringify(ma)+', oczekiwane '+JSON.stringify(chce))
  }
  return bledy
}
export function przebieg(plik=new URL('./wzorzec-sb2.json',import.meta.url)){
  const {przypadki}=JSON.parse(readFileSync(plik,'utf8'))
  return przypadki.map(p=>{
    let bledy
    try{bledy=porownaj(p,ADAPTERY[p.cel](p.wejscie))}catch(e){bledy=['wyjątek: '+e.message]}
    return {id:p.id,grupa:p.grupa,nazwa:p.nazwa,cel:p.cel,znane:p.znane??null,zgodny:!bledy.length,bledy}
  })
}
if(import.meta.url==='file://'+process.argv[1]){
  const w=przebieg(),grupy=Map.groupBy(w,x=>x.grupa)
  for(const [g,l] of grupy)console.log(g,l.filter(x=>x.zgodny).length+'/'+l.length)
  for(const x of w)if(!x.zgodny||process.argv.includes('--wszystko'))console.log((x.zgodny?'ok   ':x.znane?'ZNANE ':'ROZJAZD ')+x.id+' '+x.nazwa+(x.znane?' ['+x.znane+']':'')+x.bledy.map(b=>'\n      '+b).join(''))
  const zle=w.filter(x=>!x.zgodny&&!x.znane),znane=w.filter(x=>x.znane)
  console.log('razem '+w.length+', zgodne '+w.filter(x=>x.zgodny).length+', rozjazdy znane '+znane.filter(x=>!x.zgodny).length+', rozjazdy nieopisane '+zle.length+(znane.some(x=>x.zgodny)?', znane, które się zgadzają: '+znane.filter(x=>x.zgodny).map(x=>x.id).join(' '):''))
  if(process.env.WYNIK)writeFileSync(process.env.WYNIK,JSON.stringify(w,null,1))
  process.exitCode=zle.length?1:0
}
