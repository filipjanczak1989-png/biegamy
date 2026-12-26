import {formularzOceny} from './odczucia.mjs'
import {listaTygodnia} from './lista-tygodnia.mjs'
import {jadlo} from './jadlo.mjs'
import './alive.js'

const dni=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
const zakladki=['Dzień','Plan','Jedzenie','Historia']
let karta='Dzień'

export function postac(kontener,stan='witaj'){
  const scena=document.querySelector('#oryginal').content.firstElementChild.cloneNode(true)
  kontener.append(scena)
  globalThis.BM_NEXT_ALIVE.ustaw(scena,stan)
  return scena
}

export async function telefon({root,el,przycisk,lista,api,pokaz,pokazModul,tydzien}){
  const a=await api('wlasne')
  const s=await api('seria')
  const id=a.plan.indexOf('Mobilność')
  const n=s.serie[id]
  const menu=el(root,'nav','','dol')
  menu.setAttribute('aria-label','Widok dnia')
  for(const nazwa of zakladki){
    const b=przycisk(menu,nazwa,()=>{
      karta=nazwa
      return pokaz()
    })
    if(nazwa===karta)b.setAttribute('aria-current','page')
  }
  window.scrollTo(0,0)
  el(root,'small','Plan próbny · bez sieci · '+s.data)
  const akcja=n===16?'Podsumowanie':n?'Wznów':'Ćwicz'
  const start=p=>przycisk(p,akcja+' · '+dni[id]+' · '+n+'/16',()=>pokazModul('Mobilność',a,s,id),'glowny')
  if(karta==='Plan'){
    el(root,'h1','Mój tydzień')
    listaTygodnia(root,el,dni,a.plan,s.dzien,s.serie)
    start(root)
    el(root,'p','Mobilność możesz wykonać w dowolnym dniu tygodnia. Biegi są do wglądu.')
    return
  }
  if(karta==='Historia'){
    el(root,'h1','Historia')
    const test=el(root,'details','','zapis')
    el(test,'summary','Sprawdź zapis na telefonie')
    el(test,'p','One '+document.documentElement.dataset.wersja+' · Tryb lokalny. Kod kontrolny nie zawiera danych treningu.')
    const wynik=el(test,'p','')
    wynik.setAttribute('role','status')
    async function odczytaj(){
      try{
        const kod=await api('probaZapisu')
        wynik.textContent=kod?'Kod zapisu · '+kod:'Brak kodu zapisu.'
      }catch{wynik.textContent='Nie udało się odczytać kodu. Zachowaj dane aplikacji.'}
    }
    test.ontoggle=()=>{if(test.open)odczytaj()}
    el(test,'p','Zapisz kod, zanotuj go i otwórz tę sekcję po restarcie. Porównaj kod przed kolejnym zapisem.')
    przycisk(test,'Zapisz nowy kod',async()=>{
      try{
        const kod=await api('probaZapisu',true)
        if(!kod||kod!==await api('probaZapisu'))throw Error()
        wynik.textContent='Kod zapisu · '+kod
      }catch{wynik.textContent='Nie potwierdzono zapisu kodu. Sprawdź wolne miejsce i spróbuj ponownie.'}
    })
    const historia=await api('archiwum')
    el(root,'p','Daty z planu według czasu polskiego. Wyniki zostają na tym urządzeniu.')
    if(!historia.length)el(root,'h2','Nie ma jeszcze potwierdzonych powtórzeń.')
    for(const w of historia){
      const r=el(root,'article','','zapis')
      el(r,'small',w.dataPlanu+' · '+(w.ukonczona?'Ukończono':s.tydzien===w.tydzien?'W toku':'Nieukończone'))
      el(r,'h2',w.nazwa+' · '+w.liczba+'/16')
      if(w.ukonczona)formularzOceny(r,w,{el,lista,przycisk,api},pokaz)
      if(w.tydzien===s.tydzien)start(r)
    }
    return
  }
  const d=await api('dzien')
  if(s.data!==d.data)throw Error('409')
  if(karta==='Jedzenie'){
    el(root,'h1','Jedzenie')
    jadlo(d,{root,el,przycisk,lista,api,dalej:pokaz})
    return
  }
  el(root,'h1','Mój dzień')
  const gora=el(root,'section','','dzis')
  const opis=el(gora,'div')
  el(opis,'small','Dziś · '+dni[s.dzien])
  el(opis,'h2',d.plan)
  el(opis,'p',d.wskazowka.nazwa)
  postac(gora,n===16?'brawo':'witaj')
  el(root,'h2','Mobilność z Wiesławem')
  el(root,'p',n===16?'Cel tygodnia osiągnięty.':n?'Wracamy do ostatniego zapisu.':'Dwie serie po osiem powtórzeń. Bez kamery.')
  start(root)
  const cel=el(root,'section','','zapis')
  el(cel,'b','Cel tygodnia · '+n+' z 16 powtórzeń')
  const pasek=el(cel,'progress')
  pasek.setAttribute('aria-label','Potwierdzenia mobilności')
  pasek.max=16
  pasek.value=n
  el(cel,'p','Plan biegowy · '+a.cel/1000+' km. Brak pomiarów offline.')
  const dieta=el(root,'section','','zapis')
  el(dieta,'h2',d.lista.length?'Jedzenie · '+d.kcal+' kcal':'Jedzenie')
  el(dieta,'p',d.lista.length?'Zapisane posiłki · '+d.lista.length:'Dziś nie ma jeszcze wpisów.')
  przycisk(dieta,'Otwórz dziennik',()=>{karta='Jedzenie';return pokaz()})
}
