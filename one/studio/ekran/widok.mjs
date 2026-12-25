// Wejście do Studio OS z panelu One. Menu zależy od roli, a o dostępie i tak rozstrzyga serwer przy każdym poleceniu.
import {klocki} from './wspolny.mjs'

const EKRANY={
  WM:[['Pulpit','wlasciciel','pulpit','raporty'],['Stanowiska','recepcja','stanowiska','urzadzenia'],['Kalendarz','recepcja','kalendarz'],['Recepcja','recepcja','recepcja'],['Klienci','recepcja','klienci'],['Karnety','recepcja','karnety'],['Na żywo','recepcja','zywe'],['Razem','recepcja','razem'],
    ['Zespół','wlasciciel','zespol'],['Obiekt','wlasciciel','obiekt'],['Wyposażenie','wlasciciel','wyposazenie'],['Raporty','wlasciciel','raporty','raporty'],['Modele abonamentów','wlasciciel','modele','raporty','W'],['Marka','wlasciciel','marka',null,'W'],['Ustawienia','wlasciciel','ustawienia']],
  R:[['Recepcja','recepcja','recepcja'],['Kalendarz','recepcja','kalendarz'],['Klienci','recepcja','klienci'],['Stanowiska','recepcja','stanowiska','urzadzenia'],['Na żywo','recepcja','zywe'],['Wyposażenie','wlasciciel','wyposazenie'],['Zespół','wlasciciel','zespol']],
  A:[['Stanowiska','recepcja','stanowiska','urzadzenia'],['Wyposażenie','wlasciciel','wyposazenie'],['Zespół','wlasciciel','zespol'],['Marka','wlasciciel','marka']],
  S:[['Wyposażenie','wlasciciel','wyposazenie'],['Zespół','wlasciciel','zespol']],
  T:[['Kalendarz','recepcja','kalendarz'],['Na żywo','recepcja','zywe'],['Zespół','wlasciciel','zespol']],
  Z:[['Dziś','klient','dzis'],['Zajęcia','klient','zajecia'],['Stanowiska','klient','stanowiska'],['Na żywo','klient','zywe'],['Razem','klient','razem'],['O mnie','klient','omnie']],
  O:[['Platforma','wlasciciel','platforma']]
}
const styl=()=>{
  if(document.querySelector('link[data-studio]'))return
  const l=document.createElement('link')
  l.rel='stylesheet';l.href='/studio/styl.css';l.dataset.studio=''
  document.head.append(l)
  return new Promise(ok=>{l.onload=l.onerror=ok})
}
export async function studioOs(panel,{operator=false}={}){
  const {root,el,przycisk,api,pokaz,sygnal}=panel
  const os=(typ,q={})=>api('studioOs',{typ,...q})
  const k=klocki(panel,os)
  await styl()
  let o=operator?{kim:'O',nazwa:'Platforma Studio OS',funkcje:[],lokalizacje:[],sale:[],stanowiska:[]}:await os('obiekt')
  const lista=()=>EKRANY['WM'.includes(o.kim)?'WM':o.kim].filter(x=>(!x[3]||o.funkcje.includes(x[3]))&&(!x[4]||x[4]===o.kim))
  let teraz=lista()[0][0],arg=null
  async function idz(nazwa,nowy=null){
    if(sygnal.aborted)return
    teraz=nazwa;arg=nowy
    if(!operator)o=await os('obiekt')
    const x=lista().find(e=>e[0]===nazwa)??lista()[0],m=await import('/studio/'+x[1]+'.mjs')
    if(sygnal.aborted)return
    const n={...k,api,o,kim:o.kim,ma:f=>o.funkcje.includes(f),idz,arg,odswiez:async(tekst,a=arg)=>{await idz(teraz,a);return tekst}}
    // Dane przychodzą, zanim znika poprzedni ekran, więc przejście nie miga i nie skacze.
    const ekran=document.createElement('div')
    ekran.className='studio-ekran'
    ekran.dataset.ekran=x[2]
    const rama=document.createElement('div')
    rama.className='studio-os'
    const gora=el(rama,'div','','studio-gora')
    przycisk(gora,operator?'Wróć do organizacji':'Wróć',pokaz,'studio-wroc')
    el(gora,'strong',o.nazwa)
    if(panel.rozmowa&&!operator)przycisk(gora,'Wiesław',panel.rozmowa,'s4-kontakt')
    const menu=el(rama,'nav','','studio-menu')
    menu.setAttribute('aria-label','Studio OS')
    for(const [t] of lista()){const b=przycisk(menu,t,k.bezpiecznie(()=>idz(t)));if(t===x[0])b.setAttribute('aria-current','page')}
    rama.append(ekran)
    // Bez el(): panel One dokleja do niektórych tytułów swoje ikony, a tu ekrany mają być jednakowe.
    ekran.append(Object.assign(document.createElement('h1'),{textContent:x[0]}))
    try{await m[x[2]](n,ekran)}
    catch(e){
      if(e.message==='401'||e.name==='TypeError')throw e
      el(ekran,'p',e.opis??(e.numer?'Nie udało się odczytać tego ekranu. Numer zgłoszenia: '+e.numer+'.':'Nie udało się odczytać tego ekranu.'),'studio-pusto')
    }
    if(sygnal.aborted)return
    root.replaceChildren(rama)
    root.dataset.ekran='Studio OS'
    root.classList.add('studio-pelny')
    menu.querySelector('[aria-current]')?.scrollIntoView({block:'nearest',inline:'center'})
    if(nowy===null)scrollTo(0,0)
  }
  sygnal.addEventListener('abort',()=>root.classList.remove('studio-pelny'),{once:true})
  await idz(teraz)
}
