import {galeria} from './galeria.mjs'

// Elementy i obsługa błędów pochodzą z bieżącego widoku One.
export async function wspolny(typ,{root,el,przycisk,lista,api,dalej}){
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
  if(typ==='Miasto Dobra'){
    const m=await czytaj('akcje')
    el(root,'h2','Ulice Miasta Dobra')
    el(root,'p','Brak zatwierdzonego zestawienia ulic. Poniżej przykłady z BiegaMy, poza licznikiem akcji.')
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
    const {cele,post,celImportu}=await czytaj('sport')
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
      const pola=['metry','sekundy','dni'].map(k=>{
        const a=pole(root,k,stan.cele?.[k]??'')
        a.type='number'
        a.min=1
        return [k,a]
      })
      akcja(root,'Zapisz cele','cele',null,()=>Object.fromEntries(pola.map(([k,a])=>[k,a.valueAsNumber])))
    }else for(const k of ['tydzien','miesiac']){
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
    return
  }
  const stan=await czytaj('stan')
  const ja=stan.osoby.find(o=>o.id===stan.kto)
  if(typ==='Profil'){
    const nazwa=pole(root,'Moja nazwa',ja?.nazwa??'')
    const w=lista(root,'Widoczność',['prywatny','znajomi','publiczny'].map(k=>[k,k]),ja?.widok)
    el(root,'p','Profil publiczny jest widoczny w Twojej organizacji.')
    akcja(root,'Zapisz profil','profil',null,()=>({nazwa:nazwa.value,widok:w.value}))
    for(const o of stan.osoby)if(ja&&o!==ja){
      const a=el(root,'article')
      el(a,'h3',o.nazwa)
      if(o.otrzymane)akcja(a,'Przyjmij','akceptuj',o.id)
      else if(o.znajomy||o.wyslane)akcja(a,o.znajomy?'Usuń znajomość':'Anuluj zaproszenie','rozlacz',o.id)
      else akcja(a,'Zaproś','zapros',o.id)
      akcja(a,o.obserwuje?'Przestań obserwować':'Obserwuj',o.obserwuje?'przestan':'obserwuj',o.id)
      akcja(a,'Zablokuj','blok',o.id)
    }
    for(const id of stan.blokady)akcja(root,'Odblokuj '+id,'odblokuj',id)
    return
  }
  el(root,'h2','Treningi znajomych')
  if(!ja)el(root,'p','Zacznij od uzupełnienia profilu.')
  if(ja&&stan.mozePisac){
    const sport=await czytaj('sport')
    for(const b of sport.biegi){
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
  const autor=id=>stan.osoby.find(o=>o.id===id)?.nazwa
  for(const w of stan.wpisy){
    const a=el(root,'article')
    el(a,'h3',autor(w.autor))
    el(a,'p',w.tresc)
    if(w.autor===stan.kto){
      if(w.widok==='prywatny')el(a,'p','Widoczne tylko dla Ciebie')
      else akcja(a,'Cofnij publikację','cofnij',w.id)
    }
    for(const k of w.komentarze)el(a,'p',autor(k.autor)+' · '+k.tresc)
    if(ja&&stan.mozePisac){
      const k=pole(a,'Komentarz')
      akcja(a,'Dodaj komentarz','komentarz',w.id,()=>({tresc:k.value}))
    }
  }
}
