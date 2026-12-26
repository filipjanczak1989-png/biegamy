// Tylko lokalnie nominowane wydanie. Nie zmieniaj wyboru przy pobieraniu.
export function harmonogram(op, zajete, sha) {
  let faza='', trwa=false
  return {
    stan:()=>({faza,trwa,instalacja:trwa&&faza.startsWith('Pobieranie')}),
    async sprawdz(){
      if(trwa)return
      trwa=true
      try{
        await op.sprawdz()
        if(op.stan().gotowe.includes(sha)){faza='';return}
        if(zajete()){faza='Przygotowanie odłożone do kolejnej kontroli po sesji.';return}
        faza='Pobieranie i test w oddzielnym katalogu…'
        await op.pobierz(sha)
        faza='Próba zakończona. Wybierz Aktualizuj i uruchom.'
      }catch{faza='Kontrola lub instalacja nie powiodła się. Wybór bez zmian.'}
      finally{trwa=false}
    }
  }
}