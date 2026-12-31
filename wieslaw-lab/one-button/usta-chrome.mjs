// Usta dla Chrome na Windows: lokalny polski głos systemu (Microsoft Adam albo Paulina) przez istniejące pomocniki One (glos.mjs, wymowa.mjs).
// Długą odpowiedź czyta zdanie po zdaniu, bo przeglądarka urywa bardzo długie wypowiedzi.
import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'
export function ustaChrome(okno=window){
  const syn=okno.speechSynthesis
  let wybrany=null,nr=0
  try{wybrany=okno.localStorage?.getItem('wieslaw-glos')??null}catch{}
  // Kolejność: Microsoft Adam, potem Paulina, potem pozostałe lokalne głosy polskie. Wybór ręczny ma pierwszeństwo.
  const waga=v=>/\bAdam\b/i.test(v.name)?0:/\bPaulina\b/i.test(v.name)?1:2
  const glosy=()=>polskie(syn).map((v,i)=>[waga(v),i,v]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2])
  const glos=()=>glosy().find(v=>v.name===wybrany)??glosy()[0]??null
  return {
    glosy:()=>glosy().map(v=>v.name),
    wybierz(nazwa){wybrany=nazwa;try{okno.localStorage?.setItem('wieslaw-glos',nazwa)}catch{}},
    nazwa:()=>glos()?.name??null,
    dostepne:()=>Boolean(syn&&glos()),
    mow(tekst,{naKoniec,naBlad,naStart,naGranica,naPauza,naWznowienie}){
      const moje=++nr,v=glos(),zdania=String(tekst).split(/(?<=[.!?…])\s+/).filter(Boolean)
      if(!v||!zdania.length)throw Error('Brak głosu')
      syn.cancel()
      const dalej=i=>{
        if(moje!==nr)return
        if(i>=zdania.length){nr++;return naKoniec()}
        const u=new okno.SpeechSynthesisUtterance(wymowa(zdania[i]))
        u.voice=v;u.lang='pl-PL'
        let gotowe=false
        u.onstart=()=>{if(moje===nr&&i===0)naStart?.()}
        // Granice słów i pauzy: tylko prawdziwe zdarzenia syntezy, do animacji ust. Bez nich odczyt działa tak samo.
        if(naGranica)u.onboundary=e=>{if(moje===nr&&!gotowe&&(e.name??'word')==='word')naGranica({zdanie:i,od:e.charIndex??0,dlugosc:e.charLength??null})}
        if(naPauza)u.onpause=()=>{if(moje===nr&&!gotowe)naPauza()}
        if(naWznowienie)u.onresume=()=>{if(moje===nr&&!gotowe)naWznowienie()}
        u.onend=()=>{
          if(gotowe||moje!==nr)return
          gotowe=true
          dalej(i+1)
        }
        u.onerror=e=>{
          if(gotowe||moje!==nr)return
          gotowe=true
          nr++
          naBlad(e.error)
        }
        try{syn.speak(u)}catch{u.onerror({error:'synthesis-failed'})}
      }
      dalej(0)
      return {przerwij(){if(moje===nr){nr++;syn.cancel()}}}
    },
    cisza(){nr++;syn?.cancel()}
  }
}
