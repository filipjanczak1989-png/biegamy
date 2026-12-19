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
  if(typ==='Odznaki'){
    const {historia}=await api('medale')
    const zdobyte=new Map(historia.map(w=>[w.id,w.dzien]))
    el(root,'p','Oryginalny katalog BiegaMy · '+odznaki.length+' pozycji. Historia dotyczy tylko lokalnej próby.')
    el(root,'p','Odznaki próbne · '+historia.length,'uwaga')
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
        if(zdobyte.has(o.id))el(opis,'small','Próba · '+zdobyte.get(o.id))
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
    const tablica=await api('tablica')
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
    for(const temat of ['Jedzenie','Odznaki','Społeczność'])przycisk(r,temat,()=>widok(temat,null,{root,el,przycisk,lista,api,pokaz,wykonaj}))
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
  for(const w of d.lista)el(root,'p',w.pora+' · '+w.kcal+' kcal')
  el(root,'strong',d.lista.length?'Razem · '+d.kcal+' kcal':'Brak posiłków.')
}
