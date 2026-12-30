// Port obliczeń sportowych. To NIE jest silnik sportowy: sumowanie, średnia i zapis liczb w notacji One.
// W integracji tę rolę pełnią czeslaw/rachunek.mjs, czeslaw/tempo.mjs i okresy One. Model językowy nigdy nie liczy.
import {km,czas} from '../../one/czeslaw/lokalne.mjs'
export {km,czas}
export const naKm=s=>czas(Math.round(s))+'/km'
export const tempo=(metry,sekundy)=>metry>0&&sekundy>0?sekundy*1000/metry:null
export const tempoWpisu=t=>tempo(t.metry,t.ruch>0?t.ruch:t.czas)
export function suma(wpisy){
  const metry=wpisy.reduce((s,t)=>s+(t.metry??0),0),sek=wpisy.reduce((s,t)=>s+(t.ruch>0?t.ruch:t.czas??0),0)
  return {ile:wpisy.length,metry,czas:sek,tempo:tempo(metry,sek),najdluzszy:wpisy.reduce((n,t)=>!n||t.metry>n.metry?t:n,null)}
}
export const odmiana=(n,jeden,dwa,piec)=>n===1?jeden:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?dwa:piec
export const biegi=n=>n+' '+odmiana(n,'bieg','biegi','biegów')
export const dniSlowem=n=>n+' '+odmiana(n,'dzień','dni','dni')
// Arytmetyka jednostek: tempo z dystansu i czasu albo czas z dystansu i tempa. Wejście od człowieka, wynik policzony tutaj.
export function przelicz({metry,sekundy,tempoS}){
  if(metry>0&&sekundy>0)return {tempo:sekundy*1000/metry}
  if(metry>0&&tempoS>0)return {czas:Math.round(metry/1000*tempoS)}
  return null
}
