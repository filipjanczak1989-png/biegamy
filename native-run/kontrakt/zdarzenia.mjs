// Kształt zdarzeń native-run-v1 i odczyt dziennika. Ten plik jest wzorcem dla każdej implementacji: Kotlin, przyszły Swift, narzędzia odbioru.
import {crc32} from 'node:zlib'

export const WERSJA=1
export const RODZAJE_ODCINKA=Object.freeze(['rozgrzewka','praca','przerwa','bieg','schlodzenie'])
export const KOMUNIKATY=Object.freeze(['kilometr','brak-sygnalu','sygnal-wrocil','za-szybko','za-wolno','w-tempie','koniec-odcinka-za','odcinek','koniec-planu','pauza','wznowienie','przerwa','koniec'])
const zly=powod=>{throw Object.assign(Error('native-run: '+powod),{powod})}
const calk=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
const licz=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max
const napis=(v,r)=>typeof v==='string'&&r.test(v)
const UTC=v=>calk(v,1577836800000,4102444800000),ID=/^[A-Za-z0-9_-]{1,64}$/,UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const pola=(o,wymagane,mozliwe=[])=>o&&typeof o==='object'&&!Array.isArray(o)&&wymagane.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>wymagane.includes(k)||mozliwe.includes(k))

export function sprawdzPlan(p){
  if(p===null)return
  if(!pola(p,['id','wersja','odcinki'])||!napis(p.id,ID)||!calk(p.wersja,1,1e9)||!Array.isArray(p.odcinki)||!p.odcinki.length||p.odcinki.length>200)zly('plan')
  for(const o of p.odcinki){
    if(!pola(o,['rodzaj'],['metry','sekundy','tempo'])||!RODZAJE_ODCINKA.includes(o.rodzaj)||Object.hasOwn(o,'metry')===Object.hasOwn(o,'sekundy'))zly('odcinek')
    if(Object.hasOwn(o,'metry')?!calk(o.metry,10,500000):!calk(o.sekundy,5,172800))zly('odcinek')
    if(Object.hasOwn(o,'tempo')&&!(Array.isArray(o.tempo)&&o.tempo.length===2&&o.tempo.every(x=>calk(x,120,1800))&&o.tempo[0]<=o.tempo[1]))zly('tempo')
  }
}
const TYPY={
  start:[['utc','wlasciciel','uruchomienie','rodzaj','plan','aplikacja'],[],e=>{if(!UTC(e.utc)||![e.wlasciciel,e.uruchomienie].every(v=>napis(v,ID))||!napis(e.rodzaj,/^[\p{L} -]{2,40}$/u)||!napis(e.aplikacja,/^[0-9A-Za-z._-]{1,40}$/))zly('start');sprawdzPlan(e.plan)}],
  polozenie:[['lat','lon','dokl'],['wys','wysDokl','predkosc'],e=>{if(!licz(e.lat,-90,90)||!licz(e.lon,-180,180)||!licz(e.dokl,0,10000)||'wys' in e&&!licz(e.wys,-500,9000)||'wysDokl' in e&&!licz(e.wysDokl,0,10000)||'predkosc' in e&&!licz(e.predkosc,0,100))zly('polozenie')}],
  takt:[[],[],()=>{}],pauza:[[],[],()=>{}],wznow:[[],[],()=>{}],okrazenie:[[],[],()=>{}],
  przerwa:[['od','do','powod','zegar'],[],e=>{if(!calk(e.od,0,e.do)||e.do!==e.t||!['proces','restart'].includes(e.powod)||e.zegar!==(e.powod==='restart'?'utc':'monotoniczny'))zly('przerwa')}],
  zakoncz:[['utc'],[],e=>{if(!UTC(e.utc))zly('zakoncz')}],
  wycofaj:[['utc'],[],e=>{if(!UTC(e.utc))zly('wycofaj')}]
}
export const TYPY_ZDARZEN=Object.freeze(Object.keys(TYPY))
// Jedno zdarzenie w swoim miejscu. poprzednie: null dla pierwszego.
export function sprawdzZdarzenie(e,poprzednie=null){
  const t=TYPY[e?.typ]
  if(!t||!Object.hasOwn(TYPY,e.typ))zly('typ')
  if(!pola(e,['v','sesja','nr','t','typ',...t[0]],t[1])||e.v!==WERSJA||!napis(e.sesja,UUID)||!calk(e.nr,1,1e9)||!calk(e.t,0,366*86400000))zly('koperta')
  if(poprzednie===null){if(e.typ!=='start'||e.nr!==1||e.t!==0)zly('poczatek')}
  else{
    if(e.typ==='start'||e.sesja!==poprzednie.sesja||e.nr!==poprzednie.nr+1||e.t<poprzednie.t)zly('kolejnosc')
    if(poprzednie.typ==='wycofaj'||poprzednie.typ==='zakoncz'&&e.typ!=='wycofaj')zly('po-koncu')
    if(e.typ==='przerwa'&&e.od!==poprzednie.t)zly('przerwa')
  }
  t[2](e)
  return e
}
export const wiersz=e=>{const j=JSON.stringify(e);return crc32(Buffer.from(j)).toString(16).padStart(8,'0')+' '+j+'\n'}
// Odczyt dziennika. Ucięty ostatni wiersz, czyli bez znaku końca, jest pomijany (uciety:true).
// Pełny wiersz, który się nie zgadza, także ostatni, kończy odczyt w tym miejscu (uszkodzony: numer wiersza).
// Poprawny wiersz nowszej wersji zatrzymuje odczyt tak samo i daje dodatkowo wymagaAktualizacji:true: takiego pliku nie wolno wznowić, obciąć ani usunąć.
export function odczytaj(tekst){
  const wiersze=tekst.split('\n'),ogon=wiersze.pop(),zdarzenia=[]
  for(const [i,w] of wiersze.entries()){
    try{
      const m=/^([0-9a-f]{8}) (.+)$/.exec(w)
      if(!m||crc32(Buffer.from(m[2])).toString(16).padStart(8,'0')!==m[1])zly('suma')
      const e=JSON.parse(m[2])
      if(Number.isSafeInteger(e?.v)&&e.v>WERSJA)return {zdarzenia,uciety:false,uszkodzony:i+1,wymagaAktualizacji:true}
      zdarzenia.push(sprawdzZdarzenie(e,zdarzenia.at(-1)??null))
    }catch{return {zdarzenia,uciety:false,uszkodzony:i+1}}
  }
  return {zdarzenia,uciety:ogon!=='',uszkodzony:null}
}
