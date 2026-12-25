const data=t=>new Date(t).toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw'})
export function galeria(root,{katalog,historia,spelnione,maksimum,archiwumOne}){
  const przyznane=new Map(historia.map(b=>[b.id,b]))
  const widoczne=katalog.filter(b=>!b.hidden||przyznane.has(b.id))
  function el(p,t,v=''){
    const a=document.createElement(t)
    a.textContent=v
    p.append(a)
    return a
  }
  el(root,'p','Prywatna kolekcja. W profilu możesz udostępnić ostatnie odznaki bez dat i wyników.')
  el(root,'h2','Historia przyznań · '+historia.length)
  const proby=new Map(archiwumOne?.proby.map(w=>[w.id,w]))
  function pokazProbe(p,w){
    el(p,'strong','Próba One · '+w.stan)
    for(const d of w.nadania)el(p,'p','Pierwszy zapis · '+d)
    for(const z of w.zmiany)el(p,'p',[z.data,z.zrodlo,z.status,'v'+z.wersja,'reguła '+z.regula,z.powod].filter(Boolean).join(' · '))
  }
  if(archiwumOne?.nieustalone)el(root,'p','Import czeka na decyzję. Widać poprzednią ocenę One.')
  const osobne=[...proby.values()].filter(w=>!widoczne.some(b=>b.id===w.id))
  if(osobne.length){
    const arch=el(root,'details')
    el(arch,'summary','Pozostałe próby One · '+osobne.length)
    for(const w of osobne){
      el(arch,'h3',katalog.find(b=>b.id===w.id)?.name??w.id)
      pokazProbe(arch,w)
    }
  }
  const ostatnie=el(root,'section')
  ostatnie.className='sig-medale'
  el(ostatnie,'h2','Ostatnio przyznane')
  const widok=[...historia].sort((a,b)=>b.czas-a.czas).slice(0,5)
  if(!widok.length)el(ostatnie,'p','Tu pojawią się Twoje pierwsze osiągnięcia.')
  for(const z of widok){
    const b=katalog.find(b=>b.id===z.id),m=el(ostatnie,'div')
    if(b?.plik)Object.assign(el(m,'img'),{src:'/'+b.plik,width:72,height:72,alt:'',onerror(){this.remove()}})
    el(m,'strong',b?.name??'Osiągnięcie historyczne')
    el(m,'small',data(z.czas)+' · '+z.stan)
  }
  const panel=el(root,'div')
  panel.className='wiersz'
  const szukaj=el(el(panel,'label','Szukaj odznaki '),'input')
  szukaj.type='search'
  function filtr(nazwa,opcje){
    const s=el(el(panel,'label',nazwa+' '),'select')
    for(const o of opcje)el(s,'option',o)
    return s
  }
  const kat=filtr('Kategoria',['Wszystkie',...new Set(widoczne.map(b=>b.cat))])
  const stan=filtr('Stan',['Wszystkie','Zdobyte','Niezdobyte','Do weryfikacji','Unieważnione','Spełnione teraz','Historyczne','Zamknięte wydarzenia',...(document.documentElement.hasAttribute('data-beta')?[]:['Próby One']),'Bez aktywnej reguły','Odkryte ukryte odznaki'])
  const progi={pierwsza_5tka:5,dwucyfrowy:10,half_marathon:21,ultra:50}
  const prog=Object.entries(progi).find(([id,km])=>km*1000>maksimum&&widoczne.some(b=>b.id===id))
  if(prog){
    const opis='Najdłuższy bieg · '+maksimum/1000+' / '+prog[1]+' km'
    const p=el(el(root,'p',opis+' '),'progress')
    p.max=prog[1]*1000
    p.value=maksimum
    p.setAttribute('aria-label',opis)
  }
  const info=el(root,'p')
  info.setAttribute('role','status')
  const grid=el(root,'div')
  grid.className='siatka kolekcja'
  const strony=el(root,'nav')
  strony.setAttribute('aria-label','Strony kolekcji odznak')
  const rozmiar=12
  info.tabIndex=-1
  function pokaz(od=0){
    strony.replaceChildren()
    let razem=0
    grid.replaceChildren()
    const fraza=szukaj.value.trim().toLowerCase()
    for(const b of widoczne){
      const h=przyznane.get(b.id)
      const i=!h?2:h.stan==='ważna'?1:h.stan==='zakwestionowana'?3:4
      if(kat.selectedIndex&&kat.value!==b.cat||stan.selectedIndex>0&&stan.selectedIndex<=4&&i!==stan.selectedIndex||
        stan.selectedIndex===5&&!spelnione.includes(b.id)||
        stan.selectedIndex===6&&(!h||spelnione.includes(b.id))||
        stan.selectedIndex===7&&!h?.ocena?.opis.includes('zamknięte wydarzenie')||
        stan.value==='Próby One'&&!proby.has(b.id)||
        stan.value==='Bez aktywnej reguły'&&!b.bez_reguly||
        stan.value==='Odkryte ukryte odznaki'&&!b.hidden||
        !(b.id+' '+b.name+' '+b.desc).toLowerCase().includes(fraza))continue
      razem++
      if(razem<=od||razem>od+rozmiar)continue
      const a=el(grid,'article')
      if(b.plik){
        const img=el(a,'img')
        img.onerror=()=>img.replaceWith(document.createTextNode('Grafika niedostępna'))
        img.src='/'+b.plik
        img.width=b.lokalna?88:56
        img.alt=''
        img.loading='lazy'
      }else el(a,'small','Grafika niedostępna')
      el(a,'small',b.cat+(b.poziom?' · poziom '+b.poziom:''))
      el(a,'h3',b.name)
      el(a,'p',b.desc)
      if(!h&&progi[b.id]){
        const prog=el(a,'progress')
        prog.max=progi[b.id]*1000
        prog.value=maksimum
        prog.setAttribute('aria-label','Najdłuższy bieg · '+b.name)
        el(a,'small',maksimum/1000+' / '+progi[b.id]+' km')
      }
      if(h){
        el(a,'strong',h.stan+' · '+data(h.czas))
        el(a,'p',spelnione.includes(b.id)?'Warunek spełniony teraz':'Bez aktualnego potwierdzenia')
        if(h.ocena&&h.ocena.opis!=='Warunek spełniony teraz')el(a,'small',h.ocena.opis)
        const d=el(a,'details')
        el(d,'summary','Historia i źródło')
        el(d,'p','Ocena Heritage #'+h.nr+' · '+data(h.czas))
        if(proby.has(b.id))pokazProbe(d,proby.get(b.id))
        else if(h.one)el(d,'p','One · import · '+h.one.data+' · '+h.one.status+' · v'+h.one.wersja)
        for(const z of h.decyzje)el(d,'p',data(z.czas)+' · '+z.stan+(z.podstawa?' · '+z.podstawa:''))
      }else if(proby.has(b.id)){
        const d=el(a,'details')
        el(d,'summary','Próba One · '+proby.get(b.id).stan)
        pokazProbe(d,proby.get(b.id))
      }else el(a,'small',b.bez_reguly?'Brak aktywnej reguły':b.regula==='okno'?'Archiwum':b.regula==='baza'?'Decyzja bazy':'Niezdobyta')
    }
    info.textContent=razem?'Widoczne odznaki · '+(od+1)+'–'+(od+grid.childElementCount)+' z '+razem:'Brak odznak dla tych filtrów.'
    function strona(nazwa,n){
      const b=el(strony,'button',nazwa)
      b.type='button'
      b.style.minHeight='44px'
      b.onclick=()=>{
        pokaz(n)
        info.focus()
        info.scrollIntoView({block:'center'})
      }
    }
    if(od)strona('Poprzednie odznaki',od-rozmiar)
    if(razem>od+rozmiar)strona('Następne odznaki',od+rozmiar)
  }
  panel.oninput=()=>pokaz()
  pokaz()
}
