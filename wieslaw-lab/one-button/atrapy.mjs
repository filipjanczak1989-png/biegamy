// Atrapy do symulacji: zegar wirtualny, ucho i usta bez sprzętu. Służą próbom w Node i próbie przeglądarkowej bez mikrofonu. Nie są dowodem fizycznym.
const oddech=()=>new Promise(r=>setTimeout(r,0))
export function zegarWirtualny(start=0){
  let teraz=start,nr=0
  const kolejka=[]
  return {
    teraz:()=>teraz,
    za(ms,fn){const z={kiedy:teraz+Math.max(0,ms),fn,nr:nr++};kolejka.push(z);return()=>{const i=kolejka.indexOf(z);if(i>=0)kolejka.splice(i,1)}},
    // Uśpienie: czas mija, a zegary stoją. Ruszają dopiero przy następnym plyn().
    uspij(ms){teraz+=ms},
    // Przesuwa czas i wykonuje zegary w kolejności. Po każdym oddaje sterowanie, żeby obietnice zdążyły się rozstrzygnąć.
    async plyn(ms){
      const cel=teraz+ms
      for(;;){
        kolejka.sort((a,b)=>a.kiedy-b.kiedy||a.nr-b.nr)
        const z=kolejka[0]
        if(!z||z.kiedy>cel){await oddech();kolejka.sort((a,b)=>a.kiedy-b.kiedy||a.nr-b.nr);if(!kolejka[0]||kolejka[0].kiedy>cel)break;continue}
        kolejka.shift();teraz=z.kiedy;z.fn()
        await oddech()
      }
      teraz=cel
      await oddech()
    }
  }
}
// blokada: wspólny obiekt dla dwóch atrap udaje dwie karty jednej przeglądarki (mikrofon trzyma najwyżej jedna).
export function uchoAtrapa({kod='available',echoBezpieczne=false,blokada=null}={}){
  let sluchacz=null,otwarcia=0,stan=kod
  const ja={}
  return {
    echoBezpieczne,
    ...(blokada?{zajmij:async()=>{if(blokada.kto&&blokada.kto!==ja)return false;blokada.kto=ja;return true},zwolnij(){if(blokada.kto===ja)blokada.kto=null}}:{}),
    sprawdz:async()=>({kod:stan,opis:stan}),
    start(s){otwarcia++;const moje=sluchacz=s;return {stop(){if(sluchacz===moje)sluchacz=null},porzuc(){if(sluchacz===moje)sluchacz=null}}},
    // Sterowanie z próby.
    aktywne:()=>Boolean(sluchacz),otwarcia:()=>otwarcia,ustawKod(k){stan=k},
    slychac(tekst,{koncowy=true,pewnosc=.9}={}){const s=sluchacz;if(!s)return false;s.naWynik({tekst,koncowy,pewnosc});return true},
    blad(kod){const s=sluchacz;sluchacz=null;s?.naBlad(kod)},
    koniec(){const s=sluchacz;sluchacz=null;s?.naKoniec()}
  }
}
export function ustaAtrapa({zegar,dostepne=true,msNaZnak=55}={}){
  let teraz=null,jest=dostepne,awaria=null,niema=false
  const powiedziane=[]
  return {
    dostepne:()=>jest,nazwa:()=>jest?'Atrapa lektora':null,
    mow(tekst,{naKoniec,naStart,naBlad}){
      if(awaria==='start')throw Error('Brak głosu')
      const moje=teraz={tekst}
      powiedziane.push(tekst)
      zegar.za(40,()=>{if(teraz===moje)naStart?.()})
      if(awaria){zegar.za(120,()=>{if(teraz===moje){teraz=null;naBlad?.(awaria)}});return {przerwij(){if(teraz===moje)teraz=null}}}
      if(niema)return {przerwij(){if(teraz===moje)teraz=null}}
      const odwolaj=zegar.za(300+tekst.length*msNaZnak,()=>{if(teraz===moje){teraz=null;naKoniec()}})
      return {przerwij(){if(teraz===moje)teraz=null;odwolaj()}}
    },
    mowi:()=>teraz?.tekst??null,powiedziane,ustawDostepne(x){jest=x},ustawAwarie(kod){awaria=kod},ustawBrakZdarzen(x){niema=x===true}
  }
}
