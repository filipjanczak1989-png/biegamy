import {galeria} from './galeria.mjs'

// Elementy i obsługa błędów pochodzą z bieżącego widoku One.
export async function wspolny(typ,{root,el,przycisk,lista,api,dalej,otworz,przed}){
  const czytaj=typ=>api('heritage',{typ})
  function akcja(p,nazwa,typ,id,dane=()=>({})){
    const klucz=crypto.randomUUID()
    return przycisk(p,nazwa,async()=>{
      await api('heritage',{typ,klucz,...(id?{id}:{}),...dane()})
      await dalej()
    })
  }
  function pole(p,nazwa,v=''){
    const a=el(el(p,'label',nazwa),'input')
    a.value=v
    return a
  }
  if(typ==='Starty'){
    const r=await czytaj('starty')
    el(root,'h2','Kalendarz zawodów')
    el(root,'p','Cel i zgłoszenie są osobnymi etapami. Wynik wymaga potwierdzenia.')
    if(!r.dostepne)return el(root,'p','Kalendarz zawodów nie jest jeszcze połączony z One. Plan treningów pozostaje w Moim tygodniu.','uwaga')
    if(!r.starty.length&&!r.cele.length)el(root,'p','Brak zatwierdzonych wydarzeń i celów.')
    for(const g of r.cele)el(root,'p',g.data+' · cel · '+g.nazwa)
    for(const w of r.starty){
      const a=el(root,'article')
      el(a,'h3',w.nazwa)
      el(a,'p',[w.data,w.plan?'cel':null,w.zgloszenie?'zgłoszenie':null,w.stan].filter(Boolean).join(' · '))
      if(!w.stan)el(a,'small','Brak potwierdzenia udziału lub wyniku')
      if(w.wynikMs)el(a,'p','Wynik · '+w.wynikMs/1000+' s'+(w.rekord?' · rekord życiowy':''))
    }
    return
  }
  if(typ==='Miasto Dobra'){
    const m=await czytaj('akcje')
    el(root,'h2','Ulice Miasta Dobra')
    const mapa=el(root,'img','','mapa-miasta')
    mapa.src='/assets/miasto/tlo-mapy.webp'
    mapa.alt='Miasto Dobra · mapa ulic'
    const u=m.ulica
    if(!u)el(root,'p','Brak zatwierdzonego zestawienia ulic.','uwaga')
    else{
      const a=el(root,'article')
      el(a,'h3',u.nazwa)
      el(a,'p',u.stan+(u.poziom?' · poziom '+u.poziom:''))
      el(a,'p',u.metry===null?'Brak potwierdzonego wyniku':u.metry/1000+' / '+u.celM/1000+' km · '+u.procent+'%')
      for(const [k,n] of Object.entries(u.liczby))el(a,'p',k+' · '+(n??'brak danych'))
      if(u.zrodla)el(a,'p','Przed limitami · GPS '+u.zrodla.gps+' m · sprzęt '+u.zrodla.sprzet+' m · ręcznie '+u.zrodla.recznie+' m · ponad limit '+u.zrodla.ponadLimity+' m')
    }
    if(m.wklad){
      const moje=el(root,'details')
      el(moje,'summary','Mój wkład · '+m.wklad.metry+' m')
      for(const w of m.wklad.pozycje)el(moje,'p',w.dzien+' · '+w.zrodlo+' · '+w.metry+' z '+w.brutto+' m · rewizja '+w.wersja)
    }
    const jak=el(root,'details')
    el(jak,'summary','Skąd pochodzą kilometry i poziomy?')
    el(jak,'p','Liczy się ostatnia zatwierdzona wersja w okresie akcji. Źródła mają wspólny limit na osobę i dzień. World nie zwiększa wyniku. Po zamknięciu obowiązuje licznik organizatora.')
    for(const p of m.poziomy){
      el(jak,'h3',p.nr+' · '+p.nazwa)
      el(jak,'p',p.opis)
    }
    el(root,'h2','Przykłady z BiegaMy')
    el(root,'p','Te ulice nie zasilają licznika akcji.')
    const grid=el(root,'div','','kolekcja')
    const pliki={bieg:'brama-start-meta',szkolna:'szkola',urodzinowa:'domek-urodzinowy',sloneczna:'ulica-zbudowana'}
    for(const u of m.przyklady){
      const a=el(grid,'article')
      const img=el(a,'img')
      img.alt=''
      img.src='/assets/miasto/'+pliki[u.id]+'.webp'
      el(a,'small','Przykład · poziom '+u.poziom)
      el(a,'h3',u.nazwa)
      el(a,'p',u.forma)
      const prog=el(a,'progress')
      prog.max=u.cel
      prog.value=u.km
      prog.setAttribute('aria-label',u.nazwa)
      el(a,'p',u.km+' / '+u.cel+' km')
    }
    el(root,'h2','Archiwum · '+m.mikolajki.nazwa)
    el(root,'p',m.mikolajki.dystanse+' · zapisy zamknięte. Kilometry i deklaracje nie potwierdzają wpłat.')
    return
  }
  if(typ==='Odznaki')return galeria(root,await czytaj('sport'))
  if(typ==='Cele'||typ==='Wyzwania'){
    const {cele,post,celImportu,celOne}=await czytaj('sport')
    if(typ==='Cele'){
      const stan=await czytaj('stan')
      if(celImportu)el(root,'p','Wkład do celu One w tygodniu importu · '+celImportu.suma+' m · '+celImportu.procent+'%')
      for(const [i,o] of cele.entries()){
        el(root,'h2',['Tydzień','Miesiąc','Rok'][i]+' od '+o.start)
        el(root,'p',o.metry+' m · '+(o.sekundy===null?'brak pełnego czasu':o.sekundy+' s')+' · dni '+o.dni+' · starty '+o.starty)
        if(o.osiagniete.length)el(root,'p','Osiągnięte cele · '+o.osiagniete.join(', '))
      }
      if(!stan.osoby.some(o=>o.id===stan.kto))return el(root,'p','Aby ustawić cele, uzupełnij profil.')
      el(root,'h2','Moje cele tygodniowe')
      if(celOne)el(root,'p','Cel dystansu w One · '+celOne+' m')
      const pola=['sekundy','dni'].map(k=>{
        const a=pole(root,k,stan.cele?.[k]??'')
        a.type='number'
        a.min=1
        return [k,a]
      })
      akcja(root,'Zapisz cele','cele',null,()=>Object.fromEntries(pola.map(([k,a])=>[k,a.valueAsNumber])))
    }else{
      const rok=cele.find(w=>w.okres==='rok')
      if(rok)el(root,'p','W tym roku · '+rok.metry+' m · '+rok.dni+' dni biegu')
      for(const k of ['tydzien','miesiac']){
        el(root,'h2',k==='tydzien'?'Ten tydzień':'Ten miesiąc')
        for(const w of post[k]){
          el(root,'h3',w.title)
          el(root,'p',w.desc+' · '+w.wynik+' / '+w.target+' '+w.unit)
          const p=el(root,'progress')
          p.max=100
          p.value=w.procent
          p.setAttribute('aria-label',w.title)
        }
      }
      el(root,'h2','Wydarzenia specjalne')
      for(const w of post.archiwum){
        el(root,'h3',w.od+' – '+w.koniec)
        el(root,'p',w.metry+' m · próg '+w.km+' km · zestawienie historyczne')
      }
    }
    return
  }
  const kategoria=typ==='Profil'?'osoby':typ==='Pojedynki'?'pojedynki':'wpisy'
  const {szukaj='',po=null}=przed??{}
  const stan=await api('heritage',{typ:'strona',lista:kategoria,szukaj,po})
  function strony(){
    const pasek=el(root,'div','','wiersz')
    if(po)przycisk(pasek,'Pierwsza strona',()=>otworz({szukaj}))
    if(stan.nastepna)przycisk(pasek,'Następna strona',()=>otworz({szukaj,po:stan.nastepna}))
  }
  function wyszukaj(){
    const r=el(root,'div','','wiersz')
    const poleFiltra=pole(r,kategoria==='osoby'?'Szukaj osób':'Szukaj wpisów',szukaj)
    poleFiltra.type='search'
    poleFiltra.maxLength=64
    const btn=przycisk(r,'Szukaj',()=>otworz({szukaj:poleFiltra.value}))
    poleFiltra.onkeydown=e=>{if(e.key==='Enter')btn.click()}
    if(szukaj)przycisk(r,'Wyczyść',()=>otworz(null))
  }
  const ja=stan.osoby.find(o=>o.id===stan.kto)
  if(typ==='Pojedynki'){
    el(root,'p','Zaproś zawodnika w Profilu. Po akceptacji porównujemy wyłącznie wyniki z okresu pojedynku.')
    if(!stan.pojedynki.length)el(root,'p','Brak pojedynków.')
    for(const d of stan.pojedynki){
      const a=el(root,'article')
      const jednostka={km:'km',count:'biegi',pace_5k:'s/km · minimum 5 km'}[d.tryb]
      el(a,'h3',d.rywal+' · '+jednostka)
      el(a,'p',d.stan+' · '+d.dni+' dni')
      if(d.start)el(a,'p',[d.start,d.koniec].map(t=>new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'})).join(' – ')+' · Warszawa')
      const autor=d.od===stan.kto
      if(d.stan==='oczekuje'){
        if(autor)akcja(a,'Anuluj','anuluj',d.id)
        else{
          akcja(a,'Akceptuję i udostępniam wynik','przyjmij',d.id,()=>({zgoda:true}))
          akcja(a,'Odrzuć','odrzuc',d.id)
        }
      }
      if(d.a!=null)el(a,'p','Ty · '+(autor?d.a:d.b)+' / Rywal · '+(autor?d.b:d.a))
      if(d.stan==='trwa'){
        akcja(a,'Przelicz wynik','przelicz',d.id)
        akcja(a,'Wycofaj zgodę','wycofajZgode',d.id)
      }
      if(d.stan==='koniec')el(a,'strong','Wynik końcowy · '+(!d.wygrana?'remis':d.wygrana===(autor?'autor':'adresat')?'wygrana':'przegrana'))
    }
    strony()
    return
  }
  if(typ==='Profil'){
    const nazwa=pole(root,'Moja nazwa',ja?.nazwa??'')
    const w=lista(root,'Widoczność',['prywatny','znajomi','publiczny'].map(k=>[k,k]),ja?.widok)
    el(root,'p','Profil publiczny jest widoczny w Twojej organizacji.')
    akcja(root,'Zapisz profil','profil',null,()=>({nazwa:nazwa.value,widok:w.value}))
    el(root,'h2','Osoby w organizacji')
    wyszukaj()
    if(ja&&stan.osoby.length===1)el(root,'p','Brak widocznych osób dla tego wyszukiwania.')
    for(const o of stan.osoby)if(ja&&o!==ja){
      const a=el(root,'article')
      el(a,'h3',o.nazwa)
      if(o.otrzymane)akcja(a,'Przyjmij','akceptuj',o.id)
      else if(o.znajomy||o.wyslane)akcja(a,o.znajomy?'Usuń znajomość':'Anuluj zaproszenie','rozlacz',o.id)
      else akcja(a,'Zaproś','zapros',o.id)
      akcja(a,o.obserwuje?'Przestań obserwować':'Obserwuj',o.obserwuje?'przestan':'obserwuj',o.id)
      akcja(a,'Zablokuj','blok',o.id)
      const d=el(a,'details')
      el(d,'summary','Zaproś do pojedynku')
      const rodzaj=lista(d,'Miara',[['km','Kilometry'],['count','Liczba biegów'],['pace_5k','Tempo od 5 km']])
      const dni=pole(d,'Dni (3–60)','7')
      dni.type='number'
      dni.min=3
      dni.max=60
      el(d,'p','Oboje zobaczycie tylko wynik za okres od przyjęcia zaproszenia.')
      akcja(d,'Zapraszam i udostępniam wynik','pojedynek',o.id,()=>({dni:dni.valueAsNumber,tryb:rodzaj.value,zgoda:true}))
    }
    strony()
    async function blokady(po=null,n=0){
      const wynik=await api('heritage',{typ:'strona',lista:'blokady',po})
      for(const id of wynik.blokady)akcja(root,'Odblokuj profil '+(++n),'odblokuj',id)
      if(wynik.nastepna){
        const btn=przycisk(root,'Dalsze blokady',async()=>{await blokady(wynik.nastepna,n);btn.remove()})
      }
    }
    if(stan.blokady.length)await blokady()
    return
  }
  el(root,'h2','Treningi znajomych')
  wyszukaj()
  function zglos(a,id,komentarz){
    const d=el(a,'details')
    el(d,'summary',komentarz?'Zgłoś komentarz':'Zgłoś wpis')
    const powod=lista(d,'Powód',[['spam','Spam'],['obraza','Obraza'],['prywatnosc','Prywatność'],['nieodpowiednie','Nieodpowiednie'],['inne','Inne']])
    akcja(d,'Wyślij zgłoszenie','zglos',id,()=>({powod:powod.value,komentarz}))
  }
  if(!ja)el(root,'p','Zacznij od uzupełnienia profilu.')
  if(ja&&stan.mozePisac){
    const wpis=el(root,'article')
    const poleWpisu=pole(wpis,'Nowy wpis')
    poleWpisu.maxLength=280
    const odbiorcy=lista(wpis,'Widoczność wpisu',[['prywatny','Tylko ja'],['znajomi','Znajomi'],['publiczny','Organizacja']])
    akcja(wpis,'Dodaj wpis','post',null,()=>({tresc:poleWpisu.value,widok:odbiorcy.value}))
    let sport
    try{sport=await czytaj('sport')}catch{el(root,'p','Udostępnianie treningów chwilowo niedostępne.')}
    for(const b of sport?.biegi??[]){
      const a=el(root,'details')
      el(a,'summary','Udostępnij · '+new Date(b.utc).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'})+' · '+b.metry+' m · '+b.zrodlo)
      const pola=lista(a,'Treść wpisu',[['dystans',b.metry+' m'],['dystans-czas',b.metry+' m · '+b.sekundy+' s']])
      const zgoda=pole(a,'Zgadzam się na publikację tego podsumowania znajomym')
      zgoda.type='checkbox'
      const btn=akcja(a,'Opublikuj znajomym','udostepnij',b.id,()=>({pola:pola.value,zgoda:zgoda.checked,widok:'znajomi',wersja:sport.wersja}))
      btn.disabled=true
      zgoda.onchange=()=>{btn.disabled=!zgoda.checked}
      pola.onchange=()=>{btn.disabled=true;zgoda.checked=false}
    }
  }
  if(!stan.wpisy.length)el(root,'p','Brak widocznych wpisów.')
  for(const w of stan.wpisy){
    const a=el(root,'article')
    el(a,'h3',w.nazwa)
    el(a,'p',w.tresc)
    if(w.edytowano)el(a,'small','Po edycji')
    if(w.autor!==stan.kto&&ja&&stan.mozePisac&&!w.ukryty){
      const b=akcja(a,w.brawo?'Cofnij brawo':'Brawo','reakcja',w.id,()=>({brawo:!w.brawo}))
      b.setAttribute('aria-pressed',String(w.brawo))
    }
    if(w.brawa)el(a,'p','Brawa · '+w.brawa)
    if(w.autor===stan.kto){
      if(w.rodzaj==='tekst'&&!w.ukryty&&stan.mozePisac){
        const d=el(a,'details')
        el(d,'summary','Edytuj wpis')
        const zmiana=pole(d,'Treść po zmianie',w.tresc)
        zmiana.maxLength=280
        akcja(d,'Zapisz zmianę','edytuj',w.id,()=>({tresc:zmiana.value,rewizja:w.rewizja??0}))
      }
      akcja(a,'Usuń wpis','usun',w.id)
      if(w.widok==='prywatny')el(a,'p','Widoczne tylko dla Ciebie')
      else akcja(a,'Cofnij publikację','cofnij',w.id)
    }else if(ja&&stan.mozePisac)zglos(a,w.id)
    if(w.ukryty)el(a,'p','Wpis ukryty po zgłoszeniach.')
    function komentarze(dane,po){
      const sekcja=el(a,'div')
      for(const k of dane){
        el(sekcja,'p',k.nazwa+' · '+k.tresc)
        if(k.autor===stan.kto||w.autor===stan.kto)akcja(sekcja,'Usuń komentarz','usunKomentarz',w.id,()=>({komentarz:k.id}))
        if(k.autor!==stan.kto&&ja&&stan.mozePisac)zglos(sekcja,w.id,k.id)
      }
      if(po){
        const btn=przycisk(sekcja,'Dalsze komentarze',async()=>{
          const r=await api('heritage',{typ:'strona',lista:'komentarze',id:w.id,po})
          btn.remove()
          komentarze(r.komentarze,r.nastepna)
        })
      }
    }
    komentarze(w.komentarze,w.dalej)
    if(!w.ukryty&&ja&&stan.mozePisac){
      const k=pole(a,'Komentarz')
      akcja(a,'Dodaj komentarz','komentarz',w.id,()=>({tresc:k.value}))
    }
  }
  strony()
}
