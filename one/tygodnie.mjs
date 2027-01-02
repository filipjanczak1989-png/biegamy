import {postep,dzienTreningu} from './postep.mjs'

// Klucz tygodnia i mapa kroków zachowują format aplikacji 0.1.
export function tydzienProfilu(profil,tydzien,kroki,zapis){
  const ms=Date.parse(tydzien+'T12:00:00Z')
  if(!(kroki instanceof Map)||!Number.isFinite(ms)||dzienTreningu(ms).tydzien!==tydzien)throw Error('503')
  const baza={
    odczytaj:k=>kroki.has(k)?kroki.get(k):0,
    dopisz(k,nr){
      kroki.set(k,nr+1)
      zapis(kroki)
    }
  }
  return postep(baza)
}

export function wpisyTygodnia(profil,tydzien,kroki){
  const pon=Date.parse(tydzien+'T12:00:00Z')
  const {serie}=tydzienProfilu(profil,tydzien,kroki).stan(1,profil,pon)
  return serie.flatMap((liczba,dzien)=>{
    if(!liczba)return []
    const dataPlanu=new Date(pon+dzien*86400000).toISOString().slice(0,10)
    return [{tydzien,dataPlanu,nazwa:profil.plan[dzien],liczba,ukonczona:liczba===16}]
  }).reverse()
}
