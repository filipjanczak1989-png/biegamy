// Tylko dla serwera uruchomionego z --proba: ucho i usta bez sprzętu, sterowane z konsoli próby. W zwykłym uruchomieniu ten plik nie jest podawany.
import {uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
const zegar={teraz:()=>performance.now(),za:(ms,fn)=>{const id=setTimeout(fn,ms);return()=>clearTimeout(id)}}
const p=new URLSearchParams(location.hash.slice(1))
export const ucho=uchoAtrapa({kod:p.get('ucho')??'available'})
export const usta=Object.assign(ustaAtrapa({zegar,dostepne:p.get('lektor')!=='brak',msNaZnak:12}),{glosy:()=>p.get('lektor')==='brak'?[]:['Atrapa lektora']})
