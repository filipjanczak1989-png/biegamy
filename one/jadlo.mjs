const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export function jadlo(d,{root,el,przycisk,lista,api,dalej}){
  el(root,'h2',d.plan+' · '+d.wskazowka.nazwa)
  for(const w of d.wskazowka.wiersze??[d.wskazowka.tekst])el(root,'p',w)
  el(root,'h2','Posiłki · dane testowe')
  const r=el(root,'div','','wiersz')
  const pora=lista(r,'Pora',d.posilki.map((x,i)=>[i,x]))
  const energia=el(el(r,'label','Energia (kcal)'),'input')
  energia.type='number'
  energia.min='1'
  energia.max='10000'
  energia.required=true
  const id=klucz()
  przycisk(r,'Dodaj posiłek',async()=>{
    if(!energia.reportValidity())return 'Podaj liczbę całkowitą od 1 do 10 000.'
    await api('posilek',{data:d.data,pora:+pora.value,kcal:energia.valueAsNumber,klucz:id})
    await dalej()
    return 'Posiłek zapisany w dniu testowym.'
  },'glowny')
  const formularz=el(root,'details')
  el(formularz,'summary','Porcja z etykiety')
  el(formularz,'p','Wybierz porę powyżej. Wpisz masę porcji i wartości z etykiety na 100 g.')
  const pola={}
  for(const [n,opis] of Object.entries({gramy:'Porcja (g)',kcal:'Energia (kcal)',bialko:'Białko (g)',tluszcz:'Tłuszcz (g)',wegle:'Węglowodany (g)'})){
    const pole=el(el(formularz,'label',opis),'input')
    pole.type='number'
    pole.min=n==='gramy'?'1':'0'
    pole.max=n==='gramy'?'5000':n==='kcal'?'1000':'100'
    pole.step=n==='gramy'?'1':'any'
    pole.required=true
    pola[n]=pole
  }
  const numer=klucz()
  przycisk(formularz,'Zapisz porcję',async()=>{
    const dane={}
    for(const [n,pole] of Object.entries(pola)){
      if(!pole.reportValidity())return 'Sprawdź dane porcji.'
      dane[n]=pole.valueAsNumber
    }
    if(dane.bialko+dane.tluszcz+dane.wegle>100.00001)return 'Składniki przekraczają 100 g.'
    await api('porcja',{...dane,data:d.data,pora:+pora.value,klucz:numer})
    await dalej()
    return 'Porcja zapisana.'
  })
  const sklad=m=>['Białko','Tłuszcz','Węglowodany'].map((n,i)=>n+' '+m[i].toLocaleString('pl-PL')+' g').join(' · ')
  for(const w of d.lista){
    el(root,'p',w.pora+' · '+w.kcal+' kcal')
    if(w.makro)el(root,'small',w.gramy+' g · '+sklad(w.makro))
  }
  if(d.makro)el(root,'p','Skład z etykiet ('+d.porcje+' z '+d.lista.length+') · '+sklad(d.makro))
  el(root,'strong',d.lista.length?'Razem · '+d.kcal+' kcal':'Brak posiłków.')
}
