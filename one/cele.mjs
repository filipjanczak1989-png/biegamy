// Obliczenia na jednym zatwierdzonym tygodniu. Brak danych to stan osobny od zera.
export function celTygodnia({cel,metry}){
  if(!Number.isSafeInteger(cel)||cel<=0||!Array.isArray(metry))return null
  let suma=0
  for(const n of metry){
    if(!Number.isSafeInteger(n)||n<0||!Number.isSafeInteger(suma+n))return null
    suma+=n
  }
  return {suma,pozostalo:Math.max(0,cel-suma),procent:Math.round(suma*100/cel)}
}
export const poniedzialek=dzien=>{
  const d=new Date(dzien+'T12:00Z')
  d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
  return d.toISOString().slice(0,10)
}
// Cel, który obowiązywał w tygodniu od podanego poniedziałku. Późniejsza zmiana nie ocenia go na nowo.
export const celW=(cele,od)=>cele.findLast(([kiedy])=>kiedy<=od)?.[1]??null
// Ostatnie tygodnie z biegami, od najnowszego.
export function tygodnie(cele,wpisy,ile=8){
  const mapa=new Map()
  for(const {dzien,metry} of wpisy){
    const od=poniedzialek(dzien)
    mapa.set(od,[...mapa.get(od)??[],metry])
  }
  return [...mapa].sort(([a],[b])=>a<b?1:-1).slice(0,ile).map(([od,metry])=>({od,metry,cel:celW(cele,od)}))
}
