import {sesja,nazwa} from '/silnik/czeslaw-next/body/sesja.mjs'
import {ruchy} from '/silnik/czeslaw-next/body/biblioteka.mjs'

// Wznowienie przez powtórzenie tylko potwierdzonych zdarzeń ręcznych.
// Zegar prezentacji startuje na nowo, bez zaliczenia czasu poza aplikacją.
export function prowadz({kontener,el,postep,lokalny=false,pomoc,dzien,zapisz,zamknij,sygnal}){
  let czas=0
  const silnik=sesja({program:'mobilnosc',kamera:false},()=>czas)
  let wersja=postep.serie[dzien]
  for(let i=0;i<wersja;i++){
    if(silnik.stan().faza==='przerwa'){czas+=10000;silnik.krok()}
    if(silnik.stan().faza==='pokaz'){czas+=5000;silnik.krok()}
    silnik.krok('dodaj')
  }
  let ostatni=performance.now()
  let trwa=false
  const tytul=el(kontener,'h1')
  const asysta=pomoc?.(kontener,el,sygnal)
  const opis=el(kontener,'p')
  const licznik=el(kontener,'strong','','licznik')
  const rada=el(kontener,'p')
  const menu=el(kontener,'div','','wiersz')
  const dodaj=el(menu,'button','Potwierdź powtórzenie','glowny')
  const pauza=el(menu,'button','Pauza')
  const koniec=el(menu,'button','Zakończ')
  koniec.onclick=zamknij
  function pokaz(){
    const s=silnik.stan()
    const koniecSerii=s.faza==='koniec'
    dodaj.disabled=trwa||s.pauza||s.faza!=='praca'
    pauza.disabled=koniecSerii||trwa
    pauza.textContent=s.pauza?'Wznów':'Pauza'
    if(!trwa)asysta?.(s,s.etap?ruchy[s.etap.id].opis:'',wersja)
    if(lokalny&&!koniecSerii)koniec.textContent=wersja?'Zakończ i zachowaj postęp':'Wróć bez powtórzeń'
    if(koniecSerii){
      tytul.textContent='Mobilność ukończona'
      opis.textContent=lokalny
        ?'Obie serie potwierdzone ręcznie. Wynik zapisano tylko na tym urządzeniu.'
        :'Obie serie potwierdzone ręcznie. Trener zobaczy wynik, jeśli ma dostęp.'
      licznik.textContent=wersja+' / 16'
      rada.textContent='Dobra robota. Teraz chwila dla siebie.'
      dodaj.hidden=pauza.hidden=true
      koniec.textContent='Wróć do tygodnia'
      return
    }
    const ruch=ruchy[s.etap.id]
    tytul.textContent=nazwa(s.etap.id)
    opis.textContent=ruch.opis
    licznik.textContent=s.pauza?'Pauza':s.faza==='praca'?s.wartosc+' / '+s.etap.cel:
      (s.faza==='przerwa'?'Przerwa · ':'Za chwilę · ')+s.pozostalo+' s'
    rada.textContent=trwa?'Zapisuję…':ruch.rada+' '+ruch.ograniczenie
  }
  function krok(akcja){
    const t=performance.now()
    czas+=t-ostatni
    ostatni=t
    silnik.krok(akcja)
    pokaz()
  }
  const timer=setInterval(()=>{
    if(!trwa&&!silnik.stan().pauza&&silnik.stan().faza!=='praca')krok()
    if(silnik.stan().faza==='koniec')clearInterval(timer)
  },200)
  sygnal.addEventListener('abort',()=>clearInterval(timer),{once:true})
  pauza.onclick=()=>krok(silnik.stan().pauza?'wznow':'pauza')
  dodaj.onclick=async()=>{
    if(trwa||sygnal.aborted||dodaj.disabled)return
    trwa=true
    pokaz()
    try{
      const nr=await zapisz({tydzien:postep.tydzien,dzien,wersja,plan:postep.wersja})
      if(sygnal.aborted)return
      if(nr!==wersja+1)throw Error('Wersja')
      wersja=nr
      trwa=false
      krok('dodaj')
    }catch{
      clearInterval(timer)
      rada.textContent='Nie potwierdzono zapisu. Wróć do tygodnia i sprawdź stan przed wznowieniem.'
      koniec.textContent='Sprawdź zapis'
    }
  }
  pokaz()
}
