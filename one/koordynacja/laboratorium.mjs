// Przełączniki laboratoryjne nowych technologii i rejestr zewnętrznych zależności (RC XVI, zasada radaru z ZASADY.md).
// node one/koordynacja/laboratorium.mjs           wypisuje rejestr jako tabelę i zapisuje ZEWNETRZNE.md
// Moduł, który przyjdzie z laboratorium, pyta wlaczone('BM_LAB_MAPY'). Bez jawnej jedynki, w Becie i na danych osób odpowiedź brzmi: nie.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export const rejestr=JSON.parse(readFileSync(new URL('./zewnetrzne.json',import.meta.url),'utf8'))
export const PRZELACZNIKI=Object.freeze([...new Set(rejestr.pozycje.map(p=>p.przelacznik).filter(Boolean))])
export function wlaczone(nazwa,{env=process.env,laboratorium=false,daneOsob=true}={}){
  if(!PRZELACZNIKI.includes(nazwa))throw Error('Nieznany przełącznik: '+nazwa)
  return laboratorium===true&&daneOsob===false&&env[nazwa]==='1'&&rejestr.pozycje.some(p=>p.przelacznik===nazwa&&p.stan==='laboratorium')
}
const STAN={'w-produkcie':'w One','laboratorium':'laboratorium','wstrzymane':'wstrzymane'}
export function tabela(){
  const w=['# Zewnętrzne zależności','','Plik powstaje z `zewnetrzne.json` poleceniem `node one/koordynacja/laboratorium.mjs`. Sprawdzono '+rejestr.sprawdzono+'. To przegląd techniczny, nie porada prawna.','',rejestr.zasada,'','| Co | Stan | Opiekun | Licencja | Rozmiar | Przełącznik |','|---|---|---|---|---|---|']
  for(const p of rejestr.pozycje)w.push('| '+[p.nazwa,STAN[p.stan],p.opiekun,p.licencja,p.rozmiar,p.przelacznik?'`'+p.przelacznik+'`':'brak'].join(' | ')+' |')
  for(const p of rejestr.pozycje.filter(p=>p.stan!=='w-produkcie'||p.otwarte.length)){
    w.push('','## '+p.nazwa,'','- Miejsce w One: '+p.miejsce+'.','- Sieć: '+p.siec+'.','- Utrzymanie: '+p.utrzymanie+'.','- Wycofanie: '+p.wycofanie+'.')
    if(p.otwarte.length)w.push('- Otwarte:',...p.otwarte.map(x=>'  - '+x+'.'))
  }
  return w.join('\n')+'\n'
}
if(process.argv[1]===fileURLToPath(import.meta.url)){writeFileSync(new URL('./ZEWNETRZNE.md',import.meta.url),tabela());console.log('Zapisano ZEWNETRZNE.md, pozycji: '+rejestr.pozycje.length)}
