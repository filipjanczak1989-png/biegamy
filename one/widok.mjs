import {odznaki} from '/katalog.js'
const dni=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
const klucz=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')

export async function widok(typ,cel,{root,el,przycisk,lista,api,pokaz,wykonaj}){
  const dalej=()=>widok(typ,cel,{root,el,przycisk,lista,api,pokaz,wykonaj})
  root.replaceChildren()
  const pasek=el(root,'div','','wiersz')
  przycisk(pasek,cel?'Wróć do planowania':'Wróć do tygodnia',pokaz)
  if(typ!=='Odznaki')przycisk(pasek,'Odśwież widok',dalej)
  el(root,'h1',typ)
  if(typ==='Raport sezonu'){
    const podsumowanie=el(root,'section')
    const rysuj=async rok=>{
      const s=await api('sezon',{cel,rok})
      podsumowanie.replaceChildren()
      const naglowek=el(podsumowanie,'div','','wiersz')
      el(naglowek,'h2',s.nazwa+' · '+s.rok)
      if(s.lata.length>1){
        const wybor=lista(naglowek,'Rok zapisu',s.lata.map(x=>[x,x]),s.rok)
        wybor.onchange=()=>wykonaj(()=>rysuj(+wybor.value))
      }
      const ile=s.miesiace.reduce((n,m)=>n+m.zapisy,0)
      const komentarze=s.miesiace.reduce((n,m)=>n+m.uwagi,0)
      el(podsumowanie,'p','Zapisane sesje mobilności · '+ile+'  /  Z komentarzem · '+komentarze,'uwaga')
      el(podsumowanie,'p','Według daty zapisu w Polsce. Raport obejmuje tylko sesje przypisane do Ciebie.')
      if(!s.miesiace.length)el(podsumowanie,'p','Brak zapisów i decyzji w tym roku.')
      for(const m of s.miesiace){
        const blok=el(podsumowanie,'section')
        const miesiac=new Date(m.miesiac+'-01T12:00Z').toLocaleDateString('pl-PL',{month:'long',year:'numeric',timeZone:'Europe/Warsaw'})
        el(blok,'h2',miesiac)
        el(blok,'p','Sesje · '+m.zapisy+'  /  Uwagi · '+m.uwagi+'  /  Decyzje · '+m.decyzje.length)
        for(const h of m.decyzje){
          const zmiany=el(blok,'details')
          el(zmiany,'summary',h.dzien+' · '+(h.typ==='zatwierdz'?'Zatwierdzono':'Odrzucono')+' · szkic '+h.wersja)
          h.przed.forEach((v,i)=>{
            if(v!==h.propozycja[i])el(zmiany,'p',dni[i]+' · '+v+' → '+h.propozycja[i])
          })
          if(h.typ==='zatwierdz'&&!s.szkic&&h.przed.some((x,i)=>x!==s.plan[i])){
            przycisk(zmiany,'Odtwórz wcześniejszy tydzień w szkicu',async()=>{
              await api('szkic',{cel,z:cel,wersja:s.wersja,wersjaZ:s.wersja,przywroc:h.wersja})
              await pokaz()
              return 'Odtworzono szkic. Porównaj dni przed zatwierdzeniem.'
            })
          }
        }
      }
    }
    await rysuj(null)
    return
  }
  if(typ==='Historia'){
    const zakres=cel?{cel}:{}
    const h=await api('historiaSerii',zakres)
    el(root,'p',cel?'Zapisane serie podopiecznego · aktualny tydzień':'Cel mobilności · '+h.cel+' z '+h.zaplanowane+' w tym tygodniu')
    if(!cel){
      const stan=await api('seria')
      for(const [dzien,n] of stan.serie.entries()){
        if(n!==16||h.wyniki.some(w=>w.aktualna&&w.dzien===dzien))continue
        przycisk(root,'Zapisz w historii · '+dni[dzien],async()=>{
          await api('zapisSerii',{dzien,wersja:h.wersja,tydzien:h.tydzien})
          await dalej()
          return 'Zapisano ukończoną mobilność bez kilometrów.'
        })
      }
    }
    if(!h.wyniki.length)el(root,'p','Brak zapisów. Ukończoną serię można zapisać z tej strony.')
    for(const w of h.wyniki){
      const blok=el(root,'section','','uwaga')
      el(blok,'b','Mobilność · '+dni[w.dzien]+' · 16/16 ręcznie')
      el(blok,'p','Zapis · '+w.data+(w.aktualna?' · bieżący plan':' · archiwum'))
      if(w.komentarz)el(blok,'p','Trener · '+w.komentarz)
      else if(cel){
        const wybor=lista(blok,'Komentarz',h.uwagi.map((tekst,i)=>[i,tekst]))
        przycisk(blok,'Dodaj komentarz',async()=>{
          await api('komentuj',{cel,nr:w.nr,wybor:+wybor.value})
          await dalej()
          return 'Komentarz zapisany przy serii.'
        })
      }
    }
    if(!cel&&h.wyniki.length)przycisk(root,'Oceń odznaki mobilności',async()=>{
      const r=await api('ocenSerie',{wersja:h.wersja,tydzien:h.tydzien})
      await widok('Odznaki',null,{root,el,przycisk,lista,api,pokaz,wykonaj})
      return 'Nowe odznaki za mobilność · '+r.nowe.length
    })
    return
  }
  if(typ==='Odznaki'){
    const {historia,zmiany,nieustalone}=await api('medale')
    const zdobyte=new Map()
    for(const w of historia){
      const podstawy=new Map()
      for(const z of zmiany.filter(z=>z.id===w.id))podstawy.set(z.zrodlo+'/'+z.data,z.status)
      if(!podstawy.size||[...podstawy.values()].includes('przyznana'))zdobyte.set(w.id,w.dzien)
    }
    el(root,'p','Oryginalny katalog BiegaMy · '+odznaki.length+' pozycji. Historia dotyczy tylko lokalnej próby.')
    el(root,'p','Odznaki próbne · '+zdobyte.size,'uwaga')
    if(nieustalone)el(root,'p','Import czeka na decyzję. Historia pokazuje poprzednią ocenę.')
    const kategorie=[...new Set(odznaki.map(o=>o.cat))]
    const filtr=lista(root,'Kategoria',[['','Wszystkie'],...(historia.length?[['proba','Zdobyte w próbie']]:[]),...kategorie.map(x=>[x,x])])
    const spis=el(root,'div','','galeria')
    function rysuj(){
      spis.replaceChildren()
      for(const o of odznaki.filter(x=>filtr.value==='proba'?zdobyte.has(x.id):!filtr.value||x.cat===filtr.value)){
        const d=el(spis,'article')
        const grafika=window.bmOdznakaSrc(o.id,96)
        const obraz=el(d,'img')
        obraz.loading='lazy'
        obraz.alt=''
        obraz.onerror=()=>{obraz.remove();el(d,'small','Grafika niedostępna lokalnie')}
        obraz.src=grafika.startsWith('assets/')?'/'+grafika:'/assets/odznaki/male/'+o.id+'.webp'
        const opis=el(d,'div')
        el(opis,'b',o.name)
        el(opis,'p',o.desc)
        const nadanie=historia.find(w=>w.id===o.id)
        if(nadanie){
          const szczegoly=el(opis,'details')
          el(szczegoly,'summary',(zdobyte.has(o.id)?'Próba':'Unieważniona')+' · '+nadanie.dzien+' · historia')
          const wpisy=zmiany.filter(z=>z.id===o.id)
          if(!wpisy.length)el(szczegoly,'small','Starszy zapis bez metadanych.')
          for(const z of wpisy){
            el(szczegoly,'p',[z.data,z.zrodlo,z.status,'reguła '+z.regula.slice(0,8),z.powod].filter(Boolean).join(' · '))
          }
        }
        else if(o.bez_reguly||o.z_bazy)el(opis,'small',o.bez_reguly?'Brak aktywnej reguły':'Tylko zatwierdzone źródło')
        const poziom=window.bmOdznakaPoziom(o.id)
        if(poziom)el(opis,'small',poziom.nazwa+' · '+poziom.poziom+'/'+poziom.z)
      }
    }
    filtr.onchange=rysuj
    rysuj()
    return
  }
  if(typ==='Wiadomości'){
    const zakres=cel?{cel}:{}
    const w=await api('skrzynka',zakres)
    el(root,'p','Rozmowa testowa · '+(cel?'z podopiecznym':'z trenerem')+' · gotowe zdania')
    const r=el(root,'div','','wiersz')
    const tekst=lista(r,'Wiadomość',w.zdania.map((x,i)=>[i,x]))
    const id=klucz()
    przycisk(r,'Wyślij',async()=>{
      await api('wiadomosc',{...zakres,wybor:+tekst.value,klucz:id})
      await dalej()
      return 'Wiadomość zapisana lokalnie.'
    },'glowny')
    if(!w.wiadomosci.length)el(root,'p','Brak wiadomości. Wybierz pierwsze zdanie.')
    for(const m of w.wiadomosci){
      const d=el(root,'section','','uwaga')
      el(d,'small',m.dzien+' · '+(m.wlasna?'Ty':cel?'Zawodnik':'Trener'))
      el(d,'p',m.tekst)
      if(m.nowa)przycisk(d,'Oznacz jako przeczytaną',async()=>{
        await api('przeczytano',{...zakres,nr:m.nr})
        await dalej()
        return 'Wiadomość przeczytana.'
      })
    }
    return
  }
  if(typ==='Społeczność'){
    const stan=await api('seria')
    const tablica=await api('wpisyGrupy')
    el(root,'p','Widoczne wyłącznie w Twojej organizacji testowej. Bez nazwisk i wyników sportowych.')
    for(const [dzien,n] of stan.serie.entries()){
      if(n!==16||tablica.some(w=>w.moja&&w.dzien===dzien))continue
      przycisk(root,'Udostępnij mobilność · '+dni[dzien],async()=>{
        await api('publikacja',{dzien,tydzien:stan.tydzien,wersja:stan.wersja})
        await dalej()
        return 'Wpis jest widoczny dla grupy.'
      },'glowny')
    }
    if(!tablica.length)el(root,'p','W tym tygodniu nikt jeszcze nie udostępnił serii.')
    for(const w of tablica){
      if(w.wycofany){
        el(root,'p',dni[w.dzien]+' · Wpis wycofany. Tylko Ty widzisz tę informację.')
        continue
      }
      el(root,'p',dni[w.dzien]+' · '+(w.moja?'Ty':'Osoba z grupy')+' · Mobilność · 16/16 ręcznie','uwaga')
      el(root,'small','Brawa · '+w.reakcje)
      if(w.wsparcie)el(root,'p',w.moja?'Wiadomość z grupy · Brawo za regularność! ('+w.wsparcie+')':'Wysłano wsparcie.')
      if(!w.moja&&!w.wsparcie){
        przycisk(root,w.mojaReakcja?'Wyślij „Brawo za regularność!”':'Biję brawo',async()=>{
          await api(w.mojaReakcja?'wsparcie':'reakcja',{nr:w.nr})
          await dalej()
          return w.mojaReakcja?'Wiadomość przekazana.':'Dodano brawa.'
        })
      }
      if(w.moja){
        el(root,'small','Po wycofaniu tej serii nie można udostępnić ponownie.')
        przycisk(root,'Wycofaj wpis · '+dni[w.dzien],async()=>{
          await api('wycofaj',{dzien:w.dzien,tydzien:stan.tydzien,wersja:stan.wersja})
          await dalej()
          return 'Grupa nie widzi już tego wpisu.'
        })
      }
    }
    return
  }
  const d=await api('dzien')
  el(root,'small',d.nazwa+' · '+d.data)
  if(typ==='Mój dzień'){
    el(root,'h2',d.plan)
    el(root,'p','Mobilność w tygodniu · '+d.wykonane+' z '+d.zaplanowane+' ukończonych zajęć.')
    el(root,'p',d.lista.length?'Dziennik jedzenia · '+d.kcal+' kcal':'Brak posiłków w dzienniku.')
    const r=el(root,'div','','wiersz')
    for(const temat of ['Historia','Jedzenie','Odznaki','Społeczność'])przycisk(r,temat,()=>widok(temat,null,{root,el,przycisk,lista,api,pokaz,wykonaj}))
    return
  }
  if(typ==='Miasto Dobra'){
    const info=await api('wyzwania')
    el(root,'h2','Dla Fabianka · cel '+info.celKm.toLocaleString('pl-PL')+' km')
    el(root,'p','Kamienie milowe co 1 000 km i na mecie. Wynik historyczny niedostępny.')
    el(root,'h2','Wyzwania kilometrowe')
    for(const w of info.wyzwania){
      const o=odznaki.find(x=>x.id===w.id)
      el(root,'p',(o?.name??'Wyzwanie')+' · '+w.km+' km · '+w.od+' do '+w.koniec)
    }
    el(root,'p','Brak zatwierdzonego odczytu wydarzeń. Przyjmowanie kilometrów, deklaracje i przyznawanie odznak są wyłączone.','uwaga')
    const wynik=await api('probaAkcji')
    el(root,'h2','Próba kwalifikacji · World')
    if(wynik.stan==='brak')el(root,'p','Najpierw zakończ przejście w World. Gra i symulator nie zasilają zbiórki.')
    else{
      el(root,'p','Źródło: '+wynik.zrodlo+'. Wynik wirtualny nie kwalifikuje się. Bez zmian w akcji.')
      if(wynik.stan==='archiwum')el(root,'strong','Archiwum próby · bez naliczenia')
      else przycisk(root,'Zamknij próbę World',async()=>{
        await api('zamknijProbe')
        await dalej()
        return 'Próba zakończona.'
      })
    }
    el(root,'h2','Cegiełki · wyzwanie dnia')
    el(root,'p',d.wyzwanie.opis+' · Podgląd zadania bez zapisu wyniku.')
    el(root,'h2','Warunki odznak akcji')
    const spis=el(root,'div','','galeria')
    for(const o of d.zasady){
      const karta=el(spis,'article')
      const img=el(karta,'img')
      img.alt=''
      img.src='/assets/odznaki/'+o.id+'.webp'
      const opis=el(karta,'div')
      el(opis,'b',o.name)
      el(opis,'p',o.desc)
    }
    return
  }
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
