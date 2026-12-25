// Okno rozmowy z Czesławem. Jedno dla wszystkich ról; osobowość i podpowiedzi wybiera serwer na podstawie roli z sesji i miejsca,
// z którego człowiek otworzył rozmowę (kalendarz, trening, profil, panel trenera). Odpowiedź jest zawsze zwykłym tekstem.
// Zmiany w One powstają wyłącznie z propozycji, którą człowiek zatwierdza tutaj przyciskiem.
const ZRODLO={lokalna:'z Twoich danych',model:'wygenerowane przez model',brak:''}
const CZESCI={fakt:'Fakty',hipoteza:'Hipoteza',rekomendacja:'Rekomendacja',uwaga:'Uwaga'}
const BLEDY={'400':'Tego pytania nie da się wysłać. Skróć je albo usuń nietypowe znaki.','403':'Ta rola nie ma dostępu do Czesława.','409':'Dane zmieniły się w międzyczasie. Odśwież widok.',
  '410':'Ta propozycja wygasła.','429':'Za dużo propozycji czeka na decyzję.','404':'Tej propozycji już nie ma.'}
export async function widokCzeslawa(miejsce,{root,el,przycisk,api},cel=null){
  // cel: zawodnik, o którym rozmawia trener. Idzie w każdym pytaniu; o dostępie rozstrzyga serwer.
  const m=miejsce??'ogolne',osoba=cel?{cel}:{},start=await api('czeslawStart',{miejsce:m,...osoba})
  root.dataset.czeslaw=start.osobowosc
  el(root,'p',start.powitanie,'sub')
  // Odprawa: co dziś ważne, zanim padnie pierwsze pytanie. Nie jest częścią rozmowy i nie jest zapisywana.
  if(start.odprawa){
    const o=el(root,'div','','uwaga')
    o.dataset.odprawa=start.osobowosc
    el(o,'b',start.odprawa.powitanie)
    for(const c of start.odprawa.czesci)el(o,'p',c.tekst)
  }
  const rozmowa=el(root,'div','','czeslaw')
  rozmowa.setAttribute('role','log')
  rozmowa.setAttribute('aria-live','polite')
  rozmowa.setAttribute('aria-label','Rozmowa z Czesławem')
  // Odpowiedź analityczna przychodzi w częściach. Fakt, hipoteza, rekomendacja i uwaga mają własne podpisy, żeby nikt nie wziął
  // przypuszczenia za pewnik. Odpowiedź z danymi o zdrowiu nie jest zapisywana i okno mówi to od razu.
  const dymek=(kto,tekst,zrodlo=null,czesci=null,zdrowie=false,puenta=null)=>{
    const d=el(rozmowa,'div','','uwaga')
    d.dataset.kto=kto
    el(d,'b',kto==='czlowiek'?'Ty':'Czesław'+(zrodlo&&ZRODLO[zrodlo]?' · '+(cel&&zrodlo==='lokalna'?'z danych zawodnika, które dziś widzisz':ZRODLO[zrodlo]):'')+(zdrowie?' · z danymi o zdrowiu, nie zapisuję':''))
    if(czesci?.length)for(const r of Object.keys(CZESCI)){
      const l=czesci.filter(c=>c.rodzaj===r)
      if(!l.length)continue
      const blok=el(d,'div')
      blok.dataset.czesc=r
      el(blok,'small',CZESCI[r])
      for(const c of l)el(blok,'p',c.tekst)
    }
    else for(const linia of String(tekst).split('\n'))el(d,'p',linia)
    if(puenta)el(d,'p',puenta,'sub').dataset.puenta=''
    d.scrollIntoView?.({block:'nearest'})
  }
  for(const w of start.historia)dymek(w.kto,w.tekst,w.zrodlo)
  const pytaj=async tekst=>{
    const t=tekst.trim()
    if(!t)return 'Wpisz pytanie.'
    dymek('czlowiek',t)
    try{
      const w=await api('czeslaw',{tekst:t,miejsce:m,...osoba})
      dymek('czeslaw',w.tresc,w.zrodlo,w.czesci,w.zdrowie===true,w.puenta)
      // Odpowiedź przygotowała propozycję: lista pod rozmową pokazuje ją od razu, z przyciskami decyzji.
      if(w.propozycja)pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)
    }catch(e){
      if(!Object.hasOwn(BLEDY,e.message))throw e
      return BLEDY[e.message]
    }
  }
  const skroty=el(root,'div','','wiersz')
  for(const p of start.podpowiedzi)przycisk(skroty,p,()=>pytaj(p))
  const pole=el(el(root,'label','Pytanie do Czesława'),'input')
  pole.maxLength=1000
  pole.autocomplete='off'
  const wyslij=przycisk(root,'Zapytaj',async()=>{
    const w=await pytaj(pole.value)
    if(!w)pole.value=''
    return w
  },'glowny')
  pole.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();wyslij.click()}}
  // Propozycje: to jedyne miejsce, w którym Czesław może cokolwiek zmienić, i zawsze rękami człowieka.
  const czekajace=el(root,'section')
  const pokazPropozycje=lista=>{
    czekajace.replaceChildren()
    if(!lista.length)return
    el(czekajace,'h2','Propozycje Czesława')
    el(czekajace,'p','Nic się nie zmieni, dopóki nie zatwierdzisz. Propozycja wygasa po dobie.','sub')
    for(const p of lista){
      const blok=el(czekajace,'div','','uwaga')
      blok.dataset.propozycja=p.narzedzie
      el(blok,'p',p.opis)
      const decyzja=typ=>async()=>{
        try{await api(typ,{id:p.id})}catch(e){
          if(e.message==='403'){pokazPropozycje((await api('czeslawPropozycje',{})).propozycje);return 'Serwer odmówił: nie masz dziś uprawnień do tej zmiany.'}
          if(!Object.hasOwn(BLEDY,e.message))throw e
          return BLEDY[e.message]
        }
        pokazPropozycje((await api('czeslawPropozycje',{})).propozycje)
        return typ==='czeslawZatwierdz'?'Zatwierdzono. Zmiana jest zapisana.':'Odrzucono.'
      }
      const wiersz=el(blok,'div','','wiersz')
      przycisk(wiersz,'Zatwierdź',decyzja('czeslawZatwierdz'),'glowny')
      przycisk(wiersz,'Odrzuć',decyzja('czeslawOdrzuc'))
    }
  }
  pokazPropozycje(start.propozycje)
  if(start.pamiec){
    el(root,'p',start.pamiec==='ogolna'?'Pamiętam przez 30 dni tylko rozmowy, w których nie pada żaden zawodnik. Rozmów o konkretnych osobach nie zapisuję.':'Rozmowę pamiętam przez 30 dni. Widzisz ją tylko Ty i jest w kopii Twoich danych.','sub')
    przycisk(root,'Usuń tę rozmowę',async()=>{
      await api('czeslawZapomnij',{potwierdzam:true})
      rozmowa.replaceChildren()
      return 'Rozmowa usunięta.'
    })
  }else el(root,'p','Tej rozmowy nie zapisuję.','sub')
}
