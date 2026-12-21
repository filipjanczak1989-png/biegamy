import {wymagaj} from './reguly.mjs'

// Wniosek do wyświetlenia. Bez zapisu, automatycznego odbierania i przywracania.
export function polityka(b,{spelniona,dostep=true,zamkniete=false}){
  wymagaj(typeof dostep==='boolean'&&typeof zamkniete==='boolean'&&
    (!dostep||typeof spelniona==='boolean'))
  const teraz=dostep?spelniona:null
  if(!b)return {przyznana:false,teraz,opis:'Brak historycznego przyznania'}
  const decyzja=b.decyzje.at(-1)
  let opis
  if(b.stan==='unieważniona')opis=decyzja?.podstawa==='nadużycie'?'Potwierdzone nadużycie':'Unieważniona decyzją źródła'
  else if(b.stan==='zakwestionowana')opis='Wymaga weryfikacji przyznania'
  else if(!dostep)opis='Historyczna · dostęp do danych wycofany'
  else if(zamkniete)opis='Historyczna · zamknięte wydarzenie'
  else opis=teraz?'Warunek spełniony teraz':'Historyczna · bez aktualnego potwierdzenia'
  return {przyznana:true,teraz,opis}
}
