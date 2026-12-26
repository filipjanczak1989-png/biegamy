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
// Inteligentna siłownia dokłada ekrany i układa menu w grupy. Gdy serwer jej nie włączył, zostaje menu powyżej.
const S={mapa:['Mapa','mapa','mapa','urzadzenia'],arena:['Arena','arena','arena','arena'],kasa:['Kasa','kasa','kasa','kasa'],cennik:['Cennik','kasa','cennik','kasa'],zap:['Zapytania','relacje','zapytania','relacje'],opieka:['Opieka','relacje','opieka','relacje'],serwis:['Serwis','serwis','serwis','serwis'],urz:['Urządzenia','serwis','urzadzenia','urzadzenia'],klub:['Klub','firma','klub'],analizy:['Analizy','firma','analizy','raporty'],siec:['Sieć klubów','firma','siec',null,'W'],wsparcie:['Wsparcie','firma','wsparcie'],wdr:['Wdrożenie','firma','wdrozenie',null,'W'],konto:['Konto','konto','konto'],sila:['Siła','sila','sila','sila'],plany:['Plany siłowe','sila','plany','sila'],wies:['Wiesław','wieslaw','wieslaw','wieslaw'],krea:['Kreator klubu','kreator','kreator',null,'W'],war:['Warianty','kreator','warianty',null,'W'],wyk:['Wykorzystanie','kreator','wykorzystanie','raporty']}
const GRUPY={
  WM:[['Dziś',['Pulpit',S.mapa,'Recepcja','Kalendarz','Stanowiska','Na żywo',S.arena,S.plany,'Razem']],['Klienci',['Klienci',S.zap,S.opieka]],['Sprzedaż',['Karnety',S.cennik,S.kasa]],['Obiekt',['Obiekt','Wyposażenie',S.serwis,S.urz]],['Firma',['Zespół','Raporty',S.analizy,S.wyk,'Modele abonamentów','Marka',S.klub,S.wies,S.siec,S.wsparcie,S.war,S.krea,S.wdr,'Ustawienia']]],
  R:[['Dziś',['Recepcja',S.mapa,'Kalendarz','Stanowiska','Na żywo',S.arena]],['Klienci',['Klienci',S.zap,S.opieka,S.kasa,S.cennik]],['Obiekt',['Wyposażenie','Zespół',S.klub]]],
  A:[['Obiekt',['Stanowiska',S.mapa,'Wyposażenie',S.serwis,S.urz]],['Firma',['Zespół','Marka',S.klub,S.wies,S.wsparcie]]],
  S:[['Serwis',[S.serwis,S.mapa,'Wyposażenie',S.urz]],['Praca',['Zespół',S.klub]]],
  T:[['Dziś',['Kalendarz','Na żywo',S.arena,S.plany,S.mapa]],['Praca',[S.opieka,'Zespół',S.klub]]],
  K:[['Finanse',[S.analizy,S.kasa,S.cennik]],['Firma',[S.klub]]],
  Z:[['',['Dziś',S.sila,S.mapa,'Zajęcia','Stanowiska',S.arena,'Na żywo','Razem',S.konto,'O mnie']]],
  O:[['',['Platforma',['Chmura','chmura','chmura'],['Zgłoszenia klubów','chmura','bilety']]]]
}
const styl=async()=>{
  for(const plik of ['styl','silownia']){
    if(document.querySelector('link[data-studio="'+plik+'"]'))continue
    const l=document.createElement('link')
    l.rel='stylesheet';l.href='/studio/'+plik+'.css';l.dataset.studio=plik
    document.head.append(l)
    await new Promise(ok=>{l.onload=l.onerror=ok})
  }
}
export async function studioOs(panel,{operator=false}={}){
  const {root,el,przycisk,api,pokaz,sygnal}=panel
  const os=(typ,q={})=>api('studioOs',{typ,...q})
  const k=klocki(panel,os)
  await styl()
  let o=operator?{kim:'O',nazwa:'Platforma Studio OS',funkcje:[],lokalizacje:[],sale:[],stanowiska:[]}:await os('obiekt')
  // Operator nie ma obiektu, więc o tym, czy moduł jest otwarty, mówi sama odpowiedź jego panelu.
  if(operator)o.silownia=await os('chmura').then(()=>true,e=>{if(e.message==='401'||e.name==='TypeError')throw e;return false})
  const wolno=x=>(!x[3]||o.funkcje.includes(x[3]))&&(!x[4]||x[4]===o.kim)
  const grupy=()=>{const r='WM'.includes(o.kim)?'WM':o.kim,p=EKRANY[r]??[];return (o.silownia?GRUPY[r].map(([g,l])=>[g,l.map(x=>typeof x==='string'?p.find(e=>e[0]===x):x)]):[['',p]]).map(([g,l])=>[g,l.filter(wolno)]).filter(([,l])=>l.length)}
  const lista=()=>grupy().flatMap(([,l])=>l)
  let teraz=lista()[0][0],arg=null
  const usterka=/^#usterka-([a-z0-9-]{1,64})$/.exec(location.hash)?.[1]
  if(usterka){
    history.replaceState(null,'',location.pathname)
    const s=o.stanowiska.find(x=>x.id===usterka)
    if(s&&lista().some(x=>x[0]==='Mapa')){teraz='Mapa';arg={lokalizacja:s.lokalizacja,stanowisko:s.id,usterka:s.id}}
  }
  async function idz(nazwa,nowy=null){
    if(sygnal.aborted)return
    teraz=nazwa;arg=nowy
    panel.tutaj?.(()=>idz(teraz,arg))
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
    for(const [grupa,l] of grupy()){if(grupa)el(menu,'span',grupa,'studio-grupa');for(const [t] of l){const b=przycisk(menu,t,k.bezpiecznie(()=>idz(t)));if(t===x[0])b.setAttribute('aria-current','page')}}
    rama.append(ekran)
    // Bez el(): panel One dokleja do niektórych tytułów swoje ikony, a tu ekrany mają być jednakowe.
    ekran.append(Object.assign(document.createElement('h1'),{textContent:x[0]}))
    try{
      // Wiesław wita na pierwszym ekranie każdej roli, a potem nie wchodzi w drogę.
      if(x===lista()[0]&&o.silownia&&'WMRTZ'.includes(o.kim))await(await import('/studio/wieslaw.mjs')).kartaWieslawa(n,ekran)
      await m[x[2]](n,ekran)
    }
    catch(e){
      if(e.message==='401'||e.name==='TypeError')throw e
      el(ekran,'p',e.opis??(e.numer?'Nie udało się odczytać tego ekranu. Numer zgłoszenia: '+e.numer+'.':'Nie udało się odczytać tego ekranu.'),'studio-pusto')
    }
    if(sygnal.aborted)return
    root.replaceChildren(rama)
    root.dataset.ekran='Studio OS'
    root.classList.add('studio-pelny')
    // Menu zaczyna się pod nagłówkiem, więc ma się też skończyć przed dołem okna. Inaczej ekran z końca listy byłby zaznaczony poza oknem.
    menu.style.setProperty('--pod-naglowkiem',Math.round(ekran.getBoundingClientRect().top+scrollY)+'px')
    const ramka=menu.getBoundingClientRect(),wybrany=menu.querySelector('[aria-current]')?.getBoundingClientRect()
    if(wybrany)menu.scrollBy(wybrany.left-ramka.left-(ramka.width-wybrany.width)/2,wybrany.top-ramka.top-(ramka.height-wybrany.height)/2)
    if(nowy===null)scrollTo(0,0)
  }
  sygnal.addEventListener('abort',()=>root.classList.remove('studio-pelny'),{once:true})
  await idz(teraz,arg)
}
