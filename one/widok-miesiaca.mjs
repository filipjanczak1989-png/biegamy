import {granice} from './okres.mjs'
import {dzienPl,dodaj,dzis} from './widok-planu.mjs'

// Jeden miesiąc dla zawodnika i dla trenera: te same wpisy mojKalendarz, liczone po dniach. Miesiąc czyta się dopiero na prośbę.
// od i k: tydzień, który ekran już ma. opisz(w): zdanie o wpisie. widac(w): filtr ekranu, po jego zmianie ekran woła zwróconą funkcję.
// doTygodnia(pon): ekran otwiera tydzień.
export function miesiac(p,{od,k,siatka,opisz,widac=()=>true,doTygodnia},{el,przycisk,api}){
  const m=el(p,'details','','ds-miesiac')
  el(m,'summary','Kalendarz miesięczny')
  const wybor=el(m,'div','','wiersz'),pole=el(el(wybor,'label','Miesiąc'),'input')
  pole.type='month'
  // Tydzień na styku miesięcy: w bieżącym tygodniu liczy się dzisiejszy dzień, w innym czwartek, czyli większa część tygodnia.
  const d=dzis()
  pole.value=(d>=od&&d<=dodaj(od,6)?d:dodaj(od,3)).slice(0,7)
  const stan=el(m,'p'),dni=el(m,'div','','ds-siatka'),opisDnia=el(m,'div')
  stan.setAttribute('role','status')
  opisDnia.setAttribute('aria-live','polite')
  let gotowy=null
  przycisk(wybor,'Pokaż miesiąc',async()=>{
    gotowy=null
    dni.replaceChildren()
    opisDnia.replaceChildren()
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(pole.value)){
      stan.textContent='Wybierz rok i miesiąc.'
      return
    }
    const [odM,doM]=granice(pole.value+'-01','miesiac'),poczatek=granice(odM,'tydzien')[0],wpisy=[],braki=new Set()
    stan.textContent='Wczytuję wpisy…'
    try{
      for(let pon=poczatek;pon<=doM;pon=dodaj(pon,7)){
        if(!dni.isConnected)return
        const t=pon===od?k:await api('mojKalendarz',{od:pon})
        wpisy.push(...t.wpisy)
        for(const z of t.brakuje)braki.add(z)
      }
    }catch(e){stan.textContent='Nie udało się wczytać całego miesiąca.';throw e}
    if(!dni.isConnected)return
    stan.textContent=new Date(odM).toLocaleDateString('pl-PL',{month:'long',year:'numeric',timeZone:'UTC'})+' · liczba wpisów w kalendarzu'+(braki.size?' · nie wczytano: '+[...braki].join(', '):'')
    gotowy={odM,doM,poczatek,wpisy,braki}
    rysuj()
  })
  function rysuj(){
    if(!gotowy)return
    const {odM,doM,poczatek,wpisy,braki}=gotowy
    dni.replaceChildren()
    opisDnia.replaceChildren()
    for(const n of ['Pon','Wt','Śr','Czw','Pt','Sob','Nd'])el(dni,'b',n)
    for(let d=poczatek;d<odM;d=dodaj(d,1))el(dni,'span')
    for(let d=odM;d<=doM;d=dodaj(d,1)){
      const lista=wpisy.filter(w=>w.dzien===d&&widac(w)),b=el(dni,'button',String(Number(d.slice(-2))))
      b.type='button'
      b.setAttribute('aria-label',dzienPl(d)+' · widoczne wpisy '+lista.length)
      b.setAttribute('aria-pressed','false')
      if(d===k.dzis)b.setAttribute('aria-current','date')
      if(lista.length)el(b,'span',String(lista.length))
      b.onclick=()=>{
        for(const x of dni.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===b))
        opisDnia.replaceChildren()
        el(opisDnia,'h3',dzienPl(d))
        for(const w of lista)el(opisDnia,'p',opisz(w))
        if(!lista.length)el(opisDnia,'p',braki.size?'Niepełne dane.':'Brak wpisów w kalendarzu.')
        przycisk(opisDnia,'Otwórz tydzień',async()=>{
          await doTygodnia(granice(d,'tydzien')[0])
          const dzien=siatka.querySelector('[data-dzien="'+d+'"]')
          if(dzien){dzien.tabIndex=-1;requestAnimationFrame(()=>dzien.focus())}
        })
      }
    }
  }
  return rysuj
}
