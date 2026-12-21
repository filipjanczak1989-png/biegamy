import '../../js/bieg.mjs'
import {miasto} from './postep.mjs'
import {wyzwania} from '../odznaki.mjs'
import {wymagaj} from './reguly.mjs'

const bieg=globalThis.BM_BIEG_REAL
const ulice=globalThis.BM_MIASTO
// Wyłącznie projekcja zakończonych biegów. Nie wyprowadzamy miejsca z samego ukończenia.
export function archiwumBiegu(dane,uczestnik=null){
  wymagaj(dane?.faza==='zakonczony'&&typeof dane.nazwa==='string'&&dane.nazwa.trim())
  const dystanse=bieg.dystanseBiegu(dane)
  wymagaj(dystanse.length&&!bieg.zapisyOtwarte(dane))
  const opis={nazwa:dane.nazwa,dystanse:bieg.dystanseSlownie(dystanse),zapisy:false}
  if(!uczestnik)return opis
  wymagaj(['gps','recznie','sprzet'].includes(uczestnik.zrodlo))
  const stan=bieg.stanWyniku(uczestnik,dane)
  return {...opis,stan,wynik:stan==='gotowy'?bieg.wynikNaDystans(uczestnik,dane):null}
}
export function dziedzictwo(){
  // Identyfikator i dystans z 20261218_akcja_bieg_v8_profil.sql.
  const mikolajki=archiwumBiegu({nazwa:'Wirtualny Bieg Mikołajkowy',faza:'zakonczony',dystanse_km:[5]})
  const przyklady=ulice.PRZYKLADY
  const stan=miasto(przyklady)
  return {mikolajki,wyzwania,przyklady:przyklady.map((u,i)=>({
    id:u.id,nazwa:u.nazwa,forma:u.forma,poziom:stan.poziomy[i],cel:u.cel_km,km:u.suma_km
  }))}
}
