// Usta dla Chrome na Windows: lokalny polski głos systemu (Microsoft Adam albo Paulina) przez istniejące pomocniki One (glos.mjs, wymowa.mjs).
// Długą odpowiedź czyta zdanie po zdaniu, bo przeglądarka urywa bardzo długie wypowiedzi.
import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'
export function ustaChrome(okno=window){
  const syn=okno.speechSynthesis
  let wybrany=null,nr=0
  const glosy=()=>polskie(syn)
  const glos=()=>glosy().find(v=>v.name===wybrany)??glosy()[0]??null
  return {
    glosy:()=>glosy().map(v=>v.name),
    wybierz(nazwa){wybrany=nazwa},
    dostepne:()=>Boolean(syn&&glos()),
    mow(tekst,{naKoniec,naBlad}){
      const moje=++nr,v=glos(),zdania=String(tekst).split(/(?<=[.!?…])\s+/).filter(Boolean)
      if(!v||!zdania.length)throw Error('Brak głosu')
      syn.cancel()
      const dalej=i=>{
        if(moje!==nr)return
        if(i>=zdania.length)return naKoniec()
        const u=new okno.SpeechSynthesisUtterance(wymowa(zdania[i]))
        u.voice=v;u.lang='pl-PL'
        // Każda fraza zamyka się dokładnie raz. Przerwanie z zewnątrz (system, inna karta) to też koniec odczytu, tylko nieudany.
        let raz=false
        u.onend=()=>{if(raz)return;raz=true;dalej(i+1)}
        u.onerror=e=>{if(raz)return;raz=true;if(moje===nr){nr++;try{syn.cancel()}catch{};naBlad(e.error)}}
        syn.speak(u)
      }
      dalej(0)
      return {przerwij(){if(moje===nr){nr++;syn.cancel()}}}
    },
    cisza(){nr++;syn?.cancel()}
  }
}
