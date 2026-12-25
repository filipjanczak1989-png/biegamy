import {mock} from 'node:test'
import {swiat} from './swiat-fit.mjs'
import {SYSTEM} from '../genesis/genesis.mjs'

// Czas odpowiedzi ekranów trenera przy 10, 50, 100, 250 i 500 zmyślonych zawodnikach. Każdy ma cztery treningi w dzienniku i dwa własne w planie.
// node --no-warnings convergence/pomiar-zespolu.mjs [największa grupa]
const sprzataj=[],x=await swiat({mock,after:f=>sprzataj.push(f)},{srodowisko:{beta:'Zamknięta Beta'}}),{g}=x,{ok}=x.s,max=Number(process.argv[2]??500)
const ID=n=>String(n).padStart(32,'0'),mediana=l=>[...l].sort((a,b)=>a-b)[l.length>>1]
const zmierz=async(typ,q,s)=>{
  const l=[]
  let bajty=0
  for(let i=0;i<5;i++){const t=performance.now(),r=await ok(typ,q,s);l.push(performance.now()-t);bajty=JSON.stringify(r).length}
  return Math.round(mediana(l))+' ms, '+Math.round(bajty/1024)+' KB'
}
try{
  let jest=0,nr=0
  for(const cel of [10,50,100,250,500].filter(n=>n<=max)){
    for(;jest<cel;jest++){
      const id='m'+jest
      g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+jest})
      g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
      g.polaczZTrenerem('ewa',{org:'bm',zawodnik:id,trener:'piotr'})
      g.udzielZgody(id,{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi'],tekst:'proba-zgody'})
      const s=await x.wejdz(id)
      for(const dzien of ['2026-12-08','2026-12-15','2026-12-21','2026-12-22'])await ok('zapiszAktywnosc',{id:ID(++nr),wersja:0,rodzaj:'Rower',dzien,minuty:60,metry:25000},s)
      for(const [i,data] of ['2026-12-24','2026-12-26'].entries())await ok('wlasnyTrening',{id:null,wersja:i,data,typ:'Spokojny bieg',metry:8000},s)
    }
    const p=await x.wejdz('piotr','trener'),w={}
    w['Zespół']=await zmierz('panelTrenera',{strona:0},p)
    w['Szukaj']=await zmierz('panelTrenera',{szukaj:'osoba 7',strona:0},p)
    w['Bez planu, od nazwy']=await zmierz('panelTrenera',{filtr:['bez planu'],sortuj:'nazwa',strona:0},p)
    w['Poranny przegląd']=await zmierz('porannyBrief',{},p)
    w['Kalendarz zespołu, 4 tygodnie']=await zmierz('kalendarzZespolu',{od:'2026-12-21',dni:28},p)
    w['Podsumowanie grupy']=await zmierz('zestawienieZespolu',{od:'2026-12-14',do:'2026-12-20'},p)
    console.log(cel+' osób · '+Object.entries(w).map(([k,v])=>k+' '+v).join(' · '))
  }
}finally{for(const f of sprzataj.reverse())await f()}
