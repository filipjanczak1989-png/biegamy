// Manifest przyszłych plików audio Voice Pack PL. Żadne nagranie nie istnieje i żadne nie zostało zamówione ani wygenerowane.
// node wieslaw-lab/voicepack/manifest.mjs --zapisz   zapisuje manifest.json obok tego pliku.
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {bank,KATEGORIE,WERSJA_BANKU} from './bank.mjs'
import {doMowy} from '../rdzen/mowa.mjs'

export function manifest(){
  const wpisy=bank().map(w=>({id:w.id,kategoria:w.kat,typ:w.typ,priorytet:w.priorytet,tekst:w.tekst,sloty:w.sloty,wariantZartobliwy:w.humor,
    sposob:w.sloty.length?'synteza-lokalna':'nagranie',plik:w.sloty.length?null:'audio/pl/wieslaw-v'+WERSJA_BANKU+'/'+w.id+'.ogg',
    mowa:w.sloty.length?null:doMowy(w.tekst),sha256:createHash('sha256').update(w.tekst).digest('hex'),stan:'brak-nagrania'}))
  const kat=Object.fromEntries(Object.entries(KATEGORIE).map(([k,v])=>[k,{opis:v.opis,priorytet:v.priorytet,tekstow:wpisy.filter(w=>w.kategoria===k).length}]))
  return {nazwa:'Wiesław Voice Pack PL',wersja:WERSJA_BANKU,jezyk:'pl-PL',
    format:{propozycja:'Ogg Opus, mono, 24 kHz, około 24 kb/s',uwaga:'format do potwierdzenia z Astrą Cloud III (silnik głosu) i Astrą Lokalną (odsłuch)'},
    stan:'same teksty; żadnego nagrania nie ma, nie zamówiono i nie wygenerowano',
    liczby:{tekstow:wpisy.length,doNagrania:wpisy.filter(w=>w.sposob==='nagranie').length,doSyntezyLokalnej:wpisy.filter(w=>w.sposob==='synteza-lokalna').length,
      znakowDoNagrania:wpisy.filter(w=>w.sposob==='nagranie').reduce((s,w)=>s+w.mowa.length,0)},
    kategorie:kat,wpisy}
}
if(import.meta.url===new URL(process.argv[1]??'','file://').href||process.argv[1]?.endsWith('manifest.mjs')){
  const m=manifest()
  if(process.argv.includes('--zapisz'))writeFileSync(new URL('./manifest.json',import.meta.url),JSON.stringify(m,null,1)+'\n')
  console.log(JSON.stringify(m.liczby),Object.entries(m.kategorie).map(([k,v])=>k+':'+v.tekstow).join(' '))
}
