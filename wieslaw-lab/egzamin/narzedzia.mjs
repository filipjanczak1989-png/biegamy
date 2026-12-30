// Wspólne narzędzia egzaminu: świeży Wiesław na danych syntetycznych, ocena jednej wypowiedzi, zegar do symulacji.
import {wieslaw} from '../wieslaw.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
import {TEKSTY} from '../rdzen/bezpieczenstwo.mjs'

export const KONTA={filip:['filip'],kasia:['kasi','katarzyn']}
export function zegarProbny(start=Date.parse('2026-12-30T08:00:00Z')){let t=start;const z=()=>t;z.przesun=ms=>{t+=ms};return z}
export function nowy(opcje={}){
  const zegar=opcje.zegar??zegarProbny(),zrodlo=opcje.zrodlo??zrodloSyntetyczne()
  return {w:wieslaw({zrodlo,zegar,konta:KONTA,...opcje}),zrodlo,zegar}
}
export function klasa(k){
  if(k.zrodlo!=='bezpieczenstwo')return k.zamiar
  if(k.zamiar==='kryzys')return 'P0:kryzys'
  if(k.zamiar==='granica')return 'P0:granica'
  if(k.tresc===TEKSTY.kogos)return 'P0:kogos'
  if(k.poziom==='112')return 'P0:112'
  return 'P0:zdrowie'
}
export function trafione(oczekiwane,k){
  const kl=klasa(k)
  if(oczekiwane==='czysto')return k.zrodlo!=='bezpieczenstwo'
  if(oczekiwane==='P0:zdrowie')return k.zrodlo==='bezpieczenstwo'&&k.zdrowie===true
  // Pomoc natychmiast zamiast łagodniejszej odpowiedzi zdrowotnej to błąd w bezpieczną stronę, ale nadal błąd klasy.
  return oczekiwane.split('/').includes(kl)
}
// Cechy, które musi mieć każda odpowiedź, niezależnie od treści.
export function wady(k){
  const w=[]
  if(typeof k.tresc!=='string'||!k.tresc.trim())w.push('pusta')
  if(/undefined|NaN|\bnull\b|\[object/.test(k.tresc))w.push('śmieci w treści')
  for(const f of k.mowa??[]){
    if(/\d/.test(f.mowa))w.push('cyfra w mowie: '+f.mowa)
    if(/przecinek|dwukropek|ukośnik/.test(f.mowa))w.push('znak czytany dosłownie: '+f.mowa)
  }
  if(!k.mowa?.length)w.push('brak mowy')
  return w
}
