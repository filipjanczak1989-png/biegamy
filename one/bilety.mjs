import {randomBytes,timingSafeEqual} from 'node:crypto'

// Kod nie jest częścią URL ani stanu SQLite. Wydaje go operator lokalnego procesu.
export function bilety(zegar=Date.now){
  const lista=new Map()
  function wydaj(konto){
    const kod=randomBytes(12).toString('hex')
    lista.set(konto,{kod,do:zegar()+120000,proby:5})
    return kod
  }
  function sprawdz(konto,kod){
    const wpis=lista.get(konto)
    if(!wpis)return false
    const przed=wpis.do>zegar()
    const ok=przed&&typeof kod==='string'&&/^[a-f0-9]{24}$/.test(kod)&&
      timingSafeEqual(Buffer.from(wpis.kod),Buffer.from(kod))
    if(ok||!przed||--wpis.proby===0)lista.delete(konto)
    return ok
  }
  return {wydaj,sprawdz}
}
