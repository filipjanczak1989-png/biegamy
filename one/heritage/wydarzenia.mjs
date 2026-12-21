import {wyjasnij} from './akcje.mjs'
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
  const swiaty=ulice.SWIATY.filter(w=>w.obraz).map(({id,nazwa,opis,obraz})=>({id,nazwa,opis,obraz}))
  return {mikolajki,wyzwania,swiaty,przyklady:przyklady.map((u,i)=>({
    id:u.id,nazwa:u.nazwa,forma:u.forma,poziom:stan.poziomy[i],cel:u.cel_km,km:u.suma_km
  }))}
}

// Tylko zatwierdzony odczyt organizatora. Wersja publiczna nie zawiera list osób.
export function ulica(k,d){
  const poziomy=ulice.POZIOMY.map(({nr,nazwa,opis,odblokowuje})=>({nr,nazwa,opis,odblokowuje}))
  if(!d)return {poziomy,ulica:null}
  wymagaj(d.org===k.org&&d.zatwierdzone===true&&typeof d.nazwa==='string'&&d.nazwa.trim())
  const {raport,statystyki}=d
  const liczby={}
  for(const pole of ['uczestnicy','druzyny','sponsorzy','deklaracje','potwierdzoneWplaty']){
    const n=statystyki?.[pole]??null
    wymagaj(n===null||Number.isSafeInteger(n)&&n>=0)
    liczby[pole]=n
  }
  wymagaj(['przed','otwarte','archiwum'].includes(raport.stan)&&Number.isSafeInteger(d.celM)&&d.celM>0)
  const metry=raport.metry
  wymagaj(metry===null||Number.isSafeInteger(metry)&&metry>=0)
  const stan={status:({przed:'przed',otwarte:'trwa',archiwum:'zakonczona'})[raport.stan],
    cel_km:d.celM/1000,suma_km:metry===null?null:metry/1000,firmy_n:liczby.sponsorzy}
  const pochodzenie=wyjasnij(raport)
  const brutto=pochodzenie.brutto
  if(brutto)wymagaj(['gps','sprzet','recznie'].every(x=>Number.isSafeInteger(brutto[x])&&brutto[x]>=0))
  return {poziomy,ulica:{nazwa:d.nazwa,stan:raport.stan,poziom:ulice.poziomUlicy(stan),
    celM:d.celM,metry,procent:metry===null?null:ulice.procent(stan),liczby,
    zrodla:brutto?{gps:brutto.gps,sprzet:brutto.sprzet,recznie:brutto.recznie,ponadLimity:pochodzenie.ponadLimity}:null}}
}
