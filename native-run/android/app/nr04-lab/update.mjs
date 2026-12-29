// Port hosta. Wywołać przed pierwszą kontrolą PWA, również po odtworzeniu widoku.
// Drugie sprawdzenie musi działać natywnie tuż przed przełączeniem wersji.
export function blokada(okno) {
  let stan='nieznany',generacja=0
  const stop=e=>{
    if(stan!=='wolny'){
      e.preventDefault()
      e.powod='trening'
    }
  }
  okno.addEventListener('one-przed-aktualizacja',stop)
  const aktualizuj=s=>{
    if(!['trwa','pauza','przerwana','zakonczona','wycofana','brak'].includes(s))s='nieznany'
    stan=['brak','zakonczona','wycofana'].includes(s)?'wolny':s
  }
  return Object.freeze({
    async odtworz(czytaj){
      const nr=++generacja
      stan='nieznany'
      try{
        const r=await czytaj({v:1,typ:'stan'})
        if(nr===generacja&&r?.v===1&&r.ok===true)aktualizuj(r.stan)
      }catch{ /* Nie odblokowuj aktualizacji po błędzie odczytu. */ }
    },
    zmiana(s){generacja++;aktualizuj(s)},
    zamknij(){generacja++;okno.removeEventListener('one-przed-aktualizacja',stop)}
  })
}
