import {randomBytes,timingSafeEqual} from 'node:crypto'

// Kod nie jest częścią URL ani stanu SQLite. Wydaje go operator lokalnego procesu.
export function nazwaKonta(tekst){
  if(typeof tekst!=='string'||!/^[a-zA-Z0-9_-]+$/.test(tekst.trim()))return ''
  return tekst.trim().toLowerCase()
}
export function bilety(zegar=Date.now){
  const lista=new Map()
  function wydaj(konto){
    konto=nazwaKonta(konto)
    if(!konto)throw Error('Niepoprawna nazwa konta.')
    const kod=randomBytes(12).toString('hex')
    lista.set(konto,{kod,do:zegar()+120000,proby:5})
    return kod
  }
  function sprawdz(konto,kod){
    konto=nazwaKonta(konto)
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
