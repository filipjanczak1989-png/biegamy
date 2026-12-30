// Obciążenie obliczeniowe analizy sezonu dla 500 osób (Sports Brain III). 24 profile × ziarna = 500 różnych sezonów; dla każdej osoby komplet
// siedmiu narzędzi sezonu, stan wiedzy i pakiet dla modelu. Pomiar jednego procesu Node w tym kontenerze: to nie jest prognoza serwera ani telefonu.
// node --expose-gc one/sport-science/odbior/obciazenie-500.mjs [--zapisz]
import {writeFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {PROFILE_SEZONU,sezon} from '../profile-sezon.mjs'
import {krok,nowyRejestr} from '../rozmowa.mjs'
import {NARZEDZIA_SEZONU} from '../sezon.mjs'
import {stanWiedzy} from '../stan-wiedzy.mjs'
import {pakietDlaModelu,rozmiar} from '../pakiet.mjs'
const ARG={sezon_gdyby:{wariant:'wykonane'}},zgody={model:true,sport:true,zdrowie:false},kw=(l,p)=>{const s=[...l].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(p*s.length))]},r2=x=>Math.round(x*100)/100
export function pomiar(osob=500){
  const gc=globalThis.gc??(()=>{});gc();const pam0=process.memoryUsage(),t0=performance.now(),gen=[],zimne=[],cieple=[],pierwsze=[],stanMs=[];let zapisy=0,jednostki=0,wynikow=0,tokeny=0,bledy=0
  for(let i=0;i<osob;i++){
    const g0=performance.now(),dane=sezon(PROFILE_SEZONU[i%PROFILE_SEZONU.length],{ziarno:i});gen.push(performance.now()-g0);zapisy+=dane.zapisy.length;jednostki+=dane.jednostki.length
    const a0=performance.now();let rej=nowyRejestr(),pierwszy=null
    for(const n of NARZEDZIA_SEZONU){const k0=performance.now(),k=krok(rej,n.nazwa,ARG[n.nazwa]??{},{dane});if(pierwszy===null)pierwszy=performance.now()-k0;rej=k.rejestr;wynikow++;if(k.wynik.stan==='błąd wywołania')bledy++;tokeny+=rozmiar(pakietDlaModelu(k.wynik,{zgody})).tokeny}
    zimne.push(performance.now()-a0);pierwsze.push(pierwszy)
    const c0=performance.now();for(const n of NARZEDZIA_SEZONU)krok(rej,n.nazwa,ARG[n.nazwa]??{},{dane});cieple.push(performance.now()-c0)
    const s0=performance.now();stanWiedzy(dane);stanMs.push(performance.now()-s0)
  }
  const razem=performance.now()-t0,pam1=process.memoryUsage();gc();const pam2=process.memoryUsage(),S=l=>l.reduce((a,b)=>a+b,0),opis=l=>({mediana:r2(kw(l,.5)),p95:r2(kw(l,.95)),najwiecej:r2(Math.max(...l)),suma:r2(S(l))})
  return {opis:'Jeden proces Node, jeden wątek, dane syntetyczne w pamięci; bez sieci, bazy, modelu i odczytu z dysku. Czasy w milisekundach.',osob,profili:PROFILE_SEZONU.length,zapisow:zapisy,jednostekPlanu:jednostki,wynikowNarzedzi:wynikow,bledowWywolania:bledy,
    generowanieDanych:opis(gen),siedemNarzedziPierwszyRaz:opis(zimne),pierwszeNarzedzieZPrzygotowaniem:opis(pierwsze),siedemNarzedziPonownie:opis(cieple),stanWiedzy:opis(stanMs),calyPrzebiegMs:r2(razem),
    analizaNaOsobeMs:r2(S(zimne)/osob),osobNaSekundeJedenWatek:Math.round(osob/(S(zimne)/1000)),pakietyDlaModeluTokenySrednioNaWynik:Math.round(tokeny/wynikow),
    pamiec:{stertaPrzedMB:r2(pam0.heapUsed/1048576),stertaPoMB:r2(pam1.heapUsed/1048576),stertaPoZwolnieniuMB:r2(pam2.heapUsed/1048576),rssMB:r2(pam1.rss/1048576),zwalnianieWymuszone:!!globalThis.gc}}
}
// Symulacja zgłoszenia SB3-01 bez zmiany wspólnego pliku: formater dat tworzony raz na zestaw opcji zamiast przy każdym wywołaniu kluczDaty.
function zPamieciaFormatera(){const O=Intl.DateTimeFormat,p=new Map;Intl.DateTimeFormat=function(...a){const k=JSON.stringify(a);if(!p.has(k))p.set(k,new O(...a));return p.get(k)}}
if(import.meta.url==='file://'+process.argv[1]){
  const sym=process.argv.includes('--pamiec-formatera');if(sym)zPamieciaFormatera()
  pomiar(48);const w={wariant:sym?'symulacja SB3-01: formater dat z pamięci (wspólny plik bez zmian)':'stan obecny',...pomiar(500)},{version:node}=process,srodowisko={node,platforma:process.platform+'/'+process.arch,rdzenie:(await import('node:os')).cpus().length}
  const calosc={...w,srodowisko,uwaga:'Pierwsze 48 osób policzono wcześniej na rozgrzewkę i odrzucono. Czasy zależą od maszyny: liczby porządkowe (osoby, zapisy, wyniki) są powtarzalne, czasy nie.'}
  console.log(JSON.stringify(calosc,null,1));if(process.argv.includes('--zapisz'))writeFileSync(new URL(sym?'./obciazenie-500-sb3-01.json':'./obciazenie-500.json',import.meta.url),JSON.stringify(calosc,null,1)+'\n')
}
