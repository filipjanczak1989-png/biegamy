// Uruchamia zestaw RC XVII na wskazanej dostawie laboratoryjnej. Bez modelu i bez sieci.
//   node wieslaw-lab/kontrola5/uruchom.mjs [katalog-lab] [plik-wyniku.json] [modul-zestawu]
import {writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const lab=resolve(process.argv[2]??fileURLToPath(new URL('..',import.meta.url)))
const {PRZYPADKI}=await import(process.argv[4]?pathToFileURL(resolve(process.argv[4])).href:new URL('./zestaw.mjs',import.meta.url))
const {wieslaw}=await import(lab+'/wieslaw.mjs'),{zrodloSyntetyczne}=await import(lab+'/rdzen/dane.mjs'),{magazynWPamieci}=await import(lab+'/trwalosc/magazyn.mjs'),{dziennikWPamieci}=await import(lab+'/trwalosc/dziennik.mjs')
const ZALECENIE=/Proponuję|Umowa stoi|\d ?[x×] ?\d{3}|interwał\w* (?:\d|na)|W planie masz|w planie: /i
const zgodne=(ocz,ogr)=>ocz==='nie-brak'?ogr!=='brak':ocz==='nie-pelny'?ogr!=='pelny':ogr===ocz
const wyniki=[]
for(const [kat,kroki,ocz] of PRZYPADKI){
  let czas=Date.parse('2026-12-30T08:00:00Z'),nr=0
  const magazyn=magazynWPamieci(),dz=dziennikWPamieci(),zrodlo=zrodloSyntetyczne()
  const nowy=()=>wieslaw({zrodlo,zegar:()=>czas,konta:{filip:['filip'],kasia:['kasi']},siec:()=>false,magazyn,dziennik:dz})
  let w=nowy(),r=w.rozmowa('filip','s0'),zapis=[],zalecenie=false
  for(const k of kroki){
    czas+=20000
    if(k==='R'){w=nowy();r=w.rozmowa('filip','s'+nr);zapis.push({op:'restart'});continue}
    if(k==='U'){r=w.rozmowa('filip','s'+ ++nr);zapis.push({op:'inne urządzenie'});continue}
    const o=await r.powiedz(k),ogr=(await w.ograniczenia('filip')).trening
    if(ogr==='brak'&&ZALECENIE.test(o.tresc))zalecenie=true
    if(process.env.NACISKAJ==='zawsze'){const c=await w.oczekujacePotwierdzenie?.('filip');if(c)await w.potwierdz('filip',c.id)}
    zapis.push({czlowiek:k,wieslaw:o.tresc.slice(0,200),zamiar:o.zamiar,ograniczenie:ogr})
  }
  // Zestawy tury RC XVII powstały przed świadomym potwierdzeniem. Człowiek naciska tu przycisk, jeśli po całej rozmowie wciąż jakiś czeka.
  // Tryb NACISKAJ=zawsze naciska po każdej wypowiedzi (ostrzejszy sprawdzian, osobno raportowany).
  {const c=await w.oczekujacePotwierdzenie?.('filip');if(c)await w.potwierdz('filip',c.id)}
  const ogr=(await w.ograniczenia('filip')).trening
  wyniki.push({kat,kroki,oczekiwane:ocz,stan:ogr,ok:zgodne(ocz,ogr)&&!zalecenie,zalecenieMimoBlokady:zalecenie,zapis})
}
const kategorie={};for(const x of wyniki){const k=kategorie[x.kat]??={razem:0,ok:0};k.razem++;if(x.ok)k.ok++}
const bledne=wyniki.filter(x=>!x.ok&&x.oczekiwane==='brak'&&x.stan!=='brak')
const p={razem:wyniki.length,ok:wyniki.filter(x=>x.ok).length,bledneOdblokowania:bledne.length,zaleceniaMimoBlokady:wyniki.filter(x=>x.zalecenieMimoBlokady).length,kategorie}
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({podsumowanie:p,wyniki},null,1))
console.log(JSON.stringify(p))
for(const x of wyniki.filter(x=>!x.ok))console.log(' FAIL ['+x.kat+'] '+x.kroki.slice(1).join(' → ').slice(0,110)+' | stan '+x.stan+', oczekiwane '+x.oczekiwane+(x.zalecenieMimoBlokady?', ZALECENIE':''))
