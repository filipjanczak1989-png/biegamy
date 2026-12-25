import {studio,fmt} from './dane.js'
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)]
export const spokojnie=matchMedia('(prefers-reduced-motion:reduce)')
export const EKRANY=[['start','Strona publiczna'],['dzis','Dziś'],['kalendarz','Kalendarz'],['aktywnosc','Aktywność'],['forma','Forma'],['trener','Coach Pro'],['studio','Studio']]
const kresy={
  start:'M4 11 12 4l8 7v9h-5v-6H9v6H4Z',dzis:'M12 7v5l3.5 2M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18',kalendarz:'M4 6h16v14H4ZM4 11h16M8 3v5M16 3v5',
  aktywnosc:'M3 13h4l3-8 4 14 3-6h4',forma:'M4 19 10 11l4 4 6-10M15 5h5v5',trener:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M19 15q3 2 3 6',
  studio:'M7 3h10v18H7ZM10 18h4',wiecej:'M4 7h16M4 12h16M4 17h10',jasny:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  ok:'M5 12.5 10 17 19 7',uwaga:'M12 4v10M12 18.5v.5',strzalka:'M5 12h14M13 6l6 6-6 6',graj:'M8 5v14l11-7Z',pauza:'M8 5v14M16 5v14'
}
export const ikona=(n,k='')=>`<svg class="ik ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${kresy[n]}"/></svg>`
export const logo=()=>`<span class="logo" role="img" aria-label="BiegaMy"></span>`
let porzadek=[]
export const przy=f=>porzadek.push(f)
// Rysunek w rozmiarze elementu. Przerysowuje się po zmianie szerokości i znika razem z ekranem.
export function rysuj(el,f){
  const ro=new ResizeObserver(()=>{const w=el.clientWidth,h=el.clientHeight;if(w&&h)f(w,h)})
  ro.observe(el);przy(()=>ro.disconnect())
}
export function petla(f){
  let id,t0
  const krok=t=>{t0??=t;f((t-t0)/1000);id=requestAnimationFrame(krok)}
  id=requestAnimationFrame(krok);przy(()=>cancelAnimationFrame(id))
}
export function uruchom({ekrany,powloka}){
  const root=document.documentElement
  $('body').innerHTML=powloka()
  const cel=$('#ekran')
  const idz=()=>{
    const e=EKRANY.some(x=>x[0]===location.hash.slice(1))?location.hash.slice(1):'dzis'
    porzadek.splice(0).forEach(f=>f())
    cel.onclick=cel.onkeydown=null
    root.dataset.ekran=e
    $$('[data-idz]').forEach(a=>a.dataset.idz===e?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
    $('#wiecej')?.removeAttribute('open')
    const {html,po}=ekrany[e]()
    cel.innerHTML=html
    po?.(cel)
    document.title=EKRANY.find(x=>x[0]===e)[1]+' · '+root.dataset.kierunek
    scrollTo(0,0)
  }
  addEventListener('hashchange',idz)
  addEventListener('click',e=>{
    if(!e.target.closest('[data-motyw]'))return
    const ciemny=getComputedStyle(root).colorScheme==='dark'
    root.dataset.theme=ciemny?'light':'dark'
    idz()
  })
  document.fonts.ready.then(idz)
}
// Pokaz na sucho: czas biegnie w przeglądarce, żadne urządzenie nie jest sterowane.
export function zegar(pokaz){
  let idx=5,zost=102,gra=true,ost=performance.now()
  const calosc=studio.reduce((n,s)=>n+s.s,0)
  const stan=()=>{const s=studio[idx],min=studio.slice(0,idx).reduce((n,x)=>n+x.s,0)+s.s-zost
    return {...s,idx,zost,gra,proc:1-zost/s.s,min,calosc,nast:studio[idx+1],tekst:fmt.czas(Math.ceil(zost))}}
  petla(()=>{
    const t=performance.now(),dt=Math.min(.5,(t-ost)/1000);ost=t
    if(gra){zost-=dt;if(zost<=0){idx=(idx+1)%studio.length;zost=studio[idx].s}}
    pokaz(stan())
  })
  return {przelacz:()=>gra=!gra,dalej:()=>{idx=(idx+1)%studio.length;zost=studio[idx].s}}
}
export const sciezka=p=>'M'+p.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L')
