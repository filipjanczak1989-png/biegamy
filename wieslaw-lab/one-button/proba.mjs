// Tylko dla serwera uruchomionego z --proba: ucho i usta bez sprzętu, sterowane z konsoli próby. W zwykłym uruchomieniu ten plik nie jest podawany.
import {uchoAtrapa,ustaAtrapa} from './atrapy.mjs'
const zegar={teraz:()=>performance.now(),za:(ms,fn)=>{const id=setTimeout(fn,ms);return()=>clearTimeout(id)}}
const p=new URLSearchParams(location.hash.slice(1))
// Jedna karta naraz, jak w prawdziwym uchu: blokada przeglądarki na czas sesji.
let oddaj=null
export const ucho=Object.assign(uchoAtrapa({kod:p.get('ucho')??'available'}),{
  zajmij(){
    if(oddaj||!navigator.locks?.request)return Promise.resolve(true)
    return new Promise(wynik=>{navigator.locks.request('biegamy-wieslaw-mikrofon',{ifAvailable:true},b=>{if(!b){wynik(false);return}wynik(true);return new Promise(r=>{oddaj=r})}).catch(()=>wynik(true))})
  },
  zwolnij(){const o=oddaj;oddaj=null;o?.()}
})
export const usta=Object.assign(ustaAtrapa({zegar,dostepne:p.get('lektor')!=='brak',msNaZnak:12}),{glosy:()=>p.get('lektor')==='brak'?[]:['Atrapa lektora']})
