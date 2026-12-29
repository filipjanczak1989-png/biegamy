// Adapter egzaminu RC XI do wzorca NR-01. Nie zawiera danych egzaminu: czyta plik przebiegów i zapisuje plik wyników w formacie egzaminu.
// Użycie: node native-run/wzorzec/egzamin-rc11.mjs <wejście.json> <wyjście.json> [<surowe.json>]
// Przebieg zamienia na zdarzenia native-run-v1 tak jak przelicznik dołączony do egzaminu, liczy wzorcem i przepuszcza komunikaty przez filtr bezpieczeństwa.
import {readFileSync,writeFileSync} from 'node:fs'
import {licz} from './silnik.mjs'
import {zdarzenia} from './wieslaw.mjs'
const RODZAJ={warm:'rozgrzewka',recover:'przerwa',work:'praca',cool:'schlodzenie'}
export function przebiegNaZdarzenia(x){
  const zd=[],sygnaly=[]
  let seq=0,przesuniecie=0,t=0,utcOst=0,nr=0
  const daj=(typ,p={})=>zd.push({v:1,nr:++nr,t,typ,...p})
  const odcinki=x.target?[{rodzaj:'bieg',metry:2000,tempo:x.target}]:x.plan.map(a=>({rodzaj:RODZAJ[a.type],metry:a.m}))
  daj('start',{utc:x.points[0][2],plan:odcinki.length?{id:'p1',wersja:1,odcinki}:null})
  for(const [i,ms,utc,lat,lon,dokl] of x.points){
    if(i<=seq)continue
    seq=i
    if(x.controls.some(c=>c[0]==='seq'&&c[1]===i)){const od=t;t+=utc-utcOst;przesuniecie=t-ms;daj('przerwa',{od,do:t,powod:'restart',zegar:'utc'})}
    while(t+1000<=ms+przesuniecie){t+=1000;if(t<ms+przesuniecie)daj('takt')}
    t=ms+przesuniecie
    daj('polozenie',{lat,lon,dokl})
    for(const [kiedy,co] of x.controls){
      if(kiedy!==ms)continue
      if(co==='pause')daj('pauza')
      if(co==='resume')daj('wznow')
      if(co==='healthStop')sygnaly.push({t,rodzaj:'zdrowie'})
    }
    utcOst=utc
  }
  daj('zakoncz',{utc:utcOst})
  return {zd,sygnaly}
}
export function policz(x){
  const {zd,sygnaly}=przebiegNaZdarzenia(x),w=licz(zd),s=w.stan,glos=zdarzenia(w.szczegoly.komunikaty,{celZatwierdzony:!!x.target,sygnaly})
  const ends=x.target?[]:s.odcinki.map(o=>o.tMs)
  // Ostatni odcinek: egzamin dopuszcza 1 m błędu pomiaru, więc gdy do końca planu zabrakło najwyżej metra, końcem jest koniec treningu.
  if(!x.target&&x.plan.length&&ends.length===x.plan.length-1&&x.plan.reduce((n,a)=>n+a.m,0)-s.metryZmierzone-s.metrySzacowane<=1)ends.push(s.czasCalkowityMs)
  return {wynik:{meters:s.metryZmierzone,estimated:s.metrySzacowane,activeMs:s.czasAktywnyMs,gaps:w.szczegoly.luki.razem+s.przerwy.length,ends,
    cues:glos.zdarzenia.filter(z=>z.zdarzenie==='powyzej-celu'||z.zdarzenie==='ponizej-celu').map(z=>[z.t,z.zdarzenie==='powyzej-celu'?'slowDown':'belowTarget'])},
    surowe:{komunikaty:w.szczegoly.komunikaty,wstrzymane:glos.wstrzymane,szczegoly:{czas:w.szczegoly.czas,luki:w.szczegoly.luki,jakosc:w.szczegoly.jakosc}}}
}
if(process.argv[2]){
  const [wejscie,wyjscie,surowe]=process.argv.slice(2),wyniki={},dowody={}
  for(const x of JSON.parse(readFileSync(wejscie,'utf8'))){const p=policz(x);wyniki[x.id]=p.wynik;dowody[x.id]=p.surowe}
  writeFileSync(wyjscie,JSON.stringify(wyniki,null,1)+'\n')
  if(surowe)writeFileSync(surowe,JSON.stringify(dowody)+'\n')
  console.log(Object.keys(wyniki).length+' przebiegów')
}
