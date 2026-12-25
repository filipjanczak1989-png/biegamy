// Wspólne reguły Studio OS: odmowa z kodem HTTP, sprawdzanie pól i czas w Polsce.
import {randomBytes} from 'node:crypto'

export const wymagaj=(ok,kod=400,opis='Sprawdź dane obiektu.')=>{
  if(!ok)throw Object.assign(Error(opis),{kod})
}
export const numer=()=>randomBytes(16).toString('hex')
export const K32=/^[a-f0-9]{32}$/
export const ID=/^[a-z0-9-]{1,40}$/
// pola(q,'wymagane dwa','opcjonalne'): nic ponad to nie przechodzi.
export function pola(q,wymagane='',opcjonalne=''){
  const w=wymagane.split(' ').filter(Boolean),o=opcjonalne.split(' ').filter(Boolean)
  wymagaj(q&&Object.getPrototypeOf(q)===Object.prototype&&w.every(k=>Object.hasOwn(q,k))&&Object.keys(q).every(k=>w.includes(k)||o.includes(k)))
  return q
}
export const tekst=(t,max,min=1)=>{
  wymagaj(typeof t==='string'&&t.trim()===t&&t.length>=min&&t.length<=max&&!/[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(t))
  return t
}
export const liczba=(n,a,b)=>{wymagaj(Number.isSafeInteger(n)&&n>=a&&n<=b);return n}
export const zListy=(x,lista)=>{wymagaj(lista.includes(x));return x}
export const kluczOk=k=>{wymagaj(typeof k==='string'&&K32.test(k));return k}

const slownie=new Intl.DateTimeFormat('pl-PL',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
// Data w wiadomości do człowieka: 4 marca 2027.
export const poPolsku=d=>slownie.format(Date.parse(d+'T12:00Z'))
const strefa=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'medium'})
const DZIEN=86400000
export const dzienOk=d=>{
  wymagaj(typeof d==='string'&&/^20\d{2}-\d{2}-\d{2}$/.test(d)&&new Date(d+'T12:00Z').toISOString().slice(0,10)===d)
  return d
}
// Przesunięcie strefy zmienia się tylko o pełnej godzinie, więc wystarczy zapytać o nie raz na godzinę.
const przesuniecia=new Map(),nazwyDni=new Map()
export const wPolsce=t=>{
  const h=Math.floor(Number(t)/3600000)
  let p=przesuniecia.get(h)
  if(p===undefined){
    const [d,g]=strefa.format(h*3600000).split(' ')
    if(przesuniecia.size>20000)przesuniecia.clear()
    przesuniecia.set(h,p=Date.parse(d+'T'+g+'Z')-h*3600000)
  }
  const x=Number(t)+p,nr=Math.floor(x/DZIEN)
  let dzien=nazwyDni.get(nr)
  if(!dzien)nazwyDni.set(nr,dzien=new Date(nr*DZIEN).toISOString().slice(0,10))
  return {dzien,minuta:Math.floor((x-nr*DZIEN)/60000)}
}
export const dodajDni=(d,n)=>new Date(Date.parse(d+'T12:00Z')+n*DZIEN).toISOString().slice(0,10)
export const roznicaDni=(a,b)=>Math.round((Date.parse(b+'T12:00Z')-Date.parse(a+'T12:00Z'))/DZIEN)
// Poniedziałek to 0.
export const dzienTygodnia=d=>(new Date(d+'T12:00Z').getUTCDay()+6)%7
export const poniedzialek=d=>dodajDni(d,-dzienTygodnia(d))
export const miesiacOk=m=>{wymagaj(typeof m==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(m));return m}
export const koniecMiesiaca=m=>{const [r,n]=m.split('-').map(Number);return new Date(Date.UTC(r,n,0,12)).toISOString().slice(0,10)}
export const naMinuty=g=>{wymagaj(typeof g==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(g));return Number(g.slice(0,2))*60+Number(g.slice(3))}
export const naGodzine=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
export const nachodza=(a,b)=>a.od<b.do&&b.od<a.do
export const mediana=l=>{if(!l.length)return null;const s=[...l].sort((a,b)=>a-b),i=s.length>>1;return s.length%2?s[i]:(s[i-1]+s[i])/2}
export const zJson=(x,domyslne=null)=>x===null||x===undefined?domyslne:JSON.parse(x)
// Pole tekstowe w klubie czyta obsługa, więc zdrowie nie ma w nim miejsca.
const ZDROWIE=/\b(chor[oyau]|ci[aą]ż|kontuzj|operacj|lek[iaó]|nadci[sś]n|cukrzyc|depresj|diagnoz|rehabilit|b[oó]l\b|serc)/i
export const bezZdrowia=t=>{wymagaj(!ZDROWIE.test(t),400,'Nie zapisuj tu zdrowia. Takie rozmowy zostają między klientem a trenerem.');return t}
