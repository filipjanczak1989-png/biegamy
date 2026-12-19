// Tylko jeden profil próbny. Brak kont sieciowych, synchronizacji i dostępu do urządzeń.
import {dane} from './dane.mjs'
import {postep,dzienTreningu} from './postep.mjs'

const profil=dane.organizacje[0].osoby[0]
function otworz(){
  return new Promise((ok,blad)=>{
    const r=indexedDB.open('bm-one-trening-probny',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('proby')
    r.onblocked=r.onerror=()=>blad(Error('503'))
    r.onsuccess=()=>ok(r.result)
  })
}
export async function lokalnie(typ,q){
  if(typ==='wlasne')return structuredClone(profil)
  if(!['seria','krok'].includes(typ))throw Error('403')
  const db=await otworz()
  try{
    return await new Promise((ok,blad)=>{
      const tx=db.transaction('proby',typ==='krok'?'readwrite':'readonly')
      const tabela=tx.objectStore('proby')
      const teraz=Date.now()
      const {tydzien}=dzienTreningu(teraz)
      const odczyt=tabela.get(tydzien)
      let wynik
      tx.oncomplete=()=>ok(wynik)
      tx.onabort=()=>blad(Error('503'))
      odczyt.onsuccess=()=>{
        try{
          const kroki=odczyt.result===undefined?new Map():odczyt.result
          if(!(kroki instanceof Map))throw Error('503')
          const silnik=postep({
            odczytaj:k=>kroki.has(k)?kroki.get(k):0,
            dopisz(k,nr){
              kroki.set(k,nr+1)
              tabela.put(kroki,tydzien)
            }
          })
          wynik=typ==='krok'?silnik.potwierdz(1,profil,teraz,q):
            {...silnik.stan(1,profil,teraz),wersja:profil.wersja}
        }catch{tx.abort()}
      }
    })
  }finally{db.close()}
}
