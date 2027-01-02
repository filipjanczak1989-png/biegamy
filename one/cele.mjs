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
