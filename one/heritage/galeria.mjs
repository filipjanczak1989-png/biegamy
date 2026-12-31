import {ikona,metale,stempel,seria,rzadkosc} from '../miasto/medal.mjs'
import {muzeum,prywatne,rok} from '../miasto/gablota.mjs'
const kalendarz=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw'})
const data=t=>kalendarz.format(new Date(t))
export function galeria(root,{katalog,historia,spelnione,maksimum,archiwumOne},api){
  const pamiec=api?(api.gablota??=prywatne()):prywatne()
  const przyznane=new Map(historia.map(b=>[b.id,b]))
  const widoczne=katalog.filter(b=>!b.hidden||przyznane.has(b.id))
  const indeks=new Map(widoczne.map(b=>[b.id,b]))
  const teraz=new Set(spelnione)
  function el(p,t,v=''){
    const a=document.createElement(t)
    a.textContent=v
    p.append(a)
    return a
  }
  const zdobyte=historia.filter(h=>h.stan==='ważna').sort((a,b)=>b.czas-a.czas||b.nr-a.nr)
    .map(h=>({h,b:indeks.get(h.id)})).filter(({b})=>b)
  const obejrzyj=muzeum(root,zdobyte,widoczne.length,pamiec,api)
  el(root,'p','Prywatna kolekcja. W profilu możesz udostępnić ostatnie odznaki bez dat i wyników.')
  el(root,'h2','Historia przyznań · '+historia.length)
  const proby=new Map(archiwumOne?.proby.map(w=>[w.id,w]))
  function pokazProbe(p,w){
    el(p,'strong','Próba One · '+w.stan)
    for(const d of w.nadania)el(p,'p','Pierwszy zapis · '+d)
    for(const z of w.zmiany)el(p,'p',[z.data,z.zrodlo,z.status,'v'+z.wersja,'reguła '+z.regula,z.powod].filter(Boolean).join(' · '))
  }
  if(archiwumOne?.nieustalone)el(root,'p','Import czeka na decyzję. Widać poprzednią ocenę One.')
  const osobne=[...proby.values()].filter(w=>!indeks.has(w.id))
  if(osobne.length){
    const arch=el(root,'details')
    el(arch,'summary','Pozostałe próby One · '+osobne.length)
    for(const w of osobne){
      el(arch,'h3',katalog.find(b=>b.id===w.id)?.name??w.id)
      pokazProbe(arch,w)
    }
  }
  for(const z of historia)if(!indeks.has(z.id))el(root,'p','Osiągnięcie historyczne · '+data(z.czas)+' · '+z.stan)
  const panel=el(root,'div')
  panel.className='wiersz bm-filtry'
  const szukaj=el(el(panel,'label','Szukaj odznaki '),'input')
  szukaj.type='search'
  function filtr(nazwa,opcje){
    const s=el(el(panel,'label',nazwa+' '),'select')
    for(const o of opcje)el(s,'option',o)
    return s
  }
  const kat=filtr('Kategoria',['Wszystkie',...new Set(widoczne.map(b=>b.cat))])
  const stan=filtr('Stan',['Wszystkie','Zdobyte','Niezdobyte','Do weryfikacji','Unieważnione','Spełnione teraz','Historyczne','Zamknięte wydarzenia',...(document.documentElement.hasAttribute('data-beta')?[]:['Próby One']),...(widoczne.some(b=>b.bez_reguly)?['Bez aktywnej reguły']:[]),'Odkryte ukryte odznaki'])
  const temat=filtr('Kolekcja',['Wszystkie',...new Set(widoczne.map(seria))])
  const rzadkie=filtr('Rzadkość',['Wszystkie',...new Set(widoczne.map(rzadkosc))])
  const metal=filtr('Wykończenie',['Dowolne',...metale])
  const rokFiltr=filtr('Rok',['Wszystkie',...new Set(zdobyte.map(a=>rok(a.h.czas)))])
  const sort=filtr('Kolejność',['Katalog','Najnowsze','Nazwa'])
  const styl=filtr('Widok',['Medale','Lista'])
  for(const n of ['Ulubione','Wyróżnione','Do zdobycia · reguły strony'])el(stan,'option',n)
  if(document.documentElement.hasAttribute('data-soul')){
    const inne=el(panel,'details')
    el(inne,'summary','Więcej filtrów')
    const pola=el(inne,'div')
    pola.className='wiersz'
    for(const f of [kat,rzadkie,metal,rokFiltr,sort,styl])pola.append(f.parentElement)
  }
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
    const lista=widoczne.filter(b=>!temat.selectedIndex||seria(b)===temat.value)
    const ile=lista.filter(b=>przyznane.get(b.id)?.stan==='ważna').length
    grid.classList.toggle('bm-lista',!!styl.selectedIndex)
    if(sort.selectedIndex===1)lista.sort((a,b)=>(przyznane.get(b.id)?.czas||0)-(przyznane.get(a.id)?.czas||0)||(przyznane.get(b.id)?.nr||0)-(przyznane.get(a.id)?.nr||0))
    if(sort.selectedIndex===2)lista.sort((a,b)=>a.name.localeCompare(b.name,'pl'))
    for(const b of lista){
      const h=przyznane.get(b.id)
      const i=!h?2:h.stan==='ważna'?1:h.stan==='zakwestionowana'?3:4
      if(rzadkie.selectedIndex&&rzadkosc(b)!==rzadkie.value||
        metal.selectedIndex&&stempel(b).typ!==metal.selectedIndex||
        rokFiltr.selectedIndex&&(!h||rok(h.czas)!==rokFiltr.value)||
        stan.value==='Ulubione'&&!pamiec.ulubione.has(b.id)||
        stan.value==='Wyróżnione'&&!pamiec.profil.has(b.id)||
        stan.value==='Do zdobycia · reguły strony'&&(h||b.regula!=='strona')||
        kat.selectedIndex&&kat.value!==b.cat||stan.selectedIndex>0&&stan.selectedIndex<=4&&i!==stan.selectedIndex||
        stan.selectedIndex===5&&!teraz.has(b.id)||
        stan.selectedIndex===6&&(!h||teraz.has(b.id))||
        stan.selectedIndex===7&&!h?.ocena?.opis.includes('zamknięte wydarzenie')||
        stan.value==='Próby One'&&!proby.has(b.id)||
        stan.value==='Bez aktywnej reguły'&&!b.bez_reguly||
        stan.value==='Odkryte ukryte odznaki'&&!b.hidden||
        !(b.id+' '+b.name+' '+b.desc).toLowerCase().includes(fraza))continue
      razem++
      if(razem<=od||razem>od+rozmiar)continue
      const a=el(grid,'article')
      const guzik=el(a,'button')
      guzik.className='bm-lupa'
      guzik.type='button'
      guzik.onclick=()=>obejrzyj(b,h)
      guzik.setAttribute('aria-label','Obejrzyj · '+b.name)
      ikona(guzik,b,160)
      el(a,'small',rzadkosc(b)+' · '+metale[stempel(b).typ-1]+' · '+seria(b))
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
      if(i===1)a.classList.add('bm-ma')
      if(h){
        el(a,'strong',h.stan+' · '+data(h.czas))
        el(a,'p',teraz.has(b.id)?'Warunek spełniony teraz':'Bez aktualnego potwierdzenia')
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
    info.textContent='W kolekcji '+ile+' / '+lista.length+' · '
    el(info,'span',razem?'Widoczne odznaki · '+(od+1)+'–'+(od+grid.childElementCount)+' z '+razem:'Brak odznak dla tych filtrów.')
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
  root.querySelector('.bm-skarb').addEventListener('bm-filtr',()=>pokaz())
  panel.oninput=()=>pokaz()
  pokaz()
}
