// Symulator maszyn, czujników i lustra. Mówi publicznym kontraktem urządzeń, więc jest też wzorem dla prawdziwego adaptera.
// Zawsze przedstawia się jako „symulator …” i dlatego żaden jego wynik nie trafia do sezonu areny ani do dziennika jako pomiar.
//   node one/studio/symulator.mjs <adres> <kod parowania> <bieznia|rower|orbitrek|wioslarz|sila|lustro|czujnik> [tempo 0,5–2]
import {pathToFileURL} from 'node:url'
import {WIELKOSCI,SRODOWISKO,WERSJA} from './kontrakt.mjs'

const JEDNOSTKI={...WIELKOSCI,...SRODOWISKO},fala=(t,okres,faza=0)=>Math.sin(2*Math.PI*(t/okres+faza)),r=(x,m=10)=>Math.round(x*m)/m
// Każdy model dostaje czas pracy w sekundach i oddaje bieżące wielkości. Dystans narasta osobno, z prędkości.
export const MODELE={
  bieznia:(t,s)=>({predkosc:r(9.5*s+fala(t,95)),nachylenie:1,kadencja:Math.round(164+4*fala(t,60))}),
  rower:(t,s)=>({predkosc:r(27*s+2*fala(t,80)),kadencja:Math.round(82+5*fala(t,50)),moc:Math.round(145*s+20*fala(t,80))}),
  orbitrek:(t,s)=>({predkosc:r(8*s+.6*fala(t,70)),kadencja:Math.round(62+3*fala(t,40))}),
  wioslarz:(t,s)=>({predkosc:r(13*s+fala(t,75)),kadencja:Math.round(25+2*fala(t,45)),moc:Math.round(130*s+15*fala(t,75))}),
  sila:(t,s)=>({ciezar:r(35*s,2),powtorzenia:Math.floor(t/4)}),
  czujnik:(t,s)=>({temperatura:r(20.8+.8*fala(t,3600)),wilgotnosc:Math.round(46+4*fala(t,2700)),co2:Math.round(780*s+160*fala(t,3000)),osoby:Math.max(0,Math.round(14*s+5*fala(t,2400)))})
}
export function maszyna(rodzaj,{tempo=1,faza=0}={}){
  let dystans=0,poprzednio=0
  const model=MODELE[rodzaj]
  return {
    rodzaj,zdarzenie:rodzaj==='czujnik'?'srodowisko':rodzaj==='lustro'?'cwiczenie':'pomiar',
    raport(){const z=rodzaj==='lustro'?['powtorzenia']:[...Object.keys(model(1,tempo)),...(['sila','czujnik'].includes(rodzaj)?[]:['dystans'])];return {adapter:'symulator '+rodzaj+' 1.0',zdolnosci:z,sygnal:Math.round(88+8*fala(faza*100,37)),blad:null,jednostki:Object.fromEntries(z.map(w=>[w,JEDNOSTKI[w][0]]))}},
    dane(sekundy){
      if(rodzaj==='lustro')return {powtorzen:Math.floor(sekundy/3.5),pewnosc:Math.round(86+8*fala(sekundy,20)),zakres:'pelny'}
      const w=model(sekundy+faza*600,tempo)
      if(w.predkosc!==undefined){dystans+=w.predkosc/3.6*Math.min(60,Math.max(0,sekundy-poprzednio));poprzednio=sekundy;w.dystans=Math.round(dystans)}
      return {wartosci:w}
    }
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [adres,kod,rodzaj,tempo]=process.argv.slice(2)
  if(!adres||!kod||rodzaj!=='lustro'&&!MODELE[rodzaj]){console.error('Użycie: symulator.mjs <adres> <kod> <'+[...Object.keys(MODELE),'lustro'].join('|')+'> [tempo]');process.exit(2)}
  const wyslij=async q=>{const o=await fetch(adres+'/v1',{method:'POST',headers:{'Content-Type':'application/json',Origin:new URL(adres).origin},body:JSON.stringify({typ:'urzadzenie',q:{wersja:WERSJA,...q}}),signal:AbortSignal.timeout(5000)}),d=await o.json().catch(()=>({}));if(!o.ok)throw Object.assign(Error(d.opis??String(o.status)),{kod:o.status});return d}
  const {zeton}=await wyslij({paruj:kod}),m=maszyna(rodzaj,{tempo:Number(tempo)||1})
  let nr=0,raport=0,start=Date.now(),seria=null
  const zdarzenie=(typ,dane)=>wyslij({zeton,nr:nr=Math.max(nr+1,Date.now()),zdarzenie:typ,dane})
  console.log('sparowano')
  for(;;){
    // Zerwane łącze nie kończy pracy. Po powrocie liczy się przyrost licznika, więc nic się nie dubluje.
    try{
      if(Date.now()-raport>10000){const o=await zdarzenie('obecnosc',{stan:'gotowe',program:'symulator'});await zdarzenie('raport',m.raport());raport=Date.now();if(o.polecenia.some(p=>p.typ==='stop'))console.log('stop z panelu: ekran potwierdza, maszyną steruje tylko człowiek')}
      const o=await zdarzenie(m.zdarzenie,m.dane((Date.now()-start)/1000))
      // Lustro liczy każdą serię od zera. O tym, że seria trwa, mówi serwer, bo zaczyna ją człowiek.
      if(o.stan?.sila&&(o.stan.sila.etap!=='seria'||seria!==o.stan.sila.seria)){seria=o.stan.sila.etap==='seria'?o.stan.sila.seria:null;start=Date.now()}
    }catch(e){if(e.kod===401)process.exit(0);raport=0}
    await new Promise(ok=>setTimeout(ok,1000))
  }
}
