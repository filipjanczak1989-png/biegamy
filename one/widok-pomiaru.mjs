// Dwa urządzenia zmierzyły jeden bieg. Osoba widzi oba pomiary i wybiera, a podpowiedź mówi, dlaczego akurat ten (zasada pomiaru 1, Dyrektor, 31.12.2026).
const km=w=>(w.metry/1000).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:3})+' km',dwie=n=>String(n).padStart(2,'0')
const ile=t=>Math.floor(t/3600)+':'+dwie(Math.floor(t/60)%60)+':'+dwie(t%60)
const CZEMU={'pełniejszy':'obejmuje więcej biegu','źródło':'pochodzi z dokładniejszego źródła'}
// Zwraca listę odpowiedzi [co, napis, komunikat], podpowiadana jest pierwsza. podpowiedz null: wpisu z dziennika nie da się tu zamienić.
export function odpowiedzi(nowy,podpowiedz){
  const osobny=['osobny','To osobny trening','Dodano osobny wpis.']
  if(!podpowiedz)return {zdanie:'',lista:[['duplikat','To ten sam trening','Został jeden wpis.'],osobny]}
  const stary=['duplikat','Ten sam trening, zostaw '+km(podpowiedz)+' z dziennika','Został jeden wpis. Pomiar w dzienniku bez zmian.']
  const inny=['nowy','Ten sam trening, weź '+km(nowy)+' z nowego pomiaru','Został jeden wpis z nowym pomiarem. Poprzednie liczby są w historii wpisu.']
  const lista=podpowiedz.co==='nowy'?[inny,stary,osobny]:[stary,inny,osobny]
  return {zdanie:'W dzienniku: '+km(podpowiedz)+', '+ile(podpowiedz.czas)+'. Nowy pomiar: '+km(nowy)+', '+ile(nowy.czas)+'. '+
    (podpowiedz.powod?'Podpowiadamy '+(podpowiedz.co==='nowy'?'nowy':'ten z dziennika')+', bo '+CZEMU[podpowiedz.powod]+'. Wybierasz Ty.':'Oba są tak samo dobre. Wybierasz Ty.'),lista}
}
export function pytanieOPomiar(miejsce,{nowy,podpowiedz,wybierz,el,przycisk}){
  const {zdanie,lista}=odpowiedzi(nowy,podpowiedz)
  if(zdanie)el(miejsce,'span',zdanie)
  const a=el(miejsce,'span','','akcje')
  lista.forEach(([co,napis,po],i)=>przycisk(a,napis,async()=>{await wybierz(co);return po},i?'drugi':''))
}
