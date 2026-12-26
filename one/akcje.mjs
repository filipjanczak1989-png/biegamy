import {kluczDaty} from './heritage/dzien.mjs'
// Sprawdzian zgodności na liczbach kontrolnych. Brak adaptera zapisu lub przyznawania nagród.
import {readFileSync} from 'node:fs'
import '../js/odznaki-akcji.mjs'
const reguly=globalThis.BM_ODZNAKI_AKCJI
const sql=n=>readFileSync(new URL('../supabase/migrations/'+n+'.sql',import.meta.url),'utf8')
function lista(tekst,wzorzec){
  const lista=wzorzec.exec(tekst)?.[1]
  if(!lista||!/^\s*'[^']+'(?:\s*,\s*'[^']+')*\s*$/.test(lista))throw Error('Sprawdź źródło listy typów.')
  return Array.from(lista.matchAll(/'([^']+)'/g),x=>x[1])
}
const bieg=sql('20261007_is_run_type_jedna_lista_w_bazie')
const akcja=sql('20261102_akcja_typy')
const rodzaje=new Set([
  ...lista(bieg,/select lower\(btrim\(p_typ\)\) = ANY \(ARRAY\[([^\]]+)\]/i),
  ...lista(akcja,/or lower\(btrim\(p_typ\)\) = any \(array\[([^\]]+)\]/i)
])
const zewnetrzne=new Set(lista(akcja,/p_ext = any \(array\[([^\]]+)\]/i))
const sprawdz=x=>{if(!x)throw RangeError('Nieciągłe lub niespójne dane próby.')}
const dzien=x=>typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&
  new Date(x+'T00:00Z').toISOString().slice(0,10)===x
const data=ms=>{
  sprawdz(Number.isSafeInteger(ms))
  return kluczDaty(ms)
}
// Jeden zatwierdzony identyfikator aktywności po uzgodnieniu importu.
// Rewizje są pełnymi stanami. Nie wolno zamienić pochodzenia przy korekcie.
export function rozlicz(okno,zmiany,teraz,zdobyte=[]){
  const dzis=data(teraz)
  sprawdz(dzien(okno.start)&&dzien(okno.koniec)&&okno.start<=okno.koniec)
  sprawdz(Number.isSafeInteger(okno.limitM)&&okno.limitM>0)
  if(okno.zamknieta===true||dzis>okno.koniec)return {stan:'archiwum',metry:null,nowe:[]}
  if(okno.wystartowala!==true||dzis<okno.start)return {stan:'przed',metry:null,nowe:[]}
  sprawdz(okno.zamknieta===undefined||okno.zamknieta===false)
  const ostatnie=new Map()
  const rewizje=new Map()
  for(const z of zmiany){
    sprawdz(typeof z.id==='string'&&/^[a-z0-9_-]{1,48}$/.test(z.id))
    sprawdz(Number.isSafeInteger(z.wersja)&&z.wersja>0)
    sprawdz(Number.isSafeInteger(z.metry)&&z.metry>=0&&typeof z.aktywna==='boolean')
    sprawdz(typeof z.typ==='string'&&(typeof z.ext==='string'||z.ext===null))
    sprawdz(typeof z.zrodlo==='string'&&Number.isSafeInteger(z.utc))
    const stan=[z.id,z.wersja,z.metry,z.aktywna,z.typ,z.ext,z.zrodlo,z.utc]
    const przed=ostatnie.get(z.id)
    const klucz=z.id+':'+z.wersja
    if(rewizje.has(klucz)){
      sprawdz(rewizje.get(klucz)===JSON.stringify(stan))
      continue
    }
    sprawdz(z.wersja===(przed?.wersja??0)+1&&(!przed||przed.zrodlo===z.zrodlo))
    rewizje.set(klucz,JSON.stringify(stan))
    ostatnie.set(z.id,z)
  }
  const dni=new Map()
  for(const z of ostatnie.values()){
    if(!['gps','sprzet','recznie'].includes(z.zrodlo)||!z.aktywna||!z.metry)continue
    if(!rodzaje.has(z.typ.trim().toLowerCase())||(z.ext?.trim()&&!zewnetrzne.has(z.ext)))continue
    const d=data(z.utc)
    if(z.utc>teraz||d<okno.start||d>dzis||d>okno.koniec)continue
    dni.set(d,Math.min(okno.limitM,(dni.get(d)??0)+z.metry))
  }
  let metry=0
  for(const n of dni.values()){metry+=n;sprawdz(Number.isSafeInteger(metry))}
  // Pytania o sam stan ulicy nie mają aktywnych dni, kilometrów ani stawki.
  // Dla wkładu nadal obowiązują wszystkie oryginalne reguły przyznawania.
  if(!dni.size)return {stan:'otwarte',metry:0,nowe:[]}
  const mozliwe=reguly.doPrzyznania(okno,{km:metry/1000},dni.keys(),new Date(teraz))
  return {stan:'otwarte',metry,nowe:mozliwe.filter(id=>!zdobyte.includes(id))}
}

// Odpowiednik kontrolny akcja_progi_lista z 20261210. Brak wejścia z panelu.
// Zapisanych kamieni prawdziwej akcji nie wycofuje korekta sumy.
export function kamienie(celM,sumaM,historia=[]){
  sprawdz(Number.isSafeInteger(celM)&&celM>0&&celM<=1000000000)
  sprawdz(Array.isArray(historia)&&historia.every(m=>Number.isSafeInteger(m)&&m>0&&
    (m===celM||(m<celM&&m%1000000===0))))
  if(sumaM===null)return null
  sprawdz(Number.isSafeInteger(sumaM)&&sumaM>=0)
  const wynik=new Set(historia)
  for(let m=1000000;m<celM&&m<=sumaM;m+=1000000)wynik.add(m)
  if(sumaM>=celM)wynik.add(celM)
  return [...wynik].sort((a,b)=>a-b)
}
