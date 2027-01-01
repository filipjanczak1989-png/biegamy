// Zmyślone pliki do odbioru: jeden poranny bieg z telefonu i z zegarka oraz drugi, wieczorny. Data to ostatni dzień, który na pewno już minął, a trasy w nich nie ma.
//   node one/koordynacja/zestaw-probny.mjs <nowy folder>
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {probaFit} from '../syntetyczny-fit.mjs'
const DOBA=86400000,PIERWSZY=Date.parse('2026-03-03T08:00:00Z')
export function zestaw(teraz=Date.now()){
  // Bieg z pliku FIT zaczyna się o 8:00 UTC. Bierzemy ostatni dzień, który na pewno już minął.
  const dni=Math.floor((teraz-PIERWSZY)/DOBA)-1,start=PIERWSZY+dni*DOBA
  const telefon=(nr,utc,metry,czas)=>JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:{sesja:'00000000-0000-4000-8000-'+(String(dni)+nr).padStart(12,'0'),utc,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry,szacowaneM:0,czas,aktywny:czas,ruch:czas,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'zestaw-probny'}},null,1)+'\n'
  return {start,pliki:{
    '1-rano-telefon.json':telefon(1,start+15000,11940,3385),
    '2-rano-zegarek.fit':Buffer.from(probaFit({dni})),
    '3-wieczor-telefon.json':telefon(2,start+10*3600000,5000,1650)}}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const gdzie=process.argv[2]
  if(!gdzie){console.error('Podaj nowy folder.');process.exit(1)}
  mkdirSync(gdzie)
  const {start,pliki}=zestaw()
  for(const [n,t] of Object.entries(pliki))writeFileSync(join(gdzie,n),t)
  console.log('Trzy zmyślone pliki, bieg z '+new Date(start).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'})+'.\nWgraj je w tej kolejności: 1 (Moje konto → Telefon), 2 (Dodaj aktywność → Plik FIT), 3 (Moje konto → Telefon).\nMa wyjść: po pliku 2 pytanie, czy to ten sam bieg, a na końcu dwa biegi, nie trzy.')
}
