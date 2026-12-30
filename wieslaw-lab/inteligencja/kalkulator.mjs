// Brzmienie wyników kalkulatora Cloud II (kontrakt biegamy-kalkulator-wieslawa-v1). Ten plik niczego nie liczy i nie importuje kalkulatora:
// dostaje gotowy wynik wywołania i układa zdanie. Liczby pochodzą wyłącznie z pól „zapis”. Stan inny niż „policzone” nie daje liczby jako wyniku.
export const KONTRAKT_KALKULATORA='biegamy-kalkulator-wieslawa-v1'
const NIE_WIEM='Nie mam teraz wyniku z kalkulatora. Spróbuj zadać to pytanie jeszcze raz.'
const zdanie=t=>{const s=String(t).trim();return s?s[0].toUpperCase()+s.slice(1)+(/[.?!]$/.test(s)?'':'.'):''}
const napis=x=>typeof x==='string'&&x.trim().length>0&&x.length<=400
function pozycja(l){
  const n=l?.niepewnosc?.stan
  if(!napis(l?.nazwa))return null
  if(l.zapis==null||n==='brak liczby'||n==='odmowa')return napis(l?.niepewnosc?.opis)?{brak:zdanie(l.nazwa+': nie podam, bo '+l.niepewnosc.opis)}:null
  if(!napis(l.zapis))return null
  // Przy przedziale mówi się przedział, a nie sam środek.
  if(n==='przedział')return napis(l.niepewnosc.zapis)?{tekst:zdanie(l.nazwa+': '+l.niepewnosc.zapis),zapisy:[l.niepewnosc.zapis]}:null
  return {tekst:zdanie(l.nazwa+': '+l.zapis+(n==='częściowe dane'?' (z części biegów)':'')),zapisy:[l.zapis]}
}
// ile: najwyżej tyle liczb w jednej wypowiedzi (w słuchawkach mniej niż na ekranie). Zwraca null, gdy to nie jest wynik tego kontraktu.
export function wypowiedzKalkulatora(wynik,{ile=4}={}){
  if(!wynik||wynik.kontrakt!==KONTRAKT_KALKULATORA||!Array.isArray(wynik.liczby))return null
  const stan=wynik.stan,poz=wynik.liczby.map(pozycja).filter(Boolean),policzone=poz.filter(p=>p.tekst).slice(0,ile),braki=poz.filter(p=>p.brak)
  const pyt=napis(wynik.pytanie?.opis)?wynik.pytanie.opis:null,zal=(wynik.zalozenia??[]).filter(napis),uwagi=(wynik.uwagi??[]).filter(napis)
  const oddaj=(tresc,zapisy=[])=>({tresc,stan,funkcja:wynik.funkcja??null,zapisy,zrodlo:wynik.zrodloObliczen??null,policzone:stan==='policzone'})
  if(stan==='dopytaj')return oddaj(pyt?zdanie('Muszę dopytać: '+pyt):'Podaj to jeszcze raz z jednostkami, na przykład „10 km w 46:40”.')
  if(stan==='sprzeczne')return oddaj(zdanie('Te liczby do siebie nie pasują'+(pyt?': '+pyt:uwagi[0]?': '+uwagi[0]:''))+' Sprawdź je i podaj jeszcze raz.')
  if(stan==='odmowa'||stan==='brak danych')return oddaj(braki[0]?.brak??(stan==='odmowa'?'Tego nie policzę z takich danych.':'Nie mam danych, żeby to policzyć.'))
  if(stan!=='policzone'&&stan!=='czesciowe'||!policzone.length)return oddaj(NIE_WIEM)
  const czesci=[...policzone.map(p=>p.tekst)]
  if(stan==='czesciowe'&&braki[0])czesci.push(braki[0].brak)
  // Założenia trzeba ujawnić, zwłaszcza przy prognozie.
  if(zal.length)czesci.push(zdanie('Założenia: '+zal.join('; ')))
  return oddaj(czesci.join(' '),policzone.flatMap(p=>p.zapisy))
}
// Gdy zdanie układa model: wolno mu powiedzieć tylko liczby, które stoją w zapisach wyniku. Zwraca powód odrzucenia albo null.
export function sprawdzZdanieModelu(wynik,tekst){
  const w=wypowiedzKalkulatora(wynik,{ile:99})
  if(!w||typeof tekst!=='string'||!tekst.trim())return 'brak wyniku albo zdania'
  if(!w.policzone&&wynik.stan!=='czesciowe')return /\d/.test(tekst)?'liczba przy stanie '+wynik.stan:null
  const dozwolone=new Set(w.zapisy.flatMap(z=>z.match(/\d+(?:[:.,]\d+)*/g)??[]))
  for(const l of tekst.match(/\d+(?:[:.,]\d+)*/g)??[])if(!dozwolone.has(l))return 'liczba spoza wyniku: '+l
  return null
}
