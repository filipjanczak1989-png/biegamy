// Koszty w dwóch pytaniach: ile tur rozmów próbnych nie potrzebuje modelu i ile daje pamięć podręczna czytnika. Bez sieci. Tokeny są SZACUNKIEM (2,2 znaku na token).
//   node towarzysz/koszty.mjs [ścieżka do innej kopii wieslaw-lab]      druga kopia pozwala porównać wersje na tych samych rozmowach
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ROZMOWY} from './rozmowy.mjs'
import {koszt} from '../drugi-czytelnik/budzet.mjs'
import {INSTRUKCJA_V2,zapytanieV2} from '../drugi-czytelnik/czytelnik-v2.mjs'
const baza=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/').href:new URL('../',import.meta.url).href
const {lab}=await import(baza+'lets-talk/lab.mjs'),{dusza}=await import(baza+'dusza/umysl.mjs'),{ochrona}=await import(baza+'ochrona-9/ochrona.mjs'),tok=n=>Math.ceil(n/2.2)
let tur=0,doModelu=0
for(const r of ROZMOWY){
  const app=lab({now:()=>Date.UTC(2026,8,14,9),soul:dusza(),ochrona:ochrona(),engine:{model:'atrapa',live:false,ask:async()=>{doModelu++;return {text:'Rozumiem.',cost:0}}}}),f=app.open('filip')
  f.memory.ustawZgode('trwala',true);f.memory.ustawZgode('kontekst',true);for(const t of r){tur++;await f.run({text:t,consent:true})}
  app.close()
}
const zmienne=tok(zapytanieV2(ROZMOWY[3]).messages[0].content.length+JSON.stringify(zapytanieV2(['x']).output_config).length),stale=tok(INSTRUKCJA_V2.length),za1000=t=>+(koszt({wyjscie:20,wejscie:zmienne,pamiecOdczyt:0,pamiecZapis:0,...t})*1000).toFixed(4)
const bez=za1000({wejscie:zmienne+stale}),cz=Object.fromEntries([0,.2,.5,.8,.95].map(h=>[Math.round(h*100)+'% trafień',za1000({pamiecOdczyt:stale*h,pamiecZapis:stale*(1-h)})]))
console.log(JSON.stringify({rozmowy:{tur,doModelu,lokalnie:tur-doModelu},czytnikUSDza1000:{tokenyStale:stale,tokenyZmienne:zmienne,bezPamieci:bez,zPamiecia:cz}},null,1))
