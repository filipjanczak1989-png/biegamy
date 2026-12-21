import {nazwaKonta} from '../bilety.mjs'

// Laboratoryjny dostawca: jednorazowy kod wydany przez operatora lokalnego procesu.
// Dowód ma postać "konto:kod". Działa wyłącznie, gdy sesje uruchomiono z laboratorium:true.
export function dostawcaOperatora(bilety,zegar=Date.now){
  return {nazwa:'operator',laboratoryjny:true,sprawdz(dowod){
    if(typeof dowod!=='string')return null
    const i=dowod.indexOf(':')
    if(i<1)return null
    const konto=nazwaKonta(dowod.slice(0,i))
    return konto&&bilety.sprawdz(konto,dowod.slice(i+1))?{konto,wygasa:zegar()+1800000}:null
  }}
}
