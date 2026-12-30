// Ucho dla Chrome na Windows: lokalne rozpoznawanie pl-PL przez istniejący adapter One (mowa.mjs). Niczego nie nagrywa i nie wysyła dźwięku.
// Silniki i pakiety językowe należą do Astry III i Astry Lokalnej; ten plik tylko przekłada zdarzenia przeglądarki na język sterownika.
import {diagnozaPL,dopuszczony} from './mowa.mjs'
export function uchoChrome(okno=window){
  const S=okno.SpeechRecognition||okno.webkitSpeechRecognition
  let echoBezpieczne=false,oddaj=null
  return {
    // Jedna karta naraz: blokada przeglądarki na czas sesji głosowej. Druga karta dostaje odmowę i nie otwiera mikrofonu.
    // Zamknięcie albo awaria karty zwalnia blokadę samo.
    zajmij(){
      if(oddaj||!okno.navigator.locks?.request)return Promise.resolve(true)
      return new Promise(wynik=>{okno.navigator.locks.request('biegamy-wieslaw-mikrofon',{ifAvailable:true},b=>{if(!b){wynik(false);return}wynik(true);return new Promise(r=>{oddaj=r})}).catch(()=>wynik(true))})
    },
    zwolnij(){const o=oddaj;oddaj=null;o?.()},
    get echoBezpieczne(){return echoBezpieczne},
    ustawEcho(x){echoBezpieczne=x===true},
    async sprawdz(){
      if(!dopuszczony({origin:okno.location.origin,secure:okno.isSecureContext,top:okno.top===okno}))return {kod:'origin',opis:'Rozmowa głosowa działa tylko na tym komputerze.'}
      const d=await diagnozaPL(S)
      if(d.kod!=='available')return d
      try{if((await okno.navigator.permissions.query({name:'microphone'})).state==='denied')return {kod:'denied',opis:'Mikrofon jest zablokowany dla tej strony.'}}catch{}
      return d
    },
    start({naWynik,naBlad,naKoniec}){
      const r=new S()
      r.processLocally=true
      if(r.processLocally!==true)throw Error('Brak trybu lokalnego')
      r.lang='pl-PL';r.interimResults=true;r.continuous=true;r.maxAlternatives=1
      let zywe=true
      r.onresult=e=>{
        if(!zywe)return
        let tekst='',koncowy=true,pewnosc=null
        for(const x of e.results){
          tekst+=' '+x[0].transcript
          if(!x.isFinal)koncowy=false
          else if(x[0].confidence>0)pewnosc=Math.min(pewnosc??1,x[0].confidence)
        }
        naWynik({tekst:tekst.trim(),koncowy,pewnosc:koncowy?pewnosc:null})
      }
      r.onerror=e=>{if(zywe)naBlad(e.error)}
      r.onend=()=>{if(zywe){zywe=false;naKoniec()}}
      r.start()
      return {stop(){zywe=false;try{r.stop()}catch{}},porzuc(){zywe=false;try{r.abort()}catch{}}}
    }
  }
}
