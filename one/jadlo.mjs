const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
export function jadlo(d,{root,el,przycisk,lista,api,dalej}){
  const zaplanowane=d.tydzien?.biegowy?.[d.tydzien.indeks]
  const plan=zaplanowane?.length?zaplanowane.map(w=>w.typ).join(' + '):d.plan
  el(root,'h2',plan+' · '+d.wskazowka.nazwa)
  for(const w of d.wskazowka.wiersze??[d.wskazowka.tekst])el(root,'p',w)
  el(root,'h2','Posiłki · '+d.data)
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
  podsumowanie(d,root,el)
  const archiwum=el(root,'section','','zapis')
  el(archiwum,'h2','Archiwum posiłków')
  const dzien=el(el(archiwum,'label','Data według czasu polskiego'),'input')
  dzien.type='date'
  dzien.max=d.data
  dzien.min='1000-01-01'
  dzien.required=true
  dzien.value=new Date(Date.parse(d.data+'T00:00:00Z')-86400000).toISOString().slice(0,10)
  const wynik=el(archiwum,'div')
  wynik.setAttribute('aria-live','polite')
  dzien.oninput=()=>wynik.replaceChildren()
  przycisk(archiwum,'Pokaż posiłki',async()=>{
    wynik.replaceChildren()
    if(!dzien.reportValidity())return 'Wybierz prawidłowy dzień do dzisiaj.'
    const zapis=await api('posilkiDnia',{data:dzien.value})
    if(zapis.data!==dzien.value)throw Error('409')
    el(wynik,'h3',zapis.data+' · tylko odczyt')
    podsumowanie(zapis,wynik,el)
    wynik.scrollIntoView({block:'nearest'})
  })
  archiwum.append(wynik)
  const tydzien=el(root,'section','','zapis')
  el(tydzien,'h2','Ostatnie 7 dni')
  const raport=el(tydzien,'div')
  raport.setAttribute('aria-live','polite')
  przycisk(tydzien,'Podsumuj tydzień',async()=>{
    raport.replaceChildren()
    const b=await api('tydzienPosilkow',{data:d.data})
    if(b.dni.at(-1)?.data!==d.data)throw Error('409')
    const ile=b.dni.filter(x=>x.wpisy).length
    el(raport,'h3','Dni z wpisami · '+ile+' z 7')
    el(raport,'strong',b.wpisy?'Zapisana energia · '+b.kcal+' kcal':'Brak wpisów w tym okresie.')
    if(b.makro)el(raport,'p','Skład z etykiet ('+b.porcje+' z '+b.wpisy+') · '+sklad(b.makro))
    for(const w of b.dni){
      const r=el(raport,'div','','linia')
      el(r,'span',w.data)
      el(r,'strong',w.kcal===null?'Brak wpisów':w.kcal+' kcal')
    }
    raport.scrollIntoView({block:'start'})
  })
  tydzien.append(raport)
}

const sklad=m=>['Białko','Tłuszcz','Węglowodany'].map((n,i)=>n+' '+m[i].toLocaleString('pl-PL')+' g').join(' · ')
function podsumowanie(d,root,el){
  for(const w of d.lista){
    el(root,'p',w.pora+' · '+w.kcal+' kcal')
    if(w.makro)el(root,'small',w.gramy+' g'+(d.porcje>1?' · '+sklad(w.makro):' · z etykiety'))
  }
  if(d.makro)el(root,'p','Skład z etykiet ('+d.porcje+' z '+d.lista.length+') · '+sklad(d.makro))
  el(root,'strong',d.lista.length?'Razem · '+d.kcal+' kcal':'Brak posiłków. Dzień '+d.data+'.')
}
