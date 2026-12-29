// Jednostki wejściowe: pełne metry, sekundy i sekundy na kilometr.
export const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km'
export const minuty=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export function sekundy(s){
  if(typeof s!=='string'||! /^(?:\d{1,2}:[0-5]\d|\d{1,4}):[0-5]\d$/.test(s))return NaN
  return s.split(':').reduce((n,x)=>n*60+Number(x),0)
}
const liczba=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
export function oblicz({metry,czas,tempo}){
  const wynik={metry,czas,tempo}
  const brak=Object.keys(wynik).filter(k=>wynik[k]==null)
  if(brak.length>1)throw Error('Podaj dwie wartości.')
  const [pole]=brak
  if(pole==='metry')wynik.metry=Math.round(czas*1000/tempo)
  if(pole==='czas')wynik.czas=Math.round(tempo*metry/1000)
  if(pole==='tempo')wynik.tempo=Math.round(czas*1000/metry)
  if(!liczba(wynik.metry,1,10000000)||!liczba(wynik.czas,1,172800)||!liczba(wynik.tempo,1,172800))
    throw Error('Sprawdź metry, czas i tempo (min:ss/km).')
  // Każda z trzech wielkości mogła zostać zaokrąglona dopiero przy wyświetleniu.
  if(!pole&&Math.round(czas*1000/metry)!==tempo&&Math.round(tempo*metry/1000)!==czas&&Math.round(czas*1000/tempo)!==metry)
    throw Error('Dane są sprzeczne. Wyczyść pole, które mam wyliczyć.')
  return {...wynik,wyliczone:pole??null}
}
export function odcinki(lista,limit){
  if(!Array.isArray(lista)||!liczba(lista.length,1,100))throw Error('Podaj od 1 do 100 wierszy.')
  let metry=0,czas=0
  const wiersze=lista.map((w,i)=>{
    const {rodzajOdcinka,ile,metry:m,czas:s}=w??{}
    if(!['powtorzenie','przerwa','miedzyczas'].includes(rodzajOdcinka)||Object.keys(w).sort().join()!=='czas,ile,metry,rodzajOdcinka'||
      !liczba(ile,1,rodzajOdcinka==='miedzyczas'?1:100)||!liczba(m,rodzajOdcinka==='przerwa'?0:1,10000000)||!liczba(s,1,172800))
      throw Error('Sprawdź odcinek nr '+(i+1)+'.')
    metry+=ile*m
    czas+=ile*s
    return {rodzajOdcinka,ile,metry:m,czas:s}
  })
  if(metry>(limit?.metry??10000000)||czas>(limit?.czas??172800))throw Error('Odcinki przekraczają dystans lub czas biegu.')
  return {wiersze,metry,czas}
}
export function opisOdcinka({rodzajOdcinka,ile,metry,czas}){
  const nazwa={powtorzenie:'Powtórzenie',przerwa:'Przerwa',miedzyczas:'Międzyczas'}[rodzajOdcinka]
  return nazwa+' · '+ile+' × '+metry+' m · '+minuty(czas)+(metry?' · '+minuty(Math.round(czas*1000/metry))+' min/km':'')
}
